"""Celestial Lucy, cut from the owner's own picture of him and set moving: 32 frames of his cape, crest and sash, then the glow and the lightning round his fist."""
import numpy as np, math, random, hashlib, glob, os, sys
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_cdt as D, distance_transform_edt as EDT
HERE=os.path.dirname(os.path.abspath(__file__)); im=np.load(HERE+'/im.npy'); ARM=np.load(HERE+'/arm.npy'); G=im.shape; INK=(18,8,20); OX,OY=-1,-10 # where the picture's first cell lands on his 104 by 92 sheet
on=im[...,3]>0; yy,xx=np.mgrid[0:G[0],0:G[1]]
# His black arm, drawn by hand, with the fist turned to face us so that it reads as one. # is ink, 1 to 5 run from shadow to shine.
IRON={'#':(9,3,10),'1':(28,13,26),'2':(56,28,50),'3':(102,56,84),'4':(176,112,144),'5':(255,226,238)}; ROWS=((54,42,'#32#'),(55,41,'#4521#'),(56,40,'#45321#'),(57,40,'#43211#'),(58,39,'#453211#'),(59,39,'#432121#'),(60,38,'#4531221#'),(61,38,'#4321211#'),(62,37,'#43212111#'),(63,37,'#32211111#'),
(64,30,'..###.###.###...'),(65,30,'.#354#354#43###.'),(66,30,'#3455#455#43#32#'),(67,30,'#2344#344#32#21#'),(68,30,'#1233#233#21#21#'),(69,30,'#1122#122#11#11#'),(70,30,'.#########11#11#'),(71,30,'#4554433221####.'),(72,30,'#344332221#111#.'),(73,30,'.##222111##11#..'),(74,30,'...##########...'))
OLD=ARM.copy(); ARM=np.zeros_like(ARM); TONE=np.zeros(ARM.shape,int)
for y_,x_,row in ROWS:
    for i,k in enumerate(row):
        if k!='.': ARM[y_,x_+i]=True; TONE[y_,x_+i]='#12345'.index(k)
ARM[64,35]=ARM[64,39]=True; im=im.copy(); GONE=OLD&~ARM
CAPE=on&(xx<46)&(yy>33)&(yy<85)&~((xx>42)&(yy>50))&~ARM&~((xx>40)&(yy>70)); CAPE&=~((xx>44)&(yy<47)); arm=np.zeros(G,np.uint8); arm[ARM]=[IRON['#12345'[t]]+(255,) for t in TONE[ARM]]; ARM0,ARM=ARM,ARM|OLD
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
def shard(C,pts,a=255):
    """One bolt of it, as he drew them: black, jagged, edged in red."""
    I=Image.new('L',(126,109)); ImageDraw.Draw(I).polygon([tuple(map(round,p)) for p in pts],fill=255); m=np.array(I)>0; g=m.copy(); g[1:]|=m[:-1]; g[:-1]|=m[1:]; g[:,1:]|=m[:,:-1]; g[:,:-1]|=m[:,1:]; C[g&~m]=(255,40,44,a); C[m]=(24,4,12,a)
