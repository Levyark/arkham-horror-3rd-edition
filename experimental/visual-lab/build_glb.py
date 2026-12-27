"""Build faithful static (<id>.glb) and animated (<id>-anim.glb) GLB 2.0 files from UnityPy + Unity rig samples."""
from __future__ import annotations

import argparse
import io
import json
import math
import re
import struct
import sys
from pathlib import Path
from typing import Any

import numpy as np
import UnityPy
from PIL import Image
from scipy.spatial.transform import Rotation
from UnityPy.helpers.MeshHelper import MeshHandler

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from lab_paths import (  # noqa: E402
    AGNES_REF_SPECS,
    LAB_PRIVATE_DIR,
    assert_allowed_write,
    ensure_lab_dir,
    slugify,
)

# Default fallback unit multiplier until calibrated against Agnes Baker's Unity rest height.
DEFAULT_AGNES_UNIT_PATH = LAB_PRIVATE_DIR / "calibration.json"


def srgb_to_linear(c: float) -> float:
    c = max(0.0, min(1.0, float(c)))
    if c <= 0.04045:
        return c / 12.92
    return ((c + 0.055) / 1.055) ** 2.4


def row_major_to_mat4(arr: list[float]) -> np.ndarray:
    return np.asarray(arr, dtype=np.float64).reshape(4, 4)


def mat4_to_gltf_col_major(m: np.ndarray) -> np.ndarray:
    # GLB stores matrices column-major
    return np.asarray(m, dtype=np.float64).T.reshape(-1).astype("<f4")


def decompose_trs(mat: np.ndarray) -> tuple[np.ndarray, np.ndarray, np.ndarray, bool]:
    """Decompose 4x4 affine matrix into (translation, quaternion_xyzw, scale, has_reflection)."""
    t = mat[:3, 3].copy()
    m3 = mat[:3, :3].copy()
    det = float(np.linalg.det(m3))
    sx = float(np.linalg.norm(m3[:, 0]))
    sy = float(np.linalg.norm(m3[:, 1]))
    sz = float(np.linalg.norm(m3[:, 2]))

    eps = 1e-8
    if sx < eps or sy < eps or sz < eps:
        return t, np.array([0.0, 0.0, 0.0, 1.0], dtype=np.float64), np.array([max(sx, 0.0), max(sy, 0.0), max(sz, 0.0)], dtype=np.float64), False

    has_reflection = det < 0.0
    if has_reflection:
        sx = -sx

    r = np.column_stack([m3[:, 0] / sx, m3[:, 1] / sy, m3[:, 2] / sz])
    # Polar orthogonalization via SVD to eliminate minor numerical drift / shear
    u, _, vt = np.linalg.svd(r)
    q_mat = u @ vt
    if np.linalg.det(q_mat) < 0.0:
        u[:, -1] *= -1.0
        q_mat = u @ vt
    quat = Rotation.from_matrix(q_mat).as_quat()  # xyzw
    norm = float(np.linalg.norm(quat))
    if norm > 1e-12:
        quat /= norm
    else:
        quat = np.array([0.0, 0.0, 0.0, 1.0], dtype=np.float64)
    return t, quat, np.array([sx, sy, sz], dtype=np.float64), has_reflection


def decode_normal_image(tex) -> tuple[Image.Image, str]:
    """Convert Unity normal map according to its actual format/channel layout."""
    fmt_id = int(tex.m_TextureFormat)
    rgba = tex.image.convert("RGBA")
    arr = np.asarray(rgba, dtype=np.float32) / 255.0
    mean_r = float(arr[..., 0].mean())
    mean_b = float(arr[..., 2].mean())
    min_a = float(arr[..., 3].min())

    # Format 12 = DXT5, Format 25 = BC7 (often DXT5nm / BC7nm AG swizzle: X in A, Y in G, R ~ 1.0)
    is_swizzled = fmt_id in (12, 25) and (mean_r > 0.92 or min_a < 0.96)
    # Format 5 = ARGB32 standard tangent-space RGB normal (B ~ 1.0, A = 1.0)
    if fmt_id == 5 and mean_b > 0.70 and min_a > 0.98:
        is_swizzled = False
    elif fmt_id not in (12, 25, 5) and mean_r > 0.96 and min_a < 0.95 and mean_b < 0.98:
        is_swizzled = True

    if is_swizzled:
        x = np.clip(arr[..., 0] * arr[..., 3], 0.0, 1.0)
        y = np.clip(arr[..., 1], 0.0, 1.0)
        nx = 2.0 * x - 1.0
        ny = 2.0 * y - 1.0
        nz = np.sqrt(np.maximum(0.0, 1.0 - nx * nx - ny * ny))
        z = nz * 0.5 + 0.5
        rgb = np.rint(np.stack([x, y, z], axis=2) * 255.0).clip(0, 255).astype(np.uint8)
        return Image.fromarray(rgb, mode="RGB"), f"swizzled_ag_fmt{fmt_id}"
    return rgba.convert("RGB"), f"rgb_direct_fmt{fmt_id}"


def load_albedo_image(tex, needs_alpha: bool) -> tuple[Image.Image, bool]:
    rgba = tex.image.convert("RGBA")
    alpha_min = rgba.getextrema()[3][0]
    has_real_alpha = alpha_min < 250
    if needs_alpha or has_real_alpha:
        return rgba, has_real_alpha
    return rgba.convert("RGB"), False


class GlbBuilder:
    def __init__(self) -> None:
        self.buf = bytearray()
        self.buffer_views: list[dict[str, Any]] = []
        self.accessors: list[dict[str, Any]] = []
        self.images: list[dict[str, Any]] = []
        self.samplers: list[dict[str, Any]] = [{
            "magFilter": 9729,  # LINEAR
            "minFilter": 9987,  # LINEAR_MIPMAP_LINEAR
            "wrapS": 10497,     # REPEAT
            "wrapT": 10497,     # REPEAT
        }]
        self.textures: list[dict[str, Any]] = []
        self.materials: list[dict[str, Any]] = []
        self.meshes: list[dict[str, Any]] = []
        self.nodes: list[dict[str, Any]] = []
        self.skins: list[dict[str, Any]] = []
        self.animations: list[dict[str, Any]] = []
        self._image_cache: dict[tuple[int, str], int] = {}
        self._texture_cache: dict[int, int] = {}
        self._material_cache: dict[int, int] = {}

    def _align4(self, pad: bytes = b"\x00") -> None:
        rem = len(self.buf) % 4
        if rem:
            self.buf.extend(pad * (4 - rem))

    def add_buffer_view(self, raw: bytes, target: int | None = None) -> int:
        self._align4()
        offset = len(self.buf)
        self.buf.extend(raw)
        bv: dict[str, Any] = {
            "buffer": 0,
            "byteOffset": offset,
            "byteLength": len(raw),
        }
        if target is not None:
            bv["target"] = target
        idx = len(self.buffer_views)
        self.buffer_views.append(bv)
        return idx

    def add_accessor(
        self,
        array: np.ndarray,
        component_type: int,
        acc_type: str,
        target: int | None = None,
        with_minmax: bool = False,
        normalized: bool = False,
    ) -> int:
        arr = np.ascontiguousarray(array)
        if component_type == 5126 and not np.isfinite(arr).all():
            raise ValueError(f"Non-finite float data in accessor ({acc_type})")
        bv_idx = self.add_buffer_view(arr.tobytes(), target=target)
        acc: dict[str, Any] = {
            "bufferView": bv_idx,
            "componentType": component_type,
            "count": int(arr.shape[0]),
            "type": acc_type,
        }
        if normalized:
            acc["normalized"] = True
        if with_minmax and arr.shape[0] > 0:
            if arr.ndim == 1:
                acc["min"] = [float(arr.min())]
                acc["max"] = [float(arr.max())]
            else:
                acc["min"] = [float(x) for x in arr.min(axis=0)]
                acc["max"] = [float(x) for x in arr.max(axis=0)]
        idx = len(self.accessors)
        self.accessors.append(acc)
        return idx

    def add_png_texture(self, key: tuple[int, str], pil_img: Image.Image, label: str) -> int:
        if key in self._image_cache:
            img_idx = self._image_cache[key]
        else:
            bio = io.BytesIO()
            pil_img.save(bio, format="PNG", optimize=True)
            bv_idx = self.add_buffer_view(bio.getvalue())
            img_idx = len(self.images)
            self.images.append({
                "bufferView": bv_idx,
                "mimeType": "image/png",
                "name": label,
            })
            self._image_cache[key] = img_idx
        if img_idx in self._texture_cache:
            return self._texture_cache[img_idx]
        tex_idx = len(self.textures)
        self.textures.append({
            "sampler": 0,
            "source": img_idx,
            "name": label,
        })
        self._texture_cache[img_idx] = tex_idx
        return tex_idx

    def to_glb_bytes(self, root_nodes: list[int], scene_name: str = "Scene") -> bytes:
        doc: dict[str, Any] = {
            "asset": {
                "version": "2.0",
                "generator": "Arkham Experimental visual-lab converter v1.0.0",
            },
            "scene": 0,
            "scenes": [{"name": scene_name, "nodes": root_nodes}],
            "nodes": self.nodes,
            "buffers": [{"byteLength": len(self.buf)}],
            "bufferViews": self.buffer_views,
            "accessors": self.accessors,
        }
        if self.meshes:
            doc["meshes"] = self.meshes
        if self.materials:
            doc["materials"] = self.materials
        if self.textures:
            doc["textures"] = self.textures
        if self.images:
            doc["images"] = self.images
        if self.textures:
            doc["samplers"] = self.samplers
        if self.skins:
            doc["skins"] = self.skins
        if self.animations:
            doc["animations"] = self.animations

        json_bytes = json.dumps(doc, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
        json_pad = (-len(json_bytes)) % 4
        if json_pad:
            json_bytes += b" " * json_pad

        bin_bytes = bytes(self.buf)
        bin_pad = (-len(bin_bytes)) % 4
        if bin_pad:
            bin_bytes += b"\x00" * bin_pad

        total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_bytes)
        return (
            struct.pack("<4sII", b"glTF", 2, total_len)
            + struct.pack("<I4s", len(json_bytes), b"JSON")
            + json_bytes
            + struct.pack("<I4s", len(bin_bytes), b"BIN\0")
            + bin_bytes
        )


