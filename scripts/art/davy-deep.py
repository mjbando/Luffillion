"""Davy Jones' Locker and the boss crew's ship. python3 scripts/art/davy-deep.py"""
import sys, importlib.util; sys.path.insert(0, 'scripts/art'); from davy_kit import *
P = importlib.util.module_from_spec(sp := importlib.util.spec_from_file_location('packs', 'scripts/art/davy-packs.py')); sp.loader.exec_module(P)
OUT = 'public/art/deck/'; INK = ramp('#02060c'); GOLD = P.GOLD; rng = np.random.default_rng(5)
save = lambda im, n: (im.save(OUT+n+'.png'), im)[1]
SEA = ramp('#01040c', '#021020', '#042438', '#08404e', '#0e6468', '#1c948c', '#5cd0b0', '#d0fff0')
RUST = ramp('#0a0608', '#22161a', '#432a28', '#6c4434', '#986848', '#c49468', '#ecc898', '#fff4d8')
IRON = ramp('#04080e', '#0c1a22', '#183038', '#2a4c50', '#467470', '#74a898', '#b8dcc4', '#f4fff0')
FLESH = ramp('#0c0418', '#240c34', '#48184c', '#7a2c60', '#b04c70', '#e08488', '#fcc8b8', '#fff4ec')
CORAL = ramp('#2c0818', '#641430', '#a8283c', '#e4544c', '#ff9470', '#ffd4ac', '#fff8ec')
KELP = ramp('#02100c', '#062418', '#0c4028', '#186438', '#349450', '#7cc868', '#d8f49c')
BONE = ramp('#1c1814', '#4c4438', '#8c8068', '#c8bc98', '#f0e8c8', '#fffff0')
STORM = ramp('#02030e', '#070a26', '#101a48', '#203070', '#3c549c', '#7090c8', '#b8d8f0', '#ffffff')
WOOD = ramp('#04040c', '#0c0c1c', '#1a1a30', '#2e2c48', '#4a4462', '#706888', '#a8a0b8', '#e8e4f0')
def curve(pts, n=90):
    A = np.array(pts, float); t = np.linspace(0, len(A)-1.001, n); i = t.astype(int); f = (t-i)[:, None]; g = lambda k: A[np.clip(i+k, 0, len(A)-1)]
    return .5*((2*g(0))+(-g(-1)+g(1))*f+(2*g(-1)-5*g(0)+4*g(1)-g(2))*f**2+(-g(-1)+3*g(0)-3*g(1)+g(2))*f**3)
def arm(a, pts, r0, r1, side=1):
    """A kraken's arm: round, wet, with two rows of suckers along the inside."""
    X, Y = a.x, a.y; C = curve(pts, 130); R = r0+(r1-r0)*np.linspace(0, 1, 130)**.8; D = np.stack([np.hypot(X-c[0], Y-c[1])-q for c, q in zip(C, R)]); k = D.argmin(0); d = D.min(0); T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]+1e-6
    s = ((X-C[k, 0])*-T[k, 1]+(Y-C[k, 1])*T[k, 0])/np.maximum(R[k], .5); nx, ny = -T[k, 1]*s, T[k, 0]*s; lit = .46+(-nx*.4-ny*.55)*.6-.1*s*s+(a.n.fbm(X*.2, Y*.2)-.5)*.3+.1*np.sin(k*.5); a.fill((d < 1.6) & (d >= 0), INK, 0, 0); a.fill(d < 0, FLESH, lit, .7)
    spots = (d < -1.5) & (s*side < -.1) & (a.n.at(X*.42, Y*.42) > .74); a.fill(spots, FLESH, lit-.2, .4)
    for q in range(6, 124, 6):
        if R[q] < 2.2: continue
        x, y = C[q]+np.array([-T[q, 1], T[q, 0]])*R[q]*.5*side; c = circ(X, Y, x, y, max(1.1, R[q]*.32)); a.fill((c < .9) & (d < -.4), FLESH, .2, 0); a.fill((c < 0) & (d < -.4), FLESH, .94, 0); a.fill((circ(X, Y, x+.3, y+.4, max(.5, R[q]*.13)) < 0) & (d < -.4), FLESH, .34, 0)
