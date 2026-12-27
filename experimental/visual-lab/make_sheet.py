"""Build crisp labeled contact-sheet PNGs from Playwright captures for real visual inspection."""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from lab_paths import LAB_ARTIFACTS_DIR, assert_allowed_write, ensure_lab_dir  # noqa: E402


def load_font(size: int) -> ImageFont.ImageFont:
    for candidate in ("C:/Windows/Fonts/segoeui.ttf", "C:/Windows/Fonts/arial.ttf", "C:/Windows/Fonts/consola.ttf"):
        p = Path(candidate)
        if p.is_file():
            try:
                return ImageFont.truetype(str(p), size)
            except Exception:
                pass
    return ImageFont.load_default()


def build_sheet(shots_dir: Path, out_path: Path, title: str, cols: int = 4, cell_w: int = 480, cell_h: int = 360) -> dict:
    out_path = assert_allowed_write(out_path, "artifacts")
    ensure_lab_dir(out_path.parent, "artifacts")

    ordered_names = ["front.png", "side.png", "back.png", "face.png", "compare_agnes.png"]
    found: list[Path] = []
    for nm in ordered_names:
        p = shots_dir / nm
        if p.is_file():
            found.append(p)
    for p in sorted(shots_dir.glob("clip_*.png")):
        found.append(p)
    for p in sorted(shots_dir.glob("*.png")):
        if p not in found:
            found.append(p)

    # Cap at 12 panels to keep visual review sharp and readable
    found = found[:12]
    if not found:
        return {"ok": False, "error": f"No PNG captures in {shots_dir}"}

    rows = (len(found) + cols - 1) // cols
    header_h = 44
    label_h = 26
    pad = 8
    canvas_w = pad + cols * (cell_w + pad)
    canvas_h = header_h + pad + rows * (cell_h + label_h + pad)

    canvas = Image.new("RGB", (canvas_w, canvas_h), (18, 22, 26))
    draw = ImageDraw.Draw(canvas)
    title_font = load_font(20)
    label_font = load_font(14)

    draw.text((pad + 4, 10), title, fill=(238, 224, 188), font=title_font)

    for idx, p in enumerate(found):
        r = idx // cols
        c = idx % cols
        x0 = pad + c * (cell_w + pad)
        y0 = header_h + pad + r * (cell_h + label_h + pad)
        with Image.open(p) as im:
            rgb = im.convert("RGB")
            rgb.thumbnail((cell_w, cell_h), Image.Resampling.LANCZOS)
            ox = x0 + (cell_w - rgb.width) // 2
            oy = y0 + (cell_h - rgb.height) // 2
            draw.rectangle([x0, y0, x0 + cell_w, y0 + cell_h], fill=(28, 34, 40), outline=(65, 78, 90))
            canvas.paste(rgb, (ox, oy))
        label = p.stem.replace("_", " ")
        draw.text((x0 + 6, y0 + cell_h + 4), label, fill=(210, 218, 226), font=label_font)

    canvas.save(out_path, format="PNG", optimize=True)
    return {"ok": True, "output": str(out_path), "panels": len(found), "size": [canvas_w, canvas_h]}


def main() -> int:
    parser = argparse.ArgumentParser(description="Build labeled contact sheet from capture directory")
    parser.add_argument("--id", required=True)
    parser.add_argument("--shots-dir", default=None)
    parser.add_argument("--out", default=None)
    parser.add_argument("--title", default=None)
    args = parser.parse_args()

    shots_dir = Path(args.shots_dir) if args.shots_dir else (LAB_ARTIFACTS_DIR / "shots" / args.id)
    out_path = Path(args.out) if args.out else (LAB_ARTIFACTS_DIR / "sheets" / f"{args.id}.png")
    res = build_sheet(shots_dir, out_path, args.title or f"Visual Lab Review · {args.id}")
    print(res)
    return 0 if res["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
