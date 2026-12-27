"""Round 2 Unity batchmode sampler (with BlendShapes) and offscreen source capture runner."""
from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
import time
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from lab_paths import (  # noqa: E402
    REVISAO2_ARTIFACTS_DIR,
    REVISAO2_PRIVATE_DIR,
    UNITY_EXE,
    assert_allowed_write,
    ensure_lab_dir,
)
from sample_unity import FileLock  # noqa: E402


def prepare_unity_project_r2() -> Path:
    project_dir = ensure_lab_dir(REVISAO2_PRIVATE_DIR / "unity-work" / "RigSamplerR2", "private_r2")
    for sub in ("Assets/Editor", "Packages", "ProjectSettings"):
        ensure_lab_dir(project_dir / sub, "private_r2")
    manifest_path = assert_allowed_write(project_dir / "Packages" / "manifest.json", "private_r2")
    manifest_data = {
        "dependencies": {
            "com.unity.modules.animation": "1.0.0",
            "com.unity.modules.assetbundle": "1.0.0",
            "com.unity.modules.imageconversion": "1.0.0",
        }
    }
    manifest_text = json.dumps(manifest_data, indent=2)
    if not manifest_path.is_file() or manifest_path.read_text(encoding="utf-8") != manifest_text:
        manifest_path.write_text(manifest_text, encoding="utf-8")
    src_cs = SCRIPT_DIR / "SampleRigR2.cs"
    dst_cs = assert_allowed_write(project_dir / "Assets" / "Editor" / "SampleRigR2.cs", "private_r2")
    src_bytes = src_cs.read_bytes()
    if not dst_cs.is_file() or dst_cs.read_bytes() != src_bytes:
        dst_cs.write_bytes(src_bytes)
    return project_dir


def sample_bundle_r2(bundle_path: Path, out_dir: Path, log_path: Path, timeout_s: int = 240) -> dict:
    if not UNITY_EXE.is_file():
        raise FileNotFoundError(f"Unity Editor executable not found: {UNITY_EXE}")
    if not bundle_path.is_file():
        raise FileNotFoundError(f"AssetBundle not found: {bundle_path}")

    out_dir = ensure_lab_dir(out_dir, "private_r2")
    log_path = assert_allowed_write(log_path, "private_r2")
    ensure_lab_dir(log_path.parent, "private_r2")

    source_txt = assert_allowed_write(out_dir / "source.txt", "private_r2")
    source_txt.write_text(str(bundle_path.resolve()), encoding="utf-8")

    for stale in ("rig_meta.json", "rig_samples.bin", "rig_blendshapes.json", "rig_blendshapes.bin"):
        sp = out_dir / stale
        if sp.is_file():
            sp.unlink()

    lock_path = assert_allowed_write(REVISAO2_PRIVATE_DIR / "unity-work" / ".unity.lock", "private_r2")
    t0 = time.time()
    with FileLock(lock_path):
        project_dir = prepare_unity_project_r2()
        env = dict(os.environ, AH_CLIP_DIR=str(out_dir))
        cmd = [
            str(UNITY_EXE),
            "-batchmode",
            "-quit",
            "-nographics",
            "-projectPath",
            str(project_dir),
            "-executeMethod",
            "SampleRigR2.Run",
            "-logFile",
            str(log_path),
        ]
        proc = subprocess.run(cmd, env=env, timeout=timeout_s, capture_output=True, text=True)
    elapsed = round(time.time() - t0, 2)

    meta_path = out_dir / "rig_meta.json"
    bin_path = out_dir / "rig_samples.bin"
    bs_meta_path = out_dir / "rig_blendshapes.json"
    if proc.returncode != 0 or not meta_path.is_file() or not bin_path.is_file():
        tail = ""
        if log_path.is_file():
            lines = log_path.read_text(encoding="utf-8", errors="replace").splitlines()
            interesting = [ln for ln in lines if any(k in ln for k in ("AHLABR2", "Exception", "Error", "error CS"))]
            tail = "\n".join((interesting or lines)[-30:])
        raise RuntimeError(f"Unity R2 sampling failed (rc={proc.returncode}, {elapsed}s):\n{tail}")

    meta = json.loads(meta_path.read_text(encoding="utf-8"))
    bs_meta = json.loads(bs_meta_path.read_text(encoding="utf-8")) if bs_meta_path.is_file() else {"entries": []}
    return {
        "ok": True,
        "elapsed_s": elapsed,
        "meta_path": str(meta_path),
        "samples_path": str(bin_path),
        "blendshapes_meta_path": str(bs_meta_path),
        "log_path": str(log_path),
        "prefab_name": meta.get("prefabName"),
        "node_count": meta.get("nodeCount"),
        "smr_count": len(meta.get("smrs", [])),
        "mr_count": len(meta.get("mrs", [])),
        "clip_count": len(meta.get("clips", [])),
        "blendshape_smr_count": len(bs_meta.get("entries", [])),
        "rest_height_unity": meta.get("restHeight"),
    }


