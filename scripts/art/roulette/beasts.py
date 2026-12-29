"""The great beasts: dragons, serpents, the wolf, the leopard, the mammoth and the qilin."""
from kit import *
AZ = R('#04102c #0a2450 #124488 #1c70c0 #38a0e8 #80d4fc #dcf8ff'); BELLY = R('#3c2c18 #7c5c2c #bc9448 #e8cc80 #fcf0c0 #ffffff'); GOLD = R('#2c1004 #6c300a #b8640e #ec9c20 #ffd050 #fff0a0 #ffffff'); FIRE = R('#5c0a08 #b02408 #ec5c0c #ffa020 #ffdc60 #ffffff')
MAW = R('#14020c #3c0818 #7c1428 #c03840 #ec7c70'); EYE_R = R('#7c0410 #e01c1c #ff7038 #ffe478 #ffffff'); EYE_C = R('#0a4c6c #18a8cc #70f4fc #ffffff')
NI = R('#04040e #0c0c22 #181a40 #2c3068 #4c5498 #8494d0 #d0e0ff'); ICE = R('#143c78 #2c74bc #64b8ec #b0ecfc #ffffff'); NB = R('#100c20 #28204a #483c78 #7468a8 #b0a8dc #ece8ff')
WH = R('#1c2c54 #3c5c90 #7098c4 #a8cce8 #dcf0fc #ffffff'); SP = R('#2c1404 #6c3808 #b06c14 #e4a430 #fcd468 #fff4c0'); CR = R('#5c4020 #a88450 #e0c48c #fcf0d0 #ffffff'); DK = R('#100804 #281408 #48240c #6c3c18')
MA = R('#140804 #30160a #542c14 #804a22 #b0743c #dcac6c #f8dcac'); SK = R('#2c1810 #5c3828 #906048 #c49474 #ecc8a4'); PU = R('#0c0420 #200c40 #3c1c6c #6030a0 #8c54cc #c090f0 #f4dcff'); QW = R('#40306c #7860a8 #b49cd8 #e0d0f4 #ffffff'); PK = R('#6c1458 #b83494 #f070c8 #ffb4e4 #ffffff')
def dragon(f, skin, belly, horn, eye, mane, spiky=False, seed=3):
    """Upper head and jaw of a dragon."""
    a = S(230, 170, seed); X, Y = a.X, a.Y
    if not spiky: # flowing mane behind the skull
        for i in range(11):
            g = 2.2+i*.215; L = 62+16*((i*7) % 3); x0, y0 = 88+np.cos(g)*18, 92+np.sin(g)*20; d, u, s = tube(X, Y, [(x0, y0), (x0+np.cos(g)*L*.5, y0+np.sin(g)*L*.42-6), (x0+np.cos(g+.22)*L, y0+np.sin(g+.3)*L*.62)], 11, .6); a.solid(d, mane, .5+.05*(i % 3), 8, .5, .2, 0); a.light(.3*(np.sin(s*7+u*5) > .4)-.12, d < -1)
    else:
        for i in range(8): g = 2.05+i*.3; L = 60+18*(i % 2); x0, y0 = 88+np.cos(g)*16, 90+np.sin(g)*18; a.horn([(x0, y0), (x0+np.cos(g)*L*.55, y0+np.sin(g)*L*.5), (x0+np.cos(g+.2)*L, y0+np.sin(g+.2)*L*.8)], 9, mane, 5, .46)
    a.horn([(94, 62), (78, 38), (54, 22), (26, 18)], 9.5, horn, 8); a.horn([(108, 60), (100, 34), (84, 14), (60, 3)], 8.5, horn, 8)
    if spiky: a.horn([(82, 66), (60, 54), (34, 52), (14, 62)], 8, horn, 7)
    # skull, brow and a long snout
    sk = smin(12, np.hypot((X-94)/1.15, Y-86)-31, seg(X, Y, 112, 84, 172, 92, 23, 15), np.hypot(X-188, (Y-93)*1.05)-15.5); cut = Y-(108+4*np.sin((X-100)*.05))+0*X; d = I(sk, cut); a.solid(d, skin, .46, 20, .7, .25, .16); m = d < -1.5
    a.scales(m & (X < 176), (X-70)*.9+(Y-80)*.2, Y-60, 8.5, .2)
    for i in range(6): x = 118+i*13; b = np.hypot(X-x, (Y-(73+i*2.4))*1.5)-7+i*.45; a.solid(b, skin, .62, 5, .5, .4, .05, 1.1)
    br = smin(5, seg(X, Y, 88, 68, 126, 78, 9, 5), circ(X, Y, 90, 66, 9)); a.solid(br, skin, .6, 7, .6, .35, .08); a.eye(116, 86, 9, eye, 1, .24); a.fill((seg(X, Y, 102, 78, 130, 86, 2.4, 1) < 0), INK, 0, 0)
    n = np.hypot(X-192, (Y-86)*1.3)-5.4; a.solid(n, skin, .66, 4, .5, .4, 0, 1.2); a.fill(np.hypot(X-194, (Y-87)*1.4)-2.6 < 0, INK, 0, 0)
    ck = np.hypot((X-92)/1.1, Y-100)-15; a.solid(I(ck, cut), skin, .54, 11, .6, .3, .1, 1.2)
    lip = np.abs(Y-(106+4*np.sin((X-100)*.05)))-2.2; a.solid(I(lip, sk, 100-X), belly, .62, 2.4, .5, .3, .05, 0)
    for i, x in enumerate((116, 128, 140, 152, 163, 174, 185, 195)): a.tooth(x, 107+3*np.sin((x-100)*.05), 4.6-(i % 2), (17 if i in (6, 7) else 12-(i % 2)*3), None, -2)
    if not spiky: # beard barbels
        d2, u, s = tube(X, Y, [(192, 100), (208, 112), (222, 104), (228, 88)], 3.4, .7); a.solid(d2, mane, .66, 3, .5, .3, 0, 1.2)
    a.rim(d, eye, .8, 1.8, -.2, -1); a.keep(f, 'head', 96, 100)
    j = S(190, 90, seed+1); X, Y = j.X, j.Y; d = smin(8, seg(X, Y, 30, 26, 70, 36, 17, 14), seg(X, Y, 70, 36, 138, 40, 14, 8), circ(X, Y, 142, 38, 9)); d = I(d, -(Y-(22+(X-20)*.07))); mo = d.copy(); j.solid(d, skin, .4, 13, .65, .25, .16); j.scales((d < -1.5) & (Y > 34), X*.9, Y, 8, .18); b = I(d+3, 40-Y+.0*X); j.fill(I(d+2.4, (44+(X-20)*.03)-Y) < 0, belly, .52-.16*(np.sin(X*.55) > .3)-.25*sm(44, 60, Y), .7)
    j.fill(I(np.abs(Y-(25+(X-20)*.07))-3.2, d+1) < 0, MAW, .55, .6)
    for i, x in enumerate((60, 73, 86, 99, 112, 124, 135, 144)): h = 15 if i == 7 else 10-(i % 2)*2; j.solid(poly(X, Y, [(x-3.6, 28+(x-20)*.07), (x+3.6, 28+(x-20)*.07), (x-1.5, 28+(x-20)*.07-h)]), BONE, .62, 2.4, .5, .2, .05, 1.2)
    for i in range(3): j.horn([(58+i*20, 50), (52+i*20, 62), (42+i*20, 72-i*3)], 5, mane if not spiky else horn, 3)
    j.keep(f, 'jaw', 30, 26)
    c = S(60, 74, seed+2); X, Y = c.X, c.Y; d = np.maximum(np.abs(Y-42)-25, np.abs(X-30)-13); d = box(X, Y, 30, 42, 15, 26, 7)
    sp = poly(X, Y, [(18, 20), (40, 20), (14, 0)]); c.solid(sp, mane, .6, 6, .6, .4, .06); c.solid(d, skin, .5, 24, .75, .3, .12); c.scales((d < -1) & (Y < 54), Y, X, 7.5, .24); be = I(d+1.5, 53-Y); c.fill(be < 0, belly, .66-.5*sm(54, 70, Y)-.2*(np.abs((X % 7)-3.5) > 2.6), .6); c.keep(f, 'seg', 30, 42)
