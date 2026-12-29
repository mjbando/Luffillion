"""JackTheBus's road to the Last Stop: one tall painted map, nine landmarks, his bus, and what stands beside the road.
Run from the repo root with python3 -B. Writes public/art/journey/*.webp and src/components/ranked/journey/map.json."""
import sys, json, os; sys.path.insert(0, 'scripts/art'); from journey_kit import *
W, STEP, N = 360, 236, 9; H = STEP*N+210; rng = np.random.default_rng(7)
SX = [104, 256, 104, 256, 104, 256, 104, 256, 180]; SY = [H-150-i*STEP for i in range(N)]; SY[8] += 6
PATH = [(-40, H-62), (20, H-74), (70, H-128)]
for i in range(N):
    PATH.append((SX[i], SY[i]))
    if i < N-1: s = 1 if SX[i+1] > SX[i] else -1; PATH += [((SX[i]+SX[i+1])/2, SY[i]-30), (SX[i+1]+s*52, SY[i]-104), (SX[i+1]+s*22, SY[i]-182)]
C = curve(PATH, 1400); seglen = np.r_[0, np.cumsum(np.hypot(*np.diff(C, axis=0).T))]; at = lambda d: (np.interp(d, seglen, C[:, 0]), np.interp(d, seglen, C[:, 1]))
STOPS = [float(seglen[np.argmin(np.hypot(C[:, 0]-SX[i], C[:, 1]-SY[i]))]) for i in range(N)]
# ---------- the ground ----------
SEA = R('#04102c #0a2450 #12407c #1c6aa4 #48a8cc #b8ecf0'); SAND = R('#3c2430 #7c5038 #b88450 #e0b878 #f8e0a8 #fff6d8'); GRASS = R('#0a2420 #14442c #24703a #48a048 #8cce58 #dcf09c'); ROCK = R('#180c1c #38243c #604858 #947480 #c8a8a0 #f4dcc8')
MOSS = R('#081c20 #0c3430 #18584a #2c8460 #64b878 #c4eca4'); ASH = R('#14060c #34101a #5c1c20 #8c3424 #c86030 #ffb060'); LAVA = R('#5c0c08 #a81c08 #f04c10 #ff9420 #ffdc58 #fffce0'); SNOW = R('#24386c #4c6ca4 #84a8d4 #bcdcf0 #e8f8fc #ffffff')
CLOUD = R('#3c2c6c #6c549c #a88cc8 #dcc4e8 #f8ecf8 #ffffff'); NIGHT = R('#060420 #100a3c #20145c #381f80 #5c38a0 #9068c8'); VOID = R('#02020e #060620 #0c0c38 #181850 #302a74 #6050a4'); CLIFF = R('#0c0818 #241a30 #443248 #705864 #a08880 #d8c4a8')
A = S(W, H, 5); X, Y = A.X, A.Y; n1 = A.n.fbm(X*.022, Y*.022, 5); n2 = A.n.fbm(X*.09+40, Y*.09, 4); n3 = A.n.fbm(X*.35, Y*.35+9, 3)
edge = lambda i: SY[i]+98+34*(A.n.fbm(X*.02+i*31, X*0+i*7., 4)-.5)*2+5*np.sin(X*.05+i*2)
E = [edge(i) for i in range(N)]
A.fill(Y > -1, VOID, .1+.2*n1, 1)
# space, then the violet night, painted from the top down
neb = A.n.fbm(X*.012+3, Y*.012, 6); A.fill(Y < E[6]+60, NIGHT, .02+.62*sm(.42, .8, neb)+.32*sm(E[7][0, 0]-200, E[6][0, 0], Y), 1); up = Y < E[8]+30; A.fill(up & (n2*.5+.5*(Y-SY[8])/150 < .55), VOID, .06+.75*sm(.46, .8, neb)+.1*n2, 1)
for _ in range(520):
    x, y = rng.integers(0, W), int(rng.random()**1.4*(SY[6]+40)); b = rng.random(); m = np.zeros((H, W), bool); m[y, x] = 1
    if b > .9: m[max(0, y-2):y+3, x] = 1; m[y, max(0, x-2):x+3] = 1
    A.fill(m, SNOW, .4+.6*b, 0)
