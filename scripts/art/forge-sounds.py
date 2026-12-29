"""The Forge, the pack shop, and how a ranked match ends: python3 scripts/art/forge-sounds.py public/sounds. Every note here is original."""
exec(open('scripts/art/davy-deep-sounds.py').read().split('# it rises out of the sand')[0])
noise = lambda d: R.normal(size=int(d*SR))
def anvil(m=74, d=1.5): t = T(d); f = hz(m); return sum(a*np.sin(2*np.pi*f*r*t+r)*np.exp(-t*k) for r, a, k in ((1, 1, 3.6), (1.51, .8, 4.2), (2.72, .6, 6), (4.13, .45, 9), (5.9, .3, 14)))*.6+filt(noise(d), 3800, 'high')*np.exp(-t*60)*.8
def hiss(d): t = T(d); return filt(noise(d), [1800, 9000], 'band')*np.exp(-t*3.2)*(.5+.5*R.random(len(t)))
def coins(m, a, n, s=1.): [m.put(a+R.random()*s, bell(86+[0, 4, 7, 9, 12][i % 5], .5), .07+R.random()*.05, R.random()*1.6-.8, .4) for i in range(n)]
# somebody drops into the fire
m = Mix(1.2); m.put(0, whoosh(.3, 400, 1800, .6), .4); m.put(.02, hiss(.9), .5, 0, .3); m.put(0, boom(.7), .6); m.put(.05, bubbles(8, .5), .35, 0, .3); m.done('forge-drop', -20, .3)
# it boils over
m = Mix(1.9); t = T(1.6); m.put(0, filt(noise(1.6), [60, 900], 'band')*(t/1.6)**1.4*2.6, .7, 0, .2); m.put(0, bubbles(80, 1.5), .5, 0, .3); m.put(0, groan(1.6, 40, 104), .5, 0, .3); m.put(.3, whoosh(1.25, 300, 5200, .95), .6, 0, .4)
for i in range(12): m.put(i*.13, kick(), .2+i*.05)
m.done('forge-boil', -19, .12)
# the hammer
m = Mix(1.8); m.put(0, anvil(69), .9, -.1, .4); m.put(.004, anvil(76, 1.2), .5, .2, .5); m.put(0, boom(1.), .9); m.put(0, kick(), .9); m.put(.03, hiss(.5), .35, 0, .3); m.done('forge-strike', -17, .3)
# somebody better climbs out
def born(name, up, L, tail):
    m = Mix(tail); m.put(0, boom(2.2), 1.); m.put(0, whoosh(.8, 500, 8000, .15), .7, 0, .5); m.put(0, hiss(1.4), .4, 0, .4)
    for i, (a, l, ns) in enumerate(L):
        for j, q in enumerate(ns): m.put(a, brass(q+up, l), .26, (j-1.5)*.3, .5)
        m.put(a, kick(), .7); m.put(a, iron(38+up % 12, .8), .2)
    a, l, ns = L[-1]; m.put(a, choir(tuple(q+up for q in ns), min(l+1, tail-a-.2)), .5, 0, .7); [m.put(1.52+i*.055, bell(74+up+[0, 4, 7, 12, 16, 19, 24][i % 7], .9), .15, (-1)**i*.5, .6) for i in range(12)]; coins(m, 1.6, 14, 1.4); m.done(name, -16, .8)
