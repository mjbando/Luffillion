"""The cover for Last Stop: python3 cover.py <where art.py put its pictures> <out.png>. One still, painted at 960 by 540; the game shows it as public/ranked/finishers/last-stop.webp."""
import sys; ART,DEST=sys.argv[1:3]; sys.argv=['art.py',ART,'-']
from art import *
W,H=960,540; yy,xx=np.mgrid[0:H,0:W].astype(np.float32); C=np.zeros((H,W,3),np.float32); R=random.Random(12)
def pic(n): return np.array(Image.open(f'{ART}/{n}.png').convert('RGBA')).astype(np.float32)
def warp(a,M): a=a.copy(); a[...,:3]*=a[...,3:]/255; return cv2.warpPerspective(a,M,(W,H),flags=cv2.INTER_AREA)
def over(a,k=1.,tint=None):
    m=a[...,3:]/255*k; C[:]=C*(1-m)+(a[...,:3] if tint is None else a[...,:3]*np.array(tint))*k
def place(n,x,y,s=1.,flip=False,**o):
    a=pic(n); a=a[:,::-1] if flip else a; h,w=a.shape[:2]; over(warp(a,np.float32([[s,0,x-w*s/2],[0,s,y-h*s/2],[0,0,1]])),**o)
def add(m,col,k=1.): C[:]=C+m[...,None]*np.array(hx(col),np.float32)*k
def soft(x,y,rx,ry=None,p=2.): return np.exp(-(((xx-x)/rx)**2+((yy-y)/(ry or rx))**2)**(p/2))
def lay(A,x=0,y=0): C[A.a]=A.rgb[A.a]
def grow(m,n): return cv2.dilate(m.astype('u1'),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*n+1,2*n+1)))>0
def cut(polys):
    f=np.zeros((H*4,W*4),np.uint8)
    for p,on in polys: cv2.fillPoly(f,[np.round(np.array(p)*4).astype(np.int32)],255 if on else 0)
    return cv2.resize(f,(W,H),interpolation=cv2.INTER_AREA)>127
BX,BY=706,236 # the bus's nose

# ───────── the night ─────────
n1,n2=fbm(H,W,260,6,31),fbm(H,W,170,6,18); band=np.exp(-(((yy-190)+(xx-480)*.34)/150)**2); low=np.clip((yy-210)/300,0,1)
C[:]=dith(np.clip(.08+band*.62*n1+.34*(n2-.4)+.16*low,0,.999),['#04040f','#070a1e','#0c1234','#141d52','#1f2c78','#3246a8','#5474dc','#8cb0ff'],.8)
warm=dith(np.clip(low*1.2*soft(BX+20,440,330,190)*(.7+.6*n1),0,.999),['#000000','#1c0a26','#48143a','#8a2c44','#d0603c','#ffa040','#ffdc80'],.8).astype(np.float32); C[:]=np.maximum(C,warm)
for i in range(520):
    x,y=R.randrange(4,W-4),R.randrange(4,400); c=np.array(hx(R.choice(['#ffffff','#c8d8ff','#ffe8b0','#8898e0','#5a68b0','#5a68b0']))); C[y,x]=c
    if i%14==0: C[y,x-2:x+3]=np.maximum(C[y,x-2:x+3],c*.5); C[y-2:y+3,x]=np.maximum(C[y-2:y+3,x],c*.5); C[y,x]=c
place('moon0b',566,196,.62); add(soft(566,196,230)*(1-.6*(np.hypot(xx-566,yy-196)<148)),'#6a86ff',.32)
an=np.arctan2(yy-BY,xx-BX); di=np.hypot(xx-BX,yy-BY); ray=np.zeros((H,W),np.float32)
for i in range(46): a=R.uniform(-math.pi,math.pi); w=R.uniform(.006,.035); d=np.abs((an-a+math.pi)%(2*math.pi)-math.pi); ray=np.maximum(ray,(d<w)*R.uniform(.3,1.))
add(ray*np.clip((di-120)/260,0,1)*np.clip((xx-360)/200,0,1),'#ffb040',.24)
for n,x,y,s,f in((3,70,398,1.5,0),(1,880,372,1.35,1),(5,420,400,1.3,0),(0,945,440,1.7,0),(2,250,455,1.8,1)): place(f'cloud{n}',x,y,s,flip=bool(f))

