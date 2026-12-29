"""Where a ranked match ends (won, lost, level) and the sea a new rank rises out of, once per rank. python3 scripts/art/results.py"""
import sys, importlib.util; sys.path.insert(0, 'scripts/art'); from journey_kit import *
K = importlib.util.module_from_spec(sp := importlib.util.spec_from_file_location('ranks', 'scripts/art/ranks.py')); sp.loader.exec_module(K)
D = importlib.util.module_from_spec(sp := importlib.util.spec_from_file_location('deep', 'scripts/art/davy-deep.py')); sp.loader.exec_module(D)
OUT = 'public/art/ranks/'; GOLD = R('#1c0a08 #44200c #7c4410 #b87418 #f0b030 #ffdc58 #fff4b0 #ffffff'); rng = np.random.default_rng(8)
DAWN = R('#14062c #34104c #6c1c64 #b03468 #ec5c5c #ff9850 #ffcc60 #fff0a4 #ffffff'); CLOUD = R('#2c1048 #5c2464 #a44474 #e87878 #ffb088 #ffe0b0 #fffaec'); SEAW = R('#0c0828 #1c1450 #2c3484 #4468b8 #78a8dc #f0b888 #ffe8b4 #ffffff')
WOOD = R('#120608 #2c1210 #54261a #844428 #b46c3c #dca060 #f8d498'); SAIL = R('#241824 #5c4450 #a08878 #dcc8a4 #f8ecd0 #ffffff'); RED = R('#1c0410 #4c0818 #8c1428 #d43038 #ff6450 #ffb89c')
NIGHT = R('#02020c #060a1e #0c1636 #182850 #2c4470 #50709c #8cacc8 #d8f0f8'); RAIN = R('#04060e #0c1420 #1c2c38 #344c58 #587480 #8cacb4 #d0e8e8'); DUSK = R('#0c0a2c #201c54 #40347c #6c5098 #a878b0 #e0a8b8 #ffdcc8 #ffffff')
def sea(a, y0, r, base=.4, amp=1., glow=None):
    X, Y, n = a.X, a.Y, a.n; d = Y-y0; m = d > 0; f = 1/(1+d*.02); f = np.clip(f, 0, 1); w = np.sin(np.maximum(d, 0)**.72*1.5+n.fbm(X*.022, Y*.07)*13*amp); a.fill(m, r, base-.0022*d+(n.fbm(X*.03, Y*.1)-.5)*.2+.13*w); a.light(np.where(m & (w > .86), .2, 0))
    if glow: cx, wd = glow; a.light(np.where(m, .42*np.exp(-((X-cx)/(wd+d*.5))**2)*(.4+.6*(np.sin(Y*1.3+n.at(X*.09, Y*.4)*7) > -.1)), 0))
def cloudbank(a, y0, h, r, seed, base=.5, sc=1., m0=None, clear=0):
    X, Y, n = a.X, a.Y, a.n; p = np.zeros(X.shape)
    for i in range(int(26*sc)):
        g = np.random.default_rng(seed*100+i); x, y, q = g.random()*a.w, y0+g.random()*h, (12+g.random()*22)
        if abs(x-a.w/2) < clear+q: continue
        d = np.hypot(X-x, (Y-y)*1.35)-q; e = d+(n.fbm(X*.09+seed, Y*.09, 3)-.5)*9; m = (e < 0) & (Y < y+q*.45); m = m if m0 is None else m & m0; k = np.clip(-e/q, 0, 1); a.fill(m, r, base+.34*np.clip((y-Y)/q, -.6, 1)-.12*k+(n.fbm(X*.12, Y*.12, 3)-.5)*.2, .9)
def flag(a, x, y0, y1, s, k, r, emblem=True):
    """A long war banner hanging from a yard, moving a little."""
    X, Y = a.X, a.Y; w = 21*k; t = (Y-y0)/(y1-y0); c = x+4*np.sin(t*4.2+x)*t; d = np.maximum(np.abs(X-c)-w, np.maximum(y0-Y, Y-y1+np.abs(((X-c)/w))*-13*k+6*k)); a.solid(d, r, .46, 5, .3, .15, .12, 1.7); a.light(np.where(d < 0, .15*np.sin((X-c)*.24+t*7), 0)); a.solid(np.where(d < -1, np.abs(d+4)-1.2, 9), GOLD, .55, 1.2, .5, .5, .05, 0)
    a.solid(seg(X, Y, x-w-7*k, y0-2, x+w+7*k, y0-2, 3*k), WOOD, .5, 3, .6, .3, .15, 1.6); [a.solid(circ(X, Y, x+e*(w+9*k), y0-2, 4*k), GOLD, .6, 3.6, .6, .5, 0, 1.5) for e in (-1, 1)]
    if emblem: K.skull(a, x+2, y0+(y1-y0)*.42, 10.5*k)
