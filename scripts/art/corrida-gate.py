"""The gate of the Colosseum: the tunnel the captains come out of, the arch round it, and the royal box on top. python3 scripts/art/corrida-gate.py
Drawn at twice the size it is shown. The way through is left open: the game puts the tunnel behind it, and the iron gate between the two."""
import os, sys; sys.path.insert(0, 'scripts/art'); from davy_kit import *
OUT = 'public/arena/art/corrida/'; W, H, UP = 420, 510, 40; CX = 210; INK = ramp('#0e0716')
STONE = ramp('#1e1020', '#402430', '#6e4444', '#a06c58', '#cc9c78', '#ecc8a0', '#fff0d0'); PALE = ramp('#2a1c30', '#54405a', '#8a7282', '#bca8a8', '#e2d4c8', '#fbf4e6', '#ffffff'); GOLD = ramp('#2e1006', '#6a300a', '#ae6410', '#e8a020', '#ffd250', '#fff0a4', '#fffce8'); RED = ramp('#22020e', '#4a0618', '#7e0c24', '#b81c30', '#e44040', '#ff8068', '#ffc8b0'); CREAM = ramp('#4a2c30', '#8a6450', '#c8a078', '#ecd0a0', '#fff0cc', '#fffdf0'); IRON = ramp('#08070e', '#16141f', '#2c2a3c', '#4c4a62', '#7c7c98', '#b8bcd0', '#f0f4ff'); FIRE = ramp('#8a1c08', '#e0500c', '#ff9a1c', '#ffdc5c', '#fffbe0'); GEM = ramp('#3a0412', '#8c0c24', '#e02844', '#ff8088', '#ffe8e4')
a = Art(W, H, 17); X, Y, n = a.x, a.y-UP, a.n; lamps = []
def put(q, r, t, dith=.5, line=1.5):
    if line: a.fill((q < line) & (q >= 0), INK, 0, 0)
    a.fill(q < 0, r, t, dith)
def rect(x0, x1, y0, y1): return np.maximum(np.maximum(x0-X, X-x1), np.maximum(y0-Y, Y-y1))
def slab(x0, x1, y0, y1, r=STONE, b=3, base=.6, tex=.16): a.relief(rect(x0, x1, y0, y1), r, b, base, .5, .25, INK, tex)
def bead(y, x0, x1, r=GOLD, step=5, s=1.9): # a string of beads
    q = np.hypot(((X-x0) % step)-step/2, Y-y)-s; m = (X > x0) & (X < x1); a.fill(m & (np.abs(Y-y) < s+1.2), INK, 0, 0); a.fill(m & (q < 0), r, .72-.14*(Y-y)-.12*(((X-x0) % step)-step/2), .2)
def sun(x, y, s, gem=GEM): # the Corrida's own mark
    r = np.hypot(X-x, Y-y); an = np.arctan2(Y-y, X-x); k = np.abs(((an/np.pi*6) % 1)-.5)*2; ray = r-s*(1.05+.95*np.clip(1-k*1.5, 0, 1)); put(ray, GOLD, .7-.25*((X-x)+(Y-y))/s/3-.18*(k > .34), .3); a.relief(circ(X, Y, x, y, s*1.02), GOLD, s*.5, .58, .6, .5, INK); a.relief(circ(X, Y, x, y, s*.62), gem, s*.55, .5, .7, .7, INK)
def bull(x, y, s): # head on, in gold
    for d in (-1, 1):
        P = [(x+d*s*.5, y-s*.62), (x+d*s*1.15, y-s*.72), (x+d*s*1.55, y-s*1.05), (x+d*s*1.52, y-s*1.62)]; A = np.array(P); t = np.linspace(0, 1, 40); C = [(1-u)**3*A[0]+3*u*(1-u)**2*A[1]+3*u*u*(1-u)*A[2]+u**3*A[3] for u in t]; h = np.minimum.reduce([np.hypot(X-c[0], Y-c[1])-s*.27*(1-u*.9) for c, u in zip(C, t)]); a.relief(h, PALE, s*.24, .62, .55, .4, INK)
        q = poly(X, Y, [(x+d*s*.55, y-s*.45), (x+d*s*1.15, y-s*.5), (x+d*s*1.0, y-s*.12), (x+d*s*.6, y-s*.1)]); a.relief(q, GOLD, s*.2, .5, .6, .3, INK)
    f = poly(X, Y, [(x-s*.6, y-s*.8), (x+s*.6, y-s*.8), (x+s*.7, y-s*.2), (x+s*.42, y+s*.55), (x+s*.34, y+s*1.02), (x-s*.34, y+s*1.02), (x-s*.42, y+s*.55), (x-s*.7, y-s*.2)]); a.relief(f, GOLD, s*.5, .54, .62, .45, INK); a.relief(poly(X, Y, [(x-s*.14, y-s*.7), (x+s*.14, y-s*.7), (x+s*.2, y+s*.5), (x-s*.2, y+s*.5)]), GOLD, s*.14, .66, .5, .4)
    for d in (-1, 1): e = poly(X, Y, [(x+d*s*.24, y-s*.06), (x+d*s*.56, y-s*.3), (x+d*s*.5, y-s*.02)]); a.fill(e < 1.1, INK, 0, 0); a.fill(e < 0, GEM, .85, 0); a.fill(np.hypot(X-x-d*s*.15, Y-y-s*.78) < s*.085, INK, 0, 0)
    g = np.abs(np.hypot((X-x), (Y-y-s*1.02)*1.0)-s*.26)-s*.06; g = np.maximum(g, y+s*.86-Y); a.relief(g, PALE, s*.06, .7, .5, .4, INK)
