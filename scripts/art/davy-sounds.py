"""Makes the deck sounds: python3 scripts/art/davy-sounds.py public/sounds. Shares its instruments with the creator chest. Every note here is original."""
exec(open('scripts/art/creator-sounds.py').read().split('# ---- before the server answers')[0])
def foil(d,k=3.,lo=1800,hi=11000): t=T(d); n=filt(R.normal(size=len(t)),[lo,hi],'band'); g=np.repeat(R.random(int(d*90)+2)**k,SR//90)[:len(t)]; return n*g*3
def flap(d=.2): t=T(d); return filt(R.normal(size=len(t)),[300,3800],'band')*np.exp(-t*26)*1.6+np.sin(2*np.pi*(150*t-140*t*t))*np.exp(-t*30)
def wood(m=48): t=T(.3); return np.sin(2*np.pi*hz(m)*t*(1+.15*np.exp(-t*60)))*np.exp(-t*19)+.4*filt(R.normal(size=len(t)),1400)*np.exp(-t*60)
# a pack lands on the table
m=Mix(1.3); m.put(0,whoosh(.26,400,1800,.8),.5); m.put(.22,wood(43),.9); m.put(.22,foil(.35),.35,wet=.3); [m.put(.26+i*.05,bell(84+[0,4,7,11][i],.7),.07,(-1)**i*.5,.5) for i in range(4)]; m.done('deck-land',-24,.4)
# torn open: foil, then light rushes out
m=Mix(2.4); m.put(0,foil(.42,1.4)*np.linspace(.4,1,int(.42*SR)),1.,-.2,.2); m.put(.05,filt(R.normal(size=int(.36*SR)),[2500,9000],'band')*T(.36)*2,.8,.2); m.put(.4,boom(1.1),.75); m.put(.4,kick(),.6); m.put(.4,whoosh(.9,500,5200,.3),.8,0,.5)
for i in range(16): m.put(.44+R.random()*.9,bell(86+R.integers(0,16),.5),.06,R.random()*2-1,.5)
for n,p in ((57,-.4),(64,.3),(69,0),(73,.5)): t=T(1.6); m.put(.42,filt(saw(hz(n),t,(-9,0,8),14),2600)*np.sin(np.pi*np.clip(t/1.6,0,1))**.6,.13,p,.5)
m.done('deck-rip',-18,.6)
# a card turning over; a rarer pack rings higher and longer
for r,(tri,l) in enumerate((((72,76),.5),((72,76,79),.7),((74,78,81,86),.9),((69,76,81,84,88),1.2),((69,73,76,81,85,88),1.7))):
    m=Mix(.9+l); m.put(0,flap(),.9,wet=.12); m.put(.04,wood(50),.25); [m.put(.07+i*(.045 if r<4 else .06),bell(n,l+.5),.17,(-1)**i*.4,.5) for i,n in enumerate(tri)]
    if r>2: m.put(.05,whoosh(.4,800,6000,.35),.3,0,.4)
    if r>3: [m.put(.07,brass(n-12,.4),.17,p,.4) for n,p in ((69,-.3),(73,.3),(76,0))]; m.put(.05,boom(.8),.45)
    m.done(f'deck-flip{r}',-22+r*.7,.4)
# chosen
m=Mix(2.8); m.put(0,whoosh(.2,400,2400,.8),.5); m.put(.16,kick(),.9); m.put(.16,wood(45),.7); m.put(.16,clap(),.4)
for a,l,ns in ((.18,.13,(60,67,72)),(.36,.13,(60,67,72)),(.54,.9,(65,69,72,77))): [m.put(a,brass(n,l),.22,(i-1)*.35,.4) for i,n in enumerate(ns)]
for i,n in enumerate((77,81,84,89,93)): m.put(.58+i*.06,bell(n,1.4),.15,(-1)**i*.6,.5)
m.done('deck-join',-19,.7)
# stolen: a hook flies, bites, and hauls them over the rail
m=Mix(3.6); m.put(0,whoosh(.55,300,3600,.75),.9,-.5,.3)
def link(): t=T(.09); return sum(np.sin(2*np.pi*f*t) for f in (1900,2730,4120))*np.exp(-t*60)
for i in range(9): m.put(.04+i*.055,link(),.13,-.6+i*.12,.2)
m.put(.55,filt(R.normal(size=int(.2*SR)),[1400,8000],'band')*np.exp(-T(.2)*34),1.2,.3,.4); m.put(.55,kick(),.9); m.put(.56,bell(71,.7),.2,.3,.4)
for i in range(11): m.put(.8+i*.06,link(),.12+.008*i,.5-i*.09,.2); 
m.put(.8,whoosh(.75,260,1900,.8),.7,.2,.3); m.put(1.5,boom(1.2),.9); m.put(1.5,wood(38),.8)
for a,l,ns in ((1.55,.16,(57,64,69)),(1.76,.16,(57,64,69)),(1.97,1.,(53,60,69,72,77))): [m.put(a,brass(n,l),.24,(i-1)*.35,.45) for i,n in enumerate(ns)]; m.put(a,clap(),.35)
m.put(1.97,crowd(1.5,.1)*np.exp(-T(1.5)*1.1),.35,wet=.4); m.done('deck-steal',-18,.8)
