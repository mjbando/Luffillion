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
HOT,RED,BLOOD,BLACK=(255,120,112),(255,32,44),(150,8,30),(10,0,8)
def fork(r,x,y,a,l,w,main=True):
    """Black lightning: long straight runs, hard corners, thick where it leaves the fist and nothing at the tip. Gives (x, y, half its width, how far along)."""
    P=[]; n=0.; flip=r.choice((-1,1))
    while n<l:
        st=min(l-n,r.uniform(4.,8.)); b=a+flip*r.uniform(.3,.72); flip=-flip; k=max(1,int(st*2))
        for i in range(k): u=(n+st*i/k)/l; P.append((x+math.cos(b)*st*i/k,y+math.sin(b)*st*i/k,w*(1-u)**1.05,u))
        x+=math.cos(b)*st; y+=math.sin(b)*st; n+=st
        if main and .15<n/l<.8 and r.random()<.75: P+=[(X_,Y_,W_,n/l+(1-n/l)*u) for X_,Y_,W_,u in fork(r,x,y,a+flip*r.uniform(.65,1.05),(l-n)*r.uniform(.5,.75),w*(1-n/l)*.75,False)]
    return P
def sign():
    """His Haki. It does not flow, it strikes: everything is still but for a crackle on the iron, then the fist lets go and the air splits, three ways at once, and it is over before you can look at it."""
    N=64; S=np.zeros((109,126*N,4),np.uint8); ys,xs=np.where(ARM); cut=ys.min()+(ys.max()-ys.min())*.5; HAND=ARM&(yy>=cut); hy,hx=np.where(HAND); cx,cy=hx.mean(),hy.mean(); Y,X=np.mgrid[0:109,0:126]
    STRIKES=[(1,(2.2,3.05,3.95)),(10,(2.65,3.5)),(18,(1.95,2.9,3.7)),(29,(2.4,3.3,4.1)),(38,(2.8,3.85)),(45,(2.1,3.15,3.6)),(55,(2.55,3.4,4.0))]
    for f in range(N):
        C=np.zeros((109,126,4),np.uint8); o=1 if 7<=f%32<=21 else 0; m=np.zeros((109,126),bool); m[ys+11+OY+o,xs+11+OX]=True; h=np.zeros((109,126),bool); h[hy+11+OY+o,hx+11+OX]=True; d=EDT(~h); in_=EDT(h); fx,fy=cx+11+OX,cy+11+OY+o
        age,j=min(((f-t)%N,j) for j,(t,_) in enumerate(STRIKES)); hit=(1,.9,.7,.4,.2)[age] if age<5 else 0; build=max(0,1-min((t-f)%N for t,_ in STRIKES)/4) if age>=5 else 0
        def lay(L,thin=0.,core=True,hot=False,al=255):
            D2=np.full((109,126),99.); W=np.zeros((109,126))
            for x,y,w,u in L:
                x0,y0=int(x),int(y); ya,yb,xa,xb=max(0,y0-5),min(109,y0+6),max(0,x0-5),min(126,x0+6)
                if ya>=yb or xa>=xb: continue
                q=np.hypot(X[ya:yb,xa:xb]-x,Y[ya:yb,xa:xb]-y)-max(.0,w-thin); t=D2[ya:yb,xa:xb]; k=q<t; t[k]=q[k]; W[ya:yb,xa:xb][k]=w
            free=~h; fat=W>.55; out=free&(D2<np.where(fat,1.6,1.)); red=free&(D2<np.where(fat,.68,.5)); mid=free&(D2<(-.95 if hot else -.28)); new=out&~red&(C[...,3]<200); C[new]=BLACK+(190 if al==255 else 90,)
            C[red]=(RED if al==255 else BLOOD)+(al,)
            if core: C[mid]=(HOT if hot else BLACK)+(255,)
        # the fist: a hard red edge, and a dark weight round it that swells before every blow
        p_=max(hit,build); far=~m
        C[far&(d>=1.1)&(d<2.2+1.6*p_)]=BLACK+(int(120+80*p_),); C[far&(d>0)&(d<1.1)]=(HOT if age==0 else RED)+(255,); C[h&(in_<1.1)]=(RED if p_>.6 else BLOOD)+(int(110+120*p_),)
        # a crackle on the iron while it waits: two short, sharp spikes, new ones in every picture
        r=random.Random(f*37+5)
        for _ in range(2 if age>=4 else 0):
            a_=r.uniform(1.7,4.3); q=3.
            while q<16 and h[min(108,int(round(fy+math.sin(a_)*q))),max(0,int(round(fx+math.cos(a_)*q)))]: q+=.5
            lay(fork(r,fx+math.cos(a_)*q,fy+math.sin(a_)*q,a_,r.uniform(5,8)+4*build,.5,False),core=False)
        # the blow
        if age<5:
            for k,a_ in enumerate(STRIKES[j][1]):
                r=random.Random(j*101+k*13+(0 if age<2 else 7)); q=3.
                while q<16 and h[min(108,int(round(fy+math.sin(a_)*q))),max(0,int(round(fx+math.cos(a_)*q)))]: q+=.5
                l={0:25,1:24,2:26}[k]*(1. if abs(a_-3.1)<.75 else .86); L=fork(r,fx+math.cos(a_)*(q-1.5),fy+math.sin(a_)*(q-1.5),a_,l,1.95 if k!=1 else 1.7)
                if age==3: L=[z for z in L if int(z[3]*9+k)%3]; lay(L,1.3,False,al=230)
                elif age==4: L=[z for z in L if int(z[3]*11+k)%3==0]; lay(L,2.2,False,al=150)
                else: lay(L,(.65,0,.45)[age],True,age==0)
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