def column(x, y0, y1, r, flutes=7, body=None):
    """Fluted, on a stepped foot, with a leafed gold capital."""
    u = np.clip((X-x)/r, -1, 1); th = np.arcsin(u)/np.pi+.5; fl = (th*flutes) % 1; q = np.maximum(np.abs(X-x)-r*(1-.035*np.sin(np.clip((Y-y0)/(y1-y0), 0, 1)*np.pi)*-1), np.maximum(y0-Y, Y-y1)); put(q, PALE if body is None else body, (.82 if body is None else .68)-.34*(u+.34)**2-.26*np.clip(u, 0, 1)-.17*(np.abs(fl-.5) > .33)+.08*(np.abs(fl-.3) < .1)+(n.fbm(X*.05, Y*.03)-.5)*.2, .5)
    for dy, w, h in ((0, 5, 7), (-7, 3, 5), (-12, 1.5, 3)): slab(x-r-w, x+r+w, y1+dy-h+7, y1+dy+7, STONE if dy == 0 else PALE, 2, .66)
    a.relief(rect(x-r-1, x+r+1, y1-15, y1-12.5), GOLD, 1.3, .66, .5, .5, INK); ct = y0-16; bell = np.maximum(np.abs(X-x)-(r+.5+5*np.clip((y0-Y)/16, 0, 1)**2), np.maximum(ct-Y, Y-y0)); put(bell, GOLD, .46-.3*u, .5)
    for row, (yy, k, hh) in enumerate(((y0, 4, 9), (y0-5, 3, 10))):
        for i in range(k): lx = x+(i-(k-1)/2)*(2*r/(k-.4)); lf = np.hypot((X-lx)/(r/k*1.05), np.maximum((Y-(yy-hh*.55))/(hh*.55), -9))-1; lf = np.maximum(lf*r/k, Y-yy); put(lf, GOLD, .74-.03*(X-lx)*2-.35*(np.abs(X-lx) < .7)-.1*row+.3*np.clip((yy-hh*.6-Y)/hh, -1, 1), .3, 1)
    for d in (-1, 1): vx, vy = x+d*(r+3.4), ct+3.6; rr = np.hypot(X-vx, Y-vy); put(rr-4.3, GOLD, .72-.06*(X-vx)-.06*(Y-vy)-.35*((rr % 2.6) < .8), .2)
    slab(x-r-7, x+r+7, ct-4, ct, PALE, 1.8, .74)
# ───────── the arch and everything beside it ─────────
AY, AR = 350, 62; half = np.where(Y < AY, np.hypot(X-CX, Y-AY), np.abs(X-CX)); way = np.maximum(half-AR, Y-453); ang = np.arctan2(AY-Y, X-CX); up = Y < AY
wall = rect(74, 346, 258, 452); cw, chh = 24., 13.; row = np.floor((Y-258)/chh); cx_ = ((X-74+(row % 2)*cw/2)/cw); gap = (((Y-258)/chh) % 1 < .12) | ((cx_ % 1) < .07); tone = n.at(np.floor(cx_)*3.3+5, row*2.7); put(wall, STONE, .5+.2*(tone-.5)+(n.fbm(X*.07, Y*.07)-.5)*.34-.3*gap+.13*((((Y-258)/chh) % 1 > .12) & (((Y-258)/chh) % 1 < .26))-.12*sm(262, 300, 300-(Y-258)*.0-Y), .7)
# carved into the stone over the arch on each side: a laurel
for d in (-1, 1):
    for i in range(9): t = i/8; an = .32+t*1.0; bx, by = CX+d*np.cos(an)*101, AY-np.sin(an)*101; [a.relief(np.hypot(*(lambda p: ((p[0]-lx)/6.4, (p[1]-ly)/2.6))(rot(X, Y, lx, ly, d*(-an+np.pi/2+s*.75))))*2.6-2.6, GOLD, 2, .62-.05*s, .5, .4, INK) for s in (-1, 1) for lx, ly in [(bx+np.cos(an)*d*s*4.6, by-np.sin(an)*s*4.6)]]