# cloud sea under stop 7
puffs = [(rng.random()*W, E[6][0, int(rng.random()*W)]+rng.normal(8, 26), 12+rng.random()*26) for _ in range(90)]; puffs.sort(key=lambda p: p[1])
def cloudbank(P, r=CLOUD, base=.52):
    for x, y, q in P:
        x0, x1, y0, y1 = int(max(0, x-q-3)), int(min(W, x+q+3)), int(max(0, y-q-3)), int(min(H, y+q+3))
        if x1 <= x0 or y1 <= y0: continue
        a, b = X[y0:y1, x0:x1], Y[y0:y1, x0:x1]; d = np.hypot(a-x, (b-y)*1.25)-q; t = np.clip(base+.42*(-(a-x)*.5-(b-y))/q+.1*(n2[y0:y1, x0:x1]-.5), 0, 1); m = d < 0; k = A.rid(r); A.R[y0:y1, x0:x1][m] = k; A.T[y0:y1, x0:x1][m] = t[m]; A.dith[y0:y1, x0:x1][m] = .9
# solid land, highest first so each lower shelf's cliff hides nothing above it
def land(i, r, t, cliff=CLIFF, tall=30, lip=None):
    top, bot = E[i+1] if i < 8 else np.full(X.shape, -9.), E[i]; m = (Y < bot) & (Y >= top-60); A.fill(m & (Y >= top), r, t, .9)
    f = (Y >= bot) & (Y < bot+tall+10*n1); v = (Y-bot)/tall; crack = np.abs(A.n.fbm(X*.13+i*9, Y*.035, 3)-.5); A.fill(f, cliff, .74-.62*v+.34*(n2-.5)-.35*(crack < .035)+.12*(A.n.at(X*.3, Y*.06)-.5), .8)
    A.fill((Y >= bot-3) & (Y < bot), lip if lip is not None else r, .9, .4)
    A.light(-.24*(1-np.clip((Y-bot-tall)/26, 0, 1)), (Y >= bot+tall+10*n1) & (Y < bot+tall+30))
def blades(r_mask, amt=.16): A.light(np.where((A.n.at(X*.9, Y*.35) > .74), amt, 0)-np.where(A.n.at(X*.8+50, Y*.3) > .8, amt, 0), r_mask)
land(1, SAND, .62+.4*(n1-.5)+.2*(n2-.5)); q = (Y < E[1]) & (Y > E[2]-30) & (A.n.fbm(X*.03+20, Y*.045, 4)+.16*np.abs(X/W-.5)*2 > .7); A.fill(q, GRASS, .5+.5*(n2-.5), .8); blades(q, .15)
land(2, GRASS, .5+.6*(n1-.5)+.25*(n2-.5)); z = (Y < E[2]) & (Y > E[3]); blades(z, .15); q = z & (A.n.fbm(X*.035+70, Y*.045, 4) > .67); A.fill(q, ROCK, .52+.5*(n2-.5), .8)
land(3, MOSS, .34+.7*(n1-.5)+.3*(n2-.5)); blades((Y >= E[4]) & (Y < E[3]), .2)
land(4, ASH, .26+.55*(n1-.5)+.3*(n2-.5), CLIFF, 34)
veins = np.abs(A.n.fbm(X*.03+8, Y*.03+3, 5)-.5); z = (Y >= E[5]) & (Y < E[4]); A.fill(z & (veins < .017), LAVA, .5+27*(.017-veins), .6); A.light(.3*np.exp(-veins*42), z & (veins >= .017)); fl = (Y >= E[4]) & (Y < E[4]+34) & (A.n.at(X*.09, Y*.004) > .78); A.fill(fl, LAVA, .55+.5*(A.n.at(X*.4, Y*.07)-.5), .6)
land(5, SNOW, .56+.5*(n1-.5)+.2*(n2-.5)-.2*(np.abs(np.sin(Y*.05+n1*9)) < .08), CLIFF, 38); ice = (Y >= E[5]) & (Y < E[5]+8+26*A.n.at(X*.22, X*0)**2); A.fill(ice, SNOW, .8-.5*(Y-E[5])/34, .5)
# the harbor: open sea with a shore along the top
shore = SY[0]-6+16*np.sin(X*.021+1)+22*(n1-.5); wat = Y >= E[1]; A.fill(wat, SAND, .64+.4*(n1-.5)+.2*(n2-.5), .8); A.light(-.3*(1-np.clip((Y-E[1]-30)/22, 0, 1)), wat & (Y > E[1]+30)); f = (Y >= E[1]) & (Y < E[1]+30); A.fill(f, CLIFF, .74-.6*(Y-E[1])/30+.34*(n2-.5), .8)
s = Y > shore; wv = np.sin(Y*.42+3*np.sin(X*.045+n1*7)+n1*16); A.fill(s, SEA, .5-.36*sm(0, 110, Y-shore)+.1*(n1-.5)+.12*(wv > .82)-.05*(wv < -.7), .8); A.fill(s & (np.abs(Y-shore-3-3*np.sin(X*.11)) < 1.7), SNOW, .9, .2); A.fill(s & (np.abs(Y-shore-13-4*np.sin(X*.07+2)) < .9), SEA, .95, .3)
glim = s & (np.abs(X-250-10*np.sin(Y*.3)) < 26*A.n.at(Y*.3, X*0+4)) & (wv > .1) & (Y > shore+20); A.fill(glim, SAND, .85, .6)
cloudbank(puffs); lo = [(rng.random()*W, SY[6]+128+rng.normal(0, 14), 6+rng.random()*13) for _ in range(34)]; cloudbank(sorted(lo, key=lambda p: p[1]), CLOUD, .6)
for cx, cy in [(40, SY[7]+56), (330, SY[7]+100), (300, SY[6]-70), (30, SY[8]+118), (336, SY[8]+66)]: cloudbank([(cx+(k-3)*12, cy+abs(k-3)*3-5*(k % 2), 15-abs(k-3)*2.6) for k in range(7)], CLOUD, .5)
# ---------- the road ----------
WOOD = R('#1c0c12 #42201c #743c24 #a8622c #d8964c #f8d088'); STONE = R('#14101c #342c3c #5c5264 #8c8290 #c0b8b8 #f4ecd8'); GOLD = R('#3c1808 #7c3c0c #c4781c #f4b830 #ffe678 #fffbd8'); GLASS = R('#180c4c #30208c #5a48cc #9488f4 #d4d0ff #ffffff')
D = np.full((H, W), 1e9); P = np.zeros((H, W)); Q = np.zeros((H, W))
for k in range(0, len(C)-1):
    c = C[k]; x0, x1, y0, y1 = int(max(0, c[0]-30)), int(min(W, c[0]+30)), int(max(0, c[1]-30)), int(min(H, c[1]+30))
    if x1 <= x0 or y1 <= y0: continue
    a, b = X[y0:y1, x0:x1], Y[y0:y1, x0:x1]; T = C[min(k+3, len(C)-1)]-C[max(0, k-3)]; T = T/np.linalg.norm(T); d = np.hypot(a-c[0], b-c[1]); m = d < D[y0:y1, x0:x1]; D[y0:y1, x0:x1][m] = d[m]; P[y0:y1, x0:x1][m] = (seglen[k]+(a-c[0])*T[0]+(b-c[1])*T[1])[m]; Q[y0:y1, x0:x1][m] = ((a-c[0])*-T[1]+(b-c[1])*T[0])[m]
