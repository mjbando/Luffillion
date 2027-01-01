"""Celestial Lucy, cut from the owner's own picture of him and set moving: 32 frames of his cape, crest and sash, then the glow and the lightning round his fist."""
import numpy as np, math, random, hashlib, glob, os, sys
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_cdt as D, distance_transform_edt as EDT
HERE=os.path.dirname(os.path.abspath(__file__)); im=np.load(HERE+'/im.npy'); ARM=np.load(HERE+'/arm.npy'); G=im.shape; INK=(18,8,20); OX,OY=-1,-10 # where the picture's first cell lands on his 104 by 92 sheet
on=im[...,3]>0; yy,xx=np.mgrid[0:G[0],0:G[1]]
# The picture was shrunk once, which left soft in-between colours along its edges. Every rare one becomes the nearest colour he is really painted with.
def crisp(a):
    a=a.copy(); v=a[a[...,3]>0][:,:3]; C,n=np.unique(v,axis=0,return_counts=True); real=C[n>=14].astype(int); sat=lambda c:c.max(-1)-c.min(-1)
    for y,x in zip(*np.where(a[...,3]>0)):
        c=a[y,x,:3].astype(int)
        if (real==c).all(1).any(): continue
        q=[tuple(a[y+j,x+i,:3]) for j in (-1,0,1) for i in (-1,0,1) if (i or j) and 0<=y+j<a.shape[0] and 0<=x+i<a.shape[1] and a[y+j,x+i,3] and (real==a[y+j,x+i,:3].astype(int)).all(1).any()]; L=np.array(q if q else real).astype(int); a[y,x,:3]=L[np.abs(L-c).sum(1).argmin()]
    return a
im=crisp(im)
# The hand at his helmet, drawn again by hand: two fingers on the brim, the rest curled under.
SKIN={'#':(18,8,20),'d':(190,98,68),'m':(226,138,96),'l':(255,182,138),'h':(255,214,178)}; HAND=(31,61,('.....#####....','..####hhll##..','.#hhlllllllh#.','#lllllmdhlllm#','.######hlllll#','..#hhlldhlllm#','..#lllmdlllmm#','...####hllllm#','...#hlldlllmm#','...#mmm#lllmm#','....###.#llmm#'))
for j,row in enumerate(HAND[2]):
    for i,k in enumerate(row):
        if k!='.': im[HAND[0]+j,HAND[1]+i]=SKIN[k]+(255,)
# His black arm: a big fist turned to face us, every finger folded, the thumb locked across them. # is ink, 1 to 6 run from shadow to shine, r is red light from below.
IRON={'#':(7,3,12),'1':(25,14,36),'2':(48,28,66),'3':(84,52,106),'4':(140,94,156),'5':(212,168,220),'6':(255,244,255),'r':(140,18,46),'R':(232,56,72),**{k:SKIN[k] for k in 'dmlh'}}; KEYS='#123456rRdmlh'
FINGER=('.####.','#3554#','#4665#','#3654#','#2443#','#1332#','#1221#','######','#3554#','#2443#','#1221#','#1111#','######')
THUMB=('..#############..','.#34566554433221#.','#345665544332211r#','#2345544332211rR#.','#12333322211rrR#..','.#1122111rrrR##...','..############....')
CELLS={}
def put(y,x,rows,dark=0):
    for j,row in enumerate(rows):
        for i,k in enumerate(row):
            if k!='.': CELLS[y+j,x+i]=k if k in '#rR' or not dark else str(max(1,int(k)-dark))
EDGE=(1,0,-1,1,2,0,-2,-1,1,2,0,-1,1,0,-1,0) # where the black stops and the skin begins is never a straight line
for y,(l,r) in enumerate(zip((41,40,40,39,38,37,36,35,34,33,33,33,33,34,35,35),(47,48,48,48,48,48,48,48,48,48,48,47,47,47,46,46))):
    for x in range(l,r+1):
        u=(x-l-.5)/(r-l-1); out=x in (l,r); cut=y-5-EDGE[x%16]
        if out: k='#'
        elif cut<0: k='h' if u<.2 and y>1 else 'l' if u<.66 else 'm' if u<.84 else 'd'
        elif cut<1: k='1'
        else: k=('5' if (y*3+x)%7 else '6') if .1<u<.28 else '3' if u<=.1 else '4' if u<.38 else '3' if u<.48 else '#' if abs(u-.56)<.045 and y>8 else '4' if .56<u<.7 and y>7 else '2' if u<.82 else 'r' if x==r-1 and y>8 else '1'
        CELLS[50+y,x]=k