# five rings of moulding, each set back from the last
def ring_(r0, r1, r, t, line=1.3): q = np.maximum(half-r1, r0-half); q = np.maximum(q, Y-452); put(q, r, t, .5, line)
k = np.where(up, ang/np.pi*15, np.where(X > CX, -(Y-AY)/14.-.001, 15+(Y-AY)/14.)); cut = np.abs((k % 1)-.5)*2; idx = np.floor(k); alt = (idx % 2) == 0; depth = (half-AR)/30
ring_(AR+12, AR+31, STONE, .5); m = (half > AR+12) & (half < AR+30.5) & (Y < 451); rr = (half-AR-12)/18.5; side = np.where(up, -np.cos(ang)*.1+np.sin(ang)*.1, np.where(X < CX, .1, -.1))
a.fill(m & alt, PALE, .7+side-.16*(rr-.5)+(n.fbm(X*.12, Y*.12)-.5)*.16, .5); a.fill(m & ~alt, RED, .44+side*1.2-.16*(rr-.5)+(n.fbm(X*.12, Y*.12)-.5)*.2, .5); a.fill(m & (cut > .87), INK, 0, 0); a.light(.16, m & (cut > .7) & (cut <= .87) & (((k % 1) > .5) == (X > CX))); a.light(.14, m & (rr > .86)); a.light(-.16, m & (rr < .1))
dm = m & ~alt & (np.hypot((cut)*5.2, (rr-.5)*13) < 3.4); a.fill(m & ~alt & (np.hypot(cut*5.2, (rr-.5)*13) < 4.8), INK, 0, 0); a.fill(dm, GOLD, .76+side, .2)
ring_(AR+31, AR+36, GOLD, .64+side*1.6+.2*np.sin((half-AR-31)/5*np.pi)); ring_(AR+6, AR+12, GOLD, .56+side*1.8+.26*np.sin((half-AR-6)/6*np.pi)); rope = np.sin(np.where(up, ang*(AR+9), Y)*.95+half*.9) > .1; a.light(-.22, (half > AR+6) & (half < AR+12) & rope & (Y < 452)); ring_(AR, AR+6, STONE, .26+side+.1*((half-AR) < 2)); 
# its feet
for d in (-1, 1): x0, x1 = sorted((CX+d*(AR+.5), CX+d*(AR+37))); slab(x0, x1, 432, 452, STONE, 3, .58); a.relief(rect(x0-1*(d < 0), x1+1*(d > 0), 428, 432), GOLD, 2, .62, .5, .45, INK)
# two great columns on each side, and between them a niche with the Corrida's colours and a lamp
for d in (-1, 1):
    c0, c1 = CX+d*111, CX+d*(111+46); nx = (c0+c1)/2; slab(min(c0, c1)-17, max(c0, c1)+17, 264, 452, STONE, 4, .46); ni = np.maximum(np.where(Y < 300, np.hypot(X-nx, Y-300)-9.5, np.abs(X-nx)-9.5), Y-430); put(ni, ramp('#0c0612', '#1c0e20', '#34182e', '#54283c'), .3+.5*np.clip((X-nx)*.05*d+.2, 0, 1)+.2*(Y > 400), .5, 2)
    cl = np.maximum(np.abs(X-nx)-7.6, np.maximum(304-Y, Y-np.where(True, 384-np.abs(X-nx)*-1.1+0, 0))); wob = .5*np.sin(Y*.09); fold = np.sin((X-nx+wob)*1.1)*.13; put(np.maximum(np.abs(X-nx+wob)-7.8, np.maximum(303-Y, Y-378-(7.8-np.abs(X-nx))*1.2)), RED, .5+fold-.16*sm(310, 380, Y), .5); b = np.maximum(np.abs(X-nx+wob)-7.8, np.maximum(303-Y, Y-378-(7.8-np.abs(X-nx))*1.2)); a.fill((b < 0) & (b > -1.7), GOLD, .7, .2); sun(nx-.4, 338, 4.6); a.relief(rect(nx-10, nx+10, 300, 303), GOLD, 1.5, .66, .5, .5, INK)
    ly = 408; a.fill((np.abs(X-nx) < .8) & (Y > 392) & (Y < ly-7), GOLD, .5, 0); g = np.hypot(X-nx, Y-ly); a.light(.5*np.exp(-(g/15)**2), ni < 0); put(np.maximum(np.abs(X-nx)-4.6, np.abs(Y-ly)-6), FIRE, .98-.09*g, .3); a.fill((np.abs(np.abs(X-nx)-2.3) < .6) & (np.abs(Y-ly) < 6), INK, 0, 0); a.relief(poly(X, Y, [(nx-6.5, ly-6), (nx+6.5, ly-6), (nx, ly-12)]), GOLD, 2, .6, .5, .4, INK); a.relief(rect(nx-6, nx+6, ly+6, ly+8.5), GOLD, 1.3, .62, .5, .4, INK); lamps.append((nx, ly, 15, 1))
    for c in (c0, c1): column(c, 296, 440, 11)
# the beam over it all: beads, a frieze of medals, a row of teeth, a deep ledge
slab(60, 360, 262, 272, PALE, 2.4, .7); bead(275, 62, 358); put(rect(62, 358, 246, 262), RED, .34+.16*(n.fbm(X*.08, Y*.08)-.5), .5)
for i in range(13):
    x = CX+(i-6)*23.6
    if i == 6: continue
    if i % 2: a.relief(circ(X, Y, x, 254, 6.3), GOLD, 3, .56, .6, .5, INK); a.relief(circ(X, Y, x, 254, 3.3), GEM, 2.6, .55, .6, .6, INK)
    else: [a.relief(rect(x+o-1.7, x+o+1.7, 247.5, 260.5), PALE, 1.4, .7, .5, .3, INK) for o in (-5, 0, 5)]
slab(56, 364, 240, 246, PALE, 2, .74); tk = ((X-58) % 9); m = (X > 58) & (X < 362); a.fill(m & (Y > 232.5) & (Y < 240), INK, 0, 0); a.fill(m & (Y > 233.5) & (Y < 239.6) & (tk < 5.6), PALE, .78-.05*tk-.05*(Y-233), .3); slab(50, 370, 224, 233, STONE, 3, .7); a.relief(rect(47, 373, 219, 224), GOLD, 2.4, .6, .55, .5, INK)
# ───────── the royal box: a domed loggia of white marble and red porphyry ─────────
WINE = ramp('#0c0210', '#1e0618', '#380c22', '#5a142c', '#86243a', '#b84a48'); POR = ramp('#2a0410', '#5a0a1c', '#961a2c', '#cc3438', '#f4705c', '#ffb49c', '#ffe6d8'); TILE = ramp('#26030f', '#520a1a', '#8a1424', '#c02a30', '#ec5444', '#ff9a78')
def arch(x, r, sp, y1): return np.maximum(np.where(Y < sp, np.hypot(X-x, Y-sp), np.abs(X-x))-r, Y-y1)
def drape(x, d, top, tie, bot, w0, w1, w2, rmp=RED, waves=3.2): # one curtain: hung from `top`, gathered at `tie`, falling to `bot`; d says which way it opens
    k = sm(top, tie, Y); k2 = sm(tie, bot, Y); w = np.where(Y < tie, w0+(w1-w0)*k**1.7, w1+(w2-w1)*k2); u = d*(x-X)/np.maximum(w, 1); q = np.maximum(np.maximum(-u, u-1)*w, np.maximum(np.maximum(top-Y, Y-bot), rooms)); f = np.sin(u*waves*6.28+.8+1.2*k)+.35*np.sin(u*waves*15+Y*.03); put(q, rmp, .55+.25*f-.2*np.exp(-((Y-tie)/5)**2)-.12*k2+.14*(1-k)*(u > .6), .5); a.fill((q < 0) & (u > 1-2.4/np.maximum(w, 3)), GOLD, .72+.2*np.sin(Y*1.6), .2)
    mx = x-d*w1/2; a.relief(rect(mx-w1/2-1.6, mx+w1/2+1.6, tie-2, tie+2), GOLD, 1.8, .68, .55, .5, INK); tx = x-d*(w1+.5); a.relief(circ(X, Y, tx, tie+1, 2.3), GOLD, 2, .7, .5, .5, INK); put(np.maximum(np.abs(X-tx)-2.1-.12*(Y-tie), np.maximum(tie+3-Y, Y-tie-12)), GOLD, .56+.28*(np.sin(X*3.14) > 0), .1, 1.2)