def build_unitypy_lookup(env) -> tuple[dict[str, Any], dict[str, Any], dict[str, Any], list[str]]:
    """Index UnityPy Transforms, SMRs, MRs, and Materials by hierarchy path within each prefab root."""
    by_pid = {o.path_id: o for o in env.objects}
    go_cache = {}
    tr_cache = {}

    def get_go(pptr):
        pid = pptr.path_id
        if pid not in go_cache:
            go_cache[pid] = by_pid[pid].read()
        return go_cache[pid]

    def get_tr(pptr):
        pid = pptr.path_id
        if pid not in tr_cache:
            tr_cache[pid] = by_pid[pid].read()
        return tr_cache[pid]

    def get_path(tr_obj) -> str:
        parts = []
        cur = tr_obj
        for _ in range(64):
            go = get_go(cur.m_GameObject)
            parts.append(go.m_Name)
            if not cur.m_Father or not cur.m_Father.path_id:
                break
            cur = get_tr(cur.m_Father)
        parts.reverse()
        return "/".join(parts)

    smr_by_path: dict[str, Any] = {}
    mr_by_path: dict[str, tuple[Any, Any]] = {}
    mat_by_name: dict[str, Any] = {}
    all_shader_notes: list[str] = []

    for obj in env.objects:
        t = obj.type.name
        if t == "SkinnedMeshRenderer":
            r = obj.read()
            go = get_go(r.m_GameObject)
            tr_pptr = next((c.component for c in go.m_Component if c.component.type.name == "Transform"), None)
            if tr_pptr and tr_pptr.path_id:
                path = get_path(get_tr(tr_pptr))
                smr_by_path[path] = r
        elif t == "MeshRenderer":
            r = obj.read()
            go = get_go(r.m_GameObject)
            tr_pptr = next((c.component for c in go.m_Component if c.component.type.name == "Transform"), None)
            mf_pptr = next((c.component for c in go.m_Component if c.component.type.name == "MeshFilter"), None)
            if tr_pptr and tr_pptr.path_id and mf_pptr and mf_pptr.path_id:
                path = get_path(get_tr(tr_pptr))
                mr_by_path[path] = (r, by_pid[mf_pptr.path_id].read())
        elif t == "Material":
            m = obj.read()
            mat_by_name[m.m_Name] = m

    return smr_by_path, mr_by_path, mat_by_name, all_shader_notes


def resolve_material(
    builder: GlbBuilder,
    mat_obj,
    mat_warnings: list[str],
    normal_decodes: dict[str, str],
) -> int:
    pid = mat_obj.object_reader.path_id
    if pid in builder._material_cache:
        return builder._material_cache[pid]

    floats = dict(mat_obj.m_SavedProperties.m_Floats)
    colors = dict(mat_obj.m_SavedProperties.m_Colors)
    tex_envs = {k: v for k, v in mat_obj.m_SavedProperties.m_TexEnvs}

    mode = floats.get("_Mode", 0.0)
    cutoff = float(floats.get("_Cutoff", 0.5))
    gloss = floats.get("_Glossiness", floats.get("_Smoothness", None))
    metallic = floats.get("_Metallic", 0.0)
    col = colors.get("_Color") or colors.get("_BaseColor")

    if col is not None:
        # Unity Standard shader in Opaque mode (_Mode == 0) completely ignores _Color.a
        # (and _MainTex alpha channel, which games often repurpose for spec/gloss masks).
        alpha_factor = 1.0 if mode == 0.0 else max(0.0, min(1.0, float(col.a)))
        base_factor = [
            srgb_to_linear(col.r),
            srgb_to_linear(col.g),
            srgb_to_linear(col.b),
            alpha_factor,
        ]
    else:
        base_factor = [1.0, 1.0, 1.0, 1.0]

    roughness = 0.72 if gloss is None else max(0.35, min(0.92, 1.0 - float(gloss)))
    metal_factor = max(0.0, min(0.85, float(metallic or 0.0)))

    pbr: dict[str, Any] = {
        "baseColorFactor": [round(x, 5) for x in base_factor],
        "metallicFactor": round(metal_factor, 4),
        "roughnessFactor": round(roughness, 4),
    }

    mat_doc: dict[str, Any] = {
        "name": str(mat_obj.m_Name),
        "pbrMetallicRoughness": pbr,
        "doubleSided": True,
    }

    has_alpha_tex = False
    # Respect Unity's material _Mode strictly: Opaque (_Mode=0) discards alpha channel
    # so repurposed gloss/specular alpha maps never punch holes or erase meshes.
    # For _Mode=None (legacy/custom shaders), keep alpha only if pixels are clearly cutout (<250).
    main_env = tex_envs.get("_MainTex") or tex_envs.get("_BaseMap")
    if main_env and main_env.m_Texture.path_id:
        try:
            tex = main_env.m_Texture.read()
            if mode == 0.0:
                pil_img = tex.image.convert("RGB")
                has_alpha_tex = False
            else:
                pil_img, has_alpha_tex = load_albedo_image(tex, needs_alpha=True)
            tex_slug = slugify(str(tex.m_Name))[:40]
            tex_idx = builder.add_png_texture(
                (main_env.m_Texture.path_id, "albedo" if mode != 0.0 else "albedo_rgb"),
                pil_img,
                f"albedo_{len(builder.textures)}_{tex_slug}",
            )
            pbr["baseColorTexture"] = {"index": tex_idx}
        except Exception as exc:
            mat_warnings.append(f"material {mat_obj.m_Name}: failed reading _MainTex ({exc})")

    bump_env = tex_envs.get("_BumpMap")
    if bump_env and bump_env.m_Texture.path_id:
        try:
            tex = bump_env.m_Texture.read()
            pil_norm, decode_mode = decode_normal_image(tex)
            normal_decodes[str(mat_obj.m_Name)] = decode_mode
            tex_slug = slugify(str(tex.m_Name))[:40]
            tex_idx = builder.add_png_texture(
                (bump_env.m_Texture.path_id, "normal"),
                pil_norm,
                f"normal_{len(builder.textures)}_{tex_slug}",
            )
            mat_doc["normalTexture"] = {"index": tex_idx}
        except Exception as exc:
            mat_warnings.append(f"material {mat_obj.m_Name}: failed reading _BumpMap ({exc})")

    # Note unsupported Unity shader maps approximated away
    for extra_k in ("_DetailAlbedoMap", "_DetailNormalMap", "_ParallaxMap", "_MetallicGlossMap", "_OcclusionMap"):
        ev = tex_envs.get(extra_k)
        if ev and ev.m_Texture.path_id:
            mat_warnings.append(f"shader_approx: {mat_obj.m_Name} omits {extra_k}")

    # Determine alphaMode
    if mode == 1.0:
        mat_doc["alphaMode"] = "MASK"
        mat_doc["alphaCutoff"] = round(max(0.0, min(1.0, cutoff)), 4)
    elif mode in (2.0, 3.0) or (mode != 0.0 and base_factor[3] < 0.99):
        mat_doc["alphaMode"] = "BLEND"
    elif mode != 0.0 and has_alpha_tex:
        mat_doc["alphaMode"] = "MASK"
        mat_doc["alphaCutoff"] = 0.5

    idx = len(builder.materials)
    builder.materials.append(mat_doc)
    builder._material_cache[pid] = idx
    return idx


