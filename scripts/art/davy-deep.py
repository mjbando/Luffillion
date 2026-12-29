"""Davy Jones' Locker: the trench it stands in, the gate, its wheel, and what lives around it. python3 scripts/art/davy-deep.py"""
import sys; sys.path.insert(0, 'scripts/art'); from journey_kit import *
OUT = 'public/art/deck/'; rng = np.random.default_rng(5)
SEA = R('#01030c #03101f #06233a #0a3c50 #106068 #1c8c84 #54c4a8 #b0f4d8 #f0fffa')
IRON = R('#02060c #08121c #10222c #1a363e #2a5052 #44706c #6c9c8c #a8ccb0 #ecfce4')
GOLD = R('#1c0a08 #44200c #7c4410 #b87418 #e8a828 #ffd850 #fff4a8 #ffffff')
RUST = R('#0c0608 #22121a #44241c #743c20 #a4602c #d09048 #f0c884')
BRNE = R('#141018 #342c34 #645850 #9c8c70 #ccbc94 #ece4c0 #fffff0')
FLSH = R('#0c0318 #240a30 #481644 #782a54 #ac4860 #d87c78 #f4b8a0 #fff0e0')
CORL = R('#240414 #5c1028 #a42038 #e44848 #ff8a68 #ffc8a0 #fff4e4')
KELP = R('#020c10 #062018 #0c3c24 #1a6434 #3c9448 #84c864 #dcf4a0')
WOOD = R('#04040c #0c0d1a #1a1a2a #2c2b3e #464258 #6c6478 #9c94a0 #d4ccd0')
TEAL = R('#04242c #0a5450 #14907c #3cd8ac #a0ffdc #ffffff')
JELL = R('#120a3c #2c1a74 #5c38b4 #a068e8 #dca8ff #fff0ff')
def save(im, n, rgb=False): (im.convert('RGB') if rgb else im).save(OUT+n+'.png', optimize=True); return im
def arch(X, Y, cx, w, top, bot): return U(np.hypot(X-cx, Y-top-w)-w, box(X, Y, cx, (top+w+bot)/2, w, (bot-top-w)/2))
def arm(a, pts, r0, r1, side=1, ramp_=FLSH, base=.46):
    """A kraken's arm: round, wet and freckled, with a double row of cups along the inside."""
    X, Y = a.X, a.Y; d, u, s = tube(X, Y, pts, r0, r1, 150, .85); C = curve(pts, 150); T_ = np.gradient(C, axis=0); T_ /= np.linalg.norm(T_, axis=1)[:, None]+1e-6; W = r0+(r1-r0)*np.linspace(0, 1, 150)**.85
    a.solid(d, ramp_, base, r0*.9, .7, .42, .16); a.light(-.1*s*side, d < 0); a.light(.09*np.sin(u*150*.55), d < -1); f = a.n.at(X*.3, Y*.3); a.light(-.2, (d < -2) & (f > .74) & (s*side < -.05)); a.light(.14, (d < -2) & (f < .2) & (s*side < -.1))
    k = 5.
    while k < 142:
        i = int(k); w = W[i]
        if w > 2.4:
            for row, q in ((.62, .24), (.24, .2)):
                x, y = C[i]+np.array([-T_[i, 1], T_[i, 0]])*w*row*side; r = max(1., w*q); c = circ(X, Y, x, y, r); m = d < -.5; a.fill((c < 1.1) & m, ramp_, .22, 0); a.fill((c < 0) & m, ramp_, .92, 0); a.fill((circ(X, Y, x+.3, y+.5, r*.45) < 0) & m, ramp_, .3, 0)
        k += max(3.2, w*.62)
    a.rim(d, TEAL, .62, 1.7, side*.9, -.3)
