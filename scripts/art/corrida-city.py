"""The town behind the Colosseum: terraces cut into the hill, and every house standing on one. python3 scripts/art/corrida-city.py"""
import os, sys; sys.path.insert(0, 'scripts/art'); from davy_kit import *
W, H = 1100, 440; a = Art(W, H, 9); X, Y, n = a.x, a.y, a.n; rng = np.random.default_rng(12); INK = ramp('#120a1c'); glow = Image.new('L', (W, H), 0); gd = ImageDraw.Draw(glow)
LEAF = ramp('#0c1a2c', '#122c38', '#1c4440', '#2c6044', '#44804c', '#6ca458', '#a4cc70', '#dcf0a0'); ROCK = ramp('#1c1426', '#3a2a3c', '#604a50', '#8c7068', '#b89880', '#dcc4a0', '#f8ecd0'); CLAY = ramp('#32101c', '#5e1a24', '#94282c', '#cc443a', '#ee7054', '#ffac88'); SUN = ramp('#6a2c10', '#e08420', '#ffd058', '#fff4b8')
WALLS = [ramp('#3a2030', '#6c4244', '#a06c58', '#d09c74', '#f0c898', '#fff0cc'), ramp('#38283c', '#6c5460', '#a48c84', '#d4c0a8', '#f4e8cc', '#fffdf0'), ramp('#3a1c28', '#70383a', '#a85c48', '#d88860', '#f4b488', '#ffe4c4')]
ridge = lambda x: 262-62*np.exp(-((x-550)/215)**2)+5*np.sin(x*.021)+2.5*np.sin(x*.053+1)
r = ridge(X); d = Y-r; lump = n.fbm(X*.045, Y*.075, 5); a.fill((d > -1.6) & (d < 0), INK, 0, 0); a.fill(d >= 0, LEAF, .56-.0026*np.minimum(d, 90)+(lump-.5)*.5-.1*((X-550)/550)**2, .9); a.fill((d >= 0) & (d < 3+3*n.at(X*.11, Y*0)), LEAF, .9, .4)
def tree(x, y, s, tall):
    """Round or pointed, always with its foot in the ground."""
    if tall: q = np.maximum(np.abs(X-x)/(.34+.66*np.clip((Y-y+s*3.1)/(s*2.2), 0, 1))-s*.62, np.maximum(y-s*3.1-Y, Y-y+2))
    else: q = np.minimum.reduce([np.hypot(X-x-p*s, Y-y+s*(1.1+e))-s*k for p, e, k in ((0, .35, .85), (-.6, 0, .66), (.6, 0, .66))])
    a.fill(np.hypot((X-x)/(s*1.1), (Y-y)/2.2) < 1, LEAF, .1, .4); a.fill((np.abs(X-x) < 1.2) & (Y > y-s) & (Y < y), ROCK, .2, 0); a.fill((q < 1.3) & (q >= 0), INK, 0, 0); a.fill(q < 0, LEAF, .42+(-(X-x)*.35-(Y-y+s*1.4)*.5)/s*.3+(n.at(X*.5, Y*.5)-.5)*.3, .6)