def claw(f, skin, belly, seed=9):
    a = S(90, 84, seed); X, Y = a.X, a.Y; d, u, s = tube(X, Y, [(8, 6), (30, 20), (34, 42)], 12, 9); a.solid(d, skin, .48, 10, .65, .3, .12); a.scales(d < -1.5, u*60, s*12, 7, .22); p = circ(X, Y, 36, 46, 12); a.solid(p, skin, .52, 9, .65, .3, .1)
    for i, (x, y) in enumerate(((66, 40), (64, 58), (48, 72), (22, 66))): t, _, _ = tube(X, Y, [(36, 46), ((36+x)/2, (46+y)/2-5), (x, y)], 6.5, 4.4); a.solid(t, skin, .54, 5, .6, .3, .06, 1.3); g = np.arctan2(y-46, x-36); a.horn([(x-np.cos(g)*2, y-np.sin(g)*2), (x+np.cos(g+.2)*9, y+np.sin(g+.2)*9), (x+np.cos(g+.7)*17, y+np.sin(g+.7)*17)], 4.4, belly, 2, .62)
    a.keep(f, 'claw', 10, 8)
def wing():
    a = S(250, 190, 15); X, Y = a.X, a.Y; W = (10, 150); tip = [(92, 22), (160, 6), (244, 30)]; F = [(238, 96), (196, 132), (142, 150), (84, 166)]
    poly_ = [W, (92, 22), (244, 30), F[0]]; pts = [W, (92, 22), (244, 30)]
    for i, q in enumerate(F): p = ([(244, 30)]+F)[i]; pts += [((p[0]+q[0])/2-10, (p[1]+q[1])/2-16), q]
    d = poly(X, Y, pts); ang = np.arctan2(Y-22, X-92); a.fill((d < 1.6) & (d >= 0), INK, 0, 0); a.fill(d < 0, NB, .36+.28*np.sin(ang*13+1)*.6+(a.n.fbm(X*.05, Y*.05)-.5)*.5-.12*sm(20, 160, Y), .9); ve = np.abs(np.sin(ang*31+a.n.at(X*.04, Y*.04)*5)); a.light(.2*(ve < .12), d < -2)
    for q in [(244, 30)]+F: b, u, s = tube(X, Y, [(92, 22), ((92+q[0])/2+4, (22+q[1])/2-7), q], 5, 1.2); a.solid(b, NI, .56, 4, .6, .4, .1)
    b, u, s = tube(X, Y, [W, (44, 84), (92, 22)], 12, 7); a.solid(b, NI, .5, 9, .65, .35, .14); a.scales(b < -1.5, u*100, s*10, 7, .2); a.horn([(92, 24), (100, 8), (94, 0)], 5, ICE, 2, .7); a.rim(d, ICE, .8, 1.6, 0, 1); a.keep('nidhogg', 'wing', 14, 148)
