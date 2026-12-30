"""Leitura complementar nativa em português. Preserva OCR e recortes anteriores."""
from biblioteca import DIR, IMAGES, ROOT, generated, read, save
import sys, gzip, threading
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
import numpy as np
import cv2
deps=ROOT.parent/'artifacts'
sys.path.insert(0,str(deps/'ocr-py'))
import tesserocr
local=threading.local()
dest=DIR/'tesseract'
data=deps/'ocr-py'/'4.0.0_best_int'

def run(key):
    out=dest/(key+'.json')
    if out.exists():return
    if not hasattr(local,'api'):
        local.api=tesserocr.PyTessBaseAPI(lang='por',path=str(data),psm=tesserocr.PSM.SINGLE_BLOCK)
    api=local.api
    with Image.open(IMAGES/(key+'.png')) as img:
        ratio=img.height/img.width
        w=770 if ratio>1 else 1550
        h=round(w*ratio)
        arr=np.asarray(img.convert('L').resize((w,h),Image.Resampling.LANCZOS))
        bw=cv2.adaptiveThreshold(arr,255,cv2.ADAPTIVE_THRESH_GAUSSIAN_C,cv2.THRESH_BINARY,39,19)
        edge=int(.033*w)
        bw[:,:edge]=255;bw[:,-edge:]=255
        api.SetImage(Image.fromarray(bw))
        api.Recognize()
        it=api.GetIterator()
        lines=[]
        level=tesserocr.RIL.TEXTLINE
        if it:
            for row in tesserocr.iterate_level(it,level):
                if row.Empty(level):continue
                bounds=row.BoundingBox(level)
                if not bounds:continue
                text=row.GetUTF8Text(level).strip()
                if text:lines.append([*[round(b*img.width/w) for b in bounds],text,round(row.Confidence(level))])
        save(out,dict(lines=lines))

if __name__=='__main__':
    data.mkdir(exist_ok=True)
    model=data/'por.traineddata'
    if not model.exists():
        src=deps/'ocr-local/node_modules/@tesseract.js-data/por'/data.name/'por.traineddata.gz'
        model.write_bytes(gzip.decompress(src.read_bytes()))
    dest.mkdir(exist_ok=True)
    cv2.setNumThreads(1)
    inv=read(generated('origens.json'))
    keys={}
    for check in [lambda r:r['parents'] and r['parents'][-1][0]=='74d3de',lambda r:r['notes'].startswith('viz_ui'),lambda r:True]:
        for r in inv['instances']:
            if check(r):
                for k in inv['cards'][str(r['tts'])].values():keys[k]=True
    with ThreadPoolExecutor(4) as pool:
        for n,_ in enumerate(pool.map(run,keys)):
            if n%100==0:print(n,flush=True)
