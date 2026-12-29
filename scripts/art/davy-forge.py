"""The Forge under the volcano, where pirates are melted into better ones, and the quartermaster's pack shop. python3 scripts/art/davy-forge.py"""
import sys, importlib.util; sys.path.insert(0, 'scripts/art'); from journey_kit import *
K = importlib.util.module_from_spec(sp := importlib.util.spec_from_file_location('ranks', 'scripts/art/ranks.py')); sp.loader.exec_module(K)
D = importlib.util.module_from_spec(sp := importlib.util.spec_from_file_location('deep', 'scripts/art/davy-deep.py')); sp.loader.exec_module(D)
OUT = 'public/art/deck/'; rng = np.random.default_rng(3); GOLD = D.GOLD; INKR = INK
ROCK = R('#07040c #140c1a #24162a #3a2438 #563644 #7c5054 #ac7864 #e4b48c'); LAVA = R('#1c0406 #5c0c08 #a82808 #ec5c10 #ffa028 #ffdc5c #fff8c4 #ffffff'); IRON = R('#06060e #12131f #222636 #363e52 #525e74 #7c8ca0 #b0c0cc #f0f8ff'); CLOTH = K.RED
WOOD = R('#140808 #2e140e #54281a #804628 #b06c38 #dca058 #f8d490'); BRICK = R('#0c0810 #1e1420 #342232 #503444 #704c54 #987068 #c8a084')
def glow(a, x, y, r, k): a.light(k*np.exp(-(np.hypot(a.X-x, (a.Y-y)*1.1)/r)**1.6))
def cave(w=560, h=480):
    a = S(w, h, 41); X, Y, n = a.X, a.Y, a.n; cx = w/2; q = n.fbm(X*.02, Y*.02, 5); a.fill(True, ROCK, .3+(q-.5)*.5+.1*np.sin(Y*.09+q*14)); cr = np.abs(n.fbm(X*.018+9, Y*.024, 4)-.5); a.light(np.where(cr < .012, -.2, 0))
    # the shaft open to a red sky, and rivers of fire coming down both walls
    m = np.hypot((X-cx)/1.5, Y+8)-88-14*(n.fbm(X*.05, Y*.05)-.5)*2; a.fill(m < 0, LAVA, .42+.28*sm(0, -70, m)+(n.fbm(X*.03, Y*.06, 4)-.5)*.4, 1); a.fill((m >= 0) & (m < 5), ROCK, .62, .5)
    for i in range(18): x = cx+(i-8.5)*17+rng.random()*8; L = 18+rng.random()*52+abs(i-8.5)*3; b = 62+22*np.cos((x-cx)/90)-18; d = np.abs(X-x)-(7+L*.1)*np.clip(1-(Y-b)/L, 0, 1); d = np.where((Y < b-10) | (Y > b+L), 9, d); a.solid(d, ROCK, .34, 6, .5, .1, .3, 1.4); a.rim(d, LAVA, .6, 1.4, .3, .95)
    for s in (-1, 1):
        for j, (x, wd) in enumerate(((206, 17), (252, 11))): c = cx+s*x+9*np.sin(Y*.03+j*2+s); d = np.abs(X-c)-wd*(1+.25*np.sin(Y*.05+j)); f = n.fbm(X*.16, Y*.035-j, 4); on = Y > 62+j*40; a.fill((d < 5) & on, ROCK, .16, .5); a.fill((d < 0) & on, LAVA, .52+.55*(f-.4)+.22*np.exp(-(d+wd)**2/30), .8)
        pil = np.abs(X-cx-s*150)-24-3*(n.fbm(X*.1, Y*.05)-.5); a.solid(np.where((Y > 96), pil, 9), BRICK, .42, 12, .55, .2, .3, 2); a.light(np.where((pil < -1) & (Y > 96) & ((((Y+(np.floor((X-cx)/16)%2)*7) % 14) < 1.1) | (((X-cx+np.floor(Y/14)*8) % 16) < 1.1)), -.18, 0))
        for y in (100, 356): a.solid(box(X, Y, cx+s*150, y, 31, 8, 2), IRON, .46, 5, .6, .35, .2, 1.8); [a.solid(circ(X, Y, cx+s*150+e, y, 3), GOLD, .56, 2.6, .6, .5, 0, 1.3) for e in (-23, 0, 23)]
        K.skull(a, cx+s*150, 158, 17, R('#100c14 #2c2430 #544650 #84706c #b8a08c #e8d4b4')); [a.fill(circ(X, Y, cx+s*150+e*7, 161, 3) < 0, LAVA, .8, .3) for e in (-1, 1)]; a.solid(np.maximum(np.hypot((X-cx-s*150)/1.3, Y-212)-17, 206-Y), IRON, .5, 6, .6, .4, .15, 1.8)
        for j in range(5): x = cx+s*150+(j-2)*7; t = 26+10*np.cos((j-2)*.9); d, u, v = tube(X, Y, [(x, 210), (x+3*np.sin(j*2), 210-t*.5), (x-2, 210-t)], 5, .6, 30); a.fill(d < 0, LAVA, .92-.5*u, .6)
        for j in range(14): y = 6+j*13; c = cx+s*(92+.12*y); (a.solid(np.abs(np.hypot((X-c)/.8, Y-y)-6)-1.6, IRON, .52, 1.6, .6, .45, .1, 1.2) if j % 2 else a.solid(seg(X, Y, c, y-6, c, y+6, 2), IRON, .56, 2, .6, .45, .1, 1.2))
        D.save; hk = np.where(Y > 192, np.abs(np.hypot(X-cx-s*115, Y-196)-10)-2.6, 9); a.solid(np.where((X-cx-s*115)*s < 7, hk, 9), IRON, .56, 2.6, .6, .5, .1, 1.5)
    # bellows on the left, racks of hammers on the right
    for i, (x, y, g) in enumerate(((cx-226, 372, -.3), (cx+222, 368, .25), (cx+250, 372, .1))):
        t = (np.sin(g), -np.cos(g)); a.solid(seg(X, Y, x, y, x+t[0]*84, y+t[1]*84, 3.6), WOOD, .5, 3.4, .6, .3, .2, 1.6); qx, qy = rot(X, Y, x+t[0]*88, y+t[1]*88, g); a.solid(box(qx, qy, x+t[0]*88, y+t[1]*88, 21, 11, 3), IRON, .5, 7, .65, .45, .2, 2)
    fl = 392+5*np.sin(X*.03); a.fill(Y > fl, ROCK, .36+.22*np.exp(-((X-cx)/150)**2)-.002*(Y-fl)+(n.fbm(X*.03, Y*.09)-.5)*.34); a.light(np.where((Y > fl) & (Y < fl+2), .2, 0)); ck = np.abs(n.fbm(X*.02, Y*.06+3, 4)-.5); a.fill((Y > fl+4) & (ck < .017), LAVA, .74, .6); a.light(np.where((Y > fl+4) & (ck < .05), .2, 0))
    glow(a, cx, 380, 170, .3); [glow(a, cx+s*150, 190, 58, .26) for s in (-1, 1)]; a.light(-.3*sm(180, 330, np.hypot(X-cx, (Y-250)*.9))); return D.save(a.out(), 'forge-cave', True)