def ship(a, x, y, k, s, r=WOOD, sr=SAIL, dim=0.):
    X, Y, n = a.X, a.Y, a.n; P = lambda u, v: (x+s*u*k, y+v*k); H = poly(X, Y, [P(-40, -14), P(-30, -8), P(18, -7), P(46, -18), P(36, 4), P(22, 12), P(-26, 12), P(-36, 2)]); a.solid(H, r, .4-dim, 6*k, .5, .2, .2, 1.4); a.light(np.where((H < -1) & ((Y-y) % (3.4*k) < .9), -.12, 0))
    for mx, h, w in ((-18, 58, 17), (8, 70, 20)):
        a.solid(seg(X, Y, *P(mx, -8), *P(mx, -h), 1.6*k, 1*k), r, .4-dim, 1.6, .5, .2, 0, 1)
        for q, z in ((.94, .74), (.56, 1.)): tx, ty = P(mx, -h*q); hh = h*.33*k; u = (X-tx)/(w*z*k); v = (Y-ty)/hh; d = np.maximum(np.abs(u)-1+.1*v, np.maximum(-v, v-1-.16*(1-u*u)))*w*z*k*.6; a.solid(d, sr, .56-dim, 5*k, .4, .2, .08, 1.3); a.light(np.where(d < 0, .12*np.cos(u*2.6-.6*s), 0))
        t = P(mx, -h-1); a.solid(poly(X, Y, [t, (t[0]-s*13*k, t[1]+3*k), (t[0], t[1]+7*k)]), RED, .5-dim, 2, .4, .2, 0, 1)
def heap(a, top, L, tone=.6):
    X, Y = a.X, a.Y; w, h = a.w, a.h; a.fill((top-Y) < 0, GOLD, .42-.14*sm(0, 60, Y-top), .8)
    for x, v in sorted([(rng.random()*w, rng.random()) for _ in range(L)], key=lambda q: q[1]):
        t0 = top[0, int(x)]
        if t0 > h-3: continue
        y = t0+3+v*(h-t0); r = 2.6+rng.random()*1.7; f = 1+rng.random()*2.2; s = np.s_[int(max(0, y-7)):int(min(h, y+7)), int(max(0, x-7)):int(min(w, x+7))]; q = np.full(X.shape, 9.); qx, qy = rot(X[s], Y[s], x, y, rng.random()*3); q[s] = np.hypot(qx-x, (qy-y)*f)-r; t = tone+rng.random()*.26-.1; a.fill((q < 1) & (q >= 0), INK, 0, 0); a.fill(q < 0, GOLD, np.clip(t+.2*((-(X-x)-(Y-y))/r)*.5, 0, 1), .2); a.fill((q < -r*.42) & (q > -r*.42-.8), GOLD, t-.2, 0)
def dais(a, cx, y, w, r, trim=GOLD, steps=3):
    X, Y = a.X, a.Y
    for i in range(steps-1, -1, -1): ww, yy = w+i*17, y+i*11; b = np.maximum(np.hypot((X-cx)/ww, (Y-yy)/(ww*.2))*ww*.2-ww*.2, 0); body = np.where(Y < yy, np.hypot((X-cx)/ww, (Y-yy)/(ww*.2))*ww*.2-ww*.2, np.maximum(np.abs(X-cx)-ww*np.sqrt(np.clip(1-np.clip((Y-yy-10)/(ww*.2), 0, 1)**2, 0, 1)), Y-yy-10-ww*.2)); a.solid(body, r, .34, 5, .5, .2, .2, 2); tp = np.hypot((X-cx)/ww, (Y-yy)/(ww*.2))*ww*.2-ww*.2; a.fill(tp < 0, r, .62-.1*i+.12*np.exp(-((X-cx)/40)**2)+(a.n.fbm(X*.1, Y*.3)-.5)*.12, .8); a.solid(np.abs(tp+1.8)-1.4, trim, .58, 1.4, .5, .5, .05, 1)
