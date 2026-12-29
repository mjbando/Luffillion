"""Twelve rank crests, each its own shape and its own metal. python3 scripts/art/ranks.py"""
import sys; sys.path.insert(0, 'scripts/art'); from journey_kit import *
OUT = 'public/art/ranks/'; W, H, C = 168, 128, 84
M = dict(bronze=R('#1c0a08 #441c10 #7c381c #b4602c #dc9048 #f8c480 #fff0d0'), silver=R('#0c1020 #283248 #505f7c #8494b0 #b8c6dc #e4eefa #ffffff'), gold=R('#200c08 #5c2c08 #a4600c #dc9818 #ffcc30 #fff084 #ffffff'), platinum=R('#04202c #0c4850 #187c7c #34b4a4 #74e4cc #c0fff0 #ffffff'), diamond=R('#040c3c #0c2c7c #1c58c8 #4490fc #88c8ff #d0f0ff #ffffff'), champion=R('#200430 #50105c #942090 #d040c8 #f484f0 #ffc8fc #ffffff'), immortal=R('#2c0804 #7c2008 #c8500c #f89018 #ffd038 #fff49c #ffffff'))
M.update(legend=R('#28040c #680c20 #b42438 #f04c58 #ff8c88 #ffd0c4 #ffffff'), legend2=R('#280418 #6c0c40 #b82474 #f04ca4 #ff90cc #ffd0ec #ffffff'), legend3=R('#1c0430 #500c70 #9024b8 #cc4cf4 #e890ff #f8d0ff #ffffff'), legend4=R('#100838 #30147c #5c30c8 #8c60fc #b89cff #e4d8ff #ffffff'), legend5=R('#040c38 #102078 #2844c4 #5074fc #90b0ff #d4e4ff #ffffff'))
G = M['gold']; STL = M['silver']; NAVY = R('#040620 #0a1040 #142060 #243c8c #3c60b8 #7ca0e4'); RED = R('#1c0410 #4c0818 #8c1428 #cc2c38 #f86050 #ffb098'); BONE2 = R('#241c1c #6c5c50 #a89880 #dcd0b0 #f8f0d8 #ffffff'); BLK = R('#04030a #0e0c1c #1e1a34 #342e54 #54507c #8c88b4')
def shield(X, Y, cx, top, w, h): # flat top, sides curving to a point
    v = np.clip((Y-top)/h, 0, 1); hw = w*np.where(v < .45, 1, np.sqrt(np.clip(1-np.clip((v-.45)/.55, 0, 1)**1.9, 0, 1))); return np.maximum(np.abs(X-cx)-hw, np.maximum(top-Y, Y-top-h))*.86
def wing(a, s, x, y, k, r, n=6, up=.0, base=.5):
    """Feathers fanned from the shoulder, longest on top."""
    for j in range(n-1, -1, -1):
        g = -1.02-up+j*.26; L = (46-j*4.6)*k; pts = [(x, y+j*2.2*k), (x+s*np.cos(g)*L*.55, y+np.sin(g)*L*.62+j*2*k), (x+s*np.cos(g+.2)*L, y+np.sin(g+.2)*L+j*2*k)]; d, u, v = tube(a.X, a.Y, pts, 6.6*k, 2.4*k, 50); a.solid(d, r, base-.03*j, 5*k, .62, .4, .06, 1.4); a.light(np.where((d < -.8) & (np.abs(v) < .16), .2, 0)); a.light(np.where((d < -1) & (np.abs(np.sin(u*17)) < .22), -.1, 0))