def lamp(x, y, top, s=1.): # a lantern on a chain
    a.fill((np.abs(X-x) < .9) & (Y > top) & (Y < y-8*s), GOLD, .5+.3*np.sin(Y*2), 0); g = np.hypot(X-x, Y-y); a.light(.46*np.exp(-(g/(20*s))**2), (rooms < 0)); put(np.maximum(np.abs(X-x)-4*s-.08*(y-Y), np.abs(Y-y)-5.6*s), FIRE, 1-.07*g/s, .2); a.fill((np.abs(np.abs(X-x)-2*s) < .55) & (np.abs(Y-y) < 5.6*s), INK, 0, 0); a.relief(poly(X, Y, [(x-6.4*s, y-5*s), (x+6.4*s, y-5*s), (x+1.6, y-10.5*s), (x-1.6, y-10.5*s)]), GOLD, 2, .62, .55, .5, INK); a.relief(rect(x-4.8*s, x+4.8*s, y+5.4*s, y+7.6*s), GOLD, 1.3, .62, .5, .5, INK); a.relief(circ(X, Y, x, y+9.6*s, 1.7*s), GOLD, 1.5, .7, .5, .5, INK); lamps.append((x, y, 22*s, 1.1))
SP, FL = 126, 206; C1, C2 = 47, 114; SX = (C1+C2)/2
slab(84, 336, 78, 212, PALE, 3, .6, .2) # the front wall, and through it three arches
rooms = np.minimum.reduce([arch(CX, 32, SP-4, FL+8), arch(CX-SX, 21, SP, FL+8), arch(CX+SX, 21, SP, FL+8)])
put(rooms, WINE, .2+.1*(n.fbm(X*.05, Y*.05)-.5)+.34*np.exp(-((X-CX)/26)**2-((Y-150)/42)**2)+.34*np.exp(-((np.abs(X-CX)-SX)/17)**2-((Y-140)/34)**2), .7, 2)
dx, dy = (X-CX) % 13-6.5, (Y-100+6.5*(np.floor((X-CX)/13) % 2)) % 13-6.5; ls = np.abs(dx)*1.2+np.abs(dy); a.fill((rooms < -2) & (((ls < 4.6) & (ls > 3.2)) | (ls < 1.3)), GOLD, .16+.3*np.exp(-((X-CX)/30)**2-((Y-140)/40)**2)+.14*(np.abs(X-CX) > 50), .7)
# the apse: a golden shell over the throne
sh = np.maximum(np.hypot(X-CX, Y-132)-30, Y-132); an = np.arctan2(132-Y, X-CX)/np.pi; rr = np.hypot(X-CX, Y-132)/30; fl = np.abs(((an*11) % 1)-.5)*2; put(sh, GOLD, .36+.34*(1-fl**1.6)-.2*(fl > .86)+.18*rr-.3*(rr < .2), .5); sc = np.hypot(X-CX, Y-132)-(27.5+2.2*(1-fl**2)); a.fill((sh < 0) & (np.abs(sc) < 1.1), GOLD, .92, .2); a.light(-.24*sm(20, 31, np.hypot(X-CX, Y-132)), sh < 0); a.relief(rect(CX-31, CX+31, 131, 134), GOLD, 1.6, .58, .5, .5, INK)
# the dais and the throne
for i, (w, y) in enumerate(((31, 200), (25, 194), (19, 188))): slab(CX-w, CX+w, y, y+7, PALE, 2, .7-.05*i); a.fill((np.abs(X-CX) < 9) & (Y >= y) & (Y < y+6.6), RED, .56-.1*(Y-y)/3+.1*np.cos((X-CX)*.3), .4); a.fill((np.abs(np.abs(X-CX)-9) < 1) & (Y >= y) & (Y < y+6.6), GOLD, .7, 0)
for d in (-1, 1): # wings of gold behind it
    for i in range(6): t_ = .25+i*.23; bx, by = CX+d*10, 160-i*3.2; L = 21-i*1.5; ex, ey = bx+d*np.cos(t_)*L, by-np.sin(t_)*L; f = seg(X, Y, bx, by, ex, ey, 3, 1.1); a.relief(f, GOLD, 2.4, .5+.05*i, .6, .5, INK)