W, H, CX = 480, 360, 240
def won():
    a = S(W, H, 11); X, Y, n = a.X, a.Y, a.n; sy = 214; r = np.hypot(X-CX, Y-sy); g = np.arctan2(Y-sy, X-CX); a.fill(True, DAWN, .16+.62*np.exp(-(r/190)**1.5)+.16*sm(0, sy, Y)); a.light(.13*(np.sin(g*22+.6) > .1)*sm(300, 40, r)*sm(20, 60, r)); st = (n.at(X*.93, Y*.93) > .987) & (Y < 90); a.fill(st, DAWN, 1, 0); a.fill(r < 46, DAWN, .93+.07*sm(46, 20, r), .4)
    cloudbank(a, 118, 60, CLOUD, 3, .42, 1.3, None, 78); cloudbank(a, 172, 34, CLOUD, 5, .6, 1.2, None, 56)
    for x, y, k, s in ((92, 222, .62, 1), (388, 222, .62, -1), (150, 217, .38, 1), (334, 217, .38, -1), (30, 226, .9, 1), (452, 226, .9, -1)): ship(a, x, y, k, s, dim=.12 if k < .5 else 0)
    sea(a, 226, SEAW, .5, 1., (CX, 26))
    # your own deck, its rail, and what you came home with
    dk = Y-(286+.0002*(X-CX)**2); a.fill((dk > -2) & (dk <= 0), INK, 0, 0); a.fill(dk > 0, WOOD, .5+.12*np.exp(-((X-CX)/110)**2)-.002*dk+(n.fbm(X*.02, Y*.5)-.5)*.2, .8); pl = (X-CX)/(1+dk*.012); a.light(np.where((dk > 0) & ((pl % 17) < .9), -.24, 0)); a.light(np.where((dk > 0) & ((pl % 17) >= .9) & ((pl % 17) < 1.9), .1, 0))
    for s in (-1, 1):
        for j in range(6): x = CX+s*(112+j*26); a.solid(U(seg(X, Y, x, 290, x, 262, 3.4), circ(X, Y, x, 268, 5.2), circ(X, Y, x, 280, 4.4)), WOOD, .56, 4, .62, .35, .1, 1.5)
        a.solid(seg(X, Y, CX+s*100, 259, CX+s*250, 257, 5), WOOD, .6, 4, .6, .35, .15, 1.8); a.solid(seg(X, Y, CX+s*100, 255, CX+s*250, 253, 1.6), GOLD, .6, 1.5, .5, .5, 0, 1)
        mt = seg(X, Y, CX+s*176, 300, CX+s*170, -10, 10, 7); a.solid(mt, WOOD, .5, 8, .62, .25, .2, 2); [a.solid(I(np.abs(Y-y)-3.4, np.abs(X-CX-s*173)-11), GOLD, .54, 3, .6, .5, .05, 1.5) for y in (60, 150, 240)]; [a.fill(np.abs(seg(X, Y, CX+s*176, -4, CX+s*(214+j*22), 262, .1)) < .7, INK, .5, 0) for j in range(3)]
        flag(a, CX+s*138, 26, 142, s, 1., RED); flag(a, CX+s*212, 44, 170, s, 1.06, K.NAVY)
    top = (344-54*sm(70, 215, np.abs(X-CX))-8*n.fbm(X*.05, X*0, 3))*np.ones(X.shape); heap(a, top, 760, .62); dais(a, CX, 284, 62, RED)
    for s in (-1, 1): # a chest on each side, thrown open
        x, y = CX+s*132, 306; a.solid(np.maximum(np.hypot((X-x)/1.55, Y-y+16)-19, Y-y+14), WOOD, .5, 7, .6, .3, .2, 2); a.fill(np.hypot((X-x)/1.7, (Y-y+10)*1.4)-15 < 0, GOLD, .84, .8); a.solid(box(X, Y, x, y+4, 28, 14, 2), WOOD, .52, 6, .6, .3, .25, 2); [a.solid(box(X, Y, x+e, y+4, 3, 14.4, 1), GOLD, .56, 2.6, .6, .5, .05, 1.4) for e in (-23, 23)]; a.solid(box(X, Y, x, y-8, 28.6, 2.6, 1), GOLD, .56, 2.4, .6, .5, .05, 1.4); a.solid(box(X, Y, x, y+1, 5, 6, 1.6), GOLD, .62, 3.4, .6, .55, 0, 1.5); a.fill(circ(X, Y, x, y+1, 1.6) < 0, INK, 0, 0)
        for j in range(9): px, py = x+(rng.random()-.5)*46, y-13-rng.random()*7; K.cut(a, px, py, 3.4, (K.M['diamond'], K.M['champion'], K.M['platinum'], K.M['legend'])[j % 4])
    return D.save(a.out(), '../ranks/won', True)
