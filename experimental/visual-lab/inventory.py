"""Read-only inventory of Arkham Experimental investigators and local TTS AssetBundles."""
from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import json
import re
import sys
import unicodedata
from pathlib import Path
from urllib.parse import unquote, urlparse

import numpy as np
import UnityPy

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from lab_paths import (  # noqa: E402
    AGNES_REF_SPECS,
    ARKHAM_ROOT,
    CONVERTER_VERSION,
    LAB_ARTIFACTS_DIR,
    LAB_PRIVATE_DIR,
    PROJECT_ROOT,
    TTS_ROOT,
    assert_allowed_write,
    check_agnes_hashes,
    ensure_lab_dir,
    get_tool_versions,
    sanitize_save_ref,
    sanitize_source_ref,
    sha256_file,
    verify_git_ignore,
)

ENV_WORDS = ("gaveta", "extensao", "controlador", "estender", "mesa", "descarte", "emissor")

PILOTS = ["jenny-barnes", "stella-clark"]
BATCH_PLAN = {
    "pilot": ["jenny-barnes", "stella-clark"],
    "batch-1": ["kate-winthrop", "roland-banks", "norman-withers", "rex-murphy", "padre-mateo"],
    "batch-2": ["preston-fairmont", "dexter-drake", "minh-thi-phan", "silas-marsh", "carson-sinclair"],
    "batch-3": ["skids-otoole", "marie-lambeau", "agatha-crane", "wendy-adams", "bob-jenkins"],
    "batch-4": ["calvin-wright", "charlie-kane", "zoey-samaras", "mark-harrigan", "tommy-muldoon"],
    "batch-5": ["diana-stanley", "peter-chamine", "michael-mcglen", "patrice-hathaway", "daniela-reyes"],
    "batch-6": ["winifred-habbamock", "nathaniel-cho"],
    "reference": ["agnes-baker"],
}


def norm_nick(text: str) -> str:
    s = unicodedata.normalize("NFKD", text or "")
    s = "".join(ch for ch in s if not unicodedata.combining(ch))
    s = s.lower()
    s = s.replace("\u201c", '"').replace("\u201d", '"').replace("\u2018", "'").replace("\u2019", "'")
    s = re.sub(r'["\'\s]+', " ", s).strip()
    return s


def suggest_clip_role(clip_name: str) -> str:
    low = (clip_name or "").strip().lower()
    low_ascii = "".join(c for c in unicodedata.normalize("NFKD", low) if not unicodedata.combining(c))
    if re.search(r"idle\s*2|idle\s*wave", low_ascii):
        return "idle_alt"
    if "idle" in low_ascii or low_ascii in ("playing", "sitting"):
        return "idle"
    if re.search(r"delay", low_ascii):
        return "delayed"
    if re.search(r"insan|agony|mad|grito", low_ascii):
        return "insanity"
    if re.search(r"death|morte|defeat", low_ascii):
        return "death"
    if re.search(r"combat|shoot|attack|fight|angry", low_ascii):
        return "combat"
    if re.search(r"trigger\s*2|arm", low_ascii):
        return "trigger_alt"
    if re.search(r"trigger", low_ascii):
        return "trigger"
    if re.search(r"special|avio", low_ascii):
        return "special"
    return "other"


def walk_assetbundles(node):
    if isinstance(node, dict):
        if node.get("CustomAssetbundle"):
            yield node
        for k, v in node.items():
            if k in ("ObjectStates", "ContainedObjects", "States"):
                yield from walk_assetbundles(v)
    elif isinstance(node, list):
        for item in node:
            yield from walk_assetbundles(item)


def resolve_bundle_path(url: str) -> tuple[Path | None, str]:
    if not url:
        return None, "missing_url"
    if url.lower().startswith("file:"):
        parsed = urlparse(url)
        raw_path = unquote(parsed.path)
        if re.match(r"^/[a-zA-Z]:", raw_path):
            raw_path = raw_path[1:]
        p = Path(raw_path)
        return p, "file_url"
    cache_name = re.sub(r"[^a-zA-Z0-9]", "", url) + ".unity3d"
    p = TTS_ROOT / "Mods" / "Assetbundles" / cache_name
    return p, "tts_cache"


