"""The road's three sounds: the chain coming off, the drive to the next stop, and pulling in. python3 scripts/art/journey-sounds.py public/sounds"""
import re, sys
src = open('scripts/art/creator-sounds.py').read(); cut = re.search(r'\n(?=# ?-+|m ?= ?Mix|def score|M ?= ?Mix)', src); exec(src[:cut.start()] if cut else src)
def clank(d=.25): t = T(d); return sum(a*np.sin(2*np.pi*f*t)*np.exp(-t*k) for f, a, k in ((1830, 1, 22), (2790, .7, 28), (4310, .5, 40), (6120, .3, 60)))*.5+filt(R.normal(size=len(t)), 5000, 'high')*np.exp(-t*90)*.5
m = Mix(1.5); [m.put(.04+i*.055+R.random()*.02, clank(.2+R.random()*.1), .5+R.random()*.3, R.random()*1.4-.7, .2) for i in range(9)]; m.put(.55, boom(.9), .8, 0, .2); m.put(.55, clank(.5), 1.2, 0, .4); m.put(.6, bell(76, 1.), .5, .2, .5); m.put(.7, bell(83, 1.), .5, -.2, .5); m.done('road-gate', -17, .3)
def engine(d):
    t = T(d); f = 38+34*np.clip(t/.7, 0, 1)+10*np.sin(np.clip(t-.9, 0, 9)*2.2)-26*np.clip((t-d+.7)/.7, 0, 1); y = np.tanh(filt(saw(f, t, (-9, 0, 8), 14), 420)*2.2)*(.8+.2*np.sign(np.sin(2*np.pi*np.cumsum(f/4)/SR))); return (y+.25*filt(R.normal(size=len(t)), [200, 900], 'band'))*np.minimum(1, t/.12)*np.minimum(1, (d-t)/.4)
m = Mix(3.3); m.put(0, engine(3.), .62, 0, .08); m.put(.05, horn((64, 68), .14), .5, .2, .25); m.put(.28, horn((64, 68), .3), .5, .2, .25); L = [57, 64, 69, 73, 76, 73, 69, 64]
for i in range(16): m.put(.5+i*.15, pluck(L[i % 8]+(12 if i > 7 else 0), .4), .34, (-1)**i*.4, .35)
for i in range(6): m.put(.5+i*.4, kick(.3), .5, 0, .05); m.put(.7+i*.4, hat(), .28, .3, .1)
m.done('road-drive', -18, .3)
m = Mix(2.4); m.put(0, filt(R.normal(size=int(.5*SR)), [2500, 7000], 'band')*np.exp(-T(.5)*7), .35, 0, .2); [m.put(.12+i*.09, brass(n, .16 if i < 3 else .9), .55, (i-1.5)*.2, .3) for i, n in enumerate((69, 73, 76, 81))]; [m.put(.39, brass(n, .9), .35, 0, .3) for n in (57, 64, 73)]; m.put(.39, boom(1.), .7, 0, .2); [m.put(.45+i*.07, bell(n, 1.2), .3, (-1)**i*.5, .5) for i, n in enumerate((81, 85, 88, 93, 97))]; m.done('road-arrive', -16, .5)
