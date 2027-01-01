"""The Grand Corrida's picture in the lobby menu, beside the decks and the fruit tree, and on the daily voyage. python3 scripts/art/corrida-menu.py
One big thing, like the other two: a gladiator in front of the lit gate. The left is left quiet for the words."""
import sys; sys.path.insert(0, 'scripts/art'); from davy_kit import *
# `share` paints the same scene taller, for the picture that comes with a link
# `card` is the same gate stood on end and empty, for a share card with the player's own captain in it
SHARE, CARD = 'share' in sys.argv, 'card' in sys.argv; W, H, CX, UP = (400, 210, 268, 62) if SHARE else (216, 270, 108, 106) if CARD else (424, 132, 300, 0); a = Art(W, H, 31); a.y -= UP; X, Y, n = a.x, a.y, a.n; rng = np.random.default_rng(8); INK = ramp('#06030f')
SKY = ramp('#070622', '#0f0b38', '#1e1458', '#35207a', '#57288c', '#85358e', '#b94a86', '#ee7878', '#ffb07c'); WALL = ramp('#0b0720', '#190f38', '#2c1a50', '#482a66', '#6e3f78', '#9c5a84', '#cf8490', '#f8b89c'); LIT = ramp('#5c1620', '#a83018', '#e8641c', '#ffa030', '#ffd35c', '#fff2b0', '#fffdf0'); FIRE = ramp('#8c1a10', '#e0480e', '#ff8a1c', '#ffc840', '#fff2a0', '#fffff4'); GOLD = ramp('#2a0e10', '#6a300e', '#b06812', '#f0a828', '#ffdc68', '#fff6c0'); SAND = ramp('#0d0824', '#1f1240', '#3a1e58', '#6a3264', '#a84e62', '#e47c58', '#ffb45c', '#ffe08c'); NIGHT = ramp('#04020c', '#0c0620', '#1a0e38', '#341c58')
CLOTH = [ramp('#300414', '#700c24', '#b81c34', '#f04a50', '#ff9a90'), ramp('#06123c', '#0e2c7c', '#1c58c8', '#4c98ff', '#b0dcff'), ramp('#02201c', '#08503c', '#12906a', '#34d098', '#a8ffd8'), ramp('#3a1604', '#84420a', '#d08418', '#ffc038', '#ffeca0')]
# the same dusk as the sea by the decks
a.fill(True, SKY, .15+.44*sm(0, 104, Y)**1.15+.3*np.exp(-((X-215)/130)**2-((Y-92)/40)**2)+(n.fbm(X*.011, Y*.075, 5)-.5)*.34, .9)
for i in range(34): x, y = rng.random()*W, rng.random()*74; a.fill((np.abs(X-x) < .6) & (np.abs(Y-y) < .6), SKY, .98 if i % 3 else .8, 0)
# far hills, two soft ridges, each with one clean lit edge
for k, (b, h, t) in enumerate(((98, 7, .5), (106, 6, .36))): r = b-h*np.sin(X*.021+k*2.2)-h*.5*np.sin(X*.047+k); a.fill(Y > r, SKY, t-.006*(Y-r), .7); a.fill((Y > r) & (Y < r+1.2), SKY, .86-.14*k, 0)
# ───── the Colosseum: one round wall, near and huge ─────
R = 152.; u = (X-CX)/R; inb = np.abs(u) < 1; th = np.arcsin(np.clip(u, -.999, .999)); cs = np.cos(th); rim = 46-9*cs; base = 108+5*cs; v = (Y-rim)/(base-rim); body = inb & (v >= 0) & (Y < base)
a.fill(inb & (Y > rim-1.6) & (v < 0), INK, 0, 0); a.fill((np.abs(u) < 1.012) & ~inb & (Y > 46) & (Y < 109), INK, 0, 0)
side = .46*cs-.1*u; a.fill(body, WALL, .1+side+(n.fbm(th*22, Y*.12)-.5)*.16, .7)
def band(v0, v1, t): m = body & (v > v0) & (v < v1); a.fill(m, WALL, t+side, .35); a.fill(body & (v >= v1) & (v < v1+.022), INK, 0, 0)
band(0, .055, .42); band(.055+.022, .1, .24); band(.44, .49, .42); band(.51, .535, .24)
def arches(v0, v1, step, half, off, hot):
    """Openings of equal size round the wall, so they crowd together towards the sides as they turn away."""
    s = (th/step+off); i = np.floor(s); q = (s-i-.5)*step*R*np.maximum(cs, .3); w = half*np.maximum(cs, .3); top = rim+(base-rim)*v0; bot = rim+(base-rim)*v1; e = np.where(Y < top+half, np.hypot(q/np.maximum(cs, .3), Y-top-half)-half, np.abs(q/np.maximum(cs, .3))-half); e = np.maximum(e, Y-bot); m = body & (np.abs(th) < 1.36)
    a.fill(m & (e < 2.6) & (e >= 1.2), WALL, .36+side, .3); a.fill(m & (e < 1.3) & (e >= 0), INK, 0, 0); k = (Y-top)/(bot-top); a.fill(m & (e < 0), LIT, hot-.3+.55*k+.14*cs-.05*np.abs(q)/half*3, .7); a.fill(m & (e < 0) & (q*np.sign(u+1e-6) < -half*np.maximum(cs, .3)+2.4), LIT, .06, .3)
    hd = np.sin(i*7.3+v0*30); hx_ = hd*half*.35; p = (np.hypot(q-hx_, Y-bot+5.6) < 2.2) | ((np.abs(q-hx_) < 3) & (Y > bot-3.8)); a.fill(m & (e < 0) & p & (np.abs(hd) < .85), NIGHT, .2, 0) # somebody watching
