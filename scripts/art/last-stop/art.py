"""Paints everything in JackTheBus's victory animation, Last Stop: python3 art.py <out folder>. The film itself is film.ts."""
import sys, math, random, json, numpy as np, cv2
from PIL import Image
from painter import Art, ramp, cr, taper, hx, noise, B4
OUT=sys.argv[1]; ONLY=sys.argv[2:]
INK='#0a0716'
SKIN=ramp('#7a3f38','#b06a52','#dc9c78','#f4c6a2','#fde2c4','#fff4e2'); HAIR=ramp('#120a08','#271611','#3f271d','#5a3a2a','#7a5440','#a37a5e','#cfa684'); STUB=ramp('#3a241a','#5c3a2a','#7c5440','#a07458')
CREAM=ramp('#6a6078','#a49a9c','#d4ccc4','#f0eadf','#fdfaf2','#ffffff'); WHITE=ramp('#565080','#8e88b4','#c4c0dc','#ebe8f6','#ffffff','#ffffff'); NAVY=ramp('#0b1030','#161e4c','#24316e','#35468f','#5268b8','#88a0e4','#c4d4ff'); GOLD=ramp('#3a1a06','#7a420c','#b8741a','#e8a82c','#ffd45c','#fff2b0','#fffdf0')
BLACK=ramp('#06060e','#12131f','#22242f','#3a3d50','#6c7194','#b4bcdc'); GLASS=ramp('#081230','#10265a','#1d4688','#3a7cc0','#8accf0','#eafcff'); LIT=ramp('#6a3208','#b86a14','#f0a42c','#ffcc58','#ffe89a','#fffbe0'); TROU=ramp('#0c0d16','#1a1b28','#2b2d3c','#474a5e','#74789a'); SHOE=ramp('#5e5a72','#a09cb0','#d8d5de','#f6f4f4','#ffffff')
circ=lambda x,y,rx,ry=None,n=28,a0=0: [(x+math.cos(a0+i/n*6.2832)*rx,y+math.sin(a0+i/n*6.2832)*(ry or rx)) for i in range(n)]
rect=lambda x,y,w,h,r=0: [(x,y),(x+w,y),(x+w,y+h),(x,y+h)] if not r else [(x+r,y),(x+w-r,y),(x+w,y+r),(x+w,y+h-r),(x+w-r,y+h),(x+r,y+h),(x,y+h-r),(x,y+r)]
def put(n,im):
    if ONLY and not any(n.startswith(o) for o in ONLY): return
    im.save(f'{OUT}/{n}.png'); print(n,im.size)

# ───────── him ─────────
class Fine(Art):
    """The same brushes on a sheet HF times as fine."""
    def __init__(s,w,h): super().__init__(round(w*HF),round(h*HF))
    def at(s,k=1,dx=0,dy=0,flip=False): return super().at(k*HF,dx*HF,dy*HF,flip)
    def shape(s,p,R,bev=6,shadow=0,**o): return super().shape(p,R,bev=bev*HF,shadow=round(shadow*HF),**o)
    def line(s,p,col,w=1.,**o): return super().line(p,col,w*1.3,**o)
HF=1.5
DARK=ramp('#0e0707','#1c100f','#2b1a18','#3b2622','#4e342e','#64463d','#7e5b4e','#a07a68')
# his hair, traced from his photo: strands leave the middle part, lift, sweep out and drop past the band. Front of the curtain first, crown last
GUIDE=np.array([[(.1,-7.35),(1.2,-7.95),(2.75,-7.9),(4.,-7.05),(4.75,-5.8),(5.75,-4.3),(7.5,-3.)],
    [(.09,-8.4),(1.7,-9.3),(3.9,-9.1),(5.6,-7.7),(6.35,-5.7),(7.,-3.7),(8.6,-2.2)],
    [(.08,-9.9),(2.1,-10.95),(5.,-10.35),(7.3,-8.35),(8.5,-5.9),(8.8,-3.6),(9.7,-1.5)],
    [(.05,-11.05),(2.35,-11.8),(5.7,-11.05),(8.6,-8.8),(10.4,-6.1),(10.7,-3.4),(9.9,-.9)],
    [(.02,-11.95),(2.4,-12.4),(6.1,-11.55),(9.4,-9.2),(11.3,-6.4),(11.7,-3.9),(10.6,-1.3)]])
