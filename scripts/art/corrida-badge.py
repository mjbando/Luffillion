"""The King of the Corrida's badge: what the top three wear for good. python3 scripts/art/corrida-badge.py
16 pictures of it, one loop: the crest burns, light runs over the gold, the rubies answer. And the small one that goes beside a name."""
import sys; sys.path.insert(0, 'scripts/art'); from davy_kit import *
N = 16; INK = ramp('#0c0510')
GOLD = ramp('#2a0c06', '#6a2e0a', '#b06410', '#eca422', '#ffd552', '#fff2a8', '#fffef0'); RED = ramp('#1e020c', '#4c0618', '#860c24', '#c81e34', '#f2504a', '#ff9a80', '#ffe0cc'); STEEL = ramp('#0a0c1c', '#20264a', '#46527e', '#7c8cb4', '#b4c4de', '#e6f0fa', '#ffffff'); BONE = ramp('#2c1620', '#6c4440', '#ac8064', '#e0bc90', '#faeac4', '#fffdf2'); FIRE = ramp('#7a1206', '#d8400a', '#ff8418', '#ffc03c', '#ffec90', '#fffff0'); GEM = ramp('#3a0210', '#90082a', '#e8204a', '#ff7a90', '#ffe4ea'); DARK = ramp('#06030c', '#120818', '#241028')
LEAF = ramp('#3a1606', '#8a440c', '#d68c18', '#ffcc44', '#fff0a0', '#fffef0'); Q = [RED, ramp('#04081e', '#0a1e58', '#143c9c', '#2c6ee0', '#74b0ff', '#dcf0ff'), ramp('#02140e', '#063c2c', '#0c7050', '#1eb47a', '#7cf0b4', '#e4fff0'), ramp('#2a0e02', '#6c3004', '#b86408', '#f0a01c', '#ffd868', '#fffbe0')]
def crest(a, X, Y, n, cx, cy, s, t, big=True):
    """The helmet, `s` times its own size, with its crest alight."""
    x, y = (X-cx)/s, (Y-cy)/s; T = t*2*np.pi
    # flames: a fan of tongues, hottest in the middle
    heat = np.zeros_like(X)
    for i in range(-5, 6):
        an = -np.pi/2+i*.19; L = 25-abs(i)*1.7+2.6*np.sin(T+i*2.1); px, py = np.cos(an)*9, -7+np.sin(an)*9
        for k in range(22):
            u = k/21; aa = an+.5*np.sin(u*4-T+i*1.3)*u; px += np.cos(aa)*L/22; py += np.sin(aa)*L/22; w = 4.4*(1-u)**.8+.3; q = 1-np.hypot(x-px, y-py)/w; heat = np.maximum(heat, np.where(q > 0, .34+q*.66*(1-u*.55)+.24*(1-u)-.3*u, 0))
    a.fill(grow(heat > .05, 1) & ~(heat > .05), INK, 0, 0); a.fill(heat > .05, FIRE, np.clip(heat, 0, 1), .55)
    # horns, ringed, tipped in gold
    for d in (-1, 1):
        A = np.array([(d*12, 0), (d*24, 2), (d*31, -9), (d*27, -25)]); hh = np.full(X.shape, 99.); kk = np.zeros(X.shape)
        for j in range(60): u = j/59; c = (1-u)**3*A[0]+3*u*(1-u)**2*A[1]+3*u*u*(1-u)*A[2]+u**3*A[3]; q = np.hypot(x-c[0], y-c[1])-(6.6*(1-u)**.7+.4); m = q < hh; hh = np.where(m, q, hh); kk = np.where(m, u, kk)
        a.relief(hh*s, BONE, 5*s, .58, .6, .5, INK, .06); a.light(-.2*(np.sin(kk*44) > .66), (hh < -.5) & (kk > .2) & (kk < .72)); a.fill((hh < 0) & (kk > .76), GOLD, .74-.05*(x-d*28), .3); a.relief(np.maximum(hh-.9, (np.abs(kk-.15)-.06)*40)*s, GOLD, 2.4*s, .62, .5, .5, INK)
    # the bowl, the brow, the cheeks, the nose guard
    dome = np.maximum(np.hypot(x*1.02, y+1)-15.5, y-2.4); a.relief(dome*s, STEEL, 10*s, .5, .66, .6, INK, .05)
    for c in (1.7, 3.6): a.fill((dome < -.6) & (np.abs(np.abs(x)*c-np.sqrt(np.clip(15.5**2-(y+1)**2, 0, None))) < .95), GOLD, .74-.08*c, .2)
    a.relief(np.maximum(np.abs(x)-2.3, dome)*s, GOLD, 2.4*s, .62, .55, .6, INK)
    a.fill((np.abs(x) < 12.5) & (y > 1) & (y < 20), DARK, .25, .4)
    for d in (-1, 1):
        g = poly(X, Y, [(cx+d*s*p, cy+s*q) for p, q in ((15.6, 1), (16.4, 10), (14, 18), (7, 25), (3, 21), (3.4, 13), (8.6, 9.4), (9, 1))]); a.relief(g, STEEL, 5*s, .54, .62, .5, INK, .05); a.fill((g > -2.3*s) & (g < -1.1*s), GOLD, .7-.02*(x+y)*d, .2)
        for p, q in ((13.4, 5.5), (13.6, 11.5), (11, 17)): a.relief(circ(X, Y, cx+d*p*s, cy+q*s, 1.15*s), GOLD, s, .7, .5, .5, INK if big else None)
        e = poly(X, Y, [(cx+d*s*p, cy+s*q) for p, q in ((2.8, 9.3), (9, 5.6), (8.2, 9.4), (4.2, 11))]); pu = .5+.5*np.sin(T*2); a.fill(e < 1, INK, 0, 0); a.fill(e < 0, FIRE, .74+.2*pu, .2); a.light((.2+.16*pu)*np.exp(-np.hypot(x-d*6, y-8.6)**2/14), e >= 0)
    a.relief(poly(X, Y, [(cx+s*p, cy+s*q) for p, q in ((-2.2, 0), (2.2, 0), (2.9, 12), (0, 16), (-2.9, 12))]), GOLD, 2.4*s, .62, .55, .6, INK)
    bw = np.maximum(np.abs(y-1.4-.012*x*x*-1)-2.9, np.abs(x)-16.6); a.relief(bw*s, GOLD, 2.8*s, .62, .6, .6, INK); [a.relief(circ(X, Y, cx+i*5.4*s, cy+(1.2-.1*abs(i))*s, 1.2*s), GOLD, s, .8, .4, .5, INK) for i in (-2, -1, 1, 2) if big]
    a.relief((np.abs(x)*.86+np.abs(y-1.2)-4.3)*s, GEM, 4*s, .5, .8, .9, INK); a.light(.3*(.5+.5*np.sin(T+1)), (np.hypot(x+1, y-.2) < 1.5))