def coral(a, x, y, k, r, n=6, seed=0):
    for j in range(n):
        g = -1.57+(j-(n-1)/2)*.36; L = (15+((j*7+seed) % 5)*3)*k; tip = (x+np.cos(g)*L, y+np.sin(g)*L); d, u, s = tube(a.X, a.Y, [(x, y+2), (x+np.cos(g)*L*.5+np.sin(j*3+seed)*2.4, y+np.sin(g)*L*.55), tip], 2.7*k, 1.5*k, 24); a.solid(d, r, .46, 2.6*k, .6, .4, .1, 1.3)
        for q in (.55, .8): px, py = x+np.cos(g)*L*q, y+np.sin(g)*L*q; g2 = g+(.8 if j % 2 else -.8); b = seg(a.X, a.Y, px, py, px+np.cos(g2)*5*k, py+np.sin(g2)*5*k, 1.5*k, .9*k); a.solid(b, r, .56, 1.6*k, .6, .4, .05, 1.1)
        a.fill(circ(a.X, a.Y, *tip, 1.1*k) < 0, r, 1, 0)
def trench(w=640, h=520):
    """The floor of the deepest trench: light from very far up, a dead fleet, and stone teeth on both sides."""
    a = S(w, h, 21); X, Y, n = a.X, a.Y, a.n; cx = w/2; q = n.fbm(X*.009, Y*.02, 5)
    a.fill(True, SEA, .5-.42*sm(-20, h*.74, Y)+.34*np.exp(-((X-cx)/130)**2)*sm(h*.95, 0, Y)+(q-.5)*.3)
    for i, (x0, wd, s) in enumerate(((-236, 20, .5), (-150, 26, .3), (-74, 40, .14), (10, 52, -.02), (88, 32, -.18), (166, 24, -.34), (250, 18, -.52))): xx = X-cx-x0*.62-(-s)*Y*.62; a.light(.15*np.exp(-(xx/(wd*(.35+Y/h)))**2)*sm(h*.92, 0, Y)*(.55+.9*n.at(X*.04+i*9, Y*.008)))
    # caustics breaking on the light
    a.light(.1*(np.abs(np.sin(X*.05+n.at(X*.02, Y*.03)*9)+np.sin(Y*.07+n.at(X*.03+9, Y*.02)*9)) < .16)*sm(190, 0, Y))
    # far cliffs, in four veils
    for k, (base, amp, t, gap) in enumerate(((150, 190, .235, 250), (206, 176, .18, 224), (262, 150, .13, 196), (318, 130, .085, 176))):
        e = np.abs(X-cx); rg = h*.98-(amp+150-k*26)*sm(gap-120, 330, e+(n.fbm(X*.02+k*7, Y*0+k, 4)-.5)*110)-26*n.fbm(X*.06+k*3, X*0+k*5, 4); m = Y > rg; st = n.fbm(X*.05+k, Y*.012, 4); a.fill(m, SEA, t+.13*sm(16, 0, Y-rg)+(st-.5)*.17-.05*sm(0, 120, Y-rg)); a.light(np.where(m & (np.abs(np.sin(Y*.13+st*8)) < .12), -.05, 0))
    # wrecks: one listing on each side, their ribs and rigging against the light
    for s, x0, y0, k in ((-1, cx-206, 362, 1.25), (1, cx+216, 348, 1.12)):
        P = lambda u, v: (x0+s*u*k, y0+v*k); hull = poly(X, Y, [P(-74, -58), P(-52, -44), P(10, -30), P(66, -40), P(78, -62), P(74, 8), P(52, 36), P(-40, 40), P(-62, 10)]); a.solid(hull, WOOD, .28, 13, .5, .05, .3)
        a.light(np.where((hull < -1) & (((Y-(X-x0)*s*.03) % (6.4*k)) < 1.1), -.14, 0)); hole = np.hypot((X-x0-s*18*k)*.8, (Y-y0-4*k))-17*k+(n.fbm(X*.2, Y*.2)-.5)*13; a.fill((hole < 0) & (hull < -2), INK, .5, .3); a.fill((hole < 1.6) & (hole >= 0) & (hull < -1), WOOD, .6, 0)
        for j in range(4): px = 2+j*10; r = seg(X, Y, *P(px, 20), *P(px+3, -14), 1.7*k, 1.3*k); a.fill((r < 0) & (hole < 2) & (hull < 0), WOOD, .44, .3)
        for j in range(5): g = P(-46+j*22, -8-abs(j-2)); a.solid(box(X, Y, *g, 5*k, 4.4*k, 1), WOOD, .5, 1.6, .6, .3, .1, 1); a.fill(box(X, Y, *g, 3.2*k, 2.7*k) < 0, INK, 0, 0)
        for mx, top, ln in ((-34, -150, 40), (22, -178, 50)):
            m = seg(X, Y, *P(mx, -36), *P(mx+14, top), 3.4*k, 1.7*k); a.solid(m, WOOD, .36, 3, .6, .2, .15)
            for yy, L in ((top+34, ln), (top+74, ln*.8)):
                c = P(mx+9+(yy-top)*-.05, yy); y1 = seg(X, Y, c[0]-L*k*.8, c[1]+5, c[0]+L*k*.8, c[1]-7, 1.7*k, 1.3*k); a.solid(y1, WOOD, .4, 1.6, .5, .2, .1, 1.1); fy = Y-(c[1]-(X-c[0])*.075); sl = I(-fy, fy-(30+9*np.sin(X*.09+yy))*k*(.55+.8*n.fbm(X*.05, X*0+yy, 3)), np.abs(X-c[0])-L*k*.74); a.fill(sl < 0, WOOD, .3+.18*np.sin(X*.16+fy*.05)+(n.fbm(X*.13, Y*.05)-.5)*.3-.004*fy, .8); a.fill((np.abs(sl) < .8), INK, 0, 0)
        for j in range(5): a.fill(np.abs(seg(X, Y, *P(-60+j*28, -44), *P(-20 if j < 3 else 36, -150-(j > 2)*24), .1)) < .5, WOOD, .44, 0)
    # the sea floor, rippled, with light pooled where the gate will stand
    fl = h-92-20*sm(60, 330, np.abs(X-cx))+(n.fbm(X*.03, X*0, 4)-.5)*20; g = Y > fl; a.fill(g, SEA, .4-.26*sm(0, 92, Y-fl)+.24*np.exp(-((X-cx)/150)**2)); a.light(np.where(g, .12*np.sin((Y-fl)*(.9-.004*(Y-fl))+n.fbm(X*.022, Y*.05)*15)*sm(0, 10, Y-fl), 0)); a.light(np.where((Y > fl-1) & (Y < fl+1.6), .2, 0))
    # stone teeth, close and dark, and kelp climbing them
    for s in (-1, 1):
        for i, (x, tall, r) in enumerate(((300, 330, 34), (262, 220, 28), (322, 420, 30), (228, 128, 22), (196, 74, 17))):
            px = cx+s*x; base = h-26+i*3; t = np.clip((base-Y)/tall, 0, 1); d = np.abs(X-px-s*np.sin(t*3+i)*8)-r*(1-t)**.62-(n.fbm(X*.07+i*5, Y*.07, 4)-.5)*15; d = np.where(Y > base+30, 9, np.where(Y < base-tall, 9, d)); a.solid(d, SEA, .12, 11, .5, .1, .34); a.light(np.where((d < 0) & (np.abs(np.sin(Y*.16+n.at(X*.06, Y*.03)*6+i)) < .2), -.06, 0)); a.rim(d, SEA, .5, 1.8, -s*.95, -.2)
    for i in range(46):
        x = (i*.618034 % 1)*w; e = abs(x-cx)/cx
        if e < .46: continue
        L = 50+e*180*(.4+.75*((i*.37) % 1)); b = h-20+(i*13 % 24); d, u, s = tube(X, Y, [(x, b), (x+13*np.sin(i), b-L*.3), (x-14*np.sin(i*2.1), b-L*.66), (x+10*np.cos(i), b-L)], 2.2, .7, 60); a.solid(d, KELP, .34+.2*((i*.7) % 1), 2, .6, .2, .1, 1.1); C = curve([(x, b), (x+13*np.sin(i), b-L*.3), (x-14*np.sin(i*2.1), b-L*.66), (x+10*np.cos(i), b-L)], 60)
        for j in range(4, 58, 5): p, y = C[j]; v = 1 if j % 2 else -1; z = 1.15-j/90; qx, qy = rot(X, Y, p, y, -.55*v+.25*np.sin(j)); lf = np.hypot((qx-p-v*7.5*z)/2.7, qy-y+.02*(qx-p)**2)-2.7*z; a.fill((lf < .9) & (lf >= 0), INK, 0, 0); a.fill(lf < 0, KELP, .42+.24*((i*.7) % 1)+.2*(qy < y), .5); a.fill((np.abs(qy-y+.02*(qx-p)**2) < .5) & (lf < -.6), KELP, .2, 0)
    for i in range(22): x = rng.random()*w; k = .6+rng.random()*.7; x = x if abs(x-cx) > 128 else x+np.sign(x-cx+.1)*150; coral(a, x, h-20+rng.random()*18, k, (CORL, KELP, JELL)[i % 3] if i % 4 else CORL, 6, i)
    for i in range(110): x, y, r = rng.random()*w, rng.random()*h*.92, .6+rng.random()**3*3.4; c = circ(X, Y, x, y, r); a.fill(np.abs(c) < .5, SEA, .82, 0); a.fill(circ(X, Y, x-r*.35, y-r*.35, r*.22) < 0, SEA, 1, 0)
    a.light(-.3*sm(190, 350, np.hypot(X-cx, (Y-h*.5)*.92))); return save(a.out(), 'locker-sea', True)
