"""Paints Celestial Lucy for his victory film: python3 art.py <out folder>. The film itself is film.ts."""
import sys, math, numpy as np
from PIL import Image
from painter import Art, ramp, cr, taper, hx, noise
OUT=sys.argv[1]; ONLY=sys.argv[2:]; INK='#0a0610'; HF=1.5
SKIN=ramp('#6a2f2c','#a85c44','#d8946a','#f2bd92','#fddcb8','#fff2dc'); GOLD=ramp('#3a1a06','#7a420c','#b8741a','#e8a82c','#ffd45c','#fff2b0','#fffdf0'); BRONZE=ramp('#2a1008','#5c2c10','#98541c','#cc8830','#f0bc58','#fff0b4')
BONE=ramp('#3c3654','#6e6a94','#a8a8cc','#dcdff0','#fbfaff','#ffffff'); RED=ramp('#30040e','#64061a','#a80424','#dc0c30','#ff4454','#ffa8a0'); BLUE=ramp('#0c1440','#1c2c78','#2f4cb4','#4c7ae8','#8cb8ff','#dcecff'); HAKI=ramp('#080206','#180612','#320c24','#561434','#94284e','#f09ab4','#fff0f4'); BLK=ramp('#07050b','#14101c','#262034','#443c58','#7a7094'); SASH=ramp('#8a4806','#d0880c','#ffb814','#ffdc50','#fff6c0'); FIRE=ramp('#a81c10','#ec4a14','#ff8c1e','#ffc63c','#fff08c','#ffffff'); LEA=ramp('#1c0e0a','#3c2014','#64381e','#8c5630','#b88450'); STRAW=ramp('#5c340c','#9c6418','#d49c30','#f4cc58','#ffec9c','#fffbe0'); GLASS=ramp('#14041c','#3a0c3c','#6c1c54','#a8346c','#f07c8c','#ffe0d8')
circ=lambda x,y,rx,ry=None,n=28:[(x+math.cos(i/n*6.2832)*rx,y+math.sin(i/n*6.2832)*(ry or rx)) for i in range(n)]
rect=lambda x,y,w,h:[(x,y),(x+w,y),(x+w,y+h),(x,y+h)]
def put(n,A,glow=False):
    if ONLY and not any(n.startswith(o) for o in ONLY): return
    A.img().save(f'{OUT}/{n}.png'); glow and A.glow().save(f'{OUT}/{n}_g.png'); print(n,A.w,A.h)
class Fine(Art):
    def __init__(s,w,h): super().__init__(round(w*HF),round(h*HF))
    def at(s,k=1,dx=0,dy=0,flip=False): return super().at(k*HF,dx*HF,dy*HF,flip)
    def shape(s,p,R,bev=6,shadow=0,**o): return super().shape(p,R,bev=bev*HF,shadow=round(shadow*HF),**o)
    def line(s,p,col,w=1.,**o): return super().line(p,col,w*1.3,**o)
