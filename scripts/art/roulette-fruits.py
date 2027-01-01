"""One sound file for each of the tree's fruits: python3 scripts/art/roulette-fruits.py public/arena/snd/roulette. The blow lands .85 s plus the number beside each. Every note is original."""
exec(open('scripts/art/creator-sounds.py').read().split('# ---- before the server answers')[0].replace("'160k'","'80k'"))
N=lambda d,lo,hi,k: filt(R.normal(size=int(d*SR)),[lo,hi],'band')*np.exp(-T(d)*k)
def sweep(d,a,b,p=1,w=0): t=T(d); f=a*(b/a)**((t/d)**p)*(1+w*np.sin(2*np.pi*9*t)); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.sin(np.pi*np.minimum(1,t/d))**.5
def boing(f=180): t=T(.5); return np.sin(2*np.pi*np.cumsum(f*(1+.8*np.exp(-t*7)*np.sin(2*np.pi*15*t)+t))/SR)*np.exp(-t*6)
def clank(f=700,d=.6): t=T(d); return sum(np.sin(2*np.pi*f*r*t+r)*np.exp(-t*k) for r,k in ((1,7),(1.51,9),(2.37,12),(3.86,17),(5.2,24)))*.5+N(d,1800,9000,40)
def pop(f=600): t=T(.12); return np.sin(2*np.pi*(f*t+f*5*t*t))*np.exp(-t*34)
def growl(d,m=33,wob=17): t=T(d); return np.tanh(filt(saw(hz(m)*(1+.05*np.sin(2*np.pi*5*t)),t,(-14,0,17),20)*(1+.8*np.sin(2*np.pi*wob*t)),900)*3)*np.sin(np.pi*t/d)**.6
def roar(d): t=T(d); return np.tanh((growl(d,31,23)+.8*filt(R.normal(size=len(t)),[180,1900],'band')*(1+.7*np.sin(2*np.pi*27*t)))*2)*np.sin(np.pi*np.minimum(1,t/d))**.5
def bub(n,d): 
    y=np.zeros(int((d+.2)*SR))
    for _ in range(n): i=int(R.random()*d*SR); p=pop(300+R.random()*900); y[i:i+len(p)]+=p*(.4+R.random()*.6)
    return y