def window(x, y, w=3, h=4): a.fill((np.abs(X-x) <= w/2+1) & (np.abs(Y-y) <= h/2+1), INK, 0, 0); a.fill((np.abs(X-x) < w/2) & (np.abs(Y-y) < h/2), SUN, .72, .3); gd.rectangle([int(x-w/2+.5), int(y-h/2+.5), int(x+w/2-.5), int(y+h/2-.5)], fill=255)
def house(x, g, w, h, c, flip):
    """Front and side, a tiled roof, a door, and a stone footing dug into the terrace. `g` is the ground."""
    f = w*.64; s0, s1 = (x-w/2, x-w/2+f) if not flip else (x+w/2-f, x+w/2); t = g-h; rf = h*.42+3
    a.fill((np.abs(X-x) < w/2+5) & (np.abs(Y-g-1) < 2.2), LEAF, .08, .3); a.fill((np.abs(X-x) < w/2+1.5) & (Y > t) & (Y < g+1.5), INK, 0, 0); a.fill((np.abs(X-x) < w/2) & (Y > t) & (Y < g), c, .38, .4); fr = (X > s0) & (X < s1); a.fill(fr & (Y > t) & (Y < g), c, .78-.14*(Y-t)/h+(n.fbm(X*.3, Y*.3)-.5)*.16, .5); a.fill((np.abs(X-x) < w/2+1) & (Y > g-3) & (Y < g+.5), ROCK, .45+.16*((X+2*np.floor(Y/2)) % 5 > 1), .2)
    m = (s0+s1)/2; gab = poly(X, Y, [(s0-2, t+1), (m, t-rf), (s1+2, t+1)]); far = (x+w/2+2.5) if not flip else (x-w/2-2.5); hip = far-4 if not flip else far+4; side = poly(X, Y, [(m, t-rf), (hip, t-rf), (far, t+1), (s1+2 if not flip else s0-2, t+1)])
    a.fill((np.minimum(gab, side) < 1.4), INK, 0, 0); a.fill(side < 0, CLAY, .48+.13*(np.floor(Y) % 3 == 0)+.05*((X+np.floor(Y/3)*2) % 4 < 1), .2); a.fill(gab < 0, c, .7, .3); edge = (gab < 0) & (gab > -2.3) & (Y < t); a.fill(edge, CLAY, .8, .2)
    a.fill((np.abs(X-m) < 2) & (Y > g-7) & (Y < g-.5), INK, 0, 0); a.fill((np.abs(X-m) < 1.1) & (Y > g-6) & (Y < g-.5), CLAY, .25, 0)
    rows = [t+5+k*8 for k in range(8) if t+5+k*8 < g-10]; [window(m+o, y) for y in rows for o in ((-3.6, 3.6) if f > 13 else (0,))]; sx = (s1+x+w/2)/2 if not flip else (s0+x-w/2)/2; [window(sx, y, 2) for y in rows[::2]]
# three roads cut into the hill. Nothing is ever built on one: houses, trees and mills all stand on the grass above it.
ROAD = ((23, 0), (67, 44), (113, 36), (159, 28)); road = lambda k, x: ridge(x)+ROAD[k][0]+ROAD[k][1]*np.exp(-((x-550)/120)**4)+3*np.sin(x*.03+k*2); PATH = np.zeros((H, W), bool); THICK = 8.2
for k in range(4):
    e = Y-road(k, X); ok = (e > 0) & (d > 6) & ((np.abs(X-550) > 121) | (k > 0)); a.fill(ok & (e < 2.4), ROCK, .84, .3); a.fill(ok & (e >= 2.4) & (e < 7), ROCK, .34+.2*(((X+3*np.floor(e/2.3)) % 8) > 1.2)+(n.at(X*.4, Y*.4)-.5)*.2, .4); a.fill(ok & (e >= 7) & (e < THICK), INK, 0, 0); PATH |= ok & (e > -.6) & (e < THICK)
def ground(k, x, w): """The lowest safe footing: clear of the road all the way along."""; return float(np.floor(min(road(k, np.linspace(x-w/2-4, x+w/2+4, 9)))-3.4))
def room(k, x): """How high something may stand before it reaches the road above."""; return 60. if k == 0 else float(road(k, x)-road(k-1, x)-THICK-8.)
for k in range(4):
    x = -6+k*17.
    while x < W+10:
        w = 17+rng.integers(0, 4)*2.5; x += w/2; near = abs(x-550) < (122, 150, 150, 0)[k]; mill = k == 0 and (abs(x-218) < 27 or abs(x-882) < 27)
        if not near and not mill:
            if rng.random() < .7: h = min([15, 18, 21][rng.integers(0, 3)], (room(k, x)-5)/1.42-.5); house(x, ground(k, x, w), w, h, WALLS[rng.integers(0, 3)], rng.random() < .5)
            else: tree(x, ground(k, x, 12), 5.5+rng.random()*1.6, rng.random() < .5)
        x += w/2+6+rng.random()*5
        if rng.random() < .28 and not near and not (k == 0 and (abs(x-216) < 30 or abs(x-880) < 30)): tree(x+2, ground(k, x+2, 9), 4.6, rng.random() < .6); x += 11
