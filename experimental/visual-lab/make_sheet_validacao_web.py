"""Build labeled side-by-side comparison sheets strictly inside artifacts/visual-lab/validacao-web-stella-mark-diana/."""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from lab_paths import PROJECT_ROOT, assert_allowed_write, ensure_lab_dir  # noqa: E402


def _resolve_repo_path(p_str: str) -> Path:
    p = Path(p_str)
    return p if p.is_absolute() else (PROJECT_ROOT / p)


def _to_rel_posix(p: Path) -> str:
    try:
        return str(p.resolve().relative_to(PROJECT_ROOT)).replace("\\", "/")
    except ValueError:
        return p.name


def load_font(size: int) -> ImageFont.ImageFont:
    for candidate in ("C:/Windows/Fonts/segoeui.ttf", "C:/Windows/Fonts/arial.ttf", "C:/Windows/Fonts/consola.ttf"):
        p = Path(candidate)
        if p.is_file():
            try:
                return ImageFont.truetype(str(p), size)
            except Exception:
                pass
    return ImageFont.load_default()


def build_sheet(title: str, subtitle: str, panels: list[dict], out_path: Path, cols: int = 2, cell_w: int = 580, cell_h: int = 390) -> dict:
    out_path = assert_allowed_write(out_path, "artifacts_validacao_web")
    ensure_lab_dir(out_path.parent, "artifacts_validacao_web")
    if not panels:
        return {"ok": False, "error": "No panels provided"}

    rows = (len(panels) + cols - 1) // cols
    header_h = 62 if subtitle else 44
    label_h = 28
    pad = 10
    canvas_w = pad + cols * (cell_w + pad)
    canvas_h = header_h + pad + rows * (cell_h + label_h + pad)

    canvas = Image.new("RGB", (canvas_w, canvas_h), (15, 20, 24))
    draw = ImageDraw.Draw(canvas)
    title_font = load_font(20)
    sub_font = load_font(13)
    label_font = load_font(13)

    draw.text((pad + 4, 8), title, fill=(238, 224, 188), font=title_font)
    if subtitle:
        draw.text((pad + 4, 34), subtitle, fill=(170, 185, 200), font=sub_font)

    colors = {
        "active_eco": (215, 178, 92),
        "candidate_combined": (92, 185, 122),
        "static_eco": (180, 145, 76),
        "static_combined": (84, 170, 176),
    }

    for idx, pan in enumerate(panels):
        r = idx // cols
        c = idx % cols
        x0 = pad + c * (cell_w + pad)
        y0 = header_h + pad + r * (cell_h + label_h + pad)
        outline = colors.get(pan.get("tag", ""), (76, 90, 104))
        draw.rectangle([x0, y0, x0 + cell_w, y0 + cell_h], fill=(24, 32, 40), outline=outline, width=2)
        img_p = _resolve_repo_path(pan["path"])
        if img_p.is_file():
            with Image.open(img_p) as im:
                rgb = im.convert("RGB")
                # Support optional normalized crop box [x0, y0, x1, y1]
                crop = pan.get("crop")
                if crop and len(crop) == 4:
                    w, h = rgb.size
                    rgb = rgb.crop((int(crop[0] * w), int(crop[1] * h), int(crop[2] * w), int(crop[3] * h)))
                rgb.thumbnail((cell_w - 4, cell_h - 4), Image.Resampling.LANCZOS)
                ox = x0 + (cell_w - rgb.width) // 2
                oy = y0 + (cell_h - rgb.height) // 2
                canvas.paste(rgb, (ox, oy))
        else:
            draw.text((x0 + 14, y0 + cell_h // 2 - 8), f"MISSING: {img_p.name}", fill=(220, 120, 120), font=label_font)
        draw.text((x0 + 5, y0 + cell_h + 6), pan.get("label", img_p.stem), fill=(222, 228, 236), font=label_font)

    canvas.save(out_path, format="PNG", optimize=True)
    return {"ok": True, "output": _to_rel_posix(out_path), "panels": len(panels), "size": [canvas_w, canvas_h]}


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--spec", required=True)
    args = parser.parse_args()
    spec = json.loads(_resolve_repo_path(args.spec).read_text(encoding="utf-8"))
    res = build_sheet(
        title=spec["title"],
        subtitle=spec.get("subtitle", ""),
        panels=spec["panels"],
        out_path=_resolve_repo_path(spec["out"]),
        cols=int(spec.get("cols", 2)),
        cell_w=int(spec.get("cell_w", 580)),
        cell_h=int(spec.get("cell_h", 390)),
    )
    print(json.dumps(res, ensure_ascii=False))
    return 0 if res["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
