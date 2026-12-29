"""The nine landmarks and everything beside the road. Each sprite is lit from the upper left and stands on its own shadow."""
from journey_kit import *
WOOD = R('#1c0c12 #42201c #743c24 #a8622c #d8964c #f8d088'); STONE = R('#14101c #342c3c #5c5264 #8c8290 #c0b8b8 #f4ecd8'); GOLD = R('#3c1808 #7c3c0c #c4781c #f4b830 #ffe678 #fffbd8'); NAVY = R('#060a24 #101c54 #203880 #3c60b8 #74a0e0 #c8e4ff')
RED = R('#2c0410 #6c0c1c #b41c24 #e84c34 #ff9060 #ffd8b0'); WHITE = R('#3c3c60 #787ca4 #acb4d0 #d8e0f0 #f8fcff #ffffff'); LEAF = R('#061c1c #0c3c2c #1c6c38 #3ca040 #84d058 #e0f898'); PINE = R('#04141c #0a2c30 #14504a #247c60 #5cb488 #c0f0c8'); BLACK = R('#04040c #10101c #1e1e30 #34344c #585878 #9c9cbc')
WIN = R('#7c3408 #d87c14 #ffb838 #ffe07c #fff8c8 #ffffff'); FIRE = R('#7c1408 #d8300c #ff7418 #ffb830 #ffec80 #fffff0'); LAVA = FIRE; ROCK = R('#100814 #2c1c30 #503c50 #806474 #b89c98 #ecd8c0'); ICE = R('#1c3c78 #3c78b8 #70b4e4 #acdcf8 #e0f8ff #ffffff'); PURP = R('#10062c #2c1460 #542c9c #8454d8 #bc98fc #f4e4ff'); MOON = R('#6c5470 #a88c94 #d8c0ac #f4e4c4 #fff8e0 #ffffff'); TEAL = R('#042428 #0c4c50 #148484 #34c0ac #8cf0d0 #e8fff4'); SKIN = R('#442014 #8c4c2c #c88050 #f0b47c #ffdcb0 #fff4e0'); ROSE = R('#3c0c34 #842060 #cc4488 #ff80ac #ffc0cc #fff0f0')
def flag(a, x, y, w, h, r, wave=0., mast=0, dirn=1):
    if mast: a.solid(seg(a.X, a.Y, x, y-3, x, y+mast, 1.6), WOOD, .5, 2)
    u = (a.X-x)*dirn; k = 3*np.sin(u*.16+wave)*np.clip(u/w, 0, 1); m = I(-u, u-w, np.abs(a.Y-y-h/2-k)-h/2+np.clip(u/w, 0, 1)*2); a.solid(m, r, .56, 4, .3, .1, .06, 1.4); a.light(.22*np.sin(u*.16+wave+1), m < 0); return m
def windows(a, L, w=4, h=6, r=WIN):
    for x, y in L: a.solid(box(a.X, a.Y, x, y, w/2+1, h/2+1), WOOD, .34, 1.5, .4, 0, 0, 1.); a.fill(box(a.X, a.Y, x, y, w/2, h/2) < 0, r, .62+.2*(a.Y-y)/h, .3); a.fill((np.abs(a.X-x) < .5) & (np.abs(a.Y-y) < h/2), WOOD, .2, 0)
def bricks(a, m, w=9, h=5, amt=.2): r = np.floor(a.Y/h); a.light(-amt*(((a.Y % h) < 1) | (((a.X+r*w/2) % w) < 1)), m < -1.5); a.light(.16*(a.n.at(np.floor((a.X+r*w/2)/w)*3.7, r*5.3)-.5), m < -1.5)
def text(a, t, size, x, y, r, tn=.8, edge=INK):
    m = words(t, size, a.w, a.h, x, y)
    if edge is not None: a.fill(grow(m, 1), edge, 0, 0)
    a.fill(m, r, tn-.012*(a.Y-y)*2, 0)

def depot(): # 1: a bus depot at the harbor, with a lighthouse behind it
    a = S(250, 200, 3); X, Y = a.X, a.Y
    t = I(np.abs(X-208)-(9+(Y-60)*.075), 46-Y, Y-186); a.solid(t, WHITE, .56, 9, .6, .2, .06); st = (np.floor((Y-46+X*.0)/20) % 2 == 0) & (t < 0); a.fill(st, RED, a.T, .6); bricks(a, t, 11, 6, .12); a.solid(box(X, Y, 208, 45, 14, 3, 1), GOLD, .5, 3); a.solid(box(X, Y, 208, 33, 8, 10, 1), BLACK, .4, 3); a.fill(box(X, Y, 208, 33, 6, 8) < 0, WIN, .9-.05*np.abs(X-208), .3); a.fill((np.abs(X-208) < 1) & (np.abs(Y-33) < 9), BLACK, .2, 0); a.solid(poly(X, Y, [(196, 24), (220, 24), (208, 8)]), RED, .55, 5); a.solid(circ(X, Y, 208, 7, 2.6), GOLD, .7, 2); windows(a, [(208, 90), (209, 130)], 5, 9)
    b = box(X, Y, 92, 140, 78, 46); a.solid(b, NAVY, .44, 8, .4, .1, .08); r = np.floor(Y/7); a.light(-.12*((Y % 7) < 1), b < -2)
    d = box(X, Y, 72, 152, 40, 34, 2); a.solid(d, GOLD, .5, 4); a.fill(box(X, Y, 72, 154, 36, 32) < 0, BLACK, .1+.18*sm(30, 0, np.hypot(X-72, Y-170)), .6) # the garage mouth
    for i in range(4): a.solid(box(X, Y, 72, 124+i*4.4, 36, 1.7, .5), WHITE, .5-.06*i, 2, .5, .1, .03, .9)
    for k in (-1, 1): a.fill(circ(X, Y, 72+k*18, 172, 4.5) < 0, WIN, .95, 0)
    a.fill(poly(X, Y, [(60, 186), (84, 186), (92, 198), (50, 198)]) < 0, WIN, .5, 1)
    windows(a, [(130, 130), (146, 130), (130, 150), (146, 150)], 9, 12); a.solid(box(X, Y, 138, 176, 9, 11, 1), WOOD, .5, 3); a.fill(circ(X, Y, 143, 177, 1.4) < 0, GOLD, .9, 0)
    ro = poly(X, Y, [(6, 98), (22, 74), (162, 74), (178, 98)]); a.solid(ro, RED, .5, 6, .5, .15, .06); a.light(-.2*((np.abs(X-92)*(1+.0*(Y-74)) % 9) < 1.2)+.1*((Y % 8) < 1), ro < -2); a.solid(box(X, Y, 92, 100, 88, 3.4, 1), GOLD, .55, 3)
    s = box(X, Y, 92, 57, 58, 17, 4); a.solid(s, GOLD, .5, 4); a.solid(box(X, Y, 92, 57, 54, 13, 3), NAVY, .3, 4, .3, .1, .05, 0); text(a, 'BUS DEPOT', 16, 92, 57, WIN, .86, None)
    for k in range(13): a.fill(circ(X, Y, 38+k*9, 41, 1.7) < 0, WIN, .95, 0)
    for x in (12, 172): flag(a, x, 40, 17, 11, WHITE, x, 58, 1 if x < 90 else -1)
    for x, y, q in ((172, 180, 9), (184, 187, 7), (165, 190, 6)): a.solid(box(X, Y, x, y-q*.2, q, q, 1), WOOD, .55, 3, .5, .1, .2); a.light(-.2*((np.abs(X-x) < 1) | (np.abs(Y-y) < 1)), box(X, Y, x, y, q, q) < -1)
    return a, 104, 194