def lost():
    a = S(W, H, 13); X, Y, n = a.X, a.Y, a.n; q = n.fbm(X*.012+n.fbm(X*.012, Y*.03)*2.6, Y*.03, 5); a.fill(True, NIGHT, .1+.55*sm(.36, .78, q)*sm(230, 0, Y)+.1*sm(0, 230, Y)); m = np.hypot(X-CX-86, Y-62); a.light(.4*np.exp(-(m/60)**2)); a.fill((m < 21) & (q < .56), NIGHT, .96-.1*sm(0, 21, m)+(n.fbm(X*.1, Y*.1)-.5)*.2, .6)
    for s, pts in ((-1, [(150, 0), (136, 34), (156, 60), (134, 96), (144, 120), (128, 176)]), (1, [(196, 0), (186, 28), (204, 54), (190, 96)])): d = U(*[seg(X, Y, CX+s*p[0], p[1], CX+s*r[0], r[1], 1.3, .9) for p, r in zip(pts, pts[1:])]); a.light(.3*np.exp(-(np.maximum(d, 0)/13)**1.1)); a.fill(d < 0, NIGHT, 1, 0)
    for s, x, y, k in ((1, 60, 222, .8), (-1, 424, 218, .66)): ship(a, x, y, k, s, R('#04040a #0c0e18 #181c28 #282e3c #404858 #646e80'), R('#06060e #12141e #1e2230 #343a4c #505a70 #8490a4'), .1)
    d0 = 214+8*np.sin(X*.02+1)+5*np.sin(X*.047); sea(a, d0, NIGHT, .34, 1.4, (CX+86, 14))
    for j, (y, amp, t) in enumerate(((250, 13, .3), (292, 17, .24), (336, 20, .17))): # heavy swell, crests breaking
        c = y+amp*np.sin(X*.021+j*2.1)+amp*.4*np.sin(X*.055+j); dd = Y-c; a.fill(dd > 0, NIGHT, t+.36*np.exp(-dd/7)-.0012*dd+(n.fbm(X*.04, dd*.09+j)-.5)*.34, 1); fo = n.fbm(X*.11+j*9, dd*.2, 3); a.fill((dd > -2) & (dd < 9) & (fo > .5+dd*.022), NIGHT, .92, .6)
        if j == 1: # what is left of your ship
            P = lambda u, v: (CX+u, 306+v); hull = poly(X, Y, [P(-86, -10), P(-60, -24), P(66, -26), P(92, -8), P(74, 20), P(-70, 22)]); a.solid(hull, WOOD, .3, 7, .5, .15, .3, 2); a.light(np.where((hull < -2) & (((X-CX+Y*.1) % 15) < 1), -.18, 0)); [a.solid(seg(X, Y, *P(-88+i*36, 8+(i % 2)*5), *P(-50+i*36, 3), 4), WOOD, .4, 3.4, .5, .2, .2, 1.6) for i in range(5)]
            mt = seg(X, Y, *P(-62, -14), *P(-88, -118), 6.4, 5); a.solid(mt, WOOD, .36, 5, .6, .2, .2, 1.9); a.solid(poly(X, Y, [P(-96, -118), P(-92, -136), P(-87, -124), P(-82, -138), P(-79, -116)]), WOOD, .6, 3, .5, .2, .1, 1.6); a.solid(seg(X, Y, *P(-124, -86), *P(-34, -100), 3), WOOD, .4, 3, .5, .2, .1, 1.6)
            sl = np.maximum(np.maximum(-(Y-306+96-(X-CX+80)*-.15), (Y-306+96-(X-CX+80)*-.15)-44-10*np.sin(X*.2)-14*n.fbm(X*.12, X*0, 3)), np.abs(X-CX+80)-36); a.solid(sl, R('#0c0a14 #28222e #504450 #84746c #b8a88c #e0d4b0'), .44, 4, .3, .1, .2, 1.7); K.skull(a, CX-80, 306-72, 9, R('#080810 #20202c #3c3c4c #5c5c6c #80808c'))
            for x, y, r in ((112, 6, 9), (-122, 14, 8)): b = np.hypot((X-CX-x)/1.35, Y-306-y)-r; a.solid(b, WOOD, .44, 6, .6, .25, .2, 1.8); [a.fill((b < -.5) & (np.abs(X-CX-x-e) < 1.3), NIGHT, .5, 0) for e in (-6, 6)]
    for x, y in ((90, 272), (386, 262)): a.solid(poly(X, Y, [(x-12, y), (x+3, y-19), (x+11, y)]), NIGHT, .3, 4, .5, .3, .1, 1.6)
    a.light(-.2*sm(150, 300, np.abs(X-CX))); return D.save(a.out(), '../ranks/lost', True)
