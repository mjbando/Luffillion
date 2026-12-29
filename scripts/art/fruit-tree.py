"""The Devil Fruit Tree: its garden, the menu picture, ordinary fruits, buds and the pages of the fruit book. python3 scripts/art/fruit-tree.py"""
import sys, importlib.util; sys.path.insert(0, 'scripts/art'); from davy_kit import *
P = importlib.util.module_from_spec(sp := importlib.util.spec_from_file_location('packs', 'scripts/art/davy-packs.py')); sp.loader.exec_module(P)
STAR = np.random.default_rng(3); OUT = 'public/art/fruits/'; INK = P.INK; GOLD = P.GOLD
save = lambda im, n: (im.save(OUT+n+'.png'), im)[1]
NIGHT = ramp('#04061c', '#080c34', '#0e1a54', '#173078', '#24509a', '#3c80b8', '#6cb8cc', '#b0e8d8', '#f0fff0')
BARK = ramp('#0a0614', '#1a0e24', '#301a34', '#4e2c40', '#744654', '#a06c64', '#cc9c7c', '#f4d4a0')
LEAF = ramp('#04141c', '#07282c', '#0b4440', '#12685a', '#1e9470', '#48c488', '#94eca0', '#e0ffc4')
MOSS = ramp('#04101c', '#081e2c', '#0e343c', '#17524a', '#287a56', '#54a868', '#98d884')
STONE = ramp('#070a1c', '#10183a', '#1e2c56', '#344a78', '#567298', '#88a4bc', '#c4d8dc')
WATER = ramp('#040a28', '#071848', '#0c2c70', '#164c98', '#2c80bc', '#68c4d4', '#d8fff0')
def curve(pts, n=80):
    A = np.array(pts, float); t = np.linspace(0, len(A)-1.001, n); i = t.astype(int); f = (t-i)[:, None]; g = lambda k: A[np.clip(i+k, 0, len(A)-1)]
    return .5*((2*g(0))+(-g(-1)+g(1))*f+(2*g(-1)-5*g(0)+4*g(1)-g(2))*f**2+(-g(-1)+3*g(0)-3*g(1)+g(2))*f**3)
def limb(a, pts, r0, r1, r=BARK, swirl=.5, glow=None, base=.42):
    """A branch along a curve, with bark that twists around it."""
    X, Y = a.x, a.y; C = curve(pts, 110); R = r0+(r1-r0)*np.linspace(0, 1, 110)**.8; pad = r0+4; x0, x1, y0, y1 = int(max(0, C[:, 0].min()-pad)), int(min(a.w, C[:, 0].max()+pad)), int(max(0, C[:, 1].min()-pad)), int(min(a.h, C[:, 1].max()+pad))
    if x1 <= x0 or y1 <= y0: return
    xs, ys = X[y0:y1, x0:x1], Y[y0:y1, x0:x1]; D = np.stack([np.hypot(xs-c[0], ys-c[1])-q for c, q in zip(C, R)]); k = D.argmin(0); d = D.min(0); T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]+1e-6; side = ((xs-C[k, 0])*-T[k, 1]+(ys-C[k, 1])*T[k, 0])/np.maximum(R[k], .5)
    nx, ny = -T[k, 1]*side, T[k, 0]*side; lit = base+(-nx*.42-ny*.5)*.6-.12*side**2+.15*swirl*np.sin(side*3.1+k*.34)+(a.n.fbm(xs*.22, ys*.22)-.5)*.2
    full = np.full(X.shape, 9.); full[y0:y1, x0:x1] = d; t = np.zeros(X.shape); t[y0:y1, x0:x1] = lit; a.fill((full < 1) & (full >= 0), INK, 0, 0); a.fill(full < 0, r, t, .8)
    if glow is not None: g = np.zeros(X.shape, bool); g[y0:y1, x0:x1] = (np.abs(np.sin(side*1.5+k*.17)) < .1) & (d < -1) & (R[k] > 3); a.fill(g, glow, .8, .5)