def extract_tts_effect_visibility(env) -> dict[str, Any]:
    """Read TTSAssetBundleEffects MonoBehaviour (if present) for source GameObject toggles."""
    by_pid = {o.path_id: o for o in env.objects}
    result: dict[str, Any] = {"found": False, "looping": [], "trigger": []}
    for obj in env.objects:
        if obj.type.name != "MonoBehaviour":
            continue
        try:
            tree = obj.read_typetree()
        except Exception:
            continue
        if "LoopingEffects" not in tree and "TriggerEffects" not in tree:
            continue
        result["found"] = True
        for kind, key in (("looping", "LoopingEffects"), ("trigger", "TriggerEffects")):
            for eff in tree.get(key) or []:
                gos = []
                for g in eff.get("GameObjects") or []:
                    pid = (g.get("gameObject") or {}).get("m_PathID", 0)
                    if pid and pid in by_pid:
                        try:
                            gos.append(str(by_pid[pid].read().m_Name))
                        except Exception:
                            gos.append(f"pid:{pid}")
                st = (eff.get("Animator") or {}).get("StateName", "") or (eff.get("Animation") or {}).get("AnimationName", "")
                result[kind].append({"name": str(eff.get("Name", "")), "state": str(st), "game_objects": gos})
    return result


def extract_mesh_morph_deltas(mesh_obj, expected_vert_count: int, scale: float) -> tuple[list[str], list[np.ndarray]]:
    """Extract Unity Mesh BlendShape vertex position deltas into glTF RH scaled arrays."""
    bs = getattr(mesh_obj, "m_Shapes", None)
    if bs is None or not getattr(bs, "channels", None):
        return [], []
    channels = list(bs.channels)
    shapes = list(bs.shapes)
    verts = list(bs.vertices)
    target_names: list[str] = []
    deltas_list: list[np.ndarray] = []
    for ch in channels:
        frame_idx = int(ch.frameIndex) + max(0, int(ch.frameCount) - 1)
        if not (0 <= frame_idx < len(shapes)):
            continue
        sh = shapes[frame_idx]
        first_v = int(sh.firstVertex)
        count_v = int(sh.vertexCount)
        delta = np.zeros((expected_vert_count, 3), dtype="<f4")
        end_v = min(len(verts), first_v + count_v)
        for vi in range(first_v, end_v):
            sv = verts[vi]
            idx = int(sv.index)
            if 0 <= idx < expected_vert_count:
                v = sv.vertex
                delta[idx, 0] = -float(v.x) * scale
                delta[idx, 1] = float(v.y) * scale
                delta[idx, 2] = float(v.z) * scale
        if not np.isfinite(delta).all():
            raise ValueError(f"Non-finite morph target delta in mesh {mesh_obj.m_Name} channel {ch.name}")
        target_names.append(str(ch.name))
        deltas_list.append(delta)
    return target_names, deltas_list


def _renderer_matches(rule_set: set[str] | None, hpath: str, go_name: str) -> bool:
    if not rule_set:
        return False
    return (go_name in rule_set) or (hpath in rule_set)


def _lookup_vis_override(overrides: dict[str, dict[str, bool]] | None, hpath: str, go_name: str) -> dict[str, bool] | None:
    if not overrides:
        return None
    if hpath in overrides:
        return overrides[hpath]
    if go_name in overrides:
        return overrides[go_name]
    return None


def load_blendshape_samples(bs_dir: Path) -> dict[str, Any] | None:
    """Load optional rig_blendshapes.json + rig_blendshapes.bin produced by SampleRigR2."""
    meta_p = bs_dir / "rig_blendshapes.json"
    bin_p = bs_dir / "rig_blendshapes.bin"
    if not meta_p.is_file() or not bin_p.is_file():
        return None
    meta = json.loads(meta_p.read_text(encoding="utf-8"))
    raw = bin_p.read_bytes()
    out: dict[str, Any] = {}
    for entry in meta.get("entries") or []:
        go_name = str(entry.get("goName", ""))
        hpath = str(entry.get("hierarchyPath", ""))
        names = [str(n) for n in (entry.get("blendShapeNames") or [])]
        M = len(names)
        clips_map: dict[str, np.ndarray] = {}
        for cm in entry.get("clips") or []:
            fc = int(cm.get("floatCount", 0))
            bo = int(cm.get("byteOffset", 0))
            fcount = int(cm.get("frameCount", 0))
            if M > 0 and fc == fcount * M and bo + fc * 4 <= len(raw):
                arr = np.frombuffer(raw, dtype="<f4", count=fc, offset=bo).reshape((fcount, M)).copy()
                clips_map[str(cm["name"])] = arr
        rec = {"names": names, "hierarchyPath": hpath, "clips": clips_map}
        if go_name:
            out[go_name] = rec
        if hpath:
            out[hpath] = rec
    return out


