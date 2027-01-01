"""The town behind the Colosseum: terraces cut into the hill, and every house standing on one. python3 scripts/art/corrida-city.py (castle.png is the castle, kept from the first painting)"""
import os, sys; sys.path.insert(0, 'scripts/art'); from davy_kit import *
W, H = 1100, 340; a = Art(W, H, 9); X, Y, n = a.x, a.y, a.n; rng = np.random.default_rng(12); INK = ramp('#120a1c'); glow = Image.new('L', (W, H), 0); gd = ImageDraw.Draw(glow)
LEAF = ramp('#0c1a2c', '#122c38', '#1c4440', '#2c6044', '#44804c', '#6ca458', '#a4cc70', '#dcf0a0'); ROCK = ramp('#1c1426', '#3a2a3c', '#604a50', '#8c7068', '#b89880', '#dcc4a0', '#f8ecd0'); CLAY = ramp('#32101c', '#5e1a24', '#94282c', '#cc443a', '#ee7054', '#ffac88'); SUN = ramp('#6a2c10', '#e08420', '#ffd058', '#fff4b8')
WALLS = [ramp('#3a2030', '#6c4244', '#a06c58', '#d09c74', '#f0c898', '#fff0cc'), ramp('#38283c', '#6c5460', '#a48c84', '#d4c0a8', '#f4e8cc', '#fffdf0'), ramp('#3a1c28', '#70383a', '#a85c48', '#d88860', '#f4b488', '#ffe4c4')]
ridge = lambda x: 262-62*np.exp(-((x-550)/215)**2)+5*np.sin(x*.021)+2.5*np.sin(x*.053+1)
r = ridge(X); d = Y-r; lump = n.fbm(X*.045, Y*.075, 5); a.fill((d > -1.6) & (d < 0), INK, 0, 0); a.fill(d >= 0, LEAF, .56-.0026*d+(lump-.5)*.5-.1*((X-550)/550)**2, .9); a.fill((d >= 0) & (d < 3+3*n.at(X*.11, Y*0)), LEAF, .9, .4)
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
# terraces, from the back of the hill to the front; a row never reaches the one behind it
for k, off in enumerate((17, 60, 106)):
    y = ridge(X)+off+3*np.sin(X*.03+k*2); e = Y-y; ok = (e > 0) & (d > 6); a.fill(ok & (e < 2.4), ROCK, .84, .3); a.fill(ok & (e >= 2.4) & (e < 7), ROCK, .34+.2*(((X+3*np.floor(e/2.3)) % 8) > 1.2)+(n.at(X*.4, Y*.4)-.5)*.2, .4); a.fill(ok & (e >= 7) & (e < 8.2), INK, 0, 0)
    x = -6+k*17.; 
    while x < W+10:
        w = 17+rng.integers(0, 4)*2.5; x += w/2; g = ridge(x)+off+3*np.sin(x*.03+k*2)+1.4; castle = abs(x-550) < (100 if k == 0 else 92 if k == 1 else 116); mill = k == 0 and (abs(x-218) < 24 or abs(x-882) < 24)
        if not castle and not mill:
            if rng.random() < .7: house(x, g, w, [15, 19, 22][rng.integers(0, 3)]-(3 if k == 0 else 0), WALLS[rng.integers(0, 3)], rng.random() < .5)
            else: tree(x, g, 5.5+rng.random()*2, rng.random() < .5)
        x += w/2+6+rng.random()*5
        if rng.random() < .28 and not castle and not mill: tree(x+2, ridge(x+2)+off+3*np.sin((x+2)*.03+k*2)+1.4, 4.6, rng.random() < .6); x += 11
for x in (218, 882): # two mills, on the crest
    g = ridge(x)+19; b = poly(X, Y, [(x-9.5, g), (x+9.5, g), (x+6, g-36), (x-6, g-36)]); a.fill((np.abs(X-x) < 15) & (np.abs(Y-g) < 2.2), LEAF, .08, .3); a.relief(b, WALLS[1], 8, .56, .6, .2, INK, .15); a.fill((b < 0) & (Y > g-4), ROCK, .45, .5); a.relief(poly(X, Y, [(x-9, g-35), (x+9, g-35), (x, g-48)]), CLAY, 5, .52, .6, .3, INK); window(x, g-22, 3, 5); a.fill((np.abs(X-x) < 2.6) & (Y > g-10) & (Y < g), INK, 0, 0)
    for q in range(4):
        an = .5+q*np.pi/2; ux, uy = np.cos(an), np.sin(an); s = (X-x)*ux+(Y-g+36)*uy; t = -(X-x)*uy+(Y-g+36)*ux; sail = np.maximum(np.abs(t-2.4)-2.7, np.maximum(7-s, s-25)); a.fill((np.abs(t) < 1.1) & (s > 0) & (s < 26), INK, 0, 0); a.fill((sail < 1.2) & (sail >= 0), INK, 0, 0); a.fill(sail < 0, ROCK, .84-.14*(np.floor(s) % 5 == 0), .2)
    a.relief(circ(X, Y, x, g-36, 2.6), CLAY, 2, .6, .5, .4, INK)
# the rock the castle is built on
top = 232; plinth = poly(X, Y, [(462, top), (638, top), (652, 256), (664, 290), (436, 290), (448, 256)]); rag = plinth+(n.fbm(X*.09, Y*.09)-.5)*9; a.relief(np.maximum(rag, top-Y), ROCK, 12, .44, .6, .15, INK, .5); moss = (rag < 0) & (Y > 264+10*n.fbm(X*.06, Y*0+3)); a.fill(moss, LEAF, .48+(lump-.5)*.5, .9)
for i, x in enumerate(range(446, 660, 12)): tree(x, 272+5*np.sin(i*2.1), 6+i % 3, i % 4 == 0)
im = a.out(); C = Image.open('scripts/art/corrida-castle.png').convert('RGBA'); im.alpha_composite(C, (440, 0)); im.save('public/arena/art/corrida/city.webp', lossless=True, quality=100, method=6)
cg = Image.open('scripts/art/corrida-castle-glow.png').convert('RGBA'); G = Image.new('RGBA', (W, H), (0, 0, 0, 0)); G.paste((255, 255, 255, 255), (0, 0), glow); G.alpha_composite(cg, (440, 0)); G.save('public/arena/art/corrida/city-glow.webp', lossless=True, quality=100, method=6)
b = Image.new('RGBA', (W, H), (120, 160, 220, 255)); b.alpha_composite(im); b.save('/tmp/lu/city.png')