def clump(a, cx, cy, r, seed, tone=.5):
    """A cloud of leaves with a spiral combed through it, the way a devil fruit is patterned."""
    X, Y = a.x, a.y; ang = np.arctan2(Y-cy, X-cx); q = np.hypot(X-cx, (Y-cy)*1.18); edge = r*(1+.1*np.sin(ang*7+seed)+.07*np.sin(ang*13+seed*2))+(a.n.fbm(X*.2+seed, Y*.2)-.5)*5; m = q < edge
    if not m.any(): return
    sw = np.sin(q*.62-ang*2+seed); lit = tone+(-(X-cx)*.35-(Y-cy)*.62)/r*.36+.13*sw+(a.n.fbm(X*.3+seed*9, Y*.3)-.5)*.42; a.fill(grow(m) & ~m, INK, 0, 0); a.fill(m, LEAF, lit, .9)
    sp = m & (a.n.at(X*.9+seed*3, Y*.9) > .8) & (lit > tone+.05); a.fill(sp, LEAF, np.minimum(1, lit+.3), 0)
def swirl(a, cx, cy, r, col, t=.9, w=.17, turns=2.2, flip=1):
    X, Y = a.x, a.y; q = np.hypot(X-cx, Y-cy); ang = np.arctan2(Y-cy, (X-cx)*flip); u = (q/r*turns-ang/(2*np.pi)) % 1; a.fill((q < r) & (u < w), col, t, .3)
