"""Amostragem offline no editor instalado. O projeto Unity é descartável."""
from pathlib import Path
import os,sys,subprocess,shutil,json,re
root=Path(__file__).resolve().parents[1]
tts=Path(os.getenv('AH_TTS',root.parent/'My Games/Tabletop Simulator'))
def walk(x):
    if isinstance(x,dict):
        if x.get('CustomAssetbundle'):yield x
        for v in x.values():yield from walk(v)
    if isinstance(x,list):
        for v in x:yield from walk(v)
save=json.loads(next((tts/'Saves/AH BR com IA/Release').glob('*1.1 v8.json')).read_text(encoding='utf-8-sig'))
target=next(o for o in walk(save) if o.get('Nickname')==(sys.argv[1] if len(sys.argv)>1 else 'Agnes Baker'))
bundle=tts/'Mods/Assetbundles'/(re.sub('[^a-zA-Z0-9]','',target['CustomAssetbundle']['AssetbundleURL'])+'.unity3d')
assert bundle.is_file()
folder=root/'artifacts'/'unity-clips'
project=folder/'Avatar'
for sub in ('Assets/Editor','Packages','ProjectSettings'):(project/sub).mkdir(exist_ok=True,parents=True)
(folder/'source.txt').write_text(str(bundle),encoding='utf8')
(project/'Packages/manifest.json').write_text(json.dumps({'dependencies':{'com.unity.modules.animation':'1.0.0','com.unity.modules.assetbundle':'1.0.0'}}))
shutil.copyfile(root/'tools/SampleAvatar.cs',project/'Assets/Editor/SampleAvatar.cs')
unity=os.getenv('AH_UNITY','C:/Program Files/Unity/Hub/Editor/6000.3.10f1/Editor/Unity.exe')
subprocess.run([unity,'-batchmode','-quit','-nographics','-projectPath',str(project),'-executeMethod','SampleAvatar.Run','-logFile',str(folder/'unity.log')],env=dict(os.environ,AH_CLIP_DIR=str(folder)),check=True)
