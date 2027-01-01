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
HOT,CORAL,CRIMSON,CHAR=(255,62,64),(255,30,44),(226,40,48),(18,2,10)
def crack(r,x,y,a,l,fork=.42,turn=.75):
    """One thin crack of lightning: a list of (x, y, how far along), one pixel wide, with finer ones splitting off it."""
    P=[]; n=0.; a0=a
    while n<l:
        st=r.uniform(2.2,4.6); a=a0+r.choice((-1,1))*r.uniform(.25,turn); k=int(st*2)
        for i in range(k): P.append((x+math.cos(a)*st*i/k,y+math.sin(a)*st*i/k,(n+st*i/k)/l))
        x+=math.cos(a)*st; y+=math.sin(a)*st; n+=st
        if n<l*.8 and r.random()<fork: P+=[(X_,Y_,n/l+(1-n/l)*u) for X_,Y_,u in crack(r,x,y,a0+r.choice((-1,1))*r.uniform(.6,1.1),(l-n)*.62,0,turn)]
    return P
def sign():
    """His Haki, and it is plain that it comes from the hand: the fist burns red, and every thin bolt starts at it, runs outward, holds, and is drawn back in."""
    S=np.zeros((109,126*64,4),np.uint8); ys,xs=np.where(ARM); cut=ys.min()+(ys.max()-ys.min())*.52; HAND=ARM&(yy>=cut); hy,hx=np.where(HAND); cx,cy=hx.mean(),hy.mean(); Y,X=np.mgrid[0:109,0:126]
    FAN=(2.25,3.65,2.75,4.05,2.45,3.4,2.0,3.85) # one low, one high, so two at once never cross
    for f in range(64):
        C=np.zeros((109,126,4),np.uint8); o=1 if 7<=f%32<=21 else 0; m=np.zeros((109,126),bool); m[ys+11+OY+o,xs+11+OX]=True; h=np.zeros((109,126),bool); h[hy+11+OY+o,hx+11+OX]=True; d=EDT(~h); fx,fy=cx+11+OX,cy+11+OY+o
        def px(x,y,col,al=255,over=True):
            x,y=int(round(x)),int(round(y))
            if 0<=x<126 and 0<=y<109 and (over or C[y,x,3]<al): C[y,x]=col+(al,)
        beat=.5+.5*math.sin(f/64*math.tau*8); far=~m
        for r0,r1,al in ((2.1,3.1,34),(1.1,2.1,92)): C[far&(d>=r0)&(d<r1)]=CORAL+(int(al*(.65+.5*beat)),)
        C[far&(d>0)&(d<1.1)]=CORAL+(255,)
        in_=EDT(h) # the edge of the fist, red-hot
        for j in range(16): # one every four frames; each lives eight, so there are always two, both holding on to the hand
            age=(f-j*4)%64
            if age>=8: continue
            a_=FAN[j%8]; r=random.Random(j*17+3); L=crack(r,0,0,a_,(15,18,20,19,17,20,18,16)[j%8]+r.uniform(-1,2),.2,.6); reach=min(1,(age+1)/3) if age<6 else 1-(age-5)/3; q=random.Random(j*5+age//2)
            x0=y0=0
            for k in range(3,16): # out to the edge of the hand
                x0,y0=fx+math.cos(a_)*k,fy+math.sin(a_)*k
                if not h[min(108,int(round(y0))),min(125,max(0,int(round(x0))))]: break
            w=(q.uniform(-1.3,1.3),q.uniform(-1.3,1.3)); L=[(x0+x+w[0]*u*u,y0+y+w[1]*u*u,u) for x,y,u in L if u<=reach] # the root stays still; only the far end whips about
            L+=[(x0-math.cos(a_)*i,y0-math.sin(a_)*i,0.) for i in (1,2)]
            for x,y,u in L:
                for i,k in ((1,0),(0,1)): px(x+i,y+k,CHAR,210,False)
            for x,y,u in L: px(x,y,HOT if u<.35 else CORAL if u<.86 else (190,14,34))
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