W, H, CX = 264, 320, 132
DW, DT, DB = 76, 78, 292 # the opening: half width, top, bottom
def doors():
    """Two slabs of black iron laid with gold. The page parts them down the middle."""
    a = S(W, H, 9); X, Y, n = a.X, a.Y, a.n; d = arch(X, Y, CX, DW, DT, DB); a.solid(d, IRON, .4, 8, .55, .25, .34); r = n.fbm(X*.055, Y*.04, 5); a.fill((d < -2) & (r > .585), RUST, .26+(r-.55)*1.7+(n.fbm(X*.3, Y*.3)-.5)*.35, .8); a.light((n.fbm(X*.16, Y*.4)-.5)*.16, d < 0)
    a.light(np.where((d < -3) & ((X-CX+100) % 19 < 1.2), -.2, 0)); a.light(np.where((d < -3) & (((X-CX+100) % 19 >= 1.2) & ((X-CX+100) % 19 < 2.2)), .13, 0))
    inner = arch(X, Y, CX, DW-8, DT+8, DB+12); a.solid(np.maximum(np.abs(inner)-2.1, d+3), GOLD, .5, 2.1, .6, .5, .1, 1.2)
    for s in (-1, 1): # inlaid gold: a serpent winding up each door, with waves under it
        pts = [(CX+s*24, 284), (CX+s*58, 262), (CX+s*18, 236), (CX+s*56, 206), (CX+s*52, 172), (CX+s*58, 146), (CX+s*34, 126), (CX+s*20, 112), (CX+s*34, 104)]; q, u, v = tube(X, Y, pts, 6.2, 3.6, 170); a.solid(q, GOLD, .46, 5.4, .65, .5, .08, 1.4); m = q < -.8; a.light(np.where(m & (((u*62) % 1) < .22), -.26, 0)); a.light(np.where(m & (np.abs(v) < .22), .16, 0)); a.light(np.where(m & (v*s > .5) & (((u*62) % 1) > .5), -.12, 0))
        hx_, hy = CX+s*38, 103; hd = smin(3, np.hypot((X-hx_)*.8, Y-hy)-6.4, seg(X, Y, hx_, hy+1, hx_+s*11, hy+4, 4, 2.2)); a.solid(hd, GOLD, .54, 5, .65, .5, .05, 1.4); a.solid(poly(X, Y, [(hx_-s*3, hy-4), (hx_-s*12, hy-13), (hx_+s*2, hy-7)]), GOLD, .6, 2, .5, .4, 0, 1.2); a.fill(circ(X, Y, hx_+s*2, hy-1, 1.8) < 0, TEAL, .85, 0); a.fill(seg(X, Y, hx_+s*3, hy+5, hx_+s*12, hy+6, .5) < 0, INK, 0, 0)
        for j in range(3): yy = 270-j*9; wv = np.abs(Y-yy-2.4*np.sin((X-CX)*.34+j*1.7))-.85; a.fill((wv < .9) & (d < -11) & (q > 1.4) & ((X-CX)*s > 6), INK, 0, 0); a.fill((wv < 0) & (d < -11) & (q > 1.4) & ((X-CX)*s > 6), GOLD, .5+.1*np.sin(X), .4)
    for y in (142, 206, 268):
        b = I(box(X, Y, CX, y, DW, 5.6, 1), d+2); a.solid(b, IRON, .52, 3.2, .6, .4, .3, 1.5); a.light(np.where((b < -1.5) & (np.abs(Y-y) < .7), -.14, 0))
        for x in np.linspace(CX-68, CX+68, 12):
            if d[int(y), int(np.clip(x, 0, W-1))] < -4: a.solid(circ(X, Y, x, y, 2.7), GOLD, .56, 2.4, .6, .55, 0, 1.1)
    a.fill((np.abs(X-CX) < 1.2) & (d < 0), INK, 0, 0); a.light(np.where((np.abs(X-CX) >= 1.2) & (np.abs(X-CX) < 2.4) & (d < 0), .2, 0))
    for i in range(80):
        x, y, q = CX+(rng.random()-.5)*150, 292-rng.random()**2.4*150, 1.3+rng.random()*2.8
        if not (d[int(min(y, H-1)), int(np.clip(x, 0, W-1))] < -4) or abs(x-CX) < 5: continue
        a.solid(circ(X, Y, x, y, q), BRNE, .46, q, .6, .4, .1, 1.1); a.fill(circ(X, Y, x, y+.2, q*.38) < 0, INK, 0, 0)
    return save(a.out(), 'locker-door')