arches(.16, .41, .135, 6.2, .5, .5); arches(.6, 1., .19, 8.6, .5, .46)
# a crown of spears and flags along the rim
for i, s in enumerate(np.linspace(-1.2, 1.2, 9)):
    x = CX+R*np.sin(s); y = 46-9*np.cos(s); 
    if x > W+10 or abs(x-CX) < 56: continue
    a.fill((np.abs(X-x) < 1.1) & (Y < y) & (Y > y-17), INK, 0, 0); c = CLOTH[i % 4]; f = (X > x+1) & (X < x+13) & (np.abs(Y-(y-13+1.1*np.sin((X-x)*.5+i))) < 4.2-(X-x)*.27); a.fill(grow(f) & ~f, INK, 0, 0); a.fill(f, c, .62+.2*np.sin((X-x)*.5+i), .3)
# four long banners, one for each block
for s, c in ((-.83, 0), (-.61, 1), (.61, 2), (.83, 3)):
    x = CX+R*np.sin(s); wd = 8.4*np.cos(s); y0 = rim[0, int(min(x, W-1))]+4; q = X-x-.8*np.sin(Y*.12+s*9); b = np.maximum(np.abs(q)-wd, np.maximum(y0-Y, Y-(y0+50-np.abs(q)*-.0)-(wd-np.abs(q))*.9)); a.fill((b < 1.6) & (b >= 0), INK, 0, 0); a.fill(b < 0, GOLD, .7-.02*q, .2); a.fill(b < -1.6, CLOTH[c], .5+.2*np.sin(q*.75+.6)-.18*sm(y0, y0+56, Y), .5)
    em = np.minimum(np.hypot(q, Y-y0-24)-3.1, np.abs(np.hypot(q, Y-y0-24)-5.)-.6); a.fill(b < -2.6, CLOTH[c], a.T, .4) if 0 else None; a.fill((em < 0) & (b < -2), GOLD, .8-.03*q, .2); a.relief(rect_ := np.maximum(np.abs(X-x)-wd-2, np.abs(Y-y0)-1.6), GOLD, 1.6, .64, .5, .5, INK)
