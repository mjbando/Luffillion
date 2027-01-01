"""The gate of the Colosseum: the tunnel the captains come out of, the arch round it, and the royal box on top. python3 scripts/art/corrida-gate.py
Drawn at twice the size it is shown. The way through is left open: the game puts the tunnel behind it, and the iron gate between the two."""
import os, sys; sys.path.insert(0, 'scripts/art'); from davy_kit import *
OUT = 'public/arena/art/corrida/'; W, H = 420, 470; CX = 210; INK = ramp('#0e0716')
STONE = ramp('#1e1020', '#402430', '#6e4444', '#a06c58', '#cc9c78', '#ecc8a0', '#fff0d0'); PALE = ramp('#2a1c30', '#54405a', '#8a7282', '#bca8a8', '#e2d4c8', '#fbf4e6', '#ffffff'); GOLD = ramp('#2e1006', '#6a300a', '#ae6410', '#e8a020', '#ffd250', '#fff0a4', '#fffce8'); RED = ramp('#22020e', '#4a0618', '#7e0c24', '#b81c30', '#e44040', '#ff8068', '#ffc8b0'); CREAM = ramp('#4a2c30', '#8a6450', '#c8a078', '#ecd0a0', '#fff0cc', '#fffdf0'); IRON = ramp('#08070e', '#16141f', '#2c2a3c', '#4c4a62', '#7c7c98', '#b8bcd0', '#f0f4ff'); FIRE = ramp('#8a1c08', '#e0500c', '#ff9a1c', '#ffdc5c', '#fffbe0'); GEM = ramp('#3a0412', '#8c0c24', '#e02844', '#ff8088', '#ffe8e4')
a = Art(W, H, 17); X, Y, n = a.x, a.y, a.n; lamps = []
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
def column(x, y0, y1, r, flutes=7):
    """Fluted, on a stepped foot, with a leafed gold capital."""
    u = np.clip((X-x)/r, -1, 1); th = np.arcsin(u)/np.pi+.5; fl = (th*flutes) % 1; q = np.maximum(np.abs(X-x)-r*(1-.035*np.sin(np.clip((Y-y0)/(y1-y0), 0, 1)*np.pi)*-1), np.maximum(y0-Y, Y-y1)); put(q, PALE, .82-.34*(u+.34)**2-.26*np.clip(u, 0, 1)-.17*(np.abs(fl-.5) > .33)+.08*(np.abs(fl-.3) < .1)+(n.fbm(X*.05, Y*.03)-.5)*.2, .5)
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
sunk = None; bull(CX, 268, 21)
# ───────── the royal box ─────────
back = rect(92, 328, 92, 222); put(back, ramp('#14030e', '#30081a', '#560e26', '#82182e', '#b03038'), .3+.2*np.exp(-((X-CX)/70)**2-((Y-150)/50)**2), .6) # the room behind, damask walls in the lamplight
dx, dy = (X-CX) % 17, (Y-96+8.5*(np.floor((X-CX)/17) % 2)) % 17; a.fill((back < 0) & ((np.abs(dx-8.5)*1.25+np.abs(dy-8.5) < 5.4) & ~(np.abs(dx-8.5)*1.25+np.abs(dy-8.5) < 3)), GOLD, .22+.24*np.exp(-((X-CX)/64)**2-((Y-150)/46)**2), .6)
# hangings at the back, falling from the middle
for d in (-1, 1):
    ed = CX+d*(33+15*sm(108, 190, Y)); q = np.maximum(d*(ed-X), np.maximum(np.abs(X-CX)-112, np.maximum(100-Y, Y-222))); f = np.sin((X-CX)*.62+np.sin(Y*.03)*1.6)+.35*np.sin((X-CX)*1.5); put(q, RED, .4+.17*f-.12*sm(150, 222, Y)+.07*np.exp(-((X-CX)/80)**2), .6); a.fill((q < 0) & (q > -2.6), GOLD, .66+.14*np.sin(Y*.9), .3)