for x in (218, 882): # two mills, on the crest, above the road
    g = ground(0, x, 20); b = poly(X, Y, [(x-9.5, g), (x+9.5, g), (x+6, g-36), (x-6, g-36)]); a.fill((np.abs(X-x) < 13) & (np.abs(Y-g) < 1.8), LEAF, .08, .3); a.relief(b, WALLS[1], 8, .56, .6, .2, INK, .15); a.fill((b < 0) & (Y > g-4), ROCK, .45, .5); a.relief(poly(X, Y, [(x-9, g-35), (x+9, g-35), (x, g-48)]), CLAY, 5, .52, .6, .3, INK); window(x, g-22, 3, 5); a.fill((np.abs(X-x) < 2.6) & (Y > g-10) & (Y < g), INK, 0, 0)
    for q in range(4):
        an = .5+q*np.pi/2; ux, uy = np.cos(an), np.sin(an); s = (X-x)*ux+(Y-g+36)*uy; t = -(X-x)*uy+(Y-g+36)*ux; sail = np.maximum(np.abs(t-2.4)-2.7, np.maximum(7-s, s-25)); a.fill((np.abs(t) < 1.1) & (s > 0) & (s < 26), INK, 0, 0); a.fill((sail < 1.2) & (sail >= 0), INK, 0, 0); a.fill(sail < 0, ROCK, .84-.14*(np.floor(s) % 5 == 0), .2)
    a.relief(circ(X, Y, x, g-36, 2.6), CLAY, 2, .6, .5, .4, INK)
R0, T0 = a.R.copy(), a.T.copy()
# the rock the castle is built on
CX = 550; top = 236; plinth = poly(X, Y, [(430, top), (670, top), (676, 250), (664, 268), (640, 282), (460, 282), (436, 268), (424, 250)]); rag = plinth+(n.fbm(X*.09, Y*.09)-.5)*8; a.fill((rag < 1.6) & (Y > top-2) & (Y < 262), INK, 0, 0); a.relief(np.maximum(rag, top-Y), ROCK, 12, .46, .6, .15, None, .5); a.fill((rag < 0) & (Y > 262+10*n.fbm(X*.06, Y*0+3)), LEAF, .48+(lump-.5)*.5, .9)
# ---- the castle ----
STONE = ramp('#1a1230', '#372a54', '#5f4f7c', '#9484a4', '#cbbcc8', '#f0e6e2', '#ffffff'); ROOF = ramp('#26041a', '#520a28', '#8c1434', '#c82c40', '#f0605a', '#ffa890'); GOLD = ramp('#3a1606', '#7c3c0a', '#c47c14', '#f4b830', '#ffe27c', '#fffbd8'); BODY = np.zeros((H, W), bool)
def put(sdf, r, t, dith=.45, line=1.7): a.fill((sdf < line) & (sdf >= 0), INK, 0, 0); a.fill(sdf < 0, r, t, dith); BODY[sdf < line] = True
def arch(x, g, w, h): return np.maximum(np.maximum(np.abs(X-x)-w/2, Y-g), np.where(Y < g-h+w/2, np.hypot(X-x, Y-(g-h+w/2))-w/2, -9))
def light(x, g, w, h): # a tall window in a gold frame
    q = arch(x, g, w, h); a.fill(q < 2.6, INK, 0, 0); a.fill(q < 1.5, GOLD, .62, .2); a.fill(q < 0, SUN, .5+.4*(Y-g+h)/h, .4)
    if w > 4: a.fill((q < 0) & ((np.abs(X-x) < .6) | (np.abs(Y-g+h*.45) < .6)), INK, 0, 0)
    m = Image.fromarray(((q < 0)*255).astype(np.uint8)); glow.paste(255, (0, 0), m)
