"""Card frames, job scenes, card backs, job badges and the menu picture. python3 scripts/art/davy-cards.py"""
import sys, importlib.util; sys.path.insert(0, 'scripts/art'); from davy_kit import *
P = importlib.util.module_from_spec(sp := importlib.util.spec_from_file_location('packs', 'scripts/art/davy-packs.py')); sp.loader.exec_module(P)
from types import SimpleNamespace
OUT = 'public/art/deck/'; INK = P.INK; W, H = 92, 132; X0, Y0, X1, Y1 = 4, 9, 88, 129  # the card itself; the rest is room for crests
CRIM = ramp('#26020c', '#5a0618', '#a00f2a', '#e2324a', '#ff7486', '#ffc0c4', '#fff4f2'); SKY = ramp('#062038', '#0c4a72', '#1a86b4', '#50c4e6', '#a4ecff', '#e2fbff', '#ffffff'); COAL = ramp('#0a0510', '#1c0e20', '#381c34', '#5a3048', '#86506a', '#c890a0', '#ffe4e4'); PEARL = ramp('#2a3a66', '#5a74a8', '#92b0da', '#c4dcf6', '#e6f4ff', '#ffffff')
K = {'common': (P.IRON, P.SAIL, P.IRON), 'uncommon': (P.COPPER, P.SEA, P.JADE), 'rare': (P.STEEL, P.BLUE, P.GLASS), 'epic': (P.VIOL, P.STORM, P.FLESH), 'legendary': (P.GOLD, P.SUN, P.RED), 'mythic': (CRIM, COAL, P.GOLD), 'celestial': (PEARL, SKY, P.GOLD)}
save = lambda im, n: (im.save(OUT+n+'.png'), im)[1]
def star(X, Y, cx, cy, r, k=5, q=.42, off=-np.pi/2): return poly(X, Y, [(cx+np.cos(off+i*np.pi/k)*(r if i % 2 == 0 else r*q), cy+np.sin(off+i*np.pi/k)*(r if i % 2 == 0 else r*q)) for i in range(k*2)])
def frame(name, i):
    m, foil, gem = K[name]; a = Art(W, H, 30+i); X, Y, cx = a.x, a.y, W/2; body = box(X, Y, cx, (Y0+Y1)/2, (X1-X0)/2-1, (Y1-Y0)/2-1, 5); win = box(X, Y, cx, 53, 35, 38, 3)
    a.fill(body < 1, INK, 0); a.relief(I(body, -win), m, 3.2, .5, .55, .4, None, .14); a.fill((win > -.0) & (win < 1.4), INK, 0); inner = np.abs(body+4.4); a.fill((inner < .6) & (win > 2), foil, .8, 0)
    # name plate and the strip for its rarity
    a.fill(box(X, Y, cx, 109, 37, 17, 2) < 1, INK, 0); a.fill(box(X, Y, cx, 109, 37, 17, 2) < 0, foil, .16+.2*sm(128, 92, Y)+(a.n.fbm(X*.08, Y*.2)-.5)*.2); a.relief(U(box(X, Y, cx, 93.5, 39.5, 2.6, 1), poly(X, Y, [(cx-7, 95), (cx+7, 95), (cx, 100)])), m, 2.4, .54, .55, .4, INK, .1)
    a.fill((np.abs(Y-114.5) < .6) & (np.abs(X-cx) < 33), foil, .62, 0); a.fill((np.abs(Y-114.5)+np.abs(X-cx)) < 2.6, m, .9, 0)
    # corners get richer with every rarity
    for sx in (-1, 1):
        for sy, y in ((-1, Y0+4), (1, Y1-4)):
            x = cx+sx*38; 
            if i == 0: a.relief(circ(X, Y, x, y, 2.8), m, 2.8, .6, .6, .5, INK)
            else: a.relief(poly(X, Y, [(x+sx*3.5, y+sy*3.5), (x-sx*(9+i), y+sy*3.5), (x-sx*4, y-sy*2), (x-sx*2, y-sy*4), (x+sx*3.5, y-sy*(9+i))]), m, 3, .56, .55, .45, INK); a.relief(circ(X, Y, x, y, 2.2+.12*i), gem, 2.4, .6, .6, .5, INK)
    if name == 'uncommon': a.relief(U(*[seg(X, Y, cx, Y0+2, cx+dx, Y0-2-abs(dx)*-.12, 2.6, 1) for dx in (-9, 9)]), m, 2.4, .56, .55, .4, INK); a.relief(circ(X, Y, cx, Y0+2, 3.4), gem, 3.4, .6, .6, .5, INK)
    if name == 'rare': a.relief(U(poly(X, Y, [(cx-14, Y0+2), (cx-7, Y0-3), (cx, Y0-6), (cx+7, Y0-3), (cx+14, Y0+2), (cx, Y0+6)])), m, 3, .56, .55, .4, INK); a.relief(poly(X, Y, [(cx, Y0-4), (cx+4, Y0+1), (cx, Y0+6), (cx-4, Y0+1)]), gem, 3, .6, .6, .5, INK)
    if name == 'epic':
        for sg in (-1, 1): a.relief(U(seg(X, Y, cx+sg*3, Y0+2, cx+sg*13, Y0-1, 3.2, 2.4), seg(X, Y, cx+sg*13, Y0-1, cx+sg*19, Y0-6, 2.4, .8), seg(X, Y, X1*(sg > 0)+X0*(sg < 0)-sg*2, 46, X1*(sg > 0)+X0*(sg < 0)+sg*2, 38, 2.8, .8)), m, 2.6, .56, .55, .4, INK)
        a.relief(circ(X, Y, cx, Y0+1, 5), gem, 4.6, .56, .6, .5, INK)
    if name == 'legendary':
        c = Y0+1; a.relief(poly(X, Y, [(cx-13, c+4), (cx-16, c-6), (cx-7, c-2), (cx, c-9), (cx+7, c-2), (cx+16, c-6), (cx+13, c+4)]), m, 3.4, .58, .6, .45, INK); [a.relief(circ(X, Y, cx+q, c+1.4, 1.9), gem if q == 0 else P.STEEL, 1.9, .6, .6, .5, INK) for q in (-7, 0, 7)]
        for sg in (-1, 1): a.relief(U(*[seg(X, Y, cx+sg*42, 42+k*7, cx+sg*(45.6-k*.6), 37+k*7, 2.4, 1) for k in range(3)]), m, 2.4, .56, .55, .45, INK)
    if name == 'mythic':
        for q, h in ((-22, 5), (-14, 8), (-6, 6), (6, 6), (14, 8), (22, 5)): a.relief(poly(X, Y, [(cx+q-4, Y0+3), (cx+q-1+q*.03, Y0-h+3), (cx+q+q*.09, Y0-h), (cx+q+2, Y0-1), (cx+q+4, Y0+3)]), m, 2.6, .6, .5, .4, INK)
        a.relief(star(X, Y, cx, Y0+1, 8, 4, .5), gem, 3.4, .6, .6, .5, INK); a.relief(circ(X, Y, cx, Y0+1, 2.4), CRIM, 2.4, .6, .6, .5, INK)
        for sg in (-1, 1): a.relief(U(*[poly(X, Y, [(cx+sg*40, 34+k*9), (cx+sg*45.6, 28+k*9), (cx+sg*42, 42+k*9)]) for k in range(4)]), m, 2.4, .6, .5, .4, INK)
    if name == 'celestial':
        a.relief(I(ring(X, Y, cx, Y0+4, 10.4, 1.5), Y-Y0-4), gem, 1.5, .62, .55, .5, INK); a.relief(star(X, Y, cx, Y0, 7.5, 4, .34), m, 3, .74, .5, .5, INK)
        for sg in (-1, 1): a.relief(U(*[seg(X, Y, cx+sg*(12+k*2), Y0+3-k*.6, cx+sg*(24-k*3), Y0-1-k*2.6, 2.1, .8) for k in range(3)]), m, 2, .74, .5, .4, INK); a.relief(U(*[star(X, Y, cx+sg*43.4, 40+k*14, 3.6, 4, .36) for k in range(3)]), gem, 2, .66, .5, .5, INK)
    a.R[win < 0] = -1; return save(a.out(), f'frame-{name}')