def pot(w=260, h=190):
    """The crucible: a skull-faced iron cauldron on dragon feet. Its mouth is left to the page, which pours the fire."""
    a = S(w, h, 8); X, Y, n = a.X, a.Y, a.n; c = w/2
    for s in (-1, 1): d, u, v = tube(X, Y, [(c+s*70, 128), (c+s*94, 142), (c+s*92, 164), (c+s*104, 176)], 15, 8, 50); a.solid(d, IRON, .44, 11, .65, .4, .15, 2); [a.solid(poly(X, Y, [(c+s*(92+j*9), 172), (c+s*(100+j*9), 172), (c+s*(101+j*10), 185)]), D.BRNE, .54, 3, .6, .4, 0, 1.5) for j in range(3)]
    b = np.maximum(np.hypot((X-c)/1.28, (Y-74))-82, 40-Y); a.solid(b, IRON, .44, 34, .8, .3, .22, 2.4); a.light((n.fbm(X*.12, Y*.12)-.5)*.2, b < 0); a.light(np.where((b < -2) & (np.abs(np.sin(X*.7+n.at(X*.2, Y*.2)*6)*np.sin(Y*.6)) > .92), .1, 0))
    for y, k in ((66, 104), (128, 72)): e = np.abs(Y-y-(1-((X-c)/k)**2)*9)-5; a.solid(np.maximum(e, b+1), GOLD, .5, 4, .65, .5, .1, 1.7); [a.solid(circ(X, Y, c+t*k, y+(1-t*t)*9, 3.4), LAVA, .72, 3, .5, .5, 0, 1.3) for t in np.linspace(-.86, .86, 9)]
    K.skull(a, c, 97, 23, GOLD); [a.fill(circ(X, Y, c+s*9.4, 100.6, 4.4) < 0, LAVA, .86, .2) for s in (-1, 1)]; [a.horn([(c+s*17, 84), (c+s*42, 78), (c+s*50, 58), (c+s*42, 46)], 7.4, D.BRNE, 6, .54) for s in (-1, 1)]
    rim = np.hypot((X-c)/4.9, Y-38)-23; hole = np.hypot((X-c)/4.55, Y-36)-19.4; a.solid(rim, IRON, .56, 5, .65, .45, .2, 2.4); a.solid(np.abs(rim+3)-1.3, GOLD, .58, 1.3, .6, .5, .05, 1); a.fill(hole < 0, LAVA, .7+.3*sm(0, -16, hole)+(n.fbm(X*.05, Y*.16, 4)-.5)*.5, .8); a.fill((hole < 1.6) & (hole >= 0), INK, 0, 0); a.light(np.where((hole < 0) & (Y < 26), -.22, 0))
    for s in (-1, 1): a.solid(np.abs(np.hypot((X-c-s*116)*1.1, Y-62)-13)-3.4, GOLD, .52, 3.2, .65, .5, .08, 1.7)
    return D.save(a.out(), 'forge-pot')