# Where the fruits hang, from the middle of the picture: the screen puts the real buttons here.
HANG = [(-72, 104), (-46, 128), (-22, 98), (0, 136), (24, 104), (48, 130), (74, 102), (0, 76)]
def garden(w=600, h=300):
    a = Art(w, h, 14); X, Y, n = a.x, a.y, a.n; cx, gy = w/2, 238
    a.fill(True, NIGHT, .16+.5*np.exp(-(((X-cx)/190)**2+((Y-96)/120)**2))+(n.fbm(X*.014, Y*.05, 5)-.5)*.34)
    for i in range(170): x, y = STAR.random()*w, STAR.random()*190; a.fill((np.abs(X-x) < .6) & (np.abs(Y-y) < .6) & (a.T < .5), NIGHT, .75+.25*(i % 3 == 0), 0)
    moon = np.hypot(X-cx, Y-92); a.fill(moon < 88, NIGHT, .8-.13*sm(0, 88, moon)+(n.fbm(X*.05, Y*.05)-.5)*.2); swirl(a, cx, 92, 86, NIGHT, .97, .2, 3.1); a.light(.16*sm(112, 88, moon), (moon >= 88) & (moon < 112))
    for k, (y0, amp, t) in enumerate(((198, 20, .3), (214, 13, .2))): ridge = y0-amp*(n.fbm(X*.013+k*7, X*0+k, 4)*2-.6)-12*sm(80, 300, np.abs(X-cx)); a.fill(Y > ridge, NIGHT, t-.1*sm(0, 40, Y-ridge)); 
    a.fill(Y > gy-14, WATER, .3+.3*np.exp(-((X-cx)/80)**2)*(np.sin(Y*1.3+n.at(X*.07, Y*.6)*7) > .1)+.12*np.sin(Y*.9+X*.03)); 
    isle = gy-2+((X-cx)/185)**4*40+3*np.sin(X*.07)+2*np.sin(X*.19); a.fill((Y > isle-1) & (Y < isle), INK, 0, 0); a.fill(Y > isle, MOSS, .62-.5*sm(0, 46, Y-isle)+(n.fbm(X*.12, Y*.2)-.5)*.42+.2*np.exp(-((X-cx)/90)**2)); a.fill((Y > isle) & (Y < isle+2.2), MOSS, .95-.3*sm(60, 170, np.abs(X-cx)), 0)
    # far trees, leaning in
    for s in (-1, 1):
        for d, y, r in ((286, 60, 60), (232, 34, 40), (270, 130, 38)): clump(a, cx+s*d, y, r, d*.1+s, .2)
        limb(a, [(cx+s*300, 300), (cx+s*276, 210), (cx+s*284, 130), (cx+s*262, 60)], 15, 7, base=.22)
        clump(a, cx+s*300, 96, 34, 3+s, .26)
    # the tree: a trunk that coils, seven boughs, a crown of spirals
    for x, y, r, s in ((-64, 40, 40, 1), (64, 38, 42, 2.4), (-22, 20, 42, 4), (28, 18, 42, 5.5), (-108, 66, 32, 7), (110, 64, 33, 8), (0, 44, 44, 9.3)): clump(a, cx+x, y, r, s, .36)
    for pts, r0, r1 in (([(-10, 150), (-34, 112), (-70, 92), (-108, 84), (-122, 96)], 12, 2), ([(12, 150), (36, 110), (74, 90), (112, 82), (126, 94)], 12, 2), ([(-6, 140), (-22, 92), (-50, 62), (-78, 58)], 10, 2), ([(8, 138), (24, 90), (52, 58), (82, 56)], 10, 2), ([(0, 140), (-4, 90), (6, 52), (-6, 30)], 12, 3)): limb(a, [(cx+x, y) for x, y in pts], r0, r1)
    for x in (-1, 1):
        for pts in ([(10, 214), (34, 232), (64, 238), (92, 250)], [(8, 220), (22, 242), (34, 262)], [(12, 206), (44, 222), (84, 228), (118, 232), (134, 240)]): limb(a, [(cx+x*p, y) for p, y in pts], 9, 1.5)
    limb(a, [(cx-2, 238), (cx+6, 218), (cx-8, 186), (cx+6, 154), (cx, 128)], 25, 15, swirl=1.1, glow=LEAF)
    foot = isle+1+2.4*np.sin(X*.5); a.fill((Y > foot) & (np.abs(X-cx) < 34), MOSS, .74-.4*sm(0, 40, Y-foot)+(n.fbm(X*.12, Y*.2)-.5)*.42); a.fill((Y > foot) & (Y < foot+2) & (np.abs(X-cx) < 34), MOSS, .95, 0)
    a.fill(circ(X, Y, cx, 190, 13) < 1.5, INK, 0, 0); a.fill(circ(X, Y, cx, 190, 13) < 0, LEAF, .12); swirl(a, cx, 190, 12.5, LEAF, 1, .34, 2.2)
    for x, y, r, s in ((-88, 60, 27, 11), (90, 58, 28, 12), (-46, 34, 29, 13), (48, 32, 30, 14), (0, 22, 31, 15), (-118, 84, 20, 16), (120, 82, 21, 17), (-20, 54, 20, 18), (24, 54, 20, 19)): clump(a, cx+x, y, r, s, .56)
    for x, y in HANG: # a stalk down to every fruit
        c = curve([(cx+x*.9, y-34), (cx+x+2, y-18), (cx+x, y-3)], 40); d = np.minimum.reduce([np.hypot(X-p, Y-q) for p, q in c]); a.fill(d < 1.7, INK, 0, 0); a.fill(d < .8, LEAF, .66, 0)
        for s in (-1, 1): qx, qy = rot(X, Y, cx+x+s*5, y-9, s*.7); lf = np.hypot((qx-cx-x-s*5), (qy-y+9)*2.3)-5; a.fill((lf < 1) & (lf >= 0), INK, 0, 0); a.fill(lf < 0, LEAF, .6-.06*(qy-y+9), .4)
    # shrine stones and lanterns round the roots
    for x, y, hh in ((-142, 258, 28), (142, 258, 28), (-92, 268, 18), (92, 268, 18)):
        s = box(X, Y, cx+x, y-hh/2, 7, hh/2, 3); a.relief(s, STONE, 5, .42, .5, .2, INK, .3); swirl(a, cx+x, y-hh+8, 5, LEAF, .95, .36, 1.6)
        a.fill(np.hypot(X-cx-x, (Y-y)*3) < 11, MOSS, .5+(n.at(X*.5, Y*.5)-.5)*.5)
    for i in range(130): # grass and small flowers
        x = cx+((i*0.618) % 1-.5)*360; y = gy+2+((x-cx)/185)**4*40+((i*.37) % 1)*46; k = .5+.4*np.exp(-((x-cx)/90)**2); a.fill((np.abs(X-x) < .7) & (Y < y) & (Y > y-3-(i % 3)*1.6), MOSS, k, 0)
        if i % 5 == 0: a.fill(np.abs(X-x)+np.abs(Y-y+5) < 1.7, [P.FLESH, GOLD, P.GLASS][i % 3], .85, 0)
    a.light(.13*np.exp(-(((X-cx)/110)**2+((Y-190)/70)**2))); a.light(-.34*sm(190, 330, np.abs(X-cx))); a.light(-.2*sm(262, 300, Y)); return save(a.out().convert('RGB'), 'garden')
