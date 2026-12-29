"""The five Davy Back packs, drawn 120x172. Run from the project folder: python3 scripts/art/davy-packs.py"""
import sys, os; sys.path.insert(0, 'scripts/art'); from davy_kit import *
W, H, CR = 120, 172, 13; OUT = 'public/art/deck/'
INK = ramp('#05040f', '#05040f')
IRON = ramp('#0a0e1a', '#1a2234', '#33405a', '#566684', '#8698b4', '#b9c8dc', '#eef5ff')
GOLD = ramp('#2a1004', '#5e2c08', '#96540e', '#cf8a1c', '#f4c044', '#ffe58a', '#fffbe0')
JADE = ramp('#032014', '#07402a', '#0c6a42', '#1c9a5e', '#4acb86', '#9cf2bc', '#eafff0')
COPPER = ramp('#24100a', '#54240f', '#8a4218', '#c06a2c', '#e8a058', '#ffd49a', '#fff4dc')
STEEL = ramp('#06142e', '#0f2c5c', '#1f5296', '#3f84cc', '#7cbcf0', '#c0e6ff', '#ffffff')
VIOL = ramp('#12062c', '#2a0f58', '#4d1e90', '#7a3ac8', '#ac70f0', '#d8b0ff', '#fff0ff')
BONE = ramp('#3a2418', '#74553c', '#ac8c68', '#dcc49c', '#f6e8cc', '#fffaf0', '#ffffff')
RED = ramp('#2a040c', '#5c0a18', '#981626', '#d43438', '#ff6c58', '#ffb09a')
def pack(name, foil, metal, scene, emblem, seed):
    a = Art(W, H, seed); X, Y, n = a.x, a.y, a.n; cx = W/2; u = (X-cx)/(W/2-4)
    # Pillow of foil: the sides pinch in a little between the two crimps, and the crimps are pinked.
    mid = np.sin(np.clip((Y-CR)/(H-2*CR), 0, 1)*np.pi); half = W/2-4-1.6*np.sin(np.clip((Y-CR)/(H-2*CR), 0, 1)*np.pi)**.5+1.2*mid**3; zig = np.abs((X % 6)-3)*.9
    shape = (np.abs(X-cx) < half) & (Y > 1+zig) & (Y < H-1-zig); crimp = (Y < CR+1) | (Y > H-CR-1)
    scene(a, X, Y, n, cx)
    # A metal frame inside the foil
    fr = box(X, Y, cx, H/2, 48, H/2-CR-5, 6); a.relief(np.abs(fr)-2.4, metal, 2.4, .5, .55, .4, INK, .1)
    for sx in (-1, 1):
        for y0, sy in ((CR+7, 1), (H-CR-7, -1)):
            x0 = cx+sx*46; a.relief(poly(X, Y, [(x0+sx*4, y0-sy*4), (x0-sx*13, y0-sy*4), (x0-sx*8, y0+sy*2), (x0-sx*3, y0+sy*3), (x0-sx*2, y0+sy*8), (x0+sx*4, y0+sy*13)]), metal, 3, .52, .55, .4, INK, .1); a.relief(circ(X, Y, x0, y0, 2.6), foil, 2.4, .6, .6, .5, INK)
    emblem(a, X, Y, n, cx, 72)
    # The plate with its name
    py = H-CR-25; a.relief(U(box(X, Y, cx, py, 43, 10, 3), poly(X, Y, [(cx-50, py), (cx-43, py-7), (cx-43, py+7)]), poly(X, Y, [(cx+50, py), (cx+43, py+7), (cx+43, py-7)])), metal, 3, .5, .55, .35, INK, .12)
    ins = box(X, Y, cx, py, 39, 6.6, 1); a.fill(ins < 0, foil, .13+.1*sm(6, -6, Y-py), .5)
    t = words(name.upper(), 16 if len(name) < 8 else 13, W, H, cx, py); a.blit(grow(t) & ~t, INK, 0); a.fill(t, BONE if metal is not GOLD else GOLD, .98-.42*sm(py-5, py+6, Y), .4)
    a.fill(crimp, foil, .42+np.where(X.astype(int) % 4 < 2, .16, -.12)+(Y < CR)*.05, .4); a.fill(np.abs(Y-CR-1) < 1, foil, .78, 0); a.fill(np.abs(Y-(H-CR-1)) < 1, foil, .16, 0)
    # Foil light over all of it: a soft tube, one long shine, creases running out of the crimps
    ds = np.minimum(Y-CR, H-CR-Y); crease = (n.fbm(X*.16+n.at(X*.05, Y*.05)*2, Y*.018+seed, 3)-.5)*sm(46, 0, ds)*1.0
    a.light(.10-.34*np.abs(u)**3.2+.17*np.exp(-((u+.62+.05*np.sin(Y*.05))/.09)**2)+.08*np.exp(-((u-.74)/.05)**2)+np.where(crimp, 0, crease*.36)+(n.fbm(X*.05, Y*.05)-.5)*.12)
    im = a.out(shape); p = np.array(im); m = p[..., 3] > 0; e = grow(m) & ~m; p[e] = [5, 4, 15, 255]; q = Image.fromarray(p)
    q.save(OUT+f'pack-{name}.png'); print(name); return q