def build_mesh_primitives(
    builder: GlbBuilder,
    mesh_obj,
    mat_pptrs: list[Any],
    scale: float,
    skinned: bool,
    mat_warnings: list[str],
    normal_decodes: dict[str, str],
    morph_targets: tuple[list[str], list[np.ndarray]] | None = None,
) -> tuple[int, int, np.ndarray, np.ndarray]:
    """Convert Unity Mesh into a glTF mesh with one primitive per submesh."""
    h = MeshHandler(mesh_obj)
    h.process()

    raw_verts = np.asarray(h.m_Vertices, dtype=np.float64)
    if raw_verts.ndim != 2 or raw_verts.shape[1] < 3 or len(raw_verts) == 0:
        raise ValueError(f"Mesh {mesh_obj.m_Name} has no valid vertices")

    # Unity LH (+X right, +Y up, +Z forward) -> glTF RH (-X, +Y, +Z) scaled by `scale`
    verts = np.column_stack([-raw_verts[:, 0] * scale, raw_verts[:, 1] * scale, raw_verts[:, 2] * scale]).astype("<f4")
    if not np.isfinite(verts).all():
        raise ValueError(f"Non-finite vertices in mesh {mesh_obj.m_Name}")

    pos_acc = builder.add_accessor(verts, 5126, "VEC3", target=34962, with_minmax=True)

    attrs: dict[str, int] = {"POSITION": pos_acc}

    raw_norms = getattr(h, "m_Normals", None)
    if raw_norms is not None and len(raw_norms) == len(raw_verts):
        rn = np.asarray(raw_norms, dtype=np.float64)[:, :3]
        n = np.column_stack([-rn[:, 0], rn[:, 1], rn[:, 2]])
        lens = np.linalg.norm(n, axis=1, keepdims=True)
        n = np.where(lens > 1e-8, n / np.maximum(lens, 1e-8), np.array([0.0, 1.0, 0.0]))
        attrs["NORMAL"] = builder.add_accessor(n.astype("<f4"), 5126, "VEC3", target=34962)

    raw_uv = getattr(h, "m_UV0", None)
    if raw_uv is not None and len(raw_uv) == len(raw_verts):
        uv_arr = np.asarray(raw_uv, dtype=np.float64)[:, :2]
        # UnityPy UV0 uses bottom-left origin; glTF 2.0 uses top-left origin -> flip V
        uv_gltf = np.column_stack([uv_arr[:, 0], 1.0 - uv_arr[:, 1]]).astype("<f4")
        if np.isfinite(uv_gltf).all():
            attrs["TEXCOORD_0"] = builder.add_accessor(uv_gltf, 5126, "VEC2", target=34962)

    if skinned:
        raw_idx = getattr(h, "m_BoneIndices", None)
        raw_wts = getattr(h, "m_BoneWeights", None)
        if raw_idx is None or len(raw_idx) != len(raw_verts):
            raise ValueError(f"Skinned mesh {mesh_obj.m_Name} missing bone indices")
        has_weights = raw_wts is not None and len(raw_wts) == len(raw_verts)
        joints = np.zeros((len(raw_verts), 4), dtype="<u2")
        weights = np.zeros((len(raw_verts), 4), dtype="<f4")
        for vi in range(len(raw_verts)):
            ids = raw_idx[vi]
            if isinstance(ids, (int, np.integer)):
                ids = (int(ids),)
            if has_weights:
                ws = raw_wts[vi]
                pairs = [(int(j), float(w)) for j, w in zip(ids, ws) if float(w) > 0.0]
            else:
                # Unity optimizes 1-bone-per-vertex SMRs by dropping BLENDWEIGHT (implicit weight 1.0)
                pairs = [(int(ids[0]), 1.0)] if len(ids) > 0 else [(0, 1.0)]
            pairs.sort(key=lambda x: -x[1])
            pairs = pairs[:4]
            total = sum(w for _, w in pairs)
            if total > 1e-8:
                for k, (j, w) in enumerate(pairs):
                    joints[vi, k] = max(0, j)
                    weights[vi, k] = w / total
            else:
                joints[vi, 0] = 0
                weights[vi, 0] = 1.0
        attrs["JOINTS_0"] = builder.add_accessor(joints, 5123, "VEC4", target=34962)
        attrs["WEIGHTS_0"] = builder.add_accessor(weights, 5126, "VEC4", target=34962)

    sub_tris_list = list(h.get_triangles())
    primitives = []
    tri_total = 0
    for sub_i, sub_tris in enumerate(sub_tris_list):
        if not sub_tris:
            continue
        tris = np.asarray(sub_tris, dtype=np.int64)
        # Flip winding because X is mirrored (LH -> RH)
        flipped = tris[:, [0, 2, 1]].reshape(-1)
        if int(flipped.max()) < 65536:
            idx_acc = builder.add_accessor(flipped.astype("<u2"), 5123, "SCALAR", target=34963)
        else:
            idx_acc = builder.add_accessor(flipped.astype("<u4"), 5125, "SCALAR", target=34963)
        prim: dict[str, Any] = {
            "attributes": dict(attrs),
            "indices": idx_acc,
            "mode": 4,
        }
        mat_pptr = mat_pptrs[sub_i] if sub_i < len(mat_pptrs) else (mat_pptrs[0] if mat_pptrs else None)
        if mat_pptr and mat_pptr.path_id:
            mat_obj = mat_pptr.read()
            prim["material"] = resolve_material(builder, mat_obj, mat_warnings, normal_decodes)
        primitives.append(prim)
        tri_total += int(tris.shape[0])

    if not primitives:
        raise ValueError(f"Mesh {mesh_obj.m_Name} has zero triangles")

    mesh_doc: dict[str, Any] = {"name": str(mesh_obj.m_Name), "primitives": primitives}
    if morph_targets and morph_targets[1]:
        t_names, t_deltas = morph_targets
        target_defs = []
        for delta in t_deltas:
            if delta.shape[0] != len(raw_verts):
                raise ValueError(f"Morph target vertex count mismatch on {mesh_obj.m_Name}: {delta.shape[0]} vs {len(raw_verts)}")
            t_acc = builder.add_accessor(delta.astype("<f4"), 5126, "VEC3", target=34962, with_minmax=True)
            target_defs.append({"POSITION": t_acc})
        for prim in primitives:
            prim["targets"] = [dict(td) for td in target_defs]
        mesh_doc["weights"] = [0.0] * len(target_defs)
        mesh_doc["extras"] = {"targetNames": list(t_names)}

    mesh_idx = len(builder.meshes)
    builder.meshes.append(mesh_doc)
    return mesh_idx, tri_total, verts.min(axis=0).astype(np.float64), verts.max(axis=0).astype(np.float64)


def compute_node_worlds_and_locals(
    nodes_meta: list[dict[str, Any]],
    raw_world_mats: np.ndarray,
    scale: float,
) -> tuple[np.ndarray, np.ndarray]:
    """Transform Unity LH world matrices into glTF RH world and local matrices."""
    # Basis change C = diag(-scale, scale, scale, 1)
    c = np.diag([-scale, scale, scale, 1.0])
    c_inv = np.diag([-1.0 / scale, 1.0 / scale, 1.0 / scale, 1.0])
    world = c @ raw_world_mats @ c_inv
    local = world.copy()
    for n in nodes_meta:
        i = n["index"]
        p = n["parentIndex"]
        if p >= 0:
            local[i] = np.linalg.solve(world[p], world[i])
    return world, local


def load_rig_samples(samples_path: Path, meta: dict[str, Any]) -> list[dict[str, Any]]:
    n_nodes = meta["nodeCount"]
    n_rend = meta["rendererCount"]
    clips_out = []
    with samples_path.open("rb") as f:
        fn, fr, fc = struct.unpack("<iii", f.read(12))
        assert fn == n_nodes and fr == n_rend and fc == len(meta["clips"]), (
            f"rig_samples.bin header mismatch: {(fn, fr, fc)} vs {(n_nodes, n_rend, len(meta['clips']))}"
        )
        for c_meta in meta["clips"]:
            fcount = c_meta["frameCount"]
            mats = np.empty((fcount, n_nodes, 4, 4), dtype=np.float64)
            vis = np.empty((fcount, n_rend), dtype=np.uint8)
            for fr_i in range(fcount):
                raw_m = np.frombuffer(f.read(n_nodes * 12 * 4), dtype="<f4").reshape(n_nodes, 3, 4)
                mats[fr_i] = np.eye(4, dtype=np.float64)
                mats[fr_i, :, :3, :] = raw_m
                vis[fr_i] = np.frombuffer(f.read(n_rend), dtype=np.uint8)
            clips_out.append({
                "meta": c_meta,
                "mats": mats,
                "vis": vis,
            })
        leftover = f.read(1)
        if leftover:
            raise ValueError("Unexpected trailing bytes in rig_samples.bin")
    return clips_out


def load_unit_scale() -> float:
    if DEFAULT_AGNES_UNIT_PATH.is_file():
        data = json.loads(DEFAULT_AGNES_UNIT_PATH.read_text(encoding="utf-8"))
        val = float(data.get("unit_per_tts_scale", 0.0))
        if val > 0:
            return val
    raise RuntimeError(f"Calibration file missing or invalid: {DEFAULT_AGNES_UNIT_PATH}. Run Agnes calibration first.")


