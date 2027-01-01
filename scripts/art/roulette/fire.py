"""The Flame Fruit's special. Every flame here is a real one: a small fluid simulation is set alight, filmed, and pressed into nine colours. python3 scripts/art/roulette/fire.py [clip]"""
import sys, math, json, os, numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter as G, distance_transform_edt as EDT
from concurrent.futures import ProcessPoolExecutor
HEAT = np.array([[int(c[i:i+2], 16) for i in (1, 3, 5)] for c in '#2c0410 #64080e #a4180c #dc3a0c #ff6a12 #ff9a22 #ffc640 #ffec8c #fffbe4'.split()], float); BAY = np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16-.47
class Fire:
    """Hot gas on a grid. `T` is how hot, 0 to 1. Nothing here is drawn by hand."""
    def __init__(s, w, h, pad=40, seed=1):
        s.w, s.h, s.p = w, h, pad; s.W, s.H = w+2*pad, h+2*pad; s.y, s.x = np.mgrid[0:s.H, 0:s.W].astype(float); s.X, s.Y = s.x-pad, s.y-pad; z = np.zeros((s.H, s.W)); s.u, s.v, s.T = z.copy(), z.copy(), z.copy(); s.r = np.random.default_rng(seed); s.t = 0
        kx, ky = np.meshgrid(2*math.pi*np.fft.rfftfreq(s.W), 2*math.pi*np.fft.fftfreq(s.H)); s.k2 = kx**2+ky**2; s.k2[0, 0] = 1; s.kx, s.ky = kx, ky
        s.lat = [s.r.random((64, 64)) for _ in range(4)]
    def noise(s, a, b, k=0):
        o = 0; n = 0
        for i, m in enumerate((1, .5, .25)): c = np.stack([(a*2**i) % 64, (b*2**i) % 64]); o = o+m*map_coordinates(s.lat[(k+i) % 4], c, order=1, mode='grid-wrap'); n += m
        return o/n
    def step(s, dt, buoy=60, cool=.9, swirl=7, wind=(0, 0), div=None, floor=None, drag=.4, wall=None):
        back = [s.y-dt*(s.v+wind[1]), s.x-dt*(s.u+wind[0])]; ad = lambda f, o=1: map_coordinates(f, back, order=o, mode='constant'); s.u, s.v, s.T = ad(s.u), ad(s.v), ad(s.T)
        s.T = np.clip(s.T-dt*cool*(.3+.55*s.T+.5*(s.noise(s.X/9-s.t*3, s.Y/9+s.t*14, 1)-.5)), 0, 1.25); s.v -= dt*buoy*s.T
        w = np.gradient(s.v, axis=1)-np.gradient(s.u, axis=0); a = np.abs(w); gy, gx = np.gradient(G(a, 1)); q = np.hypot(gx, gy)+1e-4; s.u += dt*swirl*gy/q*w; s.v -= dt*swirl*gx/q*w; k = math.exp(-drag*dt); s.u *= k; s.v *= k
        if floor is not None: m = s.Y > floor; s.v[m] = np.minimum(s.v[m], 0); s.T[s.Y > floor+1] = 0
        if wall is not None: s.u[wall] = 0; s.v[wall] = 0
        U, V = np.fft.rfft2(s.u), np.fft.rfft2(s.v); D = 1j*(s.kx*U+s.ky*V)
        if div is not None: D = D-np.fft.rfft2(div)
        P = -D/s.k2; P[0, 0] = 0; s.u = np.fft.irfft2(U-1j*s.kx*P, (s.H, s.W)); s.v = np.fft.irfft2(V-1j*s.ky*P, (s.H, s.W)); s.t += dt
    def heat(s, m, amt=1., u=None, v=None, k=1.):
        """Set a shape alight, and push it."""
        s.T += (np.clip(m, 0, 1)*amt-s.T)*np.where(m*amt > s.T, .5, .1*(m > .05))
        if u is not None: s.u += (u-s.u)*np.clip(m, 0, 1)*k
        if v is not None: s.v += (v-s.v)*np.clip(m, 0, 1)*k
    def shot(s): p = s.p; return s.T[p:p+s.h, p:p+s.w].copy()
def press(T, gain=1., over=None, edge=.07):
    """Heat into colour: a dark skin, a body, a white heart."""
    H, W = T.shape; y, x = np.mgrid[0:H, 0:W]; h = np.clip(T*gain, 0, 1)**.82; al = h > edge
    if over is not None: m, t = over; h = np.where(m, t, h); al |= m
    q = np.clip((h-edge)/(1-edge)+BAY[y % 4, x % 4]*.085, 0, .9999)*len(HEAT); im = np.zeros((H, W, 4), np.uint8); im[..., :3] = HEAT[q.astype(int)]; im[..., 3] = al*255; return Image.fromarray(im)