# ───── the gate: tall, deep, and full of light ─────
GT, GW, GB = 48, 29, 114
tw = np.maximum(np.abs(X-CX)-46, np.maximum(28-Y, Y-113)); a.fill((tw < 1.5) & (tw >= 0), INK, 0, 0); brk = ((Y-28) % 9 < 1) | (((X+(np.floor((Y-28)/9) % 2)*9) % 18) < 1); a.fill(tw < 0, WALL, .58-.0035*(X-CX)+(n.fbm(X*.09, Y*.12)-.5)*.16-.13*brk, .6) # the gatehouse, taller than the wall
for y0, y1, w_, t_ in ((23, 28.5, 51, .8), (17.5, 21.5, 47, .7)): q = np.maximum(np.abs(X-CX)-w_, np.maximum(y0-Y, Y-y1)); a.relief(q, WALL, 2.4, t_, .5, .3, INK)
for i in range(7): a.relief(np.maximum(np.abs(X-CX-(i-3)*15)-4.2, np.maximum(10.5-Y, Y-18)), WALL, 2.4, .72-.02*i, .5, .3, INK)
def gate(w, t): return np.maximum(np.where(Y < t+w, np.hypot(X-CX, Y-t-w)-w, np.abs(X-CX)-w), Y-GB)
ag = np.arctan2(GT+GW-Y, X-CX); k = np.where(Y < GT+GW, ag/np.pi*11, np.where(X > CX, -(Y-GT-GW)/9., 11+(Y-GT-GW)/9.)); fr = gate(GW+12, GT-12); a.fill((fr < 1.6) & (fr >= 0), INK, 0, 0); a.fill(fr < 0, WALL, np.where(np.floor(k) % 2 == 0, .84, .62)-.012*(X-CX)+.1*np.sin(ag)*(Y < GT+GW), .4); a.fill((fr < 0) & (np.abs((k % 1)) < .1), INK, 0, 0); g2 = gate(GW+3, GT-3); a.fill((g2 < 1.3) & (g2 >= 0), INK, 0, 0); a.fill(g2 < 0, GOLD, .72-.012*(X-CX), .3); g = gate(GW, GT); a.fill((g < 1.2) & (g >= 0), INK, 0, 0)
r = np.hypot((X-CX)*.9, (Y-84)*.74); a.fill(g < 0, LIT, 1.06-r/40, .7); ray = np.arctan2(Y-98, X-CX); a.light(.1*(np.sin(ray*13) > .2), (g < 0) & (Y < 98))
# the keystone
a.relief(poly(X, Y, [(CX-8.5, 31), (CX+8.5, 31), (CX+5, 50), (CX-5, 50)]), GOLD, 3, .62, .6, .5, INK); a.relief((np.abs(X-CX)*1.25+np.abs(Y-39)-5), CLOTH[0], 3, .6, .8, .8, INK)
# ───── the sand, lit from inside ─────
fl = 112+1.4*np.sin(X*.045+.6)+.8*np.sin(X*.11); a.fill((Y > fl-1.4) & (Y < fl), INK, 0, 0); sp = np.abs(X-CX)-(24+(Y-112)*2.1); a.fill(Y >= fl, SAND, .3+.5*np.exp(-np.maximum(sp, 0)/16)*(sp > -99)-.012*(Y-112)+(n.fbm(X*.05, Y*.4)-.5)*.2, .6)
for kk, (b, am, p) in enumerate(((118, 1.6, 0), (125, 2, 2))): y = b+am*np.sin(X*.05+p)+.9*np.sin(X*.09+p*2); a.fill((Y >= y) & (Y < y+1.15), SAND, .58+.42*np.exp(-np.maximum(np.abs(X-CX)-40, 0)/40), 0); a.light(-.1, (Y >= y+1.2) & (Y < y+4))
# ───── two great fires on columns ─────
def tongue(x, y, w, h, lean, hot): # one lick of flame with a curled tip
    t = np.clip((y-Y)/h, 0, 1); mid = x+lean*t*t+w*.3*np.sin(t*4.4+x); ww = w*np.sin(np.minimum(1, (1-t)*1.2+.06)*np.pi*.62)**1.15; q = 1-np.abs(X-mid)/np.maximum(ww, .05); return np.where((Y <= y) & (Y > y-h), q*hot*(1-.35*t), 0)