def masonry(u, v, amp=.1): row = np.floor(v/4.6); return -amp*(((v/4.6) % 1) < .22)-amp*(((u/8+.5*(row % 2)) % 1) < .12)+(n.at(np.floor(u/8+.5*(row % 2))*3.7+9, row*2.9)-.5)*amp*1.1
def flag(x, y, h, s, r): a.fill((np.abs(X-x) < 1.5) & (Y > y-h) & (Y < y+1), INK, 0, 0); a.fill((np.abs(X-x) < .6) & (Y > y-h) & (Y < y+1), GOLD, .7, 0); wv = 1.6*np.sin((X-x)*s*.4+x); q = poly(X, Y-wv, [(x+s, y-h), (x+s*15, y-h+2), (x+s*10, y-h+4.6), (x+s*15, y-h+8), (x+s, y-h+9)]); a.fill((q < 1.3) & (q >= 0), INK, 0, 0); a.fill(q < 0, r, .62+.14*np.sin((X-x)*.6), .3); BODY[(np.abs(X-x) < 1.5) & (Y > y-h) & (Y < y)] = True
def roof(x, y, r, h, ribs=5):
    """A steep cone with flared eaves, tiled in rows that wrap around it, ribbed and tipped in gold."""
    v = np.clip((y-Y)/h, 0, 1); w = r*((1-v)**1.12)+r*.16*np.clip(1-v*7, 0, 1); u = (X-x)/np.maximum(w, .3); drop = 2.6*(1-np.clip(u, -1, 1)**2)*(1-v); q = np.maximum(np.abs(X-x)-w, np.maximum(y-h-Y, Y-y-2.6*(1-np.clip((X-x)/(r*1.16), -1, 1)**2)))
    ys = (Y-drop+h*3)/4.2; th = np.arcsin(np.clip(u, -1, 1)); row = np.floor(ys); cell = ((th*r/4.4+.5*(row % 2)) % 1); lit = .66-.44*(u*.8+.25*u**2)-.16*((ys % 1) > .74)-.08*(cell < .16)+.07*((ys % 1) < .3); put(q, ROOF, lit)
    a.fill((q < 0) & (np.abs(((th/np.pi+.5)*ribs) % 1-.5) > .5-.055/np.maximum(.14, 1-v)) & (v < .9), GOLD, .68-.4*u, .2); e = (q < 0) & (Y > y-2.4+2.6*(1-np.clip((X-x)/(r*1.16), -1, 1)**2)-.6); a.fill(e, GOLD, .74-.4*u, .3)
    a.relief(circ(X, Y, x, y-h-1, 2.7), GOLD, 2.4, .62, .6, .5, INK); a.relief(poly(X, Y, [(x-1.7, y-h-2), (x+1.7, y-h-2), (x, y-h-11)]), GOLD, 1.5, .66, .5, .4, INK)
def tower(x, g, t, r, rh, wins=(), crown=True, ribs=5):
    """Round walls in courses of stone, a belt of gold, a battlement that leans out on corbels, and a roof inside it."""
    u = np.clip((X-x)/r, -1, 1); th = np.arcsin(u); bow = 1.8*(1-u*u); base = .84-.36*(u+.36)**2-.3*np.clip(u, 0, 1); q = np.maximum(np.abs(X-x)-r, np.maximum(t-Y, Y-g)); put(q, STONE, base+masonry(th*r+x, Y-bow)-.18*sm(t+16, t+6, Y)*crown)
    for y in ([g-(g-t)*.45] if g-t > 46 else []): b = (q < 0) & (np.abs(Y-bow-y) < 2); a.fill((q < 0) & (np.abs(Y-bow-y) < 3.2), INK, 0, 0); a.fill(b, GOLD, .74-.44*u, .3)
    for y, ww, hh in wins: light(x-r*.12, y, ww, hh)
    if rh and not crown: roof(x, t+1, r+2.4, rh, ribs); return
    R = r+3.6; U_ = np.clip((X-x)/R, -1, 1); bo = 2.2*(1-U_**2)
    if rh: roof(x, t-3, r+.6, rh, ribs)
    k = np.maximum(np.abs(X-x)-R, np.maximum(t-4-Y+bo*0, Y-t-5-bo)); mer = (np.abs(((np.arcsin(U_)*R/7.2) % 1)-.5) < .29); up = np.maximum(np.abs(X-x)-R, np.maximum(t-9-Y, Y-t+3)); up = np.where(mer, up, 9); put(np.minimum(k, up), STONE, .88-.4*(U_+.36)**2-.3*np.clip(U_, 0, 1)-.1*(Y > t+2)); a.fill((k < 0) & (np.abs(Y-bo-t-.6) < 1), GOLD, .72-.4*U_, .2); cor = (Y > t+5+bo) & (Y < t+9+bo) & (np.abs(X-x) < r+1) & (((th*r/4.6) % 1) < .5); a.fill(cor, STONE, .3, .3)