def wolf():
    a = S(250, 210, 5); X, Y = a.X, a.Y; A = np.arctan2(Y-104, X-150); F = np.arctan2((Y-104)*1.2, X-168)
    d = smin(16, np.hypot((X-86)/1.25, (Y-112)/1.1)-56, np.hypot(X-44, Y-150)-40, np.hypot(X-52, Y-86)-34); a.fur(d, WH, F, .5, 26, .62, 26, 11, .5, .5, seed=3.) # the ruff
    for x, k in ((96, 0), (124, 1)): # ears
        e = poly(X, Y, [(x-20, 70), (x+18, 62), (x-10+k*5, 6)]); a.fur(e, WH, np.full(X.shape, 1.2), .52-.05*k, 10, .4, 5, 7, .6); i = poly(X, Y, [(x-10, 62), (x+9, 60), (x-7+k*5, 22)]); a.fur(i, R('#1c2c54 #405c94 #7c98c8 #b0c4e4'), np.full(X.shape, 1.3), .35, 6, .4, 3, 6, .6, line=0)
    h = smin(12, np.hypot((X-122)/1.15, Y-90)-34, seg(X, Y, 140, 88, 196, 102, 21, 12), circ(X, Y, 204, 100, 11.5)); cut = Y-(113+.05*(X-130)); d = I(h, cut); a.fur(d, WH, F, .62, 20, .34, 3.4, 7, .7, .62, seed=7.)
    ch = np.hypot((X-112)/1.3, Y-112)-20; a.fur(ch, WH, F, .7, 13, .5, 10, 9, .55, .5, seed=5.)
    a.fill(I(seg(X, Y, 134, 72, 194, 90, 4, 2.4), d) < 0, WH, .9, .5); mk = I(seg(X, Y, 104, 58, 128, 78, 7, 2), d); a.light(-.34*(mk < 0)*a.lic(F, 7, .7), mk < 0)
    a.fill(seg(X, Y, 134, 82, 160, 91, 4.6, 1.6) < 0, INK, 0, 0); a.eye(146, 88, 7.4, EYE_C, 1, .3)
    n = np.hypot((X-212)*.9, Y-95)-7.4; a.solid(n, R('#04060c #101828 #28384c #6c88a4 #e0f4ff'), .42, 6, .7, .7, 0); a.fill(np.hypot(X-215, (Y-97)*1.6)-2 < 0, INK, 0, 0)
    for i in range(3): a.light(-.3*(np.abs(seg(X, Y, 176+i*7, 86+i*2, 170+i*7, 94+i*2, .2)) < .8), d < -1)
    for i, x in enumerate((150, 160, 170, 180, 190, 201)): a.tooth(x, 113+.05*(x-130), 4.6 if i == 5 else 3.6, 21 if i == 5 else 9+(i % 2)*2, None, -2)
    a.rim(h, ICE, 1, 1.4, -.1, -1); a.keep('wolf', 'head', 104, 118)
    j = S(150, 90, 6); X, Y = j.X, j.Y; d = smin(8, seg(X, Y, 26, 28, 70, 40, 18, 12), seg(X, Y, 70, 40, 112, 42, 12, 8)); d = I(d, (24+(X-20)*.12)-Y); j.fur(d, WH, np.full(X.shape, 2.7), .44, 13, .44, 8, 8, .6, .6, seed=2.); j.fill(I(np.abs(Y-(27+(X-20)*.12))-3, d+1.5) < 0, MAW, .6, .5)
    tg, _, _ = tube(X, Y, [(40, 28), (70, 30), (98, 32)], 6, 5); j.solid(tg, R('#6c1430 #b03850 #ec7888 #ffb8bc'), .58, 5, .5, .5, 0, 0)
    for i, x in enumerate((66, 76, 86, 96, 108)): j.solid(poly(X, Y, [(x-3.4, 32+(x-20)*.1), (x+3.4, 32+(x-20)*.1), (x-1, 32+(x-20)*.1-(17 if i == 4 else 8))]), BONE, .62, 2.4, .5, .2, .05, 1.2)
    j.keep('wolf', 'jaw', 26, 28)
    for k in range(3): # ice
        a = S(46, 130, 20+k); X, Y = a.X, a.Y; w = 13+k*2; x = 23; P = [(x-w, 128), (x-w*.8, 60), (x-2+k*2, 6), (x+w*.7, 48), (x+w, 128)]; d = poly(X, Y, P); a.fill((d < 1.6) & (d >= 0), INK, 0, 0); a.fill(d < 0, ICE, np.where(X < x-w*.25+(Y-60)*.02, .82, np.where(X < x+w*.35, .56, .34))+(a.n.fbm(X*.1, Y*.04)-.5)*.3+.15*sm(130, 20, Y), .7); a.light(.4*(np.abs(X-(x-w*.25+(Y-60)*.02)) < .7), d < -1); a.light(.3*(np.sin(Y*.23+X*.5+k) > .95), d < -1); a.keep('wolf', f'ice{k}', 23, 128)
