"""Path guards, constants, and environment checks for the isolated visual lab."""
from __future__ import annotations

import hashlib
import os
import re
import subprocess
from pathlib import Path

CONVERTER_VERSION = "1.0.0"

PROJECT_ROOT = Path(__file__).resolve().parents[2]
LAB_CODE_DIR = (PROJECT_ROOT / "experimental" / "visual-lab").resolve()
LAB_PRIVATE_DIR = (PROJECT_ROOT / "private" / "visual-lab").resolve()
LAB_ARTIFACTS_DIR = (PROJECT_ROOT / "artifacts" / "visual-lab").resolve()
REVISAO2_PRIVATE_DIR = (LAB_PRIVATE_DIR / "revisao-2").resolve()
REVISAO2_ARTIFACTS_DIR = (LAB_ARTIFACTS_DIR / "revisao-2").resolve()
OPT_SMD_PRIVATE_DIR = (LAB_PRIVATE_DIR / "otimizacao-stella-mark-diana").resolve()
OPT_SMD_ARTIFACTS_DIR = (LAB_ARTIFACTS_DIR / "otimizacao-stella-mark-diana").resolve()
OPT_LOTE2_PRIVATE_DIR = (LAB_PRIVATE_DIR / "otimizacao-lote2").resolve()
OPT_LOTE2_ARTIFACTS_DIR = (LAB_ARTIFACTS_DIR / "otimizacao-lote2").resolve()
VALIDACAO_WEB_ARTIFACTS_DIR = (LAB_ARTIFACTS_DIR / "validacao-web-stella-mark-diana").resolve()

EXCLUDED_R2_IDS = frozenset({"bob-jenkins", "nathaniel-cho"})
OPT_SMD_IDS = ("stella-clark", "mark-harrigan", "diana-stanley")
OPT_LOTE2_IDS = ("winifred-habbamock", "calvin-wright", "peter-chamine", "silas-marsh")

TTS_ROOT = Path(os.getenv("AH_TTS") or (PROJECT_ROOT.parent / "My Games" / "Tabletop Simulator")).resolve()
ARKHAM_ROOT = Path(os.getenv("AH_ARKHAM_ROOT") or (PROJECT_ROOT.parent / "Arkham")).resolve()
UNITY_EXE = Path(os.getenv("AH_UNITY") or r"C:\Program Files\Unity\Hub\Editor\6000.3.10f1\Editor\Unity.exe")
BLENDER_EXE = Path(os.getenv("AH_BLENDER") or r"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe")

AGNES_REF_SPECS = {
    "agnes-baker.glb": {
        "path": (PROJECT_ROOT / "private" / "art" / "agnes-baker.glb").resolve(),
        "size": 3603496,
        "sha256": "5EEAA356428CEE1FA4E731F77A63F8A1459B317824F05C16EEE43620B241DCE6",
        "height_m": 1.8395,
        "tts_scale": 0.625000358,
    },
    "agnes-baker-anim.glb": {
        "path": (PROJECT_ROOT / "private" / "art" / "agnes-baker-anim.glb").resolve(),
        "size": 4592004,
        "sha256": "38388AC08EBEB334EF8EB4EBE2B52F53EECA4EC889D0402F0D65490931EAAA9A",
    },
}

AREA_ROOTS = {
    "code": LAB_CODE_DIR,
    "private": LAB_PRIVATE_DIR,
    "artifacts": LAB_ARTIFACTS_DIR,
    "private_r2": REVISAO2_PRIVATE_DIR,
    "artifacts_r2": REVISAO2_ARTIFACTS_DIR,
    "private_opt_smd": OPT_SMD_PRIVATE_DIR,
    "artifacts_opt_smd": OPT_SMD_ARTIFACTS_DIR,
    "private_opt_lote2": OPT_LOTE2_PRIVATE_DIR,
    "artifacts_opt_lote2": OPT_LOTE2_ARTIFACTS_DIR,
    "artifacts_validacao_web": VALIDACAO_WEB_ARTIFACTS_DIR,
}

ID_RE = re.compile(r"^[a-z0-9-]+$")
RUN_ID_RE = re.compile(r"^[a-zA-Z0-9._-]+$")


def assert_in_r2_scope(investigator_id: str) -> str:
    inv_id = assert_valid_id(investigator_id)
    if inv_id in EXCLUDED_R2_IDS:
        raise PermissionError(f"Investigator {inv_id!r} is excluded from Round 2 by author decision")
    return inv_id


def assert_valid_id(investigator_id: str) -> str:
    if not ID_RE.fullmatch(investigator_id or ""):
        raise ValueError(f"Invalid investigator id: {investigator_id!r}")
    return investigator_id


def assert_valid_run_id(run_id: str) -> str:
    if not RUN_ID_RE.fullmatch(run_id or "") or ".." in run_id:
        raise ValueError(f"Invalid run id: {run_id!r}")
    return run_id


def _is_within(child: Path, parent: Path) -> bool:
    try:
        child.relative_to(parent)
        return True
    except ValueError:
        return False