# ───────── the headband, all the way from his head to the road ─────────
def ribbon(pts,wid,seed=0,turn=None,ink=3):
    """cloth along a line: gold hems, folds, a shadow side where it turns over"""
    p=np.array(cr(pts,40)); n=len(p); t=np.linspace(0,1,n); w=np.interp(t,np.linspace(0,1,len(wid)),wid); d=np.gradient(p,axis=0); d/=np.hypot(d[:,0],d[:,1])[:,None]; N=np.stack([-d[:,1],d[:,0]],1); tw=np.ones(n) if turn is None else np.interp(t,*zip(*turn)); V=40
    o=np.concatenate([p+N*(w*tw)[:,None],(p-N*(w*tw)[:,None])[::-1]]); m=grow(cut([(o,1)]),ink); C[m]=hx(INK); rs=np.random.RandomState(seed); f=[(rs.uniform(-.7,.7),rs.uniform(2,5),rs.uniform(0,6)) for _ in range(4)]
    for i in range(n-1):
        for v in range(V):
            a,b=-1+2*v/V,-1+2*(v+1)/V; q=[p[i]+N[i]*w[i]*tw[i]*a,p[i]+N[i]*w[i]*tw[i]*b,p[i+1]+N[i+1]*w[i+1]*tw[i+1]*b,p[i+1]+N[i+1]*w[i+1]*tw[i+1]*a]; u=(a+b)/2; back=tw[i]<0
            if abs(u)>.86: col=np.array(hx('#ffe07a' if u<0 else '#c07c1c'))
            elif abs(u)>.79: col=np.array(hx('#6a4a6a'))
            else:
                l=.72+.24*math.sin(t[i]*21+u*1.1+seed)-.14*u; 
                for z,fr,ph in f: l-=.42*math.exp(-((u-z*math.cos(t[i]*fr*3+ph))/.07)**2)
                l*=.62 if back else 1; l+=(((i*7+v*3)%5)/5-.4)*.05; col=CREAM[int(np.clip(round(l*5),0,5))]
            cv2.fillConvexPoly(C,np.round(np.array(q)).astype(np.int32),tuple(float(z) for z in col))
ribbon([(330,168),(404,118),(452,142),(500,128),(546,92)],[17,20,20,17,12],3,[(0,1),(.42,1),(.56,.15),(.66,-.8),(1,-1)])
ribbon([(320,150),(420,66),(560,34),(700,46),(836,34),(926,92),(898,190),(800,250),(724,300)],[17,24,28,30,30,32,34,36,36],1,[(0,1),(.3,1),(.5,.9),(.62,.55),(.72,-.6),(.8,-1),(1,-1)])
# the road under the wheels
def road():
    y0,y1=300,H; q=cut([([(BX-46,y0),(BX+46,y0),(BX+430,y1),(BX-430,y1)],1)]); C[grow(q,3)&(yy>y0-2)]=hx(INK); z=np.clip((yy-y0)/(y1-y0),1e-3,1); u=(xx-BX)/(46+384*z); depth=1/(z+.06)
    l=.60+.13*np.sin(depth*9+u*1.4)+.09*np.sin(depth*21+u*2)-.16*z+.10*(n1-.5)*4*z-.34*np.exp(-((u-.42*np.sin(depth*1.7))/.03)**2)-.3*np.exp(-((u+.5*np.cos(depth*1.3))/.03)**2)+.12*(1-np.abs(u)); g=np.clip(np.round(l*5+B4[yy.astype(int)%4,xx.astype(int)%4]*.9),0,5).astype(int); m=q; C[m]=CREAM[g][m]*np.array([.93,.88,.86]); dash=m&(np.abs(u)<.035)&((depth*2.2)%1<.55); C[dash]=hx('#e8a82c')
    for s in(-1,1): e=m&(np.abs(u*s-.93)<.07); C[e]=hx('#ffd45c'); e=m&(np.abs(u*s-.845)<.016); C[e]=hx('#7a420c')
road(); shade=soft(BX,404,150,26); C[:]*=(1-.72*shade[...,None])