rays = lambda X, Y, cx, cy, n, off=0: np.cos(np.arctan2(Y-cy, X-cx)*n+off)
def waves(a, X, Y, n, y0, r, amp, L, t0, t1, seed=0, foam=None):
    top = y0+amp*np.sin(X/L+seed)+amp*.4*np.sin(X/L*2.3+seed*3); d = Y-top; a.fill(d > 0, r, t0+(t1-t0)*sm(0, 26, d)+.16*np.sin(d*.8+X*.12+seed)*sm(24, 2, d)+(n.fbm(X*.1, Y*.3+seed)-.5)*.22); a.fill((d > 0) & (d < 1.6), foam if foam is not None else r, .95, 0); a.fill((d > 3) & (d < 4.2) & (n.at(X*.2+seed, Y*.02) > .45), r, .86, 0)
# ---- common: patched sailcloth, rope and an iron anchor ----
SAIL = ramp('#161c2c', '#28324a', '#45536e', '#6d7f9a', '#9db0c8', '#cddbea', '#f6fbff')
ROPE = ramp('#24160c', '#4e3218', '#855a2c', '#ba8a4c', '#e2bc7c', '#fbe4b0')
def s_common(a, X, Y, n, cx):
    weave = np.where((X.astype(int)+Y.astype(int)) % 2, .05, -.05)+np.where(Y.astype(int) % 6 == 0, -.05, 0); fold = .1*np.sin(X*.09+n.fbm(X*.03, Y*.03)*5); a.fill(True, SAIL, .5+weave+fold+(n.fbm(X*.08, Y*.08)-.5)*.3)
    a.fill(np.abs((X-cx)) % 26 < 1, SAIL, .24, 0); a.fill(((np.abs(X-cx) % 26) >= 1) & ((np.abs(X-cx) % 26) < 2) & (Y.astype(int) % 5 < 2), SAIL, .9, 0)
    for px, py, w, h, g in ((24, 36, 15, 11, .1), (97, 118, 13, 15, -.12)):
        qx, qy = rot(X, Y, px, py, g); b = box(qx, qy, px, py, w, h, 2); a.fill(b < 0, SAIL, .34+weave+(n.fbm(X*.1, Y*.1)-.5)*.2); a.fill((np.abs(b+2) < .7) & (((qx+qy).astype(int) % 5) < 3), BONE, .8, 0); a.fill(np.abs(b) < .7, SAIL, .1, 0)
    a.fill(circ(X, Y, cx, 72, 37) < 0, SAIL, .15+(n.fbm(X*.07, Y*.07)-.5)*.2)
def e_common(a, X, Y, n, cx, cy):
    ang = np.arctan2(Y-cy, X-cx); tw = np.sin(ang*26+np.hypot(X-cx, Y-cy)*.9); a.relief(ring(X, Y, cx, cy, 36, 3.4), ROPE, 3.4, .52, .5, .2, INK, .1); a.light(np.where(ring(X, Y, cx, cy, 36, 3.4) < 0, tw*.17, 0))
    an = U(ring(X, Y, cx, cy-22, 5.4, 2.1), seg(X, Y, cx, cy-16, cx, cy+22, 3, 4), box(X, Y, cx, cy-10, 14, 2.6, 2), circ(X, Y, cx-14, cy-10, 3.4), circ(X, Y, cx+14, cy-10, 3.4), I(ring(X, Y, cx, cy+1, 21.5, 3.5), cy+7-Y), poly(X, Y, [(cx-29, cy+11), (cx-20, cy-3), (cx-13, cy+12)]), poly(X, Y, [(cx+29, cy+11), (cx+20, cy-3), (cx+13, cy+12)]), poly(X, Y, [(cx, cy+30), (cx-6, cy+21), (cx+6, cy+21)]))
    a.relief(an, IRON, 3.2, .66, .62, .45, INK, .22)
    pts = [(cx-3, cy-23), (cx+8, cy-15), (cx+11, cy-4), (cx-2, cy+4), (cx-11, cy+11), (cx+3, cy+17), (cx+13, cy+24)]; d = U(*[seg(X, Y, *p, *q, 2) for p, q in zip(pts, pts[1:])]); cut = ~((np.abs(X-cx) < 4.6) & (np.abs(Y-cy-13.5) < 4)); a.relief(np.where(cut, d, 9), ROPE, 2, .55, .5, .25, INK); a.light(np.where((d < 0) & cut, .2*np.sin((X+Y*1.7)*1.5), 0))
