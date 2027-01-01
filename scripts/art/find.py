"""The back of a rare answer's share card: a chest just opened at the bottom of the sea, in the colour of the find. python3 scripts/art/find.py"""
import sys; sys.path.insert(0, 'scripts/art'); from davy_kit import *
W, H, CX, CY = 216, 270, 108, 214; INK = ramp('#04030c')
GOLD = ramp('#2a0e10', '#6a300e', '#b06812', '#f0a828', '#ffdc68', '#fff6c0'); WOOD = ramp('#1c0a10', '#3c1616', '#66281c', '#944426', '#c47038', '#eeaa60'); SAND = ramp('#0e0a22', '#22183c', '#423056', '#70506c', '#a87c80', '#deb698')
def paint(name, sea, glow, gem, seed):
    a = Art(W, H, seed); X, Y, n = a.x, a.y, a.n; rng = np.random.default_rng(seed); SEA, LIT, GEM = ramp(*sea), ramp(*glow), ramp(*gem)
    def solid(q, r, t, d=.4): a.fill((q < 1.3) & (q >= 0), INK, 0, 0); a.fill(q < 0, r, t, d)
    ang = np.arctan2(Y-CY+14, X-CX); r = np.hypot(X-CX, Y-CY+14)
    a.fill(True, SEA, .3+.1*sm(190, 0, Y)+(n.fbm(X*.02, Y*.05)-.5)*.3, .9)
    # light pouring up out of the chest
    up = np.maximum(-np.sin(ang), 0); ray = .5+.5*np.sin(ang*26+1.4*np.sin(ang*7)); a.light((.62*np.exp(-r/92)+.5*(ray > .58)*np.exp(-r/150))*up**.35, True)
    beam = np.abs(X-CX)-(26+(CY-Y)*.34); a.light(.2*sm(10, -24, beam)*np.exp(-(CY-Y)/190.)*(Y < CY))
    m = (r < 66) & (Y < CY-4); a.fill(m & (.55*np.exp(-r/44)*2+.16*(ray > .58) > .62), LIT, .3+1.1*np.exp(-r/46)+.1*(ray > .58), .8)
    # the walls of the cave, with weed on them
    for s in (-1, 1):
        e = (X-CX)*s-(86+11*np.sin(Y*.045+s)+7*(n.fbm(Y*.06+s*9, Y*0+3)-.5)*2+8*np.sin(Y*.11+s*2)*.5-16*sm(150, 268, Y)-12*sm(70, 0, Y)); w = e > 0; a.fill((e > -1.3) & ~w, INK, 0, 0); a.fill(w, SEA, .2-.006*e+.2*(n.fbm(X*.09, Y*.07)-.35)+.3*np.exp(-np.maximum(e, 0)/3.2)*np.exp(-np.abs(Y-CY+30)/120), .7)
        for j in range(4):
            bx, by, hh = CX+s*(80+j*9), 252-j*18, 40+rng.random()*36; t = np.clip((by-Y)/hh, 0, 1); q = np.abs(X-bx-5*np.sin(Y*.1+j)*t)-3.2*np.sin(np.minimum(1, (1-t)*1.5)*np.pi*.5); solid(np.maximum(q, np.maximum(Y-by, by-hh-Y)), ramp('#04181c', '#0a3c3c', '#157060', '#3cb884', '#a4f0b0'), .3+.3*t-.1*(X-bx)*s*.3)
    # the sea bed, and everything that has already spilled out
    bed = 236+3*np.sin(X*.05)+2*np.sin(X*.13+1); a.fill((Y > bed-1.3) & (Y < bed), INK, 0, 0); a.fill(Y >= bed, SAND, .34+.44*np.exp(-np.abs(X-CX)/54)-.006*(Y-236)+(n.fbm(X*.08, Y*.3)-.5)*.24, .7)
    def coin(x, y, k=1.): solid(np.hypot((X-x)/3.9, (Y-y)/2.3)*3-3, GOLD, .74-.06*(X-x)-.1*(Y-y), .2); a.fill(np.hypot((X-x)/1.8, (Y-y)) < 1, GOLD, .4, 0)
    def jewel(x, y, s, t=0.): d = np.abs(X-x)*1.1+np.abs(Y-y)-s; solid(d, GEM, np.where(X < x, .82, .5)+.14*(Y < y)-t, .1); a.fill((np.abs(X-x+s*.28) < .8) & (np.abs(Y-y+s*.34) < .8), GEM, 1, 0)
    for _ in range(70): x = CX+rng.normal()*48; y = 240+rng.random()*18-5*np.exp(-((x-CX)/40)**2); coin(x, y)
    for x, y, s in ((CX-62, 246, 6), (CX+58, 249, 7), (CX-34, 256, 5), (CX+30, 259, 5)): jewel(x, y, s)
    # the lid, thrown back
    LY = 184; lid = np.maximum(np.hypot((X-CX)/1.0, (Y-LY-16)*1.12)-54, np.maximum(np.abs(X-CX)-46, np.maximum(LY-22-Y, Y-LY-10))); solid(lid, WOOD, .36-.0045*(X-CX)+.09*(np.floor((Y-LY+22)/6.5) % 2)+(n.fbm(X*.05, Y*.5)-.5)*.3, .5); a.fill((lid < 0) & (lid > -4.4), GOLD, .7-.005*(X-CX)+.1*(Y < LY-12), .2); a.fill((lid < -4.4) & (lid > -5.6), INK, 0, 0)
    for x in (CX-26, CX+26): a.fill((lid < -4) & (np.abs(X-x) < 3.6), INK, 0, 0); a.fill((lid < -4) & (np.abs(X-x) < 2.6), GOLD, .62, .2)
    a.light(.34*np.exp(-np.abs(Y-LY-10)/16), lid < -1)
    # the mouth of it, too bright to look into
    mo = np.maximum(np.abs(X-CX)-45, np.abs(Y-199)-7); solid(mo, LIT, 1.05-.012*np.abs(X-CX), .5)
    for i in range(26): coin(CX+(rng.random()-.5)*82, 202+rng.random()*4-5*np.cos((i/26-.5)*2))
    for x, y, s in ((CX-22, 196, 8), (CX+21, 197, 7)): jewel(x, y, s)
    jewel(CX, 192, 12)
    # the box
    box_ = np.maximum(np.abs(X-CX)-50+.04*(Y-206), np.maximum(206-Y, Y-246)); solid(box_, WOOD, .6-.005*(X-CX)+.1*(np.floor((Y-206)/10) % 2)-.16*(((Y-206) % 10) < 1.2)+(n.fbm(X*.05, Y*.5)-.5)*.34, .5)
    for q in (np.maximum(np.abs(X-CX)-53, np.abs(Y-208)-3.4), np.maximum(np.abs(X-CX)-51, np.abs(Y-244)-3)): a.relief(q, GOLD, 3, .62, .55, .5, INK)
    for x in (CX-44, CX-24, CX+24, CX+44): a.relief(np.maximum(np.abs(X-x)-3.6, np.maximum(206-Y, Y-246)), GOLD, 3, .6, .55, .4, INK); [a.fill(np.hypot(X-x, Y-y) < 1.2, GOLD, 1, 0) for y in (216, 226, 236)]
    a.relief(np.maximum(np.abs(X-CX)-9, np.maximum(203-Y, Y-225-(9-np.abs(X-CX))*.5)), GOLD, 3.4, .64, .6, .6, INK); a.fill((np.hypot(X-CX, Y-213) < 2.6) | ((np.abs(X-CX) < 1.2) & (Y > 213) & (Y < 221)), INK, 0, 0)
    # coins thrown up into the light, bubbles, glints
    for i in range(22): t = rng.random(); coin(CX+(rng.random()-.5)*(46+70*t), 182-t*96)
    for i in range(6): t = rng.random(); jewel(CX+(rng.random()-.5)*(60+80*t), 176-t*92, 3.4+rng.random()*2)
    for i in range(30): x, y, q = rng.random()*W, rng.random()*210, 1.5+rng.random()*3.4; d = np.hypot(X-x, Y-y)-q; a.fill(np.abs(d) < .55, SEA, .98, 0); a.fill((np.abs(X-x+q*.4) < .7) & (np.abs(Y-y+q*.4) < .7), SEA, 1, 0)
    for i in range(26): x, y = CX+rng.normal()*50, 190-rng.random()*130; s_ = 1+3*rng.random(); a.fill(((np.abs(X-x) < .6) & (np.abs(Y-y) < s_)) | ((np.abs(Y-y) < .6) & (np.abs(X-x) < s_)), LIT, 1, 0)
    a.light(-.3*sm(90, 20, Y)-.16*sm(70, 112, np.abs(X-CX)), True); a.out().convert('RGB').save(f'public/art/share/find-{name}.png', optimize=True)
paint('rare', ('#04061c', '#08123c', '#0e2a68', '#1a4c9c', '#3480d0', '#74bcf4', '#c8f0ff'), ('#1c5cb8', '#48a0f0', '#a0dcff', '#ecfbff', '#ffffff'), ('#0c2c84', '#1c64d8', '#58b0ff', '#c0ecff', '#ffffff'), 3)
paint('epic', ('#0a0420', '#1a0a40', '#341468', '#5c2498', '#9040cc', '#c880f0', '#f4ccff'), ('#7828b8', '#b858f0', '#e0a8ff', '#fbecff', '#ffffff'), ('#3c0c78', '#8028d0', '#c068ff', '#ecc4ff', '#ffffff'), 5)
paint('luffillion', ('#1a0414', '#3c0a24', '#701430', '#b02c38', '#e86038', '#ffac48', '#fff0a0'), ('#e86420', '#ffac30', '#ffe070', '#fffbd0', '#ffffff'), ('#6c0428', '#d01c50', '#ff5c84', '#ffc0d4', '#ffffff'), 8)
