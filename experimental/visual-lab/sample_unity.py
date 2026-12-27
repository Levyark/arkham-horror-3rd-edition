"""Run Unity batchmode sampler in an isolated disposable project inside private/visual-lab/."""
from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from lab_paths import LAB_PRIVATE_DIR, UNITY_EXE, assert_allowed_write, ensure_lab_dir  # noqa: E402


class FileLock:
    def __init__(self, lock_path: Path, timeout_s: float = 300.0):
        self.lock_path = lock_path
        self.timeout_s = timeout_s
        self.fd = None

    def __enter__(self):
        ensure_lab_dir(self.lock_path.parent, "private")
        deadline = time.time() + self.timeout_s
        while True:
            try:
                self.fd = os.open(str(self.lock_path), os.O_CREAT | os.O_EXCL | os.O_RDWR)
                os.write(self.fd, f"{os.getpid()}\n".encode("ascii"))
                return self
            except FileExistsError:
                if time.time() > deadline:
                    raise TimeoutError(f"Timed out waiting for Unity lock: {self.lock_path}")
                time.sleep(1.0)

    def __exit__(self, exc_type, exc, tb):
        if self.fd is not None:
            try:
                os.close(self.fd)
            except OSError:
                pass
            self.fd = None
        try:
            if self.lock_path.exists():
                self.lock_path.unlink()
        except OSError:
            pass


def prepare_unity_project() -> Path:
    project_dir = ensure_lab_dir(LAB_PRIVATE_DIR / "unity-work" / "RigSampler", "private")
    for sub in ("Assets/Editor", "Packages", "ProjectSettings"):
        ensure_lab_dir(project_dir / sub, "private")
    manifest_path = assert_allowed_write(project_dir / "Packages" / "manifest.json", "private")
    manifest_data = {
        "dependencies": {
            "com.unity.modules.animation": "1.0.0",
            "com.unity.modules.assetbundle": "1.0.0",
        }
    }
    manifest_text = json.dumps(manifest_data, indent=2)
    if not manifest_path.is_file() or manifest_path.read_text(encoding="utf-8") != manifest_text:
        manifest_path.write_text(manifest_text, encoding="utf-8")
    src_cs = SCRIPT_DIR / "SampleRig.cs"
    dst_cs = assert_allowed_write(project_dir / "Assets" / "Editor" / "SampleRig.cs", "private")
    src_bytes = src_cs.read_bytes()
    if not dst_cs.is_file() or dst_cs.read_bytes() != src_bytes:
        dst_cs.write_bytes(src_bytes)
    return project_dir


def sample_bundle(bundle_path: Path, out_dir: Path, log_path: Path, timeout_s: int = 240) -> dict:
    if not UNITY_EXE.is_file():
        raise FileNotFoundError(f"Unity Editor executable not found: {UNITY_EXE}")
    if not bundle_path.is_file():
        raise FileNotFoundError(f"AssetBundle not found: {bundle_path}")

    out_dir = ensure_lab_dir(out_dir, "private")
    log_path = assert_allowed_write(log_path, "private")
    ensure_lab_dir(log_path.parent, "private")

    source_txt = assert_allowed_write(out_dir / "source.txt", "private")
    source_txt.write_text(str(bundle_path.resolve()), encoding="utf-8")

    # Remove stale outputs in this exclusive directory only
    for stale in ("rig_meta.json", "rig_samples.bin"):
        sp = out_dir / stale
        if sp.is_file():
            sp.unlink()

    lock_path = assert_allowed_write(LAB_PRIVATE_DIR / "unity-work" / ".unity.lock", "private")
    t0 = time.time()
    with FileLock(lock_path):
        project_dir = prepare_unity_project()
        env = dict(os.environ, AH_CLIP_DIR=str(out_dir))
        cmd = [
            str(UNITY_EXE),
            "-batchmode",
            "-quit",
            "-nographics",
            "-projectPath",
            str(project_dir),
            "-executeMethod",
            "SampleRig.Run",
            "-logFile",
            str(log_path),
        ]
        proc = subprocess.run(cmd, env=env, timeout=timeout_s, capture_output=True, text=True)
    elapsed = round(time.time() - t0, 2)

    meta_path = out_dir / "rig_meta.json"
    bin_path = out_dir / "rig_samples.bin"
    if proc.returncode != 0 or not meta_path.is_file() or not bin_path.is_file():
        tail = ""
        if log_path.is_file():
            lines = log_path.read_text(encoding="utf-8", errors="replace").splitlines()
            interesting = [ln for ln in lines if any(k in ln for k in ("AHLAB", "Exception", "Error", "error CS"))]
            tail = "\n".join((interesting or lines)[-25:])
        raise RuntimeError(f"Unity sampling failed (rc={proc.returncode}, {elapsed}s):\n{tail}")

    meta = json.loads(meta_path.read_text(encoding="utf-8"))
    return {
        "ok": True,
        "elapsed_s": elapsed,
        "meta_path": str(meta_path),
        "samples_path": str(bin_path),
        "log_path": str(log_path),
        "prefab_name": meta.get("prefabName"),
        "node_count": meta.get("nodeCount"),
        "smr_count": len(meta.get("smrs", [])),
        "mr_count": len(meta.get("mrs", [])),
        "clip_count": len(meta.get("clips", [])),
        "rest_height_unity": meta.get("restHeight"),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Sample an AssetBundle rig and clips via Unity batchmode")
    parser.add_argument("--bundle", required=True, help="Path to local .unity3d AssetBundle (read-only)")
    parser.add_argument("--out-dir", required=True, help="Exclusive output directory inside private/visual-lab/")
    parser.add_argument("--log", default=None, help="Log file inside private/visual-lab/")
    parser.add_argument("--timeout", type=int, default=240)
    args = parser.parse_args()

    out_dir = Path(args.out_dir)
    log_path = Path(args.log) if args.log else (out_dir.parent / "unity.log")
    result = sample_bundle(Path(args.bundle), out_dir, log_path, timeout_s=args.timeout)
    print(json.dumps(result, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
