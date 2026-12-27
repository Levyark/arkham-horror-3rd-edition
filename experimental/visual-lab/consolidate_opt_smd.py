"""Consolidate optimization manifest & sanitized report for Stella Clark, Mark Harrigan, and Diana Stanley."""
from __future__ import annotations

import datetime as dt
import json
import re
import sys
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from lab_paths import (  # noqa: E402
    OPT_SMD_ARTIFACTS_DIR,
    OPT_SMD_IDS,
    OPT_SMD_PRIVATE_DIR,
    PROJECT_ROOT,
    assert_allowed_write,
    ensure_lab_dir,
)

_ROOT_FWD = str(PROJECT_ROOT).replace("\\", "/").rstrip("/")
_ROOT_BCK = str(PROJECT_ROOT).replace("/", "\\").rstrip("\\")
_ROOT_PAT = re.compile(re.escape(_ROOT_FWD) + r"/|" + re.escape(_ROOT_BCK) + r"\\", re.IGNORECASE)


def _sanitize_paths(obj):
    if isinstance(obj, dict):
        return {k: _sanitize_paths(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [_sanitize_paths(x) for x in obj]
    if isinstance(obj, str):
        # Also handle JSON-escaped double backslashes inside nested stdout strings
        esc_bck = _ROOT_BCK.replace("\\", "\\\\") + "\\\\"
        s = obj.replace(esc_bck, "")
        s = _ROOT_PAT.sub("", s)
        if ("artifacts\\visual-lab\\" in s) or ("private\\visual-lab\\" in s) or ("experimental\\visual-lab\\" in s):
            s = s.replace("\\", "/")
        return s
    return obj


def _with_ref_paths(iid: str, ref: dict | None) -> dict | None:
    if not ref:
        return None
    mapping = {
        "faithful_static": f"private/visual-lab/candidates/{iid}.glb",
        "faithful_anim": f"private/visual-lab/candidates/{iid}-anim.glb",
        "economic_r1_static": f"private/visual-lab/candidates-opt/{iid}.glb",
        "economic_r1_anim": f"private/visual-lab/candidates-opt/{iid}-anim.glb",
    }
    out = {}
    for k, v in ref.items():
        if isinstance(v, dict):
            entry = dict(v)
            if k in mapping and "path" not in entry:
                entry = {"path": mapping[k], **entry}
            out[k] = entry
        else:
            out[k] = v
    return out


def main() -> int:
    rep_dir = OPT_SMD_ARTIFACTS_DIR / "reports"
    baseline_p = rep_dir / "baseline-metrics.json"
    stress_gpu_p = rep_dir / "playwright-stress-gpu.json"
    stress_sw_p = rep_dir / "playwright-stress-software.json"
    rec_p = OPT_SMD_ARTIFACTS_DIR / "recommendations.json"

    baseline = json.loads(baseline_p.read_text(encoding="utf-8")) if baseline_p.is_file() else None
    stress_gpu = json.loads(stress_gpu_p.read_text(encoding="utf-8")) if stress_gpu_p.is_file() else None
    stress_sw = json.loads(stress_sw_p.read_text(encoding="utf-8")) if stress_sw_p.is_file() else None
    recs = json.loads(rec_p.read_text(encoding="utf-8")) if rec_p.is_file() else {}

    models = {}
    for iid in OPT_SMD_IDS:
        opt_p = rep_dir / f"opt-{iid}.json"
        pw_p = rep_dir / f"playwright-opt-{iid}.json"
        opt_d = json.loads(opt_p.read_text(encoding="utf-8")) if opt_p.is_file() else None
        pw_d = json.loads(pw_p.read_text(encoding="utf-8")) if pw_p.is_file() else None
        if not opt_d:
            continue
        models[iid] = {
            "id": iid,
            "ok": bool(opt_d.get("ok") and (not pw_d or pw_d.get("ok"))),
            "reference": _with_ref_paths(iid, opt_d.get("reference")),
            "variants": {
                k: {
                    "path": v["path"],
                    "bytes": v["bytes"],
                    "sha256": v["sha256"],
                    "gain_vs_faithful_pct": v["gain_vs_faithful_pct"],
                    "gain_vs_eco_r1_pct": v["gain_vs_eco_r1_pct"],
                    "triangles": v["validate"]["triangles"],
                    "vertices": v["validate"]["vertices"],
                    "materials": v["validate"]["materials"],
                    "textures": v["validate"]["textures"],
                    "max_texture_dim": v["validate"]["max_texture_dim"],
                    "est_gpu_texture_mb": v["validate"]["est_gpu_texture_mb"],
                    "extensions_used": v["validate"]["extensions_used"],
                    "validate_ok": v["validate"]["ok"],
                    "blender_ok": (v.get("blender_verify") or {}).get("ok"),
                }
                for k, v in (opt_d.get("variants") or {}).items()
            },
            "playwright_summary": {
                "ok": pw_d.get("ok"),
                "parity": pw_d.get("parity"),
                "clips_all_ok": pw_d.get("clips_all_ok"),
                "clips_count": len(pw_d.get("clips") or []),
                "transitions_ok": pw_d.get("transitions_ok"),
                "controls": pw_d.get("controls"),
                "load_ms_by_variant": {
                    vk: vd.get("median_load_ms") for vk, vd in (pw_d.get("bench") or {}).items()
                },
            } if pw_d else None,
            "recommendation": recs.get(iid) or {
                "adopt": "pending_review",
                "note": "Aguardando registro de revisão visual.",
            },
        }

    now_iso = dt.datetime.now(dt.timezone.utc).astimezone().isoformat(timespec="seconds")
    payload = _sanitize_paths({
        "pass": "otimizacao-stella-mark-diana",
        "generated_at": now_iso,
        "excluded_by_author_decision": ["bob-jenkins", "nathaniel-cho"],
        "scope": list(OPT_SMD_IDS),
        "baseline": baseline,
        "models": models,
        "stress_gpu": stress_gpu,
        "stress_software": stress_sw,
    })

    priv_out = assert_allowed_write(OPT_SMD_PRIVATE_DIR / "manifest.json", "private_opt_smd")
    ensure_lab_dir(priv_out.parent, "private_opt_smd")
    priv_out.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")

    pub_out = assert_allowed_write(OPT_SMD_ARTIFACTS_DIR / "consolidated-report.json", "artifacts_opt_smd")
    ensure_lab_dir(pub_out.parent, "artifacts_opt_smd")
    pub_out.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps({"ok": True, "models": sorted(models.keys()), "private_manifest": str(priv_out), "public_report": str(pub_out)}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