def run_capture_batch(job_json_path: Path, log_path: Path | None = None, timeout_s: int = 360) -> dict:
    if not UNITY_EXE.is_file():
        raise FileNotFoundError(f"Unity Editor executable not found: {UNITY_EXE}")
    job_data = json.loads(job_json_path.read_text(encoding="utf-8"))
    report_path = assert_allowed_write(Path(job_data["reportPath"]), "artifacts_r2")
    ensure_lab_dir(report_path.parent, "artifacts_r2")
    for m in job_data.get("models") or []:
        assert_allowed_write(Path(m["outDir"]), "artifacts_r2")
        ensure_lab_dir(Path(m["outDir"]), "artifacts_r2")

    if log_path is None:
        log_path = REVISAO2_PRIVATE_DIR / "unity-work" / "unity-capture.log"
    log_path = assert_allowed_write(log_path, "private_r2")
    ensure_lab_dir(log_path.parent, "private_r2")
    if report_path.is_file():
        report_path.unlink()

    lock_path = assert_allowed_write(REVISAO2_PRIVATE_DIR / "unity-work" / ".unity.lock", "private_r2")
    t0 = time.time()
    with FileLock(lock_path):
        project_dir = prepare_unity_project_r2()
        env = dict(os.environ, AH_CAPTURE_JOB=str(job_json_path.resolve()))
        # Deliberately NO -nographics so Unity initializes GPU (D3D11/Vulkan) for Camera.Render()
        cmd = [
            str(UNITY_EXE),
            "-batchmode",
            "-quit",
            "-projectPath",
            str(project_dir),
            "-executeMethod",
            "SampleRigR2.CaptureSourceBatch",
            "-logFile",
            str(log_path),
        ]
        proc = subprocess.run(cmd, env=env, timeout=timeout_s, capture_output=True, text=True)
    elapsed = round(time.time() - t0, 2)

    if proc.returncode != 0 or not report_path.is_file():
        tail = ""
        if log_path.is_file():
            lines = log_path.read_text(encoding="utf-8", errors="replace").splitlines()
            interesting = [ln for ln in lines if any(k in ln for k in ("AHCAPR2", "Exception", "Error", "error CS", "Direct3D", "Vulkan"))]
            tail = "\n".join((interesting or lines)[-35:])
        raise RuntimeError(f"Unity R2 capture batch failed (rc={proc.returncode}, {elapsed}s):\n{tail}")

    rep = json.loads(report_path.read_text(encoding="utf-8"))
    rep["elapsed_s"] = elapsed
    return rep


def main() -> int:
    parser = argparse.ArgumentParser(description="Round 2 Unity sampler and offscreen source capture runner")
    parser.add_argument("--bundle", default=None)
    parser.add_argument("--out-dir", default=None)
    parser.add_argument("--log", default=None)
    parser.add_argument("--capture-batch", default=None, help="Path to capture job JSON inside private/visual-lab/revisao-2/")
    parser.add_argument("--timeout", type=int, default=360)
    args = parser.parse_args()

    if args.capture_batch:
        res = run_capture_batch(Path(args.capture_batch), Path(args.log) if args.log else None, timeout_s=args.timeout)
        print(json.dumps({
            "ok": res.get("ok"),
            "elapsed_s": res.get("elapsed_s"),
            "gpu": res.get("graphicsDeviceName"),
            "type": res.get("graphicsDeviceType"),
            "models": len(res.get("models") or []),
            "shots": sum(len(m.get("shots") or []) for m in (res.get("models") or [])),
        }, ensure_ascii=False))
        return 0 if res.get("ok") else 1

    if not args.bundle or not args.out_dir:
        parser.error("Provide --capture-batch OR (--bundle and --out-dir)")
    log_p = Path(args.log) if args.log else (Path(args.out_dir).parent / "unity.log")
    res = sample_bundle_r2(Path(args.bundle), Path(args.out_dir), log_p, timeout_s=args.timeout)
    print(json.dumps(res, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