# ---- ordinary fruits, before anything is reborn in them (44x48, like the devil fruits) ----
AP = ramp('#2c0410', '#64081c', '#a4142a', '#e23c3a', '#ff7c5c', '#ffc09c', '#fff4e4'); PEAR = ramp('#1c2404', '#3e4c08', '#6c800c', '#a4b81c', '#d8e04c', '#f8f89c', '#ffffe8'); OR = ramp('#3c1002', '#7c2804', '#c44c04', '#f88414', '#ffb848', '#ffe098', '#fffbe8'); BA = ramp('#3c2404', '#7c5008', '#c48c10', '#f4c82c', '#ffe868', '#fff8b4', '#ffffee'); GR = ramp('#140430', '#30105c', '#582490', '#8a48c4', '#bc80ec', '#e4c0ff', '#fdf4ff'); PK = ramp('#4c0c1c', '#8c2430', '#d0504c', '#f88c74', '#ffbc9c', '#ffe0cc', '#fffaf4'); GN = ramp('#04200c', '#0a4418', '#147028', '#30a03c', '#6cd05c', '#b8f498', '#f4ffe4'); STEM = ramp('#140a06', '#3a2010', '#6c4420', '#a8783c')
def plain(name):
    a = Art(44, 48, 5); X, Y = a.x, a.y; c = 22; R = lambda s, r, b=11, base=.52: a.relief(s, r, b, base, .62, .5, INK, .08)
    def stem(x0, y0, x1, y1, leaf=1): a.relief(seg(X, Y, x0, y0, x1, y1, 1.7, 1.2), STEM, 1.6, .6, .5, .2, INK); q = rot(X, Y, x1+leaf*6, y1+1, leaf*.5); leaf and a.relief(np.hypot(q[0]-x1-leaf*6, (q[1]-y1-1)*2.2)-6, GN, 2.6, .58, .5, .3, INK)
    if name == 'apple': stem(c, 14, c+2, 6); R(U(np.hypot((X-c+6), (Y-28)*.92)-13, np.hypot((X-c-6), (Y-28)*.92)-13), AP); a.fill(np.hypot(X-c, (Y-15.5)*2) < 4, AP, .1, .4)
    if name == 'pear': stem(c, 9, c+2, 3); d1, d2 = np.hypot(X-c, Y-32)-13.4, np.hypot(X-c, Y-17)-7.6; k = 7; hh = np.clip(.5+.5*(d2-d1)/k, 0, 1); R(d2*(1-hh)+d1*hh-k*hh*(1-hh), PEAR); [a.fill(np.hypot(X-x, Y-y) < .8, PEAR, .34, 0) for x, y in ((16, 34), (24, 38), (28, 30), (20, 28), (25, 20))]
    if name == 'orange': stem(c, 12, c+1, 7); R(np.hypot(X-c, Y-28)-15.5, OR, 13); a.light(np.where((np.hypot(X-c, Y-28) < 14) & (a.n.at(X*.8, Y*.8) > .72), -.12, 0)); a.fill(np.hypot(X-c, (Y-14.5)*1.8) < 2.6, OR, .2, 0)
    if name == 'banana':
        for off in (0, 7): g = np.hypot(X-34+off, Y-6-off*.3); an = np.arctan2(Y-6-off*.3, X-34+off); R(np.maximum(np.abs(g-25+off*.4)-5.6+2.6*np.abs(an-1.9), np.maximum(.95-an, an-2.8)*20), BA, 5); 
        a.relief(seg(X, Y, 9, 13, 14, 8, 2.6, 3), STEM, 2.4, .55, .5, .2, INK)
    if name == 'grapes':
        stem(c, 11, c+3, 4)
        for y, L in ((38, (0,)), (32, (-5, 5)), (26, (-9.5, 0, 9.5)), (19, (-13, -4.5, 4.5, 13)), (15, (-8, 0, 8))): [R(circ(X, Y, c+x, y, 5.7), GR, 5) for x in L]
    if name == 'pineapple':
        [a.relief(poly(X, Y, [(c-3+i*.5, 19), (c+3+i*.5, 19), (c+i*4.6, 3+abs(i)*2.4)]), GN, 2.4, .56, .5, .3, INK) for i in (-2, 2, -1, 1, 0)]; s = np.hypot((X-c)*1.16, (Y-31)*.95)-14; R(s, BA, 10); a.light(np.where((s < -1) & (((X+Y) % 7 < 1.3) | ((X-Y) % 7 < 1.3)), -.3, 0))
    if name == 'melon': stem(c, 13, c+3, 7, -1); R(np.hypot((X-c)*.96, (Y-29))-15.5, GN, 12); a.light(np.where(np.hypot((X-c)*.96, Y-29) < 14.6, -.26*(np.sin(np.arcsin(np.clip((X-c)/15.8/np.sqrt(np.clip(1-((Y-29)/15.8)**2, .02, 1)), -1, 1))*9+a.n.at(X*.4, Y*.4)*1.4) > .35), 0))
    if name == 'peach': stem(c, 15, c+1, 9); R(U(np.hypot((X-c+3), (Y-28))-14, np.hypot((X-c-3), (Y-28))-14), PK, 12); a.light(np.where((np.abs(X-c-1.5-(Y-28)**2*.012) < .8) & (Y < 34) & (Y > 14), -.26, 0))
    return save(a.out(), 'plain-'+name)