# the throne, on its steps, with the sun behind it
for i, (w, y) in enumerate(((44, 213), (34, 206), (25, 199))): slab(CX-w, CX+w, y, y+7.5, PALE if i % 2 == 0 else RED, 2, .66-.04*i)
rr = np.hypot(X-CX, Y-140); an = np.arctan2(Y-140, X-CX); k2 = np.abs(((an/np.pi*12) % 1)-.5)*2; ry = np.maximum(rr-(29+8*(np.floor(an/np.pi*12) % 2)-10*k2**1.5), Y-165); put(ry, GOLD, .6-.24*k2+.1*np.sin(rr*.6)-.1*(X-CX)/36, .4); put(circ(X, Y, CX, 140, 20), GEM, .28+.3*np.clip(1-rr/20, 0, 1), .5); a.fill((np.abs(rr-20.5) < 1.6) & (Y < 166), GOLD, .8, .2)
th = poly(X, Y, [(CX-15, 200), (CX-16, 146), (CX-9, 133), (CX, 122), (CX+9, 133), (CX+16, 146), (CX+15, 200)]); a.relief(th, GOLD, 5, .56, .6, .5, INK); pad = poly(X, Y, [(CX-9.5, 186), (CX-10, 150), (CX-5, 140), (CX, 135), (CX+5, 140), (CX+10, 150), (CX+9.5, 186)]); a.relief(pad, RED, 6, .46, .6, .25, INK); [a.fill(np.hypot(X-CX-x_, Y-y_) < 1.3, GOLD, .85, 0) for y_ in (152, 161, 170) for x_ in (-4.5, 4.5)]; [a.fill(np.hypot(X-CX, Y-y_) < 1.3, GOLD, .85, 0) for y_ in (147, 156.5, 166)]
a.relief(np.maximum(np.hypot((X-CX)/14, (Y-184)/5)-1, -9)*5, RED, 4, .6, .6, .35, INK); sun(CX, 126, 5)
for d in (-1, 1): a.relief(seg(X, Y, CX+d*15, 178, CX+d*19, 179, 3, 3), GOLD, 2.8, .62, .55, .5, INK); a.relief(rect(CX+d*17.5-2.4, CX+d*17.5+2.4, 180, 200), GOLD, 2, .5, .55, .4, INK); a.relief(circ(X, Y, CX+d*19, 177, 4.2), GOLD, 3, .62, .6, .5, INK); a.relief(circ(X, Y, CX+d*13.5, 143, 3.2), GEM, 2.6, .6, .6, .6, INK)
# seats of honour, and a lamp hanging over each
for d in (-1, 1):
    x = CX+d*66; a.relief(poly(X, Y, [(x-9, 205), (x-10, 166), (x, 156), (x+10, 166), (x+9, 205)]), GOLD, 3.4, .5, .55, .4, INK); a.relief(poly(X, Y, [(x-6, 198), (x-6.4, 169), (x, 162), (x+6.4, 169), (x+6, 198)]), RED, 4, .44, .6, .25, INK); a.relief(rect(x-10.5, x+10.5, 194, 200), RED, 2.6, .58, .55, .3, INK)
    lx = CX+d*46; a.fill((np.abs(X-lx) < .8) & (Y > 96) & (Y < 120), GOLD, .6, 0); g = np.hypot(X-lx, Y-128); a.light(.32*np.exp(-(g/24)**2), back < 0); put(np.hypot((X-lx)/.82, Y-128)-7, FIRE, 1-.07*g, .3); [a.fill((np.abs(np.abs(X-lx)-o) < .55) & (np.hypot((X-lx)/.82, Y-128) < 7), INK, 0, 0) for o in (0, 3)]; a.relief(poly(X, Y, [(lx-7, 122), (lx+7, 122), (lx, 114)]), GOLD, 2, .62, .5, .4, INK); a.relief(rect(lx-4.5, lx+4.5, 134, 136.5), GOLD, 1.3, .62, .5, .4, INK); a.relief(circ(X, Y, lx, 139.5, 1.9), GOLD, 1.6, .66, .5, .4, INK); lamps.append((lx, 128, 24, 1))
