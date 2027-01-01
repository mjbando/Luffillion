"""The small Celestial Lucy, cut from the big one: run after strip.py. python3 scripts/art/lucy/small.py"""
import sys; sys.path[:0]=["scripts/art/lucy"]; import re,json
from strip import *
hx=lambda h:tuple(int(h.lstrip('#')[i:i+2],16) for i in (0,2,4))
src=F[0]; ink=INK
def small():
    ys,xs=np.where(src[...,3]>0); a=src[ys.min():ys.max()+1,xs.min():xs.max()+1]; h,w=a.shape[:2]; TW,TH=34,31; o=np.zeros((TH,TW,4),np.uint8)
    for y in range(TH):
        for x in range(TW):
            y0,y1=y*h/TH,(y+1)*h/TH; x0,x1=x*w/TW,(x+1)*w/TW; c={}
            for yy in range(int(y0),min(h,int(np.ceil(y1)))):
                for xx in range(int(x0),min(w,int(np.ceil(x1)))):
                    q=a[yy,xx]; k=tuple(int(v) for v in q) if q[3] else None; g=(min(yy+1,y1)-max(yy,y0))*(min(xx+1,x1)-max(xx,x0)); c[k]=c.get(k,0)+g*(.6 if k and k[:3]==ink else 1)
            if c.get(None,0)>(y1-y0)*(x1-x0)*.5: continue
            c.pop(None,None); o[y,x]=max(c,key=c.get)
    return o
o=small()
S0=np.zeros((32,34,4),np.uint8); S0[1:]=o
S0[10,20:25]=[(251,239,224,255),INK+(255,),(251,239,224,255),INK+(255,),(251,239,224,255)]; S0[11,20:25]=(252,182,137,255) # his eyes, too small to survive the cut
def stride(side):
    b=np.zeros_like(S0); cut=27; b[0:cut-1]=S0[1:cut]; b[cut-1]=S0[cut-1]; b[cut:]=S0[cut:]; x0,x1=(9,18) if side else (18,30); f=S0[cut:,x0:x1].copy(); b[cut-1:-1,x0:x1]=np.where(f[...,3:]>0,f,b[cut-1:-1,x0:x1]); b[-1,x0:x1]=0; return b
FR=[S0,stride(0),stride(1)]; KEYS=[c for c in map(chr,range(0x21,0x7f)) if c not in '.\\"|`$']
def enc(L):
    al=np.concatenate([a.reshape(-1,4) for a in L]); cs=sorted({tuple(int(v) for v in q[:3]) for q in al[al[:,3]>0]},key=lambda c:-sum(c)); k=dict(zip(cs,KEYS)); assert len(cs)<=len(KEYS)
    return {k[c]:'#%02x%02x%02x'%c for c in cs},['|'.join(''.join(k[tuple(int(v) for v in q[:3])] if q[3] else '.' for q in r) for r in a) for a in L]
p,f=enc(FR); ys,xs=np.where(src[...,3]>0); big=src[ys.min():ys.max()+1,xs.min():xs.max()+1]; hp,hr=enc([big])
art='"celestial-lucy":'+json.dumps({"w":34,"h":32,"p":p,"f":f,"hd":{"w":big.shape[1],"h":big.shape[0],"p":hp,"r":hr[0]}},separators=(',',':'))
t=open('src/components/pixel/season2-sprites.ts').read(); t=re.sub(r'"celestial-lucy":\{.*?\}\},\n',lambda m:art+',\n',t,count=1,flags=re.S); open('src/components/pixel/season2-sprites.ts','w').write(t)
W=sum(i.shape[1]+3 for i in FR); O=Image.new('RGBA',(W,32),(60,56,90,255)); x=0
for i in FR: O.alpha_composite(Image.fromarray(i),(x,0)); x+=37