def arch(): # 2: the victory arch over a beach town
    a = S(250, 200, 4); X, Y = a.X, a.Y
    for x, y, w, h, r, c in ((40, 150, 26, 36, WHITE, RED), (206, 150, 27, 36, SKIN, TEAL), (74, 158, 18, 28, SKIN, NAVY), (178, 160, 17, 26, WHITE, ROSE)):
        b = box(X, Y, x, y, w, h); a.solid(b, r, .52, 6, .4, .1, .1); a.solid(poly(X, Y, [(x-w-5, y-h+5), (x, y-h-20), (x+w+5, y-h+5)]), c, .52, 6, .5, .15, .06); a.light(-.18*(((X+Y*.0) % 7) < 1), poly(X, Y, [(x-w-5, y-h+5), (x, y-h-20), (x+w+5, y-h+5)]) < -2); windows(a, [(x-w*.45, y-6), (x+w*.45, y-6), (x-w*.45, y+12), (x+w*.45, y+12)], 6, 8)
    for x in (86, 164):
        p = box(X, Y, x, 128, 15, 66, 1); a.solid(p, STONE, .6, 7, .5, .2, .1); bricks(a, p, 10, 7, .2); a.solid(box(X, Y, x, 66, 19, 5, 1), GOLD, .55, 4); a.solid(box(X, Y, x, 189, 19, 6, 1), STONE, .5, 4); a.solid(circ(X, Y, x, 110, 9), GOLD, .55, 5, .6, .4); a.fill(circ(X, Y, x, 110, 5.5) < 0, RED, .6, .3)
    sp = I(circ(X, Y, 125, 84, 54), -circ(X, Y, 125, 88, 34), Y-84); a.solid(I(np.maximum(np.abs(X-125)-58, np.abs(Y-46)-22), -circ(X, Y, 125, 92, 36)), STONE, .6, 6, .5, .2, .1); bricks(a, I(np.maximum(np.abs(X-125)-56, np.abs(Y-46)-20), -circ(X, Y, 125, 92, 38)), 11, 7, .18); a.solid(np.abs(np.hypot(X-125, Y-92)-39)-3.2+np.maximum(0, Y-70)*9, GOLD, .6, 3)
    a.solid(box(X, Y, 125, 23, 64, 5, 1), GOLD, .55, 4); a.solid(box(X, Y, 125, 45, 40, 9, 2), RED, .4, 4); text(a, 'VICTORY', 16, 125, 45, WIN, .85, None)
    c = U(circ(X, Y, 125, 4, 9), box(X, Y, 125, 14, 3, 6), box(X, Y, 125, 18, 9, 2.5)); a.solid(I(c, 0-Y), GOLD, .6, 5, .6, .5)
    for i, x in enumerate((68, 182)): flag(a, x, 0, 24, 15, RED if i else NAVY, i*2, 22, 1 if i else -1)
    for i in range(22):
        t = i/21; x = 40+t*170; y = 74+18*np.sin(t*np.pi*3)**2*1.; r = [RED, WHITE, GOLD, TEAL][i % 4]; a.solid(poly(X, Y, [(x-3.4, y), (x+3.4, y), (x, y+8)]), r, .6, 2, .3, 0, 0, .9)
    return a, 125, 194
def keep(): # 3: a fortress up on its rock, with a throne nobody should be able to reach
    a = S(250, 215, 5); X, Y = a.X, a.Y; n = a.n.fbm(X*.06, Y*.06, 4)
    r = I(poly(X, Y, [(20, 214), (36, 160), (30, 140), (62, 112), (186, 108), (216, 138), (212, 158), (234, 214)])+9*(n-.5), Y-208); a.solid(r, ROCK, .48, 16, .7, .1, .5); cr = np.abs(a.n.fbm(X*.09+5, Y*.05, 4)-.5); a.light(-.35*(cr < .03)+.5*(a.n.fbm(X*.04, Y*.16, 4)-.5), r < -2)
    a.fill((r < 0) & (r > -7) & (Y < 175) & (a.n.at(X*.2, Y*.1) > .45), LEAF, .5+.4*(a.n.at(X*.7, Y*.7)-.5), .7)
    for x, w, t, h in ((58, 17, 62, 80), (192, 17, 62, 80), (90, 13, 44, 90), (160, 13, 44, 90), (125, 24, 24, 110)):
        b = I(np.abs(X-x)-w, t-Y, Y-t-h); a.solid(b, STONE, .5, 9, .6, .15, .1); bricks(a, b, 9, 6, .2)
        for k in range(5): a.solid(box(X, Y, x-w-2+(k+.5)*(2*w+4)/5, t-4, w/6.5, 5), STONE, .62, 2, .4, .1, .05, 1.1)
        a.solid(box(X, Y, x, t+2, w+3, 3), STONE, .66, 3)
    for x, t, w in ((58, 56, 14), (192, 56, 14)): a.solid(poly(X, Y, [(x-w-5, t), (x, t-34), (x+w+5, t)]), PURP, .5, 6, .5, .2, .05); flag(a, x, t-48, 14, 9, GOLD, x, 18)
    windows(a, [(58, 84), (192, 84), (58, 106), (192, 106), (90, 70), (160, 70)], 5, 11); 
    g = U(I(np.abs(X-125)-15, 118-Y, Y-158), circ(X, Y, 125, 118, 15)); a.solid(g-4, GOLD, .5, 4); a.fill(g < 0, BLACK, .12, .5)
    for k in range(-2, 3): a.solid(seg(X, Y, 125+k*6, 104+abs(k)*3, 125+k*6, 156, 1.1), BLACK, .6, 1.5, .5, .4, 0, .6)
    for i in range(7): a.solid(box(X, Y, 125, 162+i*6.6, 17+i*3.2, 3.6), STONE, .66-.03*i, 3, .5, .1, .08, 1.1)
    c = poly(X, Y, [(107, 62), (103, 34), (115, 46), (125, 28), (135, 46), (147, 34), (143, 62)]); a.solid(c, GOLD, .62, 6, .7, .5); 
    for x, y in ((103, 34), (125, 27), (147, 34)): a.solid(circ(X, Y, x, y, 3.2), RED, .65, 3, .6, .6)
    a.fill(box(X, Y, 125, 56, 16, 2) < 0, RED, .5, .3)
    for x in (100, 150): b = I(np.abs(X-x)-6, 100-Y, Y-132-3*np.abs((X-x)/6)); a.solid(b, RED, .5, 3); a.fill(circ(X, Y, x, 114, 3) < 0, GOLD, .75, .2)
    return a, 125, 208