# ---- uncommon: a jade sea and a ship's wheel ----
SEA = ramp('#03170f', '#06301f', '#0a5236', '#137c4e', '#2cab6c', '#6edb98', '#c8ffd8')
def s_uncommon(a, X, Y, n, cx):
    a.fill(True, SEA, .72-.35*sm(10, 80, Y)+.07*np.sign(rays(X, Y, cx, 72, 11))*sm(90, 20, np.hypot(X-cx, Y-72))+(n.fbm(X*.05, Y*.12)-.5)*.3)
    for i, y in enumerate((74, 88, 103, 119, 136)): waves(a, X, Y, n, y, SEA, 3.2+i*.5, 8+i*1.6, .74-i*.07, .3-i*.04, i*2.1, BONE)
    for lx, ly, g in ((20, 40, .5), (98, 52, -.6), (28, 60, 1.4), (92, 34, .2)): qx, qy = rot(X, Y, lx, ly, g); a.relief(np.hypot((qx-lx)/1.0, (qy-ly)*2.1)-6, JADE, 2, .6, .5, .2, INK)
def e_uncommon(a, X, Y, n, cx, cy):
    parts = []
    for i in range(8): g = i*np.pi/4; c, s = np.cos(g), np.sin(g); parts += [seg(X, Y, cx+c*6, cy+s*6, cx+c*34, cy+s*34, 2.3, 1.9), seg(X, Y, cx+c*31, cy+s*31, cx+c*37, cy+s*37, 2.2, 3.6)]
    a.fill(circ(X, Y, cx, cy, 24) < 0, SEA, .12+(n.fbm(X*.1, Y*.1)-.5)*.2); a.relief(U(*parts), COPPER, 2.6, .5, .55, .35, INK, .25); r = ring(X, Y, cx, cy, 25, 4.4); a.relief(r, COPPER, 4, .5, .6, .4, INK, .3); a.fill(np.abs(ring(X, Y, cx, cy, 25, 0)) < .7, GOLD, .75, 0)
    for i in range(8): g = i*np.pi/4+np.pi/8; a.relief(circ(X, Y, cx+np.cos(g)*25, cy+np.sin(g)*25, 1.7), GOLD, 1.7, .7, .5, .4, INK)
    a.relief(circ(X, Y, cx, cy, 10), GOLD, 5, .5, .6, .4, INK); a.relief(circ(X, Y, cx, cy, 6), JADE, 6, .56, .6, .5, INK); a.fill(circ(X, Y, cx-2, cy-2.4, 1.6) < 0, JADE, 1, 0)
# ---- rare: the great wave and a log pose ----
BLUE = ramp('#030c28', '#06215a', '#0c3f96', '#1c6cd0', '#46a4f4', '#96d8ff', '#ecfbff')
GLASS = ramp('#041a40', '#0b3c7c', '#1a6cb8', '#48a8e8', '#a0e0ff', '#ffffff')
def s_rare(a, X, Y, n, cx):
    a.fill(True, BLUE, .28+.3*sm(120, 10, Y)+(n.fbm(X*.04, Y*.1)-.5)*.34); a.fill(circ(X, Y, 88, 38, 13) < 0, GLASS, .92+(n.fbm(X*.2, Y*.2)-.5)*.3); 
    for sx, sy in ((22, 28), (40, 36), (60, 24), (17, 52), (102, 62), (72, 34)): a.fill((np.abs(X-sx-.5)+np.abs(Y-sy-.5)) < 1.6, GLASS, 1, 0)
    # the curl: a spiral lip over a hollow face
    ang = np.arctan2(Y-66, X-30); r = np.hypot(X-30, Y-66); body = (Y > 76-26*np.exp(-((X-10)/20)**2)+6*np.sin(X*.05)) | (np.abs(r-24-ang*1.5) < 9-3*np.clip(ang+1.6, 0, 3)) & (Y < 70) & (X < 62); a.fill(body, BLUE, .52+.2*np.sin(r*.62+ang*2.)+(n.fbm(X*.12, Y*.12)-.5)*.2); ed = body & ~np.roll(body, 2, 0); a.fill(grow(ed), GLASS, .96, 0)
    foam = grow(ed, 3) & (n.fbm(X*.35, Y*.35, 2) > .56); a.fill(foam, GLASS, 1, 0)
    for i, y in enumerate((98, 112, 127, 143)): waves(a, X, Y, n, y, BLUE, 4, 9+i*2, .72-i*.07, .26-i*.03, i*1.7+1, GLASS)