for x, d in ((CX-60, -1), (CX+60, 1)):
    a.relief(np.maximum(np.abs(X-x)-5.5, np.maximum(86-Y, Y-115)), WALL, 5, .6, .55, .2, INK); [a.fill((np.abs(X-x-o) < .6) & (Y > 90) & (Y < 111), WALL, .2, 0) for o in (-2, 2)]; a.relief(np.maximum(np.abs(X-x)-8.5, np.abs(Y-114)-2.6), WALL, 2.4, .66, .5, .3, INK)
    h = np.maximum.reduce([tongue(x, 78, 11, 31, 3*d, 1.1), tongue(x-6, 78, 6, 21, -5, .95), tongue(x+6, 78, 6, 23, 5, .95), tongue(x+d*2, 78, 6, 38, 6*d, .75)]); m = h > .03; a.light(.3*np.exp(-(np.hypot(X-x, Y-66)/30)**2), ~m); a.fill(grow(m) & ~m, INK, 0, 0); a.fill(m, FIRE, .12+h, .45)
    a.relief(np.maximum(np.hypot((X-x)/1.5, Y-76)-10.5, 77-Y), GOLD, 5, .56, .62, .6, INK); a.relief(np.maximum(np.abs(X-x)-17, np.abs(Y-77.5)-2.2), GOLD, 2.2, .68, .55, .6, INK); [a.relief(circ(X, Y, x+o, 82.5, 1.7), CLOTH[0], 1.6, .66, .5, .6) for o in (-7, 0, 7)]
if CARD: a.out().convert('RGB').save('public/art/share/arena.png', optimize=True); sys.exit()
# ───── and the one who has come to win it, seen from behind, cape in the wind ─────
GX, GY = CX, 119; from scipy.ndimage import gaussian_filter1d as soft
def blob(L, k=3.): # a closed curve through these points, so cloth has no corners
    Q_ = np.array(L, float); t_ = np.linspace(0, len(Q_), 260, endpoint=False); i_ = t_.astype(int); f_ = (t_-i_)[:, None]; g_ = lambda j: Q_[(i_+j) % len(Q_)]; C_ = .5*(2*g_(0)+(g_(1)-g_(-1))*f_+(2*g_(-1)-5*g_(0)+4*g_(1)-g_(2))*f_**2+(3*g_(0)-g_(-1)-3*g_(1)+g_(2))*f_**3); return poly(X, Y, [(GX+p, GY-q) for p, q in C_])