def plate(name, r):
    """A slab with one place cut for a card, in the colour of what it takes."""
    a = S(76, 104, 2); X, Y = a.X, a.Y; d = box(X, Y, 38, 52, 36, 50, 7); a.solid(d, IRON, .42, 6, .6, .35, .25, 1.8); i = box(X, Y, 38, 52, 28.6, 42.6, 4); a.fill(i < 1.4, INK, 0, 0); a.fill(i < 0, IRON, .13+.05*sm(94, 10, Y), .6); a.solid(np.where((np.abs(i-1.6) < 2), np.abs(i-1.6)-1.4, 9), r, .56, 1.4, .6, .5, .05, 0); [a.solid(circ(X, Y, x, y, 3.4), r, .6, 3, .6, .55, 0, 1.4) for x in (7, 69) for y in (7, 97)]; K.anchor(a, 38, 54, .72, IRON); return D.save(a.out(), 'forge-slot-'+name)
def shop(w=560, h=360):
    """A quartermaster's cabin: shelves, lanterns, a round window on the sea, and a counter with five lit places on it."""
    a = S(w, h, 23); X, Y, n = a.X, a.Y, a.n; cx = w/2; bx = (X % 28); a.fill(True, WOOD, .3+(n.fbm(X*.05, Y*.006, 4)-.5)*.34+(n.at(np.floor(X/28)*7, Y*0)-.5)*.13); a.light(np.where(bx < 1.2, -.2, 0)); a.light(np.where((bx >= 1.2) & (bx < 2.3), .08, 0))
    r = np.hypot(X-cx, Y-92); a.solid(r-66, GOLD, .46, 9, .68, .5, .12, 2.4); a.fill(r < 55, INK, 0, 0); SKY = R('#0c0c3c #1c2070 #3440a8 #5c6cd4 #a084d8 #f4a0b0 #ffdca4 #ffffff'); a.fill(r < 53, SKY, .2+.5*sm(40, 112, Y)+(n.fbm(X*.03, Y*.08)-.5)*.2); a.fill((r < 53) & (np.hypot(X-cx-18, Y-66) < 9), SKY, 1, 0); a.fill((r < 53) & (n.at(X*.9, Y*.9) > .975) & (Y < 86), SKY, 1, 0); sy = 110+1.6*np.sin(X*.2); a.fill((r < 53) & (Y > sy), SKY, .26+.14*np.sin(Y*1.5+n.fbm(X*.04, Y*.1)*14)+.3*np.exp(-((X-cx-18)/9)**2)); a.solid(np.where(r < 56, U(np.abs(X-cx)-2.4, np.abs(Y-92)-2.4), 9), GOLD, .5, 2.2, .6, .5, .1, 1.4); [a.solid(circ(X, Y, cx+np.cos(i*np.pi/4+.39)*60.4, 92+np.sin(i*np.pi/4+.39)*60.4, 3.4), GOLD, .62, 3, .6, .55, 0, 1.4) for i in range(8)]
    for s in (-1, 1):
        for y in (92, 176): a.solid(box(X, Y, cx+s*186, y, 92, 6, 1), WOOD, .56, 4, .62, .3, .25, 2.2); a.light(np.where((np.abs(X-cx-s*186) < 90) & (Y > y+7) & (Y < y+16), -.17, 0)); [a.solid(U(seg(X, Y, cx+s*186+e, y+5, cx+s*186+e, y+18, 3), circ(X, Y, cx+s*186+e, y+18, 4.4)), GOLD, .5, 3.4, .62, .45, .05, 1.6) for e in (-78, 78)]
        P = lambda x: cx+s*x # what the shelves hold: maps, bottles, a globe, a skull, books, a model hull
        for j, x in enumerate((112, 124, 136)): a.solid(seg(X, Y, P(x), 82-j % 2*3, P(x+4), 46+j*4, 5), R('#2c1c14 #6c5034 #b08c5c #e4c890 #fff0c8'), .54, 4.6, .6, .25, .12, 1.6); a.solid(seg(X, Y, P(x+.8), 66, P(x+1.4), 62, 5.5), CLOTH, .5, 3, .5, .2, 0, 0)
        g = np.hypot(X-P(170), Y-58)-17; a.solid(g, SKY, .4, 15, .7, .45, .05, 1.9); a.fill((g < -1) & (n.fbm(X*.09, Y*.09, 3) > .55), D.KELP, .55+.2*np.sin(X), .5); a.solid(np.where((X-P(170))*s < 4, np.abs(np.hypot(X-P(170), Y-58)-20)-1.5, 9), GOLD, .56, 1.5, .6, .5, 0, 1.2); a.solid(box(X, Y, P(170), 82, 13, 4, 2), GOLD, .5, 3, .6, .5, .05, 1.5)
        for j, (x, rr, col) in enumerate(((202, 8, 'legend'), (222, 10, 'platinum'), (244, 7.4, 'legend4'))): b = smin(5, circ(X, Y, P(x), 74, rr+2), seg(X, Y, P(x), 62, P(x), 50, 3.2)); a.solid(b, K.M[col], .5, 7, .7, .6, .05, 1.7); a.solid(seg(X, Y, P(x), 50, P(x), 46, 3.4), WOOD, .56, 2.6, .6, .3, .1, 1.4); a.fill(np.hypot(X-P(x)+rr*.4, (Y-71)*.6)-1.7 < 0, K.M[col], 1, 0)
        for j in range(8): x = 106+j*11.4; hh = 27+((j*7) % 5)*4; a.solid(box(X, Y, P(x), 169-hh, 5, hh/1.0*.5+hh*.5-hh*.5, 1.4) if 0 else box(X, Y, P(x), 169-hh/2, 5, hh/2, 1.4), (CLOTH, K.NAVY, D.KELP, K.M['legend4'])[j % 4], .46, 4, .6, .3, .12, 1.6); [a.fill((np.abs(X-P(x)) < 4.2) & (np.abs(Y-169+hh*v) < 1), GOLD, .66, 0) for v in (.24, .78)]
        K.skull(a, P(212), 152, 11.5); [a.solid(np.hypot((X-P(246)-e*7), (Y-164+abs(e)*0)*2)-5-1.4*(1-abs(e)), GOLD, .58, 3, .6, .55, 0, 1.4) for e in (-1, 1, 0)]
        a.solid(seg(X, Y, P(84), 0, P(84), 22, 1.4), IRON, .5, 1.4, .5, .4, 0, 1.2); lb = box(X, Y, P(84), 42, 12, 17, 4); a.solid(lb, GOLD, .5, 4, .65, .5, .06, 1.9); a.fill(box(X, Y, P(84), 42, 8.4, 12.6, 2) < 0, LAVA, .84+.16*np.exp(-(np.hypot(X-P(84), Y-46)/7)**2), .3); a.solid(np.where(np.abs(X-P(84)) < 9, np.abs(X-P(84))-1, 9)*0+np.maximum(np.abs(X-P(84))-1, np.abs(Y-42)-13), GOLD, .6, 1, .4, .4, 0, 0); a.solid(poly(X, Y, [(P(84)-14, 26), (P(84)+14, 26), (P(84), 15)]), GOLD, .56, 4, .6, .5, .05, 1.7); glow(a, P(84), 44, 62, .3)
    # the counter, with a red cloth and gold fringe
    top = 262; a.solid(np.maximum(np.abs(X-cx)-w, np.abs(Y-top)-13), WOOD, .62, 6, .5, .3, .3, 2.6); a.light((n.fbm(X*.03, Y*.4)-.5)*.2, np.abs(Y-top) < 13); fr = Y > top+13; a.fill(fr, WOOD, .36-.0016*(Y-top)+(n.fbm(X*.03, Y*.3)-.5)*.24); a.light(np.where(fr & (Y < top+22), -.2, 0))
    c = (np.abs(X-cx)-196); lp = 300+13*np.abs(np.sin((X-cx)*np.pi/56)); cl = np.maximum(c, np.maximum(top-11-Y, Y-lp)); a.solid(cl, CLOTH, .46, 5, .5, .2, .14, 2.2); a.light(np.where((cl < 0) & (Y > top+12), .13*np.sin((X-cx)*np.pi/28), 0)); a.solid(np.where((c < 0) & (Y > top+14), np.abs(Y-lp+3)-1.8, 9), GOLD, .58, 1.8, .6, .5, .1, 1.2); [a.fill((np.abs(X-x) < .8) & (Y > lp) & (Y < lp+5) & (c < 0), GOLD, .5, 0) for x in np.arange(cx-194, cx+196, 4)]
    [a.solid(I(np.abs(X-cx-s*238)-20, np.abs(Y-318)-26), WOOD, .5, 4, .6, .25, .2, 2) for s in (-1, 1)]; [K.skull(a, cx+s*238, 312, 11, GOLD) for s in (-1, 1)]
    glow(a, cx, 236, 200, .12); a.light(-.24*sm(200, 330, np.hypot(X-cx, (Y-180)*1.1))); return D.save(a.out(), 'shop-cabin', True)
if __name__ == '__main__':
    C, P = cave(), pot(); s = [plate(k, r) for k, r in (('common', K.STL), ('uncommon', K.KEL), ('rare', K.M['diamond']), ('epic', K.M['legend4']), ('legendary', GOLD), ('mythic', K.M['legend']))]; S_ = shop()
    T = Image.new('RGBA', (1130, 480)); T.paste(C, (0, 0)); T.alpha_composite(P, (150, 236)); [T.alpha_composite(i, (60+j*78, 40)) for j, i in enumerate(s)]; T.paste(S_, (570, 0)); T.resize((1695, 720)).save('/tmp/forge.png')