# ───────── the bus ─────────
bus=pic('busF'); DOT={'N':'10001 11001 11001 10101 10011 10011 10001','E':'11111 10000 10000 11110 10000 10000 11111','X':'10001 10001 01010 00100 01010 10001 10001','T':'11111 00100 00100 00100 00100 00100 00100','S':'01111 10000 10000 01110 00001 00001 11110','O':'01110 10001 10001 10001 10001 10001 01110','P':'11110 10001 10001 11110 10000 10000 10000',':':'0 1 0 0 0 1 0','Y':'10001 10001 01010 00100 00100 00100 00100','U':'10001 10001 10001 10001 10001 10001 01110',' ':'00 00 00 00 00 00 00'}
sg='NEXT STOP: YOU'; x=210-sum(len(DOT[c].split()[0])+1 for c in sg)*3.6/2; lit=np.zeros(bus.shape[:2],np.float32)
for c in sg:
    rows=DOT[c].split()
    for j,row in enumerate(rows):
        for i,b in enumerate(row):
            if b=='1': X,Y=int(x+i*3.6),int(65+j*3.7); bus[Y:Y+3,X:X+3,:3]=hx('#ffc23a'); lit[Y:Y+3,X:X+3]=1
    x+=(len(rows[0])+1)*3.6
g=pic('busF_g')[...,3]/255; g=np.maximum(g,lit); s=.80; tl=math.radians(-5)
def Q(x,y): # tipped, and seen from low down, so it leans over you
    x-=210; y-=215; k=1+.24*(y/215); x*=s*k; y=s*y*(1+.05*y/215); return (BX+x*math.cos(tl)-y*math.sin(tl),BY+x*math.sin(tl)+y*math.cos(tl))
Mb=cv2.getPerspectiveTransform(np.float32([(0,0),(420,0),(420,430),(0,430)]),np.float32([Q(0,0),Q(420,0),Q(420,430),Q(0,430)]))
B=warp(bus,Mb); over(B); G=cv2.warpPerspective(g.astype(np.float32),Mb,(W,H),flags=cv2.INTER_AREA); bm=B[...,3]>127
C[bm]*=(1.06-.30*np.clip((BY-yy)/170,0,1))[bm][:,None]
beam=np.zeros((H,W),np.float32)
for d in(-1,1):
    lx,ly=Q(210+d*142,328); a=np.arctan2(yy-ly,xx-lx); c=math.pi/2+(.62 if d<0 else -.62); beam+=np.exp(-((a-c)/.34)**2)*np.exp(-np.hypot(xx-lx,yy-ly)/230)*(yy>ly-6); add(soft(lx,ly,70),'#ffb83c',.85); add(soft(lx,ly,26),'#fff4d0',1.); add(soft(lx,ly,250,3.2)+soft(lx,ly,3.,90)*.7,'#fff0c0',.9)
add(beam,'#ffb84c',.34); add(G,'#ffb43c',.22)
# rubber, dust and sparks
for d in(-1,1):
    lx,ly=Q(210+d*120,424)
    for i in range(5): add(soft(lx+d*(14+i*26),ly-2-i*8,26+i*6,15+i*4)*(.55-.09*i),'#c8a4b4',.7)
    for i in range(46): a=(0 if d>0 else math.pi)+d*-R.uniform(-.25,1.05); r0=R.uniform(16,150); l=R.uniform(6,30); x0,y0=lx+math.cos(a)*r0,ly+math.sin(a)*r0*.8+r0*r0*.0014; cv2.line(C,(int(x0),int(y0)),(int(x0+math.cos(a)*l),int(y0+math.sin(a)*l*.6)),tuple(float(v) for v in hx(R.choice(['#ffd45c','#fff2b0','#ff9a2c']))),R.choice([1,1,2]))

