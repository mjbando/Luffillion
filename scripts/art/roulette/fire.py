"""The Flame Fruit's special, painted: a fist as big as the man who threw it, made of nothing but fire, and the column it leaves. python3 scripts/art/roulette/fire.py"""
import sys, math; sys.path.insert(0, 'scripts/art/roulette'); from kit import *
from scipy.ndimage import distance_transform_edt as EDT, gaussian_filter as G, map_coordinates
N = 10; HEAT = np.array([[int(c[i:i+2], 16) for i in (1, 3, 5)] for c in '#3a0608 #7a0f0a #b8240c #e8480e #ff7c16 #ffae28 #ffd858 #fff3a8 #fffdf0'.split()], float); BAY = np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16-.5
rng = np.random.default_rng(11); LAT = [rng.random((64, 64)) for _ in range(6)]
def noise(u, v, k): # smooth, and periodic every 64 steps both ways
    a, b = np.floor(u).astype(int), np.floor(v).astype(int); fu, fv = u-a, v-b; fu = fu*fu*(3-2*fu); fv = fv*fv*(3-2*fv); L = LAT[k]; q = lambda i, j: L[(a+i) % 64, (b+j) % 64]
    return (q(0, 0)*(1-fv)+q(0, 1)*fv)*(1-fu)+(q(1, 0)*(1-fv)+q(1, 1)*fv)*fu
def flow(X, Y, f, sx, sy, seed=0): # fire running towards -x; each octave comes round exactly once in N frames
    t = f/N; return noise(X/sx+64*0+t*np.round(4)*16*.25, Y/sy, seed)*.55+noise(X/sx*2+t*16*2, Y/sy*2, seed+1)*.3+noise(X/sx*4+t*64, Y/sy*4, seed+2)*.15
def paint(h, a):
    H, W = h.shape; y, x = np.mgrid[0:H, 0:W]; q = np.clip(h+BAY[y % 4, x % 4]*.07, 0, .999)*len(HEAT); im = np.zeros((H, W, 4), np.uint8); im[..., :3] = HEAT[q.astype(int)]; im[..., 3] = a*255; return Image.fromarray(im)
def file(name, im, ax, ay): b = im.getbbox(); SHEETS.setdefault('flame', {})[name] = (im.crop(b), ax-b[0], ay-b[1])
W, H = 330, 210; y, x = np.mgrid[0:H, 0:W].astype(float)
A = Image.open('scripts/art/roulette/fist.png').convert('RGBA').crop((600, 60, 950, 350)); k = .5; A = A.resize((int(A.width*k), int(A.height*k)), 3); a = np.array(A).astype(float); FX, FY = W-A.width-14, (H-A.height)//2+2
lum = np.zeros((H, W)); al = np.zeros((H, W)); lum[FY:FY+A.height, FX:FX+A.width] = a[..., :3].mean(2)/255; al[FY:FY+A.height, FX:FX+A.width] = a[..., 3]/255; al[:, :FX+16] = 0
M = al > .5; ins = EDT(M); cx, cy = FX+A.width*.62, H/2
lo, hi = np.percentile(lum[M], [3, 97]); L = np.clip((lum-lo)/(hi-lo), 0, 1); crease = np.clip(G(L, 3.2)-L, 0, 1)
for f in range(N):
    n = flow(x, y, f, 30, 15); n2 = flow(x, y, f, 15, 8, 2)
    # the tail: a wake that narrows, tears and lifts as it goes back
    u = np.clip((cx-x)/(cx+2), 0, 1); mid = cy-10*u**2+(n-.5)*26*u; half = (70*(1-u)**.6+9)*(1-.1*u); tail = 1-np.abs(y-mid)/half; tail = np.where(x < cx, tail+(n-.52)*(.7+2.6*u)-.55*u**2-1.6*np.clip((x-cx+36)/36, 0, 1)**2, -1)
    # the fire standing on the fist itself
    out = EDT(~M); lick = (n2*17+n*12-9)*np.clip((W-6-x)/46, .25, 1.25); skin = 1-out/np.maximum(lick, .6)
    h = np.maximum(np.clip(tail, 0, 1)*.95*(1-.35*u), np.where(M, 0, np.clip(skin, 0, 1)*.72)); alpha = (tail > .02)|(skin > 0)|M
    fist = .2+.52*L-1.5*crease+(n2-.5)*.26-.12*np.exp(-ins/2.2)*(x > FX+60)+.06*(ins > 14); h = np.where(M, np.clip(fist, .1, .999), h); edge = M & (ins < 2.1) & (x > FX+74); h = np.where(edge, .97, h)
    join = np.clip((FX+72+34*(n-.5)-x)/34, 0, 1); alpha &= ~(M & (join > .9) & (tail < .02) & (skin <= 0)); h = np.where(M, h*(1-join)+np.clip(tail, 0, 1)*.95*(1-.35*u)*join, h)
    file(f'fist{f}', paint(h, alpha), cx+20, cy)
# one tongue of it, standing up: round at the root, torn at the tip
W, H = 66, 112; y, x = np.mgrid[0:H, 0:W].astype(float)
for f in range(6):
    v = 1-y/(H-1); t = f/6*math.tau; r1 = flow(-y, x, f*N/6, 15, 9); r2 = flow(-y, x, f*N/6, 8, 5, 2); mid = W/2+np.sin(v*4.4-t)*10*v+np.sin(v*10-t)*4*v+(r1-.5)*20*v; w = (21*np.sin(np.minimum(1, (1-v)*1.3+.02)*math.pi*.62)**1.35+.4)*np.sqrt(np.clip(v/.16, 0, 1)); d = np.abs(x-mid)/np.maximum(w, .01)+(r2-.5)*.5*(.3+v); al = (d < 1) & (v > .01); al &= ~((v > .5) & (r1*.6+r2*.4 < .2+.34*(v-.5)*2))
    file(f'tongue{f}', paint(np.clip((1-d)*1.15*(1-v*.5)*np.clip(.35+v*3.2, 0, 1)+.05+(r2-.5)*.3, .02, .999), al), W/2, H-2)
# the column: a whirl of fire, hollow and dark at the sides, white down the middle
W, H = 190, 260; y, x = np.mgrid[0:H, 0:W].astype(float)
for f in range(N):
    v = (H-y)/H; c = W/2+6*np.sin(v*5-f/N*math.tau)*v; rough = flow(-(H-y), x, f, 26, 11); fine = flow(-(H-y), x, f, 13, 6, 2); R = (30+44*(1-v)**3+20*v)*(.8+.42*rough); s = (x-c)/R; al = np.abs(s) < 1; ang = np.arcsin(np.clip(s, -1, 1)); z = np.cos(ang)
    U = ang*10+v*46; V = v*22-f/N*16; band = noise(U/1.9+64, V*.55+64, 4)*.6+noise(U/1.0+64, V+64-f/N*0, 5)*.4; h = .14+.5*z**1.3+(band-.5)*1.15*(.5+.5*z)+(fine-.5)*.34-.16*v; h = np.where(z < .34, h*.62, h); tip = np.clip((v-.55)/.45, 0, 1); al &= (rough*.55+fine*.45) > tip*.86; h -= .3*tip*(1-z); file(f'pillar{f}', paint(np.clip(h, .03, .999), al), W/2, H-3)
write(); proof('/tmp/mv/fire.png', ['flame'])
