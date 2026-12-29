"""Makes the fruit tree's sounds: python3 scripts/art/fruit-sounds.py public/sounds. Every note here is original."""
exec(open('scripts/art/creator-sounds.py').read().split('# ---- before the server answers')[0])
def harp(m,d=1.2): t=T(d); f=hz(m); return sum(np.sin(2*np.pi*f*k*t*(1+.0004*k*k))*np.exp(-t*(2.2+k*1.3))/k**1.2 for k in range(1,7))*np.minimum(1,t/.004)
def paper(d=.34): t=T(d); n=filt(R.normal(size=len(t)),[900,7000],'band'); return n*np.sin(np.pi*t/d)**1.4*(.6+.4*np.repeat(R.random(int(d*60)+2),SR//60)[:len(t)])
def bite(): # through the skin, then two crunches of flesh
    t=T(.42); y=np.zeros(len(t))
    for a,g,k in ((0,1.2,90),(.03,.9,50),(.1,.7,38),(.17,.5,34)): i=int(a*SR); q=t[:len(t)-i]; y[i:]+=g*filt(R.normal(size=len(q)),[500,4800],'band')*np.exp(-q*k)*(R.random(len(q))**2*2)
    return y+.5*np.sin(2*np.pi*90*t)*np.exp(-t*30)
SCALE=[57,60,62,64,67,69,72,74,76,79,81,84,86,88,91,93]
# the fruit waking: a hum that winds up as the spirals close over it (played while it is held, 1.7 s)
m=Mix(2.0); t=T(1.8); u=t/1.8; f=110*2**(u*1.6); y=sum(np.sin(2*np.pi*np.cumsum(f*k*(1+.012*np.sin(2*np.pi*(4+9*u)*t)))/SR)/k for k in (1,2,3,4,5)); m.put(0,filt(y,2400)*u**1.4*.5,.6,wet=.3); m.put(0,whoosh(1.8,300,3600,.95),.45)
for i,n in enumerate(SCALE): m.put(1.7*(i/len(SCALE))**.75,harp(n,.7),.1+.012*i,(-1)**i*.5,.5)
m.done('fruit-wake',-21,.12)
# it bursts open and three spirits leave it
m=Mix(2.6); m.put(0,boom(1.2),.8); m.put(0,kick(),.6); m.put(0,bite(),.5); m.put(.02,whoosh(1.1,700,6400,.25),.8,0,.5); [m.put(.04+i*.035,harp(n+12,1.6),.16,(-1)**i*.6,.6) for i,n in enumerate((57,64,69,72,76,81,84,88))]
for i in range(3): m.put(.3+i*.12,whoosh(.4,900,4200,.5),.35,(i-1)*.8,.4)
m.done('fruit-burst',-18,.7)
# a page of the book turning, brighter the rarer it is
for r,tri in enumerate(((69,72),(69,72,76),(71,74,78,81),(69,74,77,81,86),(69,73,76,81,85,88),(65,69,72,76,79,84,88,91))):
    m=Mix(1.3+r*.28); m.put(0,paper(),1.,-.3,.15); m.put(.17,wood:=np.sin(2*np.pi*120*T(.16))*np.exp(-T(.16)*32),.4); [m.put(.14+i*.05,harp(n,1.1+r*.15),.24,(-1)**i*.45,.5) for i,n in enumerate(tri)]
    if r>2: m.put(.1,whoosh(.45,900,6600,.35),.28,0,.4)
    if r>3: [m.put(.16,brass(n-12,.4+.1*r),.15,p,.45) for n,p in ((69,-.35),(73 if r==4 else 72,.35),(76,0))]; m.put(.14,boom(.9),.4)
    m.done(f'fruit-page{r}',-22+r*.7,.4)
# eaten: it is theirs
m=Mix(3.0); m.put(0,bite(),1.1); m.put(.24,bite(),.6); m.put(.5,kick(),.7); [m.put(.5+i*.06,harp(n,1.8),.24,(-1)**i*.5,.55) for i,n in enumerate((57,64,69,73,76,81,85,88,93))]
for a,l,ns in ((.5,.18,(57,64,69)),(.74,.95,(62,66,69,74,78))): [m.put(a,brass(n,l),.19,(i-1)*.35,.45) for i,n in enumerate(ns)]
m.done('fruit-take',-19,.8)
# sunlight falling on the leaves
m=Mix(1.9); [m.put(i*.07,harp(n,1.),.2,(-1)**i*.5,.55) for i,n in enumerate((76,79,83,86,88,91))]; m.put(0,whoosh(.9,1800,7000,.4),.18,0,.5); m.done('fruit-sun',-24,.5)
