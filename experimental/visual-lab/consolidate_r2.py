"""Consolidate Round 2 validation, fixes, Unity comparisons, stress tests, and visual reviews (28 identities)."""
from __future__ import annotations

import datetime as dt
import json
import sys
from pathlib import Path
from typing import Any

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from convert_r2 import R2_FIX_PROFILES  # noqa: E402
from lab_paths import (  # noqa: E402
    EXCLUDED_R2_IDS,
    LAB_PRIVATE_DIR,
    PROJECT_ROOT,
    REVISAO2_ARTIFACTS_DIR,
    REVISAO2_PRIVATE_DIR,
    assert_allowed_write,
    ensure_lab_dir,
    sha256_file,
)


def _file_info(rel_path: str, origin: str) -> dict[str, Any] | None:
    p = PROJECT_ROOT / rel_path
    if not p.is_file():
        return None
    return {
        "path": rel_path.replace("\\", "/"),
        "origin": origin,
        "bytes": p.stat().st_size,
        "sha256": sha256_file(p),
    }


def main() -> int:
    r1_manifest = json.loads((LAB_PRIVATE_DIR / "manifest.json").read_text(encoding="utf-8"))
    r1_invs = r1_manifest.get("investigators") or {}

    cls_path = REVISAO2_ARTIFACTS_DIR / "clip-classification.json"
    classification = json.loads(cls_path.read_text(encoding="utf-8")) if cls_path.is_file() else {"models": {}}

    reports_dir = REVISAO2_ARTIFACTS_DIR / "reports"
    pw_all_p = reports_dir / "playwright-r2-all.json"
    pw_prio_p = reports_dir / "playwright-r2-priority.json"
    pw_gpu_p = reports_dir / "playwright-r2-stress-gpu.json"
    pw_sw_p = reports_dir / "playwright-r2-stress-software.json"
    unity_cap_p = reports_dir / "unity-capture-report.json"
    wf_audit_p = reports_dir / "winifred-idle-source-audit.json"
    vr_p = REVISAO2_ARTIFACTS_DIR / "visual-reviews-r2.json"

    pw_all = json.loads(pw_all_p.read_text(encoding="utf-8")) if pw_all_p.is_file() else None
    pw_prio = json.loads(pw_prio_p.read_text(encoding="utf-8")) if pw_prio_p.is_file() else None
    pw_gpu = json.loads(pw_gpu_p.read_text(encoding="utf-8")) if pw_gpu_p.is_file() else None
    pw_sw = json.loads(pw_sw_p.read_text(encoding="utf-8")) if pw_sw_p.is_file() else None
    unity_cap = json.loads(unity_cap_p.read_text(encoding="utf-8")) if unity_cap_p.is_file() else None
    wf_audit = json.loads(wf_audit_p.read_text(encoding="utf-8")) if wf_audit_p.is_file() else None
    visual_reviews = json.loads(vr_p.read_text(encoding="utf-8")) if vr_p.is_file() else {}

    # Index latest R2 run-reports
    r2_runs: dict[str, dict] = {}
    for rp in sorted((REVISAO2_ARTIFACTS_DIR / "runs").glob("*/*/run-report.json"), key=lambda p: p.stat().st_mtime):
        try:
            d = json.loads(rp.read_text(encoding="utf-8"))
        except Exception:
            continue
        if d.get("id") and d["id"] not in EXCLUDED_R2_IDS:
            r2_runs[d["id"]] = d

    # Index Unity comparison validity
    unity_by_id: dict[str, dict] = {}
    if unity_cap:
        for m in unity_cap.get("models") or []:
            mid = m.get("id")
            if mid and mid not in EXCLUDED_R2_IDS:
                shots = m.get("shots") or []
                max_mag = max((float(s.get("magentaPct", 0.0)) for s in shots), default=100.0)
                ok = bool(m.get("ok")) and len(shots) > 0 and max_mag < 5.0
                unity_by_id[mid] = {
                    "ok": ok,
                    "shots": len(shots),
                    "max_magenta_pct": round(max_mag, 3),
                    "missing_shaders": m.get("missingShaders") or [],
                    "error": m.get("error"),
                }

    # Merge Playwright variant results (preferring playwright-r2-all, falling back to priority)
    pw_variants_by_id: dict[str, dict] = {}
    if pw_prio:
        for k, v in (pw_prio.get("variants_tested") or {}).items():
            pw_variants_by_id[k] = dict(v)
    if pw_all:
        for k, v in (pw_all.get("variants_tested") or {}).items():
            pw_variants_by_id.setdefault(k, {}).update(v)

    in_scope_ids = sorted(i for i in r1_invs.keys() if i not in EXCLUDED_R2_IDS)
    assert len(in_scope_ids) == 28, f"Expected 28 in-scope identities, got {len(in_scope_ids)}"

    totals = {
        "in_scope_identities": len(in_scope_ids),
        "excluded_by_author_decision": len(EXCLUDED_R2_IDS),
        "status_corrigido": 0,
        "status_fiel_a_fonte": 0,
        "status_pendente": 0,
        "r2_corrected_pairs": 0,
        "r2_corrected_opt_variants": 0,
        "r1_opt_variants_in_scope": 0,
        "active_economic_variants": 0,
        "active_clips_checked": 0,
        "active_clips_passed": 0,
        "variants_checked": 0,
        "variants_passed_strict": 0,
        "unity_source_compared": 0,
        "glb_only": 0,
        "visual_reviewed_r2": 0,
    }

    manifest_models: dict[str, Any] = {}
    public_models: list[dict[str, Any]] = []

    for inv_id in in_scope_ids:
        rec = r1_invs[inv_id]
        is_ref = inv_id == "agnes-baker"
        pw_key = "agnes-baker-ref" if is_ref else inv_id
        pw_vars = pw_variants_by_id.get(pw_key) or {}
        r2_run = r2_runs.get(inv_id)
        cls_model = (classification.get("models") or {}).get(inv_id) or {}
        cls_clips = cls_model.get("clips") or {}

        # Determine active outputs
        r1_out = rec.get("outputs") or {}
        r1_static_info = _file_info(r1_out["static"], "referencia-private-art" if is_ref else "revisao-1") if r1_out.get("static") else None
        r1_anim_info = _file_info(r1_out["animated"], "referencia-private-art" if is_ref else "revisao-1") if r1_out.get("animated") else None
        r1_opt_s_info = _file_info(r1_out["opt_static"], "revisao-1") if r1_out.get("opt_static") else None
        r1_opt_a_info = _file_info(r1_out["opt_animated"], "revisao-1") if r1_out.get("opt_animated") else None
        if r1_opt_s_info or r1_opt_a_info:
            totals["r1_opt_variants_in_scope"] += 1

        has_r2 = bool(r2_run and r2_run.get("ok") and r2_run.get("promoted"))
        r2_static_info = _file_info(f"private/visual-lab/revisao-2/candidates/{inv_id}.glb", "revisao-2") if has_r2 else None
        r2_anim_info = _file_info(f"private/visual-lab/revisao-2/candidates/{inv_id}-anim.glb", "revisao-2") if has_r2 else None
        r2_opt_s_info = _file_info(f"private/visual-lab/revisao-2/candidates-opt/{inv_id}.glb", "revisao-2") if has_r2 else None
        r2_opt_a_info = _file_info(f"private/visual-lab/revisao-2/candidates-opt/{inv_id}-anim.glb", "revisao-2") if has_r2 else None

        if has_r2:
            totals["r2_corrected_pairs"] += 1
            if r2_opt_s_info or r2_opt_a_info:
                totals["r2_corrected_opt_variants"] += 1

        active_outputs: dict[str, Any] = {
            "static": r2_static_info or r1_static_info,
            "animated": r2_anim_info or r1_anim_info,
        }
        if has_r2:
            if r2_opt_s_info:
                active_outputs["opt_static"] = r2_opt_s_info
            if r2_opt_a_info:
                active_outputs["opt_animated"] = r2_opt_a_info
        else:
            if r1_opt_s_info:
                active_outputs["opt_static"] = r1_opt_s_info
            if r1_opt_a_info:
                active_outputs["opt_animated"] = r1_opt_a_info

        if active_outputs.get("opt_static") or active_outputs.get("opt_animated"):
            totals["active_economic_variants"] += 1

        # Determine active Playwright metrics
        active_anim_pw = pw_vars.get("r2_anim") if has_r2 else pw_vars.get("r1_anim")
        active_static_pw = pw_vars.get("r2_static") if has_r2 else pw_vars.get("r1_static")
        for vk, vdata in pw_vars.items():
            totals["variants_checked"] += 1
            if vdata.get("strict_ok"):
                totals["variants_passed_strict"] += 1

        clips_manifest = []
        active_clips_ok = True
        for c_pw in (active_anim_pw or {}).get("clips") or []:
            cname = c_pw["name"]
            ccls = cls_clips.get(cname) or {}
            ev = c_pw.get("eval") or {}
            totals["active_clips_checked"] += 1
            if ev.get("passed"):
                totals["active_clips_passed"] += 1
            else:
                active_clips_ok = False
            clips_manifest.append({
                "name": cname,
                "role": ccls.get("role", ev.get("role", "clip")),
                "kind": ccls.get("kind", ev.get("kind", "clip")),
                "duration_s": c_pw.get("duration_s"),
                "loop": bool(c_pw.get("looping")),
                "terminal": bool(c_pw.get("terminal")),
                "source_seam_pos_m": ccls.get("source_seam_pos_m"),
                "runtime_handling": ccls.get("runtime_handling", ""),
                "passed": bool(ev.get("passed")),
                "issues": ev.get("issues") or [],
                "metrics": {
                    "max_bone_disp_m": c_pw.get("maxBoneDispM"),
                    "max_local_rot_deg": c_pw.get("maxLocalRotDeg"),
                    "max_deformed_vert_disp_m": c_pw.get("maxDeformedVertDispM"),
                    "base_xz_drift_m": c_pw.get("baseXZDriftM"),
                    "foot_min_y_m": c_pw.get("footMinYM"),
                    "seam1_pos_jump_m": c_pw.get("seam1PosJumpM"),
                    "seam1_rot_jump_deg": c_pw.get("seam1RotJumpDeg"),
                    "seam2_pos_jump_m": c_pw.get("seam2PosJumpM"),
                    "seam2_rot_jump_deg": c_pw.get("seam2RotJumpDeg"),
                    "cycle1vs2_pos_diff_m": c_pw.get("cycle1vs2PosDiffM"),
                    "terminal_hold_pos_diff_m": c_pw.get("terminalHoldPosDiffM"),
                    "reset_pos_err_m": c_pw.get("resetPosErrM"),
                    "reset_rot_err_deg": c_pw.get("resetRotErrDeg"),
                    "morph_weight_ranges": c_pw.get("morphWeightRanges") or {},
                },
            })

        # Determine Unity comparison status
        uc = unity_by_id.get(inv_id)
        if uc and uc.get("ok"):
            comp_method = "unity_source_compared"
            comp_note = f"Comparado com render Unity offscreen ({uc['shots']} capturas, magenta máx. {uc['max_magenta_pct']}%)."
            totals["unity_source_compared"] += 1
        elif uc:
            comp_method = "glb_only"
            comp_note = f"Tentativa de captura Unity falhou ou apresentou shader inválido (magenta máx. {uc['max_magenta_pct']}%, erro={uc.get('error')}); validado apenas no GLB."
            totals["glb_only"] += 1
        else:
            comp_method = "glb_only"
            comp_note = "Validado no GLB com comparação métrica de rig/clipes contra amostragem UnityPy/rig_samples (captura gráfica Unity executada apenas no conjunto prioritário/amostral)."
            totals["glb_only"] += 1

        # Determine status label: corrigido | fiel à fonte | pendente
        limitations = []
        if has_r2 and active_anim_pw and active_anim_pw.get("strict_ok") and (not active_static_pw or active_static_pw.get("strict_ok")):
            status = "corrigido"
            justification = R2_FIX_PROFILES[inv_id]["justification"]
            totals["status_corrigido"] += 1
        elif inv_id in R2_FIX_PROFILES and not (has_r2 and active_anim_pw and active_anim_pw.get("strict_ok")):
            status = "pendente"
            justification = "Correção da rodada 2 ainda não passou todas as asserções estritas."
            totals["status_pendente"] += 1
        elif active_anim_pw and active_anim_pw.get("strict_ok") and (not active_static_pw or active_static_pw.get("strict_ok")):
            status = "fiel à fonte"
            justification = (
                "Referência original de Agnes Baker mantida somente leitura e aprovada na validação aprofundada."
                if is_ref
                else "Validado na rodada 2 sem perda estrutural ou acessório deslocado; comportamento corresponde à fonte original."
            )
            totals["status_fiel_a_fonte"] += 1
        else:
            status = "pendente"
            bad_vars = [vk for vk, vd in pw_vars.items() if not vd.get("ok")]
            justification = f"Falha ou ausência de validação estrita nas variantes: {bad_vars or ['sem_relatorio']}."
            totals["status_pendente"] += 1

        if inv_id == "minh-thi-phan":
            limitations.append(
                "Decisão do autor: ficha alternativa 'minh-thi-phan-re' (Recursive Echoes) compartilha "
                "o mesmo modelo corrigido de 'minh-thi-phan' (fiel ao AssetBundle 91bbda dos 3 saves locais)."
            )
        if any(c["kind"] == "source_blended_loop" for c in clips_manifest):
            limitations.append("Possui clipe(s) com costura não-nula na fonte (ex.: insanity); recomenda-se crossfade suave no reinício.")
        if any(c["kind"] == "source_static_pose" for c in clips_manifest):
            limitations.append("Possui clipe curto/estático original da fonte (0,033 s, tipicamente delayed); manter clampWhenFinished=true.")
        if inv_id == "peter-chamine":
            limitations.append(
                "Decisão do autor: Duke ('RaiderDog_Mesh:0.001', 'DogRaider_eyes:0.001', 'neck_cloth') "
                "permanece visível em 'idle1' e 'idle2' (e repouso/estático); 'guitar' fica visível apenas "
                "em 'idle2' (e repouso/estático). Todos os 4 props ficam ocultos em 'death', 'insanity' e 'delayed'."
            )
        if inv_id == "winifred-habbamock":
            limitations.append("Movimento sutil original de 'Idle' preservado sem amplificação (7,67° em B_Head, 32,8 mm em vértices deformados, Piscar 0→1 e Expressao 0→0,92).")

        vr = visual_reviews.get(inv_id) or visual_reviews.get(pw_key)
        if vr and vr.get("reviewed"):
            totals["visual_reviewed_r2"] += 1

        scale_applied = (rec.get("metrics") or {}).get("applied_scale")
        height_m = (active_static_pw or active_anim_pw or {}).get("height_m") or (rec.get("metrics") or {}).get("height_m")
        if has_r2:
            binfo = (r2_run.get("stages") or {}).get("build_glb") or {}
            scale_applied = binfo.get("applied_scale", scale_applied)
            height_m = binfo.get("rest_height_m", height_m)

        rec_r2 = {
            "id": inv_id,
            "name": rec.get("name", inv_id),
            "expansion": rec.get("expansion", ""),
            "is_reference": is_ref,
            "status": status,
            "justification": justification,
            "comparison_method": comp_method,
            "comparison_note": comp_note,
            "tts_scale": (rec.get("tts_scale") or {}).get("x"),
            "applied_scale": scale_applied,
            "height_m": height_m,
            "source_ref": rec.get("source_ref"),
            "source_sha256": rec.get("source_sha256"),
            "active_outputs": active_outputs,
            "r1_baseline_outputs": {
                "static": r1_static_info,
                "animated": r1_anim_info,
                "opt_static": r1_opt_s_info,
                "opt_animated": r1_opt_a_info,
            },
            "runtime_handling_summary": (
                "Trilhas STEP determinísticas + morph targets core glTF 2.0."
                if inv_id == "winifred-habbamock"
                else ("Trilhas STEP determinísticas de visibilidade em todos os clipes." if has_r2 else "Core glTF 2.0 padrão.")
            ),
            "transitions_ok": bool((active_anim_pw or {}).get("transitions_ok")),
            "controls_ok": bool(((active_anim_pw or {}).get("controls") or {}).get("ok", True)),
            "clips_all_passed": active_clips_ok,
            "clips": clips_manifest,
            "limitations": limitations,
            "visual_review": vr or None,
        }
        manifest_models[inv_id] = rec_r2

        public_models.append({
            "id": inv_id,
            "name": rec_r2["name"],
            "is_reference": is_ref,
            "status": status,
            "justification": justification,
            "comparison_method": comp_method,
            "height_m": height_m,
            "applied_scale": scale_applied,
            "source_ref": rec_r2["source_ref"],
            "has_r2_fix": has_r2,
            "has_opt": bool(active_outputs.get("opt_static") or active_outputs.get("opt_animated")),
            "active_static_bytes": (active_outputs.get("static") or {}).get("bytes"),
            "active_static_sha256": (active_outputs.get("static") or {}).get("sha256"),
            "active_anim_bytes": (active_outputs.get("animated") or {}).get("bytes"),
            "active_anim_sha256": (active_outputs.get("animated") or {}).get("sha256"),
            "opt_anim_bytes": (active_outputs.get("opt_animated") or {}).get("bytes"),
            "opt_anim_sha256": (active_outputs.get("opt_animated") or {}).get("sha256"),
            "clips_count": len(clips_manifest),
            "clips_passed": sum(1 for c in clips_manifest if c["passed"]),
            "transitions_ok": rec_r2["transitions_ok"],
            "controls_ok": rec_r2["controls_ok"],
            "limitations": limitations,
            "visual_reviewed": bool(vr and vr.get("reviewed")),
        })

    now_iso = dt.datetime.now(dt.timezone.utc).astimezone().isoformat(timespec="seconds")

    author_decisions = {
        "preferred_quality": "faithful",
        "preferred_quality_note": "Priorizar versões fiéis (revisao-2/candidates/ para os 4 corrigidos e candidates/ para os demais); manter variantes econômicas (candidates-opt/) apenas como alternativa leve validada.",
        "minh_re_shared": True,
        "minh_re_note": "minh-thi-phan e minh-thi-phan-re usam o mesmo modelo corrigido (revisao-2/candidates/minh-thi-phan*.glb).",
        "peter_duke_in_idle1": True,
        "peter_note": "Duke visível em idle1 e idle2 (e repouso/estático); violão visível apenas em idle2 (e repouso/estático); todos ocultos em death, insanity e delayed.",
        "unity_source_coverage": f"{totals['unity_source_compared']}/{totals['in_scope_identities']}",
        "excluded_by_author_decision": sorted(EXCLUDED_R2_IDS),
    }

    # Private Round 2 manifest
    r2_manifest = {
        "revision": 2,
        "generated_at": now_iso,
        "excluded_by_author_decision": sorted(EXCLUDED_R2_IDS),
        "author_decisions": author_decisions,
        "tolerances": (pw_all or pw_prio or {}).get("tolerances"),
        "totals": totals,
        "stress": {
            "gpu": pw_gpu.get("stress") if pw_gpu else None,
            "software": pw_sw.get("stress") if pw_sw else None,
        },
        "models": manifest_models,
    }
    priv_out = assert_allowed_write(REVISAO2_PRIVATE_DIR / "manifest.json", "private_r2")
    ensure_lab_dir(priv_out.parent, "private_r2")
    priv_out.write_text(json.dumps(r2_manifest, indent=2, ensure_ascii=False), encoding="utf-8")

    # Sanitized public consolidated report
    pub_report = {
        "revision": 2,
        "generated_at": now_iso,
        "excluded_by_author_decision": sorted(EXCLUDED_R2_IDS),
        "author_decisions": author_decisions,
        "tolerances": (pw_all or pw_prio or {}).get("tolerances"),
        "totals": totals,
        "winifred_idle_audit": wf_audit,
        "unity_source_capture": {
            "graphics_device": unity_cap.get("graphicsDeviceName") if unity_cap else None,
            "graphics_type": unity_cap.get("graphicsDeviceType") if unity_cap else None,
            "models": unity_by_id,
        } if unity_cap else None,
        "stress_gpu": pw_gpu.get("stress") if pw_gpu else None,
        "stress_software": pw_sw.get("stress") if pw_sw else None,
        "models": public_models,
    }
    pub_out = assert_allowed_write(REVISAO2_ARTIFACTS_DIR / "consolidated-report-r2.json", "artifacts_r2")
    ensure_lab_dir(pub_out.parent, "artifacts_r2")
    pub_out.write_text(json.dumps(pub_report, indent=2, ensure_ascii=False), encoding="utf-8")

    print(json.dumps({"ok": True, "totals": totals, "private_manifest": str(priv_out), "public_report": str(pub_out)}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
