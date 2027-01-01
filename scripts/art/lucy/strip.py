"""Celestial Lucy, cut from the owner's own picture of him and set moving: 32 frames of his cape, crest and sash, then the glow and the lightning round his fist."""
import numpy as np, math, random, hashlib, glob, os, sys
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_cdt as D, distance_transform_edt as EDT
HERE=os.path.dirname(os.path.abspath(__file__)); im=np.load(HERE+'/im.npy'); ARM=np.load(HERE+'/arm.npy'); G=im.shape; INK=(18,8,20); OX,OY=-1,-10 # where the picture's first cell lands on his 104 by 92 sheet
on=im[...,3]>0; yy,xx=np.mgrid[0:G[0],0:G[1]]
CAPE=on&(xx<46)&(yy>33)&(yy<85)&~((xx>42)&(yy>50))&~ARM&~((xx>40)&(yy>70)); CAPE&=~((xx>44)&(yy<47)); arm=np.where((ARM&on)[...,None],im,0).astype(np.uint8)
# what the arm hides
back=np.where(CAPE[...,None],im,0).astype(np.uint8); hole=ARM&(xx<46)&(yy<82)&on; red=CAPE&(im[...,0]>40)&(im[...,0]<110)&(xx>22)&(yy>52); _,ix=EDT(~red,return_indices=True); back[hole]=im[ix[0][hole],ix[1][hole]]
CREST=on&(yy<25)&(xx>49)&(xx<67); SASH=on&(xx>67)&(yy>61)&(yy<81)&((im[...,0]>170)&(im[...,1]>90)|(im[...,:3].max(2)<50))&~((xx<71)&(yy>74)); body=np.where((on&~CAPE&~CREST&~SASH&~(ARM))[...,None],im,0).astype(np.uint8)
def over(o,a,x=0,y=0):
    for Y,X in zip(*np.where(a[...,3]>0)):
        if 0<=Y+y<o.shape[0] and 0<=X+x<o.shape[1]: o[Y+y,X+x]=a[Y,X]
def pose(i):
    T=i/32*math.tau; bob=1 if 7<=i<=21 else 0; o=np.zeros(G,np.uint8)
    for x in range(0,47): # the wind runs out along the cape
        d=(46-x)/44; s=round(2.7*d*math.sin(T*2+d*4.6)+1.1*d*math.sin(T+d*2)); c=back[:,x]; r=np.roll(c,s,0); k=r[:,3]>0; o[k,x]=r[k]
    for x in range(67,G[1]): d=(x-66)/20; s=round(2.2*d*math.sin(T*2-d*3.4)); c=np.where(SASH[:,x,None],im[:,x],0); r=np.roll(c,s,0); k=r[:,3]>0; o[k,x]=r[k]
    for y in range(0,25): d=(25-y)/15; s=round(1.5*d*math.sin(T*2-d*2.2)); c=np.where(CREST[y,:,None],im[y],0); r=np.roll(c,s,0); k=r[:,3]>0; o[y,k]=r[k]
    over(o,body); over(o,arm)
    if bob: t=o.copy(); t[1:83]=o[:82]; t[83:]=o[83:]; t[0]=0; o=t
    f=np.zeros((92,104,4),np.uint8)
    for Y in range(92):
        for X in range(104):
            y,x=Y-OY-0,X-OX
            if 0<=y<G[0] and 0<=x<G[1]: f[Y,X]=o[y,x]
    return f
F=[pose(i) for i in range(32)]
def haki():
    R=random.Random(7); S=np.zeros((109,126*32,4),np.uint8); al=[0,255,255,220,150,88,48,28,20,14,11,10]; col=[None,(255,226,120),(255,168,48),(244,92,24)]; rng=np.random.default_rng(3); noise=rng.random((109,126)); em=[]
    for i in range(32):
        m=np.zeros((109,126),bool); m[11:103,11:115]=F[i][...,3]>0; d=D(~m,'taxicab'); C=np.zeros((109,126,4),np.uint8)
        for r in range(1,12):
            q=d==r
            if r>=8: q&=((noise+i/32)%1)<[.76,.5,.3,.12][r-8]
            C[q]=col[min(r,3)]+(al[r],)
        if not em: # gold dust, lifting off him
            for _ in range(26): em.append((R.randrange(6,120),R.randrange(20,100),R.random(),R.choice([1,1,2])))
        for x,y,p,z in em:
            t=(i/32+p)%1; Y=round(y-26*t); X=round(x+2*math.sin(t*6+p*9)); a=int(255*math.sin(math.pi*t)**.7)
            if 2<Y<106 and not m[Y-1:Y+z+1,X-1:X+z+1].any(): C[Y:Y+z,X:X+z]=(255,226,120,a)
        S[:,i*126:i*126+126]=C
    return S
def shard(C,pts,a=255):
    """One bolt of it, as he drew them: black, jagged, edged in red."""
    I=Image.new('L',(126,109)); ImageDraw.Draw(I).polygon([tuple(map(round,p)) for p in pts],fill=255); m=np.array(I)>0; g=m.copy(); g[1:]|=m[:-1]; g[:-1]|=m[1:]; g[:,1:]|=m[:,:-1]; g[:,:-1]|=m[:,1:]; C[g&~m]=(255,40,44,a); C[m]=(24,4,12,a)