def library(): # 4: the tree that holds every book there is
    a = S(260, 225, 6); X, Y = a.X, a.Y
    br = [[(130, 215), (126, 150), (130, 96)], [(128, 130), (92, 104), (56, 92)], [(132, 126), (168, 100), (206, 90)], [(128, 110), (104, 72), (88, 48)], [(132, 108), (156, 70), (172, 44)]]
    for k, p in enumerate(br): d, u, v = tube(X, Y, p, 34 if k == 0 else 13, 22 if k == 0 else 5); a.solid(d, WOOD, .44, 14 if k == 0 else 7, .6, .1, .1); a.light(.45*(a.lic(np.full(X.shape, 1.5)+(X-130)*.004, 9, .4, k*9.)-.5), d < -1)
    for i, x in enumerate((-60, -40, 40, 62)): d, u, v = tube(X, Y, [(130+x*.3, 186), (130+x*.7, 202), (130+x*1.25, 214)], 13, 3); a.solid(d, WOOD, .44, 8, .6, .1, .1); a.light(.4*(a.lic(np.full(X.shape, .5 if x > 0 else 2.6), 8, .4, i*7.)-.5), d < -1)
    rg = np.random.default_rng(4); L = []
    for cx, cy, rr in ((52, 82, 34), (208, 80, 34), (88, 46, 38), (172, 44, 38), (130, 30, 40), (130, 62, 34), (28, 98, 20), (234, 96, 20)):
        for _ in range(15): an, q = rg.random()*6.28, rg.random()**.6*rr; L.append((cx+np.cos(an)*q, cy+np.sin(an)*q*.72, 10+rg.random()*8))
    L.sort(key=lambda p: -p[1]); L = [p for p in L if p[1] > 3]
    for x, y, q in L: d = np.hypot(X-x, (Y-y)*1.12)-q; e = d+(a.n.at(X*.55, Y*.55)-.5)*7; a.solid(e, LEAF, .42+.18*(1-y/110), 9, .55, .15, .5, 1.1)
    sh = box(X, Y, 130, 168, 24, 40, 8); a.solid(sh, GOLD, .46, 4); a.fill(box(X, Y, 130, 168, 21, 37, 7) < 0, WIN, .32+.4*sm(60, 0, np.hypot(X-130, Y-172)), .6)
    cols = [RED, NAVY, TEAL, GOLD, PURP, ROSE, WHITE]
    for j in range(5):
        y = 146+j*14; a.fill((np.abs(Y-y-5) < 1.6) & (np.abs(X-130) < 21), WOOD, .3, 0); x = 111
        while x < 148:
            w = 2+int(rg.random()*3); h = 7+rg.random()*3.5; a.fill((X > x) & (X < x+w) & (Y > y+3.6-h) & (Y < y+3.6), cols[rg.integers(7)], .5+.25*(X-x < 1), 0); x += w+.6
    a.fill(box(X, Y, 130, 194, 7, 13, 0) < 0, WOOD, .22+.2*((X % 4) < 1), .4); a.fill(circ(X, Y, 134, 195, 1.3) < 0, GOLD, .9, 0)
    windows(a, [(108, 128), (152, 128), (130, 114)], 7, 9)
    for x, y in ((70, 96), (190, 94), (98, 84), (164, 82), (40, 112), (220, 110)): a.fill((np.abs(X-x) < .7) & (Y > y-14) & (Y < y), BLACK, .3, 0); a.solid(circ(X, Y, x, y+3, 4.6), GOLD, .6, 3); a.fill(circ(X, Y, x, y+3, 3) < 0, WIN, .92, 0)
    for x, y, an in ((26, 150, .3), (232, 144, -.4), (52, 178, -.2)): # books in the air
        U1, V1 = rot(X, Y, x, y, an); a.solid(U(poly(U1, V1, [(x-15, y-6), (x, y-1), (x, y+7), (x-15, y+2)]), poly(U1, V1, [(x+15, y-6), (x, y-1), (x, y+7), (x+15, y+2)])), WHITE, .62, 3, .4, .1, .05); a.light(-.25*((V1 % 2.6) < 1), (np.abs(U1-x) < 12) & (np.abs(V1-y) < 6) & (np.abs(U1-x) > 2))
    return a, 130, 212
def volcano(): # 5: three braziers on a mountain that has not finished with itself
    a = S(260, 220, 7); X, Y = a.X, a.Y; n = a.n.fbm(X*.05, Y*.05, 5)
    sm_ = [(130+np.sin(k*1.3)*(10+k*3)+k*2.2, 44-k*7, 13+k*2.2) for k in range(7)]
    for x, y, q in sm_[::-1]: d = np.hypot(X-x, Y-y)-q+(n-.5)*14; a.solid(I(d, 1-Y), BLACK, .5+.1*(y/44), 10, .5, .05, .4, 0)
    w = 24+np.clip(Y-52, 0, 200)**1.12*.36; v = I(np.abs(X-130)-w+15*(n-.5), 52+5*np.sin(X*.35)*(np.abs(X-130) < 25)-Y, Y-210); a.solid(v, ROCK, .36, 26, .8, .1, .4); g = a.n.fbm((X-130)/np.maximum(w, 1)*3.4+9, Y*.02, 4); a.light(.8*(g-.5), v < -2)
    a.fill(I(((X-130)/22)**2+((Y-55)/6)**2-1) < 0, LAVA, .9, .2)
    for sx, wd, ph, end in ((-8, 5, 0, 206), (10, 7, 2, 210), (0, 4, 4, 150)): xx = 130+sx*(1+(Y-52)*.028)+8*np.sin(Y*.045+ph)*np.clip((Y-60)/50, 0, 1); m = (np.abs(X-xx) < wd*(.7+.3*np.sin(Y*.09+ph))+(Y-52)*.012) & (Y > 54) & (Y < end) & (v < 0); a.fill(grow(m, 1), LAVA, .22, .4); a.fill(m, LAVA, .86-.09*np.abs(X-xx)+.2*(n-.5), .6); a.light(.24*np.exp(-np.abs(X-xx)/7), (v < -1) & ~grow(m, 1) & (Y > 54) & (Y < end))
    for i, (x, y, k) in enumerate(((46, 158, 1.), (130, 140, 1.25), (214, 158, 1.))):
        p = I(np.abs(X-x)-7*k-np.clip(Y-y, 0, 9)*0, y-Y, Y-y-48*k); a.solid(p, STONE, .44, 6, .6, .15, .12); bricks(a, p, 8, 6, .2); a.solid(box(X, Y, x, y+48*k, 12*k, 4), STONE, .5, 3); a.solid(poly(X, Y, [(x-15*k, y-9*k), (x+15*k, y-9*k), (x+8*k, y+3), (x-8*k, y+3)]), GOLD, .5, 5, .6, .4)
        f = np.hypot((X-x)*(1.25+.012*(y-Y)), (Y-y+22*k)*.62)-13*k+(a.n.fbm(X*.12+i*9, Y*.07+i, 3)-.5)*17*k; f = I(f, Y-y+9*k); a.fill(f < 1.4, LAVA, .16, .2); a.fill(f < 0, LAVA, .42+.05*np.clip(-f, 0, 12), .5)
        text(a, 'III'[:i+1], 16, x, y+24*k, GOLD, .8)
    for _ in range(60): x, y = 130+a.n.g[_, 3]*150-75, 8+a.n.g[_, 9]*90; a.fill((np.abs(X-x) < 1) & (np.abs(Y-y) < 1), LAVA, .85, 0)
    return a, 130, 208