def leopard():
    a = S(220, 190, 8); X, Y = a.X, a.Y; F = np.arctan2((Y-92)*1.1, X-160); spots = lambda m, sz, seed: None
    d = smin(14, np.hypot((X-84)/1.1, Y-98)-43, np.hypot(X-50, Y-132)-33); a.fur(d, SP, F, .5, 24, .3, 5, 7, .7, .6)
    def rosettes(mask, n, x0, x1, y0, y1, sd):
        g = np.random.default_rng(sd); P = []
        for _ in range(900):
            x, y = x0+g.random()*(x1-x0), y0+g.random()*(y1-y0)
            if all(np.hypot(x-q[0], y-q[1]) > 17 for q in P): P.append((x, y))
            if len(P) >= n: break
        for x, y in P: q = np.hypot(X-x, (Y-y)*1.1)+(a.n.at(X*.35, Y*.35)-.5)*3; an = np.arctan2(Y-y, X-x); a.fill(mask & (q < 7.6) & (q > 3.6) & (np.sin(an*3+x) > -.72), DK, .3+.3*a.n.at(X*.8, Y*.8), .5); a.light(-.16, mask & (q <= 3.6))
    rosettes(d < -7, 40, 10, 130, 40, 170, 3)
    for x in (82, 112): e = np.hypot((X-x)*1.1, Y-44)-15; a.fur(e, SP, F, .5, 9, .4, 4, 6, .6); a.fur(np.hypot((X-x-2)*1.2, Y-46)-8.5, DK, F, .4, 5, .4, 3, 5, .6, line=0)
    h = smin(11, np.hypot((X-112)/1.1, Y-84)-36, np.hypot((X-152)/1.3, Y-98)-19); cut = Y-(108+.03*X*0+2*np.sin(X*.08)); d = I(h, cut); a.fur(d, SP, F, .56, 20, .3, 3, 7, .7, .62, seed=4.); rosettes((d < -3) & (X < 128) & (Y < 82), 16, 78, 130, 50, 84, 7)
    mz = np.hypot((X-160)/1.35, (Y-100))-14; a.fur(I(mz, cut), CR, F, .7, 9, .3, 3, 6, .7, .55, line=0)
    for i in range(4): a.fill(np.hypot(X-148-i*6, (Y-101-(i % 2)*3))-1.1 < 0, DK, .3, 0)
    a.fill(seg(X, Y, 122, 76, 146, 88, 4.4, 1.6) < 0, INK, 0, 0); a.eye(134, 83, 7.6, R('#3c6c04 #8cc414 #e0ff58 #ffffff'), 1, .4); a.fill(tube(X, Y, [(140, 90), (146, 100), (144, 110)], 1.6, 1)[0] < 0, DK, .4, 0)
    n = poly(X, Y, [(166, 82), (182, 84), (177, 94), (169, 93)])-1.5; a.solid(n, R('#3c1018 #7c2c34 #c4606c #ffb4b0'), .54, 4, .6, .5, 0, 1.3)
    for i in range(3): a.light(-.35*(np.abs(tube(X, Y, [(130+i*9, 74), (140+i*8, 82), (152+i*6, 82)], .2, .2)[0]) < .8), d < -1)
    for i, x in enumerate((134, 143, 152, 161, 172)): a.tooth(x, 107, 5 if i == 4 else 3.4, 23 if i == 4 else 8, None, -2)
    [a.solid(tube(X, Y, [(158+i*3, 98+i*3), (178, 92+i*8), (204, 86+i*13)], 1.1, .5)[0], WH, .9, 1, 0, 0, 0, 0) for i in range(3)]; a.keep('leopard', 'head', 88, 108)
    j = S(120, 80, 9); X, Y = j.X, j.Y; d = I(smin(8, seg(X, Y, 24, 26, 60, 40, 18, 13), circ(X, Y, 78, 38, 12)), 22+(X-20)*.1-Y); j.fur(d, CR, np.full(X.shape, 2.6), .44, 12, .4, 6, 7, .6, .6); j.fill(I(np.abs(Y-(25+(X-20)*.1))-3, d+1.5) < 0, MAW, .6, .5); tg, _, _ = tube(X, Y, [(34, 26), (54, 27), (72, 29)], 6, 5); j.solid(tg, R('#6c1430 #b03850 #ec7888 #ffb8bc'), .58, 5, .5, .5, 0, 0)
    for i, x in enumerate((52, 60, 68, 80)): j.solid(poly(X, Y, [(x-3.4, 31), (x+3.4, 31), (x-1, 31-(18 if i == 3 else 7))]), BONE, .62, 2.4, .5, .2, .05, 1.2)
    j.keep('leopard', 'jaw', 24, 26)
    p = S(120, 100, 10); X, Y = p.X, p.Y; d, u, s = tube(X, Y, [(4, 50), (40, 48), (70, 50)], 21, 25); F = np.full(X.shape, .02); p.fur(d, SP, F, .48, 20, .4, 4, 9, .55, .7); a = p; rosettes(d < -4, 16, 4, 62, 28, 72, 11)
    for i, (y, x) in enumerate(((30, 88), (43, 98), (57, 98), (70, 88))): t = np.hypot((X-x+6)/1.35, Y-y)-9; p.fur(t, SP, F, .58, 8, .3, 2, 6, .6, .6); p.horn([(x+4, y), (x+13, y+2), (x+20, y+8)], 4, BONE, 1, .66)
    p.keep('leopard', 'paw', 70, 50)
