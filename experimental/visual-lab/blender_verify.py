"""Isolated Blender background verifier for lab GLB files. Never touches user scenes."""
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

if not bpy.app.background:
    raise RuntimeError("blender_verify.py must run in --background mode")

args = sys.argv[sys.argv.index("--") + 1:]
glb_path = Path(args[0]).resolve()
out_path = Path(args[1]).resolve()

# Guard: only write report inside visual-lab areas
out_norm = str(out_path).replace("\\", "/").lower()
if "/artifacts/visual-lab/" not in out_norm and "/private/visual-lab/" not in out_norm:
    raise PermissionError(f"Refusing report write outside visual-lab: {out_path}")

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(glb_path))

scene = bpy.context.scene
meshes = []
armatures = []
materials = set()
non_finite = False
min_v = Vector((1e12, 1e12, 1e12))
max_v = Vector((-1e12, -1e12, -1e12))
total_tris = 0

for obj in scene.objects:
    if obj.type == "MESH":
        me = obj.data
        me.calc_loop_triangles()
        tris = len(me.loop_triangles)
        total_tris += tris
        meshes.append({"name": obj.name, "verts": len(me.vertices), "tris": tris})
        for slot in obj.material_slots:
            if slot.material:
                materials.add(slot.material.name)
        for corner in obj.bound_box:
            wc = obj.matrix_world @ Vector(corner)
            if not all(math.isfinite(c) for c in wc):
                non_finite = True
            else:
                min_v.x = min(min_v.x, wc.x)
                min_v.y = min(min_v.y, wc.y)
                min_v.z = min(min_v.z, wc.z)
                max_v.x = max(max_v.x, wc.x)
                max_v.y = max(max_v.y, wc.y)
                max_v.z = max(max_v.z, wc.z)
    elif obj.type == "ARMATURE":
        armatures.append({"name": obj.name, "bones": len(obj.data.bones)})

actions = [a.name for a in bpy.data.actions]
report = {
    "ok": bool(meshes) and total_tris > 0 and not non_finite,
    "blender_version": bpy.app.version_string,
    "glb_bytes": glb_path.stat().st_size,
    "mesh_count": len(meshes),
    "total_tris": total_tris,
    "material_count": len(materials),
    "armatures": armatures,
    "action_count": len(actions),
    "actions": actions,
    "non_finite_bounds": non_finite,
    "bbox_min": [round(min_v.x, 4), round(min_v.y, 4), round(min_v.z, 4)] if meshes else None,
    "bbox_max": [round(max_v.x, 4), round(max_v.y, 4), round(max_v.z, 4)] if meshes else None,
    "height_z_blender": round(max_v.z - min_v.z, 4) if meshes else 0.0,
}

out_path.parent.mkdir(parents=True, exist_ok=True)
out_path.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
print("BLENDER_VERIFY", json.dumps({"ok": report["ok"], "tris": total_tris, "actions": len(actions), "h": report["height_z_blender"]}))
if not report["ok"]:
    raise SystemExit(1)