def summit(): # 6: the stair of ranks, each step a finer metal
    a = S(260, 225, 8); X, Y = a.X, a.Y; n = a.n.fbm(X*.05, Y*.05, 5)
    for x, t, w in ((52, 52, .62), (212, 40, .6), (132, 6, .72)):
        m = I(np.abs(X-x)-(Y-t)*w+16*(n-.5), Y-212); a.solid(m, ROCK, .46, 22, .85, .1, .4); sn = m+np.clip((Y-t-46)*.9, -90, 99)+22*(a.n.fbm(X*.12, Y*.05, 3)-.5); a.fill((m < 0) & (Y < t+62+34*(a.n.fbm(X*.1+3, Y*0+x, 3)-.5)*2+10*np.sin(X*.4)), ICE, .72+.22*np.sign(x-X+4)*.8+.25*(n-.5), .7)
    T = [R('#2c1008 #6c3414 #b0642c #dc9450 #f8c890 #fff0d8'), WHITE, GOLD, TEAL, ICE, ROSE]
    for i in range(6): # bronze, silver, gold, platinum, diamond, champion
        y = 206-i*17; w = 70-i*8.4; b = box(X, Y, 130, y, w, 9, 1); a.solid(b, T[i], .5, 5, .6, .4, .1); a.fill((np.abs(Y-y+7) < 2) & (np.abs(X-130) < w-1), T[i], .86, .3); a.light(.2*(((X+Y) % 23) < 3), b < -2); a.solid(poly(X, Y, [(130, y-3), (136, y+3), (130, y+8), (124, y+3)]), T[i], .8, 3, .4, .5, 0, 1)
    for x in (104, 156): p = I(np.abs(X-x)-5, 52-Y, Y-112); a.solid(p, WHITE, .6, 5); a.light(-.2*(((X-x) % 3) < 1), p < -1); a.solid(box(X, Y, x, 52, 8, 3), GOLD, .6, 3)
    a.solid(poly(X, Y, [(94, 48), (166, 48), (130, 26)]), GOLD, .52, 6, .6, .4); a.solid(circ(X, Y, 130, 40, 5), RED, .6, 4, .6, .6)
    ar = U(poly(X, Y, [(130, 58), (148, 80), (112, 80)]), box(X, Y, 130, 90, 8, 11)); a.solid(ar, GOLD, .7, 6, .6, .5); 
    for x, s in ((82, -1), (178, 1)): flag(a, x, 78, 26, 15, NAVY if s < 0 else RED, x, 50, s)
    return a, 130, 212
def isles(): # 7: four islands in the sky, one for each gamemode
    a = S(280, 230, 9); X, Y = a.X, a.Y; n = a.n.fbm(X*.08, Y*.08, 4)
    def isle(x, y, w, r):
        d = I((np.hypot((X-x), (Y-y)*.82)-w)+9*(n-.5)+4*np.sin(X*.5)*(Y > y+w*.5), y-Y); a.solid(d, ROCK, .44, 12, .75, .1, .4); a.light(.5*(a.n.fbm(X*.12, Y*.03, 3)-.5), d < -1); t = ((X-x)/(w+3))**2+((Y-y)/(w*.24))**2-1; a.fill(t < .14, INK, 0, 0); a.fill(t < 0, r, .62+.3*(n-.5)-.1*(Y-y)/w*4, .7)
    isle(76, 82, 40, LEAF); isle(206, 74, 40, SKIN); isle(66, 172, 42, TEAL); isle(212, 166, 44, PURP)
    for A1, B1 in (((112, 88), (170, 80)), ((76, 110), (68, 160)), ((206, 104), (212, 152)), ((104, 176), (172, 172))):
        for k in range(12): t = k/11; x, y = A1[0]+(B1[0]-A1[0])*t, A1[1]+(B1[1]-A1[1])*t+10*np.sin(t*np.pi); a.solid(box(X, Y, x, y, 2.4, 2.4), GOLD if k % 2 else WOOD, .6, 2, .4, .2, 0, .9)
    # Classic: two crossed swords and a bolt
    for s in (-1, 1): q = seg(X, Y, 76-s*20, 74, 76+s*17, 28, 2.6, 2); a.solid(q, WHITE, .66, 2.6, .5, .5, 0); a.solid(seg(X, Y, 76-s*22, 60, 76-s*9, 71, 2), GOLD, .6, 2)
    a.solid(poly(X, Y, [(80, 22), (64, 52), (75, 52), (70, 76), (90, 44), (78, 44)]), GOLD, .78, 4, .4, .4)
    # Execution Grounds: a scaffold and a bomb
    a.solid(box(X, Y, 206, 62, 27, 6), WOOD, .5, 3); [a.solid(seg(X, Y, 206+k, 66, 206+k*1.1, 76, 2), WOOD, .4, 2) for k in (-20, 0, 20)]; a.solid(seg(X, Y, 186, 58, 186, 18, 2.4), WOOD, .52, 2.4); a.solid(seg(X, Y, 184, 18, 218, 18, 2.4), WOOD, .56, 2.4); a.solid(seg(X, Y, 186, 30, 198, 18, 1.8), WOOD, .5, 2); a.solid(circ(X, Y, 212, 45, 12), BLACK, .42, 11, .7, .9); a.solid(seg(X, Y, 214, 33, 217, 26, 1.6), WOOD, .6, 1.6); a.fill(circ(X, Y, 218, 24, 4) < 0, FIRE, .9, .2)
    # Davy Back Fight: a ship
    h = I(poly(X, Y, [(36, 144), (100, 144), (90, 166), (46, 166)])); a.solid(h, WOOD, .54, 7, .6, .15, .12); a.light(-.2*((Y % 5) < 1), h < -1); a.solid(box(X, Y, 68, 146, 33, 2.4), GOLD, .6, 2); a.solid(seg(X, Y, 68, 144, 68, 100, 2), WOOD, .5, 2); s = poly(X, Y, [(46, 106), (90, 106), (94, 138), (42, 138)]); a.solid(s, WHITE, .62, 6, .4, .1, .05); a.fill((s < -1) & ((np.floor((X-42)/9) % 2) == 0), RED, a.T, .5); a.solid(circ(X, Y, 68, 121, 7), WHITE, .7, 5); a.fill((np.hypot(np.abs(X-68)-2.6, Y-120)-1.7 < 0), INK, 0, 0); a.fill((np.abs(X-68) < 3) & (np.abs(Y-126.5) < .8), INK, 0, 0); flag(a, 68, 92, 16, 9, BLACK, 0, 8)
    # Devil Fruit Roulette: the wheel
    a.solid(poly(X, Y, [(200, 168), (224, 168), (216, 140), (208, 140)]), WOOD, .5, 4); w = circ(X, Y, 212, 126, 27); a.solid(w, GOLD, .56, 5, .6, .4); an = np.floor((np.arctan2(Y-126, X-212)/6.2832+.5)*12); cs = [RED, NAVY, TEAL, PURP]
    for k in range(4): a.fill((circ(X, Y, 212, 126, 22) < 0) & (an % 4 == k), cs[k], .56-.012*(Y-126), .4)
    a.solid(circ(X, Y, 212, 126, 7), GOLD, .7, 5, .6, .6); a.fill((circ(X, Y, 212, 126, 22) < 0) & (np.abs((np.arctan2(Y-126, X-212)/6.2832+.5)*12-np.round((np.arctan2(Y-126, X-212)/6.2832+.5)*12)) < .05) & (circ(X, Y, 212, 126, 8) > 0), GOLD, .8, 0); a.solid(poly(X, Y, [(206, 94), (218, 94), (212, 104)]), RED, .6, 3)
    return a, 140, 206