def medal(t):
    S = 120; a = Art(S, S, 9); X, Y, n = a.x, a.y, a.n; CX, CY = 60, 60; T = t*2*np.pi; M = lambda q: None
    # a sun behind it all: long rays and short, turning light
    r, an = np.hypot(X-CX, Y-CY+2), np.arctan2(Y-CY+2, X-CX); k = an/np.pi*12; w = np.abs((k % 1)-.5)*2; lng = (np.floor(k) % 2) == 0; R = np.where(lng, 58.5, 51); ray = r-(40+(R-40)*np.clip(1-w*1.12, 0, 1)); a.fill((ray < 1.5) & (ray >= 0), INK, 0, 0); a.fill(ray < 0, GOLD, np.where((k % 1) < .5, .74, .46)-.14*(r-40)/18+.34*np.clip(np.cos(an-T)-.72, 0, 1)*2.4+.06*np.sin(an+2), .3)
    # swords, crossed, hilts down
    for d in (-1, 1):
        x0, y0, x1, y1 = CX-d*36, CY+46, CX+d*41, CY-45; L = np.hypot(x1-x0, y1-y0); ux, uy = (x1-x0)/L, (y1-y0)/L; u = (X-x0)*ux+(Y-y0)*uy; v = -(X-x0)*uy+(Y-y0)*ux; w = 3.9-3.8*sm(L-13, L, u); bl = np.maximum(np.abs(v)-w, np.maximum(20-u, u-L)); a.fill((bl < 1.5) & (bl >= 0), INK, 0, 0); gl = np.exp(-((u-20-((t*1.0+(.5 if d > 0 else 0)) % 1)*(L+20))/5)**2); a.fill(bl < 0, STEEL, np.where(v*d < 0, .9, .5)+.35*gl, .3); a.fill((bl < 0) & (np.abs(v) < .6), STEEL, .26, 0)
        a.relief(seg(X, Y, x0+ux*4, y0+uy*4, x0+ux*17, y0+uy*17, 2.5), RED, 2.5, .46, .6, .3, INK); [a.fill((np.abs(u-q) < .7) & (np.abs(v) < 2.5), GOLD, .76, 0) for q in (7, 10.5, 14)]; gx, gy = x0+ux*19, y0+uy*19; a.relief(seg(X, Y, gx-uy*8, gy+ux*8, gx+uy*8, gy-ux*8, 2.3), GOLD, 2.3, .64, .55, .6, INK); a.relief(circ(X, Y, x0+ux, y0+uy, 4), GOLD, 3.4, .6, .6, .6, INK); a.relief(circ(X, Y, x0+ux, y0+uy, 1.7), GEM, 1.6, .6, .6, .8)
    # laurels, both sides
    for d in (-1, 1):
        for i in range(10):
            ph = .5+i*.19; px, py = CX+d*np.sin(ph)*49, CY+np.cos(ph)*46
            for e in (1, -1): lean = np.arctan2(-np.sin(ph), d*np.cos(ph))+e*.6; c, sn = np.cos(lean), np.sin(lean); dx, dy = X-px-c*3.4, Y-py-sn*3.4; aa, bb = dx*c+dy*sn, -dx*sn+dy*c; lf = (np.hypot(aa/5.6, bb/(2.6*(1-.28*aa/5.6)))-1)*2.4; a.relief(lf, LEAF, 2, .6-.08*(e < 0)+.16*np.exp(-((i/10-((t*1.6) % 1.6-.3))/.14)**2), .55, .5, INK); a.fill((lf < -.5) & (np.abs(bb) < .45), LEAF, .3, 0)
    # the shield, in the four blocks' colours, in a deep gold frame
    sh = lambda g: poly(X, Y, [(CX+p, CY+q) for p, q in ((0, -37+g), (16, -31+g*.8), (33-g, -32+g), (34-g, 2), (27-g*.9, 22-g*.3), (14-g*.3, 35-g*.8), (0, 43-g*1.1), (-14+g*.3, 35-g*.8), (-27+g*.9, 22-g*.3), (-34+g, 2), (-33+g, -32+g), (-16, -31+g*.8))])
    o = sh(0); a.relief(o, GOLD, 4, .58, .66, .6, INK); i_ = sh(6.5); a.fill((i_ < 1.3) & (i_ >= 0), INK, 0, 0)
    for j, rp in enumerate(Q): m = (i_ < 0) & ((X > CX) == (j % 2 == 1)) & ((Y > CY+2) == (j > 1)); a.fill(m, rp, .42+.1*np.cos((X+Y)*.5)*(((X+Y) % 8) < 4)-.1*(Y-CY)/40-.1*(X-CX)/34+(n.fbm(X*.1, Y*.1)-.5)*.16, .5)
    a.relief(np.maximum(np.abs(X-CX)-1.4, i_), GOLD, 1.4, .62, .5, .5, INK); a.relief(np.maximum(np.abs(Y-CY-2)-1.4, i_), GOLD, 1.4, .62, .5, .5, INK); bd = (o < -2.4) & (o > -4.2); a.fill(bd & ((np.floor(an*17) % 2) == 0), GOLD, .95, 0); a.light(.4*np.exp(-(((X+Y*.6)-CX-CY*.6-(((t*1.) % 1)*220-110))/8)**2), o < 0)
    for p, q in ((0, -34), (-30, -28), (30, -28), (-31, 2), (31, 2)): a.relief(circ(X, Y, CX+p, CY+q, 3.7), GOLD, 3, .62, .6, .6, INK); a.relief(circ(X, Y, CX+p, CY+q, 2), GEM, 1.8, .55+.16*np.sin(T+p), .7, .9, INK)
    crest(a, X, Y, n, CX, CY-1, 1.16, t)
    # the ribbon and its three stars
    for d in (-1, 1): a.relief(poly(X, Y, [(CX+d*25, CY+37), (CX+d*47, CY+34), (CX+d*41, CY+42), (CX+d*48, CY+50), (CX+d*27, CY+51)]), RED, 3, .38, .5, .3, INK); a.fill(poly(X, Y, [(CX+d*25, CY+48), (CX+d*33, CY+46), (CX+d*27, CY+54)]) < 0, RED, .1, 0)
    yy = Y-CY-.0035*(X-CX)**2*-1; rb = np.maximum(np.abs(X-CX)-32, np.abs(yy-46)-7.2); a.relief(rb, RED, 5, .5, .5, .4, INK); a.fill((rb < -1) & (rb > -2.2), GOLD, .78+.1*np.sin(X*.4+T), .2)
    for sx, sr in ((0, 6), (-17, 4.5), (17, 4.5)):
        cy_ = CY+46+.0035*-sx*sx; x_, y_ = X-CX-sx, Y-cy_; q = np.arctan2(x_, -y_)/(2*np.pi)*5; w = np.abs((q % 1)-.5)*2; st = np.hypot(x_, y_)-sr*(.42+.58*np.clip(w, 0, 1)**1.5); tw = max(0, np.cos(T-sx*.1))**6; a.fill((st < 1.2) & (st >= 0), INK, 0, 0); a.fill(st < 0, GOLD, .74+.1*np.sign(x_)*-1+.2*tw-.03*y_, .2)
    # sparks off the crest, and two glints
    for j in range(7): p = (t+j*.377) % 1; x_, y_ = CX-16+j*5.4+3*np.sin(p*7+j), CY-34-22*p; a.fill((np.abs(X-x_) < 1.1*(1-p*.5)) & (np.abs(Y-y_) < 1.1*(1-p*.5)), FIRE, .95-.5*p, 0) if p < .85 else None
    for gx, gy, ph in ((CX-33, CY-33, .1), (CX+34, CY+4, .45), (CX+1, CY+46, .8)):
        z = max(0, 1-abs(((t-ph+.5) % 1)-.5)*7); R_ = 7*z
        if z > .1: a.fill((np.abs(X-gx)+np.abs(Y-gy)*6 < R_) | (np.abs(Y-gy)+np.abs(X-gx)*6 < R_) | (np.hypot(X-gx, Y-gy) < R_*.28), ramp('#ffffff'), 0, 0)
    return a, None