def wall(x0, x1, t, g, tone=.66, crenel=True):
    q = np.maximum(np.abs(X-(x0+x1)/2)-(x1-x0)/2, np.maximum(t-Y, Y-g)); put(q, STONE, tone+masonry(X, Y)-.16*sm(t+12, t+2, Y)-.1*sm(t, g, Y))
    if crenel: c = np.where(((X-x0) % 9) < 5.6, np.maximum(np.maximum(x0-X, X-x1), np.maximum(t-7-Y, Y-t)), 9); put(c, STONE, tone+.14); a.fill((q < 0) & (np.abs(Y-t-2.4) < 1.1), GOLD, .6, .3)
def gable(x, w, y, h, tone=.74): # a steep front, with its roof showing at the edges
    q = poly(X, Y, [(x-w/2, y), (x+w/2, y), (x, y-h)]); o = poly(X, Y, [(x-w/2-4, y+2), (x+w/2+4, y+2), (x, y-h-7)]); put(np.maximum(o, Y-y), ROOF, .62-.3*(X > x)+.1*((X+Y) % 4 < 1)); a.fill((q < 1.2) & (Y < y), INK, 0, 0); a.fill(q < 0, STONE, tone+masonry(X, Y, .06), .4)
# far behind
for s in (-1, 1): tower(CX+s*62, 236, 150, 9.5, 40, ((178, 4, 9),)); tower(CX+s*33, 236, 116, 10.5, 46, ((140, 4, 10), (164, 4, 10)))
# the great keep, and the two bridges that hold it
for s in (-1, 1):
    bx0, bx1 = sorted((CX+s*16, CX+s*34)); deck = np.maximum(np.abs(X-(bx0+bx1)/2)-(bx1-bx0)/2, np.abs(Y-156)-7); under = np.hypot(X-(bx0+bx1)/2, (Y-166)*1.1)-7.4; put(np.maximum(deck, -under), STONE, .6+masonry(X, Y)); a.fill((deck < 0) & (np.abs(Y-151) < 1.2), GOLD, .7, .2)
tower(CX, 236, 88, 18.5, 60, ((112, 6, 13), (136, 6, 13)), ribs=7)
# the hall: a long steep roof with dormers, and a front with a rose window
hr = poly(X, Y, [(CX-52, 190), (CX+52, 190), (CX+40, 161), (CX-40, 161)]); put(hr, ROOF, .6-.16*(((Y-161)/4.2 % 1) > .72)-.07*(((X/5+.5*(np.floor((Y-161)/4.2) % 2)) % 1) < .16)-.1*sm(CX, CX+50, X)); a.fill((hr < 0) & (Y < 163.4), GOLD, .74, .2); wall(CX-50, CX+50, 190, 238, .66, False); a.fill((np.abs(X-CX) < 52) & (np.abs(Y-190) < 2.8), INK, 0, 0); a.fill((np.abs(X-CX) < 51) & (np.abs(Y-190) < 1.5), GOLD, .7, .3)
for s in (-1, 1): gable(CX+s*33, 11, 184, 13); light(CX+s*33, 183, 3.4, 7); [light(CX+s*p, 212, 4.4, 15) for p in (29, 42)]
wall(CX-19, CX+19, 176, 238, .78, False); gable(CX, 38, 178, 30, .84)
ro = np.hypot(X-CX, Y-170); an = np.arctan2(Y-170, X-CX); a.fill(ro < 9.6, INK, 0, 0); a.fill(ro < 8.4, GOLD, .7-.02*(X-CX), .2); a.fill((ro < 6.6) & ((np.abs(((an/np.pi*4) % 1)-.5) < .36) | (ro < 2.4)) & (np.abs(ro-3.2) > .6), SUN, .9-.06*ro, .2); glow.paste(255, (0, 0), Image.fromarray(((ro < 6.6)*255).astype(np.uint8)))
for s in (-1, 1): put(np.maximum(np.abs(X-CX-s*20)-3, np.maximum(174-Y, Y-238)), STONE, .8-.16*(X-CX-s*20)/3); a.relief(poly(X, Y, [(CX+s*20-3.6, 174), (CX+s*20+3.6, 174), (CX+s*20, 158)]), GOLD, 2, .6, .5, .4, INK)
# the corner towers, the wall between them, and the gate
for s in (-1, 1): tower(CX+s*78, 246, 172, 13.5, 46, ((196, 5, 11), (222, 5, 11)), ribs=6)
wall(CX-112, CX+112, 214, 246, .72)
for s in (-1, 1):
    tower(CX+s*112, 250, 200, 10.5, 34, ((224, 4, 9),)); [light(CX+s*p, 238, 3.4, 9) for p in (94, 62)]
    b = poly(X, Y+1.2*np.sin(X*.6), [(CX+s*45-6, 220), (CX+s*45+6, 220), (CX+s*45+6, 238), (CX+s*45, 243), (CX+s*45-6, 238)]); put(b, ROOF, .56+.14*np.sin((X-CX)*.9), .3, 1.3); a.fill((b < 0) & (np.abs(b+1.4) < .7), GOLD, .8, 0); a.relief(circ(X, Y, CX+s*45, 229, 2.7), GOLD, 2, .66, .5, .5)