def shrine(): # 8: a question carved so large that only one name fits it
    a = S(250, 225, 10); X, Y = a.X, a.Y; n = a.n.fbm(X*.07, Y*.07, 4)
    for x, y, w in ((125, 176, 92), (30, 196, 20), (224, 190, 18)): d = I(np.hypot(X-x, (Y-y)*(1.9 if w > 50 else 1.))-w+10*(n-.5), y-Y); a.solid(d, PURP, .36, 14, .75, .15, .4); t = ((X-x)/(w+3))**2+((Y-y)/(w*.17))**2-1; a.fill(t < .06, INK, 0, 0); a.fill(t < 0, PURP, .7+.3*(n-.5), .7)
    for i in range(4): a.solid(box(X, Y, 125, 178-i*6, 58-i*7, 4), STONE, .6-.02*i, 3, .5, .1, .1)
    for x in (52, 198):
        p = I(np.abs(X-x)-8, 84-Y, Y-172); a.solid(p, STONE, .52, 7, .6, .2, .12); bricks(a, p, 9, 8, .18); a.solid(box(X, Y, x, 82, 12, 4), GOLD, .55, 3); a.solid(box(X, Y, x, 173, 12, 4), GOLD, .5, 3); f = I(np.hypot((X-x)*1.3, (Y-66)*.7)-9+(a.n.at(X*.2, Y*.12)-.5)*10, Y-78); a.fill(f < 1.4, PURP, .3, .2); a.fill(f < 0, ICE, .5+.06*np.clip(-f, 0, 8), .4)
    s = box(X, Y, 125, 100, 45, 62, 12); a.solid(s-4, GOLD, .5, 6, .6, .4); a.solid(s, NAVY, .34, 9, .5, .2, .12, 0); a.light(.35*(a.n.fbm(X*.05+4, Y*.05, 4)-.5), s < -3); a.solid(np.abs(box(X, Y, 125, 100, 37, 54, 9))-1.1, GOLD, .7, 1.4, .3, .2, 0, 0)
    A1 = U(seg(X, Y, 137, 66, 137, 112, 8), I(np.abs(np.hypot(X-120, Y-112)-17)-8, 112-Y), box(X, Y, 131, 63, 22, 7, 2)); a.fill(A1 < 5, INK, 0, 0); a.solid(A1, GOLD, .6, 7, .7, .5); a.light(.2*(((X+Y) % 34) < 6), A1 < -1); a.solid(circ(X, Y, 103, 110, 9), GOLD, .62, 6, .6, .5, .05, 0)
    for x, y in ((97, 58), (153, 142)): text(a, '?', 16, x, y, WIN, .8, None)
    for k in range(4): x = 101+k*16; a.fill((np.abs(X-x) < 6) & (np.abs(Y-150) < 1.2), WIN, .85, 0)
    for x, y, q in ((20, 60, 13), (230, 44, 11), (212, 14, 8), (40, 22, 9)): text(a, '?', 32 if q > 10 else 16, x, y, PURP, .85)
    return a, 125, 200
def gate(): # 9: the last stop
    a = S(360, 290, 11); X, Y = a.X, a.Y; n = a.n.fbm(X*.04, Y*.04, 5)
    m = circ(X, Y, 180, 116, 104); an = a.n.fbm(X*.03+9, Y*.03, 5); a.fill(m < 0, MOON, .8-.0016*((X-140)+(Y-60))+.5*(an-.5), .9)
    for x, y, q in ((112, 70, 15), (246, 62, 19), (236, 168, 13), (128, 180, 17), (92, 122, 9), (264, 118, 8), (180, 30, 11), (150, 40, 6)): c = circ(X, Y, x, y, q); a.light(np.where(c < 0, -.17, 0)+np.where(np.abs(c) < 1.6, .16*np.sign((X-x)+(Y-y)), 0), m < 0)
    # what waits behind the gate: horns, shoulders and two red eyes
    b = U(np.hypot((X-180)/1.0, (Y-126)/1.15)-40, poly(X, Y, [(92, 250), (104, 168), (150, 140), (210, 140), (256, 168), (268, 250)]))+7*(n-.5); a.solid(b, BLACK, .2, 18, .5, .1, .3)
    for s in (-1, 1): d, u, v = tube(X, Y, [(180+s*26, 104), (180+s*62, 92), (180+s*80, 58), (180+s*66, 22)], 12, .8); a.solid(d, BLACK, .3, 9, .7, .3, .1); a.light(-.16*(np.sin(u*60) > .5), d < -1); [a.solid(poly(X, Y, [(180+s*(108+k*0)-s*k*17, 172-k*9), (180+s*(100-k*17), 146-k*10), (180+s*(94-k*17), 172-k*9)]), BLACK, .34, 5) for k in range(3)]
    for s in (-1, 1): e = poly(X, Y, [(180+s*8, 126), (180+s*30, 112), (180+s*27, 128), (180+s*14, 132)]); a.fill(e < 2.4, RED, .4, .3); a.fill(e < 0, FIRE, .62+.05*np.clip(-e, 0, 5), .2)
    for k in range(-4, 5): a.solid(poly(X, Y, [(180+k*6-2.6, 148+abs(k)*-.6), (180+k*6+2.6, 148+abs(k)*-.6), (180+k*6, 157-abs(k))]), BONE, .7, 2, .3, .2, 0, .8)
    for s in (-1, 1): # the pillars
        x = 180+s*112; p = I(np.abs(X-x)-19, 92-Y, Y-262); a.solid(p, ROCK, .36, 12, .7, .2, .14); bricks(a, p, 13, 9, .22); a.solid(box(X, Y, x, 90, 25, 6, 1), GOLD, .5, 4, .6, .4); a.solid(box(X, Y, x, 262, 26, 8, 1), GOLD, .46, 4, .6, .4); a.solid(poly(X, Y, [(x-17, 84), (x, 50), (x+17, 84)]), ROCK, .42, 8, .7, .2, .12); a.solid(circ(X, Y, x, 50, 6), RED, .62, 5, .6, .8)
        for y in (128, 176, 224): a.solid(box(X, Y, x, y, 8, 11, 2), GOLD, .5, 3); a.fill(box(X, Y, x, y, 5.6, 8.4, 1) < 0, FIRE, .6+.03*(Y-y), .4)
    L = I(np.abs(X-180)-94, np.abs(Y-78+.0011*(X-180)**2)-15); a.solid(L, NAVY, .34, 6, .5, .2, .1); a.solid(np.abs(L+3.4)-1.5, GOLD, .7, 2, .4, .3, 0, 0); text(a, 'LAST STOP', 32, 180, 76, WIN, .86, None)
    for k in range(17): a.fill(circ(X, Y, 180+(k-8)*10.6, 60-.0011*((k-8)*10.6)**2, 1.8) < 0, WIN, .97, 0)
    for s in (-1, 1): # two gates standing open
        g = I(poly(X, Y, [(180+s*92, 104), (180+s*92, 260), (180+s*58, 274), (180+s*58, 126)])); bars = (np.abs(((X-180)*s-58) % 8-4) < 1.5) & (g < 0); a.fill(grow(bars, 1) & (g < 2), INK, 0, 0); a.fill(bars, GOLD, .5+.1*np.sin(Y*.1), .4); a.solid(np.abs(g)-1.6, GOLD, .56, 2, .5, .3)
    return a, 180, 268