def level():
    a = S(W, H, 17); X, Y, n = a.X, a.Y, a.n; r = np.hypot(X-CX, Y-120); a.fill(True, DUSK, .2+.4*sm(0, 226, Y)+.3*np.exp(-(r/110)**1.6)+(n.fbm(X*.01, Y*.05)-.5)*.22); a.fill((n.at(X*.93, Y*.93) > .984) & (Y < 120), DUSK, 1, 0); a.fill(r < 40, DUSK, .95-.1*sm(0, 40, r)+(n.fbm(X*.07, Y*.07)-.5)*.2, .6); cloudbank(a, 150, 60, R('#241c54 #48387c #74589c #b084b4 #e4b4c0 #ffe4d4'), 7, .42, .9)
    ship(a, 104, 246, 1.7, 1, dim=.08); ship(a, 376, 246, 1.7, -1, dim=.08); sea(a, 252, DUSK, .4, .8, (CX, 20)); cloudbank(a, 264, 16, R('#40347c #6c5098 #a878b0 #e0b4c4 #ffe8e0'), 9, .5, .8, Y > 250); sea(a, 296, DUSK, .3, .9, (CX, 34)); dais(a, CX, 292, 62, R('#14122c #2c2a50 #50507c #7c80a8 #b4b8d4 #e8ecfc'), K.STL)
    for s in (-1, 1): a.solid(seg(X, Y, CX+s*120, 340, CX+s*86, 236, 4, 4), K.STL, .62, 4, .6, .5, .05, 1.7); a.solid(seg(X, Y, CX+s*74, 246, CX+s*102, 236, 3), GOLD, .56, 3, .6, .5, .05, 1.6); a.solid(seg(X, Y, CX+s*85, 233, CX+s*80, 216, 3.2), RED, .5, 3, .6, .3, .1, 1.5); a.solid(circ(X, Y, CX+s*79, 213, 4), GOLD, .6, 3.4, .6, .55, 0, 1.5)
    return D.save(a.out(), '../ranks/level', True)