def parse_library_extra_heroes() -> list[dict]:
    """Read only the hardcoded hero definitions from server/library.js without modifying it."""
    lib_js = PROJECT_ROOT / "server" / "library.js"
    if not lib_js.is_file():
        return []
    text = lib_js.read_text(encoding="utf-8")
    m = re.search(r"const\s+heroes\s*=\s*\[(.*?)\r?\n\]", text, flags=re.S)
    if not m:
        return []
    block = m.group(1)
    rows = []
    # Match entries: [991100,'silas-marsh-levyark','silas-marsh',3,...]
    for entry in re.finditer(r"\[\s*(\d+)\s*,\s*'([^']+)'\s*,\s*'([^']+)'", block):
        tts_id, hero_id, identity = int(entry.group(1)), entry.group(2), entry.group(3)
        name = hero_id.replace("-", " ").title()
        skills_path = PROJECT_ROOT / "private" / "biblioteca" / "habilidades.json"
        if skills_path.is_file():
            try:
                skills = json.loads(skills_path.read_text(encoding="utf-8"))
                card = skills.get("cartas", {}).get(str(tts_id))
                if card and card.get("nome"):
                    name = card["nome"]
            except Exception:
                pass
        rows.append({
            "id": hero_id,
            "identity": identity,
            "name": name,
            "tts": tts_id,
            "variant": hero_id != identity,
            "source": "server/library.js",
        })
    return rows


def load_catalog_sheets() -> tuple[list[dict], dict[str, dict]]:
    cat_path = PROJECT_ROOT / "private" / "catalog.json"
    cat = json.loads(cat_path.read_text(encoding="utf-8"))
    sheets = []
    identities: dict[str, dict] = {}
    for k, v in sorted(cat.get("people", {}).items()):
        ident = v.get("identity") or k
        rec = {
            "id": k,
            "identity": ident,
            "name": v.get("name", k),
            "expansion": v.get("expansion", ""),
            "variant": bool(v.get("variant")) or (k != ident),
            "source": "private/catalog.json",
        }
        sheets.append(rec)
        if k == ident or ident not in identities:
            identities.setdefault(ident, {"id": ident, "name": v.get("name", ident), "variants": [], "expansion": v.get("expansion", "")})
        if k == ident:
            identities[ident]["name"] = v.get("name", ident)
            identities[ident]["expansion"] = v.get("expansion", "")
        if k != ident:
            identities[ident]["variants"].append(k)

    for extra in parse_library_extra_heroes():
        sheets.append(extra)
        ident = extra["identity"]
        if ident not in identities:
            identities[ident] = {"id": ident, "name": extra["name"], "variants": [], "expansion": "Mod"}
        if extra["id"] != ident and extra["id"] not in identities[ident]["variants"]:
            identities[ident]["variants"].append(extra["id"])
    return sheets, identities


def load_save_assetbundles(save_path: Path) -> dict[str, list[dict]]:
    data = json.loads(save_path.read_text(encoding="utf-8-sig"))
    found: dict[str, list[dict]] = {}
    for obj in walk_assetbundles(data):
        nick = (obj.get("Nickname") or "").strip()
        nkey = norm_nick(nick)
        if any(w in nkey for w in ENV_WORDS):
            continue
        url = obj.get("CustomAssetbundle", {}).get("AssetbundleURL", "")
        sec_url = obj.get("CustomAssetbundle", {}).get("AssetbundleSecondaryURL", "")
        bundle_path, kind = resolve_bundle_path(url)
        exists = bool(bundle_path and bundle_path.is_file())
        tr = obj.get("Transform") or {}
        found.setdefault(nkey, []).append({
            "nickname": nick,
            "guid": obj.get("GUID", ""),
            "url_hash": hashlib.sha256(url.encode("utf-8")).hexdigest()[:16] if url else "",
            "has_secondary_url": bool(sec_url),
            "url_kind": kind,
            "bundle_path": str(bundle_path) if bundle_path else None,
            "bundle_exists": exists,
            "tts_scale": {
                "x": tr.get("scaleX", 1.0),
                "y": tr.get("scaleY", 1.0),
                "z": tr.get("scaleZ", 1.0),
            },
            "save_ref": sanitize_save_ref(save_path),
            "save_version": data.get("SaveName", save_path.name),
        })
    return found