def blob(F, x, y, r, rough=.6, k=0): n = F.noise(F.X/r*2.2+F.t*9+k*7, F.Y/r*2.2-F.t*5, k); g = F.noise(F.X/6.5-F.t*13, F.Y/6.5+F.t*31+k*9, k+1); return np.clip((1-np.hypot(F.X-x, F.Y-y)/r)*2+(n-.5)*2*rough, 0, 1)*(np.hypot(F.X-x, F.Y-y) < r*1.5)*np.clip(.2+1.5*(g-.18), .25, 1)
# ---- the clips: name, frames, size, and the point each is held by ----
def gather(half):
    """Two ropes of fire climbing round him and running together into his hand. `half` 0 is behind him, 1 in front."""
    F = Fire(200, 210, seed=3); out = []; n, sub, dt = 16, 5, 1/20/5; cx, gy = 100, 190
    for f in range(n):
        for _ in range(sub):
            k = F.t/(n/20); g = 1-max(0, (k-.72)/.28)
            for j in range(3):
                a = F.t*11+j*math.tau/3; lift = min(1, k*1.25); z = math.sin(a); R = 64*(1-.5*lift**2); front = z > 0
                if front == bool(half):
                    for q in range(4): aa = a-q*.17; r = 64*(1-.5*max(0, lift-q*.02)**2); F.heat(blob(F, cx+math.cos(aa)*r, gy-10+math.sin(aa)*13-112*lift**1.3*(.55+.15*j), 11-q*1.6+4*half, .7, j)*g, 1, -math.sin(aa)*170, -40, .5)
            ring = np.abs(np.hypot(F.X-cx, (F.Y-gy)*4.2)-60*min(1, F.t*9)); s = (F.Y > gy) if half else (F.Y <= gy); nn = F.noise(F.X/7+F.t*6, F.Y/3+F.t*9, 2); F.heat(np.clip(1.5-ring/5, 0, 1)*(nn > .45)*s*g, .95, v=-50*np.ones_like(F.X), k=.25)
            F.step(dt, 230, 2.6, 13, floor=gy+18)
        out.append(press(F.shot(), 1.3))
    return f'gather{half}', out, (cx, gy)
def fist():
    """A fist with fire for skin, flying. The wind takes the flames straight off it."""
    W, H = 330, 190; F = Fire(W, H, 40, 7); A = Image.open('scripts/art/roulette/fist.png').convert('RGBA').crop((600, 60, 950, 350)); k = .47; A = A.resize((int(A.width*k), int(A.height*k)), 3); a = np.array(A).astype(float); fx, fy = W-A.width-26, (H-A.height)//2+4; L = np.zeros((F.H, F.W)); M = np.zeros((F.H, F.W)); p = F.p
    L[p+fy:p+fy+A.height, p+fx:p+fx+A.width] = a[..., :3].mean(2)/255; M[p+fy:p+fy+A.height, p+fx:p+fx+A.width] = a[..., 3]/255; m = M > .5; m &= F.X > fx+18; lo, hi = np.percentile(L[m], [3, 97]); L = np.clip((L-lo)/(hi-lo), 0, 1); crease = np.clip(G(L, 3)-L, 0, 1); ins = EDT(m); wrist = np.clip((fx+78-F.X)/56, 0, 1); out_ = EDT(~m); out = []; n, sub, dt = 14, 5, 1/22/5; warm = 60
    for i in range(warm+n*sub):
        nn = F.noise(F.X/10+F.t*26, F.Y/8+F.t*5, 1); F.heat(((out_ < 7) & (ins < 9) & (F.X > fx+40))*np.clip((nn-.3)*2.6, 0, 1), 1, v=(F.Y-H/2)*3.2, k=.3); F.heat(blob(F, fx+50, H/2+4+7*math.sin(F.t*40), 42, 1.1), 1, -60, 70*math.sin(F.t*31), .4); F.step(dt, 90, 3.3, 17, wind=(-430, 0))
        solid = G((m & (ins > 3)).astype(float), 1.5); gy, gx = np.gradient(solid); F.u *= 1-.8*solid; F.v += -gy*900*dt*40*(F.X < W-34) ; F.v = np.clip(F.v, -260, 260)
        if i >= warm and (i-warm) % sub == sub-1:
            T = F.T; n2 = F.noise(F.X/13+F.t*22, F.Y/9, 2); skin = .33+.5*L-1.55*crease+(n2-.5)*.42; skin = np.where((ins < 2) & (F.X > fx+70), .96, skin); gone = (n2*.7+.3*nn) < wrist*1.15-.1; mm = m & ~gone; s = F.p; c = lambda z: z[s:s+H, s:s+W]; out.append(press(c(T), 1.12, (c(mm), np.clip(c(skin), .14, .999))))
    return 'fist', out, (fx+A.width*.6, H/2+2)