def palm(k):
    a = S(70, 80, k); X, Y = a.X, a.Y; l = (k % 3-1)*7; d, u, v = tube(X, Y, [(35, 78), (35+l*.4, 52), (35+l, 26)], 4, 2.6); a.solid(d, WOOD, .52, 4, .6, .1, .1); a.light(-.2*(np.sin(u*50) > .3), d < 0)
    for j, an in enumerate((3.5, 5.9, 2.9, 6.5, 4.1, 5.3, 4.7)): c, s = np.cos(an), np.sin(an); d, u, v = tube(X, Y, [(35+l, 26), (35+l+c*14, 24+s*13), (35+l+c*28, 32+s*10)], 5, .6); d = d+1.6*(np.sin(u*34) > .1); a.solid(d, LEAF, .46+.05*j*.5, 4, .6, .15, .05, 1.1)
    for x, y in ((32, 29), (38, 30)): a.solid(circ(X, Y, x+l, y, 3), WOOD, .5, 3)
    return a, 35, 77
def pine(k, r=PINE, snow=0):
    a = S(50, 72, k); X, Y = a.X, a.Y; a.solid(box(X, Y, 25, 66, 3, 6), WOOD, .4, 3)
    for j in range(4): y = 58-j*13; w = 20-j*3.7; d = poly(X, Y, [(25-w, y), (25+w, y), (25, y-23)])+(a.n.at(X*.6, Y*.5)-.5)*5; a.solid(d, r, .42+.05*j, 7, .6, .1, .3, 1.1); snow and a.fill((d < 0) & (Y < y-8+3*np.sin(X)) & (d > -6-j), ICE, .8, .5)
    return a, 25, 71
def oak(k):
    a = S(66, 66, k); X, Y = a.X, a.Y; a.solid(seg(X, Y, 33, 64, 33, 40, 5, 3.4), WOOD, .45, 4); rg = np.random.default_rng(k)
    for x, y, q in sorted([(33+rg.normal(0, 11), 24+rg.normal(0, 6), 9+rg.random()*6) for _ in range(11)], key=lambda p: -p[1]): a.solid(I(circ(X, Y, x, y, q)+(a.n.at(X*.6, Y*.6)-.5)*6, 1-Y), LEAF, .46, 8, .6, .1, .4, 1.1)
    return a, 33, 63
def rock(k, r=ROCK, cap=None):
    a = S(48, 36, k); X, Y = a.X, a.Y; rg = np.random.default_rng(k); P = [(24+np.cos(t)*(15+rg.random()*5), 22+np.sin(t)*(9+rg.random()*4)) for t in np.linspace(0, 6.28, 8)[:-1]]; d = I(poly(X, Y, P), Y-32); a.solid(d, r, .5, 8, .8, .1, .3)
    if cap is not None: a.fill((d < 0) & (Y < 18+3*np.sin(X*.5)), cap, .8, .5)
    return a, 24, 31
def crystal(k, r):
    a = S(44, 56, k); X, Y = a.X, a.Y
    for x, h, l in ((14, 24, -6), (31, 28, 6), (22, 44, 1)): d = poly(X, Y, [(x-5, 54), (x+5, 54), (x+5+l*.7, 60-h), (x+l, 52-h), (x-5+l*.7, 60-h)]); a.solid(d, r, .5, 4, .6, .5); a.light(.22*np.sign(x+l*.4-X), d < -1)
    return a, 22, 53
def lamp(on=1):
    a = S(18, 38, 2); X, Y = a.X, a.Y; a.solid(seg(X, Y, 9, 36, 9, 13, 1.4), BLACK, .55, 2); a.solid(box(X, Y, 9, 36, 4, 1.8), BLACK, .5, 2); a.solid(box(X, Y, 9, 8, 4.6, 5.4, 2), GOLD, .5, 3); a.fill(box(X, Y, 9, 8, 2.8, 3.8, 1) < 0, WIN if on else BLACK, .85 if on else .3, 0); a.solid(poly(X, Y, [(3, 3.4), (15, 3.4), (9, 0)]), GOLD, .6, 2); return a, 9, 36
def boat():
    a = S(60, 60, 5); X, Y = a.X, a.Y; h = poly(X, Y, [(6, 40), (54, 40), (46, 52), (14, 52)]); a.solid(h, WOOD, .55, 5, .6, .1, .1); a.solid(seg(X, Y, 29, 40, 29, 8, 1.5), WOOD, .5, 2); a.solid(poly(X, Y, [(31, 9), (31, 36), (50, 36)]), WHITE, .62, 5, .4, .1, .05); a.solid(poly(X, Y, [(27, 14), (27, 36), (13, 36)]), RED, .55, 5); return a, 30, 50
def bus(): # his bus from the side, two decks, with the headband round it
    out = []
    for lit in (0, 1):
        a = S(74, 60, 6); X, Y = a.X, a.Y; b = box(X, Y, 36, 28, 31, 22, 5); a.solid(b, NAVY, .46, 7, .55, .3, .05); 
        for y in (15, 33):
            for k in range(5 if y < 20 else 4): x = 12+k*11.6; a.solid(box(X, Y, x, y, 4.6, 4.8, 1), GOLD, .55, 1.6, .4, .2, 0, .8); a.fill(box(X, Y, x, y, 3.4, 3.6) < 0, WIN if lit else NAVY, (.66 if lit else .3)+.14*(((X+Y) % 9) < 3), .3)
        a.solid(box(X, Y, 61, 36, 4, 9, 1), GOLD, .55, 2); a.fill(box(X, Y, 61, 36, 2.6, 7.6) < 0, WIN if lit else BLACK, .5, .3)
        m = np.abs(Y-24)-2.6+.0*X; a.solid(I(m, b+.6), WHITE, .74, 2.4, .3, .1, .1, 1.); [a.solid(poly(X, Y, [(5, 23), (-1+k*3, 27+k*6), (3+k*2, 29+k*6)]), WHITE, .7, 2) for k in (0, 1)]
        a.solid(box(X, Y, 36, 47, 32, 2.6, 1), GOLD, .6, 2.4, .5, .4); a.solid(box(X, Y, 36, 5.4, 24, 1.4), GOLD, .62, 1.6)
        for x in (18, 53): a.solid(circ(X, Y, x, 50, 7.4), BLACK, .42, 5, .6, .2); a.solid(circ(X, Y, x, 50, 3), GOLD, .6, 3, .6, .5)
        a.solid(circ(X, Y, 67.5, 42, 3), GOLD, .6, 2); a.fill(circ(X, Y, 67.5, 42, 2) < 0, WIN if lit else ICE, .95, 0)
        s = U(circ(X, Y, 36, 24, 6.6), box(X, Y, 36, 30, 3.8, 2.4)); a.solid(s, GOLD, .64, 5, .6, .4); a.fill(np.hypot(np.abs(X-36)-2.6, Y-25)-1.7 < 0, INK, 0, 0); a.fill((np.abs(Y-20.4) < 1.3) & (np.abs(X-36) < 6), WHITE, .9, 0); a.solid(np.abs(np.hypot(X-36, Y-23)-8.2)-.9+np.maximum(0, Y-23)*5, BLACK, .7, 1, .3, .2, 0, .6)
        out.append((a, 36, 57))
    return out
