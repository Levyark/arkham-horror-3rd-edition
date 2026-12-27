"""Orchestrated single-investigator converter with strict path guards, validation, and safe promotion."""
from __future__ import annotations

import argparse
import datetime as dt
import json
import shutil
import subprocess
import sys
import time
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from build_glb import convert_to_glbs  # noqa: E402
from lab_paths import (  # noqa: E402
    BLENDER_EXE,
    CONVERTER_VERSION,
    LAB_ARTIFACTS_DIR,
    LAB_PRIVATE_DIR,
    assert_allowed_write,
    assert_valid_id,
    assert_valid_run_id,
    ensure_lab_dir,
    sha256_file,
    verify_git_ignore,
)
from optimize_glb import optimize_glb  # noqa: E402
from sample_unity import sample_bundle  # noqa: E402
from validate_glb import validate_glb  # noqa: E402


def run_blender_verify(glb_path: Path, report_path: Path, timeout_s: int = 120) -> dict:
    if not BLENDER_EXE.is_file():
        return {"ok": False, "error": f"Blender not found at {BLENDER_EXE}"}
    report_path = assert_allowed_write(report_path, "artifacts")
    ensure_lab_dir(report_path.parent, "artifacts")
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
    proc = subprocess.run(cmd, timeout=timeout_s, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if proc.returncode != 0 or not report_path.is_file():
        return {
            "ok": False,
            "returncode": proc.returncode,
            "stderr_tail": "\n".join(proc.stderr.splitlines()[-15:]),
            "stdout_tail": "\n".join(proc.stdout.splitlines()[-15:]),
        }
    return json.loads(report_path.read_text(encoding="utf-8"))


def main() -> int:
    parser = argparse.ArgumentParser(description="Convert one investigator from private manifest to validated lab GLBs")
    parser.add_argument("--id", required=True, help="Investigator ID (e.g., jenny-barnes)")
    parser.add_argument("--run-id", default=None, help="Exclusive run subfolder name")
    parser.add_argument("--dry-run", action="store_true", help="List planned inputs and outputs without executing")
    parser.add_argument("--force", action="store_true", help="Reconvert even if matching promoted output exists")
    parser.add_argument("--skip-blender", action="store_true", help="Skip Blender import verification")
    parser.add_argument("--no-promote", action="store_true", help="Leave validated GLBs in run staging folder")
    parser.add_argument("--optimize", action="store_true", help="Generate economic variant if heavy and gain >= 20%%")
    parser.add_argument("--yaw-deg", type=float, default=None, help="Optional manual Y-axis rotation override in degrees")
    parser.add_argument("--allow-agnes-sandbox", action="store_true", help="Allow isolated sandbox conversion of agnes-baker (never touches private/art)")
    args = parser.parse_args()

    inv_id = assert_valid_id(args.id)
    run_id = assert_valid_run_id(args.run_id or dt.datetime.now().strftime("%Y%m%d-%H%M%S"))

    verify_git_ignore()
    manifest_path = LAB_PRIVATE_DIR / "manifest.json"
    if not manifest_path.is_file():
        raise FileNotFoundError("Manifest missing. Run inventory.py first.")
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    rec = manifest.get("investigators", {}).get(inv_id)
    if not rec:
        raise KeyError(f"Unknown investigator id in manifest: {inv_id}")
    if inv_id == "agnes-baker" and not args.allow_agnes_sandbox:
        raise PermissionError("agnes-baker has verified reference originals in private/art/. Pass --allow-agnes-sandbox only for isolated calibration.")
    if rec.get("status") != "source_ready":
        raise RuntimeError(f"Source not ready for {inv_id}: {rec.get('status')}")

    bundle_path = Path(rec["local_bundle_path"])
    if not bundle_path.is_file():
        raise FileNotFoundError(f"Local bundle missing for {inv_id}")

    tts_scale = float(rec["tts_scale"]["x"])
    run_priv = LAB_PRIVATE_DIR / "runs" / run_id / inv_id
    run_art = LAB_ARTIFACTS_DIR / "runs" / run_id / inv_id
    cand_dir = LAB_PRIVATE_DIR / "candidates"
    cand_opt_dir = LAB_PRIVATE_DIR / "candidates-opt"

    stage_static = run_priv / f"{inv_id}.glb"
    stage_anim = run_priv / f"{inv_id}-anim.glb"
    final_static = cand_dir / f"{inv_id}.glb"
    final_anim = cand_dir / f"{inv_id}-anim.glb"

    for p in (run_priv, stage_static, stage_anim, final_static, final_anim):
        assert_allowed_write(p, "private")
    assert_allowed_write(run_art, "artifacts")

    if args.dry_run:
        print(f"=== CONVERT DRY-RUN: {inv_id} (run={run_id}) ===")
        print(f"  source_ref: {rec['source_ref']} (sha256={rec['source_sha256'][:16]}...)")
        print(f"  tts_scale:  {tts_scale}")
        print(f"  staging:    {run_priv}")
        print(f"  artifacts:  {run_art}")
        print(f"  promote_to: {final_static} / {final_anim}")
        return 0

    # Resume check: skip if existing promoted candidate matches hash & converter version and validates cleanly
    if (
        not args.force
        and not args.no_promote
        and rec.get("pipeline_status") == "promoted"
        and rec.get("source_sha256") == sha256_file(bundle_path)
        and rec.get("converter_version") == CONVERTER_VERSION
        and final_static.is_file()
    ):
        v_s = validate_glb(final_static)
        if v_s["ok"]:
            print(json.dumps({"id": inv_id, "skipped": True, "reason": "up_to_date_valid"}))
            return 0

    ensure_lab_dir(run_priv, "private")
    ensure_lab_dir(run_art, "artifacts")

    t0 = time.time()
    result = {
        "id": inv_id,
        "name": rec["name"],
        "run_id": run_id,
        "converter_version": CONVERTER_VERSION,
        "source_ref": rec["source_ref"],
        "source_sha256": rec["source_sha256"],
        "tts_scale": tts_scale,
        "timestamp": dt.datetime.now(dt.timezone.utc).astimezone().isoformat(timespec="seconds"),
        "ok": False,
        "promoted": False,
        "stages": {},
        "warnings": [],
        "errors": [],
    }

    try:
        # Stage 1: Unity batchmode rig & clip sampling
        unity_dir = run_priv / "unity"
        unity_log = run_priv / "unity.log"
        sample_info = sample_bundle(bundle_path, unity_dir, unity_log)
        result["stages"]["unity_sample"] = {
            "ok": True,
            "elapsed_s": sample_info["elapsed_s"],
            "prefab_name": sample_info["prefab_name"],
            "node_count": sample_info["node_count"],
            "smr_count": sample_info["smr_count"],
            "mr_count": sample_info["mr_count"],
            "clip_count": sample_info["clip_count"],
            "rest_height_unity": sample_info["rest_height_unity"],
        }

        # Stage 2: Build faithful static & animated GLBs
        build_report_path = run_art / "build-report.json"
        build_info = convert_to_glbs(
            investigator_id=inv_id,
            bundle_path=bundle_path,
            rig_dir=unity_dir,
            out_static=stage_static,
            out_anim=stage_anim,
            tts_scale=tts_scale,
            yaw_deg=args.yaw_deg,
        )
        build_report_path.write_text(json.dumps(build_info, indent=2, ensure_ascii=False), encoding="utf-8")
        result["stages"]["build_glb"] = build_info
        result["warnings"].extend(build_info.get("warnings", []))

        # Stage 3: Strict Python GLB structural validation
        val_static = validate_glb(stage_static, expect_animations=False)
        (run_art / "validate-static.json").write_text(json.dumps(val_static, indent=2, ensure_ascii=False), encoding="utf-8")
        result["stages"]["validate_static"] = val_static

        val_anim = None
        if stage_anim.is_file():
            val_anim = validate_glb(stage_anim, expect_animations=True)
            (run_art / "validate-anim.json").write_text(json.dumps(val_anim, indent=2, ensure_ascii=False), encoding="utf-8")
            result["stages"]["validate_anim"] = val_anim

        # Stage 4: Isolated Blender verification
        blender_static = None
        blender_anim = None
        if not args.skip_blender:
            blender_static = run_blender_verify(stage_static, run_art / "blender-static.json")
            result["stages"]["blender_static"] = blender_static
            if stage_anim.is_file():
                blender_anim = run_blender_verify(stage_anim, run_art / "blender-anim.json")
                result["stages"]["blender_anim"] = blender_anim

        static_ok = val_static["ok"] and (args.skip_blender or (blender_static and blender_static.get("ok")))
        anim_ok = (not stage_anim.is_file()) or (
            val_anim is not None and val_anim["ok"] and (args.skip_blender or (blender_anim and blender_anim.get("ok")))
        )

        if not static_ok:
            result["errors"].append("static_validation_failed")
        if stage_anim.is_file() and not anim_ok:
            result["errors"].append("anim_validation_failed")

        result["ok"] = static_ok and anim_ok

        # Stage 5: Optional promotion (never overwrites an approved candidate with a failed attempt)
        if static_ok and not args.no_promote and not (inv_id == "agnes-baker"):
            ensure_lab_dir(cand_dir, "private")
            shutil.copy2(stage_static, assert_allowed_write(final_static, "private"))
            promoted_files = {"static": f"private/visual-lab/candidates/{inv_id}.glb"}
            if stage_anim.is_file() and anim_ok:
                shutil.copy2(stage_anim, assert_allowed_write(final_anim, "private"))
                promoted_files["animated"] = f"private/visual-lab/candidates/{inv_id}-anim.glb"
            result["promoted"] = True
            result["promoted_files"] = promoted_files

        # Stage 6: Optional economic variant (only if source >= 8MB or max texture > 1024px)
        if args.optimize and static_ok:
            opt_reports = {}
            for tag, src_glb, target_name in [
                ("static", stage_static, f"{inv_id}.glb"),
                ("animated", stage_anim, f"{inv_id}-anim.glb"),
            ]:
                if not src_glb.is_file():
                    continue
                if tag == "animated" and not anim_ok:
                    continue
                vinfo = val_static if tag == "static" else val_anim
                if src_glb.stat().st_size > 8 * 1024 * 1024 or (vinfo and vinfo.get("max_texture_dim", 0) > 1024):
                    opt_dst = cand_opt_dir / target_name
                    opt_res = optimize_glb(src_glb, opt_dst, max_albedo=1024, max_normal=512, min_gain_pct=20.0)
                    opt_reports[tag] = opt_res
            if opt_reports:
                result["stages"]["optimize"] = opt_reports

    except Exception as exc:
        result["ok"] = False
        result["errors"].append(f"{type(exc).__name__}: {exc}")

    result["elapsed_total_s"] = round(time.time() - t0, 2)
    report_file = assert_allowed_write(run_art / "run-report.json", "artifacts")
    report_file.write_text(json.dumps(result, indent=2, ensure_ascii=False), encoding="utf-8")

    # Compact summary for stdout
    print(json.dumps({
        "id": inv_id,
        "ok": result["ok"],
        "promoted": result["promoted"],
        "elapsed_s": result["elapsed_total_s"],
        "static_tris": result["stages"].get("validate_static", {}).get("triangles"),
        "static_bytes": result["stages"].get("validate_static", {}).get("bytes"),
        "anim_bytes": result["stages"].get("validate_anim", {}).get("bytes"),
        "height_m": result["stages"].get("build_glb", {}).get("rest_height_m"),
        "warnings": result["warnings"],
        "errors": result["errors"],
        "report": str(report_file.relative_to(LAB_ARTIFACTS_DIR)),
    }, ensure_ascii=False))
    return 0 if result["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