th = poly(X, Y, [(CX-12, 189), (CX-13, 146), (CX-8, 136), (CX, 128), (CX+8, 136), (CX+13, 146), (CX+12, 189)]); a.relief(th, GOLD, 4, .58, .62, .6, INK); pad = poly(X, Y, [(CX-8, 176), (CX-8.6, 149), (CX-4, 141), (CX, 138), (CX+4, 141), (CX+8.6, 149), (CX+8, 176)]); a.relief(pad, RED, 5, .5, .6, .35, INK); [a.fill(np.hypot(X-CX-x_, Y-y_) < 1.15, GOLD, .9, 0) for x_, y_ in ((-4, 152), (4, 152), (0, 157), (-4, 162), (4, 162), (0, 167), (0, 147))]
a.relief((np.hypot((X-CX)/12.5, (Y-178)/4.6)-1)*4.6, RED, 4, .64, .6, .5, INK)
for d in (-1, 1): a.relief(rect(CX+d*14-2.2, CX+d*14+2.2, 173, 189), GOLD, 2, .54, .55, .5, INK); a.relief(seg(X, Y, CX+d*11, 172, CX+d*17, 172.6, 2.8, 2.6), GOLD, 2.6, .66, .55, .6, INK); a.relief(circ(X, Y, CX+d*17.4, 172.4, 3.4), GOLD, 2.8, .64, .6, .6, INK); a.relief(circ(X, Y, CX+d*11.4, 143, 2.6), GEM, 2.2, .62, .6, .6, INK)
sun(CX, 131, 4.4)
# a guard in each side arch: gold helm, red plume, a long halberd
for d in (-1, 1):
    x = CX+d*SX; px_ = x+d*9.5; a.relief(rect(px_-1.1, px_+1.1, 128, 206), ramp('#2a1408', '#6a3c18', '#a86c30', '#dca860'), 1.1, .55, .5, .3, INK); a.relief(poly(X, Y, [(px_-1.6, 130), (px_+1.6, 130), (px_, 113)]), IRON, 1.6, .74, .5, .6, INK); a.relief(poly(X, Y, [(px_+d*1, 127), (px_+d*7, 122), (px_+d*8, 130), (px_+d*6.4, 137), (px_+d*1, 133)]), IRON, 2, .72, .6, .6, INK); a.relief(poly(X, Y, [(px_-d*1, 128), (px_-d*5.6, 131), (px_-d*1, 133)]), IRON, 1.6, .66, .5, .5, INK)
    a.relief(poly(X, Y, [(x-10, 206), (x-9.4, 166), (x-5, 161), (x+5, 161), (x+9.4, 166), (x+10, 206)]), RED, 5, .48, .6, .3, INK); a.relief(poly(X, Y, [(x-7, 186), (x-7.4, 166), (x, 162), (x+7.4, 166), (x+7, 186), (x, 190)]), GOLD, 5, .58, .62, .6, INK); a.fill((np.abs(X-x) < .8) & (Y > 166) & (Y < 187), GOLD, .34, 0); [a.fill((np.abs(Y-y_-.05*(X-x)**2*.3) < .7) & (np.abs(X-x) < 6), GOLD, .36, 0) for y_ in (176, 181)]; sun(x, 170.5, 1.9)
    for e in (-1, 1): a.relief(circ(X, Y, x+e*8.6, 167.5, 4), GOLD, 3.4, .6, .6, .6, INK)
    a.relief(seg(X, Y, x+d*8.6, 171, px_, 180, 2.5, 2.2), RED, 2.2, .5, .5, .3, INK); a.relief(circ(X, Y, px_, 180, 2.5), GOLD, 2, .66, .5, .5, INK)
    pl = np.minimum.reduce([seg(X, Y, x, 145, x-d*1.5, 139.5, 2.6, 3.4), seg(X, Y, x-d*1.5, 139.5, x-d*6, 138.5, 3.4, 3), seg(X, Y, x-d*6, 138.5, x-d*10, 143.5, 3, 1.4)]); a.relief(pl, RED, 3, .66, .6, .4, INK); hm = np.maximum(np.where(Y < 151, np.hypot(X-x, Y-151), np.abs(X-x))-6, Y-160); a.relief(hm, GOLD, 4, .6, .62, .6, INK); a.fill((np.abs(Y-152.6) < 1.1) & (np.abs(X-x) < 4.6), INK, 0, 0); a.fill((np.abs(X-x) < 1) & (Y > 153) & (Y < 159), INK, 0, 0)
# the hangings of each arch, and its lamp
for d in (-1, 1): drape(CX+d*33, d, 88, 158, 210, 21, 4.6, 8, RED, 2.0)
for d in (-1, 1):
    for e in (-1, 1): drape(CX+d*SX+e*22, e, 103, 148, 210, 15, 3, 5, RED, 1.4)
for d in (-1, 1): a.light(.3*np.exp(-(np.hypot(X-CX-d*SX, Y-118)/20)**2), rooms < 0); lamps.append((CX+d*SX, 126, 22, .9))
for d in (-1, 1): a.light(-.16*sm(-7, 0, rooms), rooms < 0)
# mouldings round each arch, with a jewel at the crown
for x, r, sp in ((CX-SX, 21, SP), (CX+SX, 21, SP), (CX, 32, SP-4)):
    h_ = np.where(Y < sp, np.hypot(X-x, Y-sp), np.abs(X-x)); ag = np.arctan2(sp-Y, X-x); q = np.maximum(np.maximum(h_-r-6, r-h_), Y-FL); sd = np.where(Y < sp, -np.cos(ag)*.12+np.sin(ag)*.1, np.where(X < x, .12, -.1)); put(q, GOLD, .56+sd+.24*np.sin(np.clip((h_-r)/6, 0, 1)*np.pi*2.), .3); egg = (np.where(Y < sp, ag*r/3.1, Y/3.1) % 1); a.fill((q < -2) & (np.abs(h_-r-3) < 1) & (egg < .3), GOLD, .2, 0)
    a.relief(poly(X, Y, [(x-5, sp-r-9), (x+5, sp-r-9), (x+3.4, sp-r+3), (x-3.4, sp-r+3)]), GOLD, 2.4, .64, .55, .5, INK); a.relief(circ(X, Y, x, sp-r-3.4, 2.5), GEM, 2.2, .62, .6, .7, INK)