def batwing(a, s, x, y, k, r, bone):
    tips = [(54, -46), (62, -16), (56, 12), (40, 30)]; P = lambda q: (x+s*q[0]*k, y+q[1]*k); el = P((26, -34)); mem = [(x, y), el, P(tips[0])]
    for a0, b0 in zip(tips, tips[1:]): m = ((a0[0]+b0[0])/2-9, (a0[1]+b0[1])/2-1); mem += [P(m), P(b0)]
    d = poly(a.X, a.Y, mem+[(x, y+18*k)]); a.solid(d, r, .38, 7, .5, .25, .16, 1.6)
    for t in tips: q = seg(a.X, a.Y, *el, *P(t), 2.2*k, .8*k); a.solid(q, bone, .5, 2, .6, .4, .05, 1.2)
    a.solid(seg(a.X, a.Y, x, y, *el, 4.2*k, 3*k), bone, .5, 3.4*k, .62, .4, .05, 1.5); a.solid(poly(a.X, a.Y, [(el[0]-s*3*k, el[1]+2), (el[0]+s*4*k, el[1]+1), (el[0]+s*1*k, el[1]-13*k)]), BONE2, .56, 2.6, .6, .5, 0, 1.3)
def skull(a, x, y, r, ramp_=BONE2, glow=None):
    X, Y = a.X, a.Y; sk = smin(r*.35, np.hypot((X-x)*.92, Y-y)-r, box(X, Y, x, y+r*.98, r*.52, r*.46, 2)); a.solid(sk, ramp_, .5, r*.9, .66, .4, .08, 1.8)
    for s in (-1, 1):
        e = np.hypot((X-x-s*r*.42)*.95, Y-y-r*.12-(X-x-s*r*.42)*s*-.18)-r*.31; a.fill(e < 0, INK, 0, 0)
        if glow is not None: a.fill(np.hypot(X-x-s*r*.4, Y-y-r*.16)-r*.14 < 0, glow, .9, 0)
        a.light(np.where((np.hypot(X-x-s*r*.66, Y-y-r*.62)-r*.2 < 0) & (sk < 0), -.16, 0))
    a.fill(poly(X, Y, [(x, y+r*.4), (x-r*.15, y+r*.68), (x+r*.15, y+r*.68)]) < 0, INK, 0, 0); a.fill((sk < -1) & (np.abs(((X-x+r*.52) % (r*.26))-r*.13) < .55) & (Y > y+r*.92) & (Y < y+r*1.3), INK, 0, 0); a.fill((sk < -1) & (np.abs(Y-y-r*.98) < .6) & (np.abs(X-x) < r*.46), INK, 0, 0)
def crown(a, x, y, w, r, gem, h=17):
    X, Y = a.X, a.Y; pts = [(x-w, y), (x-w*1.14, y-h*.86), (x-w*.56, y-h*.4), (x, y-h*1.25), (x+w*.56, y-h*.4), (x+w*1.14, y-h*.86), (x+w, y)]; a.solid(poly(X, Y, pts), r, .54, 5, .62, .55, .05, 1.8); [a.solid(circ(X, Y, *p, 2.5), r, .66, 2.3, .6, .6, 0, 1.4) for p in (pts[1], pts[3], pts[5])]; a.solid(box(X, Y, x, y+1, w*1.02, 3, 1.4), r, .5, 2.6, .62, .5, .05, 1.6)
    for q in (-.6, 0, .6): cut(a, x+w*q, y+1, 2.3 if q else 2.9, gem)
def cut(a, x, y, r, ramp_):
    X, Y = a.X, a.Y; d = np.abs(X-x)*.8+np.abs(Y-y)*.72-r; a.fill(d < 1.2, INK, 0, 0); a.fill(d < 0, ramp_, np.where(Y < y, np.where(X < x, .96, .72), np.where(X < x, .56, .36)), .2)
def anchor(a, x, y, k, r):
    X, Y = a.X, a.Y; d = U(seg(X, Y, x, y-15*k, x, y+17*k, 2.7*k), seg(X, Y, x-9*k, y-8*k, x+9*k, y-8*k, 2.2*k), np.where(Y > y+3*k, np.abs(np.hypot(X-x, Y-y-3*k)-14*k)-2.6*k, 99), np.abs(np.hypot(X-x, Y-y+18*k)-3.6*k)-1.5*k, *[poly(X, Y, [(x+s*8*k, y+4*k), (x+s*19*k, y+5*k), (x+s*17*k, y-6*k)]) for s in (-1, 1)]); a.solid(d, r, .56, 2.8*k, .62, .5, .05, 1.8)
