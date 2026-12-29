"""Everything else the fruits call up: golems, clockwork, dough, doors, crystal, trees and toys."""
from kit import *
RED = R('#24040c #5c0818 #a01428 #dc2c38 #fc6858 #ffb49c #fff0e0'); GOLD = R('#2c1004 #6c300a #b8640e #ec9c20 #ffd050 #fff0a0 #ffffff'); IRON = R('#080a14 #161c2c #2c3850 #4c5c7c #7c90b0 #b8c8dc #f4faff'); STEEL = R('#0c1020 #2c3854 #5c7098 #94acd0 #cce0f4 #ffffff')
RUST = R('#140806 #34160c #6c3014 #a85420 #dc8838 #f4c078 #fff0cc'); WAX = R('#3c3464 #7068a0 #a8a4d0 #d8d4f0 #f8f4ff #ffffff'); SKIN = R('#4c2824 #945848 #d09070 #f4c4a0 #ffe8d0 #ffffff'); WHITE = R('#40486c #808cb4 #b8c4e0 #e4ecf8 #ffffff'); BLUE = R('#04082c #0c1c60 #1c40a8 #3878e4 #74b4ff #c8e8ff')
CYAN = R('#0c1c54 #1c4c9c #3c90d8 #7cd0fc #ccf4ff #ffffff'); FIRE = R('#5c0a08 #b02408 #ec5c0c #ffa020 #ffdc60 #ffffff'); SNOW = R('#24407c #4c80b8 #88bce4 #c4e8fc #f0fcff #ffffff'); PUR = R('#10041c #2c0c50 #581c90 #9040cc #c884f4 #f4d4ff'); LIL = R('#1c1440 #443080 #7c5cc0 #b094ec #dcccff #ffffff')
GAS = R('#140424 #340c5c #641c9c #9c44d8 #cc88f8 #f0ccff #ffffff'); MUD = R('#080c04 #1a2408 #344010 #58681c #8c9c34 #c8d06c #f4f4c0'); GREEN = R('#04140a #0a3018 #145428 #28843c #54bc54 #a0e47c #ecffc4'); BARK = R('#0c0608 #241210 #48281c #744428 #a87040 #d8a468 #f8dcac'); PINK = R('#4c0c34 #942060 #d84890 #ff88b8 #ffc8dc #ffffff')
DOUGH = R('#8c5458 #c89088 #ecc4b4 #fce4d8 #fff6f0 #ffffff'); COOK = R('#2c1206 #68340e #a8641e #dc9840 #f8c878 #ffecbc'); GLASS = R('#183058 #3868a0 #78b0d8 #b8e4f8 #f0fcff #ffffff'); STONE = R('#0a0a18 #1c1c34 #383858 #5c5c80 #8c8cac #c4c4d8 #f4f4ff'); SKY = R('#04041c #0c1450 #1c3c9c #4c84dc #a0d4fc #ffffff'); ROSE = R('#1c0008 #54041c #9c0c30 #d82444 #ff6474 #ffbcbc')
MAW = R('#14020c #3c0818 #7c1428 #c03840 #ec7c70'); TEAL = R('#04181c #0a3c40 #147068 #30ac90 #7ce4bc #dcfff0')
def chop():
    a = S(150, 130, 1); X, Y = a.X, a.Y # a jester's head: a two-horned hat, painted face, one gold tooth
    for s, c in ((-1, RED), (1, BLUE)): t, u, q = tube(X, Y, [(74+s*8, 50), (74+s*34, 14), (74+s*58, 34), (74+s*60, 54)], 22, 3); a.solid(t, c, .5, 16, .7, .3, .06); a.light(-.24*(np.sin(u*24) > .6), t < -1.5); a.solid(circ(X, Y, 74+s*60, 58, 8), GOLD, .52, 6, .7, .7, 0)
    f = smin(8, np.hypot((X-76)*1.04, Y-74)-30, circ(X, Y, 80, 94, 18)); a.solid(f, WHITE, .62, 20, .6, .2, .03); a.fill(I(np.hypot((X-76)*1.04, Y-74)-30, Y-56+.0*X) < 0, RED, .4+.3*np.sin(X*.35), .5); a.solid(seg(X, Y, 48, 57, 104, 57, 4.6), GOLD, .56, 4, .6, .5, .05)
    for x in (72, 94): a.fill(poly(X, Y, [(x-7, 72), (x, 56), (x+7, 72), (x, 90)]) < 0, BLUE, .5, .3); a.fill(np.hypot((X-x)*1.1, Y-72)-5.6 < 0, INK, 0, 0); a.fill(np.hypot((X-x)*1.1, Y-72)-4.4 < 0, FIRE, .75, 0); a.fill(np.hypot(X-x-1, Y-72)-1.8 < 0, INK, 0, 0)
    a.solid(circ(X, Y, 88, 82, 8.4), RED, .56, 7, .7, .9, 0); m = I(np.hypot((X-80)/1.5, Y-91)-13, 92-Y); a.fill((m < 1.4) & (m >= 0), INK, 0, 0); a.fill(m < 0, MAW, .3, .4)
    for i in range(6): a.solid(box(X, Y, 65+i*6.2, 95, 2.8, 3.6, 1), GOLD if i == 4 else WHITE, .68, 2, .4, .3, 0, 0)
    for i in range(9): g = i*.698; a.solid(np.hypot(X-78-np.cos(g)*27, (Y-113-np.sin(g)*6))-7, (WHITE, RED)[i % 2], .56, 6, .5, .2, .05, 1.2)
    a.keep('chop', 'head', 76, 80)
    a = S(130, 70, 2); X, Y = a.X, a.Y; cu = box(X, Y, 18, 36, 14, 16, 3); a.solid(cu, BLUE, .48, 10, .7, .3, .08); a.solid(box(X, Y, 32, 36, 4, 18, 2), GOLD, .54, 4, .6, .5, .05); a.solid(smin(6, np.hypot((X-54)/1.2, Y-36)-16, circ(X, Y, 42, 36, 13)), WHITE, .56, 12, .6, .3, .04)
    for i, (y, L) in enumerate(((20, 40), (35, 52), (50, 40))):
        b = poly(X, Y, [(70, y-4), (70+L, y-1), (70+L+7, y+3), (70, y+4)]); a.solid(b, STEEL, .6, 3.4, .8, .7, 0, 1.4); a.light(.4*(np.abs(Y-y+.6) < .7), b < -1); a.solid(box(X, Y, 69, y, 2, 7, 1), GOLD, .56, 2, .6, .5, 0, 1.2); fg = np.hypot((X-60)/1.5, Y-y)-6; a.solid(fg, WHITE, .62, 5, .6, .3, .02, 1.3)
    a.keep('chop', 'hand', 40, 36)
    a = S(84, 60, 3); X, Y = a.X, a.Y; d = smin(10, box(X, Y, 24, 20, 12, 18, 4), np.hypot((X-46)/1.9, Y-40)-12); t, _, _ = tube(X, Y, [(58, 40), (74, 34), (72, 20)], 9, 3); a.solid(smin(6, d, t), RED, .5, 11, .7, .5, .06); a.solid(circ(X, Y, 72, 17, 6), GOLD, .54, 5, .7, .7, 0); a.solid(box(X, Y, 24, 6, 14, 5, 2), GOLD, .54, 4, .6, .5, .05); a.keep('chop', 'foot', 26, 24)
def spring():
    a = S(80, 130, 4); X, Y = a.X, a.Y
    for back in (1, 0): # a coil, back half first
        for k in range(7):
            y0 = 14+k*15; P = [(12, y0), (40, y0+(-11 if back else 13)), (68, y0+(0 if back else 7))]; t, u, s = tube(X, Y, [(12, y0+(0 if back else 0)), (24, y0+(-7 if back else 9)), (56, y0+(-3 if back else 13)), (68, y0+7)], 6, 6, 60); a.solid(t, IRON if back else STEEL, .3 if back else .56, 5.5, .8, .2 if back else .8, .02)
    a.keep('spring', 'coil', 40, 64); a = S(80, 40, 5); X, Y = a.X, a.Y; a.solid(box(X, Y, 40, 18, 36, 11, 5), RED, .5, 9, .7, .5, .06); a.solid(box(X, Y, 40, 30, 38, 5, 3), IRON, .5, 4, .7, .5, .05); [a.solid(circ(X, Y, x, 17, 3.4), GOLD, .56, 3, .6, .6, 0, 1.2) for x in (14, 40, 66)]; a.keep('spring', 'pad', 40, 18)
def kilo():
    a = S(170, 180, 6); X, Y = a.X, a.Y; h = np.where(Y < 50, ring(X, Y, 85, 34, 20, 7.5), 9); a.solid(h, IRON, .5, 7, .8, .7, .1); a.solid(box(X, Y, 85, 50, 26, 8, 3), IRON, .46, 6, .7, .4, .14)
    d = poly(X, Y, [(52, 56), (118, 56), (158, 164), (12, 164)])-3; a.solid(d, IRON, .46, 16, .8, .4, .22); a.light(-.16*(a.n.at(X*.34, Y*.34) > .74), d < -3); a.light(.14*np.exp(-((X-58-(Y-60)*-.12)/9)**2), d < -8)
    a.solid(np.abs(poly(X, Y, [(56, 70), (114, 70), (140, 150), (30, 150)]))-1.6, GOLD, .5, 2, .6, .5, 0, 1.2)
    for x, y in ((62, 64), (108, 64), (24, 156), (146, 156)): a.solid(circ(X, Y, x, y, 4.4), GOLD, .56, 4, .7, .7, 0)
    w = words('10000', 32, 170, 180, 85, 108); a.fill(grow(w, 2) & ~w, INK, 0, 0); a.fill(w, GOLD, .82-.4*sm(94, 124, Y), .5); w = words('KILOS', 18, 170, 180, 85, 134); a.fill(grow(w) & ~w, INK, 0, 0); a.fill(w, GOLD, .66, .4); a.keep('kilo', 'weight', 85, 100)
    a = S(150, 110, 7); X, Y = a.X, a.Y; a.solid(seg(X, Y, 75, 14, 75, 104, 2.4), BARK, .6, 2.4, .6, .4, .1); d = I(np.hypot((X-75)*.98, Y-74)-64, Y-(66+4*np.cos((X-75)*.29))); an = np.arctan2(Y-10, X-75); st = np.floor((an+.02)*4.6) % 2; a.fill((d < 1.6) & (d >= 0), INK, 0, 0); lit = .56+.3*np.exp(-((X-54)/26)**2-((Y-36)/22)**2)-.24*sm(80, 138, X); a.fill((d < 0) & (st == 0), RED, lit, .7); a.fill((d < 0) & (st == 1), WHITE, lit+.06, .7); a.light(-.2*(np.abs(((an+.02)*4.6) % 1-.02) < .03), d < -1); a.solid(circ(X, Y, 75, 10, 5), GOLD, .56, 4, .7, .7, 0); a.keep('kilo', 'parasol', 75, 98)