# heavy curtains at the front, tied back in gold
for d in (-1, 1):
    edge = 104-np.where(Y < 168, 44*(1-sm(96, 172, Y)), 0)*1-8*sm(172, 222, Y)+6; q = np.maximum(edge-d*(X-CX), np.maximum(d*(X-CX)-116, np.maximum(94-Y, Y-222))); pull = (d*(X-CX)-116)*(1+1.5*np.exp(-((Y-170)/16)**2)); f = np.sin(pull*.52+(Y-170)*.012)+.4*np.sin(pull*1.3+1); put(q, RED, .56+.2*f-.14*sm(96, 60, d*(X-CX)*0+Y*0+100)-.1*np.exp(-((Y-172)/9)**2), .55); a.fill((q < 0) & (q > -3.2), GOLD, .68+.2*(np.sin((X+Y)*1.5) > 0), .2)
    tx = CX+d*110; tie = np.maximum(np.abs(Y-172-(X-tx)*d*-.35)-3, np.abs(X-tx)-8.5); a.relief(tie, GOLD, 2.4, .64, .55, .5, INK); a.fill((tie < 0) & (((X+Y) % 4) < 1.1), GOLD, .34, 0); a.relief(circ(X, Y, CX+d*103, 176, 3), GOLD, 2.4, .66, .5, .5, INK); ts = np.maximum(np.abs(X-CX-d*103)-2.6, np.maximum(178-Y, Y-189)); put(ts, GOLD, .6+.24*(np.sin((X)*3.1) > 0)-.1*(Y > 186), .1, 1.2)
# four twisted columns carry the roof
for x in (CX-116, CX+116, CX-84, CX+84):
    far = abs(x-CX) < 100; r = 4.2 if far else 6.4; y0, y1 = 92, 206 if not far else 200; u = np.clip((X-x-1.1*np.sin((Y)*.34))/r, -1, 1); q = np.maximum(np.abs(X-x-1.1*np.sin(Y*.34))-r, np.maximum(y0-Y, Y-y1))
    if far: continue
    tw = ((Y*.6+u*5.2)/8.2) % 1; put(q, GOLD, .74-.36*(u+.3)**2-.3*np.clip(u, 0, 1)-.3*(tw < .2)+.16*((tw > .2) & (tw < .38)), .4); [a.relief(rect(x-r-w, x+r+w, yy, yy+hh), GOLD if g else PALE, 1.8, .64, .5, .45, INK) for w, yy, hh, g in ((4, 205, 8, 0), (2.5, 200, 5, 1), (2.5, 97, 4, 1), (4.5, 91, 6, 0))]
# the balcony: a marble rail, and the city's colours hung over it
slab(84, 336, 213, 220, PALE, 2.4, .74); slab(84, 336, 196, 201, PALE, 2.2, .82); a.relief(rect(82, 338, 192.5, 196), GOLD, 1.7, .66, .5, .5, INK)
for i in range(31):
    x = 90+i*8.; v = np.clip((Y-201)/12, 0, 1); w = 1.5+1.9*np.sin(np.clip(v*1.15, 0, 1)*np.pi)**1.4; put(np.maximum(np.abs(X-x)-w, np.maximum(201-Y, Y-213)), PALE, .84-.2*(X-x)/w*.7-.1*v, .2, 1.2)
for x in (88, 150, 270, 332): slab(x-5, x+5, 198, 216, PALE, 2, .76); a.relief(circ(X, Y, x, 207, 2.4), GOLD, 2, .66, .5, .5, INK)
for c, w in ((119, 27), (301, 27)): # swags
    q_ = (X-c)/w; sg = np.maximum(np.abs(X-c)-w, np.maximum(198-Y, Y-(203+13*(1-q_**2)))); put(sg, RED, .54+.16*np.sin((Y-198-8*(1-q_**2))*1.15)-.12*q_, .5); fr = (np.abs(X-c) < w) & (Y > 203+13*(1-q_**2)-.5) & (Y < 207.5+13*(1-q_**2)); a.fill(fr, GOLD, .5+.34*(np.sin(X*2.6) > 0), .1)
