import UnityPy,re,json,argparse,os,subprocess
import numpy as np
from UnityPy.helpers.MeshHelper import MeshHandler
from PIL import Image
from pathlib import Path
project=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser(description='Extrair uma miniatura do cache privado do TTS')
parser.add_argument('--nome',default='Agnes Baker')
parser.add_argument('--id',default='agnes-baker')
parser.add_argument('--blender',default=r'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe')
args=parser.parse_args()
assert re.fullmatch('[a-z0-9-]+',args.id)
out=project/'artifacts'/('modelo-'+args.id)
out.mkdir(parents=True,exist_ok=True)
root=Path(os.getenv('AH_TTS',project.parent/'My Games/Tabletop Simulator'))
s=json.loads(next((root/'Saves/AH BR com IA/Release').glob('*1.1 v8.json')).read_text(encoding='utf-8-sig'))
def walk(x):
 if isinstance(x,dict):
  if x.get('CustomAssetbundle'):yield x
  for v in x.values():yield from walk(v)
 if isinstance(x,list):
  for v in x:yield from walk(v)
b=next(x for x in walk(s) if x.get('Nickname')==args.nome)
file=root/'Mods/Assetbundles'/(re.sub('[^a-zA-Z0-9]','',b['CustomAssetbundle']['AssetbundleURL'])+'.unity3d')
env=UnityPy.load(str(file))

data={'meshes':[],'bones':[],'clips':[]}
def texture(tex,normal=False):
    image=tex.image.convert('RGBA')
    if normal:
        # DXT5nm do Unity guarda o componente X no canal alfa.
        pixels=np.asarray(image,dtype=np.float32)/255.
        x,y=pixels[...,0]*pixels[...,3],pixels[...,1]
        z=np.sqrt(np.maximum(0,1-(2*x-1)**2-(2*y-1)**2))
        image=Image.fromarray(np.rint(np.stack([x,y,z*.5+.5],axis=2)*255).astype('uint8'))
    elif image.getextrema()[3][0]==255:
        image=image.convert('RGB')
    name=str(tex.m_Name)
    if not re.fullmatch(r'[a-zA-Z0-9_. -]+',name):raise ValueError('Nome de textura inesperado')
    image.save(out/(name+'.png'),optimize=True)
    return name+'.png'
def coords(v,scale=100):
    return [-v[0]*scale,-v[2]*scale,v[1]*scale]
for obj in env.objects:
    if obj.type.name=='AnimationClip':
        a=obj.read()
        data['clips'].append({'name':a.m_Name,'bindings':len(a.m_ClipBindingConstant.genericBindings),'types':sorted(set(x.customType for x in a.m_ClipBindingConstant.genericBindings))})
    if obj.type.name!='SkinnedMeshRenderer':continue
    r=obj.read();mesh=r.m_Mesh.read();h=MeshHandler(mesh);h.process()
    if len(r.m_Materials)!=1:raise ValueError('Separar submalhas com materiais distintos antes de exportar')
    names=[b.read().m_GameObject.read().m_Name for b in r.m_Bones]
    index={b.path_id:i for i,b in enumerate(r.m_Bones)}
    if not data['bones']:
        for i,bone in enumerate(r.m_Bones):
            mat=mesh.m_BindPose[i]
            point=np.linalg.inv([[getattr(mat,'e%d%d'%(j,k)) for k in range(4)] for j in range(4)])[:3,3]
            data['bones'].append(dict(name=names[i],parent=index.get(bone.read().m_Father.path_id),head=coords(point)))
    if set(names)!=set(b['name'] for b in data['bones']):raise ValueError('Esqueletos incompatíveis')
    mat=r.m_Materials[0].read()
    textures={k:texture(v.m_Texture.read(),k=='_BumpMap') for k,v in mat.m_SavedProperties.m_TexEnvs if k in ['_MainTex','_BumpMap'] and v.m_Texture.path_id}
    vertices=[coords(v) for v in h.m_Vertices]
    triangles=[list(reversed(t)) for sub in h.get_triangles() for t in sub]
    weights=[[(names[j],w) for j,w in zip(ids,ws) if w>0] for ids,ws in zip(h.m_BoneIndices,h.m_BoneWeights)]
    data['meshes'].append(dict(name=mesh.m_Name,material=mat.m_Name,textures=textures,
        vertices=vertices,triangles=triangles,normals=[coords(v,1) for v in h.m_Normals],uv=h.m_UV0,weights=weights))
if not data['meshes']:raise ValueError('Nenhuma malha com esqueleto no bundle')
print(len(data['bones']),'ossos',sum(len(m['triangles']) for m in data['meshes']),'triângulos',data['clips'],flush=True)
manifest=out/'mesh.json'
manifest.write_text(json.dumps(data,ensure_ascii=False),encoding='utf8')
dst=project/'private/art'/(args.id+'.glb')
subprocess.run([args.blender,'--background','--factory-startup','--python-exit-code','1','--python',str(project/'tools/glb.py'),'--',str(manifest),str(dst)],check=True)