for x in (CX-C1, CX+C1, CX-C2, CX+C2): column(x, 100, 192, 6.4, 5, POR)
# over the columns: beads, a crimson frieze of gold laurels, teeth, a ledge
slab(78, 342, 74, 80, PALE, 2, .74); bead(82.5, 86, 334, GOLD, 4, 1.5); put(rect(82, 338, 60, 74), RED, .4+.14*(n.fbm(X*.09, Y*.09)-.5)+.02*(67-Y), .5); wv = 67+2.4*np.sin((X-CX)*.24); fz = (Y > 61) & (Y < 73) & (np.abs(X-CX) < 126) & (np.abs(X-CX) > 13); a.fill(fz & (np.abs(Y-wv) < .8), GOLD, .7, 0); k_ = ((X-CX)*.24/np.pi) % 1; cxl = (np.floor((X-CX)*.24/np.pi)+.5)*np.pi/.24+CX; sg_ = np.where(np.floor((X-CX)*.24/np.pi) % 2 == 0, 1, -1); lf = np.hypot((X-cxl)/3.6, (Y-(67-sg_*1.6))/2.5); a.fill(fz & (lf < 1), GOLD, .9-.3*lf, .3); a.fill(fz & (lf < .36), GEM, .8, 0)
slab(78, 342, 55, 60, PALE, 1.8, .78); tk = (X-80) % 7; m = (X > 80) & (X < 340) & (Y > 49); a.fill(m & (Y < 55), INK, 0, 0); a.fill(m & (Y > 50) & (Y < 54.6) & (tk < 4.4), PALE, .8-.05*tk, .2); slab(72, 348, 43, 49.5, PALE, 2.4, .76); a.relief(rect(69, 351, 39, 43.4), GOLD, 2.2, .62, .55, .55, INK)
# on the roof: a rail, fire urns, and a small domed tower at each end
slab(92, 328, 35, 39, PALE, 1.6, .7); slab(92, 328, 22, 25.5, PALE, 1.6, .8)
for i in range(38): x = 94+i*6.3; v = np.clip((Y-25.5)/9.5, 0, 1); w = 1.1+1.4*np.sin(np.clip(v*1.15, 0, 1)*np.pi)**1.4; put(np.maximum(np.abs(X-x)-w, np.maximum(25.5-Y, Y-35)), PALE, .82-.16*(X-x)/w*.7, .2, 1.1)
def dome(x, yb, w, h, ribs, r=TILE, tiles=True): # ribbed and tiled, gold at every seam
    t_ = np.clip((yb-Y)/h, 0, 1); hw = w*np.sqrt(np.clip(1-t_**2.3, 0, 1))*(1+.05*np.sin(t_*np.pi)); q = np.maximum(np.abs(X-x)-hw, np.maximum(yb-h-Y, Y-yb)); u = np.clip((X-x)/np.maximum(hw, .5), -1, 1); ph = np.arcsin(u)/np.pi+.5; v = ph*ribs; lt = .74-.3*(u+.38)**2-.2*np.clip(u, 0, 1)+.16*t_+.12*np.clip(u-.8, 0, 1)*5*.5; row_ = (yb-Y)/4.2; sc_ = np.hypot(((v*3+.5*(np.floor(row_) % 2)) % 1)-.5, (row_ % 1)-.15); put(q, r, lt-.17*((sc_ > .46) & (sc_ < .62))*tiles-.1*(np.abs((v % 1)-.5) > .36)+.06*((sc_ <= .3))*tiles, .5); a.fill((q < 0) & (np.abs(((v+.5) % 1)-.5) < .07+.02*t_), GOLD, .78-.45*(u+.3)**2-.2*np.clip(u, 0, 1), .2)
def finial(x, y, s): a.relief(rect(x-4*s, x+4*s, y-2.4*s, y), GOLD, 1.6, .64, .5, .5, INK); a.relief(circ(X, Y, x, y-5.4*s, 3.5*s), GOLD, 3*s, .64, .6, .7, INK); a.relief(poly(X, Y, [(x-1.8*s, y-8*s), (x+1.8*s, y-8*s), (x, y-19*s)]), GOLD, 1.6, .7, .5, .6, INK)
for d in (-1, 1):
    x = CX+d*(C2+2); slab(x-15, x+15, 32, 39, PALE, 2, .74); put(rect(x-11, x+11, 8, 32), ramp('#1a0614', '#3a0e20', '#6a1c2c'), .3, .4); g = np.hypot(X-x, Y-22); a.fill(np.maximum(np.abs(X-x)-10, np.abs(Y-20)-12) < 0, FIRE, .95-.075*g, .6); lamps.append((x, 20, 15, .9))
    for o in (-9.5, 0, 9.5): a.relief(rect(x+o-2, x+o+2, 8, 32), PALE, 1.9, .74, .55, .4, INK)
    a.relief(rect(x-13.5, x+13.5, 28, 32.5), GOLD, 1.8, .6, .5, .5, INK); slab(x-14, x+14, 3, 8.5, PALE, 1.8, .78); a.relief(rect(x-15, x+15, .5, 3.4), GOLD, 1.5, .66, .5, .5, INK); dome(x, .5, 13, 15, 5, TILE, False); finial(x, -14, .7)
    ux = CX+d*77; slab(ux-6, ux+6, 30, 39, PALE, 1.8, .74); a.relief(rect(ux-2, ux+2, 26, 30), GOLD, 1.6, .6, .5, .5, INK); a.relief(poly(X, Y, [(ux-9, 15), (ux+9, 15), (ux+6, 23), (ux+2.4, 27), (ux-2.4, 27), (ux-6, 23)]), GOLD, 3, .6, .6, .6, INK); a.relief(rect(ux-10, ux+10, 12.6, 15.4), GOLD, 1.5, .7, .5, .5, INK)
# the great dome: a drum of lit windows, tiles and gold ribs, a lantern, a crown
slab(CX-55, CX+55, 30, 39, PALE, 2.4, .72); put(rect(CX-50, CX+50, 10, 30), PALE, .74-.34*((X-CX)/50+.3)**2, .5)
for i in range(-3, 4):
    x = CX+i*14.2*(1-.03*abs(i)); w = 4.1-.3*abs(i); ar = np.maximum(np.where(Y < 18, np.hypot(X-x, Y-18), np.abs(X-x))-w, Y-27.5); a.relief(ar-2, GOLD, 1.5, .58-.05*i, .5, .5, INK); a.fill(ar < .9, INK, 0, 0); a.fill(ar < 0, FIRE, .9-.045*np.hypot(X-x, Y-24)-.05*abs(i), .5); a.fill((ar < 0) & (np.abs(X-x) < .5), INK, 0, 0); lamps.append((x, 21, 8, .8))