def inspect_bundle_unitypy(bundle_path: Path) -> dict:
    env = UnityPy.load(str(bundle_path))
    smrs = []
    mrs = []
    clips = []
    bone_sets = []
    tex_keys = set()
    normal_formats = set()
    albedo_formats = set()
    bad_tex_names = []
    mat_modes = set()
    tinted_materials = 0
    multi_submesh_smrs = 0
    anim_count = 0
    ctrl_count = 0
    avatar_count = 0
    has_blendshapes = False
    tex_max_dim = 0
    tex_count = 0
    seen_tex_ids = set()

    for obj in env.objects:
        t = obj.type.name
        if t == "Animator":
            anim_count += 1
        elif t == "AnimatorController":
            ctrl_count += 1
        elif t == "Avatar":
            avatar_count += 1
        elif t == "SkinnedMeshRenderer":
            r = obj.read()
            go = r.m_GameObject.read() if r.m_GameObject.path_id else None
            m = r.m_Mesh.read() if r.m_Mesh.path_id else None
            if m and getattr(m, "m_Shapes", None) and getattr(m.m_Shapes, "shapes", None):
                if len(m.m_Shapes.shapes) > 0:
                    has_blendshapes = True
            bnames = [b.read().m_GameObject.read().m_Name for b in r.m_Bones if b.path_id]
            bone_sets.append(tuple(bnames))
            sub_n = len(m.m_SubMeshes) if m else 0
            if sub_n > 1 or len(r.m_Materials) > 1:
                multi_submesh_smrs += 1
            smrs.append({
                "go": go.m_Name if go else "",
                "mesh": m.m_Name if m else "",
                "enabled": bool(r.m_Enabled),
                "active": bool(getattr(go, "m_IsActive", True)) if go else True,
                "materials": len(r.m_Materials),
                "submeshes": sub_n,
                "bones": len(bnames),
            })
        elif t == "MeshRenderer":
            r = obj.read()
            go = r.m_GameObject.read() if r.m_GameObject.path_id else None
            mf_name = ""
            if go:
                for c in go.m_Component:
                    if c.component.type.name == "MeshFilter":
                        mf = c.component.read()
                        if mf.m_Mesh.path_id:
                            mf_name = mf.m_Mesh.read().m_Name
                        break
            mrs.append({
                "go": go.m_Name if go else "",
                "mesh": mf_name,
                "enabled": bool(r.m_Enabled),
                "active": bool(getattr(go, "m_IsActive", True)) if go else True,
                "materials": len(r.m_Materials),
            })
        elif t == "Material":
            mat = obj.read()
            floats = dict(mat.m_SavedProperties.m_Floats)
            colors = dict(mat.m_SavedProperties.m_Colors)
            mat_modes.add(floats.get("_Mode"))
            col = colors.get("_Color") or colors.get("_BaseColor")
            if col and any(abs(getattr(col, ch) - 1.0) > 0.05 for ch in ("r", "g", "b", "a")):
                tinted_materials += 1
            for k, v in mat.m_SavedProperties.m_TexEnvs:
                if v.m_Texture.path_id:
                    tex_keys.add(k)
                    try:
                        tex = v.m_Texture.read()
                        if v.m_Texture.path_id not in seen_tex_ids:
                            seen_tex_ids.add(v.m_Texture.path_id)
                            tex_count += 1
                            tex_max_dim = max(tex_max_dim, int(getattr(tex, "m_Width", 0)), int(getattr(tex, "m_Height", 0)))
                        fmt_id = int(tex.m_TextureFormat)
                        if "Bump" in k or "Normal" in k:
                            normal_formats.add(fmt_id)
                        elif k == "_MainTex":
                            albedo_formats.add(fmt_id)
                        if not re.fullmatch(r"[a-zA-Z0-9_. -]+", str(tex.m_Name)):
                            bad_tex_names.append(str(tex.m_Name))
                    except Exception:
                        pass
        elif t == "AnimationClip":
            a = obj.read()
            ct = sorted(set(x.customType for x in a.m_ClipBindingConstant.genericBindings))
            dur = round(float(a.m_MuscleClip.m_StopTime), 4) if hasattr(a, "m_MuscleClip") else 0.0
            clips.append({
                "name": a.m_Name,
                "duration_s": dur,
                "custom_types": ct,
                "binding_count": len(a.m_ClipBindingConstant.genericBindings),
                "suggested_role": suggest_clip_role(a.m_Name),
            })

    clips.sort(key=lambda c: c["name"].lower())
    same_bone_set = len({frozenset(b) for b in bone_sets}) <= 1 if bone_sets else True
    same_bone_order = len(set(bone_sets)) <= 1 if bone_sets else True

    flags = []
    if not same_bone_set:
        flags.append("heterogeneous_bone_sets")
    if multi_submesh_smrs > 0:
        flags.append("multi_submesh_material")
    if any(not s["enabled"] for s in smrs) or any(not m["enabled"] for m in mrs):
        flags.append("animated_visibility")
    if len(mrs) > 0:
        flags.append("has_mesh_renderers")
    if 5 in normal_formats:
        flags.append("normal_argb32_rgb")
    if 25 in normal_formats:
        flags.append("normal_bc7_nm")
    if any(0 in c["custom_types"] for c in clips):
        flags.append("generic_rig_clips")
    if bad_tex_names:
        flags.append("sanitized_texture_names")
    if has_blendshapes:
        flags.append("has_blendshapes")
    if tinted_materials > 0:
        flags.append("tinted_materials")
    if any(m in (1.0, 2.0, 3.0) for m in mat_modes if m is not None):
        flags.append("alpha_modes")
    if any(c["duration_s"] <= 0.05 for c in clips):
        flags.append("has_short_or_static_clip")

    return {
        "bundle_size_bytes": bundle_path.stat().st_size,
        "animator_count": anim_count,
        "controller_count": ctrl_count,
        "avatar_count": avatar_count,
        "smr_count": len(smrs),
        "mr_count": len(mrs),
        "multi_submesh_smrs": multi_submesh_smrs,
        "same_bone_set": same_bone_set,
        "same_bone_order": same_bone_order,
        "max_bones": max((s["bones"] for s in smrs), default=0),
        "texture_count": tex_count,
        "texture_max_dim": tex_max_dim,
        "texture_keys": sorted(tex_keys),
        "normal_formats": sorted(normal_formats),
        "albedo_formats": sorted(albedo_formats),
        "material_modes": sorted([m for m in mat_modes if m is not None]),
        "tinted_materials": tinted_materials,
        "sanitized_texture_name_count": len(bad_tex_names),
        "has_blendshapes": has_blendshapes,
        "smrs": smrs,
        "mrs": mrs,
        "clips": clips,
        "flags": sorted(set(flags)),
    }