def solid(q, rp, t, dith=.4): a.fill((q < 1.3) & (q >= 0), INK, 0, 0); a.fill(q < 0, rp, t, dith)
a.fill((np.abs(X-GX) < 9+(Y-GY)*1.1) & (Y > GY-1), SAND, .2, .5) # his shadow, thrown towards us
for d in (-1, 1): solid(seg(X, Y, GX+d*4.6, GY-12, GX+d*6.2, GY-3, 3.1, 2.7), NIGHT, .5-.2*d*.5); solid(np.maximum(np.hypot((X-GX-d*6.8)/1.35, Y-GY+1.6)-3.1, Y-GY-.6), NIGHT, .7)
# the sword, point down in his right hand, catching the fire
sx, sy, ex, ey = GX+17.5, GY-25, GX+27, GY+5; L_ = np.hypot(ex-sx, ey-sy); ux, uy = (ex-sx)/L_, (ey-sy)/L_; al, ac = (X-sx)*ux+(Y-sy)*uy, -(X-sx)*uy+(Y-sy)*ux; bl = np.maximum(np.abs(ac)-2.5+2.4*sm(L_-7, L_, al), np.maximum(1-al, al-L_)); solid(bl, ramp('#2a2c5c', '#6a74ac', '#b4c8ec', '#f4fbff'), np.where(ac < 0, .95, .4), .2); solid(np.maximum(np.abs(al)-1.5, np.abs(ac)-5.6), GOLD, .74, .2); solid(seg(X, Y, sx-ux*2, sy-uy*2, sx-ux*7, sy-uy*7, 1.5), GOLD, .4, .2)
solid(seg(X, Y, GX+10, GY-35, GX+15.6, GY-29, 3.4, 2.7), NIGHT, .66); solid(np.hypot(X-GX-16, Y-GY+28.4)-3, ramp('#6a3040', '#b8685a', '#f4b08c'), .6)
# the cape: one great sweep of it
cape = blob([(-9, 39), (0, 41), (9, 39), (12, 33), (12.5, 22), (13, 12), (11, 7), (5, 9), (0, 5.5), (-6, 8), (-13, 4), (-20, 7.5), (-29, 5), (-37, 11), (-31, 15), (-22, 20), (-15, 28), (-12.5, 35)]); dn = np.clip((Y-GY+40)/36, 0, 1); fan = (X-GX+dn**2*9)/(8+dn*13); fold = np.sin(fan*6.6+.7+dn*1.1); CAPE = ramp('#26030f', '#560a1e', '#96142c', '#d42e38', '#ff6a54', '#ffb494'); solid(cape, CAPE, .48+.24*fold-.12*dn+.1*np.sin(fan*13)*.5, .45)
a.fill((cape < 0) & (cape > -1.6) & (Y < GY-10), CAPE, .96, 0); a.fill((cape < 0) & (cape > -2.4) & (Y > GY-14) & (fold > -.4), GOLD, .72, .2) # light on its shoulders, gold along its hem
for d in (-1, 1): solid(np.hypot((X-GX-d*9.5), (Y-GY+37)*1.25)-4.4, GOLD, .74-.06*(X-GX-d*9.5)*.8-.05*(Y-GY+37), .3)
# the helmet from behind: horns, neck guard, crest
for d in (-1, 1):
    A = np.array([(d*5, 46), (d*13, 46), (d*16, 51), (d*14.5, 60)]); hh = np.min([np.hypot(X-GX-c[0], Y-GY+c[1])-3*(1-q)**.75-.35 for q in np.linspace(0, 1, 50) for c in [(1-q)**3*A[0]+3*q*(1-q)**2*A[1]+3*q*q*(1-q)*A[2]+q**3*A[3]]], 0); a.relief(hh, ramp('#4a2440', '#9c6c70', '#e6c29c', '#fff8dc'), 2.6, .66, .5, .4, INK)
hm = np.minimum(np.hypot(X-GX, (Y-GY+46)*.98)-6.6, poly(X, Y, [(GX-6.4, GY-46), (GX+6.4, GY-46), (GX+7.4, GY-39), (GX-7.4, GY-39)])); a.relief(hm, GOLD, 5, .52, .66, .6, INK); a.fill((hm < -.5) & (np.abs(Y-GY+43) < .7), INK, 0, 0)
cr = np.maximum(np.abs(X-GX)-2.5, np.maximum(GY-57.5-Y, Y-GY+41+0*X)); cr = np.maximum(cr, np.hypot(X-GX, (Y-GY+47)*.95)-10.4); solid(cr, CAPE, .62+.2*np.sin(Y*1.9)-.07*(X-GX), .2)
# sparks from the fires, drifting to the quiet side
for i in range(26): t = rng.random(); x = CX-50-t*150+rng.random()*80; y = 84-t*66-rng.random()*14; a.fill((np.abs(X-x) < (1.1 if t < .3 else .6)) & (np.abs(Y-y) < (1.1 if t < .3 else .6)), FIRE, .9-.5*t, 0)
a.light(-.3*sm(190, 20, X)*sm(30, 70, Y), True); im = a.out().convert('RGB'); im.save('/tmp/lu/share-bg.png' if SHARE else 'public/art/corrida/menu.png', optimize=True)