def rivets(a, pts, r, q=2.2): [a.solid(circ(a.X, a.Y, x, y, q), r, .62, q, .6, .6, 0, 1.2) for x, y in pts]
def laurel(a, s, r, x=C, y=70, R0=50, n=8):
    for j in range(n): g = 1.42-j*.29; px, py = x+s*np.cos(g)*R0, y+np.sin(g)*R0; qx, qy = rot(a.X, a.Y, px, py, s*(-g+.5) if s > 0 else (g-.5)+np.pi); lf = np.hypot((qx-px)/2.2, qy-py)-3.7; a.solid(lf, r, .56, 3, .65, .5, .05, 1.4); a.light(np.where((lf < -.6) & (np.abs(qy-py) < .5), -.2, 0))
def ribbon(a, y, w, r, k=1.):
    X, Y = a.X, a.Y; sag = .0032*(X-C)**2
    for s in (-1, 1): a.solid(poly(X, Y, [(C+s*(w-9), y+2), (C+s*(w+10), y-1), (C+s*(w+4), y+7), (C+s*(w+12), y+14), (C+s*(w-9), y+15)]), r, .32, 3, .5, .2, .05, 1.6)
    a.solid(np.maximum(np.abs(X-C)-w, np.abs(Y-y-5+sag)-7*k), r, .5, 3.4, .6, .35, .05, 1.8)
def pips(a, n, y, r):
    for i in range(n): cut(a, C+(i-(n-1)/2)*11, y-.0032*((i-(n-1)/2)*11)**2, 3.6, r)
def bronze():
    a = S(W, H, 1); X, Y = a.X, a.Y; r = M['bronze']; d = np.hypot(X-C, Y-C)-46; a.solid(d, r, .44, 9, .66, .45, .3, 2); g = np.arctan2(Y-C, X-C); a.solid(np.hypot(X-C, Y-C)-35, BLK, .4, 5, .4, .1, .3, 1.8); a.light(np.where((d < -12) & (np.abs(np.sin(g*4)) < .06), .12, 0)); a.light((a.n.fbm(X*.12, Y*.12)-.5)*.24, d < 0); rivets(a, [(C+np.cos(i*np.pi/5)*40.6, C+np.sin(i*np.pi/5)*40.6) for i in range(10)], r, 2.8)
    for x, y, L, t in ((60, 34, 7, .7), (112, 80, 9, -.6), (96, 28, 6, 1.9)): a.light(np.where(seg(X, Y, x, y, x+np.cos(t)*L, y+np.sin(t)*L, .8) < 0, -.3, 0))
    anchor(a, C, C+2, 1.35, r); return a
def silver():
    a = S(W, H, 2); X, Y = a.X, a.Y; r = M['silver']
    for s in (-1, 1): # cutlasses behind
        pts = [(C-s*40, 108), (C-s*4, 74), (C+s*26, 40), (C+s*44, 10)]; d, u, v = tube(X, Y, pts, 5, 3.4, 80); a.solid(d, r, .62, 4, .6, .5, .05, 1.7); a.light(np.where((d < 0) & (v*s > .2), -.2, 0)); a.solid(seg(X, Y, C-s*46, 100, C-s*32, 116, 3), G, .54, 2.8, .6, .5, .05, 1.6); a.solid(seg(X, Y, C-s*42, 111, C-s*50, 119, 3.2), RED, .5, 3, .6, .3, .1, 1.5); a.solid(circ(X, Y, C-s*53, 121, 3.4), G, .6, 3, .6, .55, 0, 1.4)
    d = shield(X, Y, C, 20, 36, 88); a.solid(d, r, .5, 7, .68, .5, .1, 2); i = shield(X, Y, C, 28, 28, 71); a.solid(i, NAVY, .46, 5, .4, .2, .12, 1.7); a.light(np.where((i < -1) & (np.abs(X-C) < 5), .2, 0)); skull(a, C, 56, 14.5); return a