def head(k,mood='calm',big=False):
    """The origin is between his eyes. `k` pixels to one of his sprite's. Drawn after the owner's picture of him."""
    w,h=52*k,46*k; A=Art(round(w),round(h)) if big else Fine(w,h); ox,oy=w/2,28*k; A.at(k,ox,oy); q=max(1,k*.17) if big else 1.; B=lambda v:max(1.5,v*k); S=lambda p,R,b,**o:A.shape(cr(p,8,True),R,bev=B(b),**{'ink':INK,**o}); hat=mood=='hat'; lit=mood=='fire'; L=lambda p,c,w=1.,**o:A.line(cr(p,8),c,q*w,**o)
    if hat: S([(-7.4,1),(-8.6,-3),(-7.6,-8),(0,-11),(7.6,-8),(8.6,-3),(7.4,1),(5.6,-3),(-5.6,-3)],ramp('#08060c','#16131e','#2c2838','#4c4660'),2.4,base=.3,k=.6)
    else:
        for d in (-1,1): # thin horns, black beneath and gold along the top
            S([(d*7.,-5.4,1),(d*10.4,-7.6),(d*15.4,-13.4),(d*20.4,-20,1),(d*16.6,-13.),(d*13,-7),(d*10.4,-1.6),(d*7.4,1.,1)],BLK,1.2,base=.3,k=.5); S([(d*7.4,-6.6,1),(d*11.4,-9.2),(d*16.,-14.4),(d*20,-19.6,1),(d*15.2,-12.4),(d*11.2,-7.5),(d*7.6,-4.6,1)],GOLD,.8,base=.52,k=.8,gloss=.4)
        c=S([(-2.6,-10.8,1),(-3.2,-14.4),(-3.4,-17),(-5.4,-18.9,1),(-2.6,-20.6),(.8,-20.8),(4,-18.4),(4.6,-15),(3.4,-10.8,1)],RED,2.2,base=.5,k=.6,grad=(-.5,0)) # the crest
        for p in ([(-1.6,-11.4),(-1.9,-15.6),(-2.2,-19.2)],[(.4,-11.4),(.5,-15.8),(.2,-20)],[(2.3,-11.4),(2.8,-15),(2.2,-18.6)]): L(p,'#5c0618',1.5,over=c); L([(x-.7,y) for x,y in p],'#ff4a58',1.,over=c)
        S([(-8.2,3,1),(-9,-3),(-7.4,-8.6),(0,-12),(7.4,-8.6),(9,-3),(8.2,3,1)],BLK,2,base=.14,k=.25)
    f=S([(-6.2,-3.4),(-6.5,1.4),(-5.4,4.6),(0,7),(5.4,4.6),(6.5,1.4),(6.2,-3.4)],SKIN,2.6,base=.62,k=.3,grad=(-.1,-.1))
    if hat: 
        for d in (-1,1): S([(d*6.1,-.6),(d*7.6,-1),(d*7.9,.9),(d*6.4,2)],SKIN,.9,base=.56,k=.5)
    # the beard: small, white and pointed
    b=S([(-5.6,2.3,1),(-2.6,1.5),(0,2.3,1),(2.6,1.5),(5.6,2.3,1),(6.7,4.,1),(5.4,5.,1),(5.7,7,1),(4,8.3,1),(3.7,10.2,1),(1.6,11.4,1),(0,14.2,1),(-1.6,11.4,1),(-3.7,10.2,1),(-4,8.3,1),(-5.7,7,1),(-5.4,5.,1),(-6.7,4.,1)],BONE,2.,base=.84,k=.4,grad=(-.14,-.16))
    for p in ([(-3.6,4.4),(-3.1,7),(-3.4,8.8)],[(-1.3,5.4),(-1.,9),(-1.2,11)],[(1.1,5),(1.2,8.6),(.6,12)],[(3.4,4.4),(2.9,7.4),(3.1,9.4)]): L(p,'#b4b0c8',1.1,over=b)
    for d in (-1,1): # a flat, hard stare from under the brim
        e=A.shape([(d*.9,-2.1),(d*5.7,-2.1),(d*5.6,.9),(d*1.1,.9)],BONE if not lit else FIRE,bev=B(.5),base=.92 if not lit else .7,k=.2,ink='#2a1018',grad=(0,.1))
        if lit: A.em[e]=1; A.shape([(d*1.7,-1.7),(d*4.4,-1.7),(d*4.,.3),(d*1.9,.3)],ramp('#fff6c0','#ffffff'),bev=2,base=1,k=0,ink=None,clip=e)
        else: A.shape([(d*1.5,-2.),(d*2.9,-2.),(d*2.9,.2),(d*1.5,.2)],BLK,bev=2,base=.1,k=.1,ink=None,clip=e)
        A.line([(d*.5,-1.8),(d*6.1,-2.5)],'#12060e',q*3.2); A.line([(d*1.1,1.15),(d*5.3,1.15)],'#b86a4c',q,over=f)
    L([(-.7,.9),(0,1.3),(.7,.9)],'#a85c44',1.,over=f)
    if hat:
        S([(-15,-5.4),(-9,-7.4),(0,-8.),(9,-7.4),(15,-5.4),(12,-3.4),(0,-3.8),(-12,-3.4)],STRAW,1.8,base=.58,k=.6,shadow=2); c=S([(-7.6,-6.2,1),(-7.8,-10.6),(-5,-14.8),(0,-16),(5,-14.8),(7.8,-10.6),(7.6,-6.2,1),(0,-7.4)],STRAW,3.6,base=.6,k=.5,grad=(-.2,-.1)); S([(-7.8,-5.9,1),(-7.9,-8.9,1),(0,-10.2),(7.9,-8.9,1),(7.8,-5.9,1),(0,-7.2)],RED,1.4,base=.5,k=.5)
        [A.line(cr([(-6.6+j*1.2,-10.6-j*1.05),(0,-11.7-j*1.05),(6.6-j*1.2,-10.6-j*1.05)],8),'#b8801c',q*.9,over=c,alpha=.7) for j in range(4)]; return A
    # the helmet: gold plates with black between them
    dome=S([(-8.6,-3.2,1),(-8.5,-7),(-5.8,-10.6),(0,-12.2),(5.8,-10.6),(8.5,-7),(8.6,-3.2,1),(0,-4.6)],BLK,3,base=.3,k=.5,gloss=.25)
    for x0,x1 in ((-9.4,-6.9),(-5.9,-3.9),(-1.,1.),(3.9,5.9),(6.9,9.4)): # each follows the curve of the dome
        t=lambda x,y:(x*(1-.36*max(0,(-y-4.6)/7.6)**1.6),y); g=A.shape(cr([t(x0,-3)+(1,),t(x0,-7),t(x0,-12.6)+(1,),t(x1,-12.6)+(1,),t(x1,-7),t(x1,-3)+(1,)],8,True),GOLD,bev=B(.8),base=.5,k=.75,gloss=.4,ink='#2a1206',clip=dome,grad=(-.3,-.1))
    for d in (-1,1): S([(d*9.1,-4.6,1),(d*6.4,-4.,1),(d*6.,0),(d*6.5,3.6),(d*8.2,6.6,1),(d*9.4,2.4),(d*9.5,-1.6)],GOLD,1.3,base=.48,k=.75,gloss=.4,shadow=1)
    S([(-9.3,-2.6,1),(-9.2,-5.2,1),(0,-6.4),(9.2,-5.2,1),(9.3,-2.6,1),(0,-3.7)],GOLD,1.3,base=.62,k=.7,gloss=.6); L([(-8.6,-4.5),(0,-5.7),(8.6,-4.5)],'#fff2b0',1.,over=None); return A