def assert_allowed_write(target: str | Path, area: str) -> Path:
    """Ensure target (and any existing symlink/junction ancestor) stays inside the allowed lab area."""
    if area not in AREA_ROOTS:
        raise ValueError(f"Unknown lab write area: {area!r}")
    allowed_root = AREA_ROOTS[area].resolve(strict=False)
    candidate = Path(target)
    if not candidate.is_absolute():
        candidate = PROJECT_ROOT / candidate
    resolved = candidate.resolve(strict=False)
    if not _is_within(resolved, allowed_root):
        raise PermissionError(f"Refusing write outside {area} lab area ({allowed_root}): {resolved}")
    # Also verify no symlink/junction ancestor points outside allowed_root
    cur = resolved
    while True:
        if cur == allowed_root:
            break
        if cur.exists() and cur.is_symlink():
            link_target = cur.resolve(strict=True)
            if not _is_within(link_target, allowed_root):
                raise PermissionError(f"Refusing write through symlink outside {area}: {cur} -> {link_target}")
        if cur.parent == cur:
            raise PermissionError(f"Path escaped {area} root: {resolved}")
        cur = cur.parent
    return resolved


def ensure_lab_dir(target: str | Path, area: str) -> Path:
    resolved = assert_allowed_write(target, area)
    resolved.mkdir(parents=True, exist_ok=True)
    return resolved


def sha256_file(path: str | Path, chunk_size: int = 1024 * 1024) -> str:
    h = hashlib.sha256()
    with Path(path).open("rb") as f:
        while True:
            chunk = f.read(chunk_size)
            if not chunk:
                break
            h.update(chunk)
    return h.hexdigest().upper()


def verify_git_ignore() -> dict:
    """Verify private/visual-lab and artifacts/visual-lab are ignored by Git."""
    targets = ["private/visual-lab", "artifacts/visual-lab", "private/visual-lab/probe.tmp", "artifacts/visual-lab/probe.tmp"]
    results = {}
    for rel in targets:
        proc = subprocess.run(
            ["git", "check-ignore", "-v", rel],
            cwd=str(PROJECT_ROOT),
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
        )
        ok = proc.returncode == 0
        results[rel] = {"ignored": ok, "rule": proc.stdout.strip()}
        if not ok:
            raise RuntimeError(f"Required lab directory is NOT git-ignored: {rel} ({proc.stderr.strip()})")
    return results


def check_agnes_hashes() -> dict:
    """Verify Agnes Baker reference GLB files are intact and unmodified."""
    out = {}
    for name, spec in AGNES_REF_SPECS.items():
        p: Path = spec["path"]
        if not p.is_file():
            raise FileNotFoundError(f"Agnes reference missing: {name}")
        size = p.stat().st_size
        digest = sha256_file(p)
        ok = (size == spec["size"]) and (digest == spec["sha256"])
        out[name] = {
            "ok": ok,
            "size": size,
            "expected_size": spec["size"],
            "sha256": digest,
            "expected_sha256": spec["sha256"],
        }
        if not ok:
            raise RuntimeError(f"Agnes reference integrity check failed for {name}: {out[name]}")
    return out


def sanitize_source_ref(path: str | Path) -> str:
    """Produce a sanitized relative source identifier without leaking private URLs or user paths."""
    p = Path(path).resolve(strict=False)
    try:
        rel = p.relative_to(TTS_ROOT / "Mods" / "Assetbundles")
        h = hashlib.sha256(str(rel).encode("utf-8")).hexdigest()[:16]
        return f"tts-cache:{h}.unity3d"
    except ValueError:
        pass
    try:
        rel = p.relative_to(ARKHAM_ROOT / "assets")
        return f"arkham-assets:{rel.as_posix()}"
    except ValueError:
        pass
    h = hashlib.sha256(p.name.encode("utf-8")).hexdigest()[:16]
    return f"local-bundle:{h}.unity3d"


def sanitize_save_ref(path: str | Path) -> str:
    p = Path(path).resolve(strict=False)
    try:
        return f"tts-saves:{p.relative_to(TTS_ROOT / 'Saves').as_posix()}"
    except ValueError:
        pass
    try:
        return f"arkham-root:{p.relative_to(ARKHAM_ROOT).as_posix()}"
    except ValueError:
        pass
    return f"save:{p.name}"


def slugify(text: str) -> str:
    slug = re.sub(r"[^a-zA-Z0-9]+", "-", (text or "").strip().lower()).strip("-")
    return slug or "item"


def get_tool_versions() -> dict:
    import numpy
    import PIL
    import scipy
    import UnityPy

    versions = {
        "python": ".".join(str(x) for x in __import__("sys").version_info[:3]),
        "UnityPy": getattr(UnityPy, "__version__", "unknown"),
        "numpy": getattr(numpy, "__version__", "unknown"),
        "scipy": getattr(scipy, "__version__", "unknown"),
        "Pillow": getattr(PIL, "__version__", "unknown"),
        "converter": CONVERTER_VERSION,
        "unity_exe_exists": UNITY_EXE.is_file(),
        "blender_exe_exists": BLENDER_EXE.is_file(),
    }
    try:
        node_v = subprocess.run(["node", "-v"], capture_output=True, text=True, timeout=10)
        if node_v.returncode == 0:
            versions["node"] = node_v.stdout.strip()
    except Exception:
        pass
    try:
        import json
        t_pkg = json.loads((PROJECT_ROOT / "node_modules/three/package.json").read_text(encoding="utf-8"))
        versions["three"] = t_pkg.get("version")
        p_pkg = json.loads((PROJECT_ROOT / "node_modules/playwright/package.json").read_text(encoding="utf-8"))
        versions["playwright"] = p_pkg.get("version")
    except Exception:
        pass
    try:
        if BLENDER_EXE.is_file():
            bv = subprocess.run([str(BLENDER_EXE), "--version"], capture_output=True, text=True, timeout=15)
            if bv.returncode == 0 and bv.stdout:
                versions["blender"] = bv.stdout.splitlines()[0].strip()
    except Exception:
        pass
    if UNITY_EXE.is_file():
        versions["unity"] = UNITY_EXE.parents[1].name
    return versions