RED,ROSE,DEEP,BLACK=(255,46,66),(255,168,178),(128,12,38),(22,4,14)
AX=np.array([(43.4,54.5),(42.6,57.5),(41.6,60.5),(40.6,63.5),(39.4,67.),(38.4,70.)]) # the middle of the arm, shoulder to fist
def along(s): q=np.clip(s,0,1)*(len(AX)-1); i=min(int(q),len(AX)-2); return AX[i]+(AX[i+1]-AX[i])*(q-i)
def sign():
    """What the Haki does, once every 4.8 seconds: two bands of it wind down the arm, go into the fist, and the fist answers."""
    S=np.zeros((109,126*64,4),np.uint8); ys,xs=np.where(ARM); dx,dy=AX[-1]-AX[0]; L=np.hypot(dx,dy); nrm=np.array([-dy,dx])/L; io=lambda x:(lambda t:t*t*(3-2*t))(min(1,max(0,x)))
    for f in range(64):
        C=np.zeros((109,126,4),float); o=1 if 7<=f%32<=21 else 0; M=np.zeros((109,126),bool); M[ys+11+OY+o,xs+11+OX]=True; at=lambda p:(p[0]+11+OX,p[1]+11+OY+o); Y,X=np.mgrid[0:109,0:126]; d=EDT(~M)
        def dot(x,y,c,a=255,over=True):
            x,y=int(round(x)),int(round(y))
            if 0<=x<126 and 0<=y<109 and (over or not M[y,x]) and (a>=C[y,x,3] or over): C[y,x]=c+(a,)
        # a thin warm edge, so black iron reads against a dark red cape
        br=.5+.5*math.sin(f/64*math.tau*2); C[(d>0)&(d<1.1)]=RED+(int(96+44*br),); C[(d>=1.1)&(d<2.1)]=RED+(int(26+16*br),)
        # a gleam that slides down the iron: every pixel it crosses goes one shade brighter, no more
        for y,x in zip(ys,xs):
            k=((x-AX[0][0])*dx+(y-AX[0][1])*dy)/L/L; w=f/64*2.1-.25; g=abs(k-w+(x-38)*.02); t=TONE[y,x]
            if t and g<.075: C[y+11+OY+o,x+11+OX]=IRON['#12345'[min(5,t+(2 if g<.035 else 1))]]+(255,)
        # one clean band of it, winding down; the far side of each turn goes behind the arm
        d0=6; head=-.08+1.12*io((f-d0)/27); tail=head-.72*io((f-d0)/8)*(1-io((f-d0-20)/11)); P=[]
        if d0<=f<=d0+32 and head-tail>.01:
            for i in range(240):
                s_=tail+(head-tail)*i/239
                if not -.08<=s_<=1.02: continue
                th=s_*math.tau*2.05-f*.15; R=(7.6-1.0*math.sin(s_*math.pi))*(1-io((s_-.88)/.14)); p=along(s_)+nrm*math.cos(th)*R+np.array([dx,dy])/L*math.sin(th)*2.6; u=i/239; P.append((at(p),math.sin(th),u))
            seen=set()
            for (x,y),z,u in P:
                k=(round(x),round(y))
                if z<=0 and k not in seen: seen.add(k); dot(x,y,DEEP,int(235*min(1,u*3)),False)
            seen=set()
            for (x,y),z,u in P:
                k=(round(x),round(y))
                if z>0 and k not in seen:
                    seen.add(k); fat=u>.25
                    if fat: dot(x,y+1,RED)
                    dot(x,y,(20,4,14) if fat else DEEP)
            for (x,y),z,u in P[-34:]:
                if z>0: dot(x,y+1,ROSE)
        fx,fy=at((37.5,69.5))
        # the fist takes it in
        if 32<=f<45:
            k=(f-32)/13; R=7+13*(1-(1-k)**2.4); rr=np.hypot(X-fx,(Y-fy)*1.05); m=(np.abs(rr-R)<(.75 if k<.6 else .5))&~M; C[m]=(ROSE if k<.3 else RED if k<.7 else DEEP)+(int(255*(1-k)**.8),)
        if 31<=f<39:
            k=math.sin((f-31)/8*math.pi); gx,gy=at((33,66)); n=int(round(6*k))
            for i in range(-n,n+1): c=(255,250,252) if abs(i)<n*.6 else ROSE; dot(gx+i,gy,c); dot(gx,gy+i,c)
            for i in (-1,1): dot(gx+i,gy+i,ROSE,int(255*k)); dot(gx+i,gy-i,ROSE,int(255*k))
        # a few clean forks of it, and quiet again
        if 34<=f<48:
            R=random.Random(200+(f//2)*(f//2)); life=(f-34)/14
            for j,an in enumerate((2.55,-2.7,1.35,.35)):
                if (f//2+j)%4==3: continue
                x,y=fx+math.cos(an)*8,fy+math.sin(an)*7; l=(9,8,8,6)[j]*(1-.45*life); a_=an
                pts=[(x,y)]
                while l>0: st=2+R.random()*1.6; a_=an+R.uniform(-.85,.85); x+=math.cos(a_)*st; y+=math.sin(a_)*st; pts.append((x,y)); l-=st
                for (x0,y0),(x1,y1) in zip(pts,pts[1:]):
                    for i in range(7):
                        u=i/6; px,py=x0+(x1-x0)*u,y0+(y1-y0)*u
                        for ox,oy in ((1,0),(0,1)): dot(px+ox,py+oy,BLACK,230,False)
                for (x0,y0),(x1,y1) in zip(pts,pts[1:]):
                    for i in range(7): u=i/6; dot(x0+(x1-x0)*u,y0+(y1-y0)*u,ROSE if life<.5 else RED,255,False)
        # smoke off the knuckles: one thin line of it, curling
        if f>=42 or f<6:
            k=((f-42)%64)/28; 
            for i in range(26):
                u=i/26; h=u*24*min(1,k*1.7); x=fx-6-2.2*u+math.sin(u*7-f*.42)*2.4*u**.7; y=fy-3-h; al=(1-u)**.8*math.sin(min(1,k)*math.pi)**.6
                if al>.12: dot(x,y,(58,20,40) if i%2 else (88,30,54),int(200*al),False)
        for j in range(5): # embers
            t=(f/64+j*.2)%1; x,y=at((29+j*4.4+1.5*math.sin(t*7+j),76-27*t)); al=math.sin(t*math.pi)
            if al>.2: dot(x,y,(255,120,96),int(230*al),False)
        S[:,f*126:f*126+126]=np.clip(C,0,255).astype(np.uint8)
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