slab(CX-52, CX+52, 6, 10, PALE, 1.8, .8); a.relief(rect(CX-53, CX+53, 2.6, 6.4), GOLD, 1.9, .64, .55, .55, INK); dome(CX, 2.6, 46, 31, 9); 
for i in range(-5, 6): a.relief(circ(X, Y, CX+i*9.9, 4.5, 1.4), GEM, 1.2, .62, .5, .7)
finial(CX, -26, .74)
# laurel and the bull at the front of the dome
bull(CX, 44, 13)
# the balcony swells out over the sand: everything here hangs from a curved rail
Y0 = Y; bow = np.where(np.abs(X-CX) < 134, 13*np.sqrt(np.clip(1-((X-CX)/134)**2, 0, 1)), 0); Y = Y0-bow
slab(78, 342, 207, 214, PALE, 2.6, .72); put(rect(82, 338, 214, 221), GOLD, .5+.24*np.abs(np.sin((X-CX)*.31))-.03*(Y-214), .4); a.fill((rect(82, 338, 214, 221) < 0) & (np.abs(np.sin((X-CX)*.31)) < .16), INK, 0, 0); a.relief(rect(84, 336, 220, 223), GOLD, 1.6, .62, .5, .5, INK)
put(rect(82, 338, 188, 207), WINE, .2, .4, 0)
for i in range(37): x = 84+i*7.; v = np.clip((Y-188)/18, 0, 1); w = 1.3+1.7*np.sin(np.clip(v*1.15, 0, 1)*np.pi)**1.4; put(np.maximum(np.abs(X-x)-w, np.maximum(188-Y, Y-206.5)), PALE, .86-.2*(X-x)/w*.7-.1*v, .2, 1.1)
slab(78, 342, 183, 188.5, PALE, 2.2, .84); a.relief(rect(76, 344, 179.4, 183.4), GOLD, 2, .68, .55, .6, INK)
for x in (CX-128, CX-85, CX-42, CX+42, CX+85, CX+128): slab(x-6, x+6, 182, 212, PALE, 2.4, .76); a.relief(rect(x-3.4, x+3.4, 190, 207), POR, 2, .56, .55, .5, INK); a.relief(circ(X, Y, x, 198.5, 2.3), GOLD, 1.9, .7, .5, .6, INK); a.relief(circ(X, Y, x, 177, 4), GOLD, 3.2, .66, .6, .7, INK)
for c in (CX-106.5, CX-63.5, CX+63.5, CX+106.5): # velvet, in deep folds, fringed
    q_ = (X-c)/17; lo_ = 190+18*(1-q_**2); sg = np.maximum(np.abs(X-c)-17, np.maximum(181-Y, Y-lo_)); ff = (Y-181)/np.maximum(lo_-181, 1); put(sg, RED, .6+.24*np.sin(ff*12.5+.4)-.12*q_-.14*ff, .5); fr = (np.abs(X-c) < 17) & (Y > lo_-.5) & (Y < lo_+4.6); a.fill((np.abs(X-c) < 17.6) & (Y > lo_-1) & (Y < lo_+5.6), INK, 0, 0); a.fill(fr, GOLD, .52+.34*(np.sin(X*3.14) > 0)-.05*(Y-lo_), .1); a.fill((np.abs(X-c) < 17) & (np.abs(Y-lo_+.2) < .9), GOLD, .95, 0)
