"""Small pixel painter: everything is a ramp and a light level per pixel, lit together at the end, then dithered down."""
import numpy as np
from PIL import Image, ImageDraw, ImageFont
BAYER = np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]]) / 16 - .47
def hx(s): return [int(s[i:i+2], 16) for i in (1, 3, 5)]
def ramp(*c): return np.array([hx(x) for x in c], float)
def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
class Noise:
    def __init__(s, seed): s.g = np.random.default_rng(seed).random((256, 256))
    def at(s, x, y):
        xi, yi = np.floor(x).astype(int), np.floor(y).astype(int); fx, fy = x - xi, y - yi; fx, fy = fx*fx*(3-2*fx), fy*fy*(3-2*fy); g = lambda a, b: s.g[b % 256, a % 256]
        return (g(xi,yi)*(1-fx)+g(xi+1,yi)*fx)*(1-fy)+(g(xi,yi+1)*(1-fx)+g(xi+1,yi+1)*fx)*fy
    def fbm(s, x, y, n=4): return sum(s.at(x*2**i+i*17, y*2**i+i*31)/2**(i+1) for i in range(n)) / (1-.5**n)
class Art:
    def __init__(s, w, h, seed=1):
        s.w, s.h = w, h; s.y, s.x = np.mgrid[0:h, 0:w].astype(float) + .5; s.ramps = []; s.R = np.full((h, w), -1); s.T = np.zeros((h, w)); s.dith = np.ones((h, w)); s.n = Noise(seed)
    def rid(s, r):
        for i, q in enumerate(s.ramps):
            if q is r: return i
        s.ramps.append(r); return len(s.ramps) - 1
    def fill(s, mask, r, t, dith=1.0):
        mask = np.broadcast_to(mask, s.R.shape); t = np.broadcast_to(t, s.R.shape); s.R[mask] = s.rid(r); s.T[mask] = t[mask]; s.dith[mask] = dith
    def light(s, d, mask=True): s.T += np.where(mask, d, 0)
    def relief(s, sdf, r, bevel=4, base=.5, gain=.5, spec=.35, line=None, tex=0, flat=False, dith=.6, lx=-.55, ly=-.75):
        """A raised solid: its outline is an sdf (negative inside), lit from the upper left."""
        k = np.clip(-sdf / bevel, 0, 1); hgt = np.sqrt(np.clip(1 - (1 - k) ** 2, 0, 1)) * bevel; gy, gx = np.gradient(hgt); L = (-gx * -lx * -1 + 0); nrm = np.sqrt(gx*gx + gy*gy + 1); d = (gx * lx + gy * ly) * -1
        d = (-(gx * -lx) - (gy * -ly)) / nrm; t = base + d * gain + spec * sm(.55, .95, d) + (s.n.fbm(s.x*.4, s.y*.4) - .5) * tex
        if line is not None: s.fill((sdf < 1.5) & (sdf >= 0), line, 0., 0)
        s.fill(sdf < 0, r, t, dith)
    def blit(s, mask, r, t): s.fill(mask, r, t, 0)
    def out(s, alpha=None):
        img = np.zeros((s.h, s.w, 4), np.uint8); b = np.tile(BAYER, (s.h//4+1, s.w//4+1))[:s.h, :s.w]
        for i, r in enumerate(s.ramps):
            m = s.R == i; v = np.clip(np.round(np.clip(s.T, 0, 1) * (len(r)-1) + b * s.dith * .9), 0, len(r)-1).astype(int); img[m, :3] = r[v[m]]; img[m, 3] = 255
        if alpha is not None: img[..., 3] = np.where(alpha, img[..., 3], 0)
        return Image.fromarray(img)
# ---- shapes: negative inside ----
def circ(X, Y, cx, cy, r): return np.hypot(X-cx, Y-cy) - r
def ring(X, Y, cx, cy, r, w): return np.abs(np.hypot(X-cx, Y-cy) - r) - w
def box(X, Y, cx, cy, hw, hh, r=0): qx, qy = np.abs(X-cx)-hw+r, np.abs(Y-cy)-hh+r; return np.hypot(np.maximum(qx,0), np.maximum(qy,0)) + np.minimum(np.maximum(qx,qy),0) - r
def seg(X, Y, ax, ay, bx, by, r0, r1=None):
    r1 = r0 if r1 is None else r1; dx, dy = bx-ax, by-ay; k = np.clip(((X-ax)*dx+(Y-ay)*dy)/(dx*dx+dy*dy+1e-9), 0, 1); return np.hypot(X-ax-dx*k, Y-ay-dy*k) - (r0+(r1-r0)*k)
def poly(X, Y, P):
    d = np.full(X.shape, 1e9); sgn = np.ones(X.shape); n = len(P)
    for i in range(n):
        (ax, ay), (bx, by) = P[i], P[i-1]; ex, ey = bx-ax, by-ay; wx, wy = X-ax, Y-ay; k = np.clip((wx*ex+wy*ey)/(ex*ex+ey*ey+1e-9), 0, 1); d = np.minimum(d, (wx-ex*k)**2+(wy-ey*k)**2)
        c1, c2, c3 = Y >= ay, Y < by, ex*wy > ey*wx; f = (c1 & c2 & c3) | (~c1 & ~c2 & ~c3); sgn = np.where(f, -sgn, sgn)
    return sgn * np.sqrt(d)
def U(*a): return np.minimum.reduce(a)
def I(*a): return np.maximum.reduce(a)
def rot(X, Y, cx, cy, a): c, s = np.cos(a), np.sin(a); return cx+(X-cx)*c+(Y-cy)*s, cy-(X-cx)*s+(Y-cy)*c
def words(text, size, w, h, cx, cy, font='/tmp/dk/pixelify-700.ttf'):
    im = Image.new('L', (w, h)); d = ImageDraw.Draw(im); d.fontmode = '1'; f = ImageFont.truetype(font, size); b = d.textbbox((0, 0), text, font=f); d.text((round(cx-(b[2]-b[0])/2-b[0]), round(cy-(b[3]-b[1])/2-b[1])), text, 255, font=f); return np.array(im) > 127
def grow(m, n=1):
    for _ in range(n): q = m.copy(); q[1:] |= m[:-1]; q[:-1] |= m[1:]; q[:, 1:] |= m[:, :-1]; q[:, :-1] |= m[:, 1:]; m = q
    return m