def gold():
    a = S(W, H, 3); X, Y = a.X, a.Y; r = M['gold']; [laurel(a, s, KEL, C, 66, 52, 9) for s in (-1, 1)]; d = shield(X, Y, C, 24, 35, 86); a.solid(d, r, .5, 8, .7, .55, .1, 2); i = shield(X, Y, C, 32, 27, 69); a.solid(i, RED, .44, 5, .42, .2, .1, 1.7); g = np.arctan2(Y-66, X-C); a.light(np.where((i < -1) & (np.sin(g*12) > .2), .16, 0)); skull(a, C, 60, 14.5, G); crown(a, C, 24, 24, r, RED); return a
KEL = R('#04140c #0c3c1c #1c6c2c #44a040 #90d468 #e4ffb0')
def platinum():
    a = S(W, H, 4); X, Y = a.X, a.Y; r = M['platinum']; [wing(a, s, C+s*22, 62, 1., r, 6) for s in (-1, 1)]; t = np.arctan2(Y-66, X-C); q = np.hypot(X-C, Y-66)
    for i in range(8): g = i*np.pi/4+np.pi/8; x, y = np.cos(g), np.sin(g); a.solid(seg(X, Y, C+x*30, 66+y*30, C+x*41, 66+y*41, 3.4, 2.6), G, .54, 3, .62, .5, .05, 1.6); a.solid(circ(X, Y, C+x*43, 66+y*43, 3.4), G, .6, 3, .6, .55, 0, 1.4)
    a.solid(q-34, r, .5, 7, .68, .5, .1, 2); a.solid(q-25, NAVY, .46, 5, .4, .2, .1, 1.7); a.light(np.where((q < 24) & (np.sin(t*8) > .5), .16, 0)); cut(a, C, 66, 14, r); a.light(np.where(np.abs(X-C)*.8+np.abs(Y-66)*.72 < 8, .14, 0)); return a
def diamond():
    a = S(W, H, 5); X, Y = a.X, a.Y; r = M['diamond']; [wing(a, s, C+s*24, 58, 1.08, STL, 6, .08, .54) for s in (-1, 1)]
    for s in (-1, 1): a.solid(poly(X, Y, [(C+s*12, 108), (C+s*30, 90), (C+s*34, 104), (C+s*22, 120)]), G, .48, 4, .6, .45, .1, 1.7)
    P = [(C-24, 30), (C+24, 30), (C+42, 54), (C, 118), (C-42, 54)]; d = poly(X, Y, P)-3; a.solid(d, G, .52, 4, .66, .55, .05, 2.2); g = poly(X, Y, P); a.fill(g < 0, INK, 0, 0)
    T = [(P[0], (C-14, 52), P[4], .78), (P[0], (C, 30), (C-14, 52), .98), ((C, 30), (C-14, 52), (C+14, 52), .84), ((C, 30), P[1], (C+14, 52), .62), (P[1], P[2], (C+14, 52), .46), (P[4], (C-14, 52), P[3], .66), ((C-14, 52), (C+14, 52), P[3], .5), ((C+14, 52), P[2], P[3], .28)]
    for p, q, s, t in T: f = poly(X, Y, [p, q, s]); a.fill(f < -.35, r, t+.0035*(60-Y)+.06*np.sin(X*.2+Y*.35), .5)
    a.fill(poly(X, Y, [(C-24, 36), (C-12, 34), (C-22, 47)]) < 0, r, 1, 0); crown(a, C, 28, 17, G, r, 14); return a
def champion():
    a = S(W, H, 6); X, Y = a.X, a.Y; r = M['champion']; [a.horn([(C+s*24, 46), (C+s*52, 40), (C+s*56, 14), (C+s*44, 3)], 9.5, BONE2, 5, .52) for s in (-1, 1)]
    for s in (-1, 1): d, u, v = tube(X, Y, [(C+s*20, 70), (C+s*46, 78), (C+s*50, 102), (C+s*36, 120)], 8, 2, 60); a.solid(d, r, .4, 6, .6, .4, .1, 1.7)
    d = shield(X, Y, C, 30, 37, 88); a.solid(d, G, .5, 8, .7, .55, .08, 2.2); i = shield(X, Y, C, 38, 29, 71); a.solid(i, r, .42, 6, .44, .25, .12, 1.8); g = np.arctan2(Y-70, X-C); a.light(np.where((i < -1) & (np.sin(g*14) > .3), .17, 0)); skull(a, C, 64, 16, BONE2, r); crown(a, C, 32, 23, G, r, 18); return a