def sea(w=480, h=360):
    """The bottom of the sea: light falling from far above, wrecks, kelp and bones."""
    a = Art(w, h, 21); X, Y, n = a.x, a.y, a.n; cx = w/2
    a.fill(True, SEA, .5-.44*sm(0, h*.85, Y)+.3*np.exp(-((X-cx)/120)**2)*sm(h, 40, Y)*.8+(n.fbm(X*.012, Y*.03, 5)-.5)*.34)
    for i, (x0, wd, s) in enumerate(((-150, 18, .32), (-84, 26, .2), (-20, 34, .05), (52, 24, -.12), (120, 20, -.26), (190, 14, -.4))): xx = X-cx-x0-(Y)*s*-1*.5; a.light(.17*np.exp(-(xx/(wd*(.5+Y/h)))**2)*sm(h*.95, 0, Y)*(.7+.6*n.at(X*.05+i*9, Y*.01)))
    for k, (y0, amp, t) in enumerate(((236, 44, .2), (268, 30, .13))): rg = y0-amp*(n.fbm(X*.017+k*11, X*0+k, 4)*2-.7)-34*sm(120, 260, np.abs(X-cx)); a.fill(Y > rg, SEA, t+.1*sm(10, 0, Y-rg)-.1*sm(0, 60, Y-rg)+(n.fbm(X*.08, Y*.1)-.5)*.14)
    # a wreck on each side, ribs open
    for s, x0, y0, k in ((-1, cx-176, 262, 1), (1, cx+186, 250, .86)):
        hull = poly(X, Y, [(x0-s*-70*k, y0-52*k), (x0+s*-40*k, y0-34*k), (x0+s*-66*k, y0+34*k), (x0+s*60*k, y0+34*k)]); a.fill((hull < 1.5) & (hull >= 0), INK, 0, 0); a.fill(hull < 0, WOOD, .3+.12*np.sin(Y*.9)+(n.fbm(X*.2, Y*.4)-.5)*.3-.12*sm(y0-40, y0+34, Y), .8)
        for j in range(6): r = seg(X, Y, x0+s*(-52+j*18)*k, y0+30*k, x0+s*(-60+j*20)*k, y0-(26+j*5)*k, 1.6); a.fill((r < 1) & (r >= 0), INK, 0, 0); a.fill(r < 0, WOOD, .5, .4)
        m = seg(X, Y, x0, y0-20*k, x0+s*34*k, y0-128*k, 3, 1.6); a.fill((m < 1.4) & (m >= 0), INK, 0, 0); a.fill(m < 0, WOOD, .36, .5); sail = poly(X, Y, [(x0+s*20*k, y0-112*k), (x0+s*52*k, y0-98*k), (x0+s*30*k, y0-52*k), (x0+s*14*k, y0-62*k)])+(n.fbm(X*.16, Y*.16)-.5)*16; a.fill(sail < 0, WOOD, .42+(n.fbm(X*.2, Y*.06)-.5)*.4, .9)
    fl = h-46-10*np.sin((X-cx)*.013+1.6)+(n.fbm(X*.05, X*0, 3)-.5)*10; a.fill((Y > fl-1.4) & (Y < fl), INK, 0, 0); a.fill(Y > fl, SEA, .42-.3*sm(0, 50, Y-fl)+.24*np.exp(-((X-cx)/110)**2)+.12*(np.sin(Y*1.1+n.at(X*.06, Y*.3)*9) > .4)+(n.fbm(X*.2, Y*.3)-.5)*.2)
    for i in range(34): # kelp, thick at the edges
        x = (i*.618 % 1)*w; e = abs(x-cx)/cx
        if e < .34: continue
        L = 40+e*130*(.6+.6*((i*.37) % 1)); base = h-34+(i*13 % 26); c = curve([(x, base), (x+9*np.sin(i), base-L*.35), (x-11*np.sin(i*2), base-L*.7), (x+8*np.cos(i), base-L)], 60); D = np.stack([np.hypot((X-p), (Y-q)*.6)-(2.6-1.8*j/60) for j, (p, q) in enumerate(c)]); d = D.min(0); a.fill((d < 1.1) & (d >= 0), INK, 0, 0); a.fill(d < 0, KELP, .32+.3*((i*.7) % 1)-.2*sm(base-L, base, Y), .6)
        for j in range(4, 58, 7): p, q = c[j]; s = 1 if j % 2 else -1; qx, qy = rot(X, Y, p+s*6, q-2, s*.7); lf = np.hypot(qx-p-s*6, (qy-q+2)*2.6)-5.4; a.fill((lf < 1) & (lf >= 0), INK, 0, 0); a.fill(lf < 0, KELP, .5+.2*((i*.7) % 1), .5)
    for i in range(26): # coral, bones and coins on the sand
        x = rng.random()*w; y = h-34+rng.random()*30
        if i % 3 == 0:
            for k in range(5): g = -1.57+(k-2)*.36; b = seg(X, Y, x, y, x+np.cos(g)*(12+k % 2*5), y+np.sin(g)*(12+k % 2*5), 2.2, 1.2); a.fill((b < 1.1) & (b >= 0), INK, 0, 0); a.fill(b < 0, CORAL, .5+.06*(y-Y), .5)
        elif i % 3 == 1: a.relief(np.hypot(X-x, (Y-y)*2)-3.4, GOLD, 2, .55, .5, .5, INK)
        else: a.relief(U(circ(X, Y, x, y, 4), box(X, Y, x, y+4, 2.6, 2.4, 1)), BONE, 3, .5, .5, .3, INK); a.fill(U(circ(X, Y, x-1.6, y, 1.1), circ(X, Y, x+1.6, y, 1.1)) < 0, INK, 0, 0)
    for i in range(70): x, y, r = rng.random()*w, rng.random()*h*.9, .8+rng.random()*2.2; c = circ(X, Y, x, y, r); a.fill(np.abs(c) < .55, SEA, .9, 0)
    a.light(-.3*sm(150, 270, np.abs(X-cx))); return save(a.out().convert('RGB'), 'locker-sea')
