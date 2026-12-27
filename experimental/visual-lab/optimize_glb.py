"""Create core glTF 2.0 economic variant by downscaling oversized embedded PNG textures."""
from __future__ import annotations

import argparse
import io
import json
import struct
import sys
from pathlib import Path

from PIL import Image

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from lab_paths import assert_allowed_write, ensure_lab_dir  # noqa: E402


def optimize_glb(src: Path, dst: Path, max_albedo: int = 1024, max_normal: int = 512, min_gain_pct: float = 20.0) -> dict:
    dst = assert_allowed_write(dst, "private")
    raw = src.read_bytes()
    magic, version, _ = struct.unpack("<4sII", raw[:12])
    assert magic == b"glTF" and version == 2
    jlen, jtype = struct.unpack("<I4s", raw[12:20])
    assert jtype == b"JSON"
    doc = json.loads(raw[20:20 + jlen].decode("utf-8"))
    bpos = 20 + jlen
    blen, btype = struct.unpack("<I4s", raw[bpos:bpos + 8])
    assert btype == b"BIN\0"
    old_bin = raw[bpos + 8:bpos + 8 + blen]

    bvs = doc.get("bufferViews") or []
    images = doc.get("images") or []
    textures = doc.get("textures") or []
    materials = doc.get("materials") or []

    # Identify which images are used as normal maps
    normal_tex_idxs = {m["normalTexture"]["index"] for m in materials if m.get("normalTexture")}
    normal_img_idxs = {textures[ti]["source"] for ti in normal_tex_idxs if ti < len(textures) and "source" in textures[ti]}
    img_by_bv = {img["bufferView"]: idx for idx, img in enumerate(images) if "bufferView" in img}

    new_bin = bytearray()
    resized = []
    for bvi, bv in enumerate(bvs):
        off = bv.get("byteOffset", 0)
        length = bv.get("byteLength", 0)
        chunk = old_bin[off:off + length]

        if bvi in img_by_bv:
            ii = img_by_bv[bvi]
            limit = max_normal if ii in normal_img_idxs else max_albedo
            try:
                with Image.open(io.BytesIO(chunk)) as im:
                    w, h = im.size
                    if max(w, h) > limit:
                        scale = limit / max(w, h)
                        nw, nh = max(1, round(w * scale)), max(1, round(h * scale))
                        rim = im.resize((nw, nh), Image.Resampling.LANCZOS)
                        bio = io.BytesIO()
                        rim.save(bio, format="PNG", optimize=True)
                        cand = bio.getvalue()
                        if len(cand) < len(chunk):
                            resized.append({
                                "image": images[ii].get("name", f"img_{ii}"),
                                "role": "normal" if ii in normal_img_idxs else "albedo",
                                "from": [w, h],
                                "to": [nw, nh],
                                "saved_bytes": len(chunk) - len(cand),
                            })
                            chunk = cand
                    else:
                        # Still attempt lossless optimize only if smaller
                        bio = io.BytesIO()
                        im.save(bio, format="PNG", optimize=True)
                        cand = bio.getvalue()
                        if len(cand) + 1024 < len(chunk):
                            chunk = cand
            except Exception:
                pass

        rem = len(new_bin) % 4
        if rem:
            new_bin.extend(b"\x00" * (4 - rem))
        bv["byteOffset"] = len(new_bin)
        bv["byteLength"] = len(chunk)
        new_bin.extend(chunk)

    rem = len(new_bin) % 4
    if rem:
        new_bin.extend(b"\x00" * (4 - rem))
    doc["buffers"][0]["byteLength"] = len(new_bin)

    json_bytes = json.dumps(doc, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    jpad = (-len(json_bytes)) % 4
    if jpad:
        json_bytes += b" " * jpad

    out_bytes = (
        struct.pack("<4sII", b"glTF", 2, 12 + 8 + len(json_bytes) + 8 + len(new_bin))
        + struct.pack("<I4s", len(json_bytes), b"JSON")
        + json_bytes
        + struct.pack("<I4s", len(new_bin), b"BIN\0")
        + bytes(new_bin)
    )

    gain_pct = (1.0 - len(out_bytes) / len(raw)) * 100.0
    kept = gain_pct >= min_gain_pct
    if kept:
        ensure_lab_dir(dst.parent, "private")
        dst.write_bytes(out_bytes)
    return {
        "ok": True,
        "kept": kept,
        "src_bytes": len(raw),
        "opt_bytes": len(out_bytes),
        "gain_pct": round(gain_pct, 2),
        "resized_count": len(resized),
        "resized": resized,
        "output": str(dst.name) if kept else None,
    }


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--src", required=True)
    parser.add_argument("--dst", required=True)
    parser.add_argument("--max-albedo", type=int, default=1024)
    parser.add_argument("--max-normal", type=int, default=512)
    parser.add_argument("--min-gain-pct", type=float, default=20.0)
    args = parser.parse_args()
    res = optimize_glb(Path(args.src), Path(args.dst), args.max_albedo, args.max_normal, args.min_gain_pct)
    print(json.dumps(res, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