def bud(name, r):
    """What is coming next on the tree, still closed. Its colour gives the rarity away."""
    a = Art(30, 36, 8); X, Y = a.x, a.y; a.relief(seg(X, Y, 15, 9, 16, 1, 1.4, 1), STEM, 1.4, .6, .5, .2, INK); d1 = np.hypot(X-15, Y-20)-9; tip = poly(X, Y, [(15, 34), (7.5, 23), (22.5, 23)]); a.relief(U(d1, tip), r, 7, .5, .6, .5, INK); swirl(a, 15, 21, 8, r, .92, .24, 1.5)
    for s in (-1, 0, 1): a.relief(poly(X, Y, [(15+s*4-4, 11), (15+s*4+4, 11), (15+s*7.6, 20+(s == 0)*2)]), GN, 2.6, .55, .5, .3, INK)
    return save(a.out(), 'bud-'+name)
# ---- a page of the book, one kind for every rarity ----
PAPER = ramp('#2c1a0e', '#5c3c20', '#94703f', '#c8a468', '#e6cc94', '#f6e6bc', '#fffaea'); DUSK = ramp('#0a0410', '#1c0a1e', '#341430', '#54203c', '#7c3448', '#b06058', '#f0b088'); SKY = ramp('#04082a', '#0a1650', '#143080', '#2458ac', '#4c94d4', '#98d8f4', '#f0ffff'); CRIM = ramp('#26020c', '#5a0618', '#a00f2a', '#e2324a', '#ff7486', '#ffc0c4', '#fff4f2'); PEARL = ramp('#2a3a66', '#5a74a8', '#92b0da', '#c4dcf6', '#e6f4ff', '#ffffff')
KIND = {'common': (PAPER, P.IRON, P.SAIL), 'uncommon': (PAPER, GN, GN), 'rare': (PAPER, P.STEEL, P.BLUE), 'epic': (PAPER, P.VIOL, GR), 'legendary': (PAPER, GOLD, OR), 'mythic': (DUSK, GOLD, CRIM), 'celestial': (SKY, PEARL, SKY), 'creator': (SKY, GOLD, GOLD)}
def page(name, i):
    paper, metal, tint = KIND[name]; W, H = 104, 148; a = Art(W, H, 40+i); X, Y, n, cx = a.x, a.y, a.n, W/2; rough = (n.fbm(X*.25, Y*.25)-.5)*(5 if i < 2 else 2.4); body = box(X, Y, cx, H/2+3, 46, 67, 3)+rough; a.fill(body < 1.4, INK, 0, 0); dark = name in ('mythic', 'celestial', 'creator')
    a.fill(body < 0, paper, (.3 if dark else .76)+(n.fbm(X*.05, Y*.05, 5)-.5)*.34-.3*sm(-9, 0, body)+(n.at(X*.9, Y*.3)-.5)*.05, .8); cy = 55
    r = np.hypot(X-cx, Y-cy); a.fill((r < 35) & (body < -3), tint, .3+.5*sm(36, 6, r)+.09*np.sign(P.rays(X, Y, cx, cy, 10, i))*sm(6, 24, r)); u = (r/35*2.4-np.arctan2(Y-cy, X-cx)/(2*np.pi)) % 1; a.light(.13*(u < .3), r < 34); a.relief(ring(X, Y, cx, cy, 35.5, 1.7+.15*i), metal, 2, .56, .55, .45, INK)
    if i >= 2: [a.relief(circ(X, Y, cx+np.cos(g)*35.5, cy+np.sin(g)*35.5, 2.6+.2*i), GOLD if metal is not GOLD else tint, 2.6, .62, .55, .5, INK) for g in np.arange(8 if i > 3 else 4)*np.pi/(4 if i > 3 else 2)+np.pi/4]
    # sprigs up the sides: a bare twig on a common, thick boughs on a legendary
    if name not in ('celestial', 'creator'):
        for s in (-1, 1):
            c = curve([(cx+s*40, 128), (cx+s*(43+i*.3), 104), (cx+s*(40+i*.5), 88)], 50); d = np.minimum.reduce([np.hypot(X-p, Y-q) for p, q in c]); a.fill(d < 1.6, INK, 0, 0); a.fill(d < .8, STEM, .8, 0); L = 2+i
            for k in range(L): p, q = c[int(8+k*40/L)]; g = s*(.9 if k % 2 else -.5)-.5; lx, ly = p+(4.2 if k % 2 else -4.2), q-3; qx, qy = rot(X, Y, lx, ly, g); a.relief(np.hypot(qx-lx, (qy-ly)*2.1)-4.6-.25*i, metal if i > 3 else tint, 2.4, .56, .5, .35, INK)
    else:
        for k in range(26): x, y = 10+(k*37 % 84), 92+(k*23 % 48); a.fill((np.abs(X-x)+np.abs(Y-y)) < (1.7 if k % 5 == 0 else .9), PEARL, .95, 0)
    py = 97; a.relief(U(box(X, Y, cx, py, 38, 8.4, 2), poly(X, Y, [(cx-46, py), (cx-37, py-6), (cx-37, py+6)]), poly(X, Y, [(cx+46, py), (cx+37, py+6), (cx+37, py-6)])), metal, 3, .5, .55, .4, INK, .1); a.fill(box(X, Y, cx, py, 35, 5.6, 1) < 0, tint, .1+.1*sm(6, -6, Y-py), .5)
    if i >= 1:
        for sx in (-1, 1):
            for sy, y in ((-1, 10), (1, H-7)): x = cx+sx*42; a.relief(poly(X, Y, [(x+sx*4, y+sy*4), (x-sx*(8+i*2), y+sy*4), (x-sx*3, y-sy*1.5), (x-sx*1, y-sy*3), (x+sx*4, y-sy*(8+i*2))]), metal, 3, .54, .55, .45, INK); i > 2 and a.relief(circ(X, Y, x, y, 2.4), tint, 2.4, .66, .55, .5, INK)
    if i >= 4: # a crest over the top
        c = 8; [a.relief(poly(X, Y, [(cx+s*4, c+4), (cx+s*13, c-3), (cx+s*(26+k*4), c-5+k*4), (cx+s*(20+k*3), c+3+k*2)]), metal, 2.6, .56, .55, .45, INK) for s in (-1, 1) for k in (1, 0)]; a.relief(circ(X, Y, cx, c+2, 6.4), metal, 4, .55, .6, .45, INK); a.relief(circ(X, Y, cx, c+2, 3.8), CRIM if name == 'legendary' else tint, 3.8, .62, .6, .6, INK)
    if name == 'mythic': # the edges are still burning
        f = body+3+(n.fbm(X*.3, Y*.3-3)-.5)*5; a.fill((np.abs(f) < 1.6) & (body < 0), OR, .55+.4*n.at(X*.7, Y*.7), .4)
    return save(a.out(), 'page-'+name)