def e_rare(a, X, Y, n, cx, cy):
    for sy in (-1, 1): a.relief(box(X, Y, cx, cy+sy*33, 11, 9, 2), COPPER, 3, .42, .5, .2, INK, .25); a.fill((np.abs(np.abs(X-cx)-8) < .7) & (np.abs(Y-cy-sy*33) < 8) & (Y.astype(int) % 4 < 2), BONE, .8, 0)
    a.relief(circ(X, Y, cx, cy, 31), STEEL, 6, .5, .6, .42, INK, .1)
    for i in range(12): g = i*np.pi/6; a.relief(circ(X, Y, cx+np.cos(g)*27, cy+np.sin(g)*27, 1.6), GOLD, 1.6, .7, .5, .4, INK)
    r = circ(X, Y, cx, cy, 22.5); a.relief(r, GOLD, 2, .5, .6, .4, INK); d = np.hypot(X-cx, Y-cy)/20.5; a.fill(d < 1, GLASS, .16+.5*sm(.35, 1, d)*sm(-16, 18, Y-cy+(X-cx)*.4)+(n.fbm(X*.1, Y*.1)-.5)*.12)
    for i in range(8): g = i*np.pi/4; a.fill(seg(X, Y, cx+np.cos(g)*16, cy+np.sin(g)*16, cx+np.cos(g)*(18.6), cy+np.sin(g)*18.6, .8) < 0, GLASS, .9, 0)
    qx, qy = rot(X, Y, cx, cy, .62); a.relief(poly(qx, qy, [(cx, cy-17), (cx+4.6, cy), (cx-4.6, cy)]), RED, 2.6, .62, .6, .4, INK); a.relief(poly(qx, qy, [(cx, cy+17), (cx-4.6, cy), (cx+4.6, cy)]), IRON, 2.6, .8, .5, .4, INK); a.relief(circ(X, Y, cx, cy, 3), GOLD, 3, .66, .5, .4, INK)
    a.fill((np.abs(np.hypot(X-cx, Y-cy)-17.4) < 1.1) & (np.arctan2(Y-cy, X-cx) > -2.7) & (np.arctan2(Y-cy, X-cx) < -1.75), GLASS, 1, 0); a.fill(np.hypot((X-cx+9), (Y-cy+10)*1.3) < 2.4, GLASS, 1, 0)
# ---- epic: a kraken holding the storm ----
STORM = ramp('#08041c', '#160a3a', '#2c1464', '#4c2496', '#7a46cc', '#b488f4', '#f0dcff')
FLESH = ramp('#1a0630', '#3a0e58', '#661e86', '#9a3aac', '#cf66c8', '#ff9ede', '#ffe0f4')
BOLT = ramp('#5a30c0', '#9a70ff', '#d8c4ff', '#ffffff')
def s_epic(a, X, Y, n, cx):
    q = n.fbm(X*.05+n.fbm(X*.04, Y*.06)*3, Y*.09, 5); a.fill(True, STORM, .16+.62*sm(.3, .75, q)*sm(140, 0, Y)+.12*sm(60, 0, np.hypot(X-cx, Y-72)))
    for pts in ([(18, 16), (25, 30), (19, 36), (28, 52), (22, 58), (27, 72)], [(101, 18), (94, 31), (101, 38), (92, 52), (98, 64)], [(94, 31), (86, 40), (88, 47)]):
        d = U(*[seg(X, Y, *p, *q, .8) for p, q in zip(pts, pts[1:])]); a.fill(d < 3.4, STORM, .8-.12*d, 1); a.fill(d < 0, BOLT, 1, 0)
    for i, y in enumerate((112, 127, 143)): waves(a, X, Y, n, y, STORM, 5, 7+i*2, .62-i*.08, .16, i*2.3, BOLT)