def back(name, i):
    m, foil, gem = K[name]; a = Art(W, H, 60+i); X, Y, cx, cy = a.x, a.y, W/2, 69; body = box(X, Y, cx, (Y0+Y1)/2, (X1-X0)/2-1, (Y1-Y0)/2-1, 5); a.fill(body < 1, INK, 0); a.relief(body, m, 3.2, .5, .55, .4, None, .14); win = box(X, Y, cx, cy, 36, 54, 3); a.fill(win < 1, INK, 0)
    d = np.abs(X-cx)/36+np.abs(Y-cy)/54; a.fill(win < 0, foil, .3+.1*np.sign(np.sin(d*24))+.16*sm(1.4, 0, d)+(a.n.fbm(X*.08, Y*.08)-.5)*.2); a.fill((win < 0) & (((X+Y).astype(int) % 8 == 0) | ((X-Y).astype(int) % 8 == 0)) & (d > .72), foil, .12, 0); a.fill(np.abs(win+3) < .6, m, .8, 0)
    a.relief(I(np.abs(np.abs(X-cx)/30+np.abs(Y-cy)/44-1)*20-1.6), m, 1.6, .56, .5, .4, INK)
    a.relief(star(X, Y, cx, cy, 27, 4, .3, 0), m, 6, .5, .55, .4, INK); a.relief(star(X, Y, cx, cy, 19, 4, .36, np.pi/4), foil, 5, .62, .55, .4, INK); a.relief(circ(X, Y, cx, cy, 12), m, 4, .5, .6, .4, INK); a.fill(circ(X, Y, cx, cy, 8.6) < 0, INK, 0)
    an = U(ring(X, Y, cx, cy-5.4, 1.6, .8), seg(X, Y, cx, cy-4, cx, cy+6, .9), box(X, Y, cx, cy-2.4, 3.6, .8), I(ring(X, Y, cx, cy+1, 5, .9), cy+1-Y)); a.fill(an < 0, gem, .86, 0)
    for sx in (-1, 1):
        for sy in (-1, 1): a.relief(circ(X, Y, cx+sx*31, cy+sy*49, 2.6), gem, 2.6, .6, .6, .5, INK)
    return save(a.out(), f'back-{name}')