def cover():
    """The back of a page, before it turns over."""
    W, H = 104, 148; a = Art(W, H, 77); X, Y, n, cx, cy = a.x, a.y, a.n, W/2, H/2+3; L = ramp('#04140f', '#08281e', '#0e4432', '#17654a', '#2a8c64', '#5cc090', '#c0f4cc'); b = box(X, Y, cx, cy, 46, 67, 4); a.fill(b < 1.4, INK, 0, 0); a.relief(b, L, 5, .46, .4, .15, None, .3); a.fill(np.abs(b+6) < .9, GOLD, .75, 0); a.fill(np.abs(b+9) < .5, GOLD, .5, 0)
    q = np.hypot(X-cx, Y-cy); u = (q/31*2.3-np.arctan2(Y-cy, X-cx)/(2*np.pi)) % 1; a.fill(q < 33, L, .12, .6); a.relief(ring(X, Y, cx, cy, 33, 2.2), GOLD, 2.2, .56, .55, .45, INK); a.relief(np.where(q < 29, np.abs(u-.5)*q*.42-3.0+q*.02, 9), GOLD, 2.4, .5, .55, .4, INK)
    for sx in (-1, 1):
        for sy in (-1, 1): x, y = cx+sx*36, cy+sy*57; a.relief(poly(X, Y, [(x+sx*5, y+sy*5), (x-sx*14, y+sy*5), (x-sx*3, y-sy*3), (x+sx*5, y-sy*14)]), GOLD, 3, .54, .55, .45, INK); a.relief(circ(X, Y, x, y, 2.6), GN, 2.6, .66, .5, .5, INK)
    return save(a.out(), 'page-back')
