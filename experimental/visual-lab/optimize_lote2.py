"""Isolated geometry + core glTF 2.0 texture optimizer (Lot 2: winifred, calvin, peter, silas)."""
from __future__ import annotations

import argparse
import datetime as dt
import io
import json
import struct
import subprocess
import sys
import time
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from lab_paths import (  # noqa: E402
    BLENDER_EXE,
    OPT_LOTE2_ARTIFACTS_DIR,
    OPT_LOTE2_IDS,
    OPT_LOTE2_PRIVATE_DIR,
    PROJECT_ROOT,
    assert_allowed_write,
    assert_in_r2_scope,
    ensure_lab_dir,
    sha256_file,
    verify_git_ignore,
)
from validate_glb import validate_glb  # noqa: E402

COMP_DTYPES = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
TYPE_COUNTS = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT2": 4, "MAT3": 9, "MAT4": 16}

PROFILES: dict[str, dict[str, Any]] = {
    "winifred-habbamock": {
        "mesh_ratios": {
            "BracosCruzados": 0.50,
            "Uniforme": 0.50,
        },
        "protected_prims": {},
        "protect_head_hands_meshes": {"BracosCruzados", "Uniforme"},
        "tex_rules": [
            ("albedo_0_color", {"max_dim": 1024, "fmt": "jpeg", "quality": 90}),
            ("normal_1_normal", {"max_dim": 512, "fmt": "png", "renorm": True}),
            ("albedo_2_paleta", {"max_dim": 64, "fmt": "keep"}),
        ],
    },
    "calvin-wright": {
        "mesh_ratios": {
            "24_+head_0.2_0_0": 0.55,
            "25_hair_0.2_0_0": 0.60,
            "24_eyebrows_1_0_0": 0.50,
            "24_+eyes_1_0_0": 0.70,
        },
        "protected_prims": {},
        "protect_head_hands_meshes": set(),
        "tex_rules": [
            ("albedo_0_p3dm-ru-polish-doctor-body-diff", {"max_dim": 1024, "fmt": "jpeg", "quality": 90}),
            ("normal_1_p3dm-ru-polish-doctor-body-ddn", {"max_dim": 512, "fmt": "png", "renorm": True}),
            ("albedo_2_p3dm-ru-polish-doctor-head-diff", {"max_dim": 512, "fmt": "jpeg", "quality": 90}),
            ("normal_3_p3dm-ru-polish-doctor-head-ddn", {"max_dim": 256, "fmt": "png", "renorm": True}),
            ("albedo_4_tyrone-tank-face-albmsc", {"max_dim": 1024, "fmt": "jpeg", "quality": 90}),
            ("normal_5_tyrone-tank-face-nrmr", {"max_dim": 512, "fmt": "png", "renorm": True}),
            ("albedo_6_tyrone-tank-hair-alba-cut", {"max_dim": 1024, "fmt": "png"}),
            ("normal_7_tyrone-tank-hair-nrmr", {"max_dim": 512, "fmt": "png", "renorm": True}),
            ("albedo_8_t-item-char-melee-knife-01-s-1", {"max_dim": 256, "fmt": "jpeg", "quality": 90}),
            ("normal_9_t-item-char-melee-knife-01-n", {"max_dim": 256, "fmt": "png", "renorm": True}),
        ],
    },
    "peter-chamine": {
        "mesh_ratios": {
            "RaiderDog_Mesh:0.001": 0.70,
        },
        "protected_prims": {},
        "protect_head_hands_meshes": set(),
        "tex_rules": [
            ("albedo_0_p3dm-ru-player-body-diff", {"max_dim": 1024, "fmt": "jpeg", "quality": 90}),
            ("normal_1_p3dm-ru-player-body-ddn", {"max_dim": 512, "fmt": "png", "renorm": True}),
            ("albedo_2_p3dm-ru-player-coat-diff", {"max_dim": 1024, "fmt": "jpeg", "quality": 90}),
            ("normal_3_p3dm-ru-player-hands-ddn", {"max_dim": 512, "fmt": "png", "renorm": True}),
            ("albedo_4_p3dm-ru-eye-v2-diff", {"max_dim": 256, "fmt": "jpeg", "quality": 90}),
            ("albedo_5_p3dm-ru-player-hands-diff", {"max_dim": 512, "fmt": "jpeg", "quality": 90}),
            ("albedo_6_arthur-hat-ab", {"max_dim": 512, "fmt": "jpeg", "quality": 90}),
            ("normal_7_arthur-hat-nm", {"max_dim": 256, "fmt": "png", "renorm": True}),
            ("albedo_8_p3dm-ru-player-head-diff", {"max_dim": 1024, "fmt": "jpeg", "quality": 90}),
            ("normal_9_p3dm-ru-player-head-ddn", {"max_dim": 512, "fmt": "png", "renorm": True}),
            ("albedo_10_cigar-material-26-basecolor", {"max_dim": 256, "fmt": "jpeg", "quality": 90}),
            ("normal_11_cigar-material-26-normal", {"max_dim": 256, "fmt": "png", "renorm": True}),
            ("albedo_12_guitar", {"max_dim": 512, "fmt": "jpeg", "quality": 90}),
            ("albedo_13_dogmeat-eyes-d", {"max_dim": 256, "fmt": "jpeg", "quality": 90}),
            ("normal_14_dogmeat-eyes-n", {"max_dim": 256, "fmt": "png", "renorm": True}),
            ("albedo_15_mom026-silk-base", {"max_dim": 512, "fmt": "jpeg", "quality": 90}),
            ("normal_16_mom026-silk-nrm", {"max_dim": 256, "fmt": "png", "renorm": True}),
            ("albedo_17_dograider-d", {"max_dim": 1024, "fmt": "jpeg", "quality": 90}),
            ("normal_18_dograider-n", {"max_dim": 512, "fmt": "png", "renorm": True}),
        ],
    },
    "silas-marsh": {
        # arms and torso are separate meshes sharing an open shoulder boundary loop;
        # total model is already lean (38k tris), so keep geometry 100% intact to prevent seam cracks.
        "mesh_ratios": {},
        "protected_prims": {},
        "protect_head_hands_meshes": set(),
        "tex_rules": [
            ("albedo_0_", {"max_dim": 1024, "fmt": "jpeg", "quality": 90}),
            ("albedo_1_", {"max_dim": 256, "fmt": "jpeg", "quality": 90}),
            ("albedo_2_", {"max_dim": 256, "fmt": "jpeg", "quality": 90}),
            ("albedo_3_", {"max_dim": 1024, "fmt": "jpeg", "quality": 90}),
            ("normal_4_", {"max_dim": 512, "fmt": "png", "renorm": True}),
            ("albedo_5_", {"max_dim": 512, "fmt": "jpeg", "quality": 90}),
            ("normal_6_", {"max_dim": 256, "fmt": "png", "renorm": True}),
            ("albedo_7_head", {"max_dim": 1024, "fmt": "jpeg", "quality": 90}),
            ("albedo_8_60662800", {"max_dim": 256, "fmt": "jpeg", "quality": 90}),
            ("normal_9_60657e00", {"max_dim": 256, "fmt": "png", "renorm": True}),
            ("normal_10_", {"max_dim": 512, "fmt": "png", "renorm": True}),
            ("albedo_11_", {"max_dim": 1024, "fmt": "jpeg", "quality": 90}),
        ],
    },
}