# ---- behind each job ----
JOB = {'racer': '#5ad8ff', 'shooter': '#8ae65a', 'brawler': '#ff7a5a', 'gunner': '#ffc83c', 'trickster': '#d08cff'}
def hue(c, d=.12): b = np.array(hx(c), float); return np.array([b*d, b*(d+.14)+[4, 2, 12], b*(d+.3)+[4, 4, 14], b*(d+.5), b*.86, b*.6+102, b*.3+178.5]).clip(0, 255)
JR = {k: hue(v) for k, v in JOB.items()}
def job(name, w=70, h=76, seed=1):
    a = Art(w, h, seed); X, Y, n, r = a.x, a.y, a.n, JR[name]; cx = w/2; g = np.hypot(X-cx, Y-h*.52); a.fill(True, r, .3+.42*sm(52, 4, g)+(n.fbm(X*.06, Y*.1)-.5)*.2)
    if name == 'racer':
        for sx, sy, s in ((14, 40, 1), (58, 44, .7)): a.fill(poly(X, Y, [(sx, sy-20*s), (sx+11*s, sy), (sx, sy)]) < 0, r, .92-.02*(X-sx)); a.fill(poly(X, Y, [(sx-1.5, sy-16*s), (sx-8*s, sy), (sx-1.5, sy)]) < 0, r, .72); a.fill(poly(X, Y, [(sx-10*s, sy+1.5), (sx+12*s, sy+1.5), (sx+8*s, sy+6*s), (sx-7*s, sy+6*s)]) < 0, r, .12)
        for y, k in ((12, 22), (20, 14), (28, 30)): a.fill((np.abs(Y-y) < .7) & (X > w-k-(y % 5)*4) & (X < w-4), r, .95, 0)
        for i, y in enumerate((46, 54, 63)): P.waves(a, X, Y, n, y, r, 2.4, 6+i*2, .66-i*.1, .2, i*2, r)
    if name == 'shooter':
        a.fill(Y > 58+4*np.sin(X*.09), r, .3+.2*sm(76, 56, Y)+(n.at(X*.6, Y*.2)-.5)*.3); 
        for q in range(4, 0, -1): a.fill(circ(X, Y, cx, 36, q*8) < 0, r, .86 if q % 2 else .34, .6)
        a.fill(circ(X, Y, cx, 36, 3) < 0, r, 1, 0); a.fill((np.abs(ring(X, Y, cx, 36, 32, 0)) < .8), r, .06, 0)
        for x in (cx-20, cx+20): a.fill((seg(X, Y, x, 60, x+(cx-x)*.2, 76, 1.6) < 0), r, .1, 0)
    if name == 'brawler':
        for x, s in ((8, 1), (62, -1)): a.light(.3*sm(9, 0, np.abs(X-x-s*Y*.42)), (np.abs(X-x-s*Y*.42) < 9) & (Y < 60))
        for i in range(26): a.fill(circ(X, Y, 2+i*2.8, 45+(i*7 % 4)-1, 2.4) < 0, r, .1+.03*(i % 3), 0)
        a.fill(Y > 49, r, .52-.3*sm(50, 76, Y)+.05*np.sign(np.sin((X-cx)/(Y-34)*9)))
        for y in (30, 38, 46): a.fill(np.abs(Y-y-1.6*np.sin((X/w)*np.pi)) < .9, r, .97 if y != 38 else .82, 0)
        for x in (4, w-4): a.relief(box(X, Y, x, 42, 2.6, 18, 1), r, 2.4, .5, .5, .3, None); a.relief(circ(X, Y, x, 23, 3.4), r, 3, .7, .5, .4, None)
    if name == 'gunner':
        for bx, by, s in ((14, 20, 13), (54, 14, 11), (60, 34, 9), (8, 42, 9)): d = circ(X, Y, bx, by, s)+5*(n.fbm(X*.18, Y*.18)-.5); a.fill(d < 0, r, .5+.45*sm(-1, -s, d)); 
        for sg, x in ((1, 0), (-1, w)): a.fill(U(seg(X, Y, x, 62, x+sg*20, 53, 6.4, 4.6), box(X, Y, x+sg*20, 53, 2.6, 6, 1), circ(X, Y, x+sg*4, 68, 8)) < 0, r, .1+.12*sm(66, 46, Y)); a.fill(star(X, Y, x+sg*28, 49, 8, 6, .5) < 0, r, 1, 0)
        a.fill(Y > 70, r, .16)
    if name == 'trickster':
        k = P.rays(X, Y, cx, 0, 11); a.fill(Y < 40-12*np.abs((X-cx)/cx)**2+3*np.abs(np.sin(X*.34)), r, .5+.2*np.sign(k)-.2*sm(40, 0, Y)); a.fill(np.abs(Y-(40-12*np.abs((X-cx)/cx)**2+3*np.abs(np.sin(X*.34)))) < .8, r, .98, 0)
        for sx, sy, s in ((12, 52, 5), (58, 50, 4), (22, 66, 3), (50, 66, 5), (8, 70, 2.6), (62, 68, 2.4)): a.fill(star(X, Y, sx, sy, s, 4, .3) < 0, r, 1, 0)
    a.light(-.3*sm(24, 50, g)); return save(a.out(), f'job-{name}')