def torso():
    k=3; A=Fine(96,76); A.at(k,48,8); S=lambda p,R,b,**o:A.shape(cr(p,8,True),R,bev=b,**{'ink':INK,**o}); t=S([(-2.2,-2),(2.2,-2),(5.,-.4),(5.6,2),(4.6,8),(4.6,12.6,1),(-4.6,12.6,1),(-4.6,8),(-5.6,2),(-5.,-.4)],SKIN,6,base=.56,k=.4,grad=(-.12,-.12))
    A.line(cr([(0,1),(0,10)],8),'#c87858',1.2,over=t); [A.line([(-2.2,y),(2.2,y)],'#d08462',1.,over=t) for y in (6.6,8.8)]
    for p in ([(-2.9,1.4),(2.7,6.8)],[(2.9,1.4),(-2.7,6.8)]): (x0,y0),(x1,y1)=p; A.shape(taper([(x0,y0),((x0+x1)/2,(y0+y1)/2),(x1,y1)],.25,.25,8,bulge=.5),ramp('#8a3c2c','#b85c44','#d8805c'),bev=2.,base=.5,k=.5,ink=None,clip=t)
    for d in (-1,1): # a black vest, held by gold studs that hold nothing
        S([(d*2.4,-1.6,1),(d*5.2,-1.4),(d*7.3,.8,1),(d*6.6,5),(d*6.6,11,1),(d*3.1,11.2,1),(d*3.3,5)],BLK,4,base=.34,k=.6,gloss=.2); A.line(cr([(d*2.9,-1),(d*3.7,5),(d*3.5,10.8)],8),'#544c6c',1.1)
        for y in (2.6,7.2): A.shape(rect(d*5-1.15,y-1.15,2.3,2.3),GOLD,bev=2.4,base=.56,k=.9,gloss=.7,ink='#2a1206')
    S([(-6.4,10.4,1),(6.4,10.4,1),(6.5,14.6,1),(-6.5,14.6,1)],SASH,3,base=.6,k=.5); A.line(cr([(-6,12.2),(0,12.9),(6,12)],8),'#c8780c',1.3); A.line(cr([(-6,13.7),(0,14.1),(6,13.5)],8),'#fff0a0',1.)
    S([(-6.9,-.2),(-4.4,-2.9),(0,-2.),(4.4,-2.9),(6.9,-.2),(4.2,1.),(0,.9),(-4.2,1.)],RED,2.4,base=.46,k=.7); [A.line(cr(p,8),'#5c0618',1.2) for p in ([(-5.6,-1),(-2,.1),(1,.2)],[(5.4,-1.2),(2.6,-.1)])]; return A