fl = poly(X, Y, [(CX-36, 197), (CX+36, 197), (CX+34, 226), (CX, 242), (CX-34, 226)]); put(fl, RED, .48+.1*np.sin((X-CX)*.34+.6)-.1*sm(200, 242, Y), .5); a.fill((fl < 0) & (fl > -2.6), GOLD, .72, .2); a.fill((fl < -4.4) & (fl > -5.5), GOLD, .5, .2); sun(CX, 214, 9)
# the roof: a pavilion of striped silk, gathered under a crown
yb = 92; rt = np.clip((yb-Y)/64, 0, 1); hw = 126*(1-rt)**1.55+15; rf = np.maximum(np.abs(X-CX)-hw, np.maximum(28-Y, Y-yb)); ph = (X-CX)/hw; ns = 11; sq = (ph*.5+.5)*ns; st = np.floor(sq); w_ = (sq % 1); puff = np.sin(w_*np.pi); lt = .58+.24*(puff-.6)-.16*ph+.14*rt-.2*sm(yb-9, yb, Y); put(rf, RED, lt, .5); a.fill((rf < 0) & (st % 2 == 0), CREAM, lt+.1, .5); a.fill((rf < 0) & ((w_ < .07) | (w_ > .93)), GOLD, .52-.14*ph, .2)
for i in range(13): # the scalloped edge
    x = CX+(i-6)*20.2; e = np.maximum(np.hypot((X-x)/10.3, np.maximum(Y-99, 0)/11.)-1, 0)*10+np.where(np.hypot((X-x)/10.3, np.maximum(Y-99, 0)/11.) < 1, -1, 0); e = np.maximum(e, 90-Y); put(e, CREAM if i % 2 == 0 else RED, .62+.02*(x-X)-.12*sm(92, 110, Y), .4); rim_ = np.abs(np.hypot((X-x)/10.3, np.maximum(Y-99, 0)/11.)-.86) < .12; a.fill((e < 0) & rim_ & (Y > 97), GOLD, .76, .2); a.relief(circ(X, Y, x, 112.5, 2), GOLD, 1.6, .68, .5, .5, INK)
a.relief(rect(CX-132, CX+132, 87, 92.5), GOLD, 2.6, .6, .55, .5, INK); [a.relief(circ(X, Y, CX+i*22, 89.8, 1.9), GEM, 1.6, .6, .6, .6) for i in range(-5, 6) if i]
for d in (-1, 1): a.relief(circ(X, Y, CX+d*134, 90, 5), GOLD, 4, .6, .6, .5, INK); a.relief(poly(X, Y, [(CX+d*134-2.6, 86), (CX+d*134+2.6, 86), (CX+d*134, 70)]), GOLD, 2, .64, .5, .5, INK)
bull(CX, 82, 11)
a.relief(rect(CX-17, CX+17, 24, 29), GOLD, 2.4, .6, .55, .5, INK); [a.relief(poly(X, Y, [(CX+x-4.4, 25), (CX+x+4.4, 25), (CX+x*1.16, 25-h)]), GOLD, 2.4, .62, .55, .5, INK) for x, h in ((-13, 11), (13, 11), (-6.5, 15), (6.5, 15), (0, 19))]; [a.relief(circ(X, Y, CX+x*1.16, 24-h, 2.1), GEM, 1.8, .62, .6, .6, INK) for x, h in ((-13, 11), (13, 11), (-6.5, 15), (6.5, 15), (0, 19))]; [a.relief(circ(X, Y, CX+x, 26.5, 1.5), GEM, 1.3, .66, .5, .5) for x in (-10, 0, 10)]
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
V = Image.new('RGBA', (W*2, H), (110, 150, 210, 255)); tn = Image.open(OUT+'tunnel.webp').convert('RGBA'); V.alpha_composite(tn, (148, 288)); V.alpha_composite(im); V.alpha_composite(tn, (148+W, 288)); V.alpha_composite(im2.crop((0, 40, 124, 168)), (148+W, 288)); V.alpha_composite(im, (W, 0)); V.resize((W*4, H*2), 0).save('/tmp/lu/gate.png')