FX,FY=23,62
put(FY+3,FX+15,FINGER[:5]+FINGER[6:11]+FINGER[12:],2); put(FY+1,FX+10,FINGER[:12],1); put(FY-1,FX+5,FINGER[:3]+FINGER[2:]); put(FY+1,FX,FINGER[:12]); put(FY+10,FX-1,THUMB)
OLD=ARM.copy(); ARM=np.zeros_like(ARM); TONE=np.zeros(ARM.shape,int)
for (y_,x_),k in CELLS.items(): ARM[y_,x_]=True; TONE[y_,x_]=KEYS.index(k)
im=im.copy(); GONE=OLD&~ARM
CAPE=on&(xx<46)&(yy>33)&(yy<85)&~((xx>42)&(yy>50))&~ARM&~((xx>40)&(yy>70)); CAPE&=~((xx>44)&(yy<47)); arm=np.zeros(G,np.uint8); arm[ARM]=[IRON[KEYS[t]]+(255,) for t in TONE[ARM]]; ARM0,ARM=ARM,ARM|OLD
# what the arm hides
back=np.where(CAPE[...,None],im,0).astype(np.uint8); hole=ARM&(xx<46)&(yy<82)&on; red=CAPE&(im[...,0]>40)&(im[...,0]<110)&(xx>22)&(yy>52); _,ix=EDT(~red,return_indices=True); back[hole]=im[ix[0][hole],ix[1][hole]]
CREST=on&(yy<25)&(xx>49)&(xx<67); SASH=on&(xx>67)&(yy>61)&(yy<81)&((im[...,0]>170)&(im[...,1]>90)|(im[...,:3].max(2)<50))&~((xx<71)&(yy>74)); body=np.where((on&~CAPE&~CREST&~SASH&~(ARM))[...,None],im,0).astype(np.uint8); body[GONE&(xx>=44)]=INK+(255,); ARM=ARM0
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
    if i in (15,16): # he blinks
        e=(yy>37)&(yy<41)&(xx>51)&(xx<64)&(im[...,:3].min(2)>185); o[e]=(228,150,112,255); o[39,52:63]=np.where((o[39,52:63,:3].sum(1)>200)[:,None],np.array(INK+(255,)),o[39,52:63])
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
RED,ROSE,DEEP,BLACK,WHITE=(244,44,66),(255,172,184),(134,12,44),(16,4,16),(255,250,255)
VIOLET,LILAC,GRAPE=(150,84,255),(222,196,255),(70,26,130)
INNER=ARM&(TONE==0)&(D(np.pad(ARM,2),'taxicab')[2:-2,2:-2]>1) # the seams between the fingers and down the tendon
def sign():
    """What the Haki does, every 4.8 seconds: black fire streams off the arm, the seams of the iron light up from the elbow to the knuckles, and the fist lets it go."""
    N=64; S=np.zeros((109,126*N,4),np.uint8); ys,xs=np.where(ARM); R=random.Random(11); Y,X=np.mgrid[0:109,0:126]; cx,cy=FX+10+11+OX,FY+9+11+OY
    edge=[(y,x) for y,x in zip(ys,xs) if x<FX+20 and not ARM[y,x-1]]+[(y,x) for y,x in zip(ys,xs) if FX<x<FX+13 and not ARM[y-1,x]]; edge.sort(key=lambda p:p[0]*3+p[1]); step=len(edge)/9
    locks=[(edge[int(i*step)],R.random(),R.choice((1,2,2)),R.uniform(11,18),R.uniform(2.4,3.3),R.uniform(-.25,.25)) for i in range(9)]
    for f in range(N):
        o=1 if 7<=f%32<=21 else 0; C=np.zeros((109,126,4),np.uint8); M=np.zeros((109,126),bool); M[ys+11+OY+o,xs+11+OX]=True; T=f/N*math.tau; fx,fy=cx,cy+o
        swell=1+.45*math.exp(-((f-33)/5)**2)
        # black fire: each lock grows off the edge, leans with the wind, thins out and breaks away
        core=np.zeros((109,126),bool); tip=np.zeros((109,126))
        for (y0,x0),p,k,L,w,c in locks:
            t=(f/N*k+p)%1; grow=min(1,t*3.2); fade=max(0,(t-.62)/.38); l=L*swell*(grow**.7); x,y=x0+11+OX+.5,y0+11+OY+o; a=-2.25+c*.6; n=int(l*3)+1
            for i in range(n):
                u=i/n; a_=a+.42*math.sin(u*3.4-T*k*2+p*6.3)*u+.35*u; x+=math.cos(a_)/3; y+=math.sin(a_)/3; r=w*(1-u)**.75*(1-fade)**.5+.1
                if u<fade*.9: continue
                m=(X-x)**2+(Y-y)**2<r*r+.2; core|=m; tip[m]=np.maximum(tip[m],u)
        core&=~M; near=EDT(~(core|M)); rim=(near>0)&(near<1.1)
        C[(near>=1.1)&(near<2.1)]=VIOLET+(76,); C[(near>=2.1)&(near<3.1)]=VIOLET+(30,); C[rim]=VIOLET+(255,); C[core]=(14,5,26,255); deep=EDT(core); C[core&(deep>1.9)&(tip<.55)]=GRAPE+(255,); lit=rim&(np.roll(core,-1,1)|np.roll(core,-1,0))&((X+Y*2+f)%9<3); C[lit]=LILAC+(255,)
        # the iron: a slow sheen over every plane, and the seams lighting one after another
        for y,x in zip(ys,xs):
            s_=(y-53)/25+(x-36)*-.006; t=TONE[y,x]; q=(y+11+OY+o,x+11+OX); g=abs(s_+(x-34)*.03-((f/N*2)%1*1.7-.3))
            if INNER[y,x]:
                e=(f-8)/24-s_*.95; v=(min(1,e*9) if e>0 else 0)*(1 if f<34 else max(0,1-(f-34)/16)); v*=.82+.18*math.sin(T*8+y)
                if v>.08: C[q]=(WHITE if v>.9 and abs(e)<.1 else ROSE if v>.86 and f<36 and f>29 else RED if v>.5 else DEEP)+(255,)
            elif 0<t<7 and g<.1: C[q]=IRON[KEYS[min(6,t+(2 if g<.045 else 1))]]+(255,)
        def dot(x,y,c,a=255,behind=True):
            x,y=int(round(x)),int(round(y))
            if 0<=x<126 and 0<=y<109 and not (behind and M[y,x]): C[y,x]=c+(a,)
        def bolt(pts,c,thin=False):
            L=[(x0+(x1-x0)*i/8,y0+(y1-y0)*i/8) for (x0,y0),(x1,y1) in zip(pts,pts[1:]) for i in range(9)]
            for j,(x,y) in enumerate(L):
                for ox,oy in ((1,0),(-1,0),(0,1),(0,-1)): dot(x+ox,y+oy,c,255,False)
            for j,(x,y) in enumerate(L): dot(x,y,BLACK if not thin else WHITE,255,False)
        # short arcs that leap from one place on the arm to another, two pictures each
        for j,at in enumerate((3,12,19,25,44,52,58)):
            if at<=f<at+3:
                q=random.Random(j*7+f//2); i0=[2,9,5,13,3,11,7][j]; (ya,xa),(yb,xb)=edge[i0*len(edge)//19],edge[min(len(edge)-1,(i0+5)*len(edge)//19)]; pts=[]
                for i in range(6): u=i/5; b_=math.sin(u*math.pi)*(6+q.random()*2); pts.append((xa+(xb-xa)*u+11+OX-b_*.8+q.uniform(-1.2,1.2)*(0<i<5),ya+(yb-ya)*u+11+OY+o-b_*.5+q.uniform(-1.2,1.2)*(0<i<5)))
                bolt(pts,LILAC)
        # the fist lets it go: a double ring, and black lightning
        if 33<=f<46:
            k=(f-33)/13
            for d0,c0 in ((0,LILAC),(4,GRAPE)):
                R_=9+(15-d0)*(1-(1-k)**2.6); m=(np.abs(np.hypot(X-fx,(Y-fy)*1.08)-R_)<(1. if k<.35 else .55))&~M&~core
                if k<.85: C[m]=(c0 if k<.35 else VIOLET if k<.7 and not d0 else GRAPE)+(int(255*(1-k)**.5),)
        if 33<=f<45:
            q0=(f-33)//2; life=(f-33)/12
            for j,an in enumerate((2.9,-2.45,2.15,-1.9,1.35)):
                q=random.Random(j*31+q0*17)
                if q.random()<life*.7: continue
                x,y=fx+math.cos(an)*9,fy+math.sin(an)*8; l=(15,14,12,11,9)[j]*(1-.35*life); a_=an; pts=[(x,y)]
                while l>0: st=q.uniform(2.4,4.4); a_=an+q.choice((-1,1))*q.uniform(.35,.9); x+=math.cos(a_)*st; y+=math.sin(a_)*st; pts.append((x,y)); l-=st
                bolt(pts,LILAC if life<.4 else VIOLET)
                if len(pts)>3: x,y=pts[2]; bolt([(x,y),(x+math.cos(an+1)*3.4,y+math.sin(an+1)*3.4)],VIOLET)
        # a star of light on the first knuckle
        if 30<=f<40:
            k=math.sin((f-30)/10*math.pi); gx,gy=FX+7+11+OX,FY+3+11+OY+o; n=int(round(8*k))
            for i in range(-n,n+1): c=WHITE if abs(i)<n*.65 else LILAC; dot(gx+i,gy,c,255,False); dot(gx,gy+i,c,255,False)
            for i in range(-(n//3),n//3+1): dot(gx+i,gy+i,WHITE,255,False); dot(gx+i,gy-i,WHITE,255,False)
        for j in range(9): # embers, torn off the fire
            p=j*.618%1; t=(f/N*(1+j%2)+p)%1; x=FX+11+OX+2+j*2.6-9*t+1.6*math.sin(t*9+j); y=FY+11+OY+12-34*t
            if .12<t<.9: dot(x,y,LILAC if t<.35 else VIOLET if t<.7 else GRAPE); (j%3==0 and t<.6) and dot(x+1,y,VIOLET)
        S[:,f*126:f*126+126]=C
    return S
H,S=haki(),sign(); B=np.concatenate(F,1)
def sheet(name,fr):
    w,h,z,n=52,52,7,6; O=Image.new('RGBA',(w*z*n,h*z*-(-len(fr)//n)),(28,24,52,255))
    for j,f in enumerate(fr):
        L=Image.new('RGBA',(126,109),(28,24,52,255)); i=f%32;  L.alpha_composite(Image.fromarray(H[:,i*126:i*126+126].copy())); L.alpha_composite(Image.fromarray(F[i]),(11,11)); L.alpha_composite(Image.fromarray(S[:,f*126:f*126+126].copy())); O.alpha_composite(L.crop((20,48,20+w,48+h)).resize((w*z,h*z),0),(j%n*w*z,j//n*h*z))
    O.save(name); L.resize((504,436),0).save(name.replace('sheet','whole'))
if __name__=='__main__':
    OUT=sys.argv[1]; sheet(OUT+'/sheet.png',[0,8,12,16,20,24,28,32,34,36,38,40,43,46,49,53,57,61])
    for g in glob.glob(OUT+'/*-lucy-*'): os.remove(g)
    for n,a,ext in (('c-lucy',B,'png'),('haki-lucy',H,'webp'),('sign-lucy',S,'webp')):
        p=f'{OUT}/t.{ext}'; Image.fromarray(a).save(p,**({'lossless':True,'quality':100,'method':6} if ext=='webp' else {'optimize':True})); h=hashlib.md5(open(p,'rb').read()).hexdigest()[:8]; os.rename(p,f'{OUT}/{n}-{h}.{ext}'); print(n,h)