def wind(d,lo=300,hi=3000): t=T(d); return filt(R.normal(size=len(t)),[lo,hi],'band')*np.sin(np.pi*t/d)*(1+.5*np.sin(2*np.pi*1.7*t))
def zap(d=.4): t=T(d); return np.tanh(filt(R.normal(size=len(t))*(R.random(len(t))**5*4),1400,'high')*np.exp(-t*7)*2)+.4*saw(hz(45),t,(0,30),12)*np.exp(-t*12)*(np.sin(2*np.pi*63*t)>0)
def choir(ms,d): t=T(d); return sum(filt(saw(hz(m)*(1+.006*np.sin(2*np.pi*5.3*t+m)),t,(-9,0,8),12),[500,2600],'band') for m in ms)*np.sin(np.pi*np.minimum(1,t/d))**.7/len(ms)*1.6
def crunch(): return N(.2,700,5200,18)*(R.random(int(.2*SR))**2*3)
def hitat(m,a,k=1): m.put(a,boom(1.1),.85*k,wet=.25); m.put(a,kick(),.8*k); m.put(a,N(.35,900,8000,14),.45*k,wet=.3)
P=.85
L=dict(flame=1.08,chop=1.02,spring=.8,kilo=.86,spike=.6,wax=.83,snow=.72,bubble=.95,swamp=.96,munch=1.12,slow=1.02,biscuit=.92,door=.76,gas=.86,magnet=.92,diamond=.76,mochi=1,paw=.92,forest=.92,leopard=.9,float=1.11,hobby=.84,thorn=.96,mammoth=.86,buddha=.86,homie=.86,orochi=1.14,wolf=.92,azure=1.24,qilin=1.06,age=1.14,nidhogg=1.4)
BIG=set('flame leopard float mammoth buddha homie orochi wolf azure qilin age nidhogg'.split())
MOOD=dict(flame=(57,62,65,69,74),chop=(69,73,76,81),spring=(72,76,79,84),kilo=(62,66,69),spike=(64,67,71),wax=(65,69,72),snow=(76,79,83,88),bubble=(77,81,84,89),swamp=(50,53,56),munch=(60,63,66),slow=(70,69,68),biscuit=(67,71,74,79),door=(64,68,71,76),gas=(54,57,60),magnet=(57,58,64),diamond=(76,80,83,88),mochi=(67,69,74),paw=(65,70,74),forest=(57,60,64,67),leopard=(57,60,63,69),float=(62,66,69,73),hobby=(79,83,86,91),thorn=(63,66,69,75),mammoth=(45,52,57,60),buddha=(60,67,72,76,79),homie=(58,62,65,70,74),orochi=(50,53,57,59,62),wolf=(62,69,74,77,81),azure=(50,57,62,65,69,74),qilin=(73,77,80,84,87),age=(72,76,81,84,88),nidhogg=(45,51,57,60,63,69))
def layer(m,i,z): # what only this fruit sounds like. z: when it lands
    p=m.put
    if i=='flame':
        t=T(.62); f=filt(R.normal(size=len(t)),[90,1100],'band')*(1+.5*np.sin(2*np.pi*11*t))*(t/.62)**.6; p(P-.05,f,.8); [p(P+.03+k*.07,N(.08,2600,9000,40),.3,(-1)**k*.7) for k in range(8)]; p(P+.06,choir((50,57,62),.9),.3,wet=.5)
        p(P+.6,boom(.7),.6); p(P+.6,np.tanh(filt(R.normal(size=int(.5*SR)),[120,2600],'band')*3)*np.linspace(.3,1,int(.5*SR))**1.5,.85,wet=.2); p(P+.62,whoosh(.44,300,5200,.92),.9); p(P+.65,sweep(.42,90,520),.35)
        t=T(1.15); p(z+.04,np.tanh(filt(R.normal(size=len(t)),[70,1700],'band')*2.6)*np.exp(-t*1.5)*(1+.4*np.sin(2*np.pi*13*t)),.95,wet=.25); [p(z+.1+k*.075,N(.06,2200,9000,46),.32,(-1)**k*.8,.3) for k in range(12)]; p(z+.05,sweep(.8,160,900,.6),.2,wet=.5)
    if i=='chop': [p(P+.34+k*.13,whoosh(.18,900,6000),.55,(-1)**k*.7) or p(P+.49+k*.13,clank(1500+k*160,.25),.3,(-1)**k*.5) for k in range(5)]; p(P,sweep(.5,300,900,1,.1),.18)
    if i=='spring': [p(P+k*.2,boing(150+k*50),.7,(k-1.5)*.5) or p(P+k*.2,kick(.2),.4) for k in range(5)]
    if i=='kilo': p(P,sweep(.6,300,1500),.16); p(P,wind(.6,900,4000),.3); p(P+.55,sweep(.31,1700,120),.4); p(z,clank(120,1.2),.6,wet=.4)
    if i=='spike': p(P,N(.55,300,2400,1)*np.linspace(.2,1,int(.55*SR)),.5); [p(z+k*.012,clank(2200+k*210,.16),.2,(-1)**k*.8) for k in range(9)]
    if i=='wax': p(P,bub(26,.5),.4); [p(P+a,kick(.3),.8) for a in (.6,.74)]; p(z+.05,N(.5,2200,9000,9),.35)
    if i=='snow': p(P-.2,wind(1.9,500,5200),1.,wet=.5); [p(P+.1+k*.05,bell(88+(k*5)%12,.6),.08,(-1)**k*.8,.6) for k in range(14)]
    if i=='bubble': p(P,bub(80,1.3),.6,wet=.4); [p(P+.62+k*.12,sweep(.1,700+300*(k%2),1500),.4,(-1)**k*.4) for k in range(4)]
    if i=='swamp': p(P,bub(34,1.3)*.8,.6); p(P,growl(1.1,29,6),.5); p(z,N(.7,200,1600,6),.8); p(z+.1,bub(30,.5),.5)
    if i=='munch': [p(P+.42+k*.2,crunch(),1.) or p(P+.42+k*.2,clank(420,.2),.35) for k in range(4)]; p(P,clank(300,.5),.3); t=T(.4); p(z+.1,filt(saw(70+20*np.sin(40*t),t,(0,),14),600)*np.sin(np.pi*t/.4),.5)
    if i=='slow': [p(P+.1+k*(.09+k*.012),clank(1900,.08),.22,(-1)**k*.6) for k in range(9)]; t=T(1.3); p(P,filt(saw(260*np.exp(-t*1.3)*(1+.03*np.sin(2*np.pi*(9-6*t)*t)),t,(-8,8),14),1800),.45,wet=.5)
    if i=='biscuit': p(P,crunch(),.6); [p(P+.6+k*.12,whoosh(.12,900,5000),.5) or p(P+.68+k*.12,crunch(),.9,(k-1)*.5) for k in range(3)]
    if i=='door': t=T(.4); p(P,filt(saw(190+70*np.sin(2*np.pi*2*t)+R.normal(size=len(t))*3,t,(0,),20),[500,2600],'band')*np.sin(np.pi*t/.4),.5,-.6); p(P+.4,N(.2,200,1500,20),1.,-.6); p(P+.56,N(.2,200,1500,20),1.,.7); p(P+.6,whoosh(.18,600,5200),.7,.6)
    if i=='gas': p(P-.1,N(1.7,2400,8000,.6)*np.sin(np.pi*T(1.7)/1.7),.45,wet=.3); [p(P+.5+k*.13,growl(.12,44+k,30),.6) for k in range(4)]
    if i=='magnet': t=T(.75); p(P,filt(saw(55+45*(t/.75)**2,t,(-12,12),16),700)*(t/.75),.7); [p(P+.12+R.random()*.62,clank(400+R.random()*1500,.2),.22,R.random()*2-1) for _ in range(20)]; p(z,clank(150,1.3),.8,wet=.4); p(P+.4,zap(.5),.3)
    if i=='diamond': [p(P+k*.045,bell(81+(k*7)%19,.5),.14,(-1)**k*.7,.5) for k in range(12)]; p(z,N(.5,3500,12000,9),.7,wet=.4); [p(z+k*.03,bell(93+(k*5)%9,.7),.1,(-1)**k*.8,.6) for k in range(8)]
    if i=='mochi': [p(P+.36+k*.07,boing(120+k*9)[:int(.2*SR)],.4,(-1)**k*.6) or p(P+.43+k*.07,kick(.16),.55) for k in range(9)]
    if i=='paw': t=T(.62); p(P,filt(saw(60+130*(t/.62)**2,t,(-9,9),14),1500)*(t/.62),.5); p(P+.62,sweep(.3,250,900),.35); p(z,boing(110),.8); p(z,choir((65,70,74),.8),.3,wet=.5)
    if i=='forest': p(P,N(1,300,1700,.4)*(R.random(int(SR))**4*4),.7); p(P,growl(1.,31,11),.45); [p(z+.05+k*.05,pluck(67+k*2,.3),.16,(-1)**k*.5,.4) for k in range(10)]
    if i=='leopard': p(P-.1,roar(.75),.8,wet=.3); p(P+.55,whoosh(.32,500,6000,.9),.8); [p(z+k*.05,boom(.5),.5,wet=.3) for k in range(6)]
    if i=='float': p(P,choir((62,66,69,73),1.1),.45,wet=.6); p(P,growl(1.1,28,7),.55); p(P+.8,sweep(.31,900,90),.45); p(z,N(1.2,120,1800,3.4),.9)
    if i=='hobby': [p(P+k*.09,pluck((79,83,86,91,86,83)[k%6],.4),.3,(-1)**k*.5,.3) for k in range(9)]; p(P+.54,N(.4,900,7000,9),.6); [p(P+.86+k*.055,clank(2600,.04),.2) for k in range(13)]; p(z,sweep(.14,900,1900),.4)
    if i=='thorn': p(P,N(.9,500,3000,.4)*(R.random(int(.9*SR))**5*5),.7); [p(P+.35+k*.09,whoosh(.09,1500,7000),.4,(-1)**k*.7) for k in range(6)]
    if i=='mammoth': [p(P+k*.105,kick(.3),.6+k*.05) for k in range(8)]; t=T(.7); p(P-.05,np.tanh(filt(saw(hz(57)*(1+.25*np.sin(np.pi*t/.7))*(1+.02*np.sin(2*np.pi*21*t)),t,(-15,0,15),18),[400,3200],'band')*3)*np.sin(np.pi*t/.7)**.5,.55,wet=.5); p(P,crowd(1.,.6),.12)
    if i=='buddha': [p(P-.1,bell(n,2.6),.45,0,.7) for n in (41,48,60)]; p(P,choir((60,67,72,76),1.7),.5,wet=.6); p(P+.55,whoosh(.32,300,2600,.9),.9)
    if i=='homie': p(P,N(1.,200,1800,.2)*np.sin(np.pi*T(1.)),.6); [p(P+a,growl(.22,50+k*3,22),.5,(-1)**k*.5) for k,a in enumerate((0,.24,.42))]; p(P+.62,boom(.6),.7); p(P+.7,zap(.6),.9,.3,.3); [p(z+.2+k*.06,sweep(.16,700+k*60,1100+k*60),.12,(-1)**k*.6) for k in range(8)]
    if i=='orochi': p(P,N(1.,3000,9000,.5),.35); [p(P+.55+k*.07,crunch(),.6,(-1)**k*.6) or p(P+.52+k*.07,growl(.13,40+k*2,26),.55,(-1)**k*.6) for k in range(8)]
    if i=='wolf': t=T(1.05); f=hz(69)*(1+.42*np.sin(np.pi*np.minimum(1,t/1.05)**.7)); p(P-.3,(np.sin(2*np.pi*np.cumsum(f)/SR)+.35*np.sin(4*np.pi*np.cumsum(f)/SR))*np.sin(np.pi*t/1.05)**.6,.5,0,.8); p(P+.5,wind(.9,700,6000),.8); [p(z+k*.03,bell(86+(k*5)%14,.7),.12,(-1)**k*.7,.5) for k in range(10)]
    if i=='azure': p(P-.1,roar(1.1),.9,wet=.4); [p(P+a,zap(.35),.45,(-1)**k*.6,.4) for k,a in enumerate((.2,.5,.8))]; p(P+.72,sweep(.2,200,1600),.3); p(P+.9,np.tanh(N(.85,100,3600,.4)*3),.7,wet=.2)
    if i=='qilin': [p(P-.1+k*.085,bell((73,77,80,84,87,92,96)[k%7],1.6),.15,(-1)**k*.6,.7) for k in range(16)]; p(P,choir((61,68,73,77),1.9),.5,wet=.7); [p(P+.2+k*.13,clank(900,.05),.14) for k in range(5)]
    if i=='age': [p(P+k*.1,clank(2300 if k%2 else 1800,.05),.25,(-1)**k*.4) for k in range(11)]; t=T(1.1); p(P,filt(saw(hz(57)*2**(t/1.1),t,(-10,0,10),18),2600)*(t/1.1),.35,wet=.4); [p(P+.5+k*.07,bell(72+k*3,.9),.14,(-1)**k*.6,.6) for k in range(9)]
    if i=='nidhogg': p(P-.2,growl(1.3,24,9),.9); p(P-.1,N(.9,200,1400,.3)*(R.random(int(.9*SR))**5*5),.7); p(P+.35,roar(.95),1.,wet=.5); p(P+.6,sweep(.28,120,1900),.35); p(P+.88,np.tanh(N(.8,80,4200,.2)*3),.75,wet=.2); [p(P+.88+k*.09,zap(.3),.55,(-1)**k*.6,.3) for k in range(7)]
import os
for i in (sys.argv[2:] or L):
    z=P+L[i]; end=z+(1.9 if i in BIG else 1.35); m=Mix(end); ns=MOOD[i]
    m.put(0,whoosh(.85,300,3400,.95),.4,wet=.3); [m.put(k*.75/len(ns),pluck(n,.6),.2,(-1)**k*.4,.4) for k,n in enumerate(ns)]; m.put(P-.02,kick(),.45)
    layer(m,i,z); hitat(m,z,1.25 if i in BIG else 1)
    if i in BIG: [m.put(z,brass(n-12 if n>66 else n,.7),.2,(k-2)*.3,.5) for k,n in enumerate(ns)]; m.put(z+.02,choir([n if n>58 else n+12 for n in ns[:4]],1.4),.22,wet=.6)
    else: [m.put(z+.03,pluck(n,.7),.16,(k-1.5)*.4,.4) for k,n in enumerate(ns)]
    m.done('u_'+i,-15,.6)