def mammoth():
    g = lambda X, Y: np.pi/2+.35*np.sin(X*.03)
    for k in range(2):
        a = S(60, 90, 30+k); X, Y = a.X, a.Y; d, u, s = tube(X, Y, [(30, 6), (29, 40), (30, 76)], 19, 15); a.fur(d, MA, g(X, Y), .36+.1*k, 14, .5, 7, 9, .55, .6); ft = box(X, Y, 31, 78, 17, 7, 4); a.solid(ft, SK, .42, 6, .6, .2, .2)
        for i in range(3): a.solid(np.hypot((X-22-i*9)*1.1, Y-81)-4.6, BONE, .56, 3, .5, .3, .05, 1.2)
        a.keep('mammoth', f'leg{k}', 30, 14)
    a = S(230, 180, 33); X, Y = a.X, a.Y; F = np.pi/2+(X-110)*-.006; tl, _, _ = tube(X, Y, [(22, 80), (8, 108), (10, 132)], 5, 3); a.fur(tl, MA, F, .34, 5, .5, 6, 7, .6)
    d = smin(26, np.hypot((X-88)/1.5, Y-92)-48, np.hypot((X-152)/1.05, Y-74)-52, np.hypot((X-104)/1.3, Y-104)-46); a.fur(d, MA, F, .5, 40, .55, 9, 11, .5, .72)
    for i in range(20): x = 26+i*8.4; t, _, _ = tube(X, Y, [(x, 118+8*np.sin(i)), (x+2, 138), (x-3+4*np.sin(i*2), 158+7*np.sin(i*1.7))], 8, 1); a.fur(t, MA, F, .36+.06*(i % 3), 6, .5, 5, 8, .55, .5, line=1.1)
    tf = smin(10, np.hypot(X-160, Y-28)-20, np.hypot(X-140, Y-36)-16); a.fur(tf, MA, F+.4, .62, 14, .6, 12, 9, .5, .5); a.keep('mammoth', 'body', 100, 90)
    a = S(210, 220, 34); X, Y = a.X, a.Y; F = np.pi/2+(X-70)*.004
    fu, _, _ = tube(X, Y, [(84, 112), (108, 146), (146, 156), (178, 130), (180, 96)], 9, 1.6); a.solid(fu, BONE, .4, 8, .7, .4, .1)
    h = smin(16, np.hypot(X-70, (Y-72)*.92)-44, np.hypot(X-66, Y-36)-28, np.hypot(X-92, Y-98)-26); a.fur(h, MA, F, .52, 30, .5, 7, 9, .55, .7); cr = np.hypot((X-62)*1.05, Y-20)-18; a.fur(cr, MA, F-.5, .62, 12, .6, 13, 10, .5, .5)
    t, u, s = tube(X, Y, [(98, 88), (118, 122), (116, 160), (128, 194), (152, 200), (160, 184)], 19, 6.5); a.solid(t, SK, .48, 15, .7, .25, .16); a.light(-.2*(np.sin(u*74) > .55), t < -1.5); a.fur(I(t, Y-128), MA, F, .5, 14, .4, 6, 8, .55, .6, line=0)
    e = np.hypot((X-40)/1.0, (Y-84)*.8)-26; a.fur(e, MA, F+.2, .42, 14, .5, 7, 9, .55, .6); a.fur(np.hypot((X-42), (Y-86)*.8)-16, SK, F, .4, 10, .3, 4, 7, .6, .5, line=0)
    a.fill(np.hypot(X-94, (Y-70)*1.2)-8 < 0, INK, 0, 0); a.eye(95, 70, 5.6, EYE_R, 1, .2); br, _, _ = tube(X, Y, [(78, 56), (94, 58), (108, 68)], 7, 3); a.fur(br, MA, F+1.1, .6, 6, .5, 5, 7, .6)
    tk, u, s = tube(X, Y, [(94, 104), (112, 146), (152, 166), (190, 142), (196, 98), (186, 80)], 11.5, 1.6); a.solid(tk, BONE, .56, 10, .75, .5, .1); a.light(-.16*(np.sin(u*40+a.n.at(X*.2, Y*.2)*3) > .85), tk < -2); a.solid(ring(X, Y, 100, 116, 11, 3.5)*0+np.where(np.abs(u-.1) < .035, tk-1.6, 9), GOLD, .5, 3, .6, .5, 0, 1.2); a.keep('mammoth', 'head', 62, 78)