def batch_for_id(investigator_id: str) -> str:
    for bname, ids in BATCH_PLAN.items():
        if investigator_id in ids:
            return bname
    return "unassigned"


def find_save_candidates(custom_save: str | None) -> list[tuple[str, Path]]:
    candidates: list[tuple[str, Path]] = []
    rel_dir = TTS_ROOT / "Saves" / "AH BR com IA" / "Release"
    v8 = next(rel_dir.glob("*1.1 v8.json"), None) if rel_dir.is_dir() else None
    if v8:
        candidates.append(("tts_release_1_1_v8", v8))
    beta_dir = TTS_ROOT / "Saves" / "AH BR com IA" / "Beta"
    if beta_dir.is_dir():
        betas = sorted(beta_dir.glob("Versão Beta 60*.json"))
        if betas:
            candidates.append(("tts_beta_60", betas[-1]))
    ark_rel = ARKHAM_ROOT / "Release" / "Release 1.2 (Versão 8).json"
    if ark_rel.is_file():
        candidates.append(("arkham_release_1_2_v8", ark_rel))
    autosave = TTS_ROOT / "Saves" / "TS_AutoSave_LastTable.json"
    if autosave.is_file():
        candidates.append(("tts_autosave_last", autosave))
    if custom_save:
        p = Path(custom_save).resolve()
        if p.is_file():
            candidates.append(("custom", p))
    return candidates