def tent(a, X, Y, pts, r0, r1, inner):
    P = np.array(pts, float); t = np.linspace(0, len(P)-1.001, 90); i = t.astype(int); f = (t-i)[:, None]; g = lambda k: P[np.clip(i+k, 0, len(P)-1)]; C = .5*((2*g(0))+(-g(-1)+g(1))*f+(2*g(-1)-5*g(0)+4*g(1)-g(2))*f**2+(-g(-1)+3*g(0)-3*g(1)+g(2))*f**3); R = r0+(r1-r0)*np.linspace(0, 1, 90)**.8
    d = np.minimum.reduce([np.hypot(X-x, Y-y)-r for (x, y), r in zip(C, R)]); a.relief(d, FLESH, 5, .46, .6, .35, INK, .2)
    for k in range(4, 84, 6): nx, ny = C[k+1]-C[k]; L = np.hypot(nx, ny)+1e-6; sx, sy = C[k][0]-ny/L*R[k]*.52*inner, C[k][1]+nx/L*R[k]*.52*inner; c = circ(X, Y, sx, sy, max(.9, R[k]*.36)); a.fill((c < .8) & (d < -.6), FLESH, .18, 0); a.fill((c < 0) & (d < -.6), FLESH, .92, 0)
def e_epic(a, X, Y, n, cx, cy):
    r = np.hypot(X-cx, Y-cy+2); a.fill(r < 31, STORM, .34+.6*sm(31, 14, r)); tent(a, X, Y, [(cx+8, 146), (cx+30, 118), (cx+36, 84), (cx+24, 50), (cx+2, 41), (cx-12, 50), (cx-6, 58)], 8.5, 1.5, 1)
    c = circ(X, Y, cx, cy, 17); a.relief(c, VIOL, 14, .5, .55, .4, INK); a.light(np.where(c < 0, .25*(n.fbm(X*.14+n.at(X*.1, Y*.1)*3, Y*.14)-.5)*2, 0)); b = poly(X, Y, [(cx+5, cy-13), (cx-7, cy+2), (cx-1, cy+2), (cx-4, cy+13), (cx+8, cy-3), (cx+1, cy-3)]); a.fill(b < 1.4, VIOL, .1, 0); a.fill(b < 0, BOLT, .98-.2*sm(cy-6, cy+12, Y), .4); a.fill(circ(X, Y, cx-8, cy-9, 2.2) < 0, VIOL, 1, 0)
    tent(a, X, Y, [(cx-6, 148), (cx-32, 124), (cx-39, 92), (cx-30, 66), (cx-12, 84), (cx+6, 95), (cx+22, 88), (cx+20, 78)], 9.5, 1.5, -1); tent(a, X, Y, [(cx+30, 146), (cx+42, 128), (cx+38, 110), (cx+28, 110), (cx+28, 118)], 6, 1.4, 1); tent(a, X, Y, [(cx-26, 147), (cx-44, 132), (cx-42, 114), (cx-33, 113)], 5, 1.3, -1)
# ---- legendary: the sun, crossed blades and a crowned skull ----
SUN = ramp('#2e0606', '#661206', '#a8300a', '#dc6412', '#fb9c22', '#ffd050', '#fff4b4')
def s_legendary(a, X, Y, n, cx):
    r = np.hypot(X-cx, Y-68); k = rays(X, Y, cx, 68, 9, .4); a.fill(True, SUN, .3+.46*sm(100, 14, r)+.12*np.sign(k)*sm(8, 30, r)+(n.fbm(X*.06, Y*.06)-.5)*.16); a.fill((np.abs(k) < .13) & (r > 30), SUN, .92, 0)
    for i, (x0, y0, s) in enumerate(((16, 122, 13), (36, 130, 12), (60, 126, 14), (84, 131, 12), (104, 121, 13), (24, 142, 14), (50, 144, 13), (76, 143, 14), (100, 141, 15))): c = circ(X, Y, x0, y0, s); a.fill(c < 0, RED, .34+.34*sm(s, -s, Y-y0)+i*.012); a.fill((np.abs(c+1) < .8) & (Y < y0+4), GOLD, .82, 0); a.fill((np.abs(circ(X, Y, x0+2, y0+2, s*.45)) < .7) & (Y < y0+4), GOLD, .62, 0)