C[:]*=(1-.42*soft(150,300,230,330,3))[...,None]
# ───────── him ─────────
k=14.2; ox,oy=236,232; A=Art(W,H); A.at(k,ox,oy); S=lambda p,Rm,b,**o: A.shape(cr(p,10,True),Rm,bev=b*k,ink=INK,**o); L=lambda p,c,w,**o: A.line(cr(p,10),c,w,**o)
for d in(-1,1): S([(d*2.,11.2),(d*6.2,11.9),(d*11.5,13.2),(d*15.4,15.4),(d*17.2,19.),(d*18.,26.),(0,26.)],NAVY,2.6,base=.3,k=.26,tex=.05,tsx=40)
S([(-3.7,6.),(3.7,6.),(3.9,11.),(5.2,13.),(0,16.),(-5.2,13.),(-3.9,11.)],SKIN,2.4,base=.46,k=.4); L([(-1.7,10.4),(-.9,13.),(-.3,14.2)],'#b06a52',2.6); L([(1.9,10.2),(1.1,13.),(.5,14.2)],'#b06a52',2.6); A.shape(cr([(-3.6,6.),(3.6,6.),(3.9,10.4),(1.6,11.4),(-2.4,10.6)],8,True),SKIN,bev=20,base=.2,k=.2,ink=None)
t=S([(-5.6,12.6),(-3.6,13.9),(0,14.7),(3.6,13.9),(5.6,12.6),(7.,26.),(-7.,26.)],WHITE,1.6,base=.64,k=.35,grad=(-.2,-.1)); L([(-5.3,13.5),(-3.4,14.8),(0,15.6),(3.4,14.8),(5.3,13.5)],'#a8a0c4',2.4,over=t)
for p in([(-4.4,17.),(-1.6,18.6),(1.2,18.)],[(4.6,16.4),(2.4,18.6),(1.8,21.)],[(-5,20.4),(-2,21.4),(.4,20.8)]): L(p,'#b4aed0',2.2,over=t)
for d in(-1,1):
    G=lambda p:[(d*x,y)+tuple(q) for x,y,*q in p]; m=S(G([(4.9,12.),(7.6,12.2),(10.8,15.6,1),(8.6,17.2,1),(9.6,18.8,1),(6.6,26,1),(4.4,26,1),(4.6,18.)]),NAVY,1.5,base=.36,k=.6,shadow=6,tex=.04,tsx=30); L(G([(7.7,12.5),(10.6,15.6)]),'#ffd45c',5); L(G([(8.7,17.2),(9.5,18.8)]),'#ffd45c',4.6); L(G([(9.4,19.),(6.7,26)]),'#ffd45c',5); L(G([(8.4,17.1),(6.4,16.6)]),'#0b1030',2.6)
    for q in([(12.4,14.6),(13.6,18),(13.,22)],[(15.2,17.),(15.6,20.),(15.,24)]): L(G(q),'#161e4c',3.4); L([(x+.16,y) for x,y in G(q)],'#5268b8',1.8)