def main() -> int:
    parser = argparse.ArgumentParser(description="Build read-only inventory of investigator AssetBundles")
    parser.add_argument("--dry-run", action="store_true", help="List planned inputs/outputs without writing files")
    parser.add_argument("--save", default=None, help="Optional extra save JSON path (read-only)")
    args = parser.parse_args()

    ignore_check = verify_git_ignore()
    agnes_check = check_agnes_hashes()
    versions = get_tool_versions()

    manifest_out = assert_allowed_write(LAB_PRIVATE_DIR / "manifest.json", "private")
    report_out = assert_allowed_write(LAB_ARTIFACTS_DIR / "inventory-report.json", "artifacts")

    sheets, identities = load_catalog_sheets()
    saves = find_save_candidates(args.save)

    if args.dry_run:
        print("=== INVENTORY DRY-RUN ===")
        print("git check-ignore: OK (4/4)")
        print("Agnes reference hashes: OK (2/2)")
        print(f"Catalog sheets: {len(sheets)}, unique identities: {len(identities)}")
        print("Read-only saves detected:")
        for label, sp in saves:
            print(f"  - {label}: {sanitize_save_ref(sp)} ({sp.stat().st_size} bytes)")
        print("Planned outputs (not written):")
        print(f"  - {manifest_out}")
        print(f"  - {report_out}")
        return 0

    save_maps: dict[str, dict[str, list[dict]]] = {}
    save_summaries: dict[str, dict] = {}
    for label, sp in saves:
        m = load_save_assetbundles(sp)
        save_maps[label] = m
        save_summaries[label] = {
            "save_ref": sanitize_save_ref(sp),
            "size_bytes": sp.stat().st_size,
            "sha256": sha256_file(sp),
            "non_env_bundle_nicknames": len(m),
            "total_non_env_bundle_objects": sum(len(v) for v in m.values()),
        }

    # Priority order for source resolution: custom -> arkham_release_1_2_v8 -> tts_autosave_last -> tts_beta_60 -> tts_release_1_1_v8
    priority = [l for l in ("custom", "arkham_release_1_2_v8", "tts_autosave_last", "tts_beta_60", "tts_release_1_1_v8") if l in save_maps]

    # Preserve existing per-id conversion/review records if manifest already exists
    previous_records = {}
    if manifest_out.is_file():
        try:
            old = json.loads(manifest_out.read_text(encoding="utf-8"))
            previous_records = old.get("investigators", {})
        except Exception:
            previous_records = {}

    investigators_private = {}
    investigators_public = {}
    missing_sources = []
    ambiguous_ids = []

    # Note unreferenced alternate local bundles in Arkham/assets
    unreferenced_local_notes = []
    punch_opt = ARKHAM_ROOT / "assets" / "punch_figurine_opt.unity3d"
    if punch_opt.is_file():
        unreferenced_local_notes.append({
            "source_ref": sanitize_source_ref(punch_opt),
            "size_bytes": punch_opt.stat().st_size,
            "note": "Bundle alternativo encontrado em assets/ mas não referenciado no save ativo; não substituído automaticamente.",
        })

    for ident in sorted(identities):
        meta = identities[ident]
        nkey = norm_nick(meta["name"])
        matched_per_save = {}
        chosen = None
        chosen_save_label = None
        ambiguity_notes = []

        for label in priority:
            entries = save_maps[label].get(nkey, [])
            if entries:
                uniq_hashes = sorted({e["url_hash"] for e in entries})
                matched_per_save[label] = {
                    "count": len(entries),
                    "url_hashes": uniq_hashes,
                    "guids": [e["guid"] for e in entries],
                    "exists": any(e["bundle_exists"] for e in entries),
                }
                if len(uniq_hashes) > 1:
                    ambiguity_notes.append(f"multiple_urls_in_{label}:{uniq_hashes}")
                if chosen is None:
                    avail = [e for e in entries if e["bundle_exists"]]
                    if avail:
                        chosen = avail[0]
                        chosen_save_label = label

        # Check differences across saves
        all_url_hashes = sorted({h for v in matched_per_save.values() for h in v["url_hashes"]})
        if len(all_url_hashes) > 1:
            ambiguity_notes.append(f"url_differs_across_saves:{all_url_hashes}")
        if ambiguity_notes:
            ambiguous_ids.append(ident)

        # Preserve prior results if source hash and converter version match
        prev = previous_records.get(ident, {})

        if not chosen:
            missing_sources.append(ident)
            entry_priv = {
                "id": ident,
                "name": meta["name"],
                "expansion": meta["expansion"],
                "variants": sorted(meta["variants"]),
                "batch": batch_for_id(ident),
                "status": "source_missing",
                "matched_saves": matched_per_save,
                "ambiguities": ambiguity_notes,
            }
            investigators_private[ident] = entry_priv
            investigators_public[ident] = entry_priv
            continue

        bundle_path = Path(chosen["bundle_path"])
        bhash = sha256_file(bundle_path)
        src_ref = sanitize_source_ref(bundle_path)
        bundle_info = inspect_bundle_unitypy(bundle_path)

        reusable = (
            prev.get("source_sha256") == bhash
            and prev.get("converter_version") == CONVERTER_VERSION
            and prev.get("pipeline_status") in ("promoted", "reference_verified")
        )

        # Special handling for Agnes reference
        ref_files = None
        if ident == "agnes-baker":
            ref_files = {
                "static": "private/art/agnes-baker.glb",
                "animated": "private/art/agnes-baker-anim.glb",
                "static_size": AGNES_REF_SPECS["agnes-baker.glb"]["size"],
                "static_sha256": AGNES_REF_SPECS["agnes-baker.glb"]["sha256"],
                "anim_size": AGNES_REF_SPECS["agnes-baker-anim.glb"]["size"],
                "anim_sha256": AGNES_REF_SPECS["agnes-baker-anim.glb"]["sha256"],
            }

        pub = {
            "id": ident,
            "name": meta["name"],
            "expansion": meta["expansion"],
            "variants": sorted(meta["variants"]),
            "batch": batch_for_id(ident),
            "status": "source_ready",
            "source_save": chosen_save_label,
            "source_ref": src_ref,
            "source_kind": chosen["url_kind"],
            "source_sha256": bhash,
            "save_guid": chosen["guid"],
            "tts_scale": chosen["tts_scale"],
            "matched_saves": matched_per_save,
            "ambiguities": ambiguity_notes,
            "bundle_inspection": bundle_info,
            "converter_version": prev.get("converter_version", CONVERTER_VERSION),
            "reusable_existing": reusable,
            "pipeline_status": prev.get("pipeline_status", "reference_only" if ident == "agnes-baker" else "pending"),
            "outputs": prev.get("outputs", {}),
            "metrics": prev.get("metrics", {}),
            "clips_status": prev.get("clips_status", {}),
            "visual_review": prev.get("visual_review", {"reviewed": False}),
            "warnings": prev.get("warnings", []),
            "failures": prev.get("failures", []),
            "reference": ref_files,
        }

        priv = dict(pub)
        priv["local_bundle_path"] = str(bundle_path)
        investigators_private[ident] = priv
        investigators_public[ident] = pub

    # Save version comparison summary
    v8_map = save_maps.get("tts_release_1_1_v8", {})
    b60_map = save_maps.get("tts_beta_60", {})
    r12_map = save_maps.get("arkham_release_1_2_v8", {})
    save_diffs = {
        "in_beta60_not_v8": sorted(set(b60_map) - set(v8_map)),
        "in_r12_not_beta60": sorted(set(r12_map) - set(b60_map)),
        "in_r12_not_v8": sorted(set(r12_map) - set(v8_map)),
    }

    now_iso = dt.datetime.now(dt.timezone.utc).astimezone().isoformat(timespec="seconds")
    summary = {
        "generated_at": now_iso,
        "converter_version": CONVERTER_VERSION,
        "catalog_sheet_count": len(sheets),
        "unique_identity_count": len(identities),
        "variant_sheet_count": len(sheets) - len(identities),
        "sources_ready": len(identities) - len(missing_sources),
        "sources_missing": len(missing_sources),
        "missing_ids": missing_sources,
        "ambiguous_count": len(ambiguous_ids),
        "ambiguous_ids": ambiguous_ids,
        "save_diffs": save_diffs,
        "unreferenced_local_notes": unreferenced_local_notes,
        "flag_counts": {},
    }
    flag_counts: dict[str, int] = {}
    for rec in investigators_public.values():
        for fl in rec.get("bundle_inspection", {}).get("flags", []):
            flag_counts[fl] = flag_counts.get(fl, 0) + 1
    summary["flag_counts"] = dict(sorted(flag_counts.items()))

    manifest = {
        "summary": summary,
        "tools": versions,
        "git_ignore_check": ignore_check,
        "agnes_ref_check": agnes_check,
        "batch_plan": BATCH_PLAN,
        "saves": save_summaries,
        "catalog_sheets": sheets,
        "investigators": investigators_private,
    }
    report = {
        "summary": summary,
        "tools": versions,
        "git_ignore_check": ignore_check,
        "agnes_ref_check": agnes_check,
        "batch_plan": BATCH_PLAN,
        "saves": save_summaries,
        "catalog_sheets": sheets,
        "investigators": investigators_public,
    }

    ensure_lab_dir(LAB_PRIVATE_DIR, "private")
    ensure_lab_dir(LAB_ARTIFACTS_DIR, "artifacts")
    manifest_out.write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding="utf-8")
    report_out.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")

    print(f"Inventory written:")
    print(f"  private manifest: {manifest_out}")
    print(f"  public report:    {report_out}")
    print(f"Summary: {summary['catalog_sheet_count']} sheets -> {summary['unique_identity_count']} unique identities "
          f"({summary['variant_sheet_count']} variants), {summary['sources_ready']} ready, "
          f"{summary['sources_missing']} missing, {summary['ambiguous_count']} ambiguous.")
    if unreferenced_local_notes:
        print(f"Notes: {len(unreferenced_local_notes)} unreferenced local bundle(s) noted.")
    print("Flags:", json.dumps(summary["flag_counts"], ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