def build_single_glb(
    bundle_env,
    meta: dict[str, Any],
    clip_samples: list[dict[str, Any]] | None,
    scale: float,
    include_hidden_renderers: bool,
    ground_y_offset: float,
    center_xz_offset: tuple[float, float],
    investigator_id: str,
    smr_by_path: dict[str, Any],
    mr_by_path: dict[str, tuple[Any, Any]],
    yaw_deg: float = 0.0,
    static_exclude_renderers: set[str] | None = None,
    clip_visibility_overrides: dict[str, dict[str, bool]] | None = None,
    blendshape_samples: dict[str, Any] | None = None,
    export_blendshapes_for_smrs: set[str] | None = None,
) -> tuple[bytes, dict[str, Any]]:
    builder = GlbBuilder()
    mat_warnings: list[str] = []
    normal_decodes: dict[str, str] = {}
    reflection_warnings: list[str] = []

    nodes_meta = meta["nodes"]
    n_nodes = len(nodes_meta)
    rest_raw = np.stack([row_major_to_mat4(n["restWorldMatrix"]) for n in nodes_meta], axis=0)
    rest_world, rest_local = compute_node_worlds_and_locals(nodes_meta, rest_raw, scale)

    # Decompose rest locals
    rest_t = np.zeros((n_nodes, 3), dtype=np.float64)
    rest_q = np.zeros((n_nodes, 4), dtype=np.float64)
    rest_s = np.ones((n_nodes, 3), dtype=np.float64)
    node_reflected = [False] * n_nodes

    children_map: dict[int, list[int]] = {i: [] for i in range(n_nodes)}
    root_child_indices: list[int] = []
    for n in nodes_meta:
        i = n["index"]
        p = n["parentIndex"]
        if p >= 0:
            children_map[p].append(i)
        else:
            root_child_indices.append(i)
        t, q, s, refl = decompose_trs(rest_local[i])
        rest_t[i] = t
        rest_q[i] = q
        rest_s[i] = s
        node_reflected[i] = refl
        if refl:
            reflection_warnings.append(n["hierarchyPath"])

    # Create glTF nodes for the rig hierarchy (index 0..n_nodes-1 match SampleRig indices!)
    for n in nodes_meta:
        i = n["index"]
        node_doc: dict[str, Any] = {"name": n["name"]}
        if np.linalg.norm(rest_t[i]) > 1e-7:
            node_doc["translation"] = [float(x) for x in rest_t[i]]
        if np.linalg.norm(rest_q[i] - np.array([0, 0, 0, 1])) > 1e-7:
            node_doc["rotation"] = [float(x) for x in rest_q[i]]
        if np.linalg.norm(rest_s[i] - np.array([1, 1, 1])) > 1e-7:
            node_doc["scale"] = [float(x) for x in rest_s[i]]
        if children_map[i]:
            node_doc["children"] = children_map[i]
        builder.nodes.append(node_doc)

    # Basis change matrices for bindposes
    c = np.diag([-scale, scale, scale, 1.0])
    c_inv = np.diag([-1.0 / scale, 1.0 / scale, 1.0 / scale, 1.0])

    # Track renderer -> dedicated child mesh node index (for visibility STEP scale toggling in animated GLB)
    renderer_toggle_nodes: dict[int, tuple[int, bool, str, str]] = {}  # rendererIndex -> (nodeIdx, defaultVisible, goName, hpath)
    renderer_morph_nodes: list[tuple[int, str, str, list[str]]] = []  # (nodeIdx, goName, hpath, targetNames)
    total_tris = 0
    mesh_count = 0
    morph_targets_total = 0
    skipped_hidden = []
    excluded_static = []
    missing_lookup = []
    all_bone_nodes_used = set()

    # Attach SkinnedMeshRenderers
    for smr_m in meta["smrs"]:
        r_idx = smr_m["rendererIndex"]
        hpath = smr_m["hierarchyPath"]
        go_name = smr_m["goName"]
        if not include_hidden_renderers and _renderer_matches(static_exclude_renderers, hpath, go_name):
            excluded_static.append(hpath)
            continue
        default_vis = bool(smr_m["enabledAtRest"] and smr_m["activeAtRest"])
        vis_rule = _lookup_vis_override(clip_visibility_overrides, hpath, go_name)
        if include_hidden_renderers and vis_rule and "__rest__" in vis_rule:
            default_vis = bool(vis_rule["__rest__"])
        if not include_hidden_renderers and not default_vis:
            skipped_hidden.append(hpath)
            continue

        u_smr = smr_by_path.get(hpath)
        if u_smr is None:
            # Fallback match by meshName if hierarchy path had duplicate/suffix differences
            cands = [v for k, v in smr_by_path.items() if k.endswith("/" + go_name) or k == go_name]
            if len(cands) == 1:
                u_smr = cands[0]
            else:
                missing_lookup.append(f"SMR:{hpath}")
                continue

        mesh_obj = u_smr.m_Mesh.read()
        morph_targets_arg = None
        if include_hidden_renderers and _renderer_matches(export_blendshapes_for_smrs, hpath, go_name):
            expected_vc = int(mesh_obj.m_VertexData.m_VertexCount)
            t_names, t_deltas = extract_mesh_morph_deltas(mesh_obj, expected_vc, scale)
            if t_deltas:
                morph_targets_arg = (t_names, t_deltas)
                morph_targets_total += len(t_deltas)

        mesh_idx, tris, _, _ = build_mesh_primitives(
            builder, mesh_obj, list(u_smr.m_Materials), scale, skinned=True,
            mat_warnings=mat_warnings, normal_decodes=normal_decodes,
            morph_targets=morph_targets_arg,
        )
        total_tris += tris
        mesh_count += 1

        # Create per-SMR skin (supports heterogeneous bone sets across SMRs!)
        bone_nodes = smr_m["boneNodeIndices"]
        if any(b < 0 for b in bone_nodes):
            raise ValueError(f"SMR {hpath} references unresolved bone node index")
        all_bone_nodes_used.update(bone_nodes)
        flat_bp = np.asarray(smr_m["bindposes"], dtype=np.float64).reshape(len(bone_nodes), 4, 4)
        ibm_gltf = np.stack([mat4_to_gltf_col_major(c @ bp @ c_inv) for bp in flat_bp], axis=0)
        ibm_acc = builder.add_accessor(ibm_gltf, 5126, "MAT4")
        skin_idx = len(builder.skins)
        skin_doc: dict[str, Any] = {
            "name": f"skin_{go_name}",
            "inverseBindMatrices": ibm_acc,
            "joints": list(bone_nodes),
        }
        if smr_m.get("rootBoneNodeIndex", -1) >= 0:
            skin_doc["skeleton"] = int(smr_m["rootBoneNodeIndex"])
        builder.skins.append(skin_doc)

        # Put skinned mesh on a dedicated root-level child node so bone transforms never double-transform vertices
        # and visibility STEP scaling cleanly collapses/hides the mesh without disturbing skeleton nodes.
        toggle_node_idx = len(builder.nodes)
        toggle_doc: dict[str, Any] = {
            "name": f"smr_{go_name}",
            "mesh": mesh_idx,
            "skin": skin_idx,
        }
        if include_hidden_renderers and not default_vis:
            toggle_doc["scale"] = [0.0, 0.0, 0.0]
        builder.nodes.append(toggle_doc)
        root_child_indices.append(toggle_node_idx)
        renderer_toggle_nodes[r_idx] = (toggle_node_idx, default_vis, go_name, hpath)
        if morph_targets_arg:
            renderer_morph_nodes.append((toggle_node_idx, go_name, hpath, morph_targets_arg[0]))

    # Attach MeshRenderers as children of their exact Transform node
    for mr_m in meta["mrs"]:
        r_idx = mr_m["rendererIndex"]
        hpath = mr_m["hierarchyPath"]
        go_name = mr_m["goName"]
        if not include_hidden_renderers and _renderer_matches(static_exclude_renderers, hpath, go_name):
            excluded_static.append(hpath)
            continue
        default_vis = bool(mr_m["enabledAtRest"] and mr_m["activeAtRest"])
        vis_rule = _lookup_vis_override(clip_visibility_overrides, hpath, go_name)
        if include_hidden_renderers and vis_rule and "__rest__" in vis_rule:
            default_vis = bool(vis_rule["__rest__"])
        if not include_hidden_renderers and not default_vis:
            skipped_hidden.append(hpath)
            continue

        entry = mr_by_path.get(hpath)
        if entry is None:
            cands = [v for k, v in mr_by_path.items() if k.endswith("/" + go_name) or k == go_name]
            if len(cands) == 1:
                entry = cands[0]
            else:
                missing_lookup.append(f"MR:{hpath}")
                continue

        u_mr, u_mf = entry
        mesh_obj = u_mf.m_Mesh.read()
        mesh_idx, tris, _, _ = build_mesh_primitives(
            builder, mesh_obj, list(u_mr.m_Materials), scale, skinned=False,
            mat_warnings=mat_warnings, normal_decodes=normal_decodes,
        )
        total_tris += tris
        mesh_count += 1

        parent_node_idx = mr_m["nodeIndex"]
        toggle_node_idx = len(builder.nodes)
        toggle_doc = {
            "name": f"mr_{go_name}",
            "mesh": mesh_idx,
        }
        if include_hidden_renderers and not default_vis:
            toggle_doc["scale"] = [0.0, 0.0, 0.0]
        builder.nodes.append(toggle_doc)
        builder.nodes[parent_node_idx].setdefault("children", []).append(toggle_node_idx)
        renderer_toggle_nodes[r_idx] = (toggle_node_idx, default_vis, go_name, hpath)

    # Wrapper root node centers XZ, grounds feet at Y=0, and optionally rotates around Y
    # so the character faces glTF +Z (consistent with Agnes Baker reference).
    root_idx = len(builder.nodes)
    root_doc: dict[str, Any] = {
        "name": investigator_id,
        "translation": [float(center_xz_offset[0]), float(ground_y_offset), float(center_xz_offset[1])],
        "children": root_child_indices,
    }
    if abs(yaw_deg) > 1e-3:
        half = math.radians(yaw_deg) * 0.5
        root_doc["rotation"] = [0.0, float(math.sin(half)), 0.0, float(math.cos(half))]
        # Rotate XZ centering offset by the same yaw so the character stays centered at origin
        cy, sy = math.cos(math.radians(yaw_deg)), math.sin(math.radians(yaw_deg))
        ox, oz = float(center_xz_offset[0]), float(center_xz_offset[1])
        root_doc["translation"] = [ox * cy + oz * sy, float(ground_y_offset), -ox * sy + oz * cy]
    builder.nodes.append(root_doc)

    # Add Animations (for animated GLB only)
    clip_reports = []
    if clip_samples:
        # Build per-clip effective visibility matrices (applying optional explicit overrides
        # grounded in TTSAssetBundleEffects) without mutating caller's arrays.
        effective_vis_list: list[np.ndarray] = []
        vis_overrides_applied: list[str] = []
        for cs_check in clip_samples:
            cname_chk = cs_check["meta"]["name"]
            vmat = cs_check["vis"].copy()
            for r_idx, (_, _, go_name, hpath) in renderer_toggle_nodes.items():
                rule = _lookup_vis_override(clip_visibility_overrides, hpath, go_name)
                if rule and cname_chk in rule:
                    vmat[:, r_idx] = 1 if rule[cname_chk] else 0
                    vis_overrides_applied.append(f"{cname_chk}:{go_name}={int(bool(rule[cname_chk]))}")
            effective_vis_list.append(vmat)

        # Compute renderers whose visibility ever changes or differs from default in ANY clip,
        # so we emit deterministic STEP scale tracks on every clip (safe for clip switching
        # in clients that only call mixer.stopAllAction() without restoring rest state).
        ever_toggled_renderers: set[int] = set()
        for r_idx, (_, default_vis, go_name, hpath) in renderer_toggle_nodes.items():
            default_val = 1 if default_vis else 0
            rule = _lookup_vis_override(clip_visibility_overrides, hpath, go_name)
            if rule:
                ever_toggled_renderers.add(r_idx)
                continue
            for vmat_check in effective_vis_list:
                if not np.all(vmat_check[:, r_idx] == default_val):
                    ever_toggled_renderers.add(r_idx)
                    break

        # Track SMRs that ever have non-zero morph weights so every clip emits deterministic weights
        ever_morphed_nodes: set[int] = set()
        if blendshape_samples and renderer_morph_nodes:
            for t_node, go_name, hpath, t_names in renderer_morph_nodes:
                bs_rec = blendshape_samples.get(hpath) or blendshape_samples.get(go_name)
                if not bs_rec:
                    continue
                for cs_check in clip_samples:
                    w_arr = bs_rec["clips"].get(cs_check["meta"]["name"])
                    if w_arr is not None and w_arr.size > 0 and float(np.max(np.abs(w_arr))) > 1e-5:
                        ever_morphed_nodes.add(t_node)
                        break

        for cs_idx, cs in enumerate(clip_samples):
            c_meta = cs["meta"]
            cname = c_meta["name"]
            duration = float(c_meta["duration"])
            fcount = int(c_meta["frameCount"])
            mats_raw = cs["mats"]  # (fcount, n_nodes, 4, 4)
            vis_arr = effective_vis_list[cs_idx]    # (fcount, n_rend)

            if duration <= 0.0:
                duration = 1.0 / 30.0
            times_arr = np.linspace(0.0, duration, fcount, dtype="<f4")

            # Transform all frames into glTF local matrices
            c_inv_mat = c_inv
            worlds = c @ mats_raw @ c_inv_mat  # broadcasts over (fcount, n_nodes, 4, 4)
            locals_seq = worlds.copy()
            for n in nodes_meta:
                i = n["index"]
                p = n["parentIndex"]
                if p >= 0:
                    locals_seq[:, i] = np.linalg.solve(worlds[:, p], worlds[:, i])

            # Check motion amplitude (max world delta across nodes excluding wrapper translation)
            max_world_delta = float(np.max(np.abs(worlds - worlds[0])))
            # Check visibility changes
            vis_changed = False
            for r_idx, (t_node, default_vis, _, _) in renderer_toggle_nodes.items():
                if np.any(vis_arr[:, r_idx] != vis_arr[0, r_idx]) or bool(vis_arr[0, r_idx]) != default_vis:
                    vis_changed = True

            # Skip empty/zero-delta check failures: faithfully preserve source static poses!
            clip_status = "animated_verified" if (max_world_delta > 1e-3 or vis_changed) else "source_static_pose"

            # Add time accessor lazily if any channel uses full frame times
            full_times_acc: int | None = None
            two_times_acc: int | None = None

            def get_full_times() -> int:
                nonlocal full_times_acc
                if full_times_acc is None:
                    full_times_acc = builder.add_accessor(times_arr, 5126, "SCALAR", with_minmax=True)
                return full_times_acc

            def get_two_times() -> int:
                nonlocal two_times_acc
                if two_times_acc is None:
                    two_times_acc = builder.add_accessor(np.array([0.0, duration], dtype="<f4"), 5126, "SCALAR", with_minmax=True)
                return two_times_acc

            channels = []
            samplers = []

            for i in range(n_nodes):
                f_t = np.empty((fcount, 3), dtype=np.float64)
                f_q = np.empty((fcount, 4), dtype=np.float64)
                f_s = np.empty((fcount, 3), dtype=np.float64)
                for fr_i in range(fcount):
                    tt, qq, ss, _ = decompose_trs(locals_seq[fr_i, i])
                    f_t[fr_i] = tt
                    f_q[fr_i] = qq
                    f_s[fr_i] = ss

                # Quaternion sign continuity across frames
                if fcount > 1:
                    dots = np.sum(f_q[:-1] * f_q[1:], axis=1)
                    signs = np.cumprod(np.where(dots < 0.0, -1.0, 1.0))
                    f_q[1:] *= signs[:, None]

                def emit_channel(path: str, vals: np.ndarray, rest_val: np.ndarray, tol: float, vec_type: str, interp: str = "LINEAR"):
                    is_const = float(np.max(np.abs(vals - vals[0]))) < tol
                    if path == "rotation":
                        # Align constant comparison against rest quaternion accounting for double-cover
                        diff_pos = float(np.max(np.abs(vals[0] - rest_val)))
                        diff_neg = float(np.max(np.abs(vals[0] + rest_val)))
                        diff_rest = min(diff_pos, diff_neg)
                    else:
                        diff_rest = float(np.max(np.abs(vals[0] - rest_val)))
                    if is_const and diff_rest < tol:
                        return
                    if is_const:
                        in_acc = get_two_times()
                        out_data = np.stack([vals[0], vals[0]], axis=0).astype("<f4")
                    else:
                        in_acc = get_full_times()
                        out_data = vals.astype("<f4")
                    out_acc = builder.add_accessor(out_data, 5126, vec_type)
                    samplers.append({"input": in_acc, "output": out_acc, "interpolation": interp})
                    channels.append({"sampler": len(samplers) - 1, "target": {"node": i, "path": path}})

                emit_channel("translation", f_t, rest_t[i], 1e-5, "VEC3")
                emit_channel("rotation", f_q, rest_q[i], 1e-5, "VEC4")
                emit_channel("scale", f_s, rest_s[i], 1e-4, "VEC3")

            # Animated visibility toggles on dedicated renderer nodes (STEP interpolation)
            for r_idx, (t_node, default_vis, _, _) in renderer_toggle_nodes.items():
                vcol = vis_arr[:, r_idx]
                default_val = 1 if default_vis else 0
                if r_idx not in ever_toggled_renderers and np.all(vcol == default_val):
                    continue
                scales = np.where(vcol[:, None] > 0, 1.0, 0.0).repeat(3, axis=1).astype("<f4")
                if np.all(vcol == vcol[0]):
                    in_acc = get_two_times()
                    out_acc = builder.add_accessor(scales[[0, 0]], 5126, "VEC3")
                else:
                    in_acc = get_full_times()
                    out_acc = builder.add_accessor(scales, 5126, "VEC3")
                samplers.append({"input": in_acc, "output": out_acc, "interpolation": "STEP"})
                channels.append({"sampler": len(samplers) - 1, "target": {"node": t_node, "path": "scale"}})

            # Animated BlendShape / morph target weights (core glTF 2.0 SCALAR stream, frame-major)
            morph_ch_count = 0
            morph_max_weight = 0.0
            if blendshape_samples and renderer_morph_nodes:
                for t_node, go_name, hpath, t_names in renderer_morph_nodes:
                    if t_node not in ever_morphed_nodes:
                        continue
                    bs_rec = blendshape_samples.get(hpath) or blendshape_samples.get(go_name)
                    M = len(t_names)
                    w_arr = bs_rec["clips"].get(cname) if bs_rec else None
                    if w_arr is None or w_arr.shape != (fcount, M):
                        zeros = np.zeros((2 * M,), dtype="<f4")
                        in_acc = get_two_times()
                        out_acc = builder.add_accessor(zeros, 5126, "SCALAR")
                    else:
                        # Map Unity blendshape order by name in case order ever differs
                        src_names = bs_rec["names"]
                        if src_names != t_names:
                            mapped = np.zeros((fcount, M), dtype="<f4")
                            src_idx = {nm: k for k, nm in enumerate(src_names)}
                            for k, nm in enumerate(t_names):
                                if nm in src_idx:
                                    mapped[:, k] = w_arr[:, src_idx[nm]]
                            w_arr = mapped
                        w_arr = np.clip(w_arr.astype("<f4"), 0.0, 1.0)
                        morph_max_weight = max(morph_max_weight, float(w_arr.max()))
                        is_const_w = float(np.max(np.abs(w_arr - w_arr[0:1]))) < 1e-5
                        if is_const_w:
                            in_acc = get_two_times()
                            out_data = np.concatenate([w_arr[0], w_arr[0]], axis=0).astype("<f4")
                        else:
                            in_acc = get_full_times()
                            out_data = w_arr.reshape(-1).astype("<f4")
                        out_acc = builder.add_accessor(out_data, 5126, "SCALAR")
                    samplers.append({"input": in_acc, "output": out_acc, "interpolation": "LINEAR"})
                    channels.append({"sampler": len(samplers) - 1, "target": {"node": t_node, "path": "weights"}})
                    morph_ch_count += 1

            builder.animations.append({
                "name": cname,
                "channels": channels,
                "samplers": samplers,
            })
            clip_reports.append({
                "name": cname,
                "duration_s": round(duration, 4),
                "frame_count": fcount,
                "channel_count": len(channels),
                "morph_channels": morph_ch_count,
                "morph_max_weight": round(morph_max_weight, 4),
                "max_world_delta": round(max_world_delta, 5),
                "visibility_changed": vis_changed,
                "status": clip_status,
            })

    glb_bytes = builder.to_glb_bytes(root_nodes=[root_idx], scene_name="Scene")
    report = {
        "bytes": len(glb_bytes),
        "triangles": total_tris,
        "meshes": mesh_count,
        "materials": len(builder.materials),
        "textures": len(builder.textures),
        "skins": len(builder.skins),
        "bones_referenced": len(all_bone_nodes_used),
        "nodes": len(builder.nodes),
        "morph_targets_total": morph_targets_total,
        "skipped_hidden_renderers": skipped_hidden,
        "excluded_static_renderers": excluded_static,
        "missing_lookup": missing_lookup,
        "normal_decodes": normal_decodes,
        "reflection_nodes": reflection_warnings,
        "material_warnings": sorted(set(mat_warnings)),
        "clips": clip_reports,
    }
    return glb_bytes, report