def e_legendary(a, X, Y, n, cx, cy):
    a.relief(ring(X, Y, cx, cy-2, 37, 2.2), GOLD, 2.2, .56, .55, .4, INK)
    for i in range(16): g = i*np.pi/8+.2; a.relief(poly(X, Y, [(cx+np.cos(g)*46, cy-2+np.sin(g)*46), (cx+np.cos(g+.09)*38.5, cy-2+np.sin(g+.09)*38.5), (cx+np.cos(g-.09)*38.5, cy-2+np.sin(g-.09)*38.5)]), GOLD, 2, .7, .5, .3, INK) if i % 1 == 0 else None
    a.fill(circ(X, Y, cx, cy-2, 34) < 0, RED, .2+.2*sm(36, 0, np.hypot(X-cx, Y-cy))+(n.fbm(X*.08, Y*.08)-.5)*.15)
    for sg in (-1, 1):
        qx, qy = rot(X, Y, cx, cy+4, sg*.85); a.relief(poly(qx, qy, [(cx-2.8, cy+26), (cx-3, cy-30), (cx, cy-37), (cx+3, cy-30), (cx+2.8, cy+26)]), STEEL, 2.8, .66, .6, .45, INK); a.relief(box(qx, qy, cx, cy+25, 9, 2.4, 2), GOLD, 2.4, .56, .55, .4, INK); a.relief(box(qx, qy, cx, cy+33, 2.4, 7, 1), RED, 2.4, .5, .5, .2, INK); a.relief(circ(qx, qy, cx, cy+41, 3.4), GOLD, 3.4, .6, .55, .4, INK)
    sk = U(np.hypot((X-cx)*.95, (Y-cy-1)*1.04)-19, I(np.abs(X-cx)-15, np.hypot((X-cx)*.8, Y-cy-9)-13), box(X, Y, cx, cy+18, 11, 8, 3)); a.relief(sk, BONE, 9, .6, .5, .25, INK, .14)
    for sg in (-1, 1): e = U(np.hypot((X-cx-sg*7.8), (Y-cy-5)*1.05)-5.8, 99+X*0); e = I(e, cy-(X-cx)*sg*.35+.6-Y+2); a.fill(e < 0, SUN, .02, 0); a.fill(np.hypot(X-cx-sg*7.2, Y-cy-6)-2 < 0, SUN, .7, 0); a.fill(np.hypot(X-cx-sg*7.2, Y-cy-6)-1 < 0, SUN, 1, 0); a.fill((np.abs(e-.6) < .7) & (Y > cy+7), BONE, .98, 0)
    a.fill(poly(X, Y, [(cx, cy+9.5), (cx-3, cy+14.5), (cx+3, cy+14.5)]) < 0, SUN, .02, 0)
    for i in range(-2, 3): a.fill((np.abs(X-cx-i*3.8-.3) < .7) & (Y > cy+19) & (Y < cy+26), BONE, .12, 0)
    cy2 = cy-16; cr = poly(X, Y, [(cx-17, cy2+5), (cx-20, cy2-12), (cx-10.5, cy2-4), (cx, cy2-18), (cx+10.5, cy2-4), (cx+20, cy2-12), (cx+17, cy2+5)]); a.relief(U(cr, box(X, Y, cx, cy2+5, 18, 3.4, 2)), GOLD, 3.6, .56, .6, .45, INK, .08)
    for x0, y0, s, r in ((0, -18, 3.2, RED), (-20, -12, 2.6, STEEL), (20, -12, 2.6, STEEL)): a.relief(circ(X, Y, cx+x0, cy2+y0, s), r, s, .62, .6, .5, INK)
    for i in (-2, -1, 0, 1, 2): a.relief(circ(X, Y, cx+i*7.2, cy2+5, 1.9), RED if i % 2 == 0 else JADE, 1.9, .6, .6, .5, INK)
if __name__ == '__main__':
    L = [pack('common', SAIL, IRON, s_common, e_common, 3), pack('uncommon', SEA, COPPER, s_uncommon, e_uncommon, 5), pack('rare', BLUE, STEEL, s_rare, e_rare, 8), pack('epic', STORM, VIOL, s_epic, e_epic, 12), pack('legendary', SUN, GOLD, s_legendary, e_legendary, 21)]
    S = Image.new('RGBA', (W*5+60, H+20), '#10143a'); [S.alpha_composite(p, (10+i*(W+10), 10)) for i, p in enumerate(L)]; S.resize((S.width*3, S.height*3), 0).save('/tmp/dk/packs.png')
