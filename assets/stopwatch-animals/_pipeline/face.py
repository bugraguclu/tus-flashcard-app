import sys, json, glob, os, numpy as np
from PIL import Image
from scipy import ndimage
# usage: face.py [animal...]  writes face/<animal>.json: per version eyes (y, lx, rx, r), neck (y, w), head (top, w)
os.makedirs('face', exist_ok=True)
def lum(c): return 0.3*c[...,0]+0.59*c[...,1]+0.11*c[...,2]
ANIMALS=sys.argv[1:] or [os.path.basename(p)[:-5] for p in sorted(glob.glob('anchors/*.json'))]+['giraffe']
for A in ANIMALS:
    out={}
    for v in range(1,6):
        d='final_nohat' if os.path.exists(f'final_nohat/{A}-{v}-base.png') else 'final'
        F=np.asarray(Image.open(f'{d}/{A}-{v}-base.png').convert('RGBA')).astype(int)
        a=F[...,3]>128; H,W=a.shape
        ys,xs=np.where(a); y0,y1=ys.min(),ys.max()
        wid=np.array([a[y].sum() for y in range(H)])
        # body column centre from the lower half
        cx=float(np.median(xs[ys>(y0+y1)/2]))
        # neck: the narrowest row between 40% and 68% of the height (chin to shoulders)
        lo,hi=int(y0+(y1-y0)*0.40),int(y0+(y1-y0)*0.68)
        ny=lo+int(np.argmin(wid[lo:hi])); 
        # head width: widest row above the neck
        hy=y0+int(np.argmax(wid[y0:ny])); hw=int(wid[hy])
        # eyes: dark blobs inside the head, not touching the outside, between head top and the neck
        # skull top: the first row as wide as most of the head (ears are narrower)
        ht=y0
        while ht<hy and wid[ht]<hw*0.55: ht+=1
        dark=(lum(F[...,:3])<110)&a
        inside=ndimage.binary_erosion(a,iterations=6)
        lab,n=ndimage.label(dark&inside)
        cands=[]
        for j,sl in enumerate(ndimage.find_objects(lab),1):
            yy,xx=np.where(lab[sl]==j); cy=yy.mean()+sl[0].start; cxx=xx.mean()+sl[1].start; sz=len(yy)
            if ht+(ny-ht)*0.35<cy<ny-(ny-ht)*0.12 and 15<sz<900 and hw*0.1<abs(cxx-cx)<hw*0.36: cands.append((cy,cxx,sz,sl[1].stop-sl[1].start))
        best=None
        for i in range(len(cands)):
            for k in range(len(cands)):
                c1,c2=cands[i],cands[k]
                if c1[1]>=cx or c2[1]<=cx: continue
                sym=abs((cx-c1[1])-(c2[1]-cx))+abs(c1[0]-c2[0])*2+abs(c1[2]-c2[2])*0.05
                gap=c2[1]-c1[1]
                if gap<hw*0.2 or gap>hw*0.8: continue
                if best is None or sym<best[0]: best=(sym,c1,c2)
        if best and abs(best[1][0]-best[2][0])>12: best=None
        if best:
            _,l,r=best; eye={'y':round((l[0]+r[0])/2,1),'lx':round(l[1],1),'rx':round(r[1],1),'r':round(max(l[3],r[3])/2,1)}
        else:   # not found (eyes inside dark patches, or closed): where chibi eyes sit
            ey=ht+(ny-ht)*0.58; dx=hw*0.2; eye={'y':round(ey,1),'lx':round(cx-dx,1),'rx':round(cx+dx,1),'r':round(hw*0.05,1),'guess':True}
        out[v]={'cx':round(cx,1),'eye':eye,'neck':{'y':int(ny),'w':int(wid[ny])},'head':{'y':int(hy),'w':hw,'top':int(ht)}}
    json.dump(out,open(f'face/{A}.json','w'))
    print(A,{v:(o['eye'] is not None) for v,o in out.items()})

# second pass: keep only plausible pairs, and give every version its animal's typical eye placement where its own is doubtful
import statistics as st
allrel=[]
data={}
for A in ANIMALS:
    f=json.load(open(f'face/{A}.json')); data[A]=f
    for v,o in f.items():
        e=o['eye']; ht=o['head']['top']; ny=o['neck']['y']; hw=o['head']['w']
        if e.get('guess'): o['ok']=False; continue
        t=(e['y']-ht)/max(1,ny-ht); gap=(e['rx']-e['lx'])/hw; mid=((e['lx']+e['rx'])/2-o['cx'])/hw
        o['ok']=0.4<=t<=0.85 and 0.26<=gap<=0.6 and abs(mid)<0.07
        if o['ok']: o['rel']=(t,gap,e['r']/hw); allrel.append(o['rel'])
GAP_OVERRIDE={'monkey':0.3}   # its head width counts the big round ears
gmed=tuple(st.median(r[i] for r in allrel) for i in range(3))
for A,f in data.items():
    rels=[o['rel'] for o in f.values() if o.get('ok')]
    med=tuple(st.median(r[i] for r in rels) for i in range(3)) if rels else gmed
    for v,o in f.items():
        ht=o['head']['top']; ny=o['neck']['y']; hw=o['head']['w']
        t,gap,r=o['rel'] if o.get('ok') and abs(o['rel'][0]-med[0])<0.08 else med
        gap=GAP_OVERRIDE.get(A,gap)
        o['eye']={'y':round(ht+t*(ny-ht),1),'lx':round(o['cx']-gap*hw/2,1),'rx':round(o['cx']+gap*hw/2,1),'r':round(r*hw,1)}
        o.pop('ok',None); o.pop('rel',None)
    json.dump(f,open(f'face/{A}.json','w'))
print('global',gmed)
