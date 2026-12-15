"""Acrescentar ao GLB as poses do Avatar amostradas por SampleAvatar.cs."""
import json, struct, sys
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation
base=Path(__file__).resolve().parents[1]
key=sys.argv[1] if len(sys.argv)>1 else 'agnes-baker'
assert key.replace('-','').isalnum()
folder=base/'private/art'
with (folder/(key+'.glb')).open('rb') as f:
    magic,version,total=struct.unpack('<4sII',f.read(12))
    assert magic==b'glTF' and version==2
    size,kind=struct.unpack('<I4s',f.read(8))
    doc=json.loads(f.read(size))
    size,kind=struct.unpack('<I4s',f.read(8))
    buf=bytearray(f.read(size))
skin=doc['skins'][0]
joints=skin['joints']
nodes=doc['nodes']
accessor=doc['accessors'][skin['inverseBindMatrices']]
offset=doc['bufferViews'][accessor['bufferView']].get('byteOffset',0)+accessor.get('byteOffset',0)
rest=np.linalg.inv(np.frombuffer(buf,'<f4',len(joints)*16,offset).reshape(-1,4,4).transpose(0,2,1).astype(float))
parents={child:j for j,node in enumerate(joints) for child in nodes[node].get('children',[])}
def stream(data,kind):
    data=np.array(data,dtype='<f4')
    assert np.isfinite(data).all()
    doc['bufferViews'].append(dict(buffer=0,byteOffset=len(buf),byteLength=data.nbytes))
    buf.extend(data.tobytes())
    info=dict(bufferView=len(doc['bufferViews'])-1,count=len(data),componentType=5126,type=kind)
    if kind=='SCALAR':info.update(min=[float(min(data))],max=[float(max(data))])
    doc['accessors'].append(info)
    return len(doc['accessors'])-1
def read(fmt):return struct.unpack(fmt,file.read(struct.calcsize(fmt)))[0]
def string():
    n=read('B')
    assert n<128
    return file.read(n).decode('utf8')
# Mesmo espelhamento de X e escala empregados no importador e na saída Y-up do Blender.
basis=np.diag([-100.,100.,100.,1.])
with (base/'artifacts/unity-clips/motions.bin').open('rb') as file:
    names=[string() for _ in range(read('<i'))]
    order=[names.index(nodes[node]['name']) for node in joints]
    assert len(set(order))==len(names)==len(joints)
    for _ in range(read('<i')):
        name,count,duration=string(),read('<i'),read('<f')
        poses=np.frombuffer(file.read(count*len(names)*48),'<f4').reshape(count,len(names),3,4)
        matrices=np.tile(np.eye(4),(count,len(names),1,1))
        matrices[:,:,:3]=poses[:,order]
        world=basis@matrices@np.linalg.inv(basis)@rest
        local=world.copy()
        for j,node in enumerate(joints):
            if node in parents:local[:,j]=np.linalg.inv(world[:,parents[node]])@world[:,j]
        scale=np.linalg.norm(local[:,:,:3,:3],axis=2)
        print(name,count,round(duration,3),'delta',round(float(np.max(abs(world-world[0]))),4),'raiz',np.round(world[0,0,:3,3],3),'escala',round(float(scale.min()),4),round(float(scale.max()),4))
        if name!='delayed' and np.max(abs(world-world[0]))<.001:raise ValueError('Clipe imóvel')
        assert np.max(abs(scale-1))<.02 and duration>0
        clip=dict(name=name,channels=[],samplers=[])
        times=stream(np.linspace(0,duration,count),'SCALAR')
        def channel(path,x):
            if np.max(abs(x-x[0]))<1e-5:
                if np.max(abs(x[0]-nodes[node].get(path,[0,0,0] if path=='translation' else [0,0,0,1])))<1e-5:return
                x=x[[0,-1]]
            clip['channels'].append(dict(sampler=len(clip['samplers']),target=dict(node=node,path=path)))
            clip['samplers'].append(dict(input=times if len(x)==count else stream([0,duration],'SCALAR'),output=stream(x,'VEC4' if path=='rotation' else 'VEC3'),interpolation='LINEAR'))
        for j,node in enumerate(joints):
            q=Rotation.from_matrix(local[:,j,:3,:3]).as_quat()
            q[1:]*=np.cumprod(np.where((q[:-1]*q[1:]).sum(axis=1)<0,-1,1))[:,None]
            channel('rotation',q)
            channel('translation',local[:,j,:3,3])
        doc['animations'].append(clip)
    assert not file.read(1)
doc['buffers'][0]['byteLength']=len(buf)
body=json.dumps(doc,separators=(',',':')).encode('utf8')
body+=b' '*(-len(body)%4)
out=folder/(key+'-anim.glb')
out.write_bytes(struct.pack('<4sIII4s',magic,version,28+len(body)+len(buf),len(body),b'JSON')+body+struct.pack('<I4s',len(buf),b'BIN\0')+buf)
print(out.name,out.stat().st_size)