def legs(wide):
    k=3; A=Fine(108,84); A.at(k,54,2); w,f=(3.6,4.6) if not wide else (6.,10.); S=lambda p,R,b,**o:A.shape(cr(p,8,True),R,bev=b,**{'ink':INK,**o})
    for d in (-1,1):
        c=A.shape(taper([(d*w*1.05,10),(d*f*.94,16),(d*f,21.4)],1.9,1.45,10,bulge=.35),SKIN,bev=5,base=.58,k=.55,ink=INK); A.line(cr([(d*w+1,12.6),(d*f*.96+.5,18)],6),'#d08462',1.1,over=c)
        X=lambda x:d*(f+x); S([(X(-1.9),20.8),(X(1.5),20.6),(X(4.4),22.4),(X(4.7),23.6,1),(X(-2.3),23.6,1)],SKIN,3,base=.6,k=.5); A.shape([(X(-2.6),23.1),(X(5.1),23.1),(X(5.1),24.7),(X(-2.6),24.7)],LEA,bev=2,base=.55,k=.5,ink=INK); A.line(cr([(X(-1.4),21.2),(X(1.9),22.2),(X(3),23.2)],6),'#14080c',2.2)
        m=A.shape(taper([(d*2.5,-.4),(d*(w*.86+.3),5),(d*(w+.2),10.2)],3.3,3.7,10),BLUE,bev=6,base=.44,k=.7,ink=INK); A.line(cr([(d*1.5,1),(d*w*.8,5.4),(d*w*.7,10)],8),'#0c1440',1.5,over=m); A.line(cr([(d*(w+1.6),3),(d*(w+2.3),9)],6),'#8cb8ff',1.5,over=m)
        A.shape(taper([(d*(w*1.02+.1),9.6),(d*(w*1.06+.3),12)],4.2,4.2,6),BONE,bev=3,base=.82,k=.4,ink=INK)
    A.shape(rect(-5.9,-1.6,11.8,3.2),BLUE,bev=4,base=.4,k=.5,ink=INK); return A