# ---- the sea a rank rises out of ----
RW, RH, RC = 560, 640, 280
def serpent(a, s, r, k=1.):
    P = [(RC+s*x, y) for x, y in ((150, 660), (214, 560), (238, 440), (190, 350), (182, 262), (228, 196), (222, 128), (176, 104))]; d, u, v = tube(a.X, a.Y, P, 40*k, 17*k, 180); a.solid(d, r, .4, 26, .7, .3, .1, 2.2); a.scales(d < -2, u*560, v*34, 13, .2); a.fill((v*s < -.42) & (d < -1), K.BONE2, .42+.2*np.sin(u*230), .7); a.rim(d, r, .96, 2.4, -s*.9, -.3); C = curve(P, 180)
    for j in range(8, 170, 8): p, q = C[j]; t = C[min(j+3, 179)]-C[j]; t = t/(np.hypot(*t)+1e-6); no = np.array([-t[1], t[0]]); no = no if no[0]*s > 0 else -no; w = (40-23*j/180)*k; b = np.array([p, q])+no*w*.86; a.solid(poly(a.X, a.Y, [tuple(b-t*7), tuple(b+no*15*k-t*7), tuple(b+t*8)]), r, .66, 4, .6, .4, .05, 1.5)
    hx_, hy = RC+s*150, 106; hd = smin(10, np.hypot((a.X-hx_-s*20)*.82, a.Y-hy)-24, seg(a.X, a.Y, hx_+s*8, hy+4, hx_-s*36, hy+14, 15, 8)); jw = seg(a.X, a.Y, hx_+s*14, hy+20, hx_-s*26, hy+36, 9, 4); a.solid(jw, r, .36, 8, .6, .3, .1, 2); a.fill((seg(a.X, a.Y, hx_+s*8, hy+20, hx_-s*28, hy+27, 6, 2) < 0), RED, .3, .4); a.solid(hd, r, .5, 18, .7, .35, .12, 2.2)
    for j in range(5): a.tooth(hx_-s*(34-j*9), hy+18-j*.6, 2.4, 9-j*.6); a.tooth(hx_-s*(24-j*8), hy+31-j*2.2, 1.8, -7)
    a.eye(hx_+s*2, hy-4, 6, K.G, 1, s*.4); a.horn([(hx_+s*26, hy-14), (hx_+s*52, hy-34), (hx_+s*50, hy-62), (hx_+s*36, hy-76)], 8, K.BONE2, 7, .54); a.horn([(hx_+s*38, hy-4), (hx_+s*62, hy-12), (hx_+s*70, hy-32)], 6, K.BONE2, 5, .5)
    for j in range(2): dd, u2, v2 = tube(a.X, a.Y, [(hx_-s*36, hy+10), (hx_-s*(54+j*8), hy+2+j*18), (hx_-s*(60-j*6), hy+30+j*22), (hx_-s*(74+j*6), hy+44+j*26)], 2.4, .6, 50); a.solid(dd, r, .8, 2, .4, .4, 0, 1.2)