def compute_true_rest_bounds(
    meta: dict[str, Any],
    smr_by_path: dict[str, Any],
    mr_by_path: dict[str, tuple[Any, Any]],
    exclude_renderers: set[str] | None = None,
) -> tuple[np.ndarray, np.ndarray]:
    """Compute exact Unity world-space rest bounding box via skinning (bones * bindposes) and MR transforms."""
    nodes_meta = meta["nodes"]
    world_mats = [row_major_to_mat4(n["restWorldMatrix"]) for n in nodes_meta]
    min_v = np.array([np.inf, np.inf, np.inf], dtype=np.float64)
    max_v = np.array([-np.inf, -np.inf, -np.inf], dtype=np.float64)
    found_any = False

    def collect_smr(smr_m: dict[str, Any]) -> None:
        nonlocal min_v, max_v, found_any
        hpath = smr_m["hierarchyPath"]
        u_smr = smr_by_path.get(hpath)
        if u_smr is None:
            cands = [v for k, v in smr_by_path.items() if k.endswith("/" + smr_m["goName"]) or k == smr_m["goName"]]
            if len(cands) == 1:
                u_smr = cands[0]
        if u_smr is None:
            return
        mesh_obj = u_smr.m_Mesh.read()
        h = MeshHandler(mesh_obj)
        h.process()
        verts = np.asarray(h.m_Vertices, dtype=np.float64)
        if len(verts) == 0:
            return
        bone_nodes = smr_m["boneNodeIndices"]
        bps = np.asarray(smr_m["bindposes"], dtype=np.float64).reshape(len(bone_nodes), 4, 4)
        skin_mats = np.stack([world_mats[bi] @ bps[k] for k, bi in enumerate(bone_nodes)], axis=0)
        # Compute skinned vertex positions (stride if huge mesh)
        idxs = np.arange(0, len(verts), max(1, len(verts) // 1500))
        vh = np.ones((len(idxs), 4), dtype=np.float64)
        vh[:, :3] = verts[idxs]
        out_p = np.zeros((len(idxs), 3), dtype=np.float64)
        for out_k, vi in enumerate(idxs):
            if h.m_BoneIndices is None:
                out_p[out_k] = (world_mats[smr_m["nodeIndex"]] @ vh[out_k])[:3]
                continue
            b_ids = h.m_BoneIndices[vi]
            if isinstance(b_ids, (int, np.integer)):
                b_ids = (int(b_ids),)
            if h.m_BoneWeights is None:
                # Unity 1-bone-per-vertex SMR omits BLENDWEIGHT channel -> implicit weight 1.0
                b_ws = (1.0,) * len(b_ids)
            else:
                b_ws = h.m_BoneWeights[vi]
            wsum = 0.0
            acc = np.zeros(3, dtype=np.float64)
            for j, w in zip(b_ids, b_ws):
                wf = float(w)
                if wf > 0.0 and 0 <= int(j) < len(skin_mats):
                    acc += wf * (skin_mats[int(j)] @ vh[out_k])[:3]
                    wsum += wf
            if wsum > 1e-8:
                out_p[out_k] = acc / wsum
            else:
                out_p[out_k] = (world_mats[smr_m["nodeIndex"]] @ vh[out_k])[:3]
        finite = np.isfinite(out_p).all(axis=1)
        if finite.any():
            min_v = np.minimum(min_v, out_p[finite].min(axis=0))
            max_v = np.maximum(max_v, out_p[finite].max(axis=0))
            found_any = True

    def collect_mr(mr_m: dict[str, Any]) -> None:
        nonlocal min_v, max_v, found_any
        hpath = mr_m["hierarchyPath"]
        entry = mr_by_path.get(hpath)
        if entry is None:
            cands = [v for k, v in mr_by_path.items() if k.endswith("/" + mr_m["goName"]) or k == mr_m["goName"]]
            if len(cands) == 1:
                entry = cands[0]
        if entry is None:
            return
        _, u_mf = entry
        mesh_obj = u_mf.m_Mesh.read()
        h = MeshHandler(mesh_obj)
        h.process()
        verts = np.asarray(h.m_Vertices, dtype=np.float64)
        if len(verts) == 0:
            return
        idxs = np.arange(0, len(verts), max(1, len(verts) // 1000))
        vh = np.ones((len(idxs), 4), dtype=np.float64)
        vh[:, :3] = verts[idxs]
        wm = world_mats[mr_m["nodeIndex"]]
        out_p = (wm @ vh.T).T[:, :3]
        finite = np.isfinite(out_p).all(axis=1)
        if finite.any():
            min_v = np.minimum(min_v, out_p[finite].min(axis=0))
            max_v = np.maximum(max_v, out_p[finite].max(axis=0))
            found_any = True

    for smr_m in meta.get("smrs", []):
        if _renderer_matches(exclude_renderers, smr_m["hierarchyPath"], smr_m["goName"]):
            continue
        if smr_m["enabledAtRest"] and smr_m["activeAtRest"]:
            collect_smr(smr_m)
    for mr_m in meta.get("mrs", []):
        if _renderer_matches(exclude_renderers, mr_m["hierarchyPath"], mr_m["goName"]):
            continue
        if mr_m["enabledAtRest"] and mr_m["activeAtRest"]:
            collect_mr(mr_m)
    if not found_any:
        for smr_m in meta.get("smrs", []):
            if _renderer_matches(exclude_renderers, smr_m["hierarchyPath"], smr_m["goName"]):
                continue
            collect_smr(smr_m)
        for mr_m in meta.get("mrs", []):
            if _renderer_matches(exclude_renderers, mr_m["hierarchyPath"], mr_m["goName"]):
                continue
            collect_mr(mr_m)
    if not found_any:
        return np.zeros(3, dtype=np.float64), np.array([0.0, 1.0, 0.0], dtype=np.float64)
    return min_v, max_v


def detect_auto_yaw_deg(meta: dict[str, Any]) -> float:
    """Detect if the character's rest foot->toe vector points -Z (backward) and return 180.0 deg if so."""
    def find_pos(substrs: tuple[str, ...]) -> np.ndarray | None:
        for sub in substrs:
            for n in meta.get("nodes", []):
                nm = n["name"].lower()
                if sub in nm:
                    m = n["restWorldMatrix"]
                    return np.array([m[3], m[7], m[11]], dtype=np.float64)
        return None

    lfoot = find_pos(("leftfoot", "foot_l", "b_foot_l"))
    ltoe = find_pos(("lefttoe", "toebase_l", "ball_l", "b_ball_l"))
    rfoot = find_pos(("rightfoot", "foot_r", "b_foot_r"))
    rtoe = find_pos(("righttoe", "toebase_r", "ball_r", "b_ball_r"))
    vecs = []
    if lfoot is not None and ltoe is not None:
        vecs.append(ltoe - lfoot)
    if rfoot is not None and rtoe is not None:
        vecs.append(rtoe - rfoot)
    if not vecs:
        return 0.0
    avg = np.mean(vecs, axis=0)
    # In Unity -> glTF basis C = diag(-s, s, s), Z sign is preserved!
    if avg[2] < -0.02 and abs(avg[2]) >= abs(avg[0]) * 0.5:
        return 180.0
    return 0.0


def convert_to_glbs(
    investigator_id: str,
    bundle_path: Path,
    rig_dir: Path,
    out_static: Path,
    out_anim: Path,
    tts_scale: float,
    unit_scale: float | None = None,
    yaw_deg: float | None = None,
    static_exclude_renderers: set[str] | None = None,
    clip_visibility_overrides: dict[str, dict[str, bool]] | None = None,
    blendshape_samples: dict[str, Any] | None = None,
    export_blendshapes_for_smrs: set[str] | None = None,
    out_area: str = "private",
) -> dict[str, Any]:
    out_static = assert_allowed_write(out_static, out_area)
    out_anim = assert_allowed_write(out_anim, out_area)
    ensure_lab_dir(out_static.parent, out_area)

    meta_path = rig_dir / "rig_meta.json"
    samples_path = rig_dir / "rig_samples.bin"
    meta = json.loads(meta_path.read_text(encoding="utf-8"))
    clip_samples = load_rig_samples(samples_path, meta)
    if blendshape_samples is None and export_blendshapes_for_smrs:
        blendshape_samples = load_blendshape_samples(rig_dir)

    env = UnityPy.load(str(bundle_path))
    smr_by_path, mr_by_path, _, _ = build_unitypy_lookup(env)

    # Compute exact Unity world-space rest bounds via bindposes (immune to BakeMesh scale quirks)
    bmin_u, bmax_u = compute_true_rest_bounds(meta, smr_by_path, mr_by_path, exclude_renderers=static_exclude_renderers)
    rest_height_unity = float(bmax_u[1] - bmin_u[1])

    if unit_scale is None:
        unit_scale = load_unit_scale()
    scale = float(unit_scale) * float(tts_scale)

    # Note X is negated in glTF conversion
    gltf_min_x = min(float(-bmin_u[0] * scale), float(-bmax_u[0] * scale))
    gltf_max_x = max(float(-bmin_u[0] * scale), float(-bmax_u[0] * scale))
    gltf_min_y = float(bmin_u[1] * scale)
    gltf_max_y = float(bmax_u[1] * scale)
    gltf_min_z = float(bmin_u[2] * scale)
    gltf_max_z = float(bmax_u[2] * scale)

    rest_height_m = gltf_max_y - gltf_min_y
    center_xz = (-0.5 * (gltf_min_x + gltf_max_x), -0.5 * (gltf_min_z + gltf_max_z))
    ground_y = -gltf_min_y

    # Check if idle clip frame 0 has a dramatically different bottom Y (for info/warnings)
    idle_height_note = None
    for cs in clip_samples:
        c_meta = cs["meta"]
        if "idle" in c_meta["name"].lower() and len(cs["mats"]) > 0:
            # Compute head/bone Y range delta from rest in idle frame 0
            ys0 = cs["mats"][0, :, 1, 3] * scale
            idle_height_note = {
                "clip": c_meta["name"],
                "bone_y_span_m": round(float(ys0.max() - ys0.min()), 4),
            }
            break

    auto_yaw = detect_auto_yaw_deg(meta) if yaw_deg is None else float(yaw_deg)

    static_bytes, static_report = build_single_glb(
        env, meta, clip_samples=None, scale=scale, include_hidden_renderers=False,
        ground_y_offset=ground_y, center_xz_offset=center_xz, investigator_id=investigator_id,
        smr_by_path=smr_by_path, mr_by_path=mr_by_path, yaw_deg=auto_yaw,
        static_exclude_renderers=static_exclude_renderers,
    )
    out_static.write_bytes(static_bytes)

    anim_bytes = None
    anim_report = None
    if clip_samples:
        anim_bytes, anim_report = build_single_glb(
            env, meta, clip_samples=clip_samples, scale=scale, include_hidden_renderers=True,
            ground_y_offset=ground_y, center_xz_offset=center_xz, investigator_id=investigator_id,
            smr_by_path=smr_by_path, mr_by_path=mr_by_path, yaw_deg=auto_yaw,
            clip_visibility_overrides=clip_visibility_overrides,
            blendshape_samples=blendshape_samples,
            export_blendshapes_for_smrs=export_blendshapes_for_smrs,
        )
        out_anim.write_bytes(anim_bytes)

    warnings = []
    if rest_height_m < 1.1 or rest_height_m > 2.6:
        warnings.append(f"unusual_height_m:{rest_height_m:.3f}")
    if static_report["missing_lookup"]:
        warnings.append(f"static_missing_lookup:{static_report['missing_lookup']}")
    if anim_report and anim_report["missing_lookup"]:
        warnings.append(f"anim_missing_lookup:{anim_report['missing_lookup']}")
    if static_report["reflection_nodes"]:
        warnings.append(f"reflection_nodes:{len(static_report['reflection_nodes'])}")

    return {
        "id": investigator_id,
        "tts_scale": tts_scale,
        "unit_scale": round(unit_scale, 6),
        "applied_scale": round(scale, 6),
        "rest_height_unity": round(rest_height_unity, 6),
        "rest_height_m": round(rest_height_m, 4),
        "ground_y_offset": round(ground_y, 5),
        "center_xz_offset": [round(center_xz[0], 5), round(center_xz[1], 5)],
        "yaw_deg": auto_yaw,
        "idle_height_note": idle_height_note,
        "static": static_report,
        "animated": anim_report,
        "warnings": warnings,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Build static and animated GLB candidates from Unity rig samples")
    parser.add_argument("--id", required=True)
    parser.add_argument("--bundle", required=True)
    parser.add_argument("--rig-dir", required=True)
    parser.add_argument("--out-static", required=True)
    parser.add_argument("--out-anim", required=True)
    parser.add_argument("--tts-scale", type=float, required=True)
    parser.add_argument("--unit-scale", type=float, default=None)
    parser.add_argument("--report", default=None)
    args = parser.parse_args()

    res = convert_to_glbs(
        investigator_id=args.id,
        bundle_path=Path(args.bundle),
        rig_dir=Path(args.rig_dir),
        out_static=Path(args.out_static),
        out_anim=Path(args.out_anim),
        tts_scale=args.tts_scale,
        unit_scale=args.unit_scale,
    )
    if args.report:
        rp = assert_allowed_write(args.report, "artifacts")
        ensure_lab_dir(rp.parent, "artifacts")
        rp.write_text(json.dumps(res, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps({
        "id": res["id"],
        "rest_height_m": res["rest_height_m"],
        "static_bytes": res["static"]["bytes"],
        "static_tris": res["static"]["triangles"],
        "anim_bytes": res["animated"]["bytes"] if res["animated"] else 0,
        "anim_clips": len(res["animated"]["clips"]) if res["animated"] else 0,
        "warnings": res["warnings"],
    }, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