def uparm(haki=False): k=3; A=Fine(40,44); A.at(k,20,8); m=A.shape(taper([(0,-.4),(.1,3.4),(0,7.4)],2.3,1.8,12,bulge=.25),HAKI if haki else SKIN,bev=6,base=.44 if haki else .6,k=.65,gloss=.5 if haki else 0,ink=INK); haki or A.line(cr([(1.2,1.4),(.9,4.4),(.4,6)],8),'#d08462',1.1,over=m); haki and A.line(cr([(-.9,1),(-.9,6)],8),'#f8b4c8',1.3,over=m); return A
def fore(kind):
    k=3; A=Fine(60,70); A.at(k,30,8); H=kind=='haki'; R=HAKI if H else SKIN; L='#0a0208' if H else '#a85c44'; m=A.shape(taper([(0,0),(0,3.4),(0,7.4)],1.9,1.6,12,bulge=.3),R,bev=6,base=.42 if H else .6,k=.75,gloss=.6 if H else 0,ink=INK)
    if H: A.line(cr([(-.9,.6),(-1.1,4),(-.8,7)],8),'#f8b4c8',1.4,over=m); g=A.line(cr([(1.2,.4),(1.3,4),(1.1,7)],8),'#ff3a3a',1.3,over=m); A.em[g]=.7
    if kind=='open':
        for a,l in ((-.5,2.8),(-.18,3.6),(.14,3.7),(.46,3.1)): A.shape(taper([(math.sin(a)*1.6,9.6),(math.sin(a)*(2.4+l*.7),10+math.cos(a)*l)],.9,.7,8),SKIN,bev=2.5,base=.64,k=.5,ink='#5a2c28')
        A.shape(taper([(-1.6,9.2),(-4,10.6)],.95,.75,8),SKIN,bev=2.5,base=.64,k=.5,ink='#5a2c28'); A.shape(circ(0,9.6,2.3,2.1),SKIN,bev=5,base=.62,k=.45,ink='#5a2c28')
    else:
        A.shape(cr([(-2.6,8),(0,7.2),(2.6,8),(3.2,10.4),(2.4,12.6),(0,13.1),(-2.4,12.6),(-3.2,10.4)],8,True),R,bev=6,base=.42 if H else .6,k=.6,gloss=.6 if H else .1,ink=INK if H else '#5a2c28'); [A.line([(q,10.4),(q*1.02,12.7)],L,1.4) for q in (-1.4,0,1.4)]; A.shape(taper([(-2.4,9.4),(-.5,10.7),(1.6,10.3)],.95,.8,8),R,bev=3,base=.6,k=.6,gloss=.5 if H else .1,ink=INK if H else '#5a2c28')
    return A
def backhat(): k=3; A=Fine(60,66); A.at(k,30,33); S=lambda p,R,b,**o:A.shape(cr(p,8,True),R,bev=b,**{'ink':INK,**o}); S(circ(0,0,6.6,9.6),STRAW,5,base=.5,k=.6,grad=(-.2,-.1)); S(circ(.6,0,4.2,6.4),STRAW,5,base=.62,k=.5); m=S([(-3.2,-4.6),(-.6,-6),(2.6,-2),(3.4,3),(2.2,6),(1.2,2.6),(-.6,-1.6)],RED,1.6,base=.5,k=.5); return A
def bigfist(haki):
    """Coming straight at you: four knuckles, a thumb across them, the wrist behind."""
    A=Art(460,430); A.at(13,230,214); R=HAKI if haki else SKIN; I=INK if haki else '#4a2020'; S=lambda p,b,**o:A.shape(cr(p,10,True),R,bev=b,**{'ink':I,'base':.27 if haki else .55,'k':.62,'gloss':.6 if haki else .12,**o})
    S([(-11,-9),(0,-12.4),(11,-9),(14.6,-1),(13,9),(7,14),(-7,14),(-13,9),(-14.6,-1)],60,base=.08 if haki else .36)
    for i,(x,w,y) in enumerate(((-9.9,3.5,-4.4),(-3.3,3.7,-6.6),(3.5,3.7,-6.4),(10.1,3.5,-3.8))): S([(x-w,y-2),(x,y-5),(x+w,y-2),(x+w*1.02,y+7),(x+w*.7,y+12),(x-w*.7,y+12),(x-w*1.02,y+7)],32); S([(x-w*.74,y-1),(x,y-3.6),(x+w*.74,y-1),(x+w*.66,y+2.4),(x,y+3.2),(x-w*.66,y+2.4)],20,ink=None,base=.36 if haki else .7); A.line(cr([(x-w*.7,y+5.6),(x,y+6.4),(x+w*.7,y+5.6)],8),'#050308' if haki else '#a85c44',3)
    S([(-12.6,4.6),(-5,6.2),(3,5.6),(7.4,7.6),(6.4,11.4),(0,12.6),(-8,12.8),(-13,10.4)],26,base=.3 if haki else .6); S([(3.2,6.9),(6.4,7.9),(5.8,10.4),(3.,10.4)],8,base=.7,ink=None)
    return A