Y = Y0
fl = poly(X, Y, [(CX-32, 193), (CX+32, 193), (CX+32, 228), (CX, 247), (CX-32, 228)]); put(fl, RED, .5+.15*np.sin((X-CX)*.3+.6+.02*Y)+.06*np.sin((X-CX)*.8)-.12*sm(200, 246, Y), .5); a.fill((fl < 0) & (fl > -3), GOLD, .74+.12*np.sin((X+Y)*.9), .2); a.fill((fl < -5) & (fl > -6.2), GOLD, .56, .2); a.relief(rect(CX-35, CX+35, 190, 194.6), GOLD, 2, .68, .55, .6, INK)
for d in (-1, 1): a.relief(circ(X, Y, CX+d*36, 192.3, 3.4), GOLD, 2.8, .66, .6, .6, INK); [a.relief(seg(X, Y, CX+d*np.cos(t_)*17, 216-np.sin(t_)*15, CX+d*np.cos(t_+.3)*(17+e*4), 216-np.sin(t_+.3)*(15+e*4), 2, .8), GOLD, 1.6, .66, .5, .5) for t_ in np.linspace(-.95, .75, 6) for e in (-.7, 1)]
sun(CX, 215, 8); bull(CX, 272, 20)
im = a.out(alpha=~(way < 0)); im.save(OUT+'gate.webp', lossless=True, quality=100, method=6)
g = np.zeros((H, W)); [np.maximum(g, k*np.exp(-((np.hypot(X-x, Y-y)/r)**2)), out=g) for x, y, r, k in lamps]; g[way < 0] = 0; G = np.zeros((H, W, 4), np.uint8); G[..., :3] = 255; G[..., 3] = np.clip(g*200, 0, 255); Image.fromarray(G).save(OUT+'gate-glow.webp', quality=90, method=6)
# ───────── the tunnel: a barrel vault, going back a long way, with the light of day at the far end ─────────
T = 4; w, h = 124, 164; t = Art(w, h, 23); X, Y, n = t.x, t.y, t.n; cx = 62; vy = 104. # the eye is low
# For each pixel, how far down the tunnel it looks and where on the wall it lands: an arch of half-width 62 and height 62+102, shrinking towards (cx, vy).
def sec(s): hw_ = 62*s; return np.maximum(np.where(Y < vy-42*s, np.hypot(X-cx, Y-(vy-42*s))-hw_, np.abs(X-cx)-hw_), Y-(vy+60*s))
lo, hi = np.full((h, w), .02), np.full((h, w), 1.3)
for _ in range(16): mid = (lo+hi)/2; inside = np.maximum(np.where(Y < vy-42*mid, np.hypot(X-cx, Y-(vy-42*mid))-62*mid, np.abs(X-cx)-62*mid), Y-(vy+60*mid)) < 0; hi = np.where(inside, mid, hi); lo = np.where(inside, lo, mid)
s = (lo+hi)/2; z = 1/s; floor_ = (Y-(vy+60*s)) > -1.2; px_ = (X-cx)/(62*s); an = np.arctan2(vy-42*s-Y, X-cx); along_ = np.where(Y < vy-42*s, an/np.pi, np.where(X > cx, -(Y-vy+42*s)/(102*s)*.52, 1+(Y-vy+42*s)/(102*s)*.52)); ROCK = ramp('#07040c', '#170c18', '#2e1a26', '#543236', '#885a48', '#c08a60', '#f0c48c'); far_ = np.clip(1.15-.16*z, .12, 1)
LZ = [1.45, 2.3, 3.6, 5.6]; lit = np.zeros((h, w))
for q in LZ: lit += np.exp(-((z-q)/(.3*q**.5+.12))**2)*(.55+.45*np.where(floor_, .4, np.exp(-((np.abs(along_-.5)-.5)/.2)**2)))*(.95/q**.25)
day = np.exp(-(np.hypot(X-cx, (Y-vy)*.8)/15)**2); ring__ = (z*2.1) % 1; br = ((along_*13+.5*(np.floor(z*2.1) % 2)) % 1); rib = ((z*.72+.12) % 1) < .16
t.fill(True, ROCK, .16+.44*lit+.34*day+(n.fbm(along_*19, z*3.2)-.5)*.24*far_-.16*((ring__ < .1) | (br < .07))*far_+.07*((ring__ > .1) & (ring__ < .24)), .7); t.light(np.where(rib & ~floor_, .15+.14*lit, 0)); t.light(np.where((((z*.72+.12) % 1) > .16) & (((z*.72+.12) % 1) < .21) & ~floor_, -.16, 0))
fz = z*1.9; fx = px_*3.4+.5*(np.floor(fz) % 2); gapf = ((fz % 1) < .09) | ((fx % 1) < .045); t.fill(floor_, ROCK, .24+.42*lit+.5*np.exp(-(px_/.42)**2)*np.clip(.2+.13*z, 0, .85)+.1*(n.at(np.floor(fx)*3+2, np.floor(fz)*5)-.5)-.2*gapf*far_, .7)
carpet = floor_ & (np.abs(px_) < .3); t.fill(carpet, RED, .26+.3*lit+.34*np.exp(-(px_/.3)**2)*np.clip(.1+.12*z, 0, .7)-.1*((z*3 % 1) < .1), .6); t.fill(floor_ & (np.abs(np.abs(px_)-.3) < .03), GOLD, .4+.4*lit, .3)
end = np.maximum(np.where(Y < vy-42*.13, np.hypot(X-cx, Y-(vy-42*.13))-62*.13, np.abs(X-cx)-62*.13), Y-(vy+60*.13)); t.fill(end < 1, INK, 0, 0); t.fill(end < 0, FIRE, .86+.14*np.exp(-(np.hypot(X-cx, Y-vy)/6)**2), .3)
for q in LZ[:3]: # torches in iron hands, both sides
    sc = 1/q
    for d in (-1, 1): tx, ty = cx+d*62*sc*.9, vy-30*sc; hnd = np.minimum(seg(X, Y, tx, ty+9*sc*1.6, tx-d*5*sc*1.4, ty, 2.1*sc*1.5), seg(X, Y, tx+d*3*sc, ty+16*sc, tx, ty+14*sc, 2*sc*1.5)); t.fill(hnd < 1, INK, 0, 0); t.fill(hnd < 0, IRON, .5, .3); fx0, fy0 = tx-d*5*sc*1.4, ty-3*sc; v = np.clip((fy0-Y)/(24*sc), 0, 1); fw = 7.2*sc*np.sin(np.minimum(1, (1-v)*1.2+.05)*np.pi*.62)**1.2; fq = np.abs(X-fx0-np.sin(v*5+q)*2.4*sc*v)/np.maximum(fw, .2); m_ = (fq < 1) & (Y < fy0+1.5*sc) & (v < 1); t.fill(m_, FIRE, .3+.75*(1-fq)*(1-.4*v), .4); t.light(.22*np.exp(-(np.hypot(X-fx0, Y-fy0+8*sc)/(20*sc))**2), ~m_)
t.light(-.1*sm(1.35, 1.0, z)); t.out().convert('RGB').save(OUT+'tunnel.webp', lossless=True, quality=100, method=6)
# ───────── the iron gate ─────────
w, h = 124, 170; p = Art(w, h, 5); X, Y = p.x, p.y; M = np.zeros((h, w), bool)
def pr(q, r=IRON, b=2.4, base=.5, sp=.5): M[q < 1.4] = True; p.relief(q, r, b, base, .6, sp, INK, .12)
for y in (14, 44, 74, 104, 134): pr(np.maximum(np.abs(Y-y)-3, -9), b=3, base=.44)
for i in range(7): x = 8+i*18; pr(np.maximum(np.abs(X-x)-3.2, Y-150), b=3.2, base=.54); pr(poly(X, Y, [(x-5.4, 148), (x+5.4, 148), (x+3.2, 156), (x, 167), (x-3.2, 156)]), GOLD, 2.6, .6)
for y in (14, 44, 74, 104, 134): [pr(circ(X, Y, 8+i*18, y, 4.1), GOLD if (i+y//30) % 2 else IRON, 3, .6) for i in range(7)]
im2 = p.out(alpha=M); im2.save(OUT+'portcullis.webp', lossless=True, quality=100, method=6)
V = Image.new('RGBA', (W*2, H), (110, 150, 210, 255)); tn = Image.open(OUT+'tunnel.webp').convert('RGBA'); V.alpha_composite(tn, (148, 288+UP)); V.alpha_composite(im); V.alpha_composite(tn, (148+W, 288+UP)); V.alpha_composite(im2.crop((0, 40, 124, 168)), (148+W, 288+UP)); V.alpha_composite(im, (W, 0)); V.resize((W*4, H*2), 0).save('/tmp/lu/gate.png')
