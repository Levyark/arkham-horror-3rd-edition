"""Blender 5.3 background mesh decimator preserving UVs, multi-materials, normals, skinning weights, and morph targets."""
from __future__ import annotations

import json
import sys
import time
from pathlib import Path

import bpy
import numpy as np


def _args_after_dash() -> list[str]:
    if "--" in sys.argv:
        return sys.argv[sys.argv.index("--") + 1:]
    return []


def _compact_primitive_verbatim(mi: int, pi: int, npz_in, skinned: bool, morph_count: int, out_arrays: dict) -> dict:
    """Keep a protected submesh primitive untouched while stripping unused vertices."""
    pos = npz_in[f"m{mi}_p{pi}_pos"]
    norm = npz_in[f"m{mi}_p{pi}_norm"] if f"m{mi}_p{pi}_norm" in npz_in else None
    uv = npz_in[f"m{mi}_p{pi}_uv"] if f"m{mi}_p{pi}_uv" in npz_in else None
    idx = npz_in[f"m{mi}_p{pi}_idx"]
    j_arr = npz_in[f"m{mi}_p{pi}_j"] if skinned and f"m{mi}_p{pi}_j" in npz_in else None
    w_arr = npz_in[f"m{mi}_p{pi}_w"] if skinned and f"m{mi}_p{pi}_w" in npz_in else None

    used, inv = np.unique(idx.reshape(-1), return_inverse=True)
    o_pos = pos[used].astype("<f4")
    o_norm = norm[used].astype("<f4") if norm is not None else np.tile(np.array([[0.0, 1.0, 0.0]], dtype="<f4"), (len(used), 1))
    o_uv = uv[used].astype("<f4") if uv is not None else np.zeros((len(used), 2), dtype="<f4")
    idx_dtype = "<u2" if len(used) < 65536 else "<u4"
    o_idx = inv.astype(idx_dtype)

    out_arrays[f"m{mi}_p{pi}_pos"] = o_pos
    out_arrays[f"m{mi}_p{pi}_norm"] = o_norm
    out_arrays[f"m{mi}_p{pi}_uv"] = o_uv
    out_arrays[f"m{mi}_p{pi}_idx"] = o_idx
    if skinned and j_arr is not None and w_arr is not None:
        out_arrays[f"m{mi}_p{pi}_j"] = j_arr[used].astype("<u2")
        out_arrays[f"m{mi}_p{pi}_w"] = w_arr[used].astype("<f4")
    for ti in range(morph_count):
        k = f"m{mi}_p{pi}_t{ti}_pos"
        if k in npz_in:
            out_arrays[k] = npz_in[k][used].astype("<f4")

    return {
        "prim_index": pi,
        "verts": int(len(used)),
        "tris": int(len(o_idx) // 3),
        "idx_component_type": 5123 if idx_dtype == "<u2" else 5125,
        "preserved_verbatim": True,
        "morph_targets": morph_count,
    }


def decimate_job(job: dict, npz_in: np.lib.npyio.NpzFile, out_arrays: dict) -> dict:
    mi = int(job["mesh_index"])
    name = str(job["name"])
    ratio = float(job["ratio"])
    skinned = bool(job["skinned"])
    prot_prims = set(int(x) for x in job.get("protected_prim_indices", []))
    prot_joints = set(int(x) for x in job.get("protected_joint_indices", []))
    n_prims = int(job["prim_count"])
    prim_morph_counts = [int(x) for x in job.get("prim_morph_counts", [0] * n_prims)]
    max_morphs = max(prim_morph_counts) if prim_morph_counts else 0

    vert_map: dict[tuple, int] = {}
    new_verts: list[tuple[float, float, float]] = []
    new_vert_jw: list[list[tuple[int, float]]] = []
    new_vert_morphs: list[list[list[float]]] = [[] for _ in range(max_morphs)]
    vert_protected: list[bool] = []
    vert_morph_locked: list[bool] = []
    faces: list[tuple[int, int, int]] = []
    face_mats: list[int] = []
    face_uvs: list[tuple[tuple[float, float], tuple[float, float], tuple[float, float]]] = []
    seen_faces: set[tuple[int, int, int]] = set()
    orig_tris = 0

    preserved_prim_infos: dict[int, dict] = {}
    dec_prims: list[int] = []

    mins = []
    maxs = []
    for pi in range(n_prims):
        if pi in prot_prims:
            continue
        p_arr = npz_in[f"m{mi}_p{pi}_pos"]
        if len(p_arr) > 0:
            mins.append(p_arr.min(axis=0))
            maxs.append(p_arr.max(axis=0))
    if mins:
        bb_min = np.min(np.stack(mins, axis=0), axis=0)
        bb_max = np.max(np.stack(maxs, axis=0), axis=0)
        diag = float(np.linalg.norm(bb_max - bb_min))
    else:
        diag = 1.0
    inv_eps = 1.0 / max(1e-12, diag * 1e-5)

    for pi in range(n_prims):
        idx = npz_in[f"m{mi}_p{pi}_idx"]
        tris = idx.reshape((-1, 3))
        orig_tris += len(tris)
        mc = prim_morph_counts[pi] if pi < len(prim_morph_counts) else 0
        if pi in prot_prims:
            preserved_prim_infos[pi] = _compact_primitive_verbatim(mi, pi, npz_in, skinned, mc, out_arrays)
            continue
        dec_prims.append(pi)

        pos = npz_in[f"m{mi}_p{pi}_pos"]
        uv = npz_in[f"m{mi}_p{pi}_uv"] if f"m{mi}_p{pi}_uv" in npz_in else None
        j_arr = npz_in[f"m{mi}_p{pi}_j"] if skinned and f"m{mi}_p{pi}_j" in npz_in else None
        w_arr = npz_in[f"m{mi}_p{pi}_w"] if skinned and f"m{mi}_p{pi}_w" in npz_in else None
        t_arrs = [npz_in[f"m{mi}_p{pi}_t{ti}_pos"] if f"m{mi}_p{pi}_t{ti}_pos" in npz_in else None for ti in range(max_morphs)]

        local_remap = np.empty(len(pos), dtype=np.int32)
        for vi in range(len(pos)):
            px, py, pz = float(pos[vi, 0]), float(pos[vi, 1]), float(pos[vi, 2])
            skin_key = ()
            jw_list: list[tuple[int, float]] = []
            prot_skin = False
            if j_arr is not None and w_arr is not None:
                pairs = []
                pw_sum = 0.0
                for k in range(j_arr.shape[1]):
                    wv = float(w_arr[vi, k])
                    if wv > 1e-5:
                        jv = int(j_arr[vi, k])
                        pairs.append((jv, wv))
                        if jv in prot_joints:
                            pw_sum += wv
                pairs.sort(key=lambda x: -x[1])
                pairs = pairs[:4]
                tot = sum(w for _, w in pairs)
                if tot > 1e-8:
                    jw_list = [(j, w / tot) for j, w in pairs]
                else:
                    jw_list = [(0, 1.0)]
                prot_skin = pw_sum >= 0.35
                skin_key = tuple((j, round(w, 2)) for j, w in jw_list)

            morph_vecs = []
            has_morph = False
            for ti in range(max_morphs):
                ta = t_arrs[ti]
                if ta is not None:
                    dx, dy, dz = float(ta[vi, 0]), float(ta[vi, 1]), float(ta[vi, 2])
                    if (dx * dx + dy * dy + dz * dz) > 1e-12:
                        has_morph = True
                    morph_vecs.append([dx, dy, dz])
                else:
                    morph_vecs.append([0.0, 0.0, 0.0])

            key = (
                round(px * inv_eps),
                round(py * inv_eps),
                round(pz * inv_eps),
                skin_key,
            )
            ni = vert_map.get(key)
            if ni is None:
                ni = len(new_verts)
                vert_map[key] = ni
                new_verts.append((px, py, pz))
                new_vert_jw.append(jw_list)
                vert_protected.append(prot_skin or has_morph)
                vert_morph_locked.append(has_morph)
                for ti in range(max_morphs):
                    new_vert_morphs[ti].append(morph_vecs[ti])
            else:
                if prot_skin or has_morph:
                    vert_protected[ni] = True
                if has_morph:
                    vert_morph_locked[ni] = True
                    for ti in range(max_morphs):
                        cur = new_vert_morphs[ti][ni]
                        cand = morph_vecs[ti]
                        if (cand[0] * cand[0] + cand[1] * cand[1] + cand[2] * cand[2]) > (cur[0] * cur[0] + cur[1] * cur[1] + cur[2] * cur[2]):
                            new_vert_morphs[ti][ni] = cand
            local_remap[vi] = ni

        for t in tris:
            i0, i1, i2 = int(t[0]), int(t[1]), int(t[2])
            a, b, c = int(local_remap[i0]), int(local_remap[i1]), int(local_remap[i2])
            if a == b or b == c or a == c:
                continue
            fkey = tuple(sorted((a, b, c)))
            if fkey in seen_faces:
                continue
            seen_faces.add(fkey)
            faces.append((a, b, c))
            face_mats.append(pi)
            if uv is not None:
                face_uvs.append((
                    (float(uv[i0, 0]), float(uv[i0, 1])),
                    (float(uv[i1, 0]), float(uv[i1, 1])),
                    (float(uv[i2, 0]), float(uv[i2, 1])),
                ))
            else:
                face_uvs.append(((0.0, 0.0), (0.0, 0.0), (0.0, 0.0)))

    mesh = bpy.data.meshes.new(f"opt_{mi}")
    mesh.from_pydata(new_verts, [], faces)
    for pi in range(n_prims):
        m = bpy.data.materials.new(f"slot_{mi}_{pi}")
        mesh.materials.append(m)
    mesh.polygons.foreach_set("material_index", face_mats)
    mesh.polygons.foreach_set("use_smooth", [True] * len(faces))

    uv_layer = mesh.uv_layers.new(name="UVMap")
    uv_flat = np.empty(len(mesh.loops) * 2, dtype=np.float32)
    out_ptr = 0
    for uv3 in face_uvs:
        uv_flat[out_ptr] = uv3[0][0]; uv_flat[out_ptr + 1] = uv3[0][1]
        uv_flat[out_ptr + 2] = uv3[1][0]; uv_flat[out_ptr + 3] = uv3[1][1]
        uv_flat[out_ptr + 4] = uv3[2][0]; uv_flat[out_ptr + 5] = uv3[2][1]
        out_ptr += 6
    uv_layer.data.foreach_set("uv", uv_flat)

    # Attach morph target POSITION deltas as POINT FLOAT_VECTOR attributes so DECIMATE interpolates them cleanly!
    for ti in range(max_morphs):
        attr = mesh.attributes.new(name=f"__morph_{ti}", type="FLOAT_VECTOR", domain="POINT")
        m_flat = np.asarray(new_vert_morphs[ti], dtype=np.float32).reshape(-1)
        attr.data.foreach_set("vector", m_flat)

    mesh.update()

    obj = bpy.data.objects.new(f"opt_obj_{mi}", mesh)
    bpy.context.scene.collection.objects.link(obj)

    if skinned:
        bone_to_verts: dict[int, list[tuple[int, float]]] = {}
        for vi, jw_list in enumerate(new_vert_jw):
            for j, w in jw_list:
                bone_to_verts.setdefault(j, []).append((vi, w))
        for j, pairs in bone_to_verts.items():
            vg = obj.vertex_groups.new(name=f"j_{j}")
            for vi, w in pairs:
                vg.add([vi], float(w), "REPLACE")

    # Protect morph-active vertices (near-zero weight) and head/hands vertices (low weight)
    free_verts = [vi for vi, pr in enumerate(vert_protected) if not pr]
    prot_count = len(vert_protected) - len(free_verts)
    morph_locked_count = sum(1 for x in vert_morph_locked if x)
    use_prot_vg = (prot_count > 0 and len(free_verts) > 0 and prot_count < len(vert_protected) * 0.70)
    if use_prot_vg:
        pvg = obj.vertex_groups.new(name="__DECIMATE_PROTECT__")
        pvg.add(free_verts, 1.0, "REPLACE")
        soft_prot = [vi for vi in range(len(vert_protected)) if vert_protected[vi] and not vert_morph_locked[vi]]
        hard_prot = [vi for vi in range(len(vert_protected)) if vert_morph_locked[vi]]
        if soft_prot:
            pvg.add(soft_prot, 0.25, "REPLACE")
        if hard_prot:
            pvg.add(hard_prot, 0.05, "REPLACE")

    mod = obj.modifiers.new("Dec", "DECIMATE")
    mod.decimate_type = "COLLAPSE"
    mod.ratio = max(0.04, min(1.0, ratio))
    mod.use_collapse_triangulate = True
    if use_prot_vg:
        mod.vertex_group = "__DECIMATE_PROTECT__"
        mod.vertex_group_factor = 0.75 if morph_locked_count > 0 else 0.6
        mod.invert_vertex_group = False

    depsgraph = bpy.context.evaluated_depsgraph_get()
    eval_obj = obj.evaluated_get(depsgraph)
    eval_mesh = eval_obj.to_mesh()
    eval_mesh.calc_loop_triangles()

    # Extract evaluated morph attributes
    ev_morph_vecs: list[np.ndarray] = []
    n_ev_verts = len(eval_mesh.vertices)
    for ti in range(max_morphs):
        attr = eval_mesh.attributes.get(f"__morph_{ti}")
        if attr is not None and len(attr.data) == n_ev_verts:
            buf = np.empty(n_ev_verts * 3, dtype=np.float32)
            attr.data.foreach_get("vector", buf)
            ev_morph_vecs.append(buf.reshape((n_ev_verts, 3)))
        else:
            ev_morph_vecs.append(np.zeros((n_ev_verts, 3), dtype=np.float32))

    vg_joint_map: dict[int, int] = {}
    for vg in eval_obj.vertex_groups:
        if vg.name.startswith("j_"):
            vg_joint_map[vg.index] = int(vg.name[2:])

    ev_uv_data = eval_mesh.uv_layers.active.data if eval_mesh.uv_layers.active else None
    ev_cnorms = eval_mesh.corner_normals
    ev_loops = eval_mesh.loops
    ev_verts = eval_mesh.vertices

    prims_out = []
    new_tris_total = 0
    per_prim_tris = {pi: [] for pi in dec_prims}
    for ltri in eval_mesh.loop_triangles:
        pm = int(ltri.material_index)
        if pm in per_prim_tris:
            per_prim_tris[pm].append(ltri)

    for pi in range(n_prims):
        if pi in preserved_prim_infos:
            info = preserved_prim_infos[pi]
            new_tris_total += info["tris"]
            prims_out.append(info)
            continue
        mc = prim_morph_counts[pi] if pi < len(prim_morph_counts) else 0
        lt_list = per_prim_tris[pi]
        out_map: dict[tuple, int] = {}
        o_pos: list[list[float]] = []
        o_norm: list[list[float]] = []
        o_uv: list[list[float]] = []
        o_j: list[list[int]] = []
        o_w: list[list[float]] = []
        o_morphs: list[list[list[float]]] = [[] for _ in range(mc)]
        o_idx: list[int] = []

        for ltri in lt_list:
            for li in ltri.loops:
                vi = int(ev_loops[li].vertex_index)
                v = ev_verts[vi]
                px, py, pz = float(v.co.x), float(v.co.y), float(v.co.z)
                nvec = ev_cnorms[li].vector
                nx, ny, nz = float(nvec.x), float(nvec.y), float(nvec.z)
                nl = (nx * nx + ny * ny + nz * nz) ** 0.5
                if nl > 1e-8:
                    nx /= nl; ny /= nl; nz /= nl
                else:
                    nx, ny, nz = 0.0, 1.0, 0.0
                if ev_uv_data is not None:
                    uv_c = ev_uv_data[li].uv
                    uu, vv = float(uv_c[0]), float(uv_c[1])
                else:
                    uu, vv = 0.0, 0.0

                key = (vi, round(uu * 1000.0), round(vv * 1000.0), round(nx * 64.0), round(ny * 64.0), round(nz * 64.0))
                oi = out_map.get(key)
                if oi is None:
                    oi = len(o_pos)
                    out_map[key] = oi
                    o_pos.append([px, py, pz])
                    o_norm.append([nx, ny, nz])
                    o_uv.append([uu, vv])
                    for ti in range(mc):
                        mv = ev_morph_vecs[ti][vi]
                        o_morphs[ti].append([float(mv[0]), float(mv[1]), float(mv[2])])
                    if skinned:
                        pairs = []
                        for g in v.groups:
                            ji = vg_joint_map.get(g.group)
                            if ji is not None and g.weight > 1e-5:
                                pairs.append((ji, float(g.weight)))
                        pairs.sort(key=lambda x: -x[1])
                        pairs = pairs[:4]
                        tot = sum(w for _, w in pairs)
                        jj = [0, 0, 0, 0]
                        ww = [0.0, 0.0, 0.0, 0.0]
                        if tot > 1e-8:
                            for k, (ji, wv) in enumerate(pairs):
                                jj[k] = max(0, ji)
                                ww[k] = wv / tot
                        else:
                            ww[0] = 1.0
                        o_j.append(jj)
                        o_w.append(ww)
                o_idx.append(oi)

        tri_cnt = len(o_idx) // 3
        new_tris_total += tri_cnt
        out_arrays[f"m{mi}_p{pi}_pos"] = np.asarray(o_pos, dtype="<f4")
        out_arrays[f"m{mi}_p{pi}_norm"] = np.asarray(o_norm, dtype="<f4")
        out_arrays[f"m{mi}_p{pi}_uv"] = np.asarray(o_uv, dtype="<f4")
        idx_dtype = "<u2" if len(o_pos) < 65536 else "<u4"
        out_arrays[f"m{mi}_p{pi}_idx"] = np.asarray(o_idx, dtype=idx_dtype)
        if skinned:
            out_arrays[f"m{mi}_p{pi}_j"] = np.asarray(o_j, dtype="<u2")
            out_arrays[f"m{mi}_p{pi}_w"] = np.asarray(o_w, dtype="<f4")
        morph_stats = []
        for ti in range(mc):
            m_arr = np.asarray(o_morphs[ti], dtype="<f4")
            out_arrays[f"m{mi}_p{pi}_t{ti}_pos"] = m_arr
            nz = int((np.linalg.norm(m_arr, axis=1) > 1e-6).sum()) if len(m_arr) else 0
            mx = float(np.linalg.norm(m_arr, axis=1).max()) if len(m_arr) else 0.0
            morph_stats.append({"target": ti, "nonzero_verts": nz, "max_delta": round(mx, 6)})
        prims_out.append({
            "prim_index": pi,
            "verts": len(o_pos),
            "tris": tri_cnt,
            "idx_component_type": 5123 if idx_dtype == "<u2" else 5125,
            "morph_targets": mc,
            "morph_stats": morph_stats,
        })

    eval_obj.to_mesh_clear()
    bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.meshes.remove(mesh, do_unlink=True)
    for pi in range(n_prims):
        mat = bpy.data.materials.get(f"slot_{mi}_{pi}")
        if mat:
            bpy.data.materials.remove(mat, do_unlink=True)

    return {
        "mesh_index": mi,
        "name": name,
        "ratio_requested": ratio,
        "orig_tris": orig_tris,
        "welded_verts": len(new_verts),
        "protected_verts": prot_count,
        "morph_locked_verts": morph_locked_count,
        "new_tris": new_tris_total,
        "reduction_pct": round((1.0 - new_tris_total / max(1, orig_tris)) * 100.0, 2),
        "prims": prims_out,
    }


def main() -> int:
    args = _args_after_dash()
    if len(args) < 4:
        print("Usage: blender_decimate_lote2.py -- in.json in.npz out.json out.npz")
        return 1
    in_json, in_npz, out_json, out_npz = [Path(a) for a in args[:4]]
    t0 = time.time()
    spec = json.loads(in_json.read_text(encoding="utf-8"))
    npz_in = np.load(str(in_npz))

    bpy.ops.wm.read_factory_settings(use_empty=True)
    out_arrays: dict = {}
    results = []
    for job in spec.get("jobs", []):
        results.append(decimate_job(job, npz_in, out_arrays))

    np.savez(str(out_npz), **out_arrays)
    out_json.write_text(json.dumps({
        "ok": True,
        "elapsed_s": round(time.time() - t0, 2),
        "results": results,
    }, indent=2, ensure_ascii=False), encoding="utf-8")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
