"""Generate Round 2 clip classification metadata and Unity offscreen capture job (28 identities only)."""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path
from typing import Any

import numpy as np
import UnityPy

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from build_glb import extract_tts_effect_visibility, load_rig_samples  # noqa: E402
from lab_paths import (  # noqa: E402
    EXCLUDED_R2_IDS,
    LAB_ARTIFACTS_DIR,
    LAB_PRIVATE_DIR,
    REVISAO2_ARTIFACTS_DIR,
    REVISAO2_PRIVATE_DIR,
    assert_allowed_write,
    ensure_lab_dir,
)


def classify_clip(name: str, duration_s: float, source_seam_pos_m: float, source_seam_rot_deg: float, max_pos_disp_m: float) -> dict[str, Any]:
    ln = name.lower()
    if duration_s < 0.1 or max_pos_disp_m < 0.002:
        # Check if delayed static pose or genuinely static
        role = "delayed" if "delay" in ln else "static_pose"
        return {
            "role": role,
            "kind": "source_static_pose",
            "loop": False,
            "terminal": True,
            "runtime_handling": "Pose estática/curta original da fonte; segurar último quadro (clampWhenFinished=true).",
        }
    if any(k in ln for k in ("death", "morte")):
        return {
            "role": "death",
            "kind": "terminal",
            "loop": False,
            "terminal": True,
            "runtime_handling": "Execução única com clampWhenFinished=true (pose terminal de derrota).",
        }
    if "delay" in ln:
        kind = "terminal" if source_seam_pos_m > 0.05 else "smooth_loop"
        return {
            "role": "delayed",
            "kind": kind,
            "loop": kind == "smooth_loop",
            "terminal": kind == "terminal",
            "runtime_handling": "Pose terminal (clampWhenFinished=true)." if kind == "terminal" else "Ciclo contínuo enquanto atrasado.",
        }
    if "idle" in ln:
        role = "idle_alt" if ("2" in ln or "wave" in ln or "local" in ln) else "idle"
        return {
            "role": role,
            "kind": "smooth_loop" if source_seam_pos_m <= 0.04 else "source_blended_loop",
            "loop": True,
            "terminal": False,
            "runtime_handling": "Ciclo contínuo (LoopRepeat)." if source_seam_pos_m <= 0.04 else "Ciclo com costura na fonte; crossfade recomendado no reinício.",
        }
    if any(k in ln for k in ("sitting", "playing")):
        return {
            "role": "pose_loop",
            "kind": "smooth_loop" if source_seam_pos_m <= 0.04 else "source_blended_loop",
            "loop": True,
            "terminal": False,
            "runtime_handling": "Ciclo contínuo (LoopRepeat).",
        }
    if any(k in ln for k in ("insan", "agony", "grito")):
        return {
            "role": "insanity",
            "kind": "smooth_loop" if source_seam_pos_m <= 0.04 else "source_blended_loop",
            "loop": True,
            "terminal": False,
            "runtime_handling": "Ciclo contínuo (LoopRepeat)." if source_seam_pos_m <= 0.04 else "Ciclo contínuo com salto na fonte; usar crossfade suave no retorno/reinício.",
        }
    if any(k in ln for k in ("avio", "aviao", "aviõ")):
        return {
            "role": "trigger",
            "kind": "one_shot",
            "loop": False,
            "terminal": True,
            "runtime_handling": "Clipe único de ação (LoopOnce, retornar a Idle após término).",
        }
    role = "trigger" if any(k in ln for k in ("trigger", "shoot", "combat", "angry", "arm", "special")) else "action"
    if source_seam_pos_m > 0.03 or source_seam_rot_deg > 5.0:
        return {
            "role": role,
            "kind": "one_shot",
            "loop": False,
            "terminal": False,
            "runtime_handling": "Clipe de ação (LoopOnce ou crossfade ao retornar para Idle).",
        }
    return {
        "role": role,
        "kind": "smooth_loop",
        "loop": True,
        "terminal": False,
        "runtime_handling": "Ação repetível com costura suave (LoopOnce ou LoopRepeat conforme mesa).",
    }


