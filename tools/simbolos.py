"""Localiza os pictogramas impressos sem depender de caracteres inventados pelo OCR."""
from concurrent.futures import ThreadPoolExecutor
import cv2 as cv
import numpy as np
from biblioteca import DIR, IMAGES, generated, read, save
cv.setNumThreads(1)
DEST=DIR/'simbolos'
SAMPLES={
    'Determinação':(966200,471,183,497,214),
    'Força':(966200,140,824,182,852),
    'Influência':(965100,581,789,634,817),
    'Conhecimento':(961000,118,237,155,264),
    'Observação':(965000,562,824,609,850),
}

def image(key,width):
    gray=cv.imdecode(np.fromfile(IMAGES/(key+'.png'),dtype=np.uint8),cv.IMREAD_GRAYSCALE)
    return cv.resize(gray,(width,round(width*gray.shape[0]/gray.shape[1])),interpolation=cv.INTER_AREA)

def patterns(cards):
    for skill,(n,x,y,r,b) in SAMPLES.items():
        im=image(cards[str(n)]['Face'],676)[y:b,x:r]
        for scale in [.63,.74,.85,.96,1.07,1.2,1.34,1.5]:
            yield skill,cv.resize(im,None,fx=scale*.60,fy=scale*.60,interpolation=cv.INTER_AREA)

def find(key,templates):
    dst=DEST/(key+'.json')
    if dst.exists():return
    im=image(key,406)
    hits=[]
    for skill,template in templates:
        h,w=template.shape
        res=cv.matchTemplate(im,template,cv.TM_CCOEFF_NORMED)
        ys,xs=np.where((res>=.75)&(cv.dilate(res,np.ones((7,7),np.uint8))==res))
        for y,x in zip(ys,xs):
            hits.append((round(float(res[y,x]),3),skill,int(x+w/2),int(y+h/2)))
    kept=[]
    for score,skill,x,y in sorted(hits,reverse=True):
        if any(abs(x-a)<14 and abs(y-b)<11 for a,b,*_ in kept):continue
        kept.append([x,y,skill,score])
    save(dst,sorted(kept,key=lambda r:(r[1],r[0])))

if __name__=='__main__':
    DEST.mkdir(exist_ok=True)
    data=read(generated('origens.json'))
    cards=data['cards']
    templates=list(patterns(cards))
    keys=list(dict.fromkeys(cards[str(row['tts'])]['Face'] for row in data['instances'] if row['notes'].startswith('viz_ui=')))
    keys.extend(k for k in data['faces'] if k not in keys)
    with ThreadPoolExecutor(3) as pool:
        for j,_ in enumerate(pool.map(lambda k:find(k,templates),keys)):
            if j%200==0:print(j,flush=True)