def badge(name):
    w = 23; a = Art(w, w, 4); X, Y, c, r = a.x, a.y, w/2, JR[name]; a.relief(circ(X, Y, c, c, 10), P.GOLD, 3, .5, .6, .4, INK); a.fill(circ(X, Y, c, c, 7.8) < 0, r, .2+.24*sm(20, 3, Y)); L = lambda m: (a.fill(grow(m) & (circ(X, Y, c, c, 7.8) < 0) & ~m, INK, 0, 0), a.fill(m, r, 1.05-.3*sm(6, 17, Y), 0))
    if name == 'racer': L((poly(X, Y, [(c+.5, 5), (c+5.6, 13), (c+.5, 13)]) < 0) | (poly(X, Y, [(c-1, 7), (c-5, 13), (c-1, 13)]) < 0) | (poly(X, Y, [(c-6, 14), (c+6, 14), (c+3.6, 17.4), (c-3.6, 17.4)]) < 0))
    if name == 'shooter': L((np.abs(circ(X, Y, c, c, 5.2)) < .9) | (circ(X, Y, c, c, 1.9) < 0) | ((np.abs(X-c) < .8) & (np.abs(Y-c) > 3.8) & (np.abs(Y-c) < 7.2)) | ((np.abs(Y-c) < .8) & (np.abs(X-c) > 3.8) & (np.abs(X-c) < 7.2)))
    if name == 'brawler':
        m = np.zeros(X.shape, bool)
        for sg in (-1, 1): m |= (seg(X, Y, c-sg*4.6, c-5, c+sg*2.6, c+3, 1.05) < 0) | (seg(X, Y, c+sg*.4, c+4.8, c+sg*4.8, c+1, .8) < 0) | (seg(X, Y, c+sg*3.4, c+4, c+sg*5, c+5.6, .8) < 0)
        L(m)
    if name == 'gunner': L((circ(X, Y, c-1, c+1.6, 5) < 0) | (box(X, Y, c+2.4, c-3, 1.7, 1.5) < 0) | (seg(X, Y, c+3, c-4, c+5.4, c-5.6, .7) < 0)); a.fill(circ(X, Y, c-3, c-.2, 1) < 0, r, .3, 0); a.fill(circ(X, Y, c+5.4, c-5.4, 1.3) < 0, P.SUN, .95, 0)
    if name == 'trickster': L((star(X, Y, c-1, c+.6, 6.6, 4, .34) < 0) | (star(X, Y, c+4.6, c-4.4, 2.6, 4, .4) < 0))
    return save(a.out(), f'badge-{name}')