born('forge-born', 0, [(.0, .3, (50, 57, 62)), (.36, .3, (52, 59, 64)), (.72, .3, (54, 61, 66)), (1.5, 1.5, (50, 57, 62, 66, 69))], 4.)
born('forge-born-top', 2, [(.0, .26, (50, 57, 62)), (.3, .26, (48, 55, 60, 64)), (.6, .26, (53, 60, 65, 69)), (.95, .5, (55, 62, 67, 71)), (1.5, 2.3, (50, 57, 62, 66, 69, 74, 78))], 5.2)
# coins over the counter and a pack slid back
m = Mix(1.2); coins(m, 0, 9, .28); m.put(.02, filt(noise(.12), 3000, 'high')*np.exp(-T(.12)*30), .5); m.put(.38, filt(noise(.3), [900, 5000], 'band')*np.sin(np.pi*T(.3)/.3), .5, 0, .1); [m.put(.62+i*.09, bell(q, .7), .2, i*.2-.2, .5) for i, q in enumerate((81, 85, 88))]; m.done('pack-buy', -20, .4)
# won: the flags drop, drums, and a tune with the sun behind it
def drum(m, a, v=1.): m.put(a, kick(), v); m.put(a, filt(noise(.22), 1500)*np.exp(-T(.22)*20), .4*v)
m = Mix(7.6); m.put(0, boom(1.8), .8); m.put(0, whoosh(.5, 300, 5000, .8), .5, 0, .3); mel = ((.0, .17, 69), (.18, .17, 69), (.36, .17, 69), (.54, .5, 74), (1.08, .17, 73), (1.26, .17, 74), (1.44, .7, 78), (2.16, .34, 76), (2.52, .17, 74), (2.70, .17, 76), (2.88, .34, 78), (3.24, .34, 81), (3.60, 1.9, 86))
for a, l, q in mel: m.put(a, brass(q, l+.05), .34, -.15, .45); m.put(a, brass(q-12, l+.05), .2, .25, .45)
for a, l, ns in ((.54, .85, (50, 57, 62, 66)), (1.44, .68, (55, 59, 62, 67)), (2.16, .68, (57, 61, 64, 69)), (2.88, .68, (59, 62, 66, 71)), (3.6, 2.2, (50, 57, 62, 66, 69, 74))): [m.put(a, brass(q, l), .15, (j-2)*.32, .5) for j, q in enumerate(ns)]
for a in (.0, .18, .36, .54, 1.08, 1.26, 1.44, 1.8, 2.16, 2.52, 2.70, 2.88, 3.06, 3.24, 3.33, 3.42, 3.51, 3.6): drum(m, a, .8 if a not in (.54, 1.44, 2.16, 3.6) else 1.1)
m.put(3.6, choir((62, 66, 69, 74), 3.2), .5, 0, .7); m.put(3.6, boom(2.4), .9); [m.put(3.62+i*.07, bell(74+[0, 4, 7, 12, 16, 19, 24, 19][i % 8], 1.1), .14, (-1)**i*.6, .6) for i in range(16)]; coins(m, 3.7, 26, 2.2); m.done('match-won', -16, 1.4)
# lost: thunder, one bell, and the same tune with the wind gone out of it
m = Mix(6.4); m.put(0, boom(2.4), .9, 0, .5); m.put(0, filt(noise(3), [70, 1800], 'band')*np.exp(-T(3)*1.4)*(1+.6*np.sin(2*np.pi*6*T(3))), .6, -.2, .5); m.put(0, filt(noise(6), [500, 2600], 'band')*np.sin(np.pi*T(6)/6)*.5, .16)
for a, l, q in ((.5, .5, 69), (1.05, .5, 65), (1.6, .5, 64), (2.15, 1.2, 62), (3.4, 2.2, 57)): m.put(a, brass(q-12, l), .3, 0, .6); m.put(a, pluck(q, 1.2), .2, .2, .5)
for a, ns in ((.5, (50, 53, 57)), (2.15, (46, 53, 58)), (3.4, (45, 52, 57, 60))): m.put(a, choir(ns, 2.6 if a > 3 else 1.6), .36, 0, .7)
m.put(3.4, iron(33, 2.6), .7, 0, .6); m.done('match-lost', -19, 1.4)
# level: two swords, and nobody any the wiser
m = Mix(4.2); m.put(0, anvil(78, 1.2), .5, -.5, .5); m.put(.14, anvil(80, 1.2), .5, .5, .5); [m.put(.5+i*.3, brass(q, .28 if i < 3 else 1.5), .3, 0, .5) for i, q in enumerate((62, 67, 69, 67))]; m.put(1.4, choir((55, 62, 67), 2.2), .4, 0, .6); drum(m, .5); drum(m, 1.4); m.done('match-level', -19, 1.)
# a new rank: 3 seconds of the old one breaking and the sea opening, then it comes up. Four sizes of the same tune.
def rank(name, lv):
    up = (0, 2, 3, 5)[lv]; H = 3.25; m = Mix(H+6.6); n = 14+lv*4
    for i in range(n): m.put(i*H/n, link(), .1+.02*i, (-1)**i*.6, .35); a = H*(1-(1-i/n)**1.7); m.put(a, kick(), .3+.7*i/n)
    m.put(.55, iron(60, .8), .6); m.put(1.15, iron(57, .8), .7, .2); m.put(1.7, iron(50, 1.2), .9, -.2); m.put(1.7, filt(noise(.9), 2600, 'high')*np.exp(-T(.9)*6), .6, 0, .4); t = T(H); m.put(0, filt(noise(H), [50, 1100], 'band')*(t/H)**2*2.4, .7, 0, .2); m.put(0, groan(H, 33+up, 70+up), .6, 0, .4); m.put(1.5, whoosh(1.75, 180, 7000, .97), .8, 0, .4)
    if lv > 1: m.put(1.9, horn((38+up, 45+up), 1.2), .5, 0, .6)
    m.put(H, boom(2.8), 1.1); m.put(H, filt(noise(2.4), [300, 5000], 'band')*np.exp(-T(2.4)*1.8), .55, 0, .5)
    mel = ((0, .28, 62), (.3, .14, 62), (.45, .14, 64), (.6, .28, 66), (.9, .28, 69), (1.2, .58, 74), (1.8, .28, 73), (2.1, .28, 76), (2.4, 2.4+.3*lv, 78 if lv < 2 else 81))
    for a, l, q in mel: m.put(H+a, brass(q+up, l+.04), .34, -.1, .5); m.put(H+a, brass(q+up-12, l+.04), .22, .3, .5); drum(m, H+a, .9)
    for a, l, ns in ((0, .6, (50, 57, 62)), (.6, .6, (52, 59, 62, 67)), (1.2, .6, (55, 62, 67, 71)), (1.8, .6, (57, 61, 64, 69)), (2.4, 2.8, (50, 57, 62, 66, 69, 74))): [m.put(H+a, brass(q+up, l), .13+.02*lv, (j-2)*.35, .5) for j, q in enumerate(ns)]; m.put(H+a, choir(tuple(q+up for q in ns), l+.5), .22+.12*lv, 0, .7)
    m.put(H+2.4, boom(2.4), .9); [m.put(H+2.45+i*.06, bell(74+up+[0, 4, 7, 12, 16, 19, 24][i % 7], 1.), .13, (-1)**i*.6, .6) for i in range(14+lv*5)]
    if lv > 1: [m.put(H+a, iron(38+up, 2.2), .5, 0, .6) for a in (0, 1.2, 2.4)]
    if lv > 2: m.put(H+3.4, choir(tuple(q+up for q in (62, 66, 69, 74, 78, 81)), 3.), .6, 0, .8)
    m.done(name, -16, 1.6)
for lv in range(4): rank(f'rank-up-{lv}', lv)