hd=head(k,'duel',W,H,ox,oy,cu=True); A.rgb[hd.a]=hd.rgb[hd.a]; 
sh=np.zeros((H,W),np.float32); u=hd.a.astype(np.float32); sh=np.roll(np.roll(u,26,0),-6,1)*(1-u); sh=cv2.GaussianBlur(sh,(0,0),7); A.rgb*=(1-.5*sh*(~hd.a))[...,None]
A.a|=hd.a; m=A.a; b=A.rgb.astype(np.float32).copy()
# lit from the bus on one side, moonlight on the other
def edge(m,dx,dy,n): return m&~np.roll(np.roll(m,-dy*n//4,0),-dx*n//4,1)
side=np.clip((xx-ox)/250,-1,1); b*=(1-.20*np.clip(-side,0,1))[...,None]*np.array([.94,.96,1.06]); b+=np.clip(side,0,1)[...,None]*b*np.array([.34,.18,-.06])
C[grow(m,4)]=hx(INK); C[m]=b[m]
glowr=cv2.GaussianBlur(edge(m,1,0,44).astype(np.float32),(0,0),4)*m; hot=edge(m,1,0,14); add(glowr*np.clip(.25+side,0,1),'#ff9a2c',.75); q=hot&(side>.05); C[q]=C[q]*.35+np.array(hx('#ffe08a'))*.65
cool=edge(m,-1,-1,9)&(side<.1); C[cool]=C[cool]*.5+np.array(hx('#8cb0ff'))*.5
ex,ey=ox+3.45*k,oy-.1*k; em=hd.em>0; add(soft(ex,ey,46),'#ffb020',.75); add(soft(ex,ey,17),'#fff6d8',1.); add(soft(ex,ey,175,2.6)+soft(ex,ey,2.4,56)*.8,'#ffe9a8',1.)

# ───────── the name ─────────
LT={'L':(70,[[(0,0),(31,0),(31,71),(70,71),(70,100),(0,100)]]),'A':(84,[[(23,0),(61,0),(84,100),(52,100),(49,84),(35,84),(32,100),(0,100)],[(42,28),(46,61),(38,61)]]),'S':(74,[[(10,0),(72,0),(72,27),(31,27),(31,37),(62,37),(74,49),(74,88),(62,100),(0,100),(0,73),(43,73),(43,63),(12,63),(0,51),(0,10)]]),'T':(78,[[(0,0),(78,0),(78,29),(55,29),(55,100),(23,100),(23,29),(0,29)]]),'O':(84,[[(12,0),(72,0),(84,12),(84,88),(72,100),(12,100),(0,88),(0,12)],[(28,22),(66,50),(28,78)]]),'P':(76,[[(0,0),(64,0),(76,12),(76,58),(64,70),(31,70),(31,100),(0,100)],[(31,25),(47,25),(47,45),(31,45)]])}
x=0; P=[]; sc=1.0
for c in 'LAST STOP':
    if c==' ': x+=30; continue
    w,ps=LT[c]
    for i,p in enumerate(ps): P.append(([(x+a,b) for a,b in p],i==0))
    x+=w+7
TX,TY=28,420; f=lambda a,b:(TX+(a+(100-b)*.16)*sc,TY+b*sc*(1+.0*a)-a*.030); T=cut([([f(a,b) for a,b in p],on) for p,on in P]); 
back=grow(T,7); ext=back.copy()
for i in range(1,15): ext|=np.roll(np.roll(back,i,0),i//2,1)
add(cv2.GaussianBlur(ext.astype(np.float32),(0,0),16)*(~ext),'#ffa020',.35); C[grow(ext,3)]=hx(INK)
Z=Art(W,H); Z.shape(ext,NAVY,bev=6,base=.2,k=.6,ink=INK); Z.shape(back,GOLD,bev=6,base=.5,k=.95,gloss=.7,ink=INK); Z.shape(grow(T,1),BLACK,bev=2,base=.1,k=.1,ink=None); tm=Z.shape(T,CREAM,bev=6,base=.74,k=.55,grad=(0,-.34),ink=None)
fold=np.zeros((H,W),np.float32)
for i in range(7): c=440+i*13; fold=np.maximum(fold,np.exp(-((yy-(c+7*np.sin(xx/58+i*1.7)-xx*.03))/1.1)**2)*(np.sin(xx/41+i*2.1)>.15))
Z.rgb[tm]=(Z.rgb*(1-.26*fold[...,None]))[tm]; C[Z.a]=Z.rgb[Z.a]

# ───────── the air in front, and the lens ─────────
for i in range(95):
    a=R.uniform(-math.pi,math.pi); r0=R.uniform(190,620); x0,y0=BX+math.cos(a)*r0,BY+math.sin(a)*r0; z=r0/300
    if 0<x0<W and 0<y0<H and not (90<x0<390 and 90<y0<400) and not T[int(y0),int(x0)]: l=4+z*9; cv2.line(C,(int(x0),int(y0)),(int(x0+math.cos(a)*l),int(y0+math.sin(a)*l)),tuple(float(v) for v in hx(R.choice(['#ffd45c','#ffffff','#ff9a2c','#8cb0ff']))),max(1,int(z*1.3)))
C[:]=np.clip(C,0,255); s_=cv2.resize(C,(W//4,H//4),interpolation=cv2.INTER_AREA); s_=np.clip(s_-150,0,255); s_=.5*cv2.GaussianBlur(s_,(0,0),2.4)+.5*cv2.GaussianBlur(s_,(0,0),10); C[:]=C+cv2.resize(s_,(W,H))*.42
C*=np.clip(1.10-.34*(((xx-480)/560)**2+((yy-270)/330)**2),0,1)[...,None]
Image.fromarray(np.clip(C,0,255).astype('u1')).save(DEST)