def hair(A,k,ox,oy,cu):
    q=6 if not cu else 3; H,W=A.h*q,A.w*q; L=np.zeros((H,W),np.float32); C=np.zeros((H,W),np.uint8); R=np.random.RandomState(11); K=k*q
    G=[np.array(cr([tuple(p) for p in g],10)) for g in GUIDE]; n=min(map(len,G)); G=np.array([g[:n] for g in G]); tt=np.linspace(0,1,n)
    def way(u): u=np.clip(u,0,1)*4; i=min(3,int(u)); f=u-i; return G[i]*(1-f)+G[i+1]*f
    for d in(-1,1):
        edges=np.array([0,.09,.2,.3,.43,.54,.66,.78,.9,1.]) if d>0 else np.array([0,.11,.2,.33,.42,.56,.68,.77,.89,1.]); N=len(edges)-1; off=R.uniform(-.07,.07,N); drop=R.uniform(-.35,.45,N)
        # what is underneath: darker hair filling every gap
        poly=np.concatenate([way(0),way(1)[::-1]]); P=np.stack([poly[:,0]*d*K+ox*q,poly[:,1]*K+oy*q],1).astype(np.int32); cv2.fillPoly(L,[P],.17); cv2.fillPoly(C,[P],1)
        def lock(e0,e1,ns,ph,amp,offs,dr,push=0.,lift=0.,t0=0.,wide=1.,tip=.62):
            for j in R.permutation(ns):
                v=(j+.5)/ns; u=e0+(e1-e0)*v; pull=tip*tt**2.; b=way(u); m=way((e0+e1)/2); p=b*(1-pull[:,None])+m*pull[:,None]; wob=R.uniform(-1,1)*.13; en=np.clip((tt-t0)/.25,0,1)
                p=p+np.stack([np.sin(tt*7.4+ph)*amp*tt**.8+wob*tt+push*tt**1.5,dr*tt**2+wob*.5*tt-lift*np.sin(np.pi*tt)],1); a0=int(n*t0); end=int(n*R.uniform(.84,1.)); p=p[a0:end]; t=tt[a0:end]
                rd=1-(2*v-1)**2; bend=np.cos(t*7.4+ph) # each wave catches the light once
                crest=np.exp(-((t-.29-offs)/.11)**2); l=.16+.20*rd+.34*crest*(.35+.65*rd)+.15*np.clip(bend,-.6,1)*rd*np.clip((t-.35)/.2,0,1)-.2*np.exp(-(t/.07)**2)*(t0==0)-.15*np.clip((t-.82)/.18,0,1)+R.normal(0,.04)+(.05 if d<0 else -.03)-(.13 if v>.88 or v<.09 else 0)
                X=np.stack([p[:,0]*d*K+ox*q,p[:,1]*K+oy*q],1); w=max(1,int(round(K*.13)))
                for a in range(len(X)-1):
                    ww=max(1,int(round(w*(1-.6*t[a]**3)))); e=(tuple(int(z) for z in X[a]),tuple(int(z) for z in X[a+1])); cv2.line(L,*e,float(l[a]),ww); cv2.line(C,*e,1,ww)
        for c in range(N)[::-1]: lock(edges[c],edges[c+1],34,c*1.9+(0 if d>0 else 2.6),.3,off[c],drop[c])
        # loose locks lying over the rest, each with its own bend
        for e0,wd,ph,push,lift,dr in([(.80,.13,.6,.5,.35,.2),(.56,.12,2.5,-.2,.3,.5),(.34,.12,4.4,.3,.25,-.3),(.13,.11,1.2,-.25,.3,.35),(0,.075,3.1,-.15,.22,-.5)] if d>0 else [(.84,.12,2.2,.45,.4,.1),(.62,.12,.4,.25,.25,.45),(.40,.13,3.3,-.25,.35,.1),(.20,.11,5.,.2,.25,-.4),(.02,.085,1.7,-.25,.3,.25)]): lock(e0,e0+wd,24,ph,.42,R.uniform(-.09,.09),dr,push,lift,tip=.8)
    for a in range(9): # the part itself: a fine dark line back over the crown
        y0,y1=-11.8+a*.38,-11.4+a*.38; cv2.line(L,(int(ox*q+(.06*math.sin(a*1.9))*K),int(y0*K+oy*q)),(int(ox*q+.06*math.sin(a*1.9+1.9)*K),int(y1*K+oy*q)),.05,max(1,int(K*(.14+.016*a))))
    cov=C.reshape(A.h,q,A.w,q).mean((1,3)); lum=(L*C).reshape(A.h,q,A.w,q).mean((1,3))/np.maximum(cov,1e-3); m=cov>.45
    sh=np.zeros_like(m); o=max(1,int(k*.34)); sh[o:,:]=m[:-o,:]; sh&=~m&A.a; A.rgb[sh]*=.66
    N=len(DARK)-1; z=np.clip(lum*1.42*N+np.tile(B4,(A.h//4+1,A.w//4+1))[:A.h,:A.w]*(.55 if cu else .35),0,N); A.rgb[m]=DARK[np.round(z).astype(int)][m]; A.a|=m; A.em[m]=0
    e=np.pad(m,1); edge=m&~(e[:-2,1:-1]&e[2:,1:-1]&e[1:-1,:-2]&e[1:-1,2:]); A.rgb[edge]=hx('#0a0506')

def head(k,eyes='calm',W=None,H=None,ox=None,oy=None,cu=False):
    """k pixels to one pixel of his sprite; the origin is the middle of his face. Drawn after his own photo:
    a long, straight-set face, a thin moustache, a wide band under loose dark waves, a plain black headset."""
    both=eyes=='duel'; eyes='fire' if both else eyes # duel: one calm eye, one lit, for the cover
    W,H=W or int(34*k),H or int(32*k); ox=ox or W/2; oy=oy or int(21*k); A=Art(W,H); A.at(k,ox,oy); ln=max(1.,k*.16); S=lambda p,R,b,**o: A.shape(cr(p,8,True),R,bev=max(1.5,b*k),ink=INK,**o); T=lambda p: cr(p,8)
    S([(-8.6,1.5),(-9.6,-3),(-8,-9),(0,-10.4),(8,-9),(9.6,-3),(8.6,1.5)],DARK,3,base=.16,k=.1)
    f=S([(-6.4,-9.),(-7.2,-5.),(-7.35,-.4),(-6.95,3.6),(-5.7,6.4),(-2.9,8.55),(0,9.1),(2.9,8.55),(5.7,6.4),(6.95,3.6),(7.35,-.4),(7.2,-5.),(6.4,-9.)],SKIN,3.2,base=.66,k=.32,grad=(-.14,-.16))
    def tint(p,c,a): m=A.mask(cr(p,8,True))&f; A.rgb[m]=A.rgb[m]*(1-a)+np.array(hx(c))*a
    tint([(-8,-4.4),(8,-4.4),(8,-2.7),(3,-3.),(-3,-2.9),(-8,-2.5)],'#8a4a50',.42); tint([(5.2,-3),(8,-3),(7.4,3.4),(4.6,7),(4.2,4.6),(5.7,2)],'#a85c50',.28); tint([(-3.4,3.),(-5.8,2.2),(-6.6,3.8),(-4.6,5.4)],'#c87860',.05); tint([(3.4,3.),(5.4,2.4),(6.,3.8),(4.6,5.4)],'#a85c50',.05); tint([(-1.8,6.35),(0,6.05),(1.8,6.35),(1.,6.95),(-1.,6.95)],'#9a5a4c',.34); tint([(-1.4,7.),(.2,6.9),(.9,7.7),(-.6,8.3)],'#fff0dc',.14)
    if cu: # a day's stubble along the jaw and lip
        q=np.random.RandomState(4).rand(H,W); m=A.mask(cr([(-6.4,3.2),(-4.6,4.4),(-2.6,6.),(0,6.4),(2.6,6.),(4.6,4.4),(6.4,3.2),(4.6,7.2),(0,9.1),(-4.6,7.2)],8,True))&f&(q<.10); A.rgb[m]=A.rgb[m]*.8
    # a straight nose
    A.line(T([(.75,-1.4),(.95,.6),(1.35,1.85),(.8,2.5)]),'#a0604c',ln*1.05,over=f); tint([(-.55,-1.8),(.35,-1.8),(.5,1.5),(0,2.2),(-.6,1.5)],'#fff0dc',.5); A.line(T([(-1.25,2.1),(-.8,2.65),(-.3,2.5)]),'#7a3c30',ln,over=f); A.line(T([(.35,2.6),(.8,2.65),(1.3,2.1)]),'#7a3c30',ln,over=f)
    for d in(-1,1):
        X=lambda x: d*x; it='fire' if both else eyes
        if both and d<0: it='calm'
        if it=='shut':
            A.line(T([(X(1.7),-.1),(X(3.3),.5),(X(5.1),0)]),'#24120e',ln*1.7,over=f); A.line(T([(X(2.1),-1.),(X(3.4),-1.15),(X(5),-.8)]),'#a86a54',ln*.9,over=f)
            for v in(3.6,4.7): A.line([(X(v),.42-.12*(v-3)),(X(v+.2),.7-.16*(v-3))],'#24120e',ln*.6,over=f)
        else:
            e=cr([(X(1.55),.35),(X(2.5),-.62),(X(4.2),-.78),(X(5.45),-.2),(X(4.7),.72),(X(2.9),.86)],8,True); em=A.shape(e,WHITE if it=='calm' else LIT,bev=max(1.5,k*.5),base=.76,k=.25,ink='#3a1e18',grad=(0,.4)); cx=X(3.45)
            if it=='calm':
                A.shape(circ(cx,-.12,1.02,1.08),ramp('#1c3448','#3c6484','#6c96b4','#a8cade','#e4f4fc'),bev=max(1.5,k*.45),base=.5,k=.5,ink='#14283c',clip=em); A.shape(circ(cx,-.12,.42,.5),BLACK,bev=2,base=.1,k=.1,ink=None,clip=em); A.shape(circ(cx-.42,-.5,.27),WHITE,bev=1.5,base=1,k=0,ink=None,clip=em)
            else: A.shape(circ(cx,-.1,1.1,1.15),GOLD,bev=max(1.5,k*.45),base=.82,k=.4,ink='#a85a08',clip=em); A.shape(circ(cx,-.1,.5,.72),WHITE,bev=2,base=1,k=0,ink=None,clip=em); A.em[em]=1
            A.line(T([(X(1.5),.1),(X(2.4),-.72),(X(4.3),-.88),(X(5.5),-.25)]),'#3a1e18',ln*1.35); A.line(T([(X(2.4),-1.22),(X(3.9),-1.36),(X(5.2),-1.)]),'#a86a54',ln*.6,over=f); A.line(T([(X(2.2),1.15),(X(3.7),1.45),(X(5.),1.)]),'#c08068',ln*.85,over=f)
        if eyes=='fire': b=[(X(1.),-1.25),(X(3.2),-2.05),(X(6.1),-2.95),(X(6.2),-3.4),(X(3.1),-3.05),(X(.95),-2.15)]
        else: b=[(X(1.3),-1.75),(X(3.4),-2.2),(X(6.),-1.95),(X(6.35),-2.3),(X(3.6),-3.1),(X(1.25),-2.75)]
        bm=A.shape(cr(b,6,True),HAIR,bev=max(1.2,k*.35),base=.36,k=.5,ink='#1c0f0c' if not cu else None)
        if cu: [A.line([(X(1.5+v*.52),b[0][1]-.02-.09*v+(.0 if eyes=='fire' else .03*v)),(X(1.95+v*.52),b[0][1]-.72-.09*v)],'#7a5440',ln*.55,over=bm) for v in range(9)]
    # a flat, unbothered mouth under a thin moustache
    tint([(-2.3,5.45),(-.9,5.),(0,5.15),(.9,5.),(2.3,5.45),(1.3,6.3),(0,6.5),(-1.3,6.3)],'#c4524e',.5); A.line(T([(-2.5,5.42),(-1.3,5.6),(0,5.52),(1.3,5.6),(2.5,5.42)]),'#5a2822',ln*1.25,over=f); A.line(T([(-1.1,6.2),(0,6.32),(1.1,6.2)]),'#a86a58',ln*.8,over=f)
    st=A.shape(cr([(0,3.95),(-.9,3.45),(-2.1,3.8),(-3.3,4.6),(-3.75,5.05),(-2.8,4.85),(-1.6,4.5),(-.5,4.3),(0,4.25),(.5,4.3),(1.6,4.5),(2.8,4.85),(3.75,5.05),(3.3,4.6),(2.1,3.8),(.9,3.45)],8,True),STUB,bev=max(1.3,k*.4),base=.42,k=.55,ink='#2c1812' if not cu else '#4a2c20')
    for v in range(-12,13): A.line(T([(v*.1,3.55+abs(v)*.02),(v*.2,4.05+abs(v)*.03),(v*.31,4.4+abs(v)*.055)]),'#a07458' if v%3==0 else '#452a1e',ln*(.55 if cu else .35),over=st,alpha=.8 if cu else .4)
    # the band: wide, cream, a little crooked
    tint([(-6,-9.2),(6,-9.2),(6,-6.),(-6,-6.)],'#a4543c',.42)
    bm=S([(-8.5,-2.2),(-7.3,-4.2),(-5.2,-6.1),(-2.6,-6.95),(0,-7.1),(2.6,-6.95),(5.2,-6.05),(7.3,-4.1),(8.5,-2.),(8.4,-.6),(7.6,-1.5),(5.8,-2.95),(3.,-3.6),(0,-3.72),(-3.,-3.65),(-5.8,-3.05),(-7.6,-1.65),(-8.4,-.8)],CREAM,1.5,base=.74,k=.3,grad=(-.14,-.08))
    for q in([(-7.7,-2.6),(-5.6,-4.7),(-2.8,-5.5)],[(-3.4,-4.4),(.2,-4.6),(3.2,-4.4)],[(2.2,-6.1),(4.8,-5.2),(7.,-3.1)]): A.line(cr(q,8),'#c2b8b2',ln*.6,over=bm)
    A.line(cr([(-8.2,-1.5),(-5.8,-3.55),(-3.,-4.1),(0,-4.2),(3,-4.05),(5.8,-3.45),(8.2,-1.3)],8),'#cfc6be',ln*.6,over=bm)
    hair(A,k,ox,oy,cu)
    # the headset
    for d in(-1,1):
        A.shape(cr([(d*7.7,-1.4),(d*9.1,-2),(d*9.8,-0.5),(d*9.9,2.9),(d*9.2,6.1),(d*7.7,5.7)],8,True),ramp('#0a0a10','#1a1b24','#2c2e3a','#4a4d5e'),bev=max(2,k*.9),base=.34,k=.6,ink=INK)
        A.shape(cr([(d*9.,-2.2),(d*11.2,-2),(d*12.4,0.1),(d*12.5,3.5),(d*11.4,6.1),(d*9.3,6.5),(d*9.7,2.5)],8,True),BLACK,bev=max(2,k*1.3),base=.3,k=.42,gloss=.25,ink=INK,shadow=max(1,int(k*.3)))
        g=None if eyes!='fire' else A.shape(cr([(d*11.,-0.4),(d*11.75,0.9),(d*11.8,3.1),(d*11.1,4.4),(d*10.75,2.1)],8,True),GOLD,bev=max(1.3,k*.3),base=.6,k=.8,gloss=.5,ink='#3a1a06')
        if g is not None: A.em[g]=.7
    return A
def torso():
    k=3; A=Fine(66,72); A.at(k,33,8); S=lambda p,R,b,**o: A.shape(cr(p,6,True),R,bev=b,ink=INK,**o)
    A.shape(rect(-2.6,-2.6,5.2,5),SKIN,bev=4,base=.34,k=.4,ink=INK)
    t=S([(-4.6,.2),(4.6,.2),(4.8,17),(-4.8,17)],WHITE,5,base=.68,k=.35); A.shape(cr([(-2.4,0),(2.4,0),(0,2.8)],4,True),SKIN,bev=3,base=.52,k=.4,ink='#a49ec4')
    for q in([(-2.8,6),(0,7.2),(2,6.4)],[(-3,11),(-.6,12.4),(2.8,11.2)],[(1,3),(1.6,9)],[(-3,15),(0,14),(3,15.2)]): A.line(cr(q,6),'#b4aed0',1.2,over=t)
    for d in(-1,1):
        G=lambda p:[(d*x,y)+tuple(r) for x,y,*r in p]; m=S(G([(3.,-.6,1),(7.6,1),(8.2,6),(7.6,12),(8,17.4,1),(3.4,17.4,1),(3.6,9),(5.4,5)]),NAVY,6,base=.44,k=.6,grad=(-.1,-.15),shadow=2); A.line([(d*x,y) for x,y in cr([(3.7,17.2),(3.9,9.4),(5.6,5.2)],8)],'#ffc832',1.6,over=m)
        l=S(G([(2.4,-.8,1),(5.,0),(7.2,3.6),(5.6,5.6,1),(4.6,9.4,1),(3.,4.4)]),NAVY,4,base=.62,k=.55,shadow=2); A.line([(d*x,y) for x,y in cr([(5.2,.2),(7.2,3.6),(5.6,5.6),(4.6,9.2)],6)],'#ffd45c',1.7); A.line([(d*x,y) for x,y in cr([(2.5,-.6),(3.1,4.4),(4.5,9)],6)],'#0b1030',1.2)
        A.shape(rect(4.8 if d>0 else -7.6,12.4,2.8,.9),NAVY,bev=2,base=.25,k=.3,ink='#0b1030')
        for y in(10.8,14.2): A.shape(circ(-4.7,y,.7),GOLD,bev=2,base=.7,k=.9,gloss=.7,ink='#3a1a06') if d<0 else None
    A.shape([(5.2,6.4),(7.4,6.),(7.2,8),(5.4,8.2)],WHITE,bev=2,base=.85,k=.3,ink='#565080'); return A
def flap():
    k=3; A=Fine(40,44); A.at(k,20,2); m=A.shape(cr([(-3.4,0,1),(3.4,0,1),(4.2,6),(4.4,12.4,1),(0,13.2),(-5,12.2,1),(-4,6)],6,True),NAVY,bev=6,base=.36,k=.6,ink=INK); A.line(cr([(4.3,12),(0,12.7),(-4.7,11.8)],6),'#ffc832',2.4,over=m); A.line(cr([(-.6,1),(-.2,6),(.4,12)],6),'#0b1030',1.3,over=m); A.line(cr([(.1,1),(.6,6),(1.1,12)],6),'#5268b8',1.,over=m); return A
def legs(wide):
    k=3; A=Fine(90,66); A.at(k,45,2); w=3.2 if not wide else 5.4; f=3.9 if not wide else 9.2
    for d in(-1,1):
        m=A.shape(taper([(d*2.6,0),(d*w*1.05,6.4),(d*f*.96,13.6)],2.9,2.3,10),TROU,bev=5,base=.36,k=.7,ink=INK); A.line(cr([(d*2.2-.5,1),(d*w-.6,6.4),(d*f*.96-.6,13)],8),'#74789a',1.,over=m,alpha=.6); A.line(cr([(d*w-1.6,6.8),(d*w+.8,6.2)],4),'#0c0d16',1.2,over=m)
        X=lambda x:d*(f+x); sm=A.shape(cr([(X(-2.6),13,1),(X(2.2),13,1),(X(4.4),15.4),(X(5.),18,1),(X(-3.),18,1)],6,True),SHOE,bev=5,base=.62,k=.5,ink=INK); A.shape([(X(-3.1),17),(X(5.2),17),(X(5.2),18.7),(X(-3.1),18.7)],ramp('#7a420c','#e8a82c','#ffe07a'),bev=2,base=.6,k=.4,ink=INK); [A.line([(X(-.6+j*1.1),13.5+j*.5),(X(1.2+j*1.),14.+j*.45)],'#a09cb0',1.2,over=sm) for j in range(3)]
    A.shape(rect(-5.2,-.6,10.4,2.4),BLACK,bev=3,base=.4,k=.5,ink=INK); A.shape(rect(-1.4,-.7,2.8,2.6),GOLD,bev=3,base=.6,k=.8,gloss=.6,ink='#3a1a06'); return A
def uparm(): k=3; A=Fine(30,40); A.at(k,15,7); m=A.shape(taper([(0,0),(.2,4),(0,8.4)],2.7,2.2,10),NAVY,bev=6,base=.46,k=.75,ink=INK); A.line(cr([(-1.6,3),(0,3.8),(1.8,3.2)],6),'#161e4c',1.3,over=m); A.line(cr([(-1.4,6.6),(.2,7.2),(1.8,6.4)],6),'#161e4c',1.3,over=m); return A
def fore(kind):
    k=3; A=Fine(48,66); A.at(k,24,7); m=A.shape(taper([(0,0),(-.1,3),(0,6.4)],2.3,2.7,10),NAVY,bev=6,base=.48,k=.75,ink=INK); A.line(cr([(-1.6,1.4),(0,2.4),(1.8,1.6)],6),'#161e4c',1.2,over=m); A.shape(rect(-2.9,5.6,5.8,1.5),GOLD,bev=2,base=.6,k=.7,gloss=.5,ink='#3a1a06'); A.shape(rect(-2.6,7.,5.2,1.3),WHITE,bev=2,base=.8,k=.3,ink='#565080')
    if kind=='mic':
        A.shape(rect(-1.,9.2,2,7.4,.5),BLACK,bev=3,base=.4,k=.8,gloss=.5,ink=INK); A.shape(rect(-1.9,15.6,3.8,1.3),GOLD,bev=2,base=.6,k=.8,gloss=.6,ink='#3a1a06'); g=A.shape(circ(0,18.,2.7,2.5),ramp('#16182a','#3a4060','#7c86ac','#c8d2f0','#ffffff'),bev=6,base=.46,k=.8,gloss=.6,ink=INK)
        for q in range(-3,4): A.line([(q*.9-2.5,15.6),(q*.9+2.5,20.5)],'#16182a',.8,over=g,alpha=.6); A.line([(q*.9+2.5,15.6),(q*.9-2.5,20.5)],'#16182a',.8,over=g,alpha=.6)
    if kind=='open':
        for a,l in((-.5,3.6),(-.18,4.6),(.14,4.7),(.46,4.)): A.shape(taper([(math.sin(a)*1.6,9.6),(math.sin(a)*(3+l*.6),10.+math.cos(a)*l)],.95,.75,8),SKIN,bev=2.5,base=.6,k=.5,ink='#5a2c28')
        A.shape(taper([(-1.6,9),(-4.4,10.6)],1.,.8,8),SKIN,bev=2.5,base=.6,k=.5,ink='#5a2c28'); A.shape(circ(0,9.6,2.4,2.2),SKIN,bev=5,base=.6,k=.45,ink='#5a2c28')
    else:
        A.shape(circ(0,10.,2.4,2.15),SKIN,bev=5,base=.58,k=.5,ink='#5a2c28'); [A.line([(q,9.6),(q+.1,11.5)],'#8a4838',1.2) for q in(-1.05,0,1.05)]; A.shape(taper([(-2.,9.1),(-.8,10.3),(1.,10.)],.78,.66,8),SKIN,bev=2.5,base=.7,k=.4,ink='#5a2c28')
    return A
def mouse(A,x,y,a=0.,q=1.):
    """The gaming mouse he is never without, seen from underneath, the way he holds it up."""
    R=lambda p:[(x+(u*math.cos(a)-v*math.sin(a))*q,y+(u*math.sin(a)+v*math.cos(a))*q)+tuple(e) for u,v,*e in p]
    A.shape(cr(R([(-2.5,-4.3),(0,-4.9),(2.5,-4.3),(3.1,-1.4),(2.8,2.4),(1.8,4.6),(0,5.),(-1.8,4.6),(-2.8,2.4),(-3.1,-1.4)]),8,True),BLACK,bev=5,base=.34,k=.8,gloss=.55,ink=INK)
    m=A.shape(cr(R([(-1.7,-3.5),(0,-3.9),(1.7,-3.5),(2.1,-1),(1.9,1.9),(1.1,3.7),(0,3.95),(-1.1,3.7),(-1.9,1.9),(-2.1,-1)]),8,True),ramp('#4a5a72','#6c8098','#94a8bc','#bccbd8','#e4eef4'),bev=3,base=.56,k=.6,ink='#1a2030')
    A.line(R([(-1.8,-1.7),(1.8,-1.7)]),'#4a5a72',1.1,over=m); A.line(R([(-1.7,1.9),(1.7,1.9)]),'#4a5a72',1.1,over=m); A.shape(cr(R(circ(0,.1,1.25,1.25,n=14)),4,True),BLACK,bev=2,base=.4,k=.7,ink=None,clip=m); A.shape(cr(R(circ(0,.1,.7,.7,n=12)),4,True),ramp('#6c8098','#bccbd8','#ffffff'),bev=2,base=.7,k=.6,ink=None,clip=m); g=A.shape(cr(R(circ(0,-2.7,.42,.42,n=10)),4,True),LIT,bev=1.5,base=.9,k=.2,ink=None,clip=m); A.em[g]=1
def mouseAlone(): A=Fine(40,46); A.at(3*.72,20,23); mouse(A,0,0,.0,1.12); return A
def sleeve(A):
    m=A.shape(taper([(0,0),(-.1,3),(0,6.4)],2.35,2.75,10),NAVY,bev=6,base=.48,k=.75,ink=INK); A.line(cr([(-1.6,1.4),(0,2.4),(1.8,1.6)],6),'#161e4c',1.2,over=m); A.line(cr([(-1.9,3.8),(-.2,4.6),(1.6,4.1)],6),'#161e4c',1.,over=m)
def hand(kind,light):
    """A hand at the end of his sleeve, pointing down the page; `light` is where the light is once the arm has been turned."""
    k=3; q=.72; A=Fine(66,92); A.L=np.array(light)/np.hypot(*light); A.at(k,33,8); sleeve(A); A.shape(cr([(-1.55,6.2),(1.55,6.2),(1.6,9.),(-1.6,9.)],4,True),SKIN,bev=5,base=.54,k=.5,ink='#5a2c28'); A.shape(rect(-3.,5.5,6,1.4),GOLD,bev=2,base=.6,k=.7,gloss=.5,ink='#3a1a06'); A.shape(rect(-2.7,6.7,5.4,.95),WHITE,bev=2,base=.8,k=.3,ink='#565080'); I2='#5a2c28'; A.at(k*q,33,8+8.*k*(1-q)) # the hand itself is smaller, hung from the same wrist
   
    fin=lambda p,w,b=.62: A.shape(taper(p,w,w*.82,10,bulge=w*.08),SKIN,bev=3,base=b,k=.6,gloss=.12,ink=I2)
    if kind=='palm':
        F=[([(-2.35,13.2),(-3.1,16.),(-3.75,18.7)],.98),([(-.75,13.9),(-1.,17.),(-1.3,20.2)],1.04),([(.95,13.8),(1.2,16.8),(1.45,19.7)],1.),([(2.5,12.9),(3.3,15.2),(4.1,17.5)],.86)]
        for p,w in F:
            q=cr(p,10); m=fin(p,w); A.shape(circ(*q[-1],w*.86,w*.86),SKIN,bev=3,base=.68,k=.6,ink=None); a,b=q[len(q)//3],q[2*len(q)//3]
            for u in(a,b): A.line([(u[0]-w*.55,u[1]-.08),(u[0]+w*.55,u[1]+.08)],'#b06a52',1.,over=m)
            e=q[-1]; A.line([(e[0]+math.cos(t)*w*.92,e[1]+math.sin(t)*w*.92) for t in np.linspace(.15,2.99,14)],I2,1.)
        fin([(-1.6,10.2),(-4.1,11.5),(-5.9,13.9)],1.2); A.shape(circ(-5.8,13.8,.98,.98),SKIN,bev=3,base=.68,k=.6,ink=None); A.line([(-5.8+math.cos(t)*1.05,13.8+math.sin(t)*1.05) for t in np.linspace(.6,3.6,14)],I2,1.)
        m=A.shape(cr([(-2.2,8.6),(2.,8.6),(3.3,10.6),(3.35,13.2),(1.8,14.5),(-.6,14.8),(-2.9,14.),(-3.2,11.6)],8,True),SKIN,bev=9,base=.6,k=.5,ink=I2); 
        for p,w in F: x,y=p[0]; A.shape(circ(x*.98,y+.35,w*.84,.8),SKIN,bev=4,base=.66,k=.45,ink=None)
        A.shape(cr([(-2.9,10.2),(-1.2,9.4),(-.5,11.2),(-1.6,12.9),(-3.1,12.4)],8,True),SKIN,bev=6,base=.7,k=.45,ink=None)
        for p in([(-2.7,13.),(-1.,12.6),(-.3,10.9),(-.9,9.2)],[(-2.8,13.4),(-.4,13.),(1.9,11.9)],[(-1.,14.),(1.2,13.7),(3.,12.7)]): A.line(cr(p,8),'#b06a52',1.1)
    else:
        A.shape(cr([(-2.4,8.6),(2.2,8.6),(3.4,11),(3.1,14.4),(-2.8,14.4),(-3.3,11)],8,True),SKIN,bev=7,base=.46,k=.5,ink=I2); mouse(A,.1,15.1,-.14,1.18)
        for y,l in((13.6,3.),(15.6,3.1),(17.5,2.7)): m=fin([(4.4,y-.5),(3.4,y),(4.3-l,y+.2)],.92,.66); A.line([(2.9,y-.55),(2.75,y+.65)],'#b06a52',1.,over=m)
        m=fin([(-2.2,9.8),(-4.3,12.),(-4.1,14.8),(-2.3,16.6)],1.15,.66); A.line([(-4.8,13.4),(-3.1,13.7)],'#b06a52',1.,over=m)
    return A
TH=math.radians(24) # how far his forearm climbs for the thumbs up
def thumb():
    """His thumbs up, drawn the way it is seen: forearm coming in from the body, four fingers curled shut and stacked, the thumb straight up."""
    k=3; q=.86; A=Fine(76,74); ex,ey=9,54; I2='#5a2c28'; c,n=math.cos(TH),math.sin(TH); D=lambda p:[(x*c+y*n,-x*n+y*c)+tuple(r) for x,y,*r in p]; A.at(k,ex,ey)
    m=A.shape(D(taper([(0,0),(3,.05),(6.4,0)],2.35,2.75,10)),NAVY,bev=6,base=.5,k=.75,ink=INK); A.line(D(cr([(1.4,-1.7),(2.3,0),(1.6,1.8)],6)),'#161e4c',1.2,over=m); A.line(D(cr([(3.7,-1.9),(4.6,.1),(4.1,1.8)],6)),'#161e4c',1.,over=m)
    A.shape(D(rect(6.4,-1.55,3.6,3.1)),SKIN,bev=5,base=.52,k=.5,ink=I2); A.shape(D(rect(5.5,-3.,1.4,6)),GOLD,bev=2,base=.6,k=.7,gloss=.5,ink='#3a1a06'); A.shape(D(rect(6.7,-2.7,.95,5.4)),WHITE,bev=2,base=.8,k=.3,ink='#565080')
    A.at(k*q,ex+12.1*k*c,ey-12.1*k*n+.6)
    A.shape(cr([(-3.3,-1.9),(-1.2,-3.2),(2.2,-3.1),(3.5,-1.6),(3.5,3.),(2.2,4.1),(-1.,4.1),(-3.1,2.7),(-3.9,.6)],8,True),SKIN,bev=7,base=.46,k=.5,ink=I2)
    # the thumb: thick at the root, straight, its tip leaning back a touch
    t=A.shape(cr([(-3.6,.2),(-3.4,-2.),(-3.,-3.8),(-2.95,-5.6),(-3.3,-7.4),(-3.,-8.6),(-1.85,-9.1),(-.65,-8.6),(-.15,-7.3),(-.1,-5.6),(.1,-4.),(.7,-2.6),(.2,.4),(-1.6,1.4)],8,True),SKIN,bev=5,base=.64,k=.6,gloss=.12,ink=I2)
    A.line(cr([(-2.8,-5.6),(-1.6,-5.3),(-.3,-5.7)],6),'#b06a52',1.1,over=t); A.line(cr([(-2.7,-3.3),(-1.4,-2.9),(0,-3.4)],6),'#c88468',1.,over=t); A.line(cr([(-2.25,-7.9),(-2.35,-7.),(-2.15,-6.3)],6),'#fff4e2',1.2,over=t)
    # heel of the thumb running down into the palm
    A.shape(cr([(-3.2,-1.6),(-1.4,-2.6),(.1,-1.6),(.2,.8),(-.7,2.7),(-2.2,2.7),(-3.4,1.2)],8,True),SKIN,bev=6,base=.64,k=.45,ink=None)
    # four fingers, folded over, tips tucked against the palm
    for y,x0,x1,w in((3.35,.1,2.9,.86),(1.75,-.45,3.45,.96),(.05,-.6,3.75,1.),(-1.7,-.35,3.65,1.02)):
        m=A.shape(cr([(x0+.2,y-w),(x1-1.,y-w*1.02),(x1,y-w*.55),(x1+.15,y+.1),(x1-.15,y+w*.7),(x1-1.1,y+w),(x0+.3,y+w*.95),(x0-.45,y+w*.35),(x0-.45,y-w*.4)],8,True),SKIN,bev=3.4,base=.62,k=.62,gloss=.14,ink=I2); A.line(cr([(x1-1.35,y-w*.75),(x1-1.1,y),(x1-1.35,y+w*.75)],6),'#b06a52',1.,over=m)
    A.line(cr([(-1.,3.4),(-1.15,1.8),(-1.3,.2),(-1.,-1.7)],8),'#b06a52',1.,over=None,alpha=.55)
    return A
def bigfist():
    """His left fist, near enough to touch, closed round the cloth."""
    A=Art(170,170); A.at(1,0,0); m=A.shape(cr([(126,0,1),(170,6,1),(170,120,1),(132,128,1),(118,64)],8,True),NAVY,bev=16,base=.46,k=.7,ink=INK); A.shape(cr([(112,8,1),(130,2,1),(140,64),(136,128,1),(116,126,1),(108,66)],8,True),GOLD,bev=8,base=.56,k=.8,gloss=.6,ink='#3a1a06'); A.shape(cr([(102,16,1),(116,12,1),(122,66),(118,122,1),(104,118,1),(96,66)],8,True),WHITE,bev=7,base=.78,k=.35,ink='#565080')
    A.shape(cr([(104,18),(60,14),(26,30),(18,66),(28,100),(62,118),(106,114)],10,True),SKIN,bev=20,base=.5,k=.5,ink='#4a2420')
    for i,(x,y,w,h) in enumerate([(14,18,62,27),(6,43,66,28),(8,69,64,27),(18,94,56,24)]): q=A.shape(cr([(x+8,y,1),(x+w-10,y-2),(x+w,y+h*.4),(x+w-8,y+h-2),(x+8,y+h),(x-2,y+h*.55)],8,True),SKIN,bev=11,base=.56,k=.7,gloss=.12,ink='#4a2420',shadow=3); A.line(cr([(x+w*.52,y+4),(x+w*.58,y+h*.5),(x+w*.5,y+h-4)],6),'#a86a54',2.,over=q); A.line(cr([(x+w*.6,y+5),(x+w*.66,y+h*.5),(x+w*.58,y+h-5)],6),'#fde2c4',1.4,over=q)
    A.shape(cr([(104,30),(78,24),(52,40),(46,58),(58,68),(80,58),(106,64)],10,True),SKIN,bev=11,base=.66,k=.6,gloss=.12,ink='#4a2420',shadow=4); A.shape(cr([(50,44),(62,40),(66,54),(54,62),(48,56)],8,True),SKIN,bev=5,base=.92,k=.3,ink='#a86a54'); A.line(cr([(84,34),(88,46),(84,56)],6),'#a86a54',2.); return A

# ───────── the bus ─────────
def lamp(A,x,y,r): A.shape(circ(x,y,r+5),GOLD,bev=6,base=.55,k=.9,gloss=.7,ink=INK,shadow=3); A.shape(circ(x,y,r+.5),BLACK,bev=2,base=.2,k=.2,ink=INK); m=A.shape(circ(x,y,r-1),LIT,bev=r*.8,base=.85,k=.25,ink=None); A.em[m]=1; [A.line([(x-r+2+q,y-r+3),(x-r+2+q,y+r-3)],'#ffe89a',1.,over=m,alpha=.6) for q in range(4,int(2*r-3),5)]
def glass(A,x,y,w,h,heads=4,seed=0,r=4,s=1.):
    A.shape(rect(x-4,y-4,w+8,h+8,r+2),GOLD,bev=4,base=.5,k=.8,gloss=.4,ink=INK); m=A.shape(rect(x,y,w,h,r),LIT,bev=6,base=.72,k=-.25,grad=(0,-.3),ink=INK); A.em[m]=.35; R=random.Random(seed)
    for i in range(heads):
        X=x+w*(i+.5)/heads+R.uniform(-2,2); q=R.uniform(6.5,8)*s; Y=y+h-9*s-R.uniform(0,4); c='#3a1a14'; A.shape(circ(X,Y,q),ramp(c,c,'#5a2c1c'),bev=3,base=.5,k=.9,ink=None,clip=m); A.shape(cr([(X-14*s,y+h+4),(X-9*s,Y+q*.8),(X+9*s,Y+q*.8),(X+14*s,y+h+4)],6,True),ramp(c,c,'#5a2c1c'),bev=3,base=.5,k=.9,ink=None,clip=m); t=R.randrange(4)
        if t==0: A.shape(cr([(X-q*1.8,Y-q*.3),(X,Y-q*2.),(X+q*1.8,Y-q*.3)],6,True),ramp(c,c,'#5a2c1c'),bev=3,base=.5,k=.9,ink=None,clip=m)
        if t==1: A.shape(rect(X-q*1.05,Y-q*.8,q*2.1,q*.5),WHITE,bev=1.5,base=.7,k=.3,ink=None,clip=m)
        if t==2: A.shape(taper([(X+q*.8,Y+q),(X+q*2.,Y-q*2)],2.2*s,1.6*s,6),ramp(c,c,'#5a2c1c'),bev=2,base=.5,k=.9,ink=None,clip=m)
    for a,b in((.14,.26),(.32,.36)): g=A.mask([(x+w*a+h*.35,y),(x+w*b+h*.35,y),(x+w*b-h*.35,y+h),(x+w*a-h*.35,y+h)])&m; A.rgb[g]=A.rgb[g]*.68+np.array([255,252,232])*.32
def bandW(A,p,fold,ew=2.6):
    m=A.shape(p,WHITE,bev=7,base=.7,k=.4,grad=(-.12,-.12),ink=INK,shadow=4); [ (A.line(cr(q,8),'#a49ec4',1.7,over=m),A.line([(x,y+2) for x,y in cr(q,8)],'#ffffff',1.2,over=m)) for q in fold]; return m
def badge(A,x,y,r):
    """The button everybody knows him by, in gold, bolted to the front."""
    A.shape(circ(x,y,r,n=48),GOLD,bev=r*.2,base=.5,k=.95,gloss=.8,ink=INK,shadow=max(1,int(r*.09)))
    for i in range(16): a=i/16*6.2832; A.shape(circ(x+math.cos(a)*r*.88,y+math.sin(a)*r*.88,max(1.2,r*.045)),GOLD,bev=2,base=.78,k=1,ink='#7a420c' if r>30 else None)
    A.shape(circ(x,y,r*.77,n=44),BLACK,bev=2,base=.2,k=.2,ink=INK); A.shape(circ(x,y,r*.72,n=44),NAVY,bev=r*.3,base=.42,k=.6,gloss=.35,ink=INK); A.line([(x+math.cos(a)*r*.62,y+math.sin(a)*r*.62) for a in np.linspace(3.3,5.2,20)],'#88a0e4',max(1,r*.035))
    t=[(x-r*.27,y-r*.44,1),(x+r*.5,y,1),(x-r*.27,y+r*.44,1)]; A.shape(cr([(u+r*.04,v+r*.05,1) for u,v,_ in t],1,True),NAVY,bev=2,base=.1,k=.1,ink=None); m=A.shape(cr(t,1,True),WHITE,bev=r*.12,base=.8,k=.4,ink=INK); A.em[m]=.6
def busF():
    W,H,c=420,430,210; A=Art(W,H); M=lambda p:[(2*c-x,y)+tuple(r) for x,y,*r in p]
    for d in(-1,1): X=c+d*118; A.shape(rect(X-30,364,60,60,8),BLACK,bev=10,base=.3,k=.6,ink=INK); [A.line([(X-28,370+j*8),(X,376+j*8),(X+28,370+j*8)],'#06060e',2.6) for j in range(7)]
    for i in range(9): A.shape(rect(c-128+i*30.4,20,6,30),GOLD,bev=3,base=.4,k=.8,ink=INK)
    A.shape(rect(c-140,14,280,9,3),GOLD,bev=4,base=.58,k=.9,gloss=.6,ink=INK)
    b=A.shape(cr([(c-150,44,1),(c+150,44,1),(c+172,64),(c+176,120),(c+178,240),(c+184,384,1),(c-184,384,1),(c-178,240),(c-176,120),(c-172,64)],8,True),NAVY,bev=20,base=.4,k=.55,grad=(-.14,-.2),tex=.05,tsx=30,ink=INK)
    for d in(-1,1): A.shape(rect(c+d*172-5,76,10,300,2),GOLD,bev=4,base=.52,k=.8,gloss=.4,ink=INK); [A.shape(circ(c+d*160,y,2.4),GOLD,bev=2,base=.65,k=.9,ink=None) for y in range(120,366,17)]
    A.shape(rect(c-160,48,320,58,8),GOLD,bev=7,base=.5,k=.85,gloss=.6,ink=INK); s=A.shape(rect(c-150,56,300,42,3),BLACK,bev=4,base=.12,k=-.4,ink=INK)
    for y in range(60,96,4):
        for x in range(c-146,c+148,4): A.rgb[y:y+2,x:x+2]=(34,28,30)
    glass(A,c-152,118,144,58,5,3); glass(A,c+8,118,144,58,5,8); glass(A,c-152,226,144,72,4,5,s=1.25); glass(A,c+8,226,144,72,4,11,s=1.25)
    bandW(A,cr([(c-184,186,1),(c,180),(c+184,186,1),(c+186,218,1),(c,212),(c-186,218,1)],10,True),[[(c-180,210),(c-120,200),(c-60,206)],[(c-150,192),(c-90,196),(c-50,190)],[(c+60,190),(c+110,200),(c+180,192)],[(c+80,208),(c+130,204),(c+170,212)]])
    for y in(188.5,212.5): A.line(cr([(c-184,y+1),(c,y-4),(c+184,y+1)],10),'#e8a82c',3.4)
    A.shape(rect(c-122,310,244,52,4),BLACK,bev=4,base=.16,k=-.4,ink=INK); [A.shape(rect(c-118,314+j*9,236,5),GOLD,bev=2.5,base=.5,k=.9,ink=None) for j in range(5)]
    for d in(-1,1): lamp(A,c+d*142,328,22); A.shape(circ(c+d*142,366,8,5),ramp('#6a2008','#e8641a','#ffb04a','#fff0c8'),bev=4,base=.5,k=.7,ink=INK)
    A.shape(cr([(c-196,366,1),(c+196,366,1),(c+200,378),(c+194,392,1),(c-194,392,1),(c-200,378)],6,True),GOLD,bev=9,base=.5,k=.95,gloss=.8,ink=INK); [A.shape(circ(c-180+i*20,379,2.8),GOLD,bev=2,base=.75,k=1,ink='#7a420c') for i in range(19) if abs(i-9)>2]
    A.shape(rect(c-40,366,80,26,3),NAVY,bev=4,base=.36,k=.5,ink=INK)
    for d in(-1,1): A.line([(c+d*176,232),(c+d*198,240)],INK,8); A.line([(c+d*176,232),(c+d*198,240)],'#e8a82c',4); A.shape(circ(c+d*200,258,9,19),GOLD,bev=6,base=.5,k=.8,gloss=.6,ink=INK); A.shape(circ(c+d*200,258,5.6,15),GLASS,bev=6,base=.55,k=.8,gloss=.5,ink=INK)
    badge(A,c,199,52); return A
def busS():
    """Side on, nose to the right."""
    W,H=560,290; A=Art(W,H); 
    for x in(130,428): A.shape([(x+math.cos(a)*46,226+math.sin(a)*46) for a in np.linspace(math.pi,2*math.pi,30)]+[(x+46,250),(x-46,250)],BLACK,bev=8,base=.1,k=.2,ink=INK)
    A.shape(rect(20,30,470,8,3),GOLD,bev=4,base=.58,k=.9,gloss=.6,ink=INK); [A.shape(rect(40+i*36,34,5,18),GOLD,bev=3,base=.4,k=.8,ink=INK) for i in range(13)]
    body=[(16,60),(24,48,1),(500,48,1),(520,58),(526,120),(530,150),(540,176),(544,226),(540,240,1),(478,240,1),(474,216),(456,186),(428,176),(400,186),(382,216),(378,240,1),(180,240,1),(176,216),(158,186),(130,176),(102,186),(84,216),(80,240,1),(16,240,1),(12,150)]
    A.shape(cr(body,8,True),NAVY,bev=16,base=.44,k=.5,grad=(-.08,-.26),tex=.05,tsx=30,ink=INK); A.line([(20,54),(504,54)],'#ffd45c',3); 
    for i in range(6): glass(A,34+i*76,64,64,42,2,i+20,s=.95)
    A.shape(cr([(492,62,1),(508,62),(515,106,1),(492,106,1)],6,True),GOLD,bev=4,base=.5,k=.8,ink=INK); m=A.shape(cr([(496,66,1),(505,66),(511,102,1),(496,102,1)],6,True),LIT,bev=5,base=.75,k=-.2,ink=INK); A.em[m]=.35
    A.shape(rect(120,152,240,24,4),GOLD,bev=5,base=.5,k=.8,gloss=.5,ink=INK); A.shape(rect(125,156,230,16,2),BLACK,bev=3,base=.12,k=-.4,ink=INK)
    for i in range(3): glass(A,190+i*62,186,48,34,1,i+30,s=.9) if i<3 else None
    glass(A,34,152,48,40,1,41); glass(A,486,154,40,46,1,44,s=1.2) # cab
    A.shape(rect(376,150,0,0),GOLD) if False else None
    bandW(A,cr([(10,114,1),(270,110),(528,114,1),(532,146,1),(270,142),(10,146,1)],10,True),[[(20,136),(80,126),(150,134)],[(180,120),(240,128),(300,118)],[(330,136),(400,126),(470,134)],[(420,120),(470,126),(520,120)]]); [A.line(cr([(11,y+1),(270,y-3),(530,y+1)],10),'#e8a82c',3.2) for y in(117,142)]
    badge(A,430,130,25); 
    A.shape(rect(10,234,72,12,3),GOLD,bev=5,base=.5,k=.9,gloss=.6,ink=INK); A.shape(rect(178,234,202,12,3),GOLD,bev=5,base=.5,k=.9,gloss=.6,ink=INK); A.shape(rect(476,232,76,16,5),GOLD,bev=6,base=.5,k=.95,gloss=.8,ink=INK)
    A.shape(cr([(530,190,1),(546,194),(550,206),(546,218),(530,222,1)],6,True),GOLD,bev=5,base=.5,k=.9,ink=INK); m=A.shape(cr([(538,195),(547,199),(549,206),(547,213),(538,217)],6,True),LIT,bev=6,base=.9,k=.2,ink=None); A.em[m]=1
    for y in(176,206): A.shape(cr([(-1,y-9,1),(14,y-7,1),(14,y+7,1),(-1,y+9,1)],4,True),GOLD,bev=5,base=.44,k=.9,gloss=.6,ink=INK); m=A.shape(circ(2,y,3,7),LIT,bev=3,base=.9,k=.2,ink='#7a420c'); A.em[m]=1
    return A
def wheel():
    A=Art(84,84); A.shape(circ(42,42,39,n=40),BLACK,bev=9,base=.34,k=.7,ink=INK); [A.line([(42+math.cos(a)*36,42+math.sin(a)*36),(42+math.cos(a+.05)*41,42+math.sin(a+.05)*41)],'#06060e',3) for a in np.arange(0,6.28,.31)]; A.shape(circ(42,42,26),GOLD,bev=5,base=.5,k=.9,gloss=.6,ink=INK); A.shape(circ(42,42,20),NAVY,bev=5,base=.3,k=.5,ink=INK)
    for i in range(6): a=i*math.pi/3; A.shape(taper([(42,42),(42+math.cos(a)*21,42+math.sin(a)*21)],3.6,2.6,6),GOLD,bev=3,base=.55,k=.9,ink=INK)
    A.shape(circ(42,42,8),GOLD,bev=5,base=.6,k=.9,gloss=.8,ink=INK); return A
# ───────── places ─────────
def fbm(H,W,sc,oct=5,seed=0,ax=1.): 
    g=np.random.default_rng(seed); o=np.zeros((H,W),np.float32); a=1.; tot=0
    for i in range(oct): n=g.random((max(2,int(H/sc*ax)+3),max(2,int(W/sc)+3))).astype(np.float32); o+=a*cv2.resize(n,(W,H),interpolation=cv2.INTER_CUBIC); tot+=a; a*=.5; sc=max(2,sc/2)
    return o/tot
B4=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16.-.47
def dith(v,cols,d=1.): H,W=v.shape; n=len(cols); q=np.clip(np.floor(v*n+np.tile(B4,(H//4+1,W//4+1))[:H,:W]*d),0,n-1).astype(int); return np.array([hx(c) for c in cols],np.uint8)[q]
def rgba(rgb,m=None): return Image.fromarray(np.dstack([rgb,np.full(rgb.shape[:2],255,np.uint8) if m is None else (m*255).astype(np.uint8)]))
NIGHT=['#05060f','#080b1e','#0c1232','#121b4a','#1c2a68','#2c3c88','#4858ac','#7484cc']; DAWN=['#1a1040','#3a1a5c','#6c2a68','#a8425c','#e0704a','#ffa648','#ffd470','#fff4b8']
def sky(cols,seed,glow):
    H,W=330,620; yy,xx=np.mgrid[0:H,0:W]; v=glow*np.clip((yy/215.),0,1)**2.2+.12+.42*(fbm(H,W,150,6,seed,2.6)-.42)*np.clip(1.25-yy/230,0,1)+.1*np.exp(-(((xx-310)/220)**2+((yy-215)/70)**2)); a=dith(np.clip(v,0,.999),cols); R=random.Random(seed)
    for _ in range(330 if glow<.7 else 60): x,y=R.randrange(2,W-2),R.randrange(2,150); a[y,x]=hx(R.choice(['#ffffff','#c8d4ff','#8898e0','#ffe8b0']))
    return a
def houses(seed,h0,h1,cols,win,wmin,wmax,detail):
    """A row of harbour houses against the sky, some with sails and signs."""
    H,W=230,620; A=Art(W,H); R=random.Random(seed); x=-6
    while x<W:
        w=R.randrange(wmin,wmax); h=R.randrange(h0,h1); y=H-h; c=ramp(*cols); A.shape(rect(x,y,w,h+6),c,bev=4,base=.4,k=.35,grad=(-.2,-.3),tex=.06,seed=seed+x+9,ink=INK); t=R.randrange(4)
        if t==0: A.shape([(x-5,y+1),(x+w/2,y-R.randrange(16,34)),(x+w+5,y+1)],c,bev=4,base=.3,k=.6,ink=INK)
        elif t==1: A.shape(rect(x-3,y-6,w+6,8),c,bev=3,base=.55,k=.5,ink=INK); A.shape(rect(x+w*.6,y-22,8,18),c,bev=3,base=.4,k=.5,ink=INK)
        elif t==2: A.shape([(x+w/2+math.cos(a)*w*.42,y+math.sin(a)*w*.34) for a in np.linspace(math.pi,6.283,18)],c,bev=6,base=.45,k=.6,ink=INK); A.line([(x+w/2,y-w*.34),(x+w/2,y-w*.34-20)],INK,2)
        else: A.shape(rect(x+w*.3,y-14,w*.4,16),c,bev=3,base=.45,k=.5,ink=INK); A.line([(x+w*.5,y-14),(x+w*.5,y-36)],INK,2); A.shape([(x+w*.5,y-36),(x+w*.5+16,y-31),(x+w*.5,y-26)],ramp('#7a420c','#e8a82c'),bev=2,base=.5,k=.5,ink=INK)
        sx,sy=(9,13) if detail<2 else (15,20)
        for i in range(int((w-8)//sx)):
            for j in range(int((h-14)//sy)):
                if R.random()<win: X,Y=x+6+i*sx,y+8+j*sy; q=A.shape(rect(X,Y,sx*.5,sy*.5),LIT,bev=2,base=R.choice([.5,.7,.85]),k=.2,ink=INK if detail>1 else None); A.em[q]=.5
        x+=w+R.randrange(-2,3)
    return A
def floor(cols,seed,warm=0):
    """Wet planks and stone, seen low, with a road's gold lines and puddles holding the light."""
    H,W=120,620; yy,xx=np.mgrid[0:H,0:W].astype(float); z=60/(yy+9); X=(xx-310)*z*.55; Z=z*30; row=np.floor(Z*.9); off=np.where(row%2==0,0,14); tile=np.floor((X+off)/28); r=np.sin(tile*12.9+row*78.2)*43758.5; r-=np.floor(r); seam=(np.abs((X+off)/28-tile)<.035*z**.3)|(np.abs(Z*.9-row)<.07)
    pud=fbm(H,W,90,4,seed,4.); wet=np.clip((pud-.5)*7,0,1); v=.27+.12*(r-.5)+.1*(fbm(H,W,14,3,seed+1)-.5)+.3*wet*np.exp(-((xx-310)/210)**2)+(.16 if warm else 0)*np.exp(-((xx-310)/200)**2)-yy/H*.08; v=np.where(seam&(wet<.6),v-.13,v); a=dith(np.clip(v,0,.999),cols,.9)
    for d in(-1,1): l=(np.abs(X-d*47)<2.2)&(np.floor(Z*.45)%2==0)&(wet<.75); a[l]=(np.array(hx('#e8a82c'))*(.55 if not warm else .9)).astype(np.uint8)
    a[0:2]=hx(cols[-3]); return a
def stop():
    A=Art(110,230); A.shape(rect(50,40,9,186),BLACK,bev=4,base=.4,k=.8,gloss=.5,ink=INK); A.shape(cr([(34,218,1),(74,218,1),(82,229,1),(26,229,1)],4,True),BLACK,bev=5,base=.4,k=.7,ink=INK); [A.shape(rect(47,y,15,5),GOLD,bev=2,base=.55,k=.8,ink=INK) for y in(120,206)]
    A.shape(circ(54,38,35,n=40),GOLD,bev=6,base=.52,k=.9,gloss=.6,ink=INK); m=A.shape(circ(54,38,29,n=40),NAVY,bev=6,base=.4,k=.4,ink=INK); A.at(1,54,40); A.shape(rect(-18,-16,36,28,6),GOLD,bev=5,base=.6,k=.7,gloss=.5,ink=INK); A.shape(rect(-14,-11,28,11,2),NAVY,bev=3,base=.25,k=.4,ink=INK); [A.shape(circ(x,14,4.4),BLACK,bev=3,base=.4,k=.7,ink=INK) for x in(-10,10)]; [A.shape(circ(x,6,2.6),LIT,bev=2,base=.9,k=.2,ink=None) for x in(-12,12)]; A.at()
    A.shape(rect(6,80,98,30,4),GOLD,bev=5,base=.5,k=.8,gloss=.5,ink=INK); A.shape(rect(11,85,88,20,2),BLACK,bev=3,base=.1,k=-.4,ink=INK); return A
def moon(hit=False,q=1.):
    n=int(230*q); A=Art(n,n); c=n/2; m=A.shape(circ(c,c,108*q,n=90),ramp('#6c5c78','#9c8c94','#c8b89c','#e4d6b0','#f6ecc8','#fffbe8'),bev=62*q,base=.6,k=.24,tex=.1,tsx=34*q,ink=None); R=random.Random(5); CR=ramp('#8c7c84','#b8a896','#d8c8a4')
    def hole(x,y,r): A.shape(circ(x*q,y*q,r*q,n=36),CR,bev=r*q*.6,base=.5,k=-.7,ink=None,clip=m); A.line([(x*q+math.cos(a)*r*q,y*q+math.sin(a)*r*q) for a in np.linspace(.2,2.4,16)],'#fffbe8',1.6*q**.6,over=m); A.line([(x*q+math.cos(a)*r*q,y*q+math.sin(a)*r*q) for a in np.linspace(3.4,5.4,16)],'#84748a',1.2*q**.6,over=m)
    big=((60,70,17),(148,56,11),(96,150,14),(170,120,19),(50,128,9),(128,186,10),(108,46,7),(180,164,8),(80,190,6))
    for x,y,r in big:
        if not(hit and math.hypot(x-115,y-115)<72): hole(x,y,r)
    if q>1: # small craters and dust, only worth painting close to
        S=random.Random(8)
        for _ in range(64):
            a,d=S.uniform(0,6.283),S.uniform(20,102)
            x,y,r=115+math.cos(a)*d,115+math.sin(a)*d,S.uniform(1.1,3.6)
            if (hit and d<66) or any(math.hypot(x-u,y-v)<w+r+2 for u,v,w in big): continue
            hole(x,y,r)
        A.speck(m,'#a89880',.012,4); A.speck(m,'#fffbe8',.01,6)
    if hit:
        for i in range(19):
            a=i/19*6.283+R.uniform(-.1,.1); x,y=c+math.cos(a)*40*q,c+math.sin(a)*40*q; p=[(x,y)]; L=R.randrange(3,8)
            for j in range(L):
                a+=R.uniform(-.5,.5); x+=math.cos(a)*11*q; y+=math.sin(a)*11*q; p.append((x,y))
                if j==1 and i%2: b=a+R.choice([-.8,.8]); A.line([(x,y),(x+math.cos(b)*12*q,y+math.sin(b)*12*q)],'#5a4a68',2.*q**.7,over=m)
            for j in range(len(p)-1): w=(3.8*(1-j/len(p))+.8)*q**.7; A.line(p[j:j+2],'#4a3a58',w,over=m); A.line([(u+1.3*q,v+1.3*q) for u,v in p[j:j+2]],'#fffbe8',1.*q**.5,over=m)
        P=cr([(c-34*q,c-52*q,1),(c+58*q,c,1),(c-34*q,c+52*q,1)],1,True); G=lambda g:[(c+(x-c)*g,c+(y-c)*g) for x,y in P]; r2=random.Random(2)
        for i in range(30): # rock thrown up round the edge
            e=i/30*3; k=int(e); f=e-k; T=G(1.24); x,y=T[k][0]*(1-f)+T[(k+1)%3][0]*f,T[k][1]*(1-f)+T[(k+1)%3][1]*f; z=r2.uniform(4,9)*q; A.shape([(x+math.cos(t+i)*z*r2.uniform(.6,1),y+math.sin(t+i)*z*r2.uniform(.6,1)) for t in np.arange(0,6.28,1.05)],ramp('#7a6a80','#b0a090','#e4d6b0','#fffbe8'),bev=3*q,base=.5,k=.9,ink='#4a3a58',clip=m,shadow=int(2*q))
        A.shape(G(1.2),ramp('#7a6a80','#b8a890','#fffbe8','#ffffff'),bev=9*q,base=.55,k=.8,ink='#4a3a58',clip=m); A.shape(P,ramp('#1c1030','#2a1c3c','#4a3858','#7a6478'),bev=18*q,base=.36,k=-1.,ink='#1c1030',clip=m)
        for g in(.8,.6,.4): A.line(G(g)+[G(g)[0]],'#6c5870',1.2*q**.5)
    return A
def clouds():
    for i in range(7):
        R=random.Random(i+2); W,H=260,110; yy,xx=np.mgrid[0:H,0:W]; hgt=np.zeros((H,W)); m=np.zeros((H,W),bool); L=np.zeros((H,W))
        for k in range(28): u=R.uniform(-1,1); rr=(30-18*abs(u))*R.uniform(.55,1.05); x=W/2+u*98; y=80-R.uniform(0,36)*(1-abs(u))-rr*.35; d=np.hypot((xx-x)/rr,(yy-y)/(rr*.86)); n=(d<1)&(yy<88+3*np.sin(xx*.09+i)); li=np.clip((-(xx-x)*.3-(yy-y)*.95)/rr,-1,1); q=n&(~m|(rr*(1-d)>hgt)); hgt[q]=(rr*(1-d))[q]; L[q]=li[q]; m|=n
        v=np.clip(.42+L*.42+(60-yy)/190+.22*(fbm(H,W,16,3,i)-.5),0,.999); put(f'cloud{i}',rgba(dith(v,['#10163c','#1a2458','#2a387c','#4a5aa4','#8088c4','#d8b48c','#ffe0a0','#fffbe8'],.35),m))
def space():
    H,W=330,620; n=fbm(H,W,170,6,31); n2=fbm(H,W,130,6,18); yy,xx=np.mgrid[0:H,0:W]; band=np.exp(-(((yy-165)-(xx-310)*.3)/90)**2); a=dith(np.clip(.03+band*.8*n+.3*(n2-.42),0,.999),['#03040c','#060918','#0a1028','#101a42','#182a64','#24408c','#3c64b8','#6c98dc']); b=dith(np.clip(band*1.2*n2-.36,0,.999),['#000000','#2c1808','#5c3410','#94601c','#d09a3c','#ffdc8c']); a=np.maximum(a,b); R=random.Random(3)
    for k in range(640):
        x,y=R.randrange(3,W-3),R.randrange(3,H-3); a[y,x]=hx(R.choice(['#ffffff','#c8d8ff','#ffe8b0','#8898e0','#5a68b0','#5a68b0']))
        if k%22==0: 
            for d in(-1,1): a[y,x+d]=hx('#8898e0'); a[y+d,x]=hx('#8898e0')
    return a
def both(n,A): put(n,A.img()); put(n+'_g',A.glow())
for e in('calm','shut','fire'): both(f'head_{e}',head(3*HF,e)); both(f'face_{e}',head(12.5,e,460,380,230,226,cu=True))
put('torso',torso().img()); put('flap',flap().img()); put('legs0',legs(0).img()); put('legs1',legs(1).img()); put('uparm',uparm().img()); [put(f'fore_{k}',fore(k).img()) for k in('fist','open')]; put('mouse',mouseAlone().img()); put('fore_mouse',hand('mouse',(-.55,-.75)).img()); put('up_mouse',hand('mouse',(.55,.75)).img()); put('fore_palm',hand('palm',(-.55,-.75)).img()); put('up_palm',hand('palm',(-.55,.75)).img()); put('thumb',thumb().img()); put('bigfist',bigfist().img())
# the painted explosion, dust and fire: ten and more frames of grey, coloured here
def tint(n,cols): a=np.array(Image.open(__file__.rsplit('/',1)[0]+f'/{n}.webp').convert('RGBA')).astype(int); v=a[...,:3].max(-1); R=np.array([hx(c) for c in cols]); q=np.clip(np.round(v/255*(len(R)-1)),0,len(R)-1).astype(int); a[...,:3]=R[q]; return Image.fromarray(a.astype('u1'))
put('boom',tint('boom',['#1a0804','#3a1206','#7a340a','#c8700e','#ffa820','#ffc63c','#ffe08a','#fff4cc'])); put('boomb',tint('boom',['#04081c','#0c1a4c','#1c3c9c','#3c6cf0','#5a94ff','#8cbcff','#cfe2ff','#eaf4ff'])); put('dust',tint('dust',['#1a1434','#3a2c58','#6c5480','#a88498','#e0c0a8','#fff0d0']))
both('busF',busF()); both('busS',busS()); put('wheel',wheel().img())
put('sky0',rgba(sky(NIGHT,7,.55))); put('sky1',rgba(sky(DAWN,9,.86))); both('far0',houses(3,60,130,['#070a1c','#0c1230','#131c46','#1e2a60'],.32,24,52,1)); both('near0',houses(11,60,120,['#080a18','#10142e','#1a2148','#2a3468','#44528c'],.5,56,96,2)); both('far1',houses(3,60,130,['#2a1444','#4c2058','#7c3460','#b05858'],.2,24,52,1)); both('near1',houses(11,60,120,['#1c1030','#361a48','#5a2c5c','#8c4860','#cc7c64'],.4,56,96,2))
put('floor0',rgba(floor(['#04050e','#080c1e','#0f1634','#18224c','#26346c','#3c5094','#6c88c8','#b8d0f4'],5))); put('floor1',rgba(floor(['#140a26','#26123c','#401e50','#643060','#965064','#cc7c60','#ffb464','#ffe8a0'],5,1)))
put('stop',stop().img()); put('moon0',moon().img()); put('moon1',moon(True).img()); put('moon0b',moon(False,2.2).img()); put('moon1b',moon(True,2.2).img()); clouds(); put('space',rgba(space()))