def spike():
    for nm, r, L, n, w in (('ball', 18, 13, 26, 60), ('burst', 24, 58, 46, 180)):
        a = S(w, w, 8); X, Y = a.X, a.Y; c = w/2; g = np.random.default_rng(5)
        for lay in range(3):
            for i in range(n//3): t = (i+lay/3)/(n//3)*6.283+g.random()*.12; ll = r+L*(.72+.28*g.random())*(1-.1*(2-lay)); b = 3.4+L*.05; p = poly(X, Y, [(c+np.cos(t+1.57)*b, c+np.sin(t+1.57)*b), (c+np.cos(t)*ll, c+np.sin(t)*ll), (c-np.cos(t+1.57)*b, c-np.sin(t+1.57)*b)]); a.solid(p, LIL, .34+.14*lay, 3, .8, .4, .02, 1.2)
        d = circ(X, Y, c, c, r); a.solid(d, PUR, .5, r*.9, .75, .6, .05); sw = np.sin(np.arctan2(Y-c, X-c)+np.hypot(X-c, Y-c)*.42); a.light(-.2*(sw > .5), d < -2); a.keep('spike', nm, c, c)
def wax():
    a = S(170, 190, 9); X, Y = a.X, a.Y
    for x in (58, 104): a.solid(smin(6, box(X, Y, x, 158, 15, 24, 6), np.hypot((X-x-3)/1.4, Y-178)-9), WAX, .46, 12, .7, .3, .06)
    d = smin(20, np.hypot((X-81)/1.25, Y-92)-42, np.hypot((X-81)/1.1, Y-134)-26); a.solid(d, WAX, .54, 26, .7, .35, .06)
    for i, (x, y, L) in enumerate(((44, 70, 40), (56, 62, 62), (70, 60, 34), (86, 60, 52), (98, 62, 76), (112, 68, 38), (122, 78, 50))): t, _, _ = tube(X, Y, [(x, y), (x+1, y+L*.6), (x, y+L)], 6, 5); t = smin(3, t, circ(X, Y, x, y+L, 6.4)); a.solid(I(t, d-3), WAX, .68, 5, .6, .5, .02, 1.1)
    hd = smin(8, np.hypot((X-88)*1.02, Y-46)-24, box(X, Y, 88, 58, 18, 10, 5)); a.solid(hd, WAX, .6, 17, .7, .4, .05)
    for x in (82, 101): a.fill(np.hypot((X-x)*.8, Y-46+(X-x)*(.4 if x < 90 else -.4))-6 < 0, INK, 0, 0); a.fill(np.hypot((X-x)*.8, Y-47)-3 < 0, FIRE, .8, 0)
    m = box(X, Y, 93, 61, 11, 3.6, 2); a.fill(m < 0, INK, 0, 0); a.fill((m < -1) & (np.sin(X*1.1) > .1), FIRE, .7, 0)
    for i in range(5): t = I(np.hypot((X-88)*.96, Y-44)-26, np.abs(X-68-i*10)-4.4, Y-(30+(i*7) % 13)); a.solid(t, WAX, .76, 4, .5, .4, 0, 0)
    a.solid(seg(X, Y, 86, 24, 88, 10, 2.4, 2), INK, 0, 2, 0, 0, 0); a.keep('wax', 'body', 81, 176)
    a = S(140, 80, 10); X, Y = a.X, a.Y; d = smin(12, seg(X, Y, 20, 38, 66, 42, 17, 15), np.hypot((X-98)/1.1, Y-42)-26); a.solid(d, WAX, .56, 18, .7, .4, .06); [a.light(-.34*(np.abs(Y-28-i*11+(X-110)*.06) < 1) , (d < -2) & (X > 100)) for i in range(3)]; [a.solid(smin(3, seg(X, Y, x, 52, x, 52+L, 4.4), circ(X, Y, x, 52+L, 5)), WAX, .64, 4, .5, .4, 0, 1.1) for x, L in ((34, 14), (52, 20), (78, 12))]; a.keep('wax', 'arm', 20, 38)
    for k in range(4): a = S(44, 64, 11+k); X, Y = a.X, a.Y; w = np.sin(Y*.16+k*1.57)*4*(1-Y/64); d = smin(8, np.hypot((X-22-w*.4), Y-46)-13, seg(X, Y, 22, 44, 22+np.sin(k*1.57)*6, 8, 10, .5))+(a.n.at(X*.2+k*9, Y*.2+k*7)-.5)*4; a.fill(d < 0, FIRE, .5+.5*sm(0, -11, d), .5); a.keep('wax', f'flame{k}', 22, 56)
def snow():
    a = S(130, 110, 20); X, Y = a.X, a.Y; F = np.pi+.3*np.sin(Y*.05)
    for i in range(7): t, u, s = tube(X, Y, [(46, 60), (24, 52+i*5), (4, 44+i*10)], 8, 2); a.solid(t, SNOW, .5+.05*(i % 2), 6, .6, .3, .04, 1.3); a.light(-.2*(np.abs(s) < .16), t < -1)
    d = smin(14, np.hypot((X-68)/1.35, Y-62)-23, np.hypot((X-98), Y-46)-17); a.fur(d, SNOW, F, .6, 18, .36, 5, 8, .55, .6); bk = tube(X, Y, [(108, 44), (122, 46), (124, 57)], 7, 1)[0]; a.solid(bk, GOLDS, .56, 5, .7, .5, .03); a.fill(seg(X, Y, 97, 38, 110, 43, 3, 1) < 0, INK, 0, 0); a.eye(102, 45, 6, CYAN, 0, .2); a.fill(circ(X, Y, 103, 45, 1.8) < 0, INK, 0, 0)
    for i in range(5): t, _, _ = tube(X, Y, [(92, 32), (80-i*3, 22-i*2), (66-i*7, 20+i*3)], 5, 1); a.solid(t, SNOW, .7, 4, .5, .4, 0, 1.2)
    a.keep('snow', 'body', 72, 54)
    for nm, lean in (('up', -1), ('down', 1)):
        a = S(150, 150, 22+lean); X, Y = a.X, a.Y; ox, oy = 128, 126 if lean < 0 else 24
        for lay, (n, L, w, t) in enumerate(((9, 118, 10, .5), (7, 82, 9, .6), (6, 50, 9, .72))):
            for i in range(n): v = i/(n-1); g = (np.pi+.18+v*1.25) if lean < 0 else (np.pi-.18-v*1.25); LL = L*(1-.34*abs(v-.35)); q = tube(X, Y, [(ox, oy), (ox+np.cos(g+.1*lean)*LL*.55, oy+np.sin(g+.1*lean)*LL*.55), (ox+np.cos(g)*LL, oy+np.sin(g)*LL)], w*.6, w*.42); a.solid(q[0], SNOW, t+.06*(i % 2), 5, .6, .3, .04, 1.3); a.light(-.22*(np.abs(q[2]) < .15), q[0] < -1); a.light(-.12*(np.sin(q[1]*60+np.abs(q[2])*5) > .7), q[0] < -1)
        a.solid(circ(X, Y, ox-2, oy, 11), SNOW, .7, 9, .5, .3, .05); a.keep('snow', nm, ox, oy)
    a = S(170, 110, 25); X, Y = a.X, a.Y; g = np.random.default_rng(3)
    for i in range(13): x = 85+(i-6)*11.5; H = 98-abs(i-6)*10+g.random()*12; w = 9+g.random()*4; l = (i-6)*4.4; P = [(x-w, 108), (x+l-w*.4, 108-H*.7), (x+l*1.5, 108-H), (x+l+w*.5, 108-H*.6), (x+w, 108)]; q = poly(X, Y, P); a.fill((q < 1.4) & (q >= 0), INK, 0, 0); a.fill(q < 0, SNOW, np.where(X < x+l*.8, .82, .5)+.12*sm(108, 20, Y)+(a.n.fbm(X*.12, Y*.05)-.5)*.3, .7)
    mo = Y-(92+6*np.sin(X*.07)+(X-85)**2*.0014); a.solid(I(-mo, np.hypot((X-85)/1.05, Y-108)-78), SNOW, .74, 10, .5, .2, .14); a.keep('snow', 'burst', 85, 106)
def bubble():
    for nm, r in (('big', 62), ('mid', 24), ('small', 11)):
        a = S(r*2+6, r*2+6, 26); X, Y = a.X, a.Y; c = r+3; q = np.hypot(X-c, Y-c); an = np.arctan2(Y-c, X-c); film = .5+.5*np.sin(an*2+q/r*5+a.n.fbm(X*.05, Y*.05)*7); edge = (q < r) & ((q > r*.8+film*r*.09) | ((a.T*0+BAY(a)) < .16*sm(r*.2, r*.8, q))); a.fill(edge, PINK, .5+.5*film, .8); a.fill(edge & (film < .4), CYAN, .62+.6*film, .8); a.fill((q < r) & (q > r-1.8), WHITE, .9, 0)
        hl = np.hypot((X-c+r*.42)*np.cos(.7)+(Y-c+r*.46)*np.sin(.7), (-(X-c+r*.42)*np.sin(.7)+(Y-c+r*.46)*np.cos(.7))*2.6)-r*.24; a.fill(hl < 0, WHITE, 1, 0); a.fill(np.hypot(X-c-r*.42, Y-c-r*.46)-r*.09 < 0, WHITE, 1, 0); a.keep('bubble', nm, c, c)
    a = S(300, 220, 27); X, Y = a.X-14, a.Y-36; g = np.random.default_rng(9); crest = lambda x: 0 # a wave of suds, curling over
    t, u, s = tube(X, Y, [(6, 176), (60, 150), (110, 84), (160, 40), (208, 40), (226, 74), (208, 96)], 34, 14); base = smin(20, t, np.hypot((X-66)/1.7, Y-168)-50); base = I(base, Y-176); a.solid(base, TEAL_P, .62, 30, .7, .3, .08); a.light(.18*np.sin(u*38+s*3), base < -3)
    P = [(x, y) for x, y in curve([(4, 150), (54, 116), (98, 52), (150, 12), (212, 14), (242, 54), (232, 96), (206, 112)], 60)]
    for i in range(130): x, y = P[int(g.random()*60)]; x += (g.random()-.5)*22; y += (g.random()-.5)*20; r = 4+g.random()**2*13; d = circ(X, Y, x, y, r); a.solid(d, SUDS if i % 4 else PINK, .74, r, .5, .5, 0, 1.)
    for i in range(40): x = 10+g.random()*140; y = 176-g.random()**2*30; r = 4+g.random()*8; a.solid(I(circ(X, Y, x, y, r), Y-177), SUDS, .74, r, .5, .5, 0, 1.)
    a.keep('bubble', 'wave', 124, 212)
def BAY(a): return np.tile(BAYER, (a.h//4+1, a.w//4+1))[:a.h, :a.w]+.47
def swamp():
    for k in range(2): # hands made of mud and roots, reaching and closed
        a = S(120, 170, 30+k); X, Y = a.X, a.Y; ar, u, s = tube(X, Y, [(52, 170), (46, 130), (58, 84)], 21, 14); a.solid(ar, MUD, .42, 15, .75, .5, .22); a.light(-.22*(np.sin(u*20+s*3+a.n.at(X*.1, Y*.1)*5) > .72), ar < -2)
        for i, (g, L) in enumerate(((-2.5, 44), (-1.98, 60), (-1.55, 66), (-1.1, 58), (-.25, 40))): cv = (.5 if not k else 1.7)*(1 if g > -1.6 else .75); x0, y0 = 58+np.cos(g)*17, 78+np.sin(g)*16; x1, y1 = x0+np.cos(g)*L*.5, y0+np.sin(g)*L*.5; g2 = g+cv; x2, y2 = x1+np.cos(g2)*L*.52, y1+np.sin(g2)*L*.52; t, uu, _ = tube(X, Y, [(x0, y0), (x1, y1), (x2, y2)], 9.5, 4); a.solid(t, MUD, .5, 8, .75, .6, .18); a.light(-.2*(np.abs(uu-.5) < .03), t < -1); a.solid(tube(X, Y, [(x2, y2), (x2+np.cos(g2+.3)*8, y2+np.sin(g2+.3)*8), (x2+np.cos(g2+.6)*15, y2+np.sin(g2+.6)*15)], 4, .5)[0], BONE, .5, 3, .6, .3, .1, 1.2)
        a.solid(np.hypot((X-58)/1.1, Y-82)-19, MUD, .52, 14, .75, .6, .2); [a.solid(smin(3, seg(X, Y, x, y, x, y+L, 3.4), circ(X, Y, x, y+L, 4.2)), MUD, .7, 3, .5, .7, 0, 1.) for x, y, L in ((44, 92, 24), (58, 98, 34), (70, 92, 18))]; a.keep('swamp', ('reach', 'grip')[k], 52, 166)
    a = S(230, 60, 33); X, Y = a.X, a.Y; q = np.hypot((X-115)/3.9, Y-30)+(a.n.fbm(X*.04, Y*.1)-.5)*4; a.fill(q < 28, INK, 0, 0); a.fill(q < 26.5, MUD, .28+.2*np.sin(q*.9+np.arctan2(Y-30, (X-115)/3.9)*2)+(a.n.fbm(X*.08, Y*.2)-.5)*.4+.12*sm(26, 0, q), .8); [a.solid(np.hypot(X-x, (Y-y)*1.4)-r, MUD, .66, r, .6, .9, 0, 1.2) for x, y, r in ((60, 26, 6), (96, 40, 8), (142, 20, 5), (170, 34, 9), (120, 28, 4))]; a.keep('swamp', 'pool', 115, 30)
def munch():
    for nm, f in (('upper', 1), ('lower', -1)):
        a = S(230, 130, 35+f); X, Y0 = a.X, a.Y; Y = Y0 if f > 0 else 130-Y0; ly = -.75*f; g = lambda d, r, *q, **k: a.solid(d, r, *q, **k)
        d = smin(14, np.hypot((X-104)/1.75, (Y-82)*1.0)-60, seg(X, Y, 110, 70, 196, 84, 34, 22)); d = I(d, Y-92); a.solid(d, IRON, .46, 24, .8, .4, .2); ru = a.n.fbm(X*.06, Y*.06, 5); a.fill((d < -3) & (ru > .57), RUST, .3+(ru-.5)*1.7, .8)
        for x in (60, 108, 156): a.solid(I(np.abs(X-x-(Y-60)*.12)-4.4, d+2), IRON, .58, 3.6, .8, .6, .1, 1.2); [a.solid(circ(X, Y, x+(y-60)*.12, y, 3.2), GOLD, .56, 3, .7, .7, 0, 1.1) for y in (40, 62, 82)]
        a.solid(I(np.abs(Y-88)-6, np.abs(X-116)-98), RUST, .5, 5, .7, .5, .14)
        for i in range(9): x = 40+i*21; a.solid(poly(X, Y, [(x-9.5, 92), (x+9.5, 92), (x-1, 122)]), STEEL, .56, 6, .9, .8, .04)
        if f > 0: a.fill(np.hypot((X-158)*.8, Y-54)-13 < 0, INK, 0, 0); a.solid(ring(X, Y, 158, 54, 14, 3), GOLD, .54, 3, .7, .6, .05); a.fill(circ(X, Y, 158, 54, 9.5) < 0, FIRE, .5+.5*sm(9, 1, np.hypot(X-160, Y-55)), .4); a.solid(seg(X, Y, 138, 34, 176, 44, 7, 4), IRON, .56, 6, .8, .6, .1); [a.solid(box(X, Y, x, 22, 8, 16, 2), IRON, .44, 6, .8, .5, .14) for x in (54, 78)]
        else: a.solid(circ(X, Y, 40, 62, 17), GOLD, .5, 7, .8, .6, .08); a.solid(circ(X, Y, 40, 62, 7), IRON, .5, 6, .8, .6, .05)
        a.keep('munch', nm, 104, 92 if f > 0 else 130-92)
def slow():
    a = S(150, 150, 40); X, Y = a.X, a.Y; c = 75; q = np.hypot(X-c, Y-c); an = np.arctan2(Y-c, X-c)
    for i in range(12): g = i*.5236; a.solid(poly(X, Y, [(c+np.cos(g-.13)*58, c+np.sin(g-.13)*58), (c+np.cos(g)*73, c+np.sin(g)*73), (c+np.cos(g+.13)*58, c+np.sin(g+.13)*58)]), GOLD, .5, 5, .8, .6, .05)
    a.solid(q-62, GOLD, .5, 7, .8, .6, .1); a.fill(q < 53, INK, 0, 0); a.fill(q < 51.5, PUR, .3+.36*sm(51, 0, q)+.13*np.sin(an*2+q*.17)+.12*np.sin(an*24)*(q > 44), .8)
    for i in range(12): g = i*.5236-1.57; x, y = c+np.cos(g)*41, c+np.sin(g)*41; a.solid(circ(X, Y, x, y, 5 if i % 3 == 0 else 2.8), GOLD if i % 3 == 0 else WHITE, .6, 3, .7, .6, 0, 1.1)
    a.solid(np.abs(q-30)-1.2, GOLD, .56, 1.6, .5, .4, 0, 0); a.keep('slow', 'clock', c, c)
    for nm, L, w in (('hour', 26, 6), ('minute', 42, 4.4)): a = S(70, 24, 41); X, Y = a.X, a.Y; a.solid(poly(X, Y, [(6, 12), (14, 12-w), (10+L*.7, 12-w*.4), (10+L, 12), (10+L*.7, 12+w*.4), (14, 12+w)]), WHITE, .62, 4, .8, .7, 0); a.solid(circ(X, Y, 10, 12, 6), GOLD, .56, 5, .7, .7, 0); a.keep('slow', nm, 10, 12)
    a = S(130, 100, 42); X, Y = a.X, a.Y; b, u, s = tube(X, Y, [(8, 90), (50, 86), (92, 84), (108, 62)], 6, 12); a.solid(b, LIL, .54, 9, .7, .5, .06); a.light(-.14*(np.sin(u*50) > .6), b < -2); [a.solid(U(seg(X, Y, 110, 56, x, 28, 2.6), circ(X, Y, x, 26, 5)), LIL, .6, 4, .7, .6, 0) for x in (106, 122)]; a.fill(circ(X, Y, 114, 62, 2.2) < 0, INK, 0, 0); q = np.hypot(X-56, Y-48); a.solid(q-38, PUR, .5, 28, .8, .5, .05); sp = np.sin(np.arctan2(Y-48, X-56)-q*.42); a.fill((q < 36) & (sp > .4), PINK, .5+.3*sm(38, 0, q)-(Y-48)*.006, .7); a.light(-.24*(np.abs(sp-.4) < .16), q < 36); a.keep('slow', 'snail', 56, 94)
def biscuit():
    a = S(150, 190, 45); X, Y = a.X, a.Y; dots = lambda m, sd: [a.fill(m & (circ(X, Y, x, y, 1.7) < 0), COOK, .12, 0) for x, y in zip(np.random.default_rng(sd).random(40)*150, np.random.default_rng(sd+1).random(40)*190)]
    for x in (58, 92): lg = smin(5, box(X, Y, x, 156, 13, 26, 5), np.hypot((X-x-5)/1.5, Y-180)-9); a.solid(lg, COOK, .42, 11, .75, .3, .2)
    d = smin(14, box(X, Y, 74, 106, 32, 34, 12), np.hypot((X-74)/1.35, Y-84)-30); a.solid(d, COOK, .5, 20, .8, .35, .2); dots(d < -6, 1)
    pl = np.hypot((X-80)*1.0, Y-98); a.solid(pl-24, COOK, .62, 8, .8, .4, .12); an = np.arctan2(Y-98, X-80); a.solid(np.abs(pl-20+2*np.cos(an*12))-1.4, RED, .56, 2, .6, .5, 0, 0); hr = np.hypot(np.abs(X-80)-5.4, Y-95)-6.6; hr = U(hr, poly(X, Y, [(69, 98), (91, 98), (80, 111)])); a.solid(hr, RED, .56, 5, .7, .7, 0)
    a.solid(box(X, Y, 74, 138, 34, 6, 2), RED, .48, 5, .7, .4, .08); a.solid(circ(X, Y, 76, 138, 8), GOLD, .54, 6, .8, .7, 0)
    for x in (38, 112): a.solid(np.hypot((X-x)/1.1, Y-78)-19, COOK, .58, 13, .8, .4, .16); a.solid(np.abs(np.hypot((X-x)/1.1, Y-78)-14)-1.4, WHITE, .7, 2, .4, .3, 0, 0)
    h = smin(6, np.hypot((X-80)*1.0, Y-46)-24, box(X, Y, 80, 54, 20, 14, 4)); a.solid(h, COOK, .56, 15, .8, .45, .14); v = box(X, Y, 91, 47, 14, 5, 2); a.fill(v < 1.4, INK, 0, 0); a.fill(np.hypot(X-90, Y-47)-3.4 < 0, FIRE, .85, 0); a.fill(np.hypot(X-101, Y-47)-2.6 < 0, FIRE, .85, 0); a.solid(I(np.abs(X-93)-2.4, h+1, 54-Y), COOK, .7, 2, .6, .4, 0, 1.1); [a.fill(circ(X, Y, x, 62, 1.5) < 0, INK, 0, 0) for x in (82, 88, 98)]
    p, u, s = tube(X, Y, [(80, 24), (66, 6), (40, 10), (24, 32)], 9, 3); a.fur(p, RED, np.arctan2(Y-10, X-60)+1.2, .54, 7, .4, 4, 6, .6); a.keep('biscuit', 'knight', 74, 184)
    a = S(170, 60, 46); X, Y = a.X, a.Y; b = poly(X, Y, [(48, 20), (150, 22), (166, 30), (150, 38), (48, 40)]); a.solid(b, WHITE, .56, 9, .95, .8, .03); an = np.floor(((X+Y*1.1)-48)/15) % 2; a.fill((b < -1.6) & (an == 0), RED, .5+.28*np.sign(30-Y)*.6+.2*(np.abs(Y-26) < 2), .5); a.solid(box(X, Y, 44, 30, 5, 17, 3), GOLD, .52, 4, .8, .6, .05); a.solid(box(X, Y, 26, 30, 16, 5, 2), BARK, .5, 4, .7, .4, .1); a.solid(np.hypot((X-30)/1.1, Y-30)-12, COOK, .6, 9, .8, .4, .12); a.keep('biscuit', 'sword', 28, 30)
    a = S(110, 130, 47); X, Y = a.X, a.Y; d = np.hypot((X-54)/.9, Y-64)-(54+2.4*np.cos(np.arctan2(Y-64, X-54)*22)); a.solid(d, COOK, .54, 13, .85, .4, .18); q = np.hypot((X-54)/.9, Y-64); a.solid(np.abs(q-42)-2, WHITE, .7, 2.4, .5, .4, 0, 0); an = np.arctan2(Y-64, X-54); st = (q < 32) & (q < 20+12*np.cos(an*6)); a.fill(st, RED, .6-.3*sm(0, 30, q), .6); a.solid(q-9, GOLD, .56, 7, .8, .7, .04); dots((d < -8) & (q > 34), 7); a.keep('biscuit', 'shield', 54, 64)
def door():
    a = S(130, 190, 50); X, Y = a.X, a.Y; arch = lambda w, top: U(np.hypot(X-65, Y-top-w)-w, box(X, Y, 65, (top+w+186)/2, w, (186-top-w)/2)); o, i = arch(52, 8), arch(39, 21); q = np.hypot((X-65), (Y-100)*.62); an = np.arctan2((Y-100)*.62, X-65); a.fill(i < 1, TEAL, .16+.66*sm(52, 4, q)+.2*np.sin(an*3-q*.32)+(a.n.fbm(X*.05, Y*.05)-.5)*.3, .9); a.light(.3*(np.sin(an*3-q*.32) > .86), i < 0)
    f = I(o, -i); a.solid(f, BARK, .5, 7, .85, .4, .2); a.light(-.2*(np.sin(X*.9+a.n.at(X*.08, Y*.05)*8) > .7), (f < -2) & (Y > 60)); a.solid(np.abs(i-1.4)-1.7, GOLD, .56, 2, .7, .6, 0, 1.2)
    for g in np.linspace(-2.8, -.34, 7): a.solid(circ(X, Y, 65+np.cos(g)*45.5, 60+np.sin(g)*45.5, 4.4), TEAL if int(g*10) % 2 else GOLD, .62, 4, .8, .9, 0)
    a.solid(poly(X, Y, [(65, 0), (76, 12), (65, 24), (54, 12)]), GOLD, .54, 6, .8, .7, .04); a.solid(box(X, Y, 65, 184, 60, 5, 2), STONE, .5, 4, .8, .4, .16); a.keep('door', 'frame', 65, 186)
    a = S(90, 172, 51); X, Y = a.X, a.Y; d = U(np.hypot(X-43, Y-43)-39, box(X, Y, 43, 104, 39, 62)); a.solid(d, GREEN, .46, 7, .7, .3, .12); a.light(-.2*(np.abs((X % 13)-6.5) > 6), d < -2); a.light((a.n.fbm(X*.12, Y*.03)-.5)*.3, d < -2)
    for y in (52, 120, 154): a.solid(I(np.abs(Y-y)-4.6, d+1.5), IRON, .5, 4, .8, .5, .12, 1.2); [a.solid(circ(X, Y, x, y, 2.4), GOLD, .6, 2, .7, .6, 0, 1.) for x in (12, 32, 54, 74)]
    a.solid(np.where(Y > 84, ring(X, Y, 66, 92, 8, 2), 9), GOLD, .56, 2, .8, .7, 0, 1.2); a.solid(circ(X, Y, 66, 84, 5), GOLD, .56, 4, .8, .7, 0); q = np.hypot(X-36, Y-84); a.fill((q < 20) & (np.abs(((q/20*1.8-np.arctan2(Y-84, X-36)/6.283) % 1)-.5) < .12), GREEN, .92, 0); a.keep('door', 'leaf', 4, 166)
def gas():
    a = S(250, 220, 55); X, Y = a.X, a.Y; g = np.random.default_rng(8); B = []
    for i in range(46): t = i*2.4; r = 12*np.sqrt(i); B.append((125+np.cos(t)*r*1.18, 92+np.sin(t)*r*.86, 30-i*.36+g.random()*7))
    for x, y, r in sorted(B, key=lambda q: -np.hypot(q[0]-125, q[1]-92)): d = np.hypot(X-x, Y-y)-r+(a.n.fbm(X*.06+x, Y*.06+y)-.5)*13; k = np.hypot(x-125, y-92)/82; a.solid(d, GAS, .56-.2*k, r*.9, .72, .12, .16, 1.2, 1.)
    for i in range(6): x = 70+i*22; t, u, s = tube(X, Y, [(x, 150), (x+9*np.sin(i), 178), (x-12*np.cos(i*2), 214)], 15, 2); a.solid(t+(a.n.fbm(X*.08, Y*.08)-.5)*8, GAS, .4, 10, .7, .1, .16, 1.2, 1.)
    for x, s in ((92, 1), (160, -1)): e = np.hypot((X-x)*.8, (Y-84)+(X-x)*-.36*s)-20; a.fill(e < 2.5, INK, 0, 0); a.fill(e < 0, GAS, .1, .8); a.fill(np.hypot((X-x-3)*.9, Y-87)-7.5 < 0, FIRE, .5+.5*sm(8, 0, np.hypot(X-x-3, Y-87)), .4)
    a.fill(poly(X, Y, [(126, 100), (117, 116), (135, 116)]) < 0, INK, 0, 0); m = I(np.hypot((X-126)/1.9, Y-122)-25, 118-Y+.0014*(X-126)**2*-8); a.fill(m < 2, INK, 0, 0); a.fill(m < 0, GAS, .06, 0)
    for i in range(9): x = 86+i*10; h = 11-abs(i-4)*.8; a.solid(box(X, Y, x, 124-abs(i-4)*.9, 4.2, h*.62, 1.6), BONE, .66, 3, .7, .3, .04, 1.1); (1 < i < 7) and a.solid(box(X, Y, x+2, 140-abs(i-4)*1.2, 4.2, 5, 1.6), BONE, .56, 3, .7, .3, .04, 1.1)
    a.keep('gas', 'skull', 125, 96)
    for k in range(3): a = S(70, 60, 56+k); X, Y = a.X, a.Y; [a.solid(np.hypot(X-x, Y-y)-r+(a.n.fbm(X*.1, Y*.1)-.5)*9, GAS, .52, r*.9, .7, .1, .14, 1.2, 1.) for x, y, r in ((20, 36, 13), (48, 36, 14), (34+k*3, 24, 15), (34, 40, 14))]; a.keep('gas', f'puff{k}', 35, 32)
def magnet():
    def bits(a, X, Y, k, cx, cy, z=1.):
        x, y = X-cx, Y-cy
        if k == 0: a.solid(poly(X, Y, [(cx-20*z, cy-4*z), (cx+12*z, cy-4*z), (cx+24*z, cy), (cx+12*z, cy+4*z), (cx-20*z, cy+4*z)]), STEEL, .6, 4, .9, .8, .04); a.solid(box(X, Y, cx-20*z, cy, 3*z, 9*z, 1), GOLD, .54, 3, .7, .6, 0)
        if k == 1: an = np.arctan2(y, x); q = np.hypot(x, y); a.solid(I(q-(15+3*np.sign(np.cos(an*8)))*z, 5.5*z-q), IRON, .54, 4, .9, .7, .12)
        if k == 2: a.solid(box(X, Y, cx, cy, 14*z, 11*z, 2), RUST, .5, 6, .8, .4, .3); [a.solid(circ(X, Y, cx+i*9*z, cy+j*6*z, 2.2), IRON, .7, 2, .8, .7, 0, 1.) for i in (-1, 1) for j in (-1, 1)]
        if k == 3: a.solid(U(ring(X, Y, cx-7*z, cy, 6*z, 2.6*z), ring(X, Y, cx+7*z, cy, 6*z, 2.6*z)), STEEL, .54, 3, .9, .7, .06)
        if k == 4: a.solid(U(box(X, Y, cx, cy, 4*z, 20*z, 1), box(X, Y, cx, cy-18*z, 10*z, 4*z, 1), box(X, Y, cx, cy+18*z, 10*z, 4*z, 1)), IRON, .56, 4, .9, .6, .14)
        if k == 5: a.solid(seg(X, Y, cx-22*z, cy, cx+16*z, cy, 7*z, 6*z), IRON, .46, 7, .9, .7, .1); a.solid(box(X, Y, cx+17*z, cy, 4*z, 9*z, 2), IRON, .56, 4, .9, .7, .1)
    for k in range(6): a = S(64, 56, 60+k); bits(a, a.X, a.Y, k, 32, 28); a.keep('magnet', f'bit{k}', 32, 28)
    a = S(250, 180, 66); X, Y = a.X, a.Y; g = np.random.default_rng(4); core = smin(14, seg(X, Y, 20, 92, 110, 92, 40, 34), box(X, Y, 168, 88, 44, 50, 14)); a.solid(core, IRON, .3, 26, .8, .3, .3)
    for i in range(80):
        x, y = 12+g.random()*150, 48+g.random()*88
        if core[int(y), int(x)] < -6: b = S(1, 1) if 0 else None; bits(a, X, Y, int(g.random()*6), x, y, .62+g.random()*.4)
    a.solid(np.where(core < 6, np.abs(X-116)-9, 9), RUST, .5, 6, .9, .5, .2); [a.solid(circ(X, Y, 116, y, 3.6), GOLD, .56, 3, .8, .7, 0) for y in (54, 74, 94, 114, 130)]
    for i in range(4): y = 52+i*25; f = smin(4, box(X, Y, 196-abs(i-1.4)*3, y, 26, 12, 6), box(X, Y, 170, y, 18, 11, 4)); a.solid(f, IRON, .54, 9, .95, .6, .14); a.solid(I(np.abs(X-182)-2.6, f+1.5), RUST, .6, 2.4, .8, .5, .1, 1.); a.solid(circ(X, Y, 212-abs(i-1.4)*3, y-2, 4.4), STEEL, .6, 4, .9, .8, 0, 1.2)
    a.solid(smin(6, seg(X, Y, 136, 118, 176, 142, 15, 12), circ(X, Y, 180, 140, 13)), IRON, .56, 11, .95, .6, .14); a.keep('magnet', 'fist', 120, 92)
def facets(a, d, X, Y, r, ang=.6, base=.56, amp=.36, sc=.05, seed=0):
    """A cut stone: every face catches the light its own way."""
    g = np.random.default_rng(seed); P = [(g.random()*a.w, g.random()*a.h, g.random()) for _ in range(int(a.w*a.h*sc/25))]; D = np.stack([(X-x)**2+(Y-y)**2 for x, y, _ in P]); k = D.argmin(0); q = np.sort(D, 0)[:2]; v = np.array([p[2] for p in P])[k]; e = (np.sqrt(q[1])-np.sqrt(q[0])) < 1.4; a.fill((d < 1.6) & (d >= 0), INK, 0, 0); a.fill(d < 0, r, base+(v-.5)*amp*2-(X*np.cos(ang)+Y*np.sin(ang)-(a.w*np.cos(ang)+a.h*np.sin(ang))/2)/(a.w+a.h)*.7, .35); a.light(.34, (d < -1) & e); a.light(-.2, (d < 0) & (d > -2))
def diamond():
    for k, (w, h) in enumerate(((60, 66), (40, 44), (26, 30))): a = S(w, h, 70+k); X, Y = a.X, a.Y; c = w/2; t = h*.32; P = [(3, t), (c*.55, 3), (w-c*.55, 3), (w-3, t), (c, h-3)]; d = poly(X, Y, P); a.fill((d < 1.6) & (d >= 0), INK, 0, 0); fx = (X-c)/(c-3); top = Y < t; a.fill(d < 0, CYAN, np.where(top, np.where(np.abs(fx) < .4, .92, np.where(fx < 0, .74, .5)), np.where(np.abs(fx)*(h-3-t)/(h-3-np.minimum(Y, h-4)) < .38, .72, np.where(fx < 0, .88, .36))), .25); a.light(.4*(np.abs(Y-t) < .8), d < -1); a.light(.3*(np.abs(np.abs(fx)*(h-3-t)/(h-2.9-np.minimum(Y, h-4))-.38) < .05), (d < -1) & ~top); a.fill(np.hypot((X-c*.62)*1.2, Y-t*.55)-w*.05 < 0, CYAN, 1, 0); a.keep('diamond', f'gem{k}', c, h/2)
    a = S(220, 150, 74); X, Y = a.X, a.Y; d = smin(4, poly(X, Y, [(14, 46), (92, 30), (92, 118), (14, 104)]), box(X, Y, 134, 74, 46, 44, 12)); facets(a, d, X, Y, CYAN, .7, .56, .3, .05, 3); f = [box(X, Y, 172-abs(i-1.4)*4, 42+i*21, 22, 10, 5) for i in range(4)]
    for i, q in enumerate(f): facets(a, q, X, Y, CYAN, .7, .66, .3, .07, 9+i)
    facets(a, smin(3, seg(X, Y, 116, 100, 158, 120, 13, 10), circ(X, Y, 160, 118, 11)), X, Y, CYAN, .7, .7, .3, .07, 20); a.rim(d, CYAN, 1, 2, -.4, -1); a.keep('diamond', 'fist', 96, 74)
    for k in range(3): a = S(60, 170, 77+k); X, Y = a.X, a.Y; w = 15+k*3; l = (k-1)*8; d = poly(X, Y, [(30-w, 168), (30-w*.9+l, 70), (30+l*1.6, 6), (30+w*.8+l, 60), (30+w, 168)]); facets(a, d, X, Y, CYAN, .3, .56, .3, .035, 30+k); a.keep('diamond', f'spire{k}', 30, 168)
def mochi():
    a = S(150, 110, 80); X, Y = a.X, a.Y; d = smin(9, np.hypot((X-70)/1.15, Y-55)-36, *[np.hypot((X-104+abs(i-1.4)*3)/1.35, Y-26-i*18)-10.5 for i in range(4)]); a.solid(d, DOUGH, .58, 26, .72, .4, .03); [a.light(-.3*(np.abs(Y-35.5-i*18+(X-110)*.04) < 1.), (d < -2) & (X > 88)) for i in range(3)]; a.solid(smin(6, seg(X, Y, 60, 84, 96, 88, 12, 9), circ(X, Y, 98, 87, 10)), DOUGH, .64, 9, .7, .4, .02)
    for i in range(4): x, y = 110-abs(i-1.4)*3, 26+i*18; k = np.hypot((X-x)/1.1, Y-y)-9; a.solid(I(k, d+1.5), IRON, .5, 8, .9, .9, 0, 0)
    a.light(.1*np.sin(np.hypot(X-50, Y-40)*.35), d < -4); a.keep('mochi', 'fist', 60, 55)
    a = S(36, 60, 81); X, Y = a.X, a.Y; d = box(X, Y, 18, 30, 11, 23, 9); a.solid(d, DOUGH, .56, 20, .8, .4, .02, 1.6); a.fill((np.abs(X-18) > 11), INK, 0, 0); a.R[np.abs(X-18) > 10.5] = -1; a.keep('mochi', 'seg', 18, 30)
    a = S(170, 90, 82); X, Y = a.X, a.Y; q = np.hypot((X-85)/2.05, Y-44); an = np.arctan2(Y-44, (X-85)/2.05); d = np.abs(q-28)-11; a.solid(d, DOUGH, .56, 11, .85, .5, .04); ic = np.abs(q-28)-7.4-1.8*np.sin(an*9); a.fill((ic < 0) & (Y < 52+3*np.sin(X*.2)), PINK, .62-.012*(Y-20), .5); g = np.random.default_rng(2); [a.fill(seg(X, Y, 85+np.cos(t)*28*2.05*1.0, 44+np.sin(t)*28-2, 85+np.cos(t)*57.4+4*np.cos(k), 42+np.sin(t)*28+4*np.sin(k), 1.4) < 0, (GOLD, CYAN, WHITE)[int(k) % 3], .8, 0) for t, k in zip(np.linspace(-3, -.1, 14), g.random(14)*6)]; a.keep('mochi', 'ring', 85, 44)
def paw():
    pad = lambda X, Y, c, z: [np.hypot((X-c)/1.16, Y-c-10*z)-16*z-2*z*np.cos((X-c)/z*.18)]+[np.hypot((X-c-dx*z)*1.12, Y-c-dy*z)-7.6*z for dx, dy in ((-24, -8), (-9, -22), (9, -22), (24, -8))]
    a = S(150, 150, 85); X, Y = a.X, a.Y; c = 75; q = np.hypot(X-c, Y-c); an = np.arctan2(Y-c, X-c); a.fill(q < 71, INK, 0, 0); a.fill(q < 69.5, RED, .3+.5*sm(68, 20, q)+.15*np.sin(an*3+q*.18+a.n.fbm(X*.05, Y*.05)*5)+.2*sm(62, 69, q), 1.); [a.solid(p, PINK, .66, 9, .7, .6, .02, 2.) for p in pad(X, Y, c, 1.36)]; hl = np.hypot((X-44)*.9+(Y-36)*.5, ((Y-36)*.9-(X-44)*.5)*2.2)-13; a.fill(hl < 0, WHITE, 1, 0); a.keep('paw', 'orb', c, c)
    a = S(230, 230, 86); X, Y = a.X, a.Y; c = 115
    for p in pad(X, Y, c, 2.7): a.fill(p < 3.4, WHITE, 1, 0); a.fill(p < 0, PINK, .74-.5*np.clip(-p/30, 0, 1)+.12*(a.n.fbm(X*.05, Y*.05)-.5), 1.)
    a.keep('paw', 'print', c, c)
    a = S(110, 70, 87); X, Y = a.X, a.Y; a.solid(box(X, Y, 18, 35, 15, 17, 3), IRON, .46, 10, .7, .4, .08); a.solid(np.hypot((X-56)/1.25, Y-35)-24, SKIN, .56, 17, .7, .3, .03); [a.solid(np.hypot((X-80+abs(i-1.5)*3)/1.3, Y-14-i*14)-7.6, SKIN, .6, 6, .7, .3, .02) for i in range(4)]; a.keep('paw', 'palm', 24, 35)
def forest():
    a = S(230, 260, 90); X, Y = a.X, a.Y; g = np.random.default_rng(6)
    for s in (-1, 1):
        for i in range(4): t, _, _ = tube(X, Y, [(115+s*18, 214), (115+s*(44+i*10), 226+i*4), (115+s*(68+i*13), 240+i*5), (115+s*(84+i*9), 258)], 13-i, 2); a.solid(t, BARK, .42, 9, .8, .3, .24)
    for s, P in ((-1, [(108, 130), (80, 96), (46, 86), (24, 60)]), (1, [(122, 126), (152, 92), (182, 84), (206, 54)]), (-1, [(112, 110), (100, 70), (82, 44)]), (1, [(118, 108), (130, 66), (150, 40)])): t, _, _ = tube(X, Y, P, 15, 3); a.solid(t, BARK, .46, 10, .8, .3, .24)
    def leafy(x, y, r, t):
        d = np.hypot(X-x, (Y-y)*1.12)-r+(a.n.fbm(X*.12+x, Y*.12+y)-.5)*16; a.solid(d, GREEN, t, r*.8, .7, .1, 0, 1.4, .9); lf = a.n.at(X*.42+x, Y*.42+y); a.light(np.where(lf > .62, .2, np.where(lf < .34, -.2, 0)), d < -1)
    for x, y, r in ((28, 60, 28), (202, 56, 29), (70, 40, 34), (160, 38, 35), (115, 30, 36)): leafy(x, y, r, .36)
    d, u, s = tube(X, Y, [(118, 250), (108, 200), (120, 150), (113, 96)], 36, 24); d = smin(12, d, np.hypot((X-114)/1.7, Y-246)-28); a.solid(d, BARK, .5, 26, .85, .3, .22); a.light(-.24*(np.sin(s*8+a.n.fbm(X*.04, Y*.03)*13) > .5), d < -3); a.light(.14*(np.sin(s*8+.9+a.n.fbm(X*.04, Y*.03)*13) > .7), d < -3)
    for x, q in ((100, 1), (130, -1)): e = np.hypot((X-x)*.8, Y-146+(X-x)*.36*-q)-11; a.fill(e < 2, INK, 0, 0); a.fill(np.hypot(X-x-2, Y-148)-5 < 0, GREEN, .8+.2*sm(5, 0, np.hypot(X-x-2, Y-148)), 0); a.solid(tube(X, Y, [(x-q*14, 128), (x, 131), (x+q*13, 140)], 6, 4)[0], BARK, .62, 5, .8, .3, .2)
    m = I(np.hypot((X-115)/1.7, Y-186)-19+(a.n.at(X*.2, Y*.2)-.5)*5, 172-Y); a.fill(m < 2, INK, 0, 0); a.fill(m < -2, GREEN, .5*sm(210, 184, Y)+.1, .7); [a.solid(poly(X, Y, [(x-5, 175), (x+5, 175), (x, 175+h)]), BARK, .72, 3, .8, .3, .1, 1.2) for x, h in ((92, 13), (104, 18), (116, 14), (128, 19), (139, 12))]
    for x, y, r in ((52, 70, 24), (92, 62, 27), (138, 60, 28), (178, 68, 25), (115, 82, 18)): leafy(x, y, r, .54)
    for i in range(26): x, y = 16+g.random()*198, 14+g.random()*72; a.solid(U(*[circ(X, Y, x+np.cos(k*1.257)*3.2, y+np.sin(k*1.257)*3.2, 2.6) for k in range(5)]), PINK, .74, 2, .6, .3, 0, .9) if i % 2 else None
    a.keep('forest', 'tree', 115, 252)
    for k in range(2): a = S(150, 130, 92+k); X, Y = a.X, a.Y; t, u, s = tube(X, Y, [(6, 124), (40, 96), (54, 50), (92, 26), (126, 44), (122, 76), (100, 74)] if k == 0 else [(6, 122), (52, 116), (96, 98), (138, 106)], 13, 2); a.solid(t, BARK, .48, 10, .85, .3, .24); a.light(-.2*(np.sin(s*6+u*18) > .6), t < -1.5); [a.solid(np.hypot((X-x)*np.cos(q)+(Y-y)*np.sin(q), (-(X-x)*np.sin(q)+(Y-y)*np.cos(q))*2.3)-9, GREEN, .6, 5, .7, .3, .05) for x, y, q in (((38, 82, -.6), (66, 30, -1.2), (108, 24, .3)) if k == 0 else ((48, 104, -.7), (90, 88, -.5)))]; a.keep('forest', ('root', 'low')[k], 8, 122)
def island():
    a = S(270, 230, 95); X, Y = a.X, a.Y; g = np.random.default_rng(3); under = np.maximum(-(Y-104), Y-(222-np.abs(X-135)**1.34*.235-16*a.n.fbm(X*.05, X*0+3)-10*np.abs(np.sin(X*.09)))); under = np.maximum(under, np.abs(X-135)-124); a.solid(under*.8, RUST, .42, 20, .7, .2, .3); a.light(-.2*(np.sin(X*.22+a.n.fbm(X*.03, Y*.03)*9) > .6), under < -3); a.light(-.14*(np.sin(Y*.24+a.n.fbm(X*.04, Y*.05)*8) > .7), under < -3)
    top = np.hypot((X-135)/4.7, Y-101)-27+4*(a.n.fbm(X*.06, Y*.06)-.5); a.solid(top, GREEN, .56, 7, .6, .2, .2); fr = I(np.abs(X-135)-125, 100-Y, Y-(113+8*np.sin(X*.16)+7*a.n.at(X*.2, X*0))); a.solid(fr, GREEN, .46, 6, .6, .2, .2, 1.3)
    # a ruined keep, a stair, palms and a waterfall over the edge
    for x, w, h in ((106, 17, 60), (142, 24, 44), (170, 13, 72)): b = box(X, Y, x, 92-h/2, w, h/2+6, 1); a.solid(b, STONE, .56, 9, .8, .3, .14); a.light(-.18*((((Y+((X//9) % 2)*0) % 8) < 1) | (((X+((Y//8) % 2)*6) % 12) < 1)), b < -1); [a.solid(box(X, Y, x+i*w*.8, 86-h, 4.2, 5, 0), STONE, .62, 3, .8, .3, .1) for i in (-1, 0, 1)]; a.fill(U(box(X, Y, x, 100-h, 3, 5), circ(X, Y, x, 95-h, 3)) < 0, FIRE, .7, .4)
    dr = U(box(X, Y, 142, 86, 7, 9), circ(X, Y, 142, 77, 7)); a.fill(dr < 1.4, INK, 0, 0)
    for x, l in ((58, -1), (212, 1), (78, 1)): t, u, _ = tube(X, Y, [(x, 100), (x+l*4, 76), (x+l*13, 50)], 4.6, 3); a.solid(t, BARK, .54, 4, .8, .3, .1); a.light(-.2*(np.sin(u*50) > .5), t < -1); [a.solid(tube(X, Y, [(x+l*13, 50), (x+l*13+np.cos(q)*16, 44+np.sin(q)*12), (x+l*13+np.cos(q)*30, 54+np.sin(q)*20)], 4.4, .8)[0], GREEN, .5+.08*(i % 2), 3, .7, .3, .05, 1.2) for i, q in enumerate(np.linspace(-3.3, .2, 7))]
    wf = I(np.abs(X-222+.05*(Y-100))-7-2*np.sin(Y*.2), 98-Y, Y-176); a.fill(wf < 0, CYAN, .66+.24*np.sin(X*1.4+a.n.at(X*.4, Y*.06)*7), .6); a.rim(under, LIL, .8, 2, 0, 1); a.keep('float', 'island', 135, 150)
    for k in range(4): a = S(60, 54, 96+k); X, Y = a.X, a.Y; d = poly(X, Y, [(30+np.cos(t)*(15+9*g.random()), 27+np.sin(t)*(12+9*g.random())) for t in np.linspace(0, 5.6, 8)]); a.solid(d, STONE if k % 2 else RUST, .5, 10, .85, .3, .24); a.keep('float', f'rock{k}', 30, 27)
def hobby():
    a = S(170, 150, 100); X, Y = a.X, a.Y; b = box(X, Y, 85, 92, 62, 50, 3); a.solid(b, RED, .5, 10, .8, .3, .08); st = (np.floor((X-23)/25) % 2 == 0); a.fill((b < -7) & st, BLUE, .5-.16*sm(50, 140, Y)+.12*(X < 85), .7); a.solid(np.abs(box(X, Y, 85, 92, 57, 45))-3, GOLD, .54, 3, .8, .6, .05)
    for x in (30, 140):
        for y in (48, 136): a.solid(circ(X, Y, x, y, 7), GOLD, .56, 6, .8, .7, 0)
    q = np.hypot(X-85, Y-92); a.solid(q-27, WHITE, .66, 6, .6, .3, .03); sr = q-(19+7*np.cos(np.arctan2(Y-92, X-85)*5+1.57)); a.solid(sr, GOLD, .56, 7, .8, .6, .02); a.keep('hobby', 'box', 85, 140)
    a = S(150, 60, 101); X, Y = a.X, a.Y; a.solid(poly(X, Y, [(10, 48), (22, 12), (140, 12), (146, 48)]), RED, .56, 7, .8, .4, .06); a.solid(np.abs(poly(X, Y, [(16, 43), (26, 17), (135, 17), (140, 43)]))-2.4, GOLD, .56, 2.6, .8, .6, 0); a.keep('hobby', 'lid', 12, 48)
    a = S(170, 170, 102); X, Y = a.X, a.Y; F = np.arctan2(Y-90, X-85) # a patched bear with button eyes
    for x in (42, 128): a.fur(circ(X, Y, x, 40, 22), COOK, F, .5, 13, .36, 4, 6, .6); a.fur(circ(X, Y, x, 42, 12), PINK, F, .56, 7, .3, 3, 5, .6, line=0)
    h = np.hypot((X-85)/1.12, Y-86)-54; a.fur(h, COOK, F, .56, 36, .36, 5, 7, .6, .7); pt = poly(X, Y, [(96, 38), (130, 46), (122, 74), (92, 66)]); a.solid(pt, BLUE, .54, 4, .6, .3, .1); [a.fill(seg(X, Y, x, y, x+6*c, y+6*s, 1.) < 0, GOLD, .9, 0) for x, y, c, s in ((100, 34, 0, 1.4), (112, 37, 0, 1.4), (124, 40, 0, 1.4), (128, 54, 1.4, 0), (124, 66, 1.4, 0), (96, 64, 0, 1.4), (108, 67, 0, 1.4), (90, 46, 1.4, 0), (89, 57, 1.4, 0))]
    a.fur(np.hypot((X-85)/1.25, Y-108)-22, R('#6c4424 #b88450 #ecc890 #fff4d8 #ffffff'), F, .66, 14, .3, 3, 6, .6, line=1.2)
    for x, c in ((60, INK), (108, RED)): a.solid(circ(X, Y, x, 82, 11), RED if x > 80 else BLUE, .5, 7, .8, .8, 0); [a.fill(circ(X, Y, x+i*3.4, 82+j*3.4, 1.7) < 0, INK, 0, 0) for i in (-1, 1) for j in (-1, 1)]
    a.solid(np.hypot((X-85)/1.4, Y-97)-7, INK, 0, 5, 0, 0, 0); a.fill(np.hypot(X-81, Y-95)-2 < 0, WHITE, 1, 0); m = I(np.abs(np.hypot(X-85, Y-100)-19)-1.8, 106-Y); a.fill(m < 0, INK, 0, 0); [a.solid(poly(X, Y, [(x-4, 114), (x+4, 114), (x, 123)]), WHITE, .8, 2, .4, .2, 0, 1.1) for x in (72, 80, 90, 98)]; a.keep('hobby', 'bear', 85, 134)
    a = S(90, 80, 103); X, Y = a.X, a.Y; a.solid(U(ring(X, Y, 24, 24, 13, 6), ring(X, Y, 24, 54, 13, 6), box(X, Y, 48, 39, 22, 5, 1), box(X, Y, 70, 47, 4, 9, 1), box(X, Y, 60, 46, 3, 7, 1)), GOLD, .54, 5, .9, .7, .06); a.keep('hobby', 'key', 76, 39)
    for k in range(6):
        a = S(44, 50, 104+k); X, Y = a.X, a.Y
        if k == 0: a.solid(box(X, Y, 22, 25, 15, 15, 2), GOLD, .56, 6, .8, .4, .04); w = words('A', 24, 44, 50, 22, 24); a.fill(w, RED, .5, 0)
        if k == 1: d = circ(X, Y, 22, 25, 17); a.solid(d, RED, .56, 14, .8, .7, 0); a.fill((d < -1) & (np.abs(Y-25+(X-22)**2*.012) < 5), WHITE, .85-.01*X, .4)
        if k == 2: an = np.arctan2(Y-25, X-22)+1.57; a.solid(np.hypot(X-22, Y-25)-(13+6*np.cos(an*5)), GOLD, .6, 8, .8, .6, 0)
        if k == 3: a.solid(box(X, Y, 22, 32, 9, 14, 3), RED, .5, 7, .8, .4, 0); a.solid(circ(X, Y, 22, 17, 7), SKIN, .6, 6, .7, .3, 0); a.solid(box(X, Y, 22, 7, 7, 6, 2), INK, .5, 4, 0, 0, 0); a.fill(np.abs(Y-10) + 0*X < 1, INK, 0, 0) if 0 else None; [a.fill(circ(X, Y, 22, y, 1.4) < 0, GOLD, .9, 0) for y in (27, 33, 39)]
        if k == 4: d = np.hypot((X-22)*1.05, Y-28)-16; a.solid(d, CYAN, .5, 13, .8, .7, 0); a.fill((d < -1) & (np.sin(X*.5) > .5) & (Y > 26), PINK, .7, 0); a.solid(poly(X, Y, [(15, 12), (29, 12), (22, 2)]), GOLD, .6, 4, .8, .5, 0)
        if k == 5: a.solid(np.hypot((X-24)/1.3, Y-30)-10, GOLD, .6, 8, .8, .4, .02); a.solid(circ(X, Y, 32, 18, 8), GOLD, .62, 7, .8, .4, 0); a.solid(seg(X, Y, 38, 19, 43, 20, 3, 2), FIRE, .5, 2, .8, .4, 0); a.fill(circ(X, Y, 33, 16, 1.5) < 0, INK, 0, 0)
        a.keep('hobby', f'toy{k}', 22, 25)
def thorn():
    a = S(40, 52, 110); X, Y = a.X, a.Y; d = np.abs(Y-28)-9; d = np.maximum(d, np.abs(X-20)-13); [a.solid(poly(X, Y, P), BONE, .58, 4, .8, .4, .04, 1.3) for P in ([(12, 21), (24, 21), (26, 4)], [(16, 35), (28, 35), (14, 50)])]; a.fill((np.abs(Y-28) < 10.6) & (np.abs(X-20) < 13), INK, 0, 0); a.fill((np.abs(Y-28) < 9) & (np.abs(X-20) < 13), GREEN, .5-.036*(Y-28)+(a.n.fbm(X*.2, Y*.1)-.5)*.4+.18*(np.abs(Y-23) < 1.4), .7); a.keep('thorn', 'seg', 20, 28)
    a = S(190, 190, 111); X, Y = a.X, a.Y; c = 95; a0 = np.arctan2(Y-c, X-c); [a.solid(np.hypot((X-c-np.cos(t)*62)*np.cos(t)+(Y-c-np.sin(t)*62)*np.sin(t), (-(X-c-np.cos(t)*62)*np.sin(t)+(Y-c-np.sin(t)*62)*np.cos(t))*1.9)-32, GREEN, .46, 11, .8, .3, .12) for t in np.arange(5)*1.257+.4]
    for lay, (r, n, w, t) in enumerate(((52, 7, 31, .34), (42, 6, 27, .44), (31, 5, 22, .52), (20, 4, 17, .6), (10, 3, 13, .68))):
        for i in range(n): g = i/n*6.283+lay*.55; x, y = c+np.cos(g)*r, c+np.sin(g)*r*.94; d = np.hypot(X-x, Y-y)-w+2.4*np.sin(np.arctan2(Y-y, X-x)*4+i); a.solid(d, ROSE, t+.05*(i % 2), 11, .85, .3, .04); a.light(-.2*sm(w*1.0, 0, np.hypot(X-c, Y-c)*.0+np.hypot(X-x+np.cos(g)*w*.7, Y-y+np.sin(g)*w*.7)), d < -1)
    q = np.hypot(X-c, Y-c); a.fill((q < 11) & (np.sin(a0+q*.9) > .2), ROSE, .16, .4); a.keep('thorn', 'rose', c, c)
    a = S(70, 90, 112); X, Y = a.X, a.Y; [a.solid(np.hypot((X-35+s*13)*1.3, (Y-56)*.8)-18, GREEN, .5, 9, .8, .3, .08) for s in (-1, 1)]; d = smin(6, np.hypot((X-35)*1.12, Y-44)-21, poly(X, Y, [(22, 30), (48, 30), (35, 4)])); a.solid(d, ROSE, .5, 15, .85, .4, .04); a.light(-.3*(np.sin((X-35)*.26+(Y-40)*.13) > .7), d < -2); a.keep('thorn', 'bud', 35, 60)
def buddha():
    a = S(250, 280, 115); X, Y = a.X, a.Y; c = 125
    for i in range(24): g = i/24*6.283; L = 118 if i % 2 else 104; a.solid(poly(X, Y, [(c+np.cos(g-.07)*78, 100+np.sin(g-.07)*78), (c+np.cos(g)*L, 100+np.sin(g)*L), (c+np.cos(g+.07)*78, 100+np.sin(g+.07)*78)]), GOLD, .46, 5, .8, .5, .05, 1.3)
    q = np.hypot(X-c, Y-100); a.solid(I(q-82, 66-q), GOLD, .5, 7, .8, .6, .1); a.light(-.2*(np.sin(np.arctan2(Y-100, X-c)*36) > .5), (q > 70) & (q < 78)); a.solid(np.abs(q-62)-1.6, GOLD, .56, 2, .7, .5, 0, 1.2)
    d = smin(18, np.hypot((X-c)/1.9, Y-220)-52, np.hypot((X-c+62)/1.1, Y-190)-28, np.hypot((X-c-62)/1.1, Y-190)-28); d = I(d, Y-274); a.solid(d, GOLD, .48, 34, .85, .4, .04)
    ro = I(d, poly(X, Y, [(40, 176), (112, 158), (196, 250), (180, 280), (30, 280)])); a.solid(ro, RUST, .5, 10, .85, .4, .06); [a.light(-.24*(np.abs(tube(X, Y, [(50+i*20, 172), (86+i*17, 214), (112+i*20, 276)], .2, .2)[0]) < 1.6), ro < -2) for i in range(5)]; a.solid(I(np.abs(poly(X, Y, [(40, 176), (112, 158), (196, 250), (180, 280), (30, 280)]))-3, d+2), GOLD, .6, 3, .8, .6, 0, 1.2)
    a.solid(smin(8, box(X, Y, c, 160, 21, 18, 6), np.hypot((X-c)/1.3, Y-150)-19), GOLD, .4, 13, .8, .3, .02); [a.solid(np.hypot((X-c-s*42)*1.5, Y-112)-19-5*(Y > 112), GOLD, .5, 9, .8, .5, .02) for s in (-1, 1)]
    h = smin(12, np.hypot((X-c)*1.04, Y-100)-41, np.hypot((X-c)*1.06, Y-122)-33); a.solid(h, GOLD, .56, 32, .85, .5, .01)
    hair = I(np.hypot((X-c)*1.0, Y-94)-46, Y-88-.0*X-6*np.cos((X-c)*.07)); [a.solid(circ(X, Y, x, y, 7.2), IRON, .4, 6, .9, .6, 0, 1.2) for y in range(46, 94, 10) for x in np.arange(c-45, c+46, 11)+(((y-46)//10) % 2)*5.5 if np.hypot(x-c, y-94) < 45 and y < 88-6*np.cos((x-c)*.07)+4*0 and (abs(x-c) > 30 or y < 82)]; [a.solid(circ(X, Y, c+dx, 42+dy, 7.4), IRON, .46, 6, .9, .6, 0, 1.2) for dx, dy in ((-11, 2), (0, 3), (11, 2), (-5.5, -6), (5.5, -6), (0, -14))]
    a.solid(circ(X, Y, c, 92, 4.6), RED, .6, 4, .8, .9, 0)
    for s in (-1, 1): b = np.abs(np.hypot((X-c-s*17)/1.2, Y-110)-13)-1.7; a.fill(I(b, Y-104) < 0, INK, 0, 0); e = I(np.hypot((X-c-s*17)/1.6, Y-104)-9, 105-Y); a.fill(e < 1.4, INK, 0, 0); a.fill(I(e+1, 108-Y) < 0, FIRE, .9, 0)
    a.solid(smin(4, seg(X, Y, c, 100, c, 119, 3.6, 5), np.hypot((X-c)/1.5, Y-120)-5), GOLD, .66, 5, .9, .5, 0, 0); a.light(-.35*(np.abs(X-c) < 8)*(np.abs(Y-125.5) < 1)); mo = np.hypot((X-c)/2.2, Y-134)-5.4; a.solid(mo, RUST, .56, 4, .8, .5, 0, 1.2); a.light(-.4*(np.abs(Y-134+.012*(X-c)**2-1) < .8), mo < 0); a.rim(h, FIRE, .95, 1.6, 1, .2); a.keep('buddha', 'bust', c, 272)
    a = S(210, 190, 117); X, Y = a.X, a.Y; ar = seg(X, Y, -20, 100, 60, 98, 38, 32); a.solid(ar, GOLD, .46, 26, .85, .4, .02); a.solid(I(np.abs(X-46)-8, ar-3), RUST, .54, 6, .9, .6, .06); [a.solid(circ(X, Y, 46, y, 4.4), CYAN, .6, 4, .8, .9, 0) for y in (74, 98, 122)]
    for i in range(4): f, _, _ = tube(X, Y, [(118, 58+i*24), (156, 48+i*28), (194-abs(i-1.4)*9, 42+i*31)], 14.5, 11); a.solid(f, GOLD, .56, 11, .9, .5, .01); [a.light(-.3*(np.abs(X-x+(Y-50-i*28)*.1) < 1.1), f < -2) for x in (150, 172)]
    p = smin(12, box(X, Y, 96, 96, 34, 44, 18), np.hypot(X-88, Y-122)-32); a.solid(p, GOLD, .58, 26, .85, .4, .01); t, _, _ = tube(X, Y, [(80, 128), (100, 158), (138, 172)], 18, 11); a.solid(t, GOLD, .62, 14, .9, .5, .01); q = np.hypot(X-100, Y-94); a.solid(np.abs(q-19)-2, RUST, .56, 2, .7, .6, 0, 0); sp = np.hypot(X-100, Y-94)-(9+5*np.cos(np.arctan2(Y-94, X-100)*8)); a.solid(sp, RUST, .6, 4, .7, .6, 0, 0); a.keep('buddha', 'palm', 100, 96)
def homie():
    def face(a, X, Y, cx, cy, z, tint, glow_):
        for s in (-1, 1): e = np.hypot((X-cx-s*17*z)*.94, Y-cy+4*z)-11*z; e = I(e, -(Y-cy+13*z)+s*(X-cx-s*17*z)*-.5); a.fill(e < 2, INK, 0, 0); a.fill(e < 0, WHITE, .92, 0); a.fill(np.hypot(X-cx-s*15*z-1.5*z, Y-cy+2*z)-5*z < 0, glow_, .5, 0); a.fill(np.hypot(X-cx-s*15*z-1.5*z, Y-cy+2*z)-2.4*z < 0, INK, 0, 0); a.solid(tube(X, Y, [(cx+s*31*z, cy-20*z), (cx+s*18*z, cy-14*z), (cx+s*6*z, cy-7*z)], 5*z, 2.4*z)[0], tint, .3, 4, .8, .4, 0)
        m = I(np.hypot((X-cx)/1.45, Y-cy-14*z)-20*z, cy+11*z-Y-.006/z*(X-cx)**2+1); a.fill(m < 2, INK, 0, 0); a.fill(m < 0, MAW, .3+.4*sm(cy+14*z, cy+34*z, Y), .6); t = np.hypot((X-cx)/1.4, Y-cy-32*z)-9*z; a.solid(I(t, m+1), R('#7c1430 #c84060 #ff8c98 #ffc8c4'), .6, 6, .6, .6, 0, 0)
        for i in range(7): x = cx+(i-3)*7.6*z; h = (9-abs(i-3))*z; a.solid(poly(X, Y, [(x-3.8*z, cy+9*z-.006/z*(x-cx)**2), (x+3.8*z, cy+9*z-.006/z*(x-cx)**2), (x, cy+10*z+h)]), BONE, .7, 2.4, .7, .3, 0, 1.1)
    a = S(220, 220, 120); X, Y = a.X, a.Y; c = 110; q = np.hypot(X-c, Y-c); an = np.arctan2(Y-c, X-c)
    for lay, (r, n, t) in enumerate(((104, 13, .26), (90, 15, .44), (77, 17, .64))):
        for i in range(n): g = i/n*6.283+lay*.3; p, u, s = tube(X, Y, [(c+np.cos(g)*50, c+np.sin(g)*50), (c+np.cos(g+.1)*r*.8, c+np.sin(g+.1)*r*.8), (c+np.cos(g+.34)*r, c+np.sin(g+.34)*r)], 13, .8); a.solid(p, FIRE, t, 9, .6, .2, .05, 1.4 if lay == 0 else 0)
    a.solid(q-56, FIRE, .66, 34, .6, .3, .1); a.light(.12*np.sin(an*4+q*.2+a.n.fbm(X*.05, Y*.05)*6), q < 53); face(a, X, Y, c, c-2, 1.12, RUST, FIRE); a.keep('homie', 'sun', c, c)
    a = S(240, 180, 121); X, Y = a.X, a.Y; g = np.random.default_rng(12)
    for x, y, r in ((46, 110, 34), (196, 108, 36), (78, 66, 40), (164, 62, 42), (120, 50, 44), (120, 104, 58), (84, 126, 34), (158, 128, 34)): d = np.hypot(X-x, Y-y)-r+(a.n.fbm(X*.07+x, Y*.07)-.5)*9; a.solid(d, STORMY, .6-.0022*(y-40), r*.8, .7, .25, .1, 1.5, 1.)
    face(a, X, Y, 122, 92, 1.2, STORMY, GOLD); a.solid(poly(X, Y, [(38, 128), (58, 124), (48, 142), (62, 140), (34, 172), (42, 150), (28, 152)]), GOLD, .62, 5, .8, .6, 0); a.solid(poly(X, Y, [(190, 128), (210, 128), (200, 144), (214, 144), (190, 176), (196, 154), (182, 154)]), GOLD, .62, 5, .8, .6, 0); a.keep('homie', 'cloud', 120, 96)
    a = S(50, 60, 122); X, Y = a.X, a.Y; d = smin(8, circ(X, Y, 24, 36, 15), seg(X, Y, 26, 28, 32, 6, 9, 1)); a.solid(d, PINK, .66, 13, .7, .5, .04); [a.fill(np.hypot((X-x)*1.3, Y-35)-3.4 < 0, INK, 0, 0) for x in (19, 30)]; a.fill(np.hypot(X-24.5, Y-43)-2.6 < 0, INK, 0, 0); a.keep('homie', 'soul', 24, 34)
def age():
    a = S(170, 230, 125); X, Y = a.X, a.Y; c = 85
    for x in (22, 148): pl = tube(X, Y, [(x, 30), (x+(4 if x < c else -4), 115), (x, 200)], 7, 7)[0]; a.solid(pl, GOLD, .5, 6, .85, .6, .05); [a.solid(np.hypot((X-x)*.8, Y-y)-7, GOLD, .56, 5, .85, .6, 0) for y in (60, 115, 170)]
    prof = 7+48*np.sin(np.clip(np.abs(Y-115)/82, 0, 1)*np.pi*.62)**1.05; g = np.maximum(np.abs(X-c)-prof, np.abs(Y-115)-84); a.fill((g < 1.8) & (g >= 0), INK, 0, 0); a.fill(g < 0, GLASS, .3+.3*sm(-14, 0, g)+.1*np.sin(X*.1), .6)
    su = I(g+5, 78-Y+.0*X-4*np.cos((X-c)*.08)*-1, Y-115); a.fill(su < 0, PINK, .62-.004*(X-60)+(a.n.at(X*.9, Y*.9)-.5)*.3, .8); sl = I(g+5, (164+np.abs(X-c)*.52)-Y); a.fill(sl < 0, PINK, .66-.004*(X-60)+(a.n.at(X*.9, Y*.9)-.5)*.3, .8); a.fill(I(np.abs(X-c)-1.4, 112-Y, Y-176) < 0, PINK, .9, .4); a.light(.5*(np.abs(X-c+prof*.62) < 3.4)*(np.abs(Y-115) > 24), g < -3); a.light(.3*(np.abs(X-c-prof*.74) < 1.4), g < -3)
    for y, s in ((22, 1), (208, -1)):
        a.solid(box(X, Y, c, y, 78, 10, 4), GOLD, .5, 8, .85, .6, .08); a.solid(box(X, Y, c, y-s*12, 60, 6, 3), GOLD, .56, 5, .85, .6, .05); [a.solid(circ(X, Y, c+i*24, y, 5), PINK if i % 2 else CYAN, .6, 5, .8, .9, 0, 1.3) for i in range(-2, 3)]
    a.keep('age', 'glass', c, 115)
    a = S(170, 170, 126); X, Y = a.X, a.Y; c = 85; q = np.hypot(X-c, Y-c); an = np.arctan2(Y-c, X-c); a.solid(I(q-80, 70-q), GOLD, .52, 5, .85, .6, .06); a.solid(np.abs(q-56)-1.6, GOLD, .56, 2, .8, .5, 0, 1.2)
    for i in range(12): g = i*.5236; x, y = c+np.cos(g)*63, c+np.sin(g)*63; a.solid(poly(X, Y, [(x+np.cos(g)*6, y+np.sin(g)*6), (x-np.sin(g)*4, y+np.cos(g)*4), (x-np.cos(g)*6, y-np.sin(g)*6), (x+np.sin(g)*4, y-np.cos(g)*4)]), PINK if i % 3 else WHITE, .66, 3, .8, .7, 0, 1.2)
    a.keep('age', 'dial', c, c)
    a = S(100, 120, 127); X, Y = a.X, a.Y; d = smin(6, tube(X, Y, [(50, 118), (48, 60), (52, 30), (70, 14), (86, 26), (82, 42)], 6, 5)[0]); a.solid(d, BARK, .54, 5, .9, .4, .16); [a.solid(I(np.abs(Y-y)-3.4, d-1), GOLD, .56, 3, .8, .6, 0) for y in (54, 62)]; a.keep('age', 'cane', 50, 116)
SUDS = R('#8c78b8 #c0b0e0 #e4dcf8 #f8f4ff #ffffff #ffffff'); GOLDS = R('#6c300a #c87414 #fcb030 #ffe484 #ffffff'); TEAL_P = R('#5c1c58 #a84898 #e884cc #ffc0e8 #fff0fc #ffffff'); STORMY = R('#1c2048 #3c4880 #6c80b8 #a4b8e0 #dce8fc #ffffff')
if __name__ == '__main__':
    L = [chop, spring, kilo, spike, wax, snow, bubble, swamp, munch, slow, biscuit, door, gas, magnet, diamond, mochi, paw, forest, island, hobby, thorn, buddha, homie, age]
    pick = sys.argv[1:]; [f() for f in L if not pick or f.__name__ in pick]; write(); K = list(SHEETS); h = (len(K)+1)//2; proof('/tmp/mv/t1.png', K[:h]); K[h:] and proof('/tmp/mv/t2.png', K[h:])
