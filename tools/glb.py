"""Executar apenas pelo Blender em segundo plano iniciado por miniatura.py."""
import json,sys,bpy,math
from pathlib import Path
from mathutils import Vector
if not bpy.app.background:raise RuntimeError('Use uma sessão isolada em segundo plano')
src,dst=map(Path,sys.argv[sys.argv.index('--')+1:])
data=json.loads(src.read_text(encoding='utf8'))
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
rig=bpy.data.armatures.new('Skeleton')
arm=bpy.data.objects.new(dst.stem,rig)
scene.collection.objects.link(arm)
bpy.context.view_layer.objects.active=arm
bpy.ops.object.mode_set(mode='EDIT')
bones=data['bones']
for i,b in enumerate(bones):
    x=rig.edit_bones.new(b['name'])
    x.head=Vector(b['head'])
    child=next((j for j in bones if j['parent']==i and (Vector(j['head'])-x.head).length>.001),None)
    x.tail=Vector(child['head']) if child else x.head+Vector((0,0,.012))
for b in bones:
    if b['parent'] is not None:rig.edit_bones[b['name']].parent=rig.edit_bones[bones[b['parent']]['name']]
bpy.ops.object.mode_set(mode='OBJECT')
def paint(m):
    mat=bpy.data.materials.new(m['material'])
    if not mat.node_tree:mat.use_nodes=True
    tree=mat.node_tree
    bsdf=tree.nodes.get('Principled BSDF')
    bsdf.inputs['Roughness'].default_value=.72
    for k,file in m['textures'].items():
        img=tree.nodes.new('ShaderNodeTexImage')
        img.image=bpy.data.images.load(str(src.parent/file))
        if k=='_MainTex':
            tree.links.new(img.outputs['Color'],bsdf.inputs['Base Color'])
            if img.image.channels==4 and img.image.depth==32:
                mask=tree.nodes.new('ShaderNodeMath');mask.operation='GREATER_THAN';mask.inputs[1].default_value=.5
                tree.links.new(img.outputs['Alpha'],mask.inputs[0]);tree.links.new(mask.outputs[0],bsdf.inputs['Alpha'])
        else:
            img.image.colorspace_settings.name='Non-Color'
            normal=tree.nodes.new('ShaderNodeNormalMap')
            tree.links.new(img.outputs['Color'],normal.inputs['Color']);tree.links.new(normal.outputs[0],bsdf.inputs['Normal'])
    return mat
for m in data['meshes']:
    mesh=bpy.data.meshes.new(m['name'])
    mesh.from_pydata(m['vertices'],[],m['triangles']);mesh.update()
    obj=bpy.data.objects.new(m['name'],mesh);scene.collection.objects.link(obj)
    uv=mesh.uv_layers.new(name='UVMap')
    for loop in mesh.loops:uv.data[loop.index].uv=m['uv'][loop.vertex_index][:2]
    mesh.shade_smooth();mesh.normals_split_custom_set_from_vertices(m['normals'])
    obj.data.materials.append(paint(m))
    obj.parent=arm
    mod=obj.modifiers.new('Armature','ARMATURE');mod.object=arm
    groups={b['name']:obj.vertex_groups.new(name=b['name']) for b in bones}
    for j,weights in enumerate(m['weights']):
        for name,w in weights:groups[name].add([j],w,'REPLACE')
# Os clipes do Avatar são músculos humanoides do Mecanim. Ciclo local alternativo.
scene.render.fps=24;scene.frame_start=1;scene.frame_end=97
for name,angle in [('mixamorig:Spine2',1.35),('mixamorig:Neck',-.85)]:
    bone=arm.pose.bones.get(name)
    if not bone:continue
    bone.rotation_mode='XYZ'
    for frame,amount in [(1,0),(45,1),(97,0)]:
        bone.rotation_euler.x=math.radians(angle*amount)
        bone.keyframe_insert('rotation_euler',frame=frame)
if arm.animation_data:arm.animation_data.action.name='Respiracao_local'
scene.frame_set(1)
bpy.ops.export_scene.gltf(filepath=str(dst),export_format='GLB',export_skins=True,export_animations=True,
    export_normals=True,export_yup=True,export_animation_mode='ACTIONS',export_force_sampling=False)
print('GLB',dst.stat().st_size,'bytes')