def frame(draw): a, _ = draw; return a
def sheet(fn, W, H, out):
    O = Image.new('RGBA', (W*N, H))
    for f in range(N):
        a = fn(f/N); im = a.out(); O.paste(im, (f*W, 0))
    O.save(out, lossless=True, quality=100, method=6); return O
def tag(t): a = Art(56, 60, 4); crest(a, a.x, a.y, a.n, 28, 33, .82, t, False); return a
if __name__ == '__main__':
    import os; os.makedirs('public/art/corrida', exist_ok=True); A = sheet(lambda t: medal(t)[0], 120, 120, 'public/art/corrida/badge.webp'); B = sheet(tag, 56, 60, 'public/art/corrida/badge-tag.webp')
    v = Image.new('RGBA', (1560, 1000), (26, 14, 26, 255)); [v.alpha_composite(A.crop((f*120, 0, f*120+120, 120)).resize((960, 960) if i == 0 else (360, 360), 0), (0 if i == 0 else 970, 0 if i == 0 else (i-1)*364)) for i, f in enumerate((0, 6))]; [v.alpha_composite(B.crop((f*56, 0, f*56+56, 60)).resize((224, 240), 0), (970+j*230, 380)) for j, f in enumerate((0, 8))]; [v.alpha_composite(A.crop((0, 0, 120, 120)).resize((z, z), 1), (970+j*130, 700)) for j, z in enumerate((70, 56, 38))]; v.alpha_composite(B.crop((0, 0, 56, 60)).resize((23, 25), 1), (1400, 700)); v.save('/tmp/lu/badge.png')
