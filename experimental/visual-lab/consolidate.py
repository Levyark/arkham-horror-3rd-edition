"""Consolidate per-run conversion reports, Playwright checks, and visual reviews into manifest.json."""
from __future__ import annotations

import datetime as dt
import json
import sys
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from lab_paths import (  # noqa: E402
    CONVERTER_VERSION,
    LAB_ARTIFACTS_DIR,
    LAB_PRIVATE_DIR,
    assert_allowed_write,
    ensure_lab_dir,
)


def main() -> int:
    manifest_path = assert_allowed_write(LAB_PRIVATE_DIR / "manifest.json", "private")
    if not manifest_path.is_file():
        raise FileNotFoundError("private/visual-lab/manifest.json not found")
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    invs = manifest.get("investigators", {})

    # 1. Gather latest approved run-report per id (never overwrite promoted with a failed attempt)
    latest_ok_by_id: dict[str, dict] = {}
    latest_any_by_id: dict[str, dict] = {}
    runs_dir = LAB_ARTIFACTS_DIR / "runs"
    if runs_dir.is_dir():
        for rp in sorted(runs_dir.glob("*/*/run-report.json"), key=lambda p: p.stat().st_mtime):
            try:
                data = json.loads(rp.read_text(encoding="utf-8"))
            except Exception:
                continue
            inv_id = data.get("id")
            if not inv_id:
                continue
            latest_any_by_id[inv_id] = data
            if data.get("ok") and data.get("promoted"):
                latest_ok_by_id[inv_id] = data

    # 2. Gather latest Playwright result per id
    pw_by_id: dict[str, dict] = {}
    reports_dir = LAB_ARTIFACTS_DIR / "reports"
    if reports_dir.is_dir():
        for pp in sorted(reports_dir.glob("playwright-*.json"), key=lambda p: p.stat().st_mtime):
            try:
                data = json.loads(pp.read_text(encoding="utf-8"))
            except Exception:
                continue
            renderer_info = data.get("renderer", {})
            for rid, res in (data.get("results") or {}).items():
                key = "agnes-baker" if rid == "agnes-baker-ref" else rid
                pw_by_id[key] = {
                    **res,
                    "report_file": pp.name,
                    "renderer_is_software": renderer_info.get("isSoftware"),
                    "renderer_name": renderer_info.get("renderer"),
                }

    # 3. Load manual visual review notes (written by Neon Orchestrator after read_file inspection)
    reviews_path = LAB_ARTIFACTS_DIR / "visual-reviews.json"
    reviews = {}
    if reviews_path.is_file():
        reviews = json.loads(reviews_path.read_text(encoding="utf-8"))

    # 4. Update each investigator record
    cand_dir = LAB_PRIVATE_DIR / "candidates"
    cand_opt_dir = LAB_PRIVATE_DIR / "candidates-opt"

    totals = {
        "catalog_sheets": manifest.get("summary", {}).get("catalog_sheet_count", 0),
        "unique_identities": len(invs),
        "sources_missing": 0,
        "ambiguous": 0,
        "valid_static": 0,
        "valid_animated": 0,
        "clips_checked": 0,
        "clips_animated_verified": 0,
        "clips_source_static_pose": 0,
        "playwright_ok": 0,
        "visual_reviewed": 0,
        "economic_variants": 0,
        "failed_latest": 0,
    }

    public_summary_rows = []
    for inv_id, rec in sorted(invs.items()):
        if rec.get("status") != "source_ready":
            totals["sources_missing"] += 1
        if rec.get("ambiguities"):
            totals["ambiguous"] += 1

        if inv_id == "agnes-baker":
            rec["pipeline_status"] = "reference_verified"
            rec["converter_version"] = CONVERTER_VERSION
            rec["outputs"] = {
                "static": "private/art/agnes-baker.glb",
                "animated": "private/art/agnes-baker-anim.glb",
            }
            rec["metrics"] = {
                "static_bytes": rec.get("reference", {}).get("static_size"),
                "anim_bytes": rec.get("reference", {}).get("anim_size"),
                "triangles": 10022,
                "bones": 78,
                "height_m": 1.8395,
            }
            totals["valid_static"] += 1
            totals["valid_animated"] += 1
        else:
            ok_rep = latest_ok_by_id.get(inv_id)
            any_rep = latest_any_by_id.get(inv_id)
            if ok_rep:
                rec["pipeline_status"] = "promoted"
                rec["converter_version"] = ok_rep.get("converter_version", CONVERTER_VERSION)
                rec["outputs"] = dict(ok_rep.get("promoted_files", {}))
                if (cand_opt_dir / f"{inv_id}.glb").is_file():
                    rec["outputs"]["opt_static"] = f"private/visual-lab/candidates-opt/{inv_id}.glb"
                if (cand_opt_dir / f"{inv_id}-anim.glb").is_file():
                    rec["outputs"]["opt_animated"] = f"private/visual-lab/candidates-opt/{inv_id}-anim.glb"
                vs = ok_rep.get("stages", {}).get("validate_static", {})
                va = ok_rep.get("stages", {}).get("validate_anim", {})
                bg = ok_rep.get("stages", {}).get("build_glb", {})
                rec["metrics"] = {
                    "static_bytes": vs.get("bytes"),
                    "anim_bytes": va.get("bytes") if va else None,
                    "triangles": vs.get("triangles"),
                    "anim_triangles": va.get("triangles") if va else None,
                    "bones": max(vs.get("bones", 0), va.get("bones", 0) if va else 0),
                    "meshes": vs.get("meshes"),
                    "materials": vs.get("materials"),
                    "textures": vs.get("textures"),
                    "max_texture_dim": max(vs.get("max_texture_dim", 0), va.get("max_texture_dim", 0) if va else 0),
                    "est_gpu_texture_mb": va.get("est_gpu_texture_mb") if va else vs.get("est_gpu_texture_mb"),
                    "height_m": bg.get("rest_height_m"),
                    "applied_scale": bg.get("applied_scale"),
                }
                rec["warnings"] = list(ok_rep.get("warnings", []))
                if (cand_dir / f"{inv_id}.glb").is_file() and vs.get("ok"):
                    totals["valid_static"] += 1
                if (cand_dir / f"{inv_id}-anim.glb").is_file() and va and va.get("ok"):
                    totals["valid_animated"] += 1
                if any(k.startswith("opt_") for k in rec["outputs"]):
                    totals["economic_variants"] += 1
                if any_rep and not any_rep.get("ok"):
                    rec["last_failed_attempt"] = {
                        "run_id": any_rep.get("run_id"),
                        "errors": any_rep.get("errors", []),
                    }
                    totals["failed_latest"] += 1
            elif any_rep:
                rec["pipeline_status"] = "failed"
                rec["failures"] = list(any_rep.get("errors", []))
                totals["failed_latest"] += 1

        pw = pw_by_id.get(inv_id)
        if pw:
            rec["playwright"] = {
                "ok": pw.get("ok"),
                "load_ms": pw.get("load_ms"),
                "renderer_is_software": pw.get("renderer_is_software"),
                "static_height_m": pw.get("static_height_m"),
                "anim_height_m": pw.get("anim_height_m"),
                "clips_count": len(pw.get("clips") or []),
                "console_errors": pw.get("console_errors") or [],
                "page_errors": pw.get("page_errors") or [],
                "report_file": pw.get("report_file"),
            }
            if pw.get("ok"):
                totals["playwright_ok"] += 1
            clips_status = {}
            for c in pw.get("clips") or []:
                totals["clips_checked"] += 1
                st = c.get("status", "unknown")
                if st == "animated_verified":
                    totals["clips_animated_verified"] += 1
                elif st == "source_static_pose":
                    totals["clips_source_static_pose"] += 1
                clips_status[c["name"]] = {
                    "duration_s": c.get("duration_s"),
                    "max_bone_disp": c.get("maxBoneDisplacement"),
                    "base_xz_drift": c.get("baseXZDrift"),
                    "foot_min_y": c.get("footMinY"),
                    "vis_changed": c.get("visChanged"),
                    "loop_reset_ok": c.get("loopResetOk"),
                    "status": st,
                }
            rec["clips_status"] = clips_status

        vr = reviews.get(inv_id) or reviews.get("agnes-baker-ref" if inv_id == "agnes-baker" else "")
        if vr and vr.get("reviewed"):
            rec["visual_review"] = vr
            totals["visual_reviewed"] += 1

        public_summary_rows.append({
            "id": inv_id,
            "name": rec.get("name"),
            "batch": rec.get("batch"),
            "pipeline_status": rec.get("pipeline_status"),
            "height_m": (rec.get("metrics") or {}).get("height_m"),
            "triangles": (rec.get("metrics") or {}).get("triangles"),
            "bones": (rec.get("metrics") or {}).get("bones"),
            "static_bytes": (rec.get("metrics") or {}).get("static_bytes"),
            "anim_bytes": (rec.get("metrics") or {}).get("anim_bytes"),
            "opt_available": any(k.startswith("opt_") for k in (rec.get("outputs") or {})),
            "playwright_ok": (rec.get("playwright") or {}).get("ok"),
            "clips_checked": len(rec.get("clips_status") or {}),
            "visual_reviewed": bool((rec.get("visual_review") or {}).get("reviewed")),
            "warnings": rec.get("warnings") or [],
        })

    now_iso = dt.datetime.now(dt.timezone.utc).astimezone().isoformat(timespec="seconds")
    manifest["consolidated_at"] = now_iso
    manifest["totals"] = totals
    manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding="utf-8")

    out_pub = assert_allowed_write(LAB_ARTIFACTS_DIR / "consolidated-report.json", "artifacts")
    ensure_lab_dir(out_pub.parent, "artifacts")
    out_pub.write_text(json.dumps({
        "consolidated_at": now_iso,
        "converter_version": CONVERTER_VERSION,
        "totals": totals,
        "investigators": public_summary_rows,
    }, indent=2, ensure_ascii=False), encoding="utf-8")

    print("TOTALS:", json.dumps(totals, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