def signs(): # the stop signs: done, now, locked; and the chained barrier
    out = {}
    for name, rim, face in (('done', GOLD, LEAF), ('now', GOLD, NAVY), ('lock', STONE, BLACK)):
        a = S(40, 58, 3); X, Y = a.X, a.Y; a.solid(seg(X, Y, 20, 54, 20, 30, 2), rim if name != 'lock' else BLACK, .5, 2); a.solid(I(np.hypot((X-20)/9, (Y-54)/3)-1)*3, STONE, .5, 3); a.solid(circ(X, Y, 20, 19, 17), rim, .55, 5, .6, .4); a.solid(circ(X, Y, 20, 19, 13), face, .42 if name == 'lock' else .5, 7, .4, .2, .04, 0); out[name] = (a, 20, 55)
    a = S(66, 44, 4); X, Y = a.X, a.Y
    for x in (6, 60): a.solid(I(np.abs(X-x)-4, 6-Y, Y-40), STONE, .5, 4, .6, .2, .1); a.solid(circ(X, Y, x, 6, 4.6), GOLD, .6, 4, .6, .5)
    for q in (0, 1):
        for k in range(11): t = k/10; x = 8+t*50; y = (12 if q else 30)+(1 if q else -1)*18*t+3*np.sin(t*np.pi); a.solid(np.abs(np.hypot((X-x)/1.35, Y-y)-2.1)-.8, BLACK, .72, 1, .4, .5, 0, .9)
    a.solid(np.abs(np.hypot(X-33, Y-17)-6)-1.6+np.maximum(0, Y-18)*4, STONE, .7, 2); a.solid(box(X, Y, 33, 26, 9, 8, 2), GOLD, .55, 5, .6, .4); a.fill(U(circ(X, Y, 33, 24, 2.2), box(X, Y, 33, 28, 1.1, 3)) < 0, INK, 0, 0); out['gate'] = (a, 33, 40); return out
