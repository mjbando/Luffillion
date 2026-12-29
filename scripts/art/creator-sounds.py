"""Makes the Creator Chest's sounds: python3 creator-sounds.py <out folder>. Every note here is original."""
import subprocess, sys, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
SR=44100; R=np.random.default_rng(7); out=sys.argv[1]
def T(d): return np.arange(int(d*SR))/SR
def filt(x,f,k='low',o=2): return sosfilt(butter(o,np.array(f)/(SR/2),k,output='sos'),x)
class Mix:
    def __init__(s,d): s.b=np.zeros((int(d*SR),2)); s.wet=np.zeros_like(s.b)
    def put(s,at,x,g=1.,pan=0.,wet=.15):
        i=int(at*SR)
        if x.ndim==1: x=np.stack([x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)],1)*1.2
        if i<0: x=x[-i:]; i=0
        n=min(len(x),len(s.b)-i)
        if n>0: s.b[i:i+n]+=x[:n]*g; s.wet[i:i+n]+=x[:n]*g*wet
    def done(s,name,lufs,fade=.5):
        n=int(1.7*SR); ir=R.normal(size=(n,2))*np.exp(-np.arange(n)/SR*3.6)[:,None]; ir=np.stack([filt(ir[:,c],[180,6500],'band') for c in (0,1)],1); ir/=np.sqrt((ir**2).sum(0))
        x=s.b+np.stack([fftconvolve(s.wet[:,c],ir[:,c])[:len(s.b)] for c in (0,1)],1); f=int(fade*SR); x[-f:]*=np.linspace(1,0,f)[:,None]**1.5; x=np.tanh(x*1.1/np.percentile(abs(x),99.7))*.9
        subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-af',f'loudnorm=I={lufs}:TP=-1.5:LRA=11','-ar','44100','-b:a','160k',f'{out}/{name}.mp3'],input=x.astype('f4').tobytes(),check=True)
hz=lambda m: 440*2**((m-69)/12)
def env(t,a,d): return np.minimum(1,t/a)*np.exp(-np.maximum(0,t-a)/d)
def saw(f,t,det=(0,),bright=24):
    y=0; f=np.broadcast_to(f,t.shape); base=2*np.pi*np.cumsum(f)/SR; f=f.max()
    for c in det:
        ph=base*2**(c/1200)+R.random()*6; y=y+sum(np.sin(k*ph)/k for k in range(1,min(bright,int(16000/f))+1))
    return y/len(det)
def kick(d=.42,g=1.): t=T(d); return np.tanh((np.sin(2*np.pi*(46*t+34*(1-np.exp(-t*26))/6.5*1.6))*np.exp(-t*8)+.4*filt(R.normal(size=len(t)),3000,'high')*np.exp(-t*240))*2)*g
def clap(): t=T(.3); n=filt(R.normal(size=len(t)),[900,5200],'band'); return n*(sum(np.exp(-np.maximum(0,t-o)*170)*(t>=o) for o in (0,.011,.022))+np.exp(-np.maximum(0,t-.03)*20)*(t>.03))*1.6
def hat(o=False): t=T(.22 if o else .06); return filt(R.normal(size=len(t)),7500,'high')*np.exp(-t*(14 if o else 75))
def boom(d=1.6): t=T(d); return np.tanh((np.sin(2*np.pi*(34*t+5.2*(1-np.exp(-t*13))))*np.exp(-t*2.6)+.5*filt(R.normal(size=len(t)),420)*np.exp(-t*6))*2.2)
def brass(m,d,a=.02):
    t=T(d+.25); y=saw(hz(m)*(1-.02*np.exp(-t*30)),t,(-7,0,6),18); sw=np.minimum(1,t/(a+.05)); return (filt(y,900)*.6+filt(y,3400)*sw*.7)*np.minimum(1,t/a)*np.where(t<d,1-.25*t/d,.75*np.exp(-(t-d)*14))