def qilin():
    a = S(200, 150, 40); X, Y = a.X, a.Y; F = np.pi+.2*np.sin(Y*.05)
    for i in range(7): t, u, s = tube(X, Y, [(46, 62), (22, 44+i*7), (4+i*2, 26+i*17)], 9, .8); a.solid(t, PK if i % 2 else GOLD, .52, 7, .5, .3, 0); a.light(.26*(np.sin(s*6+u*6) > .3)-.1, t < -1)
    d = smin(14, np.hypot((X-68)/1.05, (Y-74)*.92)-27, np.hypot((X-134)/.95, (Y-68)*.88)-29, seg(X, Y, 78, 66, 130, 62, 17, 18)); a.solid(d, QW, .52, 24, .7, .3, .06); a.scales((d < -2) & (Y < 84), X, Y, 9, .17); pat = (d < -3) & (np.sin(X*.24+np.sin(Y*.2)*2) > .6) & (Y < 72); a.fill(pat, PK, .56+.2*np.sin(Y*.3), .8)
    for i in range(9): x = 52+i*10; t, _, _ = tube(X, Y, [(x, 50-4*np.sin(i*.4)), (x-8, 38), (x-18, 32+3*np.sin(i))], 6.5, .8); a.solid(t, GOLD if i % 2 else PK, .56, 5, .5, .4, 0, 1.2)
    a.rim(d, PK, .8, 1.6, .3, 1); a.keep('qilin', 'body', 104, 72)
    a = S(130, 170, 41); X, Y = a.X, a.Y; d, u, s = tube(X, Y, [(26, 146), (34, 106), (58, 74)], 27, 16)
    for i in range(12): v = i/11; x, y = 12+v*34, 140-v*96; t, uu, ss = tube(X, Y, [(x+12, y+4), (x-8, y-6), (x-18-4*np.sin(i), y+8)], 9, .8); a.solid(t, (PK, GOLD, PK)[i % 3], .54, 7, .5, .3, 0, 1.3); a.light(.24*(np.sin(ss*6+uu*5) > .3)-.08, t < -1)
    a.solid(d, QW, .52, 18, .7, .3, .06); a.scales((d < -2), u*70, s*14, 9, .16)
    h = smin(9, np.hypot((X-66)/1.1, Y-62)-20, seg(X, Y, 74, 64, 104, 80, 13, 9)); a.solid(h, QW, .56, 16, .7, .35, .05); a.horn([(64, 46), (72, 22), (88, 0)], 7, GOLD, 9, .6); e = poly(X, Y, [(48, 54), (60, 44), (36, 28)]); a.solid(e, QW, .56, 6, .6, .3, .05); a.solid(poly(X, Y, [(50, 50), (56, 46), (42, 35)]), PK, .6, 3, .4, .2, 0, 0)
    a.eye(80, 62, 6.6, R('#5c10a0 #a838f0 #f0b0ff #ffffff'), 0, .3); a.fill(np.hypot(X-81, (Y-62)*1.3)-1.6 < 0, INK, 0, 0); a.fill(np.hypot(X-107, (Y-77)*1.4)-2 < 0, INK, 0, 0); a.light(-.4*(np.abs(tube(X, Y, [(90, 86), (102, 88), (110, 84)], .2, .2)[0]) < .9), h < -1); b, _, _ = tube(X, Y, [(92, 90), (92, 104), (100, 114)], 6, 1); a.solid(b, GOLD, .56, 5, .5, .4, 0, 1.2); a.keep('qilin', 'head', 30, 138)
    for k in range(2):
        a = S(70, 100, 43+k); X, Y = a.X, a.Y; d, u, s = tube(X, Y, [(30, 8), (36, 40), (28, 66), (34, 84)], 13, 5.5); a.solid(d, QW, .46+.08*k, 10, .7, .3, .05); hf = poly(X, Y, [(26, 82), (42, 82), (47, 95), (24, 95)]); a.solid(hf, GOLD, .54, 5, .6, .5, .05)
        for i in range(4): t, _, _ = tube(X, Y, [(32, 80), (20-i*2, 78-i*3), (10-i, 66-i*7)], 5, .6); a.solid(t, PK if i % 2 else GOLD, .6, 4, .5, .3, 0, 1.2)
        a.keep('qilin', f'leg{k}', 30, 14)