def frame():
    """The gate itself: Davy Jones carved in stone and gold, his beard coming down on both sides of the doors."""
    a = S(W, H, 31); X, Y, n = a.X, a.Y, a.n; hole = arch(X, Y, CX, DW, DT, DB+40); out = arch(X, Y, CX, 108, 44, 300)+(n.fbm(X*.08, Y*.08)-.5)*6
    f = I(out, -hole); a.solid(f, IRON, .42, 12, .6, .25, .4); ang = np.arctan2(Y-154, X-CX); blk = np.where(Y < 154, np.sin(ang*17), np.sin((Y-154)*.21)); a.light(np.where((f < -2) & (np.abs(blk) < .1), -.24, 0)); a.light(np.where((f < -2) & (blk > .1) & (blk < .24), .1, 0)); mos = n.fbm(X*.07+4, Y*.07, 4); a.fill((f < -2) & (mos > .6), KELP, .3+(mos-.6)*2.2, .9)
    a.solid(I(np.abs(hole-3)-2.6, Y-DB), GOLD, .5, 2.6, .65, .55, .1, 1.3); a.light(np.where((np.abs(hole-3) < 2.6) & (np.sin(np.where(Y < 154, ang*62, Y*.8)) > .72) & (Y < DB), -.2, 0))
    for s in (-1, 1): # columns of coral and skulls at the foot
        for y in (206, 246): px = CX+s*92; a.solid(smin(4, np.hypot((X-px)*.95, Y-y)-9, box(X, Y, px, y+8, 5.4, 4.6, 2)), BRNE, .5, 8, .62, .35, .12, 1.4); [a.fill(np.hypot((X-px-e*3.7), Y-y-.5)-2.7 < 0, INK, 0, 0) for e in (-1, 1)]; [a.fill(np.hypot((X-px-e*3.7), Y-y-.5)-1 < 0, TEAL, .7, 0) for e in (-1, 1)]; a.fill(poly(X, Y, [(px, y+3), (px-1.5, y+6), (px+1.5, y+6)]) < 0, INK, 0, 0); [a.fill((np.abs(X-px-e) < .5) & (Y > y+8) & (Y < y+12), INK, 0, 0) for e in (-2.6, 0, 2.6)]
    a.solid(box(X, Y, CX, 303, 122, 9, 3), IRON, .5, 5, .6, .3, .4); a.solid(box(X, Y, CX, 312, 130, 7, 2), IRON, .4, 4, .6, .3, .4); a.light(np.where((Y > 296) & ((X+6*(Y > 306)) % 30 < 1.2), -.2, 0)); a.solid(box(X, Y, CX, 295.5, 116, 1.6, 1), GOLD, .54, 1.6, .6, .5, .1, 1.1)
    # the beard: arms hanging from his jaw and curling round the gate
    for s in (-1, 1):
        P = lambda *q: [(CX+s*x, y) for x, y in q]
        arm(a, P((30, 62), (74, 72), (110, 112), (118, 170), (108, 226), (122, 262), (112, 282), (100, 270)), 13, 2.6, s); arm(a, P((26, 66), (58, 84), (88, 118), (96, 164), (84, 192), (72, 180), (80, 166)), 11, 2.2, -s); arm(a, P((14, 70), (34, 88), (56, 102), (70, 126), (62, 146), (50, 138), (56, 126)), 9, 2, s)
    # his face
    sk = smin(12, np.hypot((X-CX)*.86, (Y-34)*.96)-32, np.hypot((X-CX)*.72, (Y-58)*1.05)-20); a.solid(sk, FLSH, .46, 26, .72, .4, .2, 2); f2 = n.at(X*.26, Y*.26); a.light(-.2, (sk < -3) & (f2 > .76)); a.light(.13, (sk < -3) & (f2 < .16)); a.rim(sk, TEAL, .6, 2, .8, -.4)
    for s in (-1, 1):
        br = seg(X, Y, CX+s*4, 41, CX+s*27, 27, 5, 3.2); e = np.hypot((X-CX-s*15)*.92, (Y-45)*1.12)-9; a.fill(e < 1.4, INK, 0, 0); a.fill(e < 0, INK, .4, 0); a.fill(np.hypot((X-CX-s*14.6)*.92, (Y-46)*1.1)-4.4 < 0, TEAL, .52, 0); a.fill(np.hypot(X-CX-s*14.4, Y-46)-2.4 < 0, TEAL, .92, 0); a.solid(br, FLSH, .56, 4.4, .7, .4, .1, 1.5)
        for j in range(3): a.light(np.where((np.abs(np.hypot(X-CX-s*17, (Y-60)*1.2)-(6+j*3)) < .7) & (sk < -2) & (Y > 57), -.14, 0))
    a.fill(U(np.hypot((X-CX+2.6), Y-59)-1.5, np.hypot((X-CX-2.6), Y-59)-1.5) < 0, INK, 0, 0)
    for j, x in enumerate((-15, -9, -3, 3, 9, 15)): arm(a, [(CX+x, 66), (CX+x*1.35, 78), (CX+x*1.5+4*np.sin(j*2.4), 91), (CX+x*1.2+6*np.sin(j*2.4+1), 101+3*(j % 3))], 4.6, 1.5, 1 if x > 0 else -1)
    # his hat: a captain's, with a gold edge and the empty mount the stone sits in
    brim = poly(X, Y, [(CX-66, 26), (CX-50, 6), (CX-22, 14), (CX, 8), (CX+22, 14), (CX+50, 6), (CX+66, 26), (CX+38, 30), (CX, 21), (CX-38, 30)])-1.5; a.solid(brim, WOOD, .34, 9, .6, .25, .25, 2); a.solid(np.where(brim < 2.4, np.abs(brim+1.2)-1.7, 9), GOLD, .5, 1.7, .6, .55, .1, 1.1)
    a.solid(smin(3, np.hypot(X-CX, (Y-15)*1.0)-7.4, box(X, Y, CX, 23, 4.2, 3, 1)), BRNE, .56, 6, .6, .4, .1, 1.3); [a.fill(circ(X, Y, CX+s*2.8, 15, 1.9) < 0, INK, 0, 0) for s in (-1, 1)]
    for s in (-1, 1): coral(a, CX+s*116, 294, 1.25, CORL, 7, 3); coral(a, CX+s*96, 300, .9, JELL, 6, 1); coral(a, CX+s*78, 304, .7, KELP, 5, 2)
    for i in range(46):
        s = 1 if i % 2 else -1; x, y = CX+s*(82+rng.random()*42), 312-rng.random()**1.6*20; d = np.hypot(X-x, (Y-y)*(1.2+rng.random()*1.4))-3.1; a.solid(d, GOLD, .5+rng.random()*.16, 2.2, .6, .6, 0, 1.1)
    return save(a.out(), 'locker-frame')
