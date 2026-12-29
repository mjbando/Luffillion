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
STONE = R('#07061a #14133a #26275c #3e4482 #6470ac #98a8d4 #d4e0f8 #ffffff'); SKY = R('#04041a #0a0c38 #161a5c #2c2c84 #50429c #8464b4 #c09ccc #f0d8e4')
def rise(name, i):
    """The gate at the top of the world. Twelve gems are set in it, and one lights for every rank a captain has reached."""
    r = K.M[name]; lv = 0 if i < 3 else 1 if i < 6 else 2 if i < 11 else 3; a = S(RW, 840, 30+i); X, Y, n = a.X, a.Y, a.n; gy = 270; q = np.hypot(X-RC, Y-gy); g = np.arctan2(Y-gy, X-RC); R0, R1 = 162, 204
    # night over everything, and a slow river of stars
    a.fill(True, SKY, .1+.34*sm(0, 520, Y)+(n.fbm(X*.008, Y*.014, 5)-.5)*.2); riv = np.exp(-((X-RC+(Y-200)*.9+60*np.sin(Y*.012))/90)**2); a.light(.16*riv*(.4+n.fbm(X*.03, Y*.03, 4))); st = n.at(X*.93, Y*.93); a.fill((st > .988-.02*riv) & (Y < 470), SKY, 1, 0)
    for j in range(16): x, y = rng.random()*RW, rng.random()*300; a.fill((np.abs(X-x)+np.abs(Y-y) < 2.4) | ((np.abs(X-x) < .6) & (np.abs(Y-y) < 5)) | ((np.abs(Y-y) < .6) & (np.abs(X-x) < 5)), SKY, 1, 0)
    # far below: a sea of cloud, with broken towers standing out of it
    for x, y, w, h in ((-236, 372, 20, 150), (-196, 400, 13, 84), (232, 366, 22, 170), (190, 402, 12, 74), (-268, 410, 14, 110), (270, 396, 14, 90)):
        t = np.maximum(np.abs(X-RC-x)-w*(1+.12*(Y-y+h)/h), np.maximum(y-h-Y+7*n.at(X*.3, Y*0), Y-y-60)); a.solid(t, STONE, .2, 9, .5, .1, .2, 1.5); a.light(np.where((t < -2) & (((Y-y) % 13) < 1.2), -.08, 0)); [a.fill(box(X, Y, RC+x, y-h+24+k*30, 3, 6, 2) < 0, r, .5, .3) for k in range(int(h//34))]
    CL = np.concatenate([SKY[2:5], SKY[5:6]*.6+r[3:4]*.4, SKY[6:7]*.5+r[4:5]*.5, SKY[7:8]])
    cloudbank(a, 398, 70, CL, 40+i, .34, 2.2); cloudbank(a, 446, 60, CL, 41+i, .48, 2.)
    # light falling from the gate
    a.light(.3*np.exp(-(np.maximum(q-R1, 0)/70)**1.2)*(q > R1))
    if lv == 3: [a.light(np.where(q > R1, .3*np.exp(-(np.sin(g*k+f)/.12)**2)*sm(330, R1, q), 0)) for k, f in ((8, .39), (4, 0))]
    if i > 2: # crystal breaking out of the cloud on both sides, more and taller every rank
        for s in (-1, 1):
            for k, (dx_, h, w, ln) in enumerate(((232, 190, 21, .34), (176, 120, 17, .16), (262, 270, 24, .2), (206, 250, 22, .24), (152, 80, 13, .4))[:min(5, i-1)]):
                h = h*(.72+.05*i); b = (RC+s*dx_, 480); t = (b[0]+s*ln*h, b[1]-h); no = (np.cos(np.arctan(ln)), s*np.sin(np.arctan(ln))); P = lambda u, v: (b[0]+(t[0]-b[0])*u+no[0]*v*w, b[1]+(t[1]-b[1])*u+no[1]*v*w); f = poly(X, Y, [P(0, -.8), P(.74, -1), P(1, -.1), P(.8, 1), P(0, .8)]); a.fill(f < 1.6, INK, 0, 0)
                for pts, sh in (([P(0, -.8), P(.74, -1), P(.68, -.25), P(0, -.2)], .74), ([P(0, -.2), P(.68, -.25), P(.72, .45), P(0, .4)], .5), ([P(0, .4), P(.72, .45), P(.8, 1), P(0, .8)], .32), ([P(.74, -1), P(1, -.1), P(.68, -.25)], .95), ([P(.68, -.25), P(1, -.1), P(.72, .45)], .7), ([P(.72, .45), P(1, -.1), P(.8, 1)], .46)): a.fill(poly(X, Y, pts) < 0, r, sh+.1*sm(480, 480-h, Y)+(n.fbm(X*.05, Y*.12)-.5)*.14, .5)
                a.fill(seg(X, Y, *P(.06, -.55), *P(.62, -.62), .9) < 0, r, 1, 0)
        cloudbank(a, 474, 40, CL, 48+i, .5, 1.5, None, 120)
    if i > 4: # blades of gold standing out from the gate like a sun: a few for a Champion, all the way round for an Immortal
        nb = (12, 16, 16, 24, 24, 24, 32)[i-5]; L = 36+4*(i-5); gg = g+np.pi/2; ix = np.round(gg/(2*np.pi/nb)); loc = (gg-ix*2*np.pi/nb)*q; big = ix.astype(int) % 2 == 0; Lk = np.where(big, L, L*.58); wk = np.where(big, 11., 7.5)*(16/nb)**.35; d = np.abs(loc)-wk*(1-(q-R1+6)/(Lk+6)); a.solid(np.where((q > R1-8) & (q < R1+Lk+2), d, 9), GOLD, .5, 6, .66, .5, .08, 1.8); a.light(np.where((d < -.6) & (q > R1) & (q < R1+Lk) & (loc > 0), -.16, 0)); a.light(np.where((d < -.6) & (q > R1) & (np.abs(loc) < .8), .25, 0))
    if lv > 1: # and pieces of the world floating off around it
        for k, (x, y, z) in enumerate(((-232, 150, 24), (236, 118, 28), (-190, 60, 15), (196, 44, 13), (-262, 250, 17), (262, 226, 15))[:i-3]): x += RC; d = poly(X, Y, [(x-z, y), (x-z*.6, y-z*.3), (x+z*.7, y-z*.35), (x+z, y), (x+z*.4, y+z*.8), (x+z*.05, y+z*1.5), (x-z*.45, y+z*.7)])+(n.fbm(X*.12, Y*.12)-.5)*4; a.solid(d, STONE, .42, 7, .6, .3, .26, 2); K.cut(a, x-z*.2, y-z*.62, z*.5, r); K.cut(a, x+z*.4, y-z*.45, z*.32, r)
    # what is on the other side of it
    glow_ = np.concatenate([r[1:2]*.55, r[1:2], r[2:]]); m = q < R0+2; sw = n.fbm(np.cos(g)*2+7, q*.018+np.sin(g)*2, 5); a.fill(m, glow_, .2+.52*np.exp(-(q/118)**2)+(sw-.5)*.26, .9); a.light(np.where(m, .1*(np.sin(g*20) > .15)*sm(20, 70, q), 0)); a.light(np.where(m, -.24*sm(R0-30, R0, q), 0))
    if lv == 3: a.light(np.where(m, .2*np.exp(-(np.abs(q-118)/7)**2), 0))
    # the gate: cut stone, a gold band, and the twelve gems
    ring = np.abs(q-(R0+R1)/2)-(R1-R0)/2; ring = ring+(n.fbm(X*.07, Y*.07)-.5)*(3 if i > 1 else 6); a.solid(ring, STONE, .46, 13, .66, .3, .26, 2.4); jn = np.abs(np.sin(g*12+.0)) < .035; a.light(np.where((ring < -1) & jn, -.26, 0)); a.light(np.where((ring < -1) & (np.abs(np.sin(g*12+.07)) < .035), .1, 0))
    trim = GOLD if i > 1 else K.STL if i else K.M['bronze']; a.solid(np.abs(q-R0-4)-2.8, trim, .54, 2.8, .62, .55, .08, 1.4); a.solid(np.abs(q-R1+4)-2.2, trim, .5, 2.2, .62, .5, .08, 1.3); a.light(np.where((np.abs(q-R0-4) < 2.8) & (np.sin(g*84) > .6), -.2, 0))
    wv = np.abs(q-(R0+R1)/2-5*np.sin(g*36))-1; a.fill((wv < 0) & (np.abs(np.sin(g*6)) > .3), trim, .5, .4)
    if i < 2: mo = n.fbm(X*.06+3, Y*.06, 4); a.fill((ring < -2) & (mo > .6) & (np.abs(q-(R0+R1)/2) < 15), D.KELP, .3+(mo-.6)*2.4, .9)
    for k in range(12):
        t = -np.pi/2+(k+.5-6)*np.pi/6+np.pi; t = np.pi/2+(k+.5)*np.pi/6; x, y = RC+np.cos(t)*183, gy+np.sin(t)*183; lit = k <= i; a.solid(circ(X, Y, x, y, 13), trim, .5, 4, .64, .5, .06, 2)
        if lit: K.cut(a, x, y, 9, r); a.light(np.where(q > 0, .15*np.exp(-(np.hypot(X-x, Y-y)/20)**1.6), 0))
        else: K.cut(a, x, y, 8, K.BLK)
    # the steps up to it
    for k in range(19, -1, -1):
        y = 462+k*19; w = 116+k*17; f = box(X, Y, RC, y+9.5, w, 9.5, 1); a.solid(f, STONE, .36-.009*k, 5, .5, .15, .2, 1.8); a.fill((np.abs(X-RC) < w) & (Y > y) & (Y < y+6), STONE, .66-.018*k+.2*np.exp(-((X-RC)/90)**2)+(n.fbm(X*.08, Y*.3+k)-.5)*.16, .8); a.fill((np.abs(X-RC) < w) & (np.abs(Y-y-6.6) < .9), trim, .56, .3)
        cw = 46+k*6; a.fill((np.abs(X-RC) < cw) & (Y > y) & (Y < y+19), r, np.where(Y < y+6, .5, .3)+.1*np.exp(-((X-RC)/40)**2)+(n.at(X*.6, Y*.6)-.5)*.08, .6); a.fill((np.abs(np.abs(X-RC)-cw+4) < 1.5) & (Y > y) & (Y < y+19), trim, np.where(Y < y+6, .7, .46), 0)
    for s in (-1, 1): # fires on both sides of the stairs, burning in the rank's own colour
        x = RC+s*158; a.solid(box(X, Y, x, 520, 17, 40, 2), STONE, .46, 7, .62, .25, .24, 2.2); [a.solid(box(X, Y, x, y, 21, 4.6, 1), trim, .54, 3, .6, .5, .06, 1.6) for y in (480, 556)]; K.skull(a, x, 512, 10.5, STONE, r); a.solid(np.maximum(np.hypot((X-x)/1.35, Y-458)-21, 455-Y), trim, .48, 8, .66, .5, .1, 2)
        for j, (dx_, h, w) in enumerate(((-15, 34, 7), (13, 38, 7), (-6, 54, 9), (6, 48, 8), (0, 66, 9))): d, u, v = tube(X, Y, [(x+dx_, 456), (x+dx_+5*np.sin(j*2), 456-h*.5), (x+dx_*.5-4*np.sin(j*2), 456-h)], w, .5, 40); a.fill(d < 1.4, INK, 0, 0) if j < 2 else None; a.fill(d < 0, r, (.84 if j > 2 else .6)-.34*u, .5)
        a.light(.13*np.exp(-(np.hypot(X-x, (Y-436)*.9)/60)**1.6))
    [cloudbank(a, y, 60, CL, sd+i, t, 1.8, None, c) for y, sd, t, c in ((560, 44, .5, 150), (650, 54, .44, 130), (750, 64, .38, 110))]
    a.light(-.22*sm(230, 460, np.hypot(X-RC, (Y-gy)*.7))); D.save(a.out(), f'../ranks/rise-{name}', True)
def gate():
    """What moves on the gate: the sealed door, and the ring of old letters that turns around the bigger ranks."""
    a = S(330, 330, 71); X, Y, n = a.X, a.Y, a.n; c = 165; q = np.hypot(X-c, Y-c); g = np.arctan2(Y-c, X-c); a.solid(q-163, STONE, .36, 12, .5, .25, .34, 2.4)
    for R_ in (150, 104, 58): a.light(np.where(np.abs(q-R_) < 1.6, -.3, 0)); a.light(np.where(np.abs(q-R_-2.4) < .9, .16, 0))
    a.light(np.where((q > 104) & (q < 150) & (np.abs(np.sin(g*8))*q < 5), -.24, 0)); a.light(np.where((q > 58) & (q < 104) & (np.abs(np.sin(g*4+.4))*q < 5), -.24, 0))
    for k in range(16): t = (k+.5)*np.pi/8; x, y = c+np.cos(t)*127, c+np.sin(t)*127; a.solid(np.abs(np.hypot(X-x, Y-y)-9)-1.8 if k % 2 else np.maximum(np.abs(X-x)+np.abs(Y-y)-11, 5-np.abs(X-x)-np.abs(Y-y)), GOLD, .46, 1.8, .6, .5, .1, 1.3)
    for s in (-1, 1): a.solid(seg(X, Y, c-s*66, c-62, c+s*66, c+66, 7, 5), GOLD, .44, 5, .66, .5, .12, 1.9); a.solid(seg(X, Y, c+s*48, c+66, c+s*70, c+44, 5), GOLD, .5, 4, .6, .5, .1, 1.7)
    K.skull(a, c, c-8, 40, STONE*.6+GOLD[[0, 2, 3, 4, 5, 6, 7, 7]]*.4); a.fill(np.abs(X-c) < 1.6, INK, 0, 0); a.light(np.where((X-c > 1.6) & (X-c < 3.4), .2, 0)); D.save(a.out(), '../ranks/gate-door', True)
    a = S(480, 480, 72); X, Y = a.X, a.Y; c = 240; q = np.hypot(X-c, Y-c); g = np.arctan2(Y-c, X-c); G2 = np.random.default_rng(5); d = np.minimum(np.abs(q-234)-1.5, np.abs(q-204)-1.2); d = np.minimum(d, np.where(np.abs(np.sin(g*4))*q < 1.4, np.abs(q-219)-15, 9))
    for k in range(48):
        t = (k+.5)*np.pi/24; u, v = np.cos(t), np.sin(t); P = lambda e, f: (c+u*(219+f)-v*e, c+v*(219+f)+u*e)
        if k % 6 in (5, 0): continue
        for _ in range(3): A, B = [(int(G2.integers(-1, 2))*5, int(G2.integers(-1, 2))*7) for _ in range(2)]; d = np.minimum(d, seg(X, Y, *P(*A), *P(*(B if B != A else (A[0], -A[1] or 7))), 1.2))
    a.fill(d < 0, GOLD, .86, .1); D.save(a.out(), '../ranks/gate-ring', True)
if __name__ == '__main__':
    what = sys.argv[1:] or ['won', 'lost', 'level', 'gate', *K.M]
    for w in what: {'won': won, 'lost': lost, 'level': level, 'gate': gate}[w]() if w in ('won', 'lost', 'level', 'gate') else w == 'bronze' or rise(w, list(('bronze', 'silver', 'gold', 'platinum', 'diamond', 'champion', 'legend', 'legend2', 'legend3', 'legend4', 'legend5', 'immortal')).index(w))