def rise(name, i):
    r = K.M[name]; lv = 0 if i < 2 else 1 if i < 4 else 2 if i < 6 else 3 if i < 11 else 4; a = S(RW, RH, 30+i); X, Y, n = a.X, a.Y, a.n; dk = np.array([[2, 3, 12]]); sky = np.concatenate([dk, r[0:1]*.45+dk*.5, r[0:1]*.9, r[1:2]*.8, r[1:2]*.5+r[2:3]*.5, r[2:]]); wat = np.concatenate([dk, r[0:1]*.55+np.array([[2, 6, 20]]), r[1:2]*.55+np.array([[4, 12, 34]]), r[1:2]*.8+np.array([[8, 22, 46]]), r[2:3]*.75+np.array([[10, 28, 48]]), r[3:]]).clip(0, 255)
    # an eye opening in the clouds, turning
    ey = 148; dx, dy = X-RC, (Y-ey)*2.1; q = np.hypot(dx, dy); g = np.arctan2(dy, dx); sp_ = n.fbm(np.cos(g+q*.011)*3+5+q*.012, np.sin(g+q*.011)*3+5+q*.012, 5); sp2 = np.sin(g*3+q*.045+sp_*5); a.fill(True, sky, .12+.36*sm(.3, .75, sp_)*sm(420, 40, q)+.1*sp2*sm(360, 60, q)+.5*np.exp(-(q/82)**2)+.1*sm(200, 430, Y)); a.fill(q < 34, sky, 1, .3)
    beam = 30+.1*np.abs(Y-ey); a.light(np.where(Y > ey-20, .46*np.exp(-((X-RC)/beam)**2)*(.84+.16*np.sin(X*.7)), 0)); a.light(np.where(Y > ey, .1*(np.sin(np.arctan2(X-RC, Y-ey+30)*40) > .2)*sm(.75, .2, np.abs(np.arctan2(X-RC, Y-ey+30)))*sm(460, 200, Y), 0))
    if lv == 4: e = np.hypot(X-RC, Y-ey); a.light(.3*np.exp(-(np.abs(e-66)/22)**1.2)); a.fill(e < 60, dk*np.ones((3, 1)), 0, 0); a.fill(np.abs(e-61) < 2.6, r, 1, 0); [a.light(.22*np.exp(-((np.sin(g*k+k))/.13)**2)*sm(240, 60, e)*(e > 62)) for k in (5, 3)]
    if lv >= 1:
        for s in (-1, 1): pts = [(RC+s*x, y) for x, y in ((90, 120), (128, 168), (112, 202), (162, 256), (146, 290), (184, 350))]; d = U(*[seg(X, Y, *p, *t, 1.6, 1.1) for p, t in zip(pts, pts[1:])]); a.light(.26*np.exp(-(np.maximum(d, 0)/12)**1.1)); a.fill(d < 0, r, 1, 0)
    # the horizon, then the sea turning around the light
    hz = 372; rk = [(-262, 150, 46), (-206, 86, 34), (258, 168, 50), (204, 92, 30)]
    for x, t, w in rk: rd = np.abs(X-RC-x-n.fbm(Y*.03+x, Y*0, 3)*18+9)-w*np.clip((Y-hz-26+t)/t, 0, 1)**.6; rd = np.where((Y < hz-t+26) | (Y > hz+30), 9, rd); a.solid(rd, wat, .15, 9, .5, .1, .3, 1.8); a.rim(rd, r, .7, 2, -np.sign(x), 0)
    d = Y-hz; wx, wy = X-RC, (Y-476)*2.5; wq = np.hypot(wx, wy); wg = np.arctan2(wy, wx); tw = np.sin(wg*2+wq*.075-n.fbm(X*.02, Y*.05)*5); m = d > 0; a.fill(m, wat, .3+.17*tw+(n.fbm(np.cos(wg)*4+wq*.04+9, np.sin(wg)*4+9, 4)-.5)*.34+.5*np.exp(-(wq/92)**2)-.1*sm(100, 268, d), 1); a.light(np.where(m & (tw > .8), .2, 0)); fo = n.fbm(wq*.09-wg*2.2, wg*3+4, 3); a.fill(m & (fo > .66) & (wq > 70) & (wq < 330), wat, .9, .6)
    hole = wq-64; a.fill(m & (hole < 0), wat, .96-.35*sm(0, -40, hole), .7)
    if lv >= 3: serpent(a, -1, r, .92); serpent(a, 1, r, .92)
    if lv <= 2: # two galleons thrown up by the swell
        for s in (-1, 1): ship(a, RC+s*(150+lv*22), 424, 1.05+lv*.24, -s, dim=.06)
    a.light(-.3*sm(180, 330, np.hypot(X-RC, (Y-330)*.7))); D.save(a.out(), f'../ranks/rise-{name}', True)
    # the lip of the water in front of it, so the crest comes up from under
    b = S(RW, 200, 60+i); X, Y, n = b.X, b.Y, b.n; bx, by = X-RC, (Y-22)*2.5; q = np.hypot(bx, by); c = 34+58*sm(40, 280, np.abs(bx))*0; lip = np.where(np.abs(bx) < 70, 22+np.sqrt(np.clip(70**2-bx**2, 0, None))/2.5, 22+6*np.sin(X*.05)); dd = Y-lip-(n.fbm(X*.08, X*0, 3)-.5)*5; g = np.arctan2(by, bx); tw = np.sin(g*2+q*.075-n.fbm(X*.02, Y*.05+7)*5); b.fill(dd > 0, wat, .34+.16*tw+.42*np.exp(-dd/6)-.0012*dd, 1); b.fill((dd > -1.6) & (dd < 3), wat, 1, 0); fo = n.fbm(q*.09-g*2.2, g*3+4, 3); b.fill((dd > 3) & (fo > .66), wat, .9, .6); al = (np.abs(bx) < 150+30*np.sin(Y*.1)) & (dd > -1.6); fade = sm(150, 70, np.abs(bx))*sm(196, 90, Y) > np.tile(BAYER+.47, (51, 141))[:200, :RW]; im = b.out(al & fade); im.crop((RC-150, 0, RC+150, 200)).save(OUT+f'lip-{name}.png', optimize=True)
if __name__ == '__main__':
    what = sys.argv[1:] or ['won', 'lost', 'level', *K.M]
    for w in what: {'won': won, 'lost': lost, 'level': level}[w]() if w in ('won', 'lost', 'level') else rise(w, list(('bronze', 'silver', 'gold', 'platinum', 'diamond', 'champion', 'legend', 'legend2', 'legend3', 'legend4', 'legend5', 'immortal')).index(w))
