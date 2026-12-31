"""Empacota artes locais do Arkham Horror Web em arquivos .zip modulares e otimizados.

Gera em artifacts/pacotes-artes/ (fora do Git):
  1. arkham-web-artes-essenciais.zip      -> Artes 2D (mesa, investigadores, bens, ícones, Mito, 2 .obj) + 1.701 faces deduplicadas em WebP
  2. arkham-web-manuais-pdf.zip           -> 7 manuais PDF do Compêndio (docs/)
  3. arkham-web-miniaturas-3d-eco.zip     -> Miniaturas 3D econômicas (.glb)
  4. arkham-web-miniaturas-3d-completo.zip -> Miniaturas 3D em qualidade completa (.glb)

Uso:
  python -X utf8 tools/empacotar_artes.py
  python -X utf8 tools/empacotar_artes.py --apenas essenciais
  python -X utf8 tools/empacotar_artes.py --qualidade 88 --max-lado 1400 --pasta
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import shutil
import time
import zipfile
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
PRIVATE = ROOT / "private"
ART_DIR = PRIVATE / "art"
CARDS_DIR = PRIVATE / "cards"
FACES_DIR = PRIVATE / "biblioteca" / "faces"
BIB_JSON = PRIVATE / "biblioteca" / "biblioteca.json"
OUT_DIR = ROOT / "artifacts" / "pacotes-artes"
CACHE_DIR = OUT_DIR / ".webp-cache"


def convert_one(src: Path, dst: Path, quality: int, max_side: int) -> tuple[str, int, bool]:
    if dst.exists() and dst.stat().st_size > 0:
        return (dst.name, dst.stat().st_size, True)
    dst.parent.mkdir(parents=True, exist_ok=True)
    tmp = dst.with_suffix(".webp.tmp")
    with Image.open(src) as im:
        if im.mode not in ("RGB", "RGBA"):
            im = im.convert("RGBA" if "transparency" in im.info else "RGB")
        if max(im.size) > max_side:
            im.thumbnail((max_side, max_side), Image.Resampling.LANCZOS)
        im.save(tmp, format="WEBP", quality=quality, method=4)
    tmp.replace(dst)
    return (dst.name, dst.stat().st_size, False)


def collect_card_sources() -> dict[str, tuple[str, Path]]:
    """Retorna stem -> ('copy'|'convert', path) deduplicado."""
    sources: dict[str, tuple[str, Path]] = {}
    if CARDS_DIR.exists():
        for p in sorted(CARDS_DIR.glob("*.webp")):
            sources[p.stem] = ("copy", p)

    referenced_stems: set[str] = set()
    if BIB_JSON.exists():
        bib = json.loads(BIB_JSON.read_text(encoding="utf-8"))
        for c in bib.get("cards", {}).values():
            for side in ("Face", "Back"):
                stem = (c.get("sides") or {}).get(side, {}).get("image")
                if stem:
                    referenced_stems.add(stem)

    if FACES_DIR.exists():
        for stem in sorted(referenced_stems) if referenced_stems else sorted(p.stem for p in FACES_DIR.glob("*.png")):
            if stem in sources:
                continue
            p = FACES_DIR / f"{stem}.png"
            if p.exists():
                sources[stem] = ("convert", p)
    return sources


def make_manifest(pack_name: str, entries: list[tuple[str, Path]]) -> dict:
    h = hashlib.sha256()
    total_bytes = 0
    for arcname, path in sorted(entries, key=lambda x: x[0]):
        sz = path.stat().st_size
        total_bytes += sz
        h.update(f"{arcname}:{sz}\n".encode("utf-8"))
    return {
        "format": "arkham-web-art-pack",
        "version": 1,
        "pack": pack_name,
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "fileCount": len(entries),
        "uncompressedBytes": total_bytes,
        "indexSha256": h.hexdigest(),
    }


def write_zip(zip_path: Path, entries: list[tuple[str, Path]], pack_name: str, export_folder: bool = False) -> tuple[int, int]:
    tmp = zip_path.with_suffix(".zip.tmp")
    manifest = make_manifest(pack_name, entries)
    manifest_bytes = json.dumps(manifest, ensure_ascii=False, indent=2).encode("utf-8")

    # Arquivos já comprimidos usam ZIP_STORED para empacotar e extrair muito mais rápido.
    stored_exts = {".webp", ".png", ".jpg", ".jpeg", ".pdf", ".glb"}
    with zipfile.ZipFile(tmp, mode="w", allowZip64=True) as zf:
        for arcname, src in entries:
            comp = zipfile.ZIP_STORED if src.suffix.lower() in stored_exts else zipfile.ZIP_DEFLATED
            zf.write(src, arcname=arcname, compress_type=comp)
        zf.writestr("manifest.json", manifest_bytes, compress_type=zipfile.ZIP_DEFLATED)
    tmp.replace(zip_path)

    if export_folder:
        folder = OUT_DIR / zip_path.stem
        if folder.exists():
            shutil.rmtree(folder)
        folder.mkdir(parents=True, exist_ok=True)
        for arcname, src in entries:
            dst = folder / arcname
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, dst)
        (folder / "manifest.json").write_bytes(manifest_bytes)

    return len(entries), zip_path.stat().st_size


def pack_essenciais(quality: int, max_side: int, workers: int, export_folder: bool) -> dict:
    t0 = time.time()
    entries: list[tuple[str, Path]] = []

    # 1. Artes 2D e malhas do tabuleiro (.webp + .obj)
    art_count = 0
    for p in sorted(ART_DIR.iterdir()):
        if not p.is_file():
            continue
        if p.suffix.lower() in (".webp", ".obj"):
            entries.append((f"art/{p.name}", p))
            art_count += 1

    # 2. Faces únicas deduplicadas de cartas
    card_sources = collect_card_sources()
    to_convert = [(stem, p) for stem, (kind, p) in card_sources.items() if kind == "convert"]
    cached_hits = 0
    converted_now = 0
    orig_bytes = 0
    final_card_bytes = 0

    for stem, (kind, p) in card_sources.items():
        if kind == "copy":
            entries.append((f"cards/{stem}.webp", p))
            orig_bytes += p.stat().st_size
            final_card_bytes += p.stat().st_size
        else:
            orig_bytes += p.stat().st_size

    if to_convert:
        CACHE_DIR.mkdir(parents=True, exist_ok=True)
        print(f"Convertendo/validando {len(to_convert)} faces PNG -> WebP (q={quality}, max={max_side}px, {workers} threads)...")
        with ThreadPoolExecutor(max_workers=workers) as pool:
            futs = {
                pool.submit(convert_one, src, CACHE_DIR / f"{stem}.webp", quality, max_side): stem
                for stem, src in to_convert
            }
            done = 0
            for fut in as_completed(futs):
                stem = futs[fut]
                _, sz, hit = fut.result()
                if hit:
                    cached_hits += 1
                else:
                    converted_now += 1
                final_card_bytes += sz
                entries.append((f"cards/{stem}.webp", CACHE_DIR / f"{stem}.webp"))
                done += 1
                if done % 250 == 0 or done == len(to_convert):
                    print(f"  {done}/{len(to_convert)} faces prontas ({time.time() - t0:.1f}s)")

    out_zip = OUT_DIR / "arkham-web-artes-essenciais.zip"
    count, zsize = write_zip(out_zip, entries, "essenciais-2d-e-cartas", export_folder=export_folder)
    return {
        "file": out_zip.name,
        "artFiles": art_count,
        "cardFaces": len(card_sources),
        "copiedWebp": len(card_sources) - len(to_convert),
        "convertedPng": len(to_convert),
        "cacheHits": cached_hits,
        "convertedNow": converted_now,
        "totalFiles": count,
        "originalCardsMB": round(orig_bytes / 1048576, 1),
        "packedCardsMB": round(final_card_bytes / 1048576, 1),
        "zipMB": round(zsize / 1048576, 1),
        "seconds": round(time.time() - t0, 1),
    }


def pack_manuais(export_folder: bool) -> dict:
    t0 = time.time()
    entries = [(f"docs/{p.name}", p) for p in sorted(ART_DIR.glob("*.pdf"))]
    out_zip = OUT_DIR / "arkham-web-manuais-pdf.zip"
    count, zsize = write_zip(out_zip, entries, "manuais-pdf", export_folder=export_folder)
    return {"file": out_zip.name, "totalFiles": count, "zipMB": round(zsize / 1048576, 1), "seconds": round(time.time() - t0, 1)}


def pack_models(mode: str, export_folder: bool) -> dict:
    t0 = time.time()
    is_eco = mode == "eco"
    entries: list[tuple[str, Path]] = []

    def match_mode(name: str) -> bool:
        if is_eco:
            return "-eco" in name or name == "brumas.glb"
        return "-eco" not in name

    for p in sorted(ART_DIR.glob("*.glb")):
        if match_mode(p.name):
            entries.append((f"art/{p.name}", p))
    for kind in ("investigadores", "monstros"):
        sub = ART_DIR / kind
        if sub.exists():
            for p in sorted(sub.glob("*.glb")):
                if match_mode(p.name):
                    entries.append((f"models/{kind}/{p.name}", p))

    name = "arkham-web-miniaturas-3d-eco.zip" if is_eco else "arkham-web-miniaturas-3d-completo.zip"
    out_zip = OUT_DIR / name
    count, zsize = write_zip(out_zip, entries, f"miniaturas-3d-{mode}", export_folder=export_folder)
    return {"file": out_zip.name, "totalFiles": count, "zipMB": round(zsize / 1048576, 1), "seconds": round(time.time() - t0, 1)}


def main() -> None:
    parser = argparse.ArgumentParser(description="Empacotar artes locais do Arkham Horror Web.")
    parser.add_argument("--apenas", choices=["essenciais", "manuais", "eco", "completo"], default=None)
    parser.add_argument("--qualidade", type=int, default=88)
    parser.add_argument("--max-lado", type=int, default=1400)
    parser.add_argument("--threads", type=int, default=max(2, min(8, os.cpu_count() or 4)))
    parser.add_argument("--pasta", action="store_true", help="Também exporta a pasta descompactada de cada pacote.")
    args = parser.parse_args()

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    results = {}
    targets = [args.apenas] if args.apenas else ["essenciais", "manuais", "eco", "completo"]
    for t in targets:
        if t == "essenciais":
            results[t] = pack_essenciais(args.qualidade, args.max_lado, args.threads, args.pasta)
        elif t == "manuais":
            results[t] = pack_manuais(args.pasta)
        elif t == "eco":
            results[t] = pack_models("eco", args.pasta)
        elif t == "completo":
            results[t] = pack_models("completo", args.pasta)
        print(f"[OK] {t}: {json.dumps(results[t], ensure_ascii=False)}")

    summary_path = OUT_DIR / "RESUMO_PACOTES.json"
    summary_path.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Resumo salvo em {summary_path}")


if __name__ == "__main__":
    main()