IRONED=ramp('#050208','#12060f','#260c1e','#45152f','#762a4c','#b85a7c','#f4c4d4')
def longarm(haki):
    """His whole arm from the side, shoulder at the left. The back of the hand faces us: four knuckles in front, the thumb tucked under."""
    A=Art(960,400); R=IRONED if haki else SKIN; I=INK if haki else '#4a2020'; A.at(1,0,200); b0=.24 if haki else .54; S=lambda p,b,**o:A.shape(cr(p,12,True),R,bev=b,**{'ink':I,'base':b0,'k':.56,'gloss':.2 if haki else .08,**o}); D='#050104' if haki else '#b86a4c'; HI='#d88aa4' if haki else '#fff0d8'
    S([(-40,-84),(40,-92),(150,-82),(240,-60),(330,-58),(430,-74),(540,-66),(640,-50),(710,-54),(710,56),(640,50),(540,62),(430,70),(330,56),(240,60),(140,86),(40,94),(-40,88)],70)
    for p in ([(30,-44),(110,-26),(210,-36)],[(60,46),(150,30),(230,32)],[(390,-34),(480,-20),(580,-30)],[(400,38),(490,22),(610,28)],[(620,-30),(650,-10),(640,16)]): A.line(cr(p,12),D,4)
    S([(690,64),(740,52),(806,70),(868,92),(886,112),(862,128),(800,126),(730,116),(690,96)],26,base=b0-.04) # the thumb, underneath
    for y0,y1,x in ((-112,-50,908),(-58,6,934),(-2,60,930),(52,108,902)): # the fingers, bent away from us
        m=(y0+y1)/2; S([(776,y0+6),(840,y0-2),(x-22,y0+3),(x-2,y0+16),(x,m+4),(x-6,y1-10),(x-34,y1),(776,y1-4)],24,base=b0+.02); A.line(cr([(x-44,y0+10),(x-36,m),(x-46,y1-8)],8),D,4); S([(x-30,y0+14),(x-14,y0+18),(x-10,m),(x-16,y1-18),(x-28,y1-20)],9,base=b0+.12,ink=None)
    S([(650,-50),(700,-84),(760,-112),(812,-118),(838,-92),(842,-40),(846,16),(838,74),(812,106),(760,104),(700,80),(650,52)],56,base=b0+.01) # the back of the hand
    for y,x in ((-82,806),(-26,818),(28,816),(78,800)): S([(x-34,y-3),(x-10,y-23),(x+18,y-22),(x+30,y),(x+18,y+21),(x-10,y+20)],22,base=b0+.14,ink=None); A.line(cr([(x-6,y-15),(x+10,y-14),(x+18,y-4)],8),HI,5); A.line(cr([(x-120,y*.55),(x-76,y*.8),(x-40,y*.95)],8),D,3)
    if haki:
        for p in ([(10,-66),(150,-62),(260,-46)],[(420,-56),(540,-50),(630,-38)],[(700,-66),(740,-88),(776,-96)]): A.line(cr(p,12),'#ffd8e4',5)
    return A
for m in ('calm','fire','hat'): put('head_'+m,head(3,m),True)
for m in ('calm','fire'): put('face_'+m,head(13,m,True),True)
put('torso',torso()); put('legs0',legs(0)); put('legs1',legs(1)); put('uparm',uparm()); put('uphaki',uparm(True)); [put('fore_'+q,fore(q),q=='haki') for q in ('fist','open','haki')]; put('backhat',backhat()); put('big_skin',bigfist(0)); put('big_haki',bigfist(1),True); put('arm_skin',longarm(0)); put('arm_haki',longarm(1),True);