def wheel():
    """The lock: a helm of bone and gold. Whatever the day holds burns in the middle of it."""
    a = S(112, 112, 4); X, Y = a.X, a.Y; c = 56; g = np.arctan2(Y-c, X-c); r = np.hypot(X-c, Y-c)
    for i in range(8):
        t = i*np.pi/4; x, y = np.cos(t), np.sin(t); a.solid(seg(X, Y, c+x*12, c+y*12, c+x*40, c+y*40, 3, 2.6), BRNE, .5, 3, .6, .4, .14, 1.4); k = seg(X, Y, c+x*42, c+y*42, c+x*51, c+y*51, 3.4, 2.6); a.solid(k, GOLD, .52, 3, .62, .55, .06, 1.4); a.solid(circ(X, Y, c+x*52, c+y*52, 3.2), GOLD, .6, 3, .6, .55, 0, 1.3)
    a.solid(np.abs(r-34)-5.2, IRON, .5, 4, .62, .4, .3, 1.6); a.solid(np.abs(r-34)-1.4, GOLD, .54, 1.4, .6, .55, .05, 1.1); a.light(np.where((np.abs(r-34) < 1.4) & (np.sin(g*44) > .6), -.2, 0))
    for i in range(8): t = i*np.pi/4+np.pi/8; a.solid(circ(X, Y, c+np.cos(t)*34, c+np.sin(t)*34, 3), GOLD, .58, 2.6, .6, .55, 0, 1.2)
    a.solid(r-18, GOLD, .46, 7, .62, .5, .08, 1.7); a.light(np.where((r < 17) & (r > 13) & (np.sin(g*16) > .3), -.2, 0)); a.fill(r < 12.6, INK, 0, 0); return save(a.out(), 'locker-wheel')