W, H = 188, 232
def arch(X, Y, cx, w, top, bot): r = w; return U(np.hypot(X-cx, Y-top-r)-r, box(X, Y, cx, (top+r+bot)/2, w, (bot-top-r)/2))
def door():
    """Two iron doors under one skull. The page slides the halves apart."""
    a = Art(W, H, 9); X, Y, n = a.x, a.y, a.n; cx = W/2; d = arch(X, Y, cx, 66, 22, 214); a.relief(d, IRON, 7, .42, .5, .2, INK, .42)
    r = n.fbm(X*.07, Y*.05, 5); a.fill((d < -2) & (r > .56), RUST, .3+(r-.5)*1.5+(n.fbm(X*.3, Y*.3)-.5)*.3); a.light(np.where((d < -2) & (np.sin(Y*.5+n.at(X*.2, Y*.05)*5) > .93), -.12, 0))
    for y in (76, 128, 180): b = I(box(X, Y, cx, y, 64, 6.4, 1), d+3); a.relief(b, RUST, 3, .52, .55, .4, INK, .3); [a.relief(circ(X, Y, x, y, 2.6), GOLD, 2.4, .56, .55, .5, INK) for x in np.linspace(cx-54, cx+54, 8)]
    for s in (-1, 1):
        g = ring(X, Y, cx+s*36, 103, 13, 2.4); a.relief(circ(X, Y, cx+s*36, 90, 4.6), GOLD, 3.4, .5, .55, .45, INK); a.relief(np.where(Y > 90, g, 9), GOLD, 2.4, .56, .55, .5, INK) # knockers
        w = np.hypot(X-cx-s*36, Y-154); u = (w/15*1.9-np.arctan2(Y-154, (X-cx-s*36)*s)/(2*np.pi)) % 1; a.fill((w < 15) & (np.abs(u-.5) < .13), IRON, .12, 0); a.fill((w < 15) & (np.abs(u-.62) < .05), IRON, .86, 0)
    a.fill((np.abs(X-cx) < 1.1) & (d < 0), INK, 0, 0)
    for i in range(46): # barnacles, thick near the ground
        x, y = cx+(rng.random()-.5)*126, 212-rng.random()**2.2*110; q = 1.6+rng.random()*2.6
        if not (d[int(y), int(np.clip(x, 0, W-1))] < -4) or abs(x-cx) < 5: continue
        a.relief(circ(X, Y, x, y, q), BONE, q, .5, .5, .3, INK, .1); a.fill(circ(X, Y, x, y, q*.36) < 0, INK, 0, 0)
    img = a.out(); return save(img, 'locker-door')