def orochi():
    a = S(170, 130, 50); X, Y = a.X, a.Y
    for i in range(5): g = 2.5+i*.36; a.horn([(62+np.cos(g)*10, 62+np.sin(g)*12), (62+np.cos(g)*34, 62+np.sin(g)*30), (62+np.cos(g+.2)*56, 62+np.sin(g+.2)*46)], 7, GOLD, 5, .5)
    h = smin(10, np.hypot((X-66)/1.2, Y-62)-27, seg(X, Y, 80, 62, 122, 70, 20, 13), circ(X, Y, 128, 69, 12)); cut = Y-(76+3*np.sin((X-70)*.05)); d = I(h, cut); a.solid(d, PU, .48, 17, .7, .35, .1); a.scales((d < -2) & (X < 116), X*.95, Y, 7.5, .24); br = seg(X, Y, 66, 44, 98, 56, 7, 4); a.solid(br, PU, .62, 6, .6, .4, .05); a.fill(seg(X, Y, 78, 53, 102, 61, 3, 1) < 0, INK, 0, 0); a.eye(90, 61, 7, R('#8c4c04 #f0a010 #ffe868 #ffffff'), 1, .26); a.fill(np.hypot(X-132, (Y-65)*1.5)-2.4 < 0, INK, 0, 0); a.solid(I(np.abs(Y-(74+3*np.sin((X-70)*.05)))-2, h, 72-X), GOLD, .6, 2, .5, .3, 0, 0)
    for i, x in enumerate((88, 98, 108, 118, 130)): a.tooth(x, 75, 3.8 if i < 4 else 4.6, 9 if i < 4 else 21, None, -3)
    a.rim(d, PK, .8, 1.5, 0, -1); a.keep('orochi', 'head', 58, 70)
    j = S(130, 64, 51); X, Y = j.X, j.Y; d = I(smin(6, seg(X, Y, 22, 20, 56, 30, 14, 10), seg(X, Y, 56, 30, 92, 30, 10, 7)), 17+(X-20)*.1-Y); j.solid(d, PU, .42, 10, .65, .3, .1); j.scales((d < -1.5) & (Y > 28), X, Y, 7, .2); j.fill(I(np.abs(Y-(20+(X-20)*.1))-2.6, d+1.2) < 0, MAW, .6, .5); tn, _, _ = tube(X, Y, [(40, 20), (76, 18), (104, 24), (122, 16)], 3, 1.4); j.solid(tn, R('#7c0c30 #d82c50 #ff8c90'), .6, 2.4, .5, .3, 0, 1.2)
    for i, x in enumerate((54, 64, 74, 86, 95)): j.solid(poly(X, Y, [(x-3, 26), (x+3, 26), (x-1, 26-(14 if i == 4 else 7))]), BONE, .62, 2.4, .5, .2, .05, 1.2)
    j.keep('orochi', 'jaw', 22, 20)
    c = S(44, 52, 52); X, Y = c.X, c.Y; d = box(X, Y, 22, 28, 11, 19, 6); sp = poly(X, Y, [(13, 12), (29, 12), (10, 0)]); c.solid(sp, GOLD, .56, 5, .6, .4, .05); c.solid(d, PU, .5, 17, .75, .35, .1); c.scales((d < -1) & (Y < 36), Y, X, 6.5, .26); c.fill(I(d+1.2, 36-Y) < 0, R('#4c3470 #8c70b4 #ccb0e8 #f8ecff'), .72-.5*sm(37, 48, Y)-.2*(np.abs((X % 6)-3) > 2.2), .6); c.keep('orochi', 'seg', 22, 28)
if __name__ == '__main__':
    dragon('azure', AZ, BELLY, GOLD, EYE_R, GOLD); claw('azure', AZ, BONE); dragon('nidhogg', NI, NB, ICE, EYE_C, ICE, True, 13); wing(); wolf(); leopard(); mammoth(); qilin(); orochi()
    write(); proof('/tmp/mv/beasts.png', ['azure', 'nidhogg', 'wolf', 'leopard', 'mammoth', 'qilin', 'orochi'])