def legend(n):
    a = S(W, H, 6+n); X, Y = a.X, a.Y; r = M['legend' if n == 1 else f'legend{n}']; k = .92+.03*n; [batwing(a, s, C+s*18, 62, k, r, BLK) for s in (-1, 1)]
    for s in (-1, 1): # flames of the colour licking up both sides
        for j in range(min(n, 4)): x = C+s*(30+j*8); d, u, v = tube(X, Y, [(x, 92-j*4), (x+s*7, 76-j*5), (x+s*1, 62-j*6), (x+s*8, 46-j*6)], 5.6-j*.5, .6, 50); a.solid(d, r, .76-.05*j, 5, .3, .3, .05, 1.3)
    d = shield(X, Y, C, 32, 33, 80); a.solid(d, G, .5, 7, .7, .55, .08, 2.2); i = shield(X, Y, C, 39, 26, 65); a.solid(i, BLK, .4, 5, .4, .2, .12, 1.8); g = np.arctan2(Y-66, X-C); a.fill((i < -2) & (np.sin(g*10+.5) > .35), r, .36+.2*sm(40, 8, np.hypot(X-C, Y-66)), .8); skull(a, C, 62, 15.5, BONE2, r); [a.horn([(C+s*11, 52), (C+s*22, 44), (C+s*23, 32), (C+s*18, 25)], 5, G, 4, .56) for s in (-1, 1)]
    if n > 2: crown(a, C, 34 if n < 5 else 32, 15+n, G, r, 13+n)
    ribbon(a, 101, 38, r); pips(a, n, 106, G); return a
def immortal():
    a = S(W, H, 12); X, Y = a.X, a.Y; r = M['immortal']; q = np.hypot(X-C, Y-62); g = np.arctan2(Y-62, X-C)
    for i in range(16): t = i*np.pi/8; L = 62 if i % 2 == 0 else 54; w = .13; d = poly(X, Y, [(C+np.cos(t-w)*38, 62+np.sin(t-w)*38), (C+np.cos(t)*L, 62+np.sin(t)*L), (C+np.cos(t+w)*38, 62+np.sin(t+w)*38)])-.6; a.solid(d, r, .66 if i % 2 == 0 else .5, 4, .5, .4, .05, 1.5)
    [wing(a, s, C+s*22, 66, 1.12, G, 7, .05, .56) for s in (-1, 1)]; a.solid(q-37, G, .5, 7, .72, .6, .08, 2.2); a.light(np.where((q < 36) & (q > 31) & (np.sin(g*30) > .5), -.2, 0)); a.solid(q-29, BLK, .3, 5, .4, .1, .1, 1.8); a.fill((q < 27) & (np.abs(q-24-2.6*np.sin(g*9)) < 1.5), r, .8, .4); skull(a, C, 60, 17.5, G, r); crown(a, C, 40, 21, G, RED, 21); ribbon(a, 98, 40, RED); [cut(a, C+x, 103-.0032*x*x, 4, G) for x in (-24, -12, 0, 12, 24)]; return a
if __name__ == '__main__':
    A = dict(bronze=bronze, silver=silver, gold=gold, platinum=platinum, diamond=diamond, champion=champion, legend=lambda: legend(1), legend2=lambda: legend(2), legend3=lambda: legend(3), legend4=lambda: legend(4), legend5=lambda: legend(5), immortal=immortal); T = Image.new('RGBA', (6*172, 2*132), '#141a3c')
    for i, (k, f) in enumerate(A.items()): im = f().out(); im.save(OUT+k+'.png', optimize=True); T.alpha_composite(im, (i % 6*172+2, i//6*132+2))
    T.resize((T.width*2, T.height*2), 0).save('/tmp/ranks.png')
