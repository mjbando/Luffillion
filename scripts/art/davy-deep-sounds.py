"""Davy Jones' Locker and the boss crew: python3 scripts/art/davy-deep-sounds.py public/sounds. Every note here is original."""
exec(open('scripts/art/creator-sounds.py').read().split('# ---- before the server answers')[0])
def link(): t=T(.1); return sum(np.sin(2*np.pi*f*t) for f in (1500,2230,3480))*np.exp(-t*52)
def iron(m,d=1.6): t=T(d); f=hz(m); return sum(a*np.sin(2*np.pi*f*r*t+r)*np.exp(-t*k) for r,a,k in ((1,1,2),(1.48,.7,2.8),(2.09,.6,3.6),(2.9,.4,5),(4.3,.25,8)))+.5*filt(R.normal(size=len(t)),2200)*np.exp(-t*30)
def groan(d,f0,f1): t=T(d); f=f0*(f1/f0)**(t/d)*(1+.03*np.sin(2*np.pi*3*t)); return np.tanh(filt(saw(f,t,(-13,0,16),16),700)*2)*np.sin(np.pi*t/d)**.7
def bubbles(n,d):
    y=np.zeros(int((d+.2)*SR))
    for _ in range(n): t=T(.13); f=260+R.random()*800; q=np.sin(2*np.pi*(f*t+f*4*t*t))*np.exp(-t*30)*(.3+R.random()*.7); i=int(R.random()*d*SR); y[i:i+len(q)]+=q
    return y
def choir(ms,d): t=T(d); return sum(filt(saw(hz(m)*(1+.006*np.sin(2*np.pi*5*t+m)),t,(-9,0,8),12),[380,2400],'band') for m in ms)*np.sin(np.pi*np.minimum(1,t/d))**.6/len(ms)*1.8
def beat(): t=T(.32); return np.tanh((np.sin(2*np.pi*(44*t+5*(1-np.exp(-t*26))))*np.exp(-t*11))*2)
# it rises out of the sand: the deep, chains, then the doors settle
m=Mix(5.2); m.put(0,groan(3.2,30,58),.9,0,.4); m.put(0,filt(R.normal(size=int(3.4*SR)),[60,500],'band')*np.sin(np.pi*T(3.4)/3.4)*2.2,.6); m.put(.2,bubbles(60,3.4),.35,0,.4)
for i in range(16): m.put(.5+i*.14,link(),.1+.005*i,(-1)**i*.6,.35)
t=T(2.8); m.put(1.0,np.sin(2*np.pi*np.cumsum(hz(57)*(1+.5*np.sin(np.pi*t/2.8)**2-.2*t/2.8))/SR)*np.sin(np.pi*t/2.8)**2,.22,.3,.9); m.put(2.7,boom(1.6),1.); m.put(2.7,iron(34),.7,0,.5); m.put(2.75,choir((45,52,57,60),2.2),.45,0,.6); m.done('locker-rise',-18,.9)
# fifteen seconds with it watching: a heart that speeds up, a climbing hum, a bell for every second of the last five
m=Mix(15.6); a=0.
while a<14.6: k=a/15; m.put(a,beat(),.7+.35*k,0,.12); m.put(a+.2-.07*k,beat(),.42+.3*k,0,.12); a+=1.05-.62*k
t=T(15); u=t/15; m.put(0,filt(saw(hz(33)*2**(u*.75),t,(-12,0,13),16),520)*(.25+.75*u),.5,0,.3); m.put(0,choir((45,51),15)*(.3+.7*u),.32,0,.6); m.put(0,bubbles(70,14.5),.12,0,.5)
for i in range(15): m.put(i,iron(76 if i<10 else 81,.5),.05 if i<10 else .13+.02*(i-10),(-1)**i*.4,.4)
m.put(12.2,whoosh(2.8,200,2600,.96),.5); m.done('locker-ask',-20,.15)
# not enough: it only knocks back
m=Mix(1.); m.put(0,iron(38,.9),.8); m.put(0,beat(),1.); [m.put(.06+i*.05,link(),.12,(-1)**i*.6,.3) for i in range(4)]; m.done('locker-knock',-21,.4)
# the lock turns, the doors swing, light and gold
m=Mix(5.4); m.put(0,iron(62,.5),.5); m.put(.16,iron(57,.5),.6); m.put(.34,iron(45,1.1),.9); m.put(.34,kick(),.9); m.put(.5,groan(1.3,46,92),.8,0,.4); m.put(1.1,whoosh(1.1,260,6200,.45),.9,0,.4); m.put(1.35,boom(2),1.); m.put(1.35,choir((57,64,69,73,76,81),3.4),.62,0,.7)
for i in range(26): m.put(1.4+R.random()*2,bell(81+[0,4,7,12,16][i%5],1.),.08,R.random()*2-1,.6)
for a,l,ns in ((1.4,.2,(57,61,64)),(1.68,.2,(57,62,66)),(1.96,1.7,(57,64,69,73,76))): [m.put(a,brass(n,l),.24,(i-1.5)*.3,.5) for i,n in enumerate(ns)]; m.put(a,kick(),.5)
m.done('locker-open',-17,1.)
# too late: it goes back down and takes the light with it
m=Mix(4.2); m.put(0,iron(33,2),1.,0,.5); m.put(.05,boom(1.6),.9); m.put(.3,groan(2.8,66,27),.9,0,.4); m.put(.2,bubbles(90,2.8),.5,0,.4); m.put(.3,filt(R.normal(size=int(3*SR)),[50,420],'band')*np.sin(np.pi*T(3)/3)*2,.6); [m.put(.5+i*.24,brass(n,.3),.2,0,.6) for i,n in enumerate((57,56,55,51))]; m.done('locker-sink',-19,1.2)
# the boss crew: thunder, war drums, a horn across the water
m=Mix(5.); m.put(0,boom(2.2),1.,0,.5); m.put(0,filt(R.normal(size=int(2.4*SR)),[80,2600],'band')*np.exp(-T(2.4)*1.7)*(1+.7*np.sin(2*np.pi*7*T(2.4))),.8,-.2,.5)
for i,a in enumerate((.55,.95,1.15,1.35,1.75,2.15,2.35,2.55)): m.put(a,kick(),1.); m.put(a,beat(),.8); m.put(a,filt(R.normal(size=int(.2*SR)),1700)*np.exp(-T(.2)*24),.5)
m.put(.6,horn((38,45),1.),.4,0,.6); m.put(1.8,horn((41,48),1.1),.45,0,.6); [m.put(2.95,brass(n,1.4),.26,(i-2)*.3,.5) for i,n in enumerate((38,45,50,53,57))]; m.put(2.95,boom(1.6),.9); m.put(2.95,choir((50,57,62,65),1.9),.4,0,.7); m.done('boss-in',-18,.8)
