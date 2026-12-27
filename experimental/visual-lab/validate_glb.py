"""Strict glTF 2.0 / GLB structural validator and memory estimator."""
from __future__ import annotations

import argparse
import io
import json
import struct
import sys
from pathlib import Path

import numpy as np
from PIL import Image

COMP_SIZES = {5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4}
COMP_DTYPES = {5120: "i1", 5121: "u1", 5122: "<i2", 5123: "<u2", 5125: "<u4", 5126: "<f4"}
TYPE_COUNTS = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT2": 4, "MAT3": 9, "MAT4": 16}


def validate_glb(glb_path: Path, expect_animations: bool = False) -> dict:
    errors: list[str] = []
    warnings: list[str] = []

    raw = glb_path.read_bytes()
    if len(raw) < 20:
        return {"ok": False, "errors": ["file_too_small"], "warnings": []}

    magic, version, total_len = struct.unpack("<4sII", raw[:12])
    if magic != b"glTF" or version != 2:
        errors.append(f"bad_header:{magic!r},v={version}")
    if total_len != len(raw):
        errors.append(f"length_mismatch:header={total_len},actual={len(raw)}")

    pos = 12
    jlen, jtype = struct.unpack("<I4s", raw[pos:pos + 8])
    pos += 8
    if jtype != b"JSON" or jlen % 4 != 0 or pos + jlen > len(raw):
        return {"ok": False, "errors": ["invalid_json_chunk"], "warnings": []}
    doc = json.loads(raw[pos:pos + jlen].decode("utf-8"))
    pos += jlen

    bin_data = b""
    if pos < len(raw):
        blen, btype = struct.unpack("<I4s", raw[pos:pos + 8])
        pos += 8
        if btype != b"BIN\0" or blen % 4 != 0 or pos + blen > len(raw):
            errors.append("invalid_bin_chunk")
        else:
            bin_data = raw[pos:pos + blen]
            pos += blen
    if pos != len(raw):
        warnings.append(f"trailing_bytes:{len(raw) - pos}")

    # Check extensions
    ext_used = doc.get("extensionsUsed") or []
    ext_req = doc.get("extensionsRequired") or []
    if ext_req:
        errors.append(f"extensions_required_not_core:{ext_req}")
    if ext_used:
        warnings.append(f"extensions_used:{ext_used}")

    # Buffers must be internal only
    buffers = doc.get("buffers") or []
    for bi, b in enumerate(buffers):
        if "uri" in b:
            errors.append(f"external_buffer_uri:{bi}")
        if b.get("byteLength", 0) > len(bin_data):
            errors.append(f"buffer_overflow:{bi}")

    bvs = doc.get("bufferViews") or []
    for i, bv in enumerate(bvs):
        off = bv.get("byteOffset", 0)
        length = bv.get("byteLength", 0)
        if off < 0 or length < 0 or off + length > len(bin_data):
            errors.append(f"bufferView_out_of_bounds:{i}")

    accessors = doc.get("accessors") or []
    for i, acc in enumerate(accessors):
        bvi = acc.get("bufferView")
        if bvi is None or not (0 <= bvi < len(bvs)):
            errors.append(f"accessor_bad_bufferView:{i}")
            continue
        bv = bvs[bvi]
        ct = acc.get("componentType")
        tp = acc.get("type")
        cnt = acc.get("count", 0)
        if ct not in COMP_SIZES or tp not in TYPE_COUNTS:
            errors.append(f"accessor_bad_type:{i}")
            continue
        stride = bv.get("byteStride") or (COMP_SIZES[ct] * TYPE_COUNTS[tp])
        aoff = acc.get("byteOffset", 0)
        needed = aoff + (max(0, cnt - 1) * stride + COMP_SIZES[ct] * TYPE_COUNTS[tp] if cnt > 0 else 0)
        if needed > bv.get("byteLength", 0):
            errors.append(f"accessor_overflow:{i}")
            continue
        # Validate float finiteness
        if ct == 5126 and cnt > 0 and not bv.get("byteStride"):
            start = bv.get("byteOffset", 0) + aoff
            arr = np.frombuffer(bin_data, dtype=COMP_DTYPES[ct], count=cnt * TYPE_COUNTS[tp], offset=start)
            if not np.isfinite(arr).all():
                errors.append(f"accessor_non_finite:{i}")

    # Validate images & estimate uncompressed RGBA GPU texture memory
    images = doc.get("images") or []
    tex_mem_bytes = 0
    max_tex_dim = 0
    for i, img in enumerate(images):
        if "uri" in img:
            errors.append(f"external_image_uri:{i}")
            continue
        bvi = img.get("bufferView")
        if bvi is None or not (0 <= bvi < len(bvs)):
            errors.append(f"image_bad_bufferView:{i}")
            continue
        bv = bvs[bvi]
        blob = bin_data[bv.get("byteOffset", 0):bv.get("byteOffset", 0) + bv.get("byteLength", 0)]
        try:
            with Image.open(io.BytesIO(blob)) as im:
                w, h = im.size
                max_tex_dim = max(max_tex_dim, w, h)
                # RGBA8 + mipmaps (~1.33x)
                tex_mem_bytes += int(w * h * 4 * 1.334)
        except Exception as exc:
            errors.append(f"image_decode_failed:{i}:{exc}")

    # Validate meshes, triangles, bounds
    nodes = doc.get("nodes") or []
    meshes = doc.get("meshes") or []
    materials = doc.get("materials") or []
    skins = doc.get("skins") or []
    tri_total = 0
    vert_total = 0
    morph_target_total = 0
    for mi, m in enumerate(meshes):
        mesh_morph_count = 0
        for pi, prim in enumerate(m.get("primitives") or []):
            attrs = prim.get("attributes") or {}
            if "POSITION" not in attrs:
                errors.append(f"prim_missing_position:{mi}.{pi}")
            else:
                vert_total += accessors[attrs["POSITION"]].get("count", 0)
            idx_acc = prim.get("indices")
            if idx_acc is not None:
                if not (0 <= idx_acc < len(accessors)):
                    errors.append(f"prim_bad_indices:{mi}.{pi}")
                else:
                    tri_total += accessors[idx_acc].get("count", 0) // 3
            mat_idx = prim.get("material")
            if mat_idx is not None and not (0 <= mat_idx < len(materials)):
                errors.append(f"prim_bad_material:{mi}.{pi}")
            targets = prim.get("targets") or []
            if targets:
                mesh_morph_count = max(mesh_morph_count, len(targets))
                pos_count = accessors[attrs["POSITION"]].get("count", -1) if "POSITION" in attrs else -1
                for ti, tgt_map in enumerate(targets):
                    for tattr, t_acc in (tgt_map or {}).items():
                        if not (0 <= t_acc < len(accessors)):
                            errors.append(f"prim_bad_target_accessor:{mi}.{pi}.{ti}.{tattr}")
                        elif tattr == "POSITION" and pos_count >= 0 and accessors[t_acc].get("count") != pos_count:
                            errors.append(f"prim_target_count_mismatch:{mi}.{pi}.{ti}.{tattr}")
        morph_target_total += mesh_morph_count
    if len(meshes) == 0 or tri_total == 0:
        errors.append("no_geometry")

    # Validate skins
    bone_set = set()
    for si, sk in enumerate(skins):
        joints = sk.get("joints") or []
        for j in joints:
            if not (0 <= j < len(nodes)):
                errors.append(f"skin_bad_joint:{si}:{j}")
            bone_set.add(j)
        ibm = sk.get("inverseBindMatrices")
        if ibm is not None and accessors[ibm].get("count") != len(joints):
            errors.append(f"skin_ibm_count_mismatch:{si}")

    # Validate animations
    anims = doc.get("animations") or []
    if expect_animations and not anims:
        errors.append("missing_expected_animations")
    anim_summary = []
    for ai, an in enumerate(anims):
        chs = an.get("channels") or []
        smps = an.get("samplers") or []
        max_dur = 0.0
        for ci, ch in enumerate(chs):
            si = ch.get("sampler")
            tgt = ch.get("target") or {}
            ni = tgt.get("node")
            if ni is None or not (0 <= ni < len(nodes)):
                errors.append(f"anim_bad_target_node:{ai}.{ci}:{ni}")
            if si is None or not (0 <= si < len(smps)):
                errors.append(f"anim_bad_sampler:{ai}.{ci}")
                continue
            smp = smps[si]
            in_a = accessors[smp["input"]]
            out_a = accessors[smp["output"]]
            if tgt.get("path") == "weights":
                mesh_idx = nodes[ni].get("mesh") if (ni is not None and 0 <= ni < len(nodes)) else None
                morph_count = 0
                if mesh_idx is not None and 0 <= mesh_idx < len(meshes):
                    morph_count = len(((meshes[mesh_idx].get("primitives") or [{}])[0].get("targets") or []))
                if morph_count <= 0 or out_a["count"] != in_a["count"] * morph_count:
                    errors.append(f"anim_weights_count_mismatch:{ai}.{ci}:out={out_a['count']},in={in_a['count']},morphs={morph_count}")
            elif in_a["count"] != out_a["count"]:
                errors.append(f"anim_sampler_count_mismatch:{ai}.{ci}")
            if "max" in in_a and in_a["max"]:
                max_dur = max(max_dur, float(in_a["max"][0]))
        anim_summary.append({
            "name": an.get("name", ""),
            "channels": len(chs),
            "duration_s": round(max_dur, 4),
        })

    return {
        "ok": len(errors) == 0,
        "errors": errors,
        "warnings": warnings,
        "bytes": len(raw),
        "meshes": len(meshes),
        "triangles": tri_total,
        "vertices": vert_total,
        "materials": len(materials),
        "images": len(images),
        "textures": len(doc.get("textures") or []),
        "skins": len(skins),
        "bones": len(bone_set),
        "nodes": len(nodes),
        "morph_targets": morph_target_total,
        "max_texture_dim": max_tex_dim,
        "est_gpu_texture_mb": round(tex_mem_bytes / (1024 * 1024), 2),
        "extensions_used": ext_used,
        "animations": anim_summary,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate a GLB 2.0 file")
    parser.add_argument("glb", help="Path to GLB file")
    parser.add_argument("--expect-animations", action="store_true")
    parser.add_argument("--out", default=None)
    args = parser.parse_args()

    res = validate_glb(Path(args.glb), expect_animations=args.expect_animations)
    if args.out:
        Path(args.out).write_text(json.dumps(res, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps(res, ensure_ascii=False))
    return 0 if res["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