RW = 14.5; air = P > STOPS[5]+118; A.light(-.26, (np.roll(D, 7, 0) < RW+2) & (D > RW) & ~air)
u = np.roll(D, 9, 0) < RW-1; A.fill(u & (D >= RW) & air, GLASS, .12+.12*(np.sin(P*.5) > .3), .4)
A.fill((D < RW+2.2) & (D >= RW-.2), INK, 0, 0); brick = (np.floor(P/9)+np.floor((Q+30)/7)*.5) % 1
pav = STONE; row = np.floor((Q+35)/7.2); off = (P+row*4.6) % 9.2; joint = (off < 1.1) | (((Q+35) % 7.2) < 1.); tone = .56+.24*(A.n.at(np.floor((P+row*4.6)/9.2)*7.3, row*3.1)-.5)*2*.7+.18*(n3-.5)-.03*Q/3
A.fill((D < RW) & ~air, STONE, np.where(joint, .22, tone), .5); harbor = (D < RW) & (P < STOPS[0]+10); pl = (P % 7) < 1.2; A.fill(harbor, WOOD, np.where(pl, .12, .56+.3*(A.n.at(np.floor(P/7)*5.1, 3.)-.5)+.2*(A.n.at(P*.2, Q*1.4)-.5)), .6)
pl = (P % 9) < 1.4; A.fill((D < RW) & air, GLASS, np.where(pl, .16, .5+.3*(A.n.at(np.floor(P/9)*4.3, 1.)-.5)+.22*(A.n.at(P*.15, Q*.9)-.5)), .6)
rail = (D < RW) & (D > RW-3); A.fill(rail & ~harbor, GOLD, .5+.25*np.sign(-Q)*.6+.2*(np.sin(P*.45) > .7), .3); A.fill((np.abs(Q) < 1.5) & (D < RW) & ((P % 26) < 14), GOLD, .84, .2)
base = A.out(); base.convert('RGB').save('/tmp/jm/base.png'); np.save('/tmp/jm/D.npy', D)
json.dump(dict(W=W, H=H, stops=[[SX[i], SY[i], STOPS[i]] for i in range(N)], path=[[round(float(a), 1), round(float(b), 1)] for a, b in (at(d) for d in np.arange(0, seglen[-1], 6))], step=6), open('/tmp/jm/map.json', 'w'))
if __name__ == '__main__' and len(sys.argv) > 1: from journey_things import *; build(base, D, STOPS, at, SX, SY, W, H)