def smooth(ph,sd): # noise that flows upwards and comes back round after 64 frames
    g=np.random.default_rng(sd).random((16,26)); Y,X=np.mgrid[0:109,0:126]; u=(Y/5.+ph*16)%16; v=X/5.; a,b=u.astype(int),v.astype(int); fu,fv=u-a,v-b; fu=fu*fu*(3-2*fu); fv=fv*fv*(3-2*fv); A=(a+1)%16; B=np.minimum(b+1,25); return (g[a,b]*(1-fv)+g[a,B]*fv)*(1-fu)+(g[A,b]*(1-fv)+g[A,B]*fv)*fu
def coat(C,f,o): # the Haki itself: black fire climbing off his arm, red at the rim, and a light that runs down the iron
    m=np.zeros((109,126),bool); ys,xs=np.where(ARM&on); ys=ys+11+OY+o; xs=xs+11+OX; m[ys,xs]=True; d=EDT(~m); up=np.zeros((109,126)); Y,X=np.mgrid[0:109,0:126]; cy=np.full(126,999.); 
    for x in range(126):
        q=np.where(m[:,x])[0]
        if len(q): cy[x]=q.min()
    n=smooth(f/64,5)*.65+smooth((f*2%64)/64,9)*.35; low=np.clip((Y-50)/34,0,1); side=.62; R=1.3+5.2*n**1.8*(.5+.6*low)*np.where(Y<=np.minimum(cy,200)+4,1.25,.8)*side; near=m.copy(); flame=(~m)&(d<R); core=(~m)&(d<R-1.5); C[flame]=(226,34,50,225); C[core]=(22,4,16,235); C[(~m)&(d<1.1)]=(236,46,58,255)
    t=((f%32)/32)*1.7-.25; k=(Y-ys.min())/(ys.max()-ys.min()); g=m&(np.abs(k-t+(X-xs.mean())*.012)<.055); C[g]=(255,170,190,190); g=m&(np.abs(k-t+(X-xs.mean())*.012)<.02); C[g]=(255,244,246,235)
def sign():
    """Bolts all the way round the arm, evenly: each starts at the arm's own edge and points straight away from it, so the whole thing is centred on him."""
    S=np.zeros((109,126*64,4),np.uint8); ys,xs=np.where(ARM); P=np.stack([xs,ys],1).astype(float); c=(P.min(0)+P.max(0))/2; ax=np.linalg.svd(P-P.mean(0))[2][0]; ax=ax if ax[1]>0 else -ax; side=np.array([-ax[1],ax[0]]); al=(P-c)@ax; ac=(P-c)@side; ha,hb=(al.max()-al.min())/2,(ac.max()-ac.min())/2; c=c+ax*(al.max()+al.min())/2+side*(ac.max()+ac.min())/2
    R=random.Random(12); K=8
    for f in range(64):
        C=np.zeros((109,126,4),np.uint8); o=1 if 7<=f%32<=21 else 0; coat(C,f,o)
        for k in range(K):
            ph=(f+(k*3%K)*4)%32 # never two neighbours at once
            if ph>7: continue
            t=(k+.5)/K*math.tau; e=c+ax*math.cos(t)*ha+side*math.sin(t)*hb; u=ax*math.cos(t)*hb+side*math.sin(t)*ha; u=u/np.hypot(*u); q=R.uniform(-.1,.1); u=np.array([u[0]*math.cos(q)-u[1]*math.sin(q),u[0]*math.sin(q)+u[1]*math.cos(q)]); v=(-u[1],u[0]); r0=2+(.2 if u[0]>.3 else .45)*ph; L2=(4.5 if u[0]>.3 else 5.5 if u[1]>.8 else 8)*(.7 if ph<2 else 1); w=(1.5 if u[0]>.3 else 1.7) if ph<6 else 1.1
            if u[0]>.3: continue # never across his body: there the glow alone goes round the arm
            at=lambda a,b:(11+OX+e[0]+u[0]*a+v[0]*b,11+OY+o+e[1]+u[1]*a+v[1]*b)
            shard(C,[at(r0,0),at(r0+L2*.3,-w),at(r0+L2*.36,-w*.2),at(r0+L2*.66,-w*.9),at(r0+L2,w*.4),at(r0+L2*.58,w*.7),at(r0+L2*.52,w*.1),at(r0+L2*.24,w)],255 if ph<6 else 150)
        S[:,f*126:f*126+126]=C
    return S
H,S=haki(),sign(); B=np.concatenate(F,1)
def sheet(name,fr):
    O=Image.new('RGBA',(126*5,109*2),(28,24,52,255))
    for j,f in enumerate(fr):
        L=Image.new('RGBA',(126,109)); i=f%32; L.alpha_composite(Image.fromarray(H[:,i*126:i*126+126].copy())); L.alpha_composite(Image.fromarray(F[i]),(11,11)); L.alpha_composite(Image.fromarray(S[:,f*126:f*126+126].copy())); O.alpha_composite(L,(j%5*126,j//5*109))
    O.resize((1890,654),0).save(name)
if __name__=='__main__':
    OUT=sys.argv[1]; sheet(OUT+'/sheet.png',[0,4,9,15,20,27,34,38,46,55])
    for g in glob.glob(OUT+'/*-lucy-*'): os.remove(g)
    for n,a,ext in (('c-lucy',B,'png'),('haki-lucy',H,'webp'),('sign-lucy',S,'webp')):
        p=f'{OUT}/t.{ext}'; Image.fromarray(a).save(p,**({'lossless':True,'quality':100,'method':6} if ext=='webp' else {'optimize':True})); h=hashlib.md5(open(p,'rb').read()).hexdigest()[:8]; os.rename(p,f'{OUT}/{n}-{h}.{ext}'); print(n,h)