def banner(G):
    im = G.crop((300-212, 26, 300+212, 158)).convert('RGBA'); L = ['apple', 'pear', 'orange', 'banana', 'grapes', 'pineapple', 'melon', 'peach']; hang(im, 212, -26, L); return save(im.convert('RGB'), 'menu')
def hang(im, cx, dy, L):
    for (x, y), nme in zip(HANG, L): im.alpha_composite(Image.open(OUT+f'plain-{nme}.png').resize((33, 36), 0), (cx+x-16, y+dy-6))
if __name__ == '__main__':
    N = ['apple', 'pear', 'orange', 'banana', 'grapes', 'pineapple', 'melon', 'peach']; F = [plain(k) for k in N]; B = [bud(k, r) for k, r in (('common', P.SAIL), ('uncommon', GN), ('rare', P.BLUE), ('epic', GR), ('legendary', GOLD), ('mythic', CRIM), ('celestial', ramp('#06061c', '#16165a', '#3440b0', '#6c84f4', '#a8d4ff', '#e4faff', '#ffffff')))]; G = garden(); Z = [page(k, i if i < 6 else 6) for i, k in enumerate(KIND)]+[cover()]; M = banner(G)
    S = Image.new('RGBA', (980, 640), '#10143a'); S.paste(G, (5, 5)); hang(S, 305, 5, N); [S.alpha_composite(f, (615+(i % 4)*50, 5+(i//4)*54)) for i, f in enumerate(F)]; [S.alpha_composite(b, (615+i*36, 125)) for i, b in enumerate(B)]; [S.alpha_composite(z, (5+i*107, 315)) for i, z in enumerate(Z)]; S.paste(M, (5, 480)); S.resize((1960, 1280), 0).save('/tmp/rl/art.png')