def build(base, D, STOPS, at, SX, SY, W, H):
    out = 'public/art/journey/'; os.makedirs(out, exist_ok=True); img = base.copy(); rg = np.random.default_rng(12); PUT = []; box_ = []; lamps = []
    def put(t, x, y, flip=0): a, ax, ay = t; im = a.out() if hasattr(a, 'out') else a; im = im.transpose(0) if flip else im; ax = im.width-ax if flip else ax; PUT.append((y, im, int(round(x-ax)), int(round(y-ay))))
    LM = [depot, arch, keep, library, volcano, summit, isles, shrine, gate]; spots = []
    for i, f in enumerate(LM):
        t = f(); a = t[0]; left = SX[i] < 180
        x = {0: 112, 1: 238, 2: 110, 3: 244, 4: 112, 5: 244, 6: 118, 7: 242, 8: 180}[i]; y = SY[i]-(34 if i < 8 else 14); put(t, x, y); spots.append([x, y, a.w, a.h]); box_.append((x-a.w*.44, y-a.h*.8, x+a.w*.44, y+4))
    free = lambda x, y, m=9: 4 < x < W-4 and D[int(min(H-1, y)), int(x)] > 15+m and not any(b[0]-6 < x < b[2]+6 and b[1] < y < b[3]+10 for b in box_)
    Z = {1: lambda k: palm(k), 2: lambda k: oak(k) if k % 4 else rock(k), 3: lambda k: pine(k) if k % 3 else oak(k), 4: lambda k: rock(k) if k % 3 else crystal(k, FIRE), 5: lambda k: pine(k, PINE, 1) if k % 3 else rock(k, ROCK, ICE), 6: lambda k: crystal(k, ROSE), 7: lambda k: crystal(k, PURP)}
    for i in range(0, 8):
        got = []; want = (8, 12, 15, 17, 12, 14, 0, 0)[i]
        for _ in range(900):
            if len(got) >= want: break
            x, y = rg.random()*W, SY[i]+60-rg.random()*230
            if i == 0: y = SY[0]-20-rg.random()*110
            if free(x, y) and (i == 4 or all(D[int(max(0, y-h)), int(np.clip(x+o, 0, W-1))] > 19 for h in (18, 36, 54) for o in (-9, 9))) and all(np.hypot(x-a, (y-b)*1.6) > 21 for a, b in got) and all(np.hypot(x-p[2]-p[1].width/2, (y-p[0])*1.6) > 20 for p in PUT[9:]): got.append((x, y)); put(Z[max(1, i)](int(rg.integers(1, 400))), x, y, int(rg.random() > .5))
    put(boat(), 262, SY[0]+88); put(boat(), 322, SY[0]+52, 1)
    d = 30.; k = 0; end = STOPS[8]-20
    while d < end:
        x, y = at(d); x2, y2 = at(d+4); nx, ny = -(y2-y), x2-x; q = np.hypot(nx, ny); s = 1 if k % 2 else -1; X1, Y1 = x+s*nx/q*21, y+s*ny/q*21; near = min(abs(d-t) for t in STOPS)
        if near > 34 and 6 < X1 < W-6 and not any(b[0]+20 < X1 < b[2]-20 and b[1]+30 < Y1 < b[3]-2 for b in box_): put(lamp(), X1, Y1+4); lamps.append([round(float(X1), 1), round(float(Y1-24), 1), round(float(d), 1)])
        d += 52; k += 1
    # a soft shadow under everything that stands on the ground
    arr = np.array(img).astype(float); Yg, Xg = np.mgrid[0:H, 0:W]
    for y, im, x0, y0 in PUT:
        w = im.width*.36; cx = x0+im.width/2+5; a0, a1, b0, b1 = int(max(0, y-14)), int(min(H, y+12)), int(max(0, cx-w-12)), int(min(W, cx+w+12)); m = np.hypot((Xg[a0:a1, b0:b1]-cx)/w, (Yg[a0:a1, b0:b1]-y+1)/max(4, min(9, w*.2))); arr[a0:a1, b0:b1, :3] *= (1-.42*(m < 1))[..., None]
    img = Image.fromarray(arr.astype(np.uint8))
    for y, im, x0, y0 in sorted(PUT, key=lambda p: p[0]): img.alpha_composite(im, (max(0, x0), max(0, y0)), (max(0, -x0), max(0, -y0))) if x0 < W and y0 < H else None
    img.convert('RGB').save('/tmp/jm/full.png'); img.convert('RGB').save(out+'map.webp', quality=88, method=6, exact=True)
    atlas = {}; parts = {'bus0': bus()[0], 'bus1': bus()[1], **signs()}; x = 0; T = Image.new('RGBA', (360, 64))
    for n, (a, ax, ay) in parts.items(): im = a.out(); T.paste(im, (x, 0)); atlas[n] = [x, 0, im.width, im.height, ax, ay]; x += im.width+1
    T.crop((0, 0, x, 64)).save(out+'parts.webp', lossless=True, quality=100, method=6); T.crop((0, 0, x, 64)).save('/tmp/jm/parts.png')
    m = json.load(open('/tmp/jm/map.json')); m['lamps'] = lamps; m['spots'] = spots; m['atlas'] = atlas; os.makedirs('src/components/ranked/journey', exist_ok=True); json.dump(m, open('src/components/ranked/journey/map.json', 'w'), separators=(',', ':'))
    banner(); banner_wide(); print('lamps', len(lamps), 'things', len(PUT), os.path.getsize(out+'map.webp')//1024, 'KB')
def banner(): # the way in from the lobby: his bus under the moon, with the gate waiting at the end of the road
    W, H = 440, 150; a = S(W, H, 21); X, Y = a.X, a.Y; n = a.n.fbm(X*.018, Y*.018, 6); a.fill(X > -1, R('#04041a #0a0a34 #1c1860 #3c2c94 #6c4cc4 #b48cf4'), .06+.7*sm(.38, .85, n)+.12*(Y/H), 1); rg = np.random.default_rng(3)
    for _ in range(120): x, y = int(rg.random()*W), int(rg.random()*96); m = (np.abs(X-x-.5) < .6+(rg.random() > .88)) & (np.abs(Y-y-.5) < .6) | (np.abs(X-x-.5) < .6) & (np.abs(Y-y-.5) < .6+(rg.random() > .88)); a.fill(m, WHITE, .5+.5*rg.random(), 0)
    im = a.out(); g = gate()[0].out(); g = g.resize((g.width*2//3, g.height*2//3), 0); im.alpha_composite(g, (212, 0), (0, 34, g.width, 34+112))
    b = S(W, H, 22); X, Y = b.X, b.Y; cy = 124+7*np.sin(X*.016+1.2); d = np.abs(Y-cy); b.fill((Y > cy+13) & (Y < cy+22), INK, 0, 0); b.fill((Y > cy+12) & (Y < cy+20), PURP, .16+.14*((X % 11) < 2), .3); pl = (X % 13) < 1.6; b.fill(d < 14, INK, 0, 0); b.fill(d < 12.6, PURP, np.where(pl, .2, .54+.3*(b.n.at(np.floor(X/13)*4.3, X*0+1.)-.5)+.2*(b.n.at(X*.15, Y*.9)-.5)), .6); b.fill((d < 12.6) & (d > 10), GOLD, .6-.16*np.sign(Y-cy), .3); b.fill((d < 1.5) & ((X % 30) < 16), GOLD, .85, .2); im.alpha_composite(b.out())
    bs = bus()[1][0].out(); bs = bs.resize((bs.width*2, bs.height*2), 0); gl = Image.new('RGBA', (W, H)); q = np.zeros((H, W, 4), np.uint8); Yg, Xg = np.mgrid[0:H, 0:W]; u = (Xg-250)/150.; c = (u > 0) & (u < 1) & (np.abs(Yg-106) < 8+24*u); q[c] = (255, 224, 124, 0); q[..., 3] = np.where(c, (90*(1-u)).clip(0, 90), 0).astype(np.uint8); im.alpha_composite(Image.fromarray(q)); im.alpha_composite(bs, (112, 18))
    for x in (20, 86, 300, 372, 430): im.alpha_composite(lamp()[0].out(), (x, 76))
    im.convert('RGB').save('public/art/journey/menu.webp', quality=92, method=6); im.convert('RGB').save('/tmp/jm/menu.png')

def banner_wide(): # the way in from the lobby: his bus under the moon, with the gate waiting at the end of the road
    W, H = 760, 78; a = S(W, H, 21); X, Y = a.X, a.Y; n = a.n.fbm(X*.018, Y*.018, 6); a.fill(X > -1, R('#04041a #0a0a34 #1c1860 #3c2c94 #6c4cc4 #b48cf4'), .06+.7*sm(.38, .85, n)+.12*(Y/H), 1); rg = np.random.default_rng(3)
    for _ in range(260): x, y = int(rg.random()*W), int(rg.random()*56); m = (np.abs(X-x-.5) < .6+(rg.random() > .88)) & (np.abs(Y-y-.5) < .6) | (np.abs(X-x-.5) < .6) & (np.abs(Y-y-.5) < .6+(rg.random() > .88)); a.fill(m, WHITE, .5+.5*rg.random(), 0)
    im = a.out(); g = gate()[0].out(); g = g.resize((g.width*2//5, g.height*2//5), 0); im.alpha_composite(g, (556, 0), (0, 21, g.width, 21+64))
    b = S(W, H, 22); X, Y = b.X, b.Y; cy = 66+2*np.sin(X*.016+1.2); d = np.abs(Y-cy); b.fill((Y > cy+13) & (Y < cy+22), INK, 0, 0); b.fill((Y > cy+12) & (Y < cy+20), PURP, .16+.14*((X % 11) < 2), .3); pl = (X % 13) < 1.6; b.fill(d < 9.6, INK, 0, 0); b.fill(d < 8.4, PURP, np.where(pl, .2, .54+.3*(b.n.at(np.floor(X/13)*4.3, X*0+1.)-.5)+.2*(b.n.at(X*.15, Y*.9)-.5)), .6); b.fill((d < 8.4) & (d > 6.4), GOLD, .6-.16*np.sign(Y-cy), .3); b.fill((d < 1.5) & ((X % 30) < 16), GOLD, .85, .2); im.alpha_composite(b.out())
    bs = bus()[1][0].out(); gl = Image.new('RGBA', (W, H)); q = np.zeros((H, W, 4), np.uint8); Yg, Xg = np.mgrid[0:H, 0:W]; u = (Xg-497)/110.; c = (u > 0) & (u < 1) & (np.abs(Yg-46) < 4+12*u); q[c] = (255, 224, 124, 0); q[..., 3] = np.where(c, (90*(1-u)).clip(0, 90), 0).astype(np.uint8); im.alpha_composite(Image.fromarray(q)); im.alpha_composite(bs, (430, 4))
    for x in (220, 292, 364, 536, 716): im.alpha_composite(lamp()[0].out(), (x, 22))
    im.convert('RGB').save('public/art/journey/menu-wide.webp', quality=92, method=6); im.convert('RGB').save('/tmp/jm/wide.png')