def pluck(m,d=.5): t=T(d); f=hz(m); return (np.sin(2*np.pi*f*t+1.6*np.exp(-t*9)*np.sin(4*np.pi*f*t))+.3*np.sin(6*np.pi*f*t)*np.exp(-t*12))*env(t,.003,d/3.2)
def bell(m,d=1.6): t=T(d); f=hz(m); return sum(a*np.sin(2*np.pi*f*r*t)*np.exp(-t*k) for r,a,k in ((1,1,2.4),(2.01,.5,3.6),(3.02,.28,5),(5.4,.14,9)))
def whoosh(d,lo,hi,peak=.7): t=T(d); u=t/d; e=np.where(u<peak,(u/peak)**2,((1-u)/(1-peak))**1.4); n=R.normal(size=len(t)); a=filt(n,[lo,min(lo*4,9000)],'band'); b=filt(n,[hi/2,min(hi*2,15000)],'band'); return (a*(1-u)+b*u)*e
def horn(ms,d): t=T(d+.15); return np.tanh(filt(sum(saw(hz(m),t,(-3,4),16) for m in ms),2600)*.9)*np.minimum(1,t/.018)*np.where(t<d,1,np.exp(-(t-d)*28))
def crowd(d,up=.4):
    t=T(d); y=0
    for f,q,g in ((520,.35,1),(1050,.3,.8),(1900,.35,.5),(3000,.3,.22)): y=y+g*filt(R.normal(size=len(t)),[f*(1-q),f*(1+q)],'band')
    y=y*(1+.35*filt(R.normal(size=len(t)),7)*12)
    for _ in range(int(d*5)): # a whistle or a whoop here and there
        a=R.random()*d*.85; w=T(.28+R.random()*.3); f0=700+R.random()*500; s=np.sin(2*np.pi*(f0*w+R.choice([-1,1])*260*w*w))*np.sin(np.pi*np.minimum(1,w/w[-1]))**2*.35; i=int(a*SR); n=min(len(s),len(y)-i); y[i:i+n]+=s[:n]
    return y*np.minimum(1,t/up)
# ---- before the server answers: 0 - 3.4 s. The bus arrives (brakes 2.3), the chest lands (3.05)
m=Mix(3.75); t=T(2.9); u=np.clip(t/2.3,0,1); rpm=np.where(t<2.3,46+58*u**1.5,104-50*np.clip((t-2.3)/.35,0,1)); ph=2*np.pi*np.cumsum(rpm)/SR; eng=sum(np.sin(ph*k+k)/k**.8 for k in (.5,1,1.5,2,3,4,6)); eng=np.tanh(eng*1.4)+.5*filt(R.normal(size=len(t)),700)*(1+.6*np.sin(ph)); m.put(0,filt(eng,1700)*(u**2.1*.9+.05)*np.where(t>2.45,np.exp(-(t-2.45)*5),1),.5,wet=.1)
t=T(3.7); m.put(0,filt(R.normal(size=len(t)),420)*(.5+.5*np.sin(2*np.pi*.28*t-1))*.16,1) # harbour
for i,(a,n) in enumerate(((.15,69),(.45,72),(.75,76),(1.05,69),(1.35,72),(1.6,77),(1.85,76),(2.05,81))): m.put(a,pluck(n,.7),.13+.02*i,(-1)**i*.5,.5)
m.put(1.42,horn((58,62),.12),.34,.1,.4); m.put(1.62,horn((58,62),.4),.4,0,.4)
t=T(.62); sq=sum(np.sin(2*np.pi*np.cumsum(f*(1-.22*t/.62)+30*np.sin(2*np.pi*31*t))/SR) for f in (1840,2310,2960)); m.put(1.92,(sq*.12+filt(R.normal(size=len(t)),[1500,5200],'band')*.5)*np.sin(np.pi*np.clip(t/.62,0,1))**.7,.5,0,.3)
m.put(2.26,filt(R.normal(size=int(.6*SR)),4200,'high')*np.exp(-T(.6)*7),.4,.3,.3); m.put(2.3,whoosh(.72,300,1500,.55),.9,0,.3); m.put(3.05,boom(.9),.95); m.put(3.05,kick(),.6)
for i in range(9): m.put(3.06+R.random()*.35,bell(88+R.integers(0,12),.3),.05,R.random()*2-1,.4)
m.done('chest-creator-a',-21,.35)
# ---- after: scene time minus 3.4. Counts at 1.3, 2.0, 2.7; lights out 3.4; tied 4.4; play 4.7; open 5.0; reveal 7.8
O=5.0; B=.42; m=Mix(10.2)
for i in range(4): a=.15+i*.16; m.put(a,whoosh(.16,500,2400),.3,(-1)**i*.7); m.put(a+.5,pluck(84+[0,4,7,12][i],.22),.22,(-1)**i*.7,.3); m.put(a+.53,pluck(84+[0,4,7,12][i],.22),.16,(-1)**i*.7,.3)
m.put(.2,crowd(3.3,1.2)*np.concatenate([np.ones(int(3.05*SR)),np.linspace(1,0,int(3.3*SR)-int(3.05*SR))]),.15,wet=.4)
for i,a in enumerate((1.3,2.0,2.7)):
    m.put(a,kick(),1.); m.put(a,clap(),.5,wet=.4); [m.put(a,brass(n+i*2,.24),.2,p,.4) for n,p in ((45,0),(57,-.4),(64,.4),(69,.1))]; m.put(a,pluck(81+i*2,.4),.35,0,.4)
    for j in range(1,4): m.put(a+j*.175,hat(j==2),.25,.3)
    m.put(a+.35,kick(.25),.5)