def lock():
    """The skull that holds them shut. Its eyes and mouth are the keyhole."""
    a = Art(72, 78, 4); X, Y, n = a.x, a.y, a.n; c = 36
    for s in (-1, 1): a.relief(seg(X, Y, c-s*28, 16, c+s*28, 66, 4, 4), RUST, 3.4, .5, .5, .4, INK, .3); [a.relief(circ(X, Y, c+s*q[0], q[1], 5), GOLD, 3.6, .56, .55, .5, INK) for q in ((28, 16), (28, 66))]
    sk = U(np.hypot((X-c)*.94, Y-32)-23, box(X, Y, c, 54, 14, 11, 4)); a.relief(sk, GOLD, 13, .5, .6, .45, INK, .16)
    for s in (-1, 1): e = np.hypot((X-c-s*9.6)*.94, (Y-33)*1.0)-6.8; a.fill(e < 1.2, GOLD, .16, 0); a.fill(e < 0, INK, 0, 0)
    a.fill(poly(X, Y, [(c, 39), (c-4, 47), (c+4, 47)]) < 0, INK, 0, 0); a.fill(U(circ(X, Y, c, 55, 3.4), poly(X, Y, [(c-1.6, 55), (c+1.6, 55), (c+3.8, 65), (c-3.8, 65)])) < 0, INK, 0, 0); [a.fill((np.abs(X-c-k) < .7) & (Y > 53) & (Y < 65) & (sk < -1), GOLD, .1, 0) for k in (-10, -7, 7, 10)]
    for s in (-1, 1): h = poly(X, Y, [(c+s*14, 14), (c+s*31, 2), (c+s*21, 20)]); a.relief(h, BONE, 3.6, .54, .55, .4, INK)
    return save(a.out(), 'locker-lock')
def frame():
    """Driftwood, coral and gold around the doors, with nothing in the middle."""
    a = Art(W, H, 31); X, Y, n = a.x, a.y, a.n; cx = W/2; hole = arch(X, Y, cx, 66, 22, 214); out = arch(X, Y, cx, 82, 6, 224)+(n.fbm(X*.1, Y*.1)-.5)*5; f = I(out, -hole); a.relief(f, RUST, 8, .44, .55, .3, INK, .4); a.light(np.where((f < -2) & (np.sin(np.arctan2(Y-90, X-cx)*26+n.at(X*.2, Y*.2)*4) > .8) & (Y < 90), -.2, 0)); a.light(np.where((f < -2) & (np.sin(X*1.4+n.at(X*.1, Y*.06)*6) > .72) & (Y >= 90), -.18, 0))
    a.relief(np.abs(hole-1.6)-1.8, GOLD, 1.8, .54, .55, .45, INK)
    for g in np.linspace(-2.75, -.39, 7): x, y = cx+np.cos(g)*75, 89+np.sin(g)*75; a.relief(circ(X, Y, x, y, 6), GOLD, 4.4, .54, .55, .45, INK); a.relief(circ(X, Y, x, y, 3), SEA, 2.8, .74, .5, .5, INK)
    for s in (-1, 1):
        for i, (x, y, k) in enumerate(((80, 206, 1.3), (74, 178, .8), (82, 150, .9))):
            for j in range(6): g = -1.57+(j-2.5)*.4; b = seg(X, Y, cx+s*x, y+12, cx+s*x+np.cos(g)*(15+j % 2*6)*k, y+12+np.sin(g)*(17+j % 2*6)*k, 2.8*k, 1.6*k); a.relief(b, CORAL if i != 1 else KELP, 2.4, .5, .5, .4, INK, .1)
    step = box(X, Y, cx, 224, 90, 7, 3); a.relief(step, IRON, 5, .5, .5, .3, INK, .4); return save(a.out(), 'locker-frame')