def stone(name, r):
    a = S(40, 40, 7); X, Y = a.X, a.Y; c = 20; d = np.maximum(np.abs(X-c)*.92+np.abs(Y-c)*.5, np.abs(Y-c)*.96)-13; a.fill(d < 1.4, INK, 0, 0); g = np.arctan2(Y-c, X-c); f = np.floor((g+np.pi)/(np.pi/3)); t = np.array([.62, .84, .98, .7, .44, .34, .5])[np.clip(f, 0, 6).astype(int)]; a.fill(d < 0, r, t-.06*(d > -4), .35); i = np.maximum(np.abs(X-c)*.92+np.abs(Y-c)*.5, np.abs(Y-c)*.96)-6.6; a.fill((i < .8) & (i >= 0), r, .96, 0); a.fill(i < 0, r, .72+.02*(c-Y), .4); a.fill(poly(X, Y, [(c-5, c-4), (c-1, c-5), (c-4, c+1)]) < 0, r, 1, 0); return save(a.out(), 'locker-stone-'+name)
def jelly():
    """Six frames of one jellyfish pulsing."""
    T = Image.new('RGBA', (48*6, 84))
    for f in range(6):
        a = S(48, 84, 3); X, Y = a.X, a.Y; p = np.sin(f/6*2*np.pi); w, hh = 15+2.4*p, 13-2*p; cy = 22+p*1.4
        for j in range(5): x = 24+(j-2)*5.4; d, u, s = tube(X, Y, [(x, cy+3), (x+3*np.sin(f/6*6.283+j), cy+18), (x-3*np.sin(f/6*6.283+j+1), cy+34), (x+2*np.sin(f/6*6.283+j+2), cy+(50 if j % 2 else 42))], 1.7 if j % 2 else 1.1, .5, 40); a.fill(d < 0, JELL, .74-.4*u, .5)
        bell = np.maximum(np.hypot((X-24)/w, (Y-cy-3)/(hh+3))-1, (Y-cy-4-1.8*np.sin((X-24)*.9))/9)*9; a.solid(bell, JELL, .56, 7, .55, .5, .1, 1.2); a.light(np.where((bell < -1) & (np.abs(np.sin((X-24)/w*4.6)) < .2), .2, 0)); a.fill(np.hypot((X-24)/(w*.45), (Y-cy)/(hh*.4))-1 < 0, JELL, .92, .6); a.fill((np.hypot((X-24+w*.45)/3.4, (Y-cy+hh*.35)/2)-1 < 0), JELL, 1, 0); T.paste(a.out(), (f*48, 0))
    return save(T, 'locker-jelly')