t=T(.75); m.put(3.38,filt(saw(hz(57)*np.exp(-t*3.4),t,(-6,6)),1500)*np.exp(-t*3),.6,wet=.3); m.put(3.4,kick(),.7)
for i,a in enumerate((3.6,3.95,4.3)): m.put(a,boom(.4),.55+.1*i,wet=.05); m.put(a+.09,kick(.2),.3); m.put(a,pluck(57+i*3,.3),.18,(-1)**i*.6,.2)
m.put(3.62,whoosh(.5,700,3200,.6),.4,-.5); m.put(3.95,whoosh(.45,900,4200,.6),.45,.5); t=T(.95); m.put(3.95,filt(R.normal(size=len(t)),[1500,9000],'band')*(t/.95)**3,.5,wet=.2)
m.put(4.4,filt(R.normal(size=int(.2*SR)),[1200,7000],'band')*np.exp(-T(.2)*32),1.4,0,.4); m.put(4.4,kick(),.7); m.put(4.42,bell(93,.9),.22,.3,.5)
m.put(4.7,filt(R.normal(size=int(.05*SR)),2500,'high')*np.exp(-T(.05)*120),.9); m.put(4.705,kick(.12),.5); t=T(.3); m.put(4.7,np.sin(2*np.pi*(300*t+2200*t**2))*(t/.3)**2,.25)
m.put(O,boom(2),1.05,wet=.3); t=T(3); m.put(O,filt(R.normal(size=len(t)),3800,'high')*np.exp(-t*2.2),.45,wet=.5); m.put(O,crowd(5.2,.12)*np.exp(-np.maximum(0,T(5.2)-1.6)*.62),.42,wet=.4)
CH=[(45,(69,72,76)),(41,(69,72,77)),(48,(67,72,76)),(43,(67,71,74)),(45,(69,72,76)),(41,(69,72,77)),(43,(71,74,79))]; k=0
for bar in range(11): # one beat each
    a=O+bar*B; root,tri=CH[(bar//2)%len(CH)]; fade=1 if bar<8 else .8-.2*(bar-8); m.put(a,kick(),.9*fade,wet=.05); bar%2 and m.put(a,clap(),.55*fade,wet=.3)
    for j in range(4): m.put(a+j*B/4,hat(j==2),(.3 if j==2 else .16)*fade,.35)
    for j in (1,2,3): t=T(B/4); m.put(a+j*B/4,np.tanh(filt(saw(hz(root-12),t,(-5,5),14),700)*2)*np.minimum(1,t/.004)*np.minimum(1,(t[-1]-t)/.01),.42*fade,wet=.03)
    t=T(B); duck=np.clip(t/.2,.15,1); [m.put(a,filt(saw(hz(n),t,(-13,-5,4,12),12),5200)*duck*np.minimum(1,(t[-1]-t)/.012),.15*fade,p,.3) for n,p in zip(tri,(-.6,0,.6))]
# the tune
for b,l,n in ((0,.75,76),(.75,.75,79),(1.5,.5,81),(2,.75,84),(2.75,.75,83),(3.5,.5,79),(4,1,81),(5,.5,79),(5.5,.5,81),(6,2.2,88)): m.put(O+b*B,brass(n-12,l*B*.92),.32,-.15,.45); m.put(O+b*B,pluck(n,.6),.3,.2,.45)
for i in range(9): m.put(O+.25+i*.32,whoosh(.18,300,900,.3),.2,(-1)**i*.8,.5); q=T(.7); m.put(O+.42+i*.32,filt(R.normal(size=len(q)),[600,8000],'band')*np.exp(-q*8)*(R.random(len(q))**6*3),.3,(-1)**i*.8,.6)
for i in range(16): m.put(O+.3+R.random()*1.6,bell(88+R.integers(0,14),.3),.05,R.random()*2-1,.4)
m.done('chest-creator-b',-17,1.6)
# ---- the card, then the fruit
m=Mix(3.4); m.put(0,boom(1.2),.7); m.put(0,kick(),.8); t=T(2); m.put(0,filt(R.normal(size=len(t)),4500,'high')*np.exp(-t*3),.3,wet=.5)
for a,l,ns in ((0,.16,(57,64,69,72)),(.2,.16,(57,64,69,72)),(.4,.3,(55,62,71,74)),(.75,1.2,(57,64,73,76,81))): [m.put(a,brass(n,l),.24,(i-1.5)*.35,.5) for i,n in enumerate(ns)]; m.put(a,clap(),.35)
for i,n in enumerate((81,85,88,93,97,100)): m.put(.8+i*.07,bell(n,1.5),.16,(-1)**i*.6,.5)
m.put(0,horn((58,62),.1),.12,0,.5); m.put(.1,crowd(3,.2)*np.exp(-T(3)*1.1),.26,wet=.4); m.done('reveal-creator',-17,.9)