tower(CX-20, 250, 204, 9, 30, ((226, 3.6, 8),)); tower(CX+20, 250, 204, 9, 30, ((226, 3.6, 8),)); wall(CX-11, CX+11, 208, 250, .8); g = arch(CX, 250, 16, 27); a.fill(g < 3.2, INK, 0, 0); a.fill(g < 2, GOLD, .7-.02*(X-CX), .2); a.fill(g < 0, ramp('#08040e', '#1c1024', '#3a2030'), .3+.5*(Y-226)/24, .4); a.fill((g < 0) & ((((X-CX+20) % 4) < 1.1) | (((Y+1) % 5) < 1)), ROCK, .5, .2)
flag(CX, 20, 15, 1, ROOF); flag(CX-78, 118, 13, -1, ROOF); flag(CX+78, 118, 13, 1, ROOF)
# steps down to the road, and green round the foot of it all
for i in range(7): w = 9+i*1.7; y = 250+i*4.4; a.fill((np.abs(X-CX) < w+1.3) & (np.abs(Y-y-2) < 3.2), INK, 0, 0); a.fill((np.abs(X-CX) < w) & (Y > y) & (Y < y+4.4), ROCK, .84-.05*i, .2); a.fill((np.abs(X-CX) < w) & (Y > y+2.6) & (Y < y+4.4), ROCK, .36, .2)
for i, x in enumerate(list(range(430, 528, 11))+list(range(573, 672, 11))): tree(x, 268+4*np.sin(i*2.1)-.05*abs(x-550)*.4, 5.4+i % 3, i % 4 == 0)
im = a.out()
# nothing but the road may be on the road, and the castle may have no holes in it
new = (a.R != R0) | (a.T != T0); on = PATH & ~new & ((R0 != a.rid(ROCK)) & (R0 != a.rid(INK))); print('things standing on a road:', int(on.sum()), 'px | holes in the castle:', int((BODY & (np.array(im)[..., 3] < 255)).sum()), 'px')
im.save('public/arena/art/corrida/city.webp', lossless=True, quality=100, method=6)
G = Image.new('RGBA', (W, H), (0, 0, 0, 0)); G.paste((255, 255, 255, 255), (0, 0), glow); G.save('public/arena/art/corrida/city-glow.webp', lossless=True, quality=100, method=6)
b = Image.new('RGBA', (W, H), (120, 160, 220, 255)); b.alpha_composite(im); b.save('/tmp/lu/city.png'); b.crop((400, 0, 700, 300)).resize((1200, 1200), 0).save('/tmp/lu/castle.png')