def main() -> int:
    manifest = json.loads((LAB_PRIVATE_DIR / "manifest.json").read_text(encoding="utf-8"))
    invs = manifest.get("investigators") or {}

    classification: dict[str, Any] = {
        "excluded_by_author_decision": sorted(EXCLUDED_R2_IDS),
        "in_scope_count": 0,
        "models": {},
    }

    r1_runs = LAB_PRIVATE_DIR / "runs"
    r1_art_runs = LAB_ARTIFACTS_DIR / "runs"

    for inv_id in sorted(invs.keys()):
        if inv_id in EXCLUDED_R2_IDS:
            continue
        classification["in_scope_count"] += 1
        rec = invs[inv_id]
        bp = Path(rec["local_bundle_path"]) if rec.get("local_bundle_path") else None

        entry: dict[str, Any] = {
            "id": inv_id,
            "is_reference": inv_id == "agnes-baker",
            "tts_effects": {"found": False, "looping": [], "trigger": []},
            "clips": {},
        }

        if inv_id == "agnes-baker":
            entry["clips"] = {
                "idle": {"role": "idle", "kind": "smooth_loop", "loop": True, "terminal": False, "source_seam_pos_m": 0.0, "source_seam_rot_deg": 0.0, "runtime_handling": "Ciclo contínuo (LoopRepeat)."},
                "Respiracao_local": {"role": "idle_alt", "kind": "smooth_loop", "loop": True, "terminal": False, "source_seam_pos_m": 0.0, "source_seam_rot_deg": 0.0, "runtime_handling": "Ciclo local suave de respiração."},
                "trigger": {"role": "trigger", "kind": "one_shot", "loop": False, "terminal": False, "source_seam_pos_m": 0.0, "source_seam_rot_deg": 0.0, "runtime_handling": "Ação única; retornar a idle."},
                "insanity": {"role": "insanity", "kind": "source_blended_loop", "loop": True, "terminal": False, "source_seam_pos_m": None, "source_seam_rot_deg": None, "runtime_handling": "Referência original; crossfade recomendado em reinício/saída."},
                "delayed": {"role": "delayed", "kind": "source_static_pose", "loop": False, "terminal": True, "source_seam_pos_m": 0.0, "source_seam_rot_deg": 0.0, "runtime_handling": "Pose estática curta (0,033 s); segurar quadro."},
                "death": {"role": "death", "kind": "terminal", "loop": False, "terminal": True, "source_seam_pos_m": None, "source_seam_rot_deg": None, "runtime_handling": "Pose terminal de derrota (clampWhenFinished=true)."},
            }
            classification["models"][inv_id] = entry
            continue

        if bp and bp.is_file():
            env = UnityPy.load(str(bp))
            entry["tts_effects"] = extract_tts_effect_visibility(env)

        # Prefer latest Round 2 rig sample if exists, else latest Round 1 rig sample
        r2_runs = sorted((REVISAO2_PRIVATE_DIR / "runs").glob(f"*/{inv_id}/unity/rig_meta.json"))
        r1_list = sorted(r1_runs.glob(f"*/{inv_id}/unity/rig_meta.json"))
        rig_meta_p = r2_runs[-1] if r2_runs else (r1_list[-1] if r1_list else None)
        b_list = sorted(r1_art_runs.glob(f"*/{inv_id}/build-report.json"))
        scale = float(json.loads(b_list[-1].read_text(encoding="utf-8"))["applied_scale"]) if b_list else 1.0
        yaw_deg = float(json.loads(b_list[-1].read_text(encoding="utf-8")).get("yaw_deg", 0.0)) if b_list else 0.0
        entry["applied_scale"] = round(scale, 6)
        entry["yaw_deg"] = yaw_deg

        if rig_meta_p:
            rig_dir = rig_meta_p.parent
            meta = json.loads(rig_meta_p.read_text(encoding="utf-8"))
            clips = load_rig_samples(rig_dir / "rig_samples.bin", meta)
            for cs in clips:
                cm = cs["meta"]
                cname = cm["name"]
                dur = float(cm["duration"])
                mats = cs["mats"]  # (F, N, 4, 4)
                pos = mats[:, :, :3, 3] * scale
                max_disp_m = float(np.linalg.norm(pos - pos[0:1], axis=2).max()) if len(pos) > 1 else 0.0
                seam_pos_m = float(np.linalg.norm(pos[-1] - pos[0], axis=1).max()) if len(pos) > 1 else 0.0
                # Max rotation seam difference (world upper 3x3 normalized)
                m0 = mats[0, :, :3, :3]
                m1 = mats[-1, :, :3, :3]
                n0 = np.maximum(np.linalg.norm(m0, axis=1, keepdims=True), 1e-8)
                n1 = np.maximum(np.linalg.norm(m1, axis=1, keepdims=True), 1e-8)
                r0 = m0 / n0
                r1 = m1 / n1
                rel = np.einsum("nji,njk->nik", r0, r1)
                tr = np.clip((rel[:, 0, 0] + rel[:, 1, 1] + rel[:, 2, 2] - 1.0) * 0.5, -1.0, 1.0)
                seam_rot_deg = float(np.degrees(np.arccos(tr)).max())
                cls = classify_clip(cname, dur, seam_pos_m, seam_rot_deg, max_disp_m)
                entry["clips"][cname] = {
                    **cls,
                    "duration_s": round(dur, 4),
                    "source_max_pos_disp_m": round(max_disp_m, 5),
                    "source_seam_pos_m": round(seam_pos_m, 5),
                    "source_seam_rot_deg": round(seam_rot_deg, 3),
                }
        classification["models"][inv_id] = entry

    out_cls = assert_allowed_write(REVISAO2_ARTIFACTS_DIR / "clip-classification.json", "artifacts_r2")
    ensure_lab_dir(out_cls.parent, "artifacts_r2")
    out_cls.write_text(json.dumps(classification, indent=2, ensure_ascii=False), encoding="utf-8")

    # Build Unity offscreen source capture job (ALL 28 in-scope identities: 4 corrected + 24 single-shot standing poses)
    priority_specs = [
        ("daniela-reyes", [
            {"name": "idle_no_box", "clipName": "Idle", "timeSec": 1.0, "view": "front", "hideGOs": ["Box Wood"]},
            {"name": "sitting_with_box", "clipName": "Sitting", "timeSec": 3.15, "view": "front", "showGOs": ["Box Wood"]},
            {"name": "death_no_box", "clipName": "Death", "timeSec": 1.65, "view": "front", "hideGOs": ["Box Wood"]},
        ]),
        ("minh-thi-phan", [
            {"name": "idle_with_book", "clipName": "idle", "timeSec": 1.0, "view": "front", "showGOs": ["TKIY"]},
            {"name": "death_no_book", "clipName": "death", "timeSec": 1.55, "view": "front", "hideGOs": ["TKIY"]},
            {"name": "trigger_with_book", "clipName": "trigger", "timeSec": 1.35, "view": "front", "showGOs": ["TKIY"]},
        ]),
        ("winifred-habbamock", [
            {"name": "idle_t0", "clipName": "Idle", "timeSec": 0.0, "view": "face"},
            {"name": "idle_peak", "clipName": "Idle", "timeSec": 0.90, "view": "face"},
            {"name": "morte_mid", "clipName": "Morte", "timeSec": 1.05, "view": "front"},
        ]),
        ("peter-chamine", [
            {"name": "idle2_duke", "clipName": "idle2", "timeSec": 2.0, "view": "front", "showGOs": ["guitar", "neck_cloth", "RaiderDog_Mesh:0.001", "DogRaider_eyes:0.001"]},
            {"name": "idle1_duke_no_guitar", "clipName": "idle1", "timeSec": 1.0, "view": "front", "hideGOs": ["guitar"], "showGOs": ["neck_cloth", "RaiderDog_Mesh:0.001", "DogRaider_eyes:0.001"]},
            {"name": "death_no_duke", "clipName": "death", "timeSec": 1.75, "view": "front", "hideGOs": ["guitar", "neck_cloth", "RaiderDog_Mesh:0.001", "DogRaider_eyes:0.001"]},
        ]),
    ]
    priority_ids = {pid for pid, _ in priority_specs}

    def pick_primary_clip(clips_dict: dict[str, Any]) -> str | None:
        names = list(clips_dict.keys())
        for pat in (r"^idle(?!.*wave)$", r"^idle\s*1$", r"^idle$", r"^playing$", r"idle"):
            hit = next((n for n in names if re.search(pat, n, re.I)), None)
            if hit:
                return hit
        return names[0] if names else None

    single_shot_list = []
    cap_specs = list(priority_specs)
    for inv_id in sorted(classification["models"].keys()):
        if inv_id in priority_ids or inv_id in EXCLUDED_R2_IDS:
            continue
        clips_d = (classification["models"][inv_id] or {}).get("clips") or {}
        cname = pick_primary_clip(clips_d)
        if not cname:
            continue
        cap_specs.append((inv_id, [
            {"name": "idle_front", "clipName": cname, "timeSec": 0.0, "view": "front"},
        ]))
        single_shot_list.append({"id": inv_id, "clipName": cname, "timeSec": 0.0, "view": "front"})

    sample_list_path = assert_allowed_write(REVISAO2_ARTIFACTS_DIR / "unity-sample-list.json", "artifacts_r2")
    ensure_lab_dir(sample_list_path.parent, "artifacts_r2")
    sample_list_path.write_text(json.dumps(single_shot_list, indent=2, ensure_ascii=False), encoding="utf-8")

    job_models = []
    for inv_id, shots in cap_specs:
        rec = invs.get(inv_id)
        if not rec or not rec.get("local_bundle_path"):
            continue
        yaw = float((classification["models"].get(inv_id) or {}).get("yaw_deg", 0.0))
        job_models.append({
            "id": inv_id,
            "bundlePath": rec["local_bundle_path"],
            "outDir": str((REVISAO2_ARTIFACTS_DIR / "unity-source" / inv_id).resolve()),
            "yawDeg": yaw,
            "shots": shots,
        })

    job_path = assert_allowed_write(REVISAO2_PRIVATE_DIR / "unity-work" / "capture-job.json", "private_r2")
    ensure_lab_dir(job_path.parent, "private_r2")
    job_path.write_text(json.dumps({
        "reportPath": str((REVISAO2_ARTIFACTS_DIR / "reports" / "unity-capture-report.json").resolve()),
        "width": 960,
        "height": 720,
        "models": job_models,
    }, indent=2, ensure_ascii=False), encoding="utf-8")

    print(json.dumps({
        "in_scope_models": classification["in_scope_count"],
        "clip_classification": str(out_cls),
        "sample_list": str(sample_list_path),
        "single_shot_count": len(single_shot_list),
        "capture_job": str(job_path),
        "capture_models": len(job_models),
        "capture_shots": sum(len(m["shots"]) for m in job_models),
    }, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