def banner():
    """The menu picture: five cards fanned over a moonlit sea, three packs riding the waves."""
    w, h = 424, 132; a = Art(w, h, 9); X, Y, n = a.x, a.y, a.n; N = ramp('#050420', '#0c0a3a', '#1c1460', '#3a1e80', '#6a2c92', '#a8449a', '#ea6e88', '#ffac6c', '#ffe09a'); a.fill(True, N, .1+.7*sm(-30, 96, Y)*sm(420, 40, np.abs(X-290))+(n.fbm(X*.018, Y*.09, 5)-.5)*.42)
    for i in range(70): x, y = (i*97 % w), (i*53 % 58); a.fill((np.abs(X-x-.5) < .6) & (np.abs(Y-y-.5) < .6) & (a.T < .5), N, .9, 0)
    a.fill(circ(X, Y, 292, 66, 34) < 0, N, 1.02-.12*n.fbm(X*.12, Y*.12)); a.fill((np.abs(Y-72) < 1.2) & (X > 250) & (X < 330), N, .72, 0); a.fill((np.abs(Y-80) < 1.6) & (X > 256) & (X < 344), N, .66, 0)
    for i, (y, q) in enumerate(((88, .62), (100, .52), (114, .42))): P.waves(a, X, Y, n, y, P.BLUE if i else N, 3+i, 11+i*4, q, .12, i*2.2, P.GLASS)
    im = a.out(); 
    def put(src, x, y, deg, s=1.0): q = Image.open(OUT+src+'.png'); q = q.resize((round(q.width*s), round(q.height*s)), 0).rotate(deg, 0, True); im.alpha_composite(q, (round(x-q.width/2), round(y-q.height/2))) if x-q.width/2 >= 0 and y-q.height/2 >= 0 else im.paste(q.crop((max(0, -round(x-q.width/2)), max(0, -round(y-q.height/2)), q.width, q.height)), (max(0, round(x-q.width/2)), max(0, round(y-q.height/2))), q.crop((max(0, -round(x-q.width/2)), max(0, -round(y-q.height/2)), q.width, q.height)))
    for i, nme in enumerate(('uncommon', 'epic', 'rare')): put('pack-'+nme, [226, 368, 296][i], [84, 82, 74][i], [16, -14, 1][i], .78)
    b = Art(w, h, 10); b.fill(False, N, 0); P.waves(b, b.x, b.y, b.n, 116, P.BLUE, 4, 17, .5, .1, 5, P.GLASS); im.alpha_composite(b.out()); return save(im.convert('RGBA'), 'menu')
if __name__ == '__main__':
    P.pack.__globals__['OUT'] = OUT; F = [frame(k, i) for i, k in enumerate(K)]; B = [back(k, i) for i, k in enumerate(K)]; J = [job(k, seed=i+2) for i, k in enumerate(JOB)]; G = [badge(k) for k in JOB]; M = banner()
    S = Image.new('RGBA', (7*98+10, 132*2+160+150), '#10143a')
    for i in range(7): S.alpha_composite(J[i % 5], (5+i*98+11, 5+15)); S.alpha_composite(F[i], (5+i*98, 5)); S.alpha_composite(B[i], (5+i*98, 142)); S.alpha_composite(G[i % 5], (5+i*98+4, 16))
    for i in range(5): S.alpha_composite(J[i], (5+i*78, 280)); S.alpha_composite(G[i], (420+i*28, 300))
    S.alpha_composite(M, (5, 370)); S.resize((S.width*2+S.width//1*0, S.height*2), 0).save('/tmp/dk/cards.png')