def blast():
    """It lands: a ball of fire that hits the floor, rolls out, and then is drawn up into a tower."""
    W, H = 310, 340; F = Fire(W, H, 50, 21); cx, gy = W/2, 316; out = []; n, sub, dt = 32, 6, 1/24/6
    for f in range(n):
        for _ in range(sub):
            t = F.t; div = None
            if t < .2: # seven bursts, each going its own way
                k = 1-t/.2; div = blob(F, cx, gy-40, 14+70*t, .8)*(34*k+8); F.heat(blob(F, cx, gy-40, 18+60*t, 1.1, 5), 1.15)
                for j in range(9): an = -math.pi*(j+.5)/9+.16*math.sin(j*5.1); d = (34+(j*37 % 23))*3.1*t*2.2; ux, uy = math.cos(an), math.sin(an); F.heat(blob(F, cx+ux*d, gy-34+uy*d, 15+(j*13 % 8)+20*t, 1.2, j), 1.1, ux*(520+j*31 % 170)*k, uy*(520+j*47 % 190)*k, .6)
            live = min(1, t/.12)*(1-max(0, min(1, (t-.86)/.34)))
            if t > .1 and live > 0:
                for j in range(3): # three feet of the whirl, walking round
                    a = t*15+j*math.tau/3; z = math.sin(a); R = 40*(1-.35*min(1, t)); F.heat(blob(F, cx+math.cos(a)*R, gy-8+z*5, 17+4*z, .7, j)*live, 1.1, -math.sin(a)*330*live, -330*live, .35)
                F.heat(blob(F, cx, gy-16, 30, .9, 3)*live, 1.1, 0, -360*live, .25); hgt = np.clip((gy-F.Y)/260, 0, 1); pull = live*np.exp(-((F.X-cx)/120)**2)*(hgt < 1); F.u -= (F.X-cx-16*np.sin(hgt*7-t*13))*pull*dt*9; F.v -= pull*dt*300*np.exp(-((F.X-cx)/40)**2)
            F.step(dt, 170, 1.75+.9*(t > .95), 15, div=div, floor=gy); F.T *= 1-dt*9*np.clip((70-F.Y)/70, 0, 1)
        out.append(press(F.shot(), 1.3))
    return 'blast', out, (cx, gy)
def floor():
    """A strip of burning ground that never ends."""
    W, H = 128, 74; n, sub, dt = 12, 5, 1/18/5; F = Fire(W, H, 0, 5); gy = 66; R = []
    for i in range(90+2*n*sub):
        nn = F.noise(F.X/128*64/5.0+0*F.t, F.t*5+F.Y*0, 1); F.heat(np.clip((nn-.36)*4, 0, 1)*(np.abs(F.Y-gy+2) < 4), 1, v=-120, k=.35); F.step(dt, 210, 2.3, 8, floor=gy+3)
        if i >= 90 and (i-90) % sub == sub-1: R.append(F.shot())
    return 'floor', [press(R[i]*(i/n)+R[i+n]*(1-i/n) if i else R[n], 1.1) for i in range(n)], (0, gy)
JOBS = {'gather0': lambda: gather(0), 'gather1': lambda: gather(1), 'fist': fist, 'blast': blast, 'floor': floor}
def run(k): return JOBS[k]()
if __name__ == '__main__':
    only = sys.argv[1:] or list(JOBS); P = {}
    with ProcessPoolExecutor(4) as ex: R = list(ex.map(run, only))
    for name, fr, (ax, ay) in R:
        box = None
        if name != 'floor':
            b = np.array([f.getbbox() or (1e9, 1e9, 0, 0) for f in fr]); box = tuple(int(v) for v in (b[:, 0].min(), b[:, 1].min(), b[:, 2].max(), b[:, 3].max())); fr = [f.crop(box) for f in fr]; ax -= box[0]; ay -= box[1]
        P[name] = (fr, ax, ay); w, h = fr[0].size; c = min(len(fr), 8); S = Image.new('RGBA', (c*w, -(-len(fr)//c)*h), '#141024'); [S.alpha_composite(f, (i % c*w, i//c*h)) for i, f in enumerate(fr)]; S.save(f'/tmp/fx/{name}.png'); print(name, len(fr), w, h)
    if len(only) == len(JOBS): # one tall picture, each clip a block of equal frames
        W = 2048; at = {}; y = 0
        for name, (fr, ax, ay) in P.items(): w, h = fr[0].size; c = W//(w+1); at[name] = [0, y, w, h, round(ax, 1), round(ay, 1), len(fr), c]; y += -(-len(fr)//c)*(h+1)
        T = Image.new('RGBA', (W, y)); [T.paste(f, (i % at[n][7]*(at[n][2]+1), at[n][1]+i//at[n][7]*(at[n][3]+1))) for n, (fr, _, _) in P.items() for i, f in enumerate(fr)]
        T.save('public/arena/art/roulette/flame.webp', lossless=True, quality=100, method=6, exact=False); json.dump(at, open('src/components/ranked/roulette/flame.json', 'w'), separators=(',', ':')); print(T.size, os.path.getsize('public/arena/art/roulette/flame.webp'))