def arms():
    """The kraken that keeps it. One picture for each side."""
    a = Art(130, 260, 12); arm(a, [(6, 262), (34, 226), (70, 196), (86, 150), (62, 118), (46, 140), (60, 158)], 15, 2.4, 1); arm(a, [(-6, 214), (26, 186), (30, 130), (56, 84), (96, 66), (112, 88), (96, 100)], 12, 2, -1); arm(a, [(-6, 130), (14, 104), (12, 60), (36, 26), (70, 16), (80, 32), (66, 38)], 9, 1.7, -1); arm(a, [(30, 262), (66, 246), (98, 238), (118, 214), (106, 198), (96, 210)], 10, 2, 1)
    return save(a.out(), 'locker-arms')
def boss(w=480, h=240):
    """The boss crew's ship, coming straight out of the storm. The stage on its bow is left empty for whoever leads it."""
    a = Art(w, h, 17); X, Y, n = a.x, a.y, a.n; cx = w/2; q = n.fbm(X*.02+n.fbm(X*.016, Y*.03)*3, Y*.04, 5); eye = np.hypot((X-cx)*.7, Y-70); a.fill(True, STORM, .1+.5*sm(.36, .74, q)*sm(210, 0, Y)+.5*np.exp(-(eye/84)**2))
    for s, pts in ((-1, [(112, 0), (124, 30), (110, 44), (130, 78), (120, 92), (134, 130)]), (1, [(150, 0), (140, 26), (156, 46), (142, 70), (150, 104)]), (-1, [(196, 0), (188, 34), (204, 60), (194, 88)])): d = U(*[seg(X, Y, cx+s*p[0], p[1], cx+s*r[0], r[1], .7) for p, r in zip(pts, pts[1:])]); a.light(.4*np.exp(-np.maximum(d, 0)/5)); a.fill(d < 0, STORM, 1, 0)
    r = np.hypot(X-cx, Y-74); a.light(.12*(np.sin(np.arctan2(Y-74, X-cx)*22) > .3)*sm(170, 30, r))
    # masts, yards and black sails with a skull on the main
    for x, y0, k in ((-104, 24, .74), (104, 24, .74), (0, 2, 1)):
        m = seg(X, Y, cx+x, 196, cx+x, y0-4, 4*k, 2.4*k); a.relief(m, WOOD, 3, .5, .5, .3, INK)
        for yy, ww in ((y0+16*k, 56*k), (y0+70*k, 74*k)):
            sag = 9*k*(1-((X-cx-x)/ww)**2); body = I(np.abs(X-cx-x)-ww+(Y-yy)*.07, yy-Y, Y-yy-42*k-sag); a.fill((body < 1.6) & (body >= 0), INK, 0, 0); a.fill(body < 0, WOOD, .34+.2*np.sin((X-cx-x)/ww*5.2+1.2)-.12*sm(yy, yy+44*k, Y)+(n.fbm(X*.1, Y*.05)-.5)*.24, .8); tear = (body < 0) & (Y > yy+34*k) & (n.at(X*.3+x, Y*.2) > .74); a.fill(tear, STORM, .3, .8); a.relief(seg(X, Y, cx+x-ww-5, yy, cx+x+ww+5, yy, 2.4*k), WOOD, 2.2, .6, .5, .3, INK)
    for s in (-1, 1): [a.fill(np.abs(seg(X, Y, cx+s*4, 6, cx+s*(60+j*34), 176, .1)) < .55, WOOD, .5, 0) for j in range(4)]
    # the hull, bow on
    hull = poly(X, Y, [(cx-150, 150), (cx+150, 150), (cx+112, 214), (cx+44, 250), (cx-44, 250), (cx-112, 214)]); a.relief(hull, WOOD, 16, .4, .55, .25, INK, .3); a.light(np.where((hull < -2) & (np.sin((Y+np.abs(X-cx)*.16)*.66) > .84), -.18, 0)); a.relief(poly(X, Y, [(cx-158, 142), (cx+158, 142), (cx+150, 154), (cx-150, 154)]), GOLD, 4, .5, .55, .4, INK, .1)
    for s in (-1, 1):
        for i in range(4): x = cx+s*(42+i*28); y = 178-i*1.5; a.relief(box(X, Y, x, y, 9, 8, 1), GOLD, 2.4, .46, .5, .4, INK); a.fill(box(X, Y, x, y, 6.6, 5.6) < 0, INK, 0, 0); a.relief(ring(X, Y, x, y+1, 3.2, 1.7), P.IRON, 2, .6, .5, .5, INK)
        for i, x in enumerate((60, 138)): a.relief(box(X, Y, cx+s*x, 130, 3.6, 7, 1), GOLD, 2.6, .5, .55, .45, INK); a.light(.42*np.exp(-(np.hypot(X-cx-s*x, Y-130)/20)**2)); a.fill(box(X, Y, cx+s*x, 130, 1.9, 4.6) < 0, GOLD, 1, 0)
    sk = U(np.hypot((X-cx)*.86, Y-196)-25, box(X, Y, cx, 220, 15, 13, 4)); a.relief(sk, BONE, 14, .46, .6, .35, INK, .2); [a.fill(np.hypot(X-cx-s*10.5, Y-198)-7 < 0, INK, 0, 0) or a.fill(np.hypot(X-cx-s*10.5, Y-199)-2.6 < 0, STORM, .92, 0) for s in (-1, 1)]; a.fill(poly(X, Y, [(cx, 206), (cx-4.5, 214), (cx+4.5, 214)]) < 0, INK, 0, 0); [a.fill((np.abs(X-cx-k) < .8) & (Y > 219) & (sk < -1.4), INK, 0, 0) for k in (-9, -4.5, 0, 4.5, 9)]
    for s in (-1, 1): a.relief(poly(X, Y, [(cx+s*17, 180), (cx+s*58, 158), (cx+s*50, 174), (cx+s*28, 192)]), BONE, 5, .5, .55, .4, INK, .1)
    # the stage: a dais of gold with light standing on it
    a.relief(np.hypot((X-cx)/3.3, (Y-144))-13.5, GOLD, 4, .5, .55, .4, INK); a.fill(np.hypot((X-cx)/3.3, Y-142)-10.6 < 0, STORM, .62+.3*np.exp(-((X-cx)/26)**2), .8); a.light(np.where((Y < 143), .2*np.exp(-((X-cx)/(20+(143-Y)*.16))**2), 0))
    for i, y in enumerate((214, 225, 235)): P.waves(a, X, Y, n, y, STORM, 5, 9+i*3, .6-i*.07, .12, i*2.3, STORM)
    a.light(-.26*sm(120, 260, np.abs(X-cx))); return save(a.out().convert('RGB'), 'boss')
if __name__ == '__main__':
    S = sea(); D = door(); L = lock(); F = frame(); A = arms(); B = boss(); T = Image.new('RGBA', (980, 620), '#000'); T.paste(S, (0, 0)); T.alpha_composite(D, (146, 90)); T.alpha_composite(F, (146, 90)); T.alpha_composite(L, (204, 170)); T.alpha_composite(A, (90, 80)); T.alpha_composite(A.transpose(0), (260, 80)); T.paste(B, (490, 0)); T.alpha_composite(D, (500, 260)); T.alpha_composite(L, (700, 260)); T.alpha_composite(A, (800, 260)); T.save('/tmp/mv/deep.png')