def read_glb(p: Path) -> tuple[dict, bytes]:
    raw = p.read_bytes()
    magic, version, _ = struct.unpack("<4sII", raw[:12])
    assert magic == b"glTF" and version == 2
    jlen, jtype = struct.unpack("<I4s", raw[12:20])
    assert jtype == b"JSON"
    doc = json.loads(raw[20:20 + jlen].decode("utf-8"))
    bpos = 20 + jlen
    blen, btype = struct.unpack("<I4s", raw[bpos:bpos + 8])
    assert btype == b"BIN\0"
    return doc, raw[bpos + 8:bpos + 8 + blen]


def write_glb_compacted(doc: dict, old_bin: bytes, extra_blobs: list[bytes]) -> bytes:
    """Garbage-collect unreferenced accessors and bufferViews so zero dead bytes remain."""
    used_accs: set[int] = set()
    for m in doc.get("meshes") or []:
        for pr in m.get("primitives") or []:
            for ai in (pr.get("attributes") or {}).values():
                used_accs.add(int(ai))
            if "indices" in pr:
                used_accs.add(int(pr["indices"]))
            for tgt in pr.get("targets") or []:
                for ai in (tgt or {}).values():
                    used_accs.add(int(ai))
    for sk in doc.get("skins") or []:
        if "inverseBindMatrices" in sk:
            used_accs.add(int(sk["inverseBindMatrices"]))
    for an in doc.get("animations") or []:
        for s in an.get("samplers") or []:
            if "input" in s:
                used_accs.add(int(s["input"]))
            if "output" in s:
                used_accs.add(int(s["output"]))

    old_accs = doc.get("accessors") or []
    new_accs: list[dict] = []
    acc_remap: dict[int, int] = {}
    for old_i in sorted(used_accs):
        if 0 <= old_i < len(old_accs):
            acc_remap[old_i] = len(new_accs)
            new_accs.append(dict(old_accs[old_i]))

    for m in doc.get("meshes") or []:
        for pr in m.get("primitives") or []:
            if "attributes" in pr:
                pr["attributes"] = {k: acc_remap[int(v)] for k, v in pr["attributes"].items()}
            if "indices" in pr:
                pr["indices"] = acc_remap[int(pr["indices"])]
            if "targets" in pr:
                pr["targets"] = [{k: acc_remap[int(v)] for k, v in tgt.items()} for tgt in pr["targets"]]
    for sk in doc.get("skins") or []:
        if "inverseBindMatrices" in sk:
            sk["inverseBindMatrices"] = acc_remap[int(sk["inverseBindMatrices"])]
    for an in doc.get("animations") or []:
        for s in an.get("samplers") or []:
            if "input" in s:
                s["input"] = acc_remap[int(s["input"])]
            if "output" in s:
                s["output"] = acc_remap[int(s["output"])]
    doc["accessors"] = new_accs

    bvs = doc.get("bufferViews") or []
    imgs = doc.get("images") or []
    all_blobs_src = lambda bvi: old_bin[bvs[bvi].get("byteOffset", 0):bvs[bvi].get("byteOffset", 0) + bvs[bvi].get("byteLength", 0)]

    used_bvs = set()
    for a in new_accs:
        if "bufferView" in a:
            used_bvs.add(a["bufferView"])
    for im in imgs:
        if "bufferView" in im:
            used_bvs.add(im["bufferView"])

    new_bvs: list[dict] = []
    remap: dict[int, int] = {}
    new_bin = bytearray()

    for old_i in sorted(used_bvs):
        bv = dict(bvs[old_i])
        if bv.get("_is_extra"):
            chunk = extra_blobs[bv["_extra_idx"]]
            bv.pop("_is_extra", None)
            bv.pop("_extra_idx", None)
        else:
            chunk = all_blobs_src(old_i)
        rem = len(new_bin) % 4
        if rem:
            new_bin.extend(b"\x00" * (4 - rem))
        bv["byteOffset"] = len(new_bin)
        bv["byteLength"] = len(chunk)
        new_bin.extend(chunk)
        remap[old_i] = len(new_bvs)
        new_bvs.append(bv)

    rem = len(new_bin) % 4
    if rem:
        new_bin.extend(b"\x00" * (4 - rem))

    for a in new_accs:
        if "bufferView" in a:
            a["bufferView"] = remap[a["bufferView"]]
    for im in imgs:
        if "bufferView" in im:
            im["bufferView"] = remap[im["bufferView"]]

    doc["bufferViews"] = new_bvs
    doc["buffers"] = [{"byteLength": len(new_bin)}]
    jbytes = json.dumps(doc, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    jpad = (-len(jbytes)) % 4
    if jpad:
        jbytes += b" " * jpad
    return (
        struct.pack("<4sII", b"glTF", 2, 12 + 8 + len(jbytes) + 8 + len(new_bin))
        + struct.pack("<I4s", len(jbytes), b"JSON")
        + jbytes
        + struct.pack("<I4s", len(new_bin), b"BIN\0")
        + bytes(new_bin)
    )


def read_accessor(doc: dict, bin_data: bytes, idx: int) -> np.ndarray:
    a = doc["accessors"][idx]
    bv = doc["bufferViews"][a["bufferView"]]
    off = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
    dt_np = COMP_DTYPES[a["componentType"]]
    cnt = TYPE_COUNTS[a["type"]]
    arr = np.frombuffer(bin_data, dtype=dt_np, count=a["count"] * cnt, offset=off)
    return arr.reshape((a["count"], cnt)).copy() if cnt > 1 else arr.copy()


def _append_extra_accessor(doc: dict, extra_blobs: list[bytes], arr: np.ndarray, comp_type: int, acc_type: str, target: int | None, with_minmax: bool = False) -> int:
    c_arr = np.ascontiguousarray(arr)
    extra_idx = len(extra_blobs)
    extra_blobs.append(c_arr.tobytes())
    bv: dict[str, Any] = {"buffer": 0, "byteOffset": 0, "byteLength": len(extra_blobs[-1]), "_is_extra": True, "_extra_idx": extra_idx}
    if target is not None:
        bv["target"] = target
    bv_idx = len(doc["bufferViews"])
    doc["bufferViews"].append(bv)
    acc: dict[str, Any] = {"bufferView": bv_idx, "componentType": comp_type, "count": int(c_arr.shape[0]), "type": acc_type}
    if with_minmax and c_arr.shape[0] > 0:
        if c_arr.ndim == 1:
            acc["min"] = [float(c_arr.min())]
            acc["max"] = [float(c_arr.max())]
        else:
            acc["min"] = [float(x) for x in c_arr.min(axis=0)]
            acc["max"] = [float(x) for x in c_arr.max(axis=0)]
    acc_idx = len(doc["accessors"])
    doc["accessors"].append(acc)
    return acc_idx


def _renormalize_normal_image(pil_rgb: Image.Image) -> Image.Image:
    arr = np.asarray(pil_rgb, dtype=np.float32) / 127.5 - 1.0
    lens = np.linalg.norm(arr, axis=2, keepdims=True)
    arr = np.where(lens > 1e-6, arr / np.maximum(lens, 1e-6), np.array([0.0, 0.0, 1.0], dtype=np.float32))
    out = np.rint(np.clip((arr + 1.0) * 127.5, 0.0, 255.0)).astype(np.uint8)
    return Image.fromarray(out, mode="RGB")


def _match_tex_rule(img_name: str, rules: list[tuple[str, dict]]) -> dict | None:
    for pat, rule in rules:
        if pat in img_name:
            return rule
    return None


def apply_smart_textures(doc: dict, old_bin: bytes, extra_blobs: list[bytes], tex_rules: list[tuple[str, dict]]) -> list[dict]:
    mats = doc.get("materials") or []
    texs = doc.get("textures") or []
    imgs = doc.get("images") or []
    bvs = doc.get("bufferViews") or []

    img_roles: dict[int, set[str]] = {i: set() for i in range(len(imgs))}
    img_alpha_modes: dict[int, set[str]] = {i: set() for i in range(len(imgs))}
    for m in mats:
        am = m.get("alphaMode", "OPAQUE")
        pbr = m.get("pbrMetallicRoughness") or {}
        if "baseColorTexture" in pbr:
            si = texs[pbr["baseColorTexture"]["index"]]["source"]
            img_roles[si].add("albedo")
            img_alpha_modes[si].add(am)
        if "normalTexture" in m:
            si = texs[m["normalTexture"]["index"]]["source"]
            img_roles[si].add("normal")
            img_alpha_modes[si].add("OPAQUE")

    log = []
    for ii, im in enumerate(imgs):
        bvi = im["bufferView"]
        bv = bvs[bvi]
        chunk = old_bin[bv["byteOffset"]:bv["byteOffset"] + bv["byteLength"]]
        nm = str(im.get("name", f"img_{ii}"))
        rule = _match_tex_rule(nm, tex_rules)
        if not rule or rule.get("fmt") == "keep":
            log.append({"image": nm, "action": "keep", "bytes_before": len(chunk), "bytes_after": len(chunk)})
            continue

        is_normal = "normal" in img_roles.get(ii, set())
        is_alpha_mat = any(am != "OPAQUE" for am in img_alpha_modes.get(ii, set()))
        max_dim = int(rule.get("max_dim", 1024))
        cap_w = rule.get("cap_w")
        want_fmt = rule.get("fmt", "png")
        quality = int(rule.get("quality", 90))

        with Image.open(io.BytesIO(chunk)) as pil:
            w, h = pil.size
            nw, nh = w, h
            if max(w, h) > max_dim:
                sc = max_dim / max(w, h)
                nw, nh = max(1, round(w * sc)), max(1, round(h * sc))
            if cap_w and nw > int(cap_w):
                sc = int(cap_w) / nw
                nw, nh = max(1, round(nw * sc)), max(1, round(nh * sc))
            rim = pil.resize((nw, nh), Image.Resampling.LANCZOS) if (nw, nh) != (w, h) else pil.copy()
            has_real_alpha = (rim.mode == "RGBA" and rim.getextrema()[3][0] < 250)
            if is_normal:
                rim = rim.convert("RGB")
                if rule.get("renorm") or (nw, nh) != (w, h):
                    rim = _renormalize_normal_image(rim)
            elif not is_alpha_mat and not has_real_alpha:
                rim = rim.convert("RGB")

            bio_png = io.BytesIO()
            rim.save(bio_png, format="PNG", optimize=True)
            best_bytes = bio_png.getvalue()
            best_mime = "image/png"

            if want_fmt == "jpeg" and not is_normal and not is_alpha_mat and not has_real_alpha and max(nw, nh) >= 128:
                bio_jpg = io.BytesIO()
                rim.convert("RGB").save(bio_jpg, format="JPEG", quality=quality, subsampling=0, optimize=True)
                jpg_bytes = bio_jpg.getvalue()
                if len(jpg_bytes) < len(best_bytes):
                    best_bytes = jpg_bytes
                    best_mime = "image/jpeg"

        if len(best_bytes) < len(chunk):
            extra_idx = len(extra_blobs)
            extra_blobs.append(best_bytes)
            new_bvi = len(doc["bufferViews"])
            doc["bufferViews"].append({"buffer": 0, "byteOffset": 0, "byteLength": len(best_bytes), "_is_extra": True, "_extra_idx": extra_idx})
            im["bufferView"] = new_bvi
            im["mimeType"] = best_mime
            log.append({
                "image": nm,
                "action": best_mime,
                "from": [w, h],
                "to": [nw, nh],
                "bytes_before": len(chunk),
                "bytes_after": len(best_bytes),
                "saved_pct": round((1.0 - len(best_bytes) / len(chunk)) * 100.0, 1),
            })
        else:
            log.append({"image": nm, "action": "keep_orig_smaller", "from": [w, h], "to": [w, h], "bytes_before": len(chunk), "bytes_after": len(chunk)})
    return log


def apply_geometry_decimation(doc: dict, old_bin: bytes, extra_blobs: list[bytes], inv_id: str, tag: str, profile: dict, work_dir: Path) -> dict:
    nodes = doc.get("nodes") or []
    skins = doc.get("skins") or []
    mesh_skin_map: dict[int, int] = {}
    for n in nodes:
        if "mesh" in n and "skin" in n:
            mesh_skin_map[n["mesh"]] = n["skin"]

    ratios = profile["mesh_ratios"]
    prot_prims_map = profile["protected_prims"]
    prot_hh_meshes = profile["protect_head_hands_meshes"]

    jobs = []
    in_arrays = {}
    for mi, m in enumerate(doc.get("meshes") or []):
        mname = str(m.get("name", f"mesh_{mi}"))
        ratio = ratios.get(mname, 1.0)
        if ratio >= 0.99:
            continue
        skin_idx = mesh_skin_map.get(mi)
        skinned = skin_idx is not None
        prot_joints = []
        if skinned and mname in prot_hh_meshes:
            for ji, n_idx in enumerate(skins[skin_idx]["joints"]):
                jnm = str(nodes[n_idx].get("name", "")).lower()
                if any(k in jnm for k in ("head", "neck", "eye", "jaw", "face", "hand", "finger", "thumb", "index", "middle", "ring", "pinky")):
                    prot_joints.append(ji)
        prims = m.get("primitives") or []
        prim_morph_counts = []
        for pi, pr in enumerate(prims):
            attrs = pr["attributes"]
            in_arrays[f"m{mi}_p{pi}_pos"] = read_accessor(doc, old_bin, attrs["POSITION"])
            if "NORMAL" in attrs:
                in_arrays[f"m{mi}_p{pi}_norm"] = read_accessor(doc, old_bin, attrs["NORMAL"])
            if "TEXCOORD_0" in attrs:
                in_arrays[f"m{mi}_p{pi}_uv"] = read_accessor(doc, old_bin, attrs["TEXCOORD_0"])
            in_arrays[f"m{mi}_p{pi}_idx"] = read_accessor(doc, old_bin, pr["indices"])
            if skinned and "JOINTS_0" in attrs and "WEIGHTS_0" in attrs:
                in_arrays[f"m{mi}_p{pi}_j"] = read_accessor(doc, old_bin, attrs["JOINTS_0"])
                in_arrays[f"m{mi}_p{pi}_w"] = read_accessor(doc, old_bin, attrs["WEIGHTS_0"])
            tgts = pr.get("targets") or []
            prim_morph_counts.append(len(tgts))
            for ti, tgt in enumerate(tgts):
                if "POSITION" in tgt:
                    in_arrays[f"m{mi}_p{pi}_t{ti}_pos"] = read_accessor(doc, old_bin, tgt["POSITION"])
        jobs.append({
            "mesh_index": mi,
            "name": mname,
            "ratio": ratio,
            "skinned": skinned,
            "prim_count": len(prims),
            "prim_morph_counts": prim_morph_counts,
            "protected_prim_indices": prot_prims_map.get(mname, []),
            "protected_joint_indices": prot_joints,
        })

    if not jobs:
        return {"ok": True, "decimated_meshes": 0, "results": []}

    ensure_lab_dir(work_dir, "private_opt_lote2")
    in_json = assert_allowed_write(work_dir / f"{tag}-in.json", "private_opt_lote2")
    in_npz = assert_allowed_write(work_dir / f"{tag}-in.npz", "private_opt_lote2")
    out_json = assert_allowed_write(work_dir / f"{tag}-out.json", "private_opt_lote2")
    out_npz = assert_allowed_write(work_dir / f"{tag}-out.npz", "private_opt_lote2")
    in_json.write_text(json.dumps({"jobs": jobs}, indent=2), encoding="utf-8")
    np.savez(str(in_npz), **in_arrays)

    cmd = [
        str(BLENDER_EXE),
        "--background",
        "--factory-startup",
        "--python-exit-code",
        "1",
        "--python",
        str(SCRIPT_DIR / "blender_decimate_lote2.py"),
        "--",
        str(in_json),
        str(in_npz),
        str(out_json),
        str(out_npz),
    ]
    proc = subprocess.run(cmd, timeout=300, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if proc.returncode != 0 or not out_json.is_file() or not out_npz.is_file():
        raise RuntimeError(f"Blender decimation failed for {inv_id}/{tag} (rc={proc.returncode}):\n{proc.stderr[-1500:]}\n{proc.stdout[-1000:]}")

    res_meta = json.loads(out_json.read_text(encoding="utf-8"))
    out_arrays = np.load(str(out_npz))

    for mr in res_meta["results"]:
        mi = mr["mesh_index"]
        mesh_doc = doc["meshes"][mi]
        is_skinned = mi in mesh_skin_map
        for pr_info in mr["prims"]:
            pi = pr_info["prim_index"]
            prim_doc = mesh_doc["primitives"][pi]
            if pr_info["tris"] == 0:
                continue
            pos = out_arrays[f"m{mi}_p{pi}_pos"]
            norm = out_arrays[f"m{mi}_p{pi}_norm"]
            uv = out_arrays[f"m{mi}_p{pi}_uv"]
            idx = out_arrays[f"m{mi}_p{pi}_idx"]
            new_attrs = {
                "POSITION": _append_extra_accessor(doc, extra_blobs, pos, 5126, "VEC3", 34962, with_minmax=True),
                "NORMAL": _append_extra_accessor(doc, extra_blobs, norm, 5126, "VEC3", 34962),
                "TEXCOORD_0": _append_extra_accessor(doc, extra_blobs, uv, 5126, "VEC2", 34962),
            }
            if is_skinned and f"m{mi}_p{pi}_j" in out_arrays:
                new_attrs["JOINTS_0"] = _append_extra_accessor(doc, extra_blobs, out_arrays[f"m{mi}_p{pi}_j"], 5123, "VEC4", 34962)
                new_attrs["WEIGHTS_0"] = _append_extra_accessor(doc, extra_blobs, out_arrays[f"m{mi}_p{pi}_w"], 5126, "VEC4", 34962)
            prim_doc["attributes"] = new_attrs
            prim_doc["indices"] = _append_extra_accessor(doc, extra_blobs, idx, int(pr_info["idx_component_type"]), "SCALAR", 34963)
            mc = int(pr_info.get("morph_targets", 0))
            if mc > 0:
                new_targets = []
                for ti in range(mc):
                    t_arr = out_arrays[f"m{mi}_p{pi}_t{ti}_pos"]
                    new_targets.append({
                        "POSITION": _append_extra_accessor(doc, extra_blobs, t_arr, 5126, "VEC3", 34962, with_minmax=True)
                    })
                prim_doc["targets"] = new_targets

    return res_meta


def run_blender_verify_lote2(glb_path: Path, report_path: Path) -> dict:
    report_path = assert_allowed_write(report_path, "artifacts_opt_lote2")
    ensure_lab_dir(report_path.parent, "artifacts_opt_lote2")
    cmd = [
        str(BLENDER_EXE),
        "--background",
        "--factory-startup",
        "--python-exit-code",
        "1",
        "--python",
        str(SCRIPT_DIR / "blender_verify.py"),
        "--",
        str(glb_path),
        str(report_path),
    ]
    proc = subprocess.run(cmd, timeout=120, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if proc.returncode != 0 or not report_path.is_file():
        return {"ok": False, "returncode": proc.returncode, "stderr_tail": proc.stderr[-1000:]}
    return json.loads(report_path.read_text(encoding="utf-8"))


def optimize_one(inv_id: str) -> dict:
    assert_in_r2_scope(inv_id)
    if inv_id not in OPT_LOTE2_IDS:
        raise ValueError(f"Unsupported investigator for Lot 2: {inv_id!r}")
    verify_git_ignore()
    profile = PROFILES[inv_id]
    t0 = time.time()

    art_dir = PROJECT_ROOT / "private" / "art"
    src_static = art_dir / f"{inv_id}-r2.glb"
    src_anim = art_dir / f"{inv_id}-r2-anim.glb"
    eco_static = art_dir / f"{inv_id}-r2-eco.glb"
    eco_anim = art_dir / f"{inv_id}-r2-eco-anim.glb"

    cand_dir = ensure_lab_dir(OPT_LOTE2_PRIVATE_DIR / "candidates", "private_opt_lote2")
    work_dir = ensure_lab_dir(OPT_LOTE2_PRIVATE_DIR / "work" / inv_id, "private_opt_lote2")
    rep_dir = ensure_lab_dir(OPT_LOTE2_ARTIFACTS_DIR / "reports", "artifacts_opt_lote2")

    report: dict[str, Any] = {
        "id": inv_id,
        "timestamp": dt.datetime.now(dt.timezone.utc).astimezone().isoformat(timespec="seconds"),
        "ok": True,
        "reference": {
            "faithful_static": {"bytes": src_static.stat().st_size, "sha256": sha256_file(src_static)},
            "faithful_anim": {"bytes": src_anim.stat().st_size, "sha256": sha256_file(src_anim)},
            "eco_atual_static": {"bytes": eco_static.stat().st_size, "sha256": sha256_file(eco_static)},
            "eco_atual_anim": {"bytes": eco_anim.stat().st_size, "sha256": sha256_file(eco_anim)},
        },
        "variants": {},
        "errors": [],
    }

    for kind, src_p, eco_p, exp_anim in (
        ("static", src_static, eco_static, False),
        ("anim", src_anim, eco_anim, True),
    ):
        base_name = f"{inv_id}" if kind == "static" else f"{inv_id}-anim"
        dst_p = assert_allowed_write(cand_dir / f"{base_name}.glb", "private_opt_lote2")
        doc, old_bin = read_glb(src_p)
        src_morph_total = sum(len(pr.get("targets") or []) for m in doc.get("meshes") or [] for pr in m.get("primitives") or [])
        extra_blobs: list[bytes] = []
        geom_log = apply_geometry_decimation(doc, old_bin, extra_blobs, inv_id, f"{kind}_combined", profile, work_dir)
        tex_log = apply_smart_textures(doc, old_bin, extra_blobs, profile["tex_rules"])
        out_bytes = write_glb_compacted(doc, old_bin, extra_blobs)
        dst_p.write_bytes(out_bytes)

        val = validate_glb(dst_p, expect_animations=exp_anim)
        # Verify extensionsUsed is empty (core glTF 2.0) and morph count matches source
        out_doc, _ = read_glb(dst_p)
        out_morph_total = sum(len(pr.get("targets") or []) for m in out_doc.get("meshes") or [] for pr in m.get("primitives") or [])
        ext_used = out_doc.get("extensionsUsed") or []
        if ext_used:
            val["ok"] = False
            val["errors"].append(f"non_core_extensions:{ext_used}")
        if out_morph_total != src_morph_total:
            val["ok"] = False
            val["errors"].append(f"morph_count_mismatch:{out_morph_total}!={src_morph_total}")

        if not val["ok"]:
            report["ok"] = False
            report["errors"].append(f"{kind}_combined_validate_failed:{val['errors']}")

        bv_res = run_blender_verify_lote2(dst_p, rep_dir / f"blender-{base_name}.json")
        if not bv_res.get("ok"):
            report["ok"] = False
            report["errors"].append(f"{kind}_combined_blender_failed")

        report["variants"][f"{kind}_combined"] = {
            "path": str(dst_p.relative_to(PROJECT_ROOT)).replace("\\", "/"),
            "bytes": len(out_bytes),
            "sha256": sha256_file(dst_p),
            "gain_vs_faithful_pct": round((1.0 - len(out_bytes) / src_p.stat().st_size) * 100.0, 2),
            "gain_vs_eco_atual_pct": round((1.0 - len(out_bytes) / eco_p.stat().st_size) * 100.0, 2),
            "morph_targets_src": src_morph_total,
            "morph_targets_out": out_morph_total,
            "extensions_used": ext_used,
            "validate": val,
            "blender_verify": bv_res,
            "geom_log": geom_log,
            "tex_log": tex_log,
        }

    report["elapsed_s"] = round(time.time() - t0, 2)
    rp = assert_allowed_write(rep_dir / f"opt-{inv_id}.json", "artifacts_opt_lote2")
    rp.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")

    sc = report["variants"]["static_combined"]
    ac = report["variants"]["anim_combined"]
    print(json.dumps({
        "id": inv_id,
        "ok": report["ok"],
        "elapsed_s": report["elapsed_s"],
        "static_mb": round(sc["bytes"] / 1048576, 2),
        "static_gain_vs_eco_pct": sc["gain_vs_eco_atual_pct"],
        "anim_mb": round(ac["bytes"] / 1048576, 2),
        "anim_gain_vs_eco_pct": ac["gain_vs_eco_atual_pct"],
        "anim_gain_vs_faithful_pct": ac["gain_vs_faithful_pct"],
        "anim_tris": ac["validate"]["triangles"],
        "anim_vram_mb": ac["validate"]["est_gpu_texture_mb"],
        "morphs": f'{ac["morph_targets_out"]}/{ac["morph_targets_src"]}',
        "errors": report["errors"],
    }, ensure_ascii=False))
    return 0 if report["ok"] else 1


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--id", required=True, choices=list(OPT_LOTE2_IDS))
    args = parser.parse_args()
    return optimize_one(args.id)


if __name__ == "__main__":
    raise SystemExit(main())