def hoard(w=640, h=130):
    """What nobody ever came back for, close to the glass."""
    a = S(w, h, 14); X, Y, n = a.X, a.Y, a.n; cx = w/2; top = h-14-66*sm(130, 320, np.abs(X-cx))**1.2-14*n.fbm(X*.03, X*0, 3); d = top-Y; a.fill(d < 0, GOLD, .42-.2*sm(0, 60, -d), .8); a.fill((d >= 0) & (d < 1.6), INK, 0, 0)
    L = sorted([(rng.random()*w, rng.random()) for _ in range(620)], key=lambda q: q[1])
    for x, v in L:
        y = top[0, int(x)]+4+v*(h-top[0, int(x)]); r = 3+rng.random()*1.6; f = 1+rng.random()*2.2; x0, x1, y0, y1 = int(max(0, x-8)), int(min(w, x+8)), int(max(0, y-8)), int(min(h, y+8))
        if y1 <= y0 or x1 <= x0: continue
        q = np.full(X.shape, 9.); s = np.s_[y0:y1, x0:x1]; qx, qy = rot(X[s], Y[s], x, y, rng.random()*3); q[s] = np.hypot(qx-x, (qy-y)*f)-r; m = q < 1.1; t = .55+rng.random()*.3-.2*sm(110, 40, abs(x-cx)); a.fill(m & (q >= 0), INK, 0, 0); a.fill(q < 0, GOLD, np.clip(t+.22*((-(X-x)-(Y-y))/r)*.5, 0, 1), .2); a.fill((q < -r*.42) & (q > -r*.42-.9), GOLD, t-.2, 0)
    for x, y, r, p in ((52, 40, 11, 0), (590, 34, 11, 1), (128, 78, 8, 0), (512, 74, 9, 1)): sk = smin(4, np.hypot((X-x)*.95, Y-y)-r, box(X, Y, x, y+r*.95, r*.55, r*.5, 2)); a.solid(sk, BRNE, .48, r, .62, .35, .14, 1.6); [a.fill(np.hypot(X-x-e*r*.4, Y-y-1)-r*.29 < 0, INK, 0, 0) for e in (-1, 1)]; a.fill(poly(X, Y, [(x, y+r*.35), (x-r*.16, y+r*.62), (x+r*.16, y+r*.62)]) < 0, INK, 0, 0)
    for x, y, g in ((86, 44, -.5), (556, 42, .5)): # swords left standing in it
        t = (np.sin(g), -np.cos(g)); bl = seg(X, Y, x, y+34, x+t[0]*6, y+t[1]*6, 2.6, 2.6); a.solid(bl, IRON, .7, 2.6, .6, .6, .05, 1.4); a.solid(seg(X, Y, x+t[0]*6-9*np.cos(g), y+t[1]*6-9*np.sin(g), x+t[0]*6+9*np.cos(g), y+t[1]*6+9*np.sin(g), 2.2), GOLD, .56, 2.2, .6, .5, .05, 1.4); a.solid(seg(X, Y, x+t[0]*9, y+t[1]*9, x+t[0]*20, y+t[1]*20, 2.2), RUST, .5, 2.2, .6, .3, .1, 1.3); a.solid(circ(X, Y, x+t[0]*22, y+t[1]*22, 3.2), GOLD, .6, 3, .6, .55, 0, 1.3)
    a.light(-.2*sm(30, h, Y)); return save(a.out(), 'locker-hoard')
if __name__ == '__main__':
    A, D, F, Q = trench(), doors(), frame(), wheel(); s = {k: stone(k, r) for k, r in (('rare', R('#06184c #0c3c9c #1c74e0 #58b4ff #b8ecff #ffffff')), ('epic', R('#1c0444 #48149c #8438e0 #bc80ff #ecc8ff #ffffff')), ('legendary', R('#3c1004 #94380c #e4821c #ffc83c #fff4a0 #ffffff')))}; J, G = jelly(), hoard()
    T = A.convert('RGBA'); at = (320-W//2, 150); [T.alpha_composite(i, at) for i in (D, F)]; T.alpha_composite(Q, (264, 294)); T.alpha_composite(s['rare'], (300, 330)); T.alpha_composite(J.crop((0, 0, 48, 84)), (150, 90)); T.alpha_composite(G, (0, 390)); T.resize((1280, 1040), 0).save('/tmp/deep.png')
