"""Painting tools for the specials: fur, scales, feathers and rim light on top of the deck painter. Every sprite faces right."""
import sys, json, os; sys.path.insert(0, 'scripts/art'); from davy_kit import *
INK = ramp('#0a0412'); SHEETS = {}
R = lambda s: ramp(*s.split())
def smin(k, *a):
    d = a[0]
    for b in a[1:]: h = np.clip(.5+.5*(b-d)/k, 0, 1); d = b*(1-h)+d*h-k*h*(1-h)
    return d
def curve(pts, n=90):
    A = np.array(pts, float); t = np.linspace(0, len(A)-1.001, n); i = t.astype(int); f = (t-i)[:, None]; g = lambda k: A[np.clip(i+k, 0, len(A)-1)]
    return .5*((2*g(0))+(-g(-1)+g(1))*f+(2*g(-1)-5*g(0)+4*g(1)-g(2))*f**2+(-g(-1)+3*g(0)-3*g(1)+g(2))*f**3)
def tube(X, Y, pts, r0, r1, n=90, p=1.):
    """Distance to a tapering tube, with how far along it (u) and across it (s) every pixel is."""
    C = curve(pts, n); q = np.linspace(0, 1, n)**p; W = r0+(r1-r0)*q; D = np.stack([np.hypot(X-c[0], Y-c[1])-w for c, w in zip(C, W)]); k = D.argmin(0); T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]+1e-6
    return D.min(0), k/(n-1), ((X-C[k, 0])*-T[k, 1]+(Y-C[k, 1])*T[k, 0])/np.maximum(W[k], .5)
class S(Art):
    def __init__(s, w, h, seed=1): super().__init__(w, h, seed); s.X, s.Y = s.x, s.y
    def solid(s, d, r, base=.48, bevel=7, gain=.62, spec=.3, tex=.12, line=1.6, dith=.7):
        """A lit, outlined volume."""
        if line: s.fill((d < line) & (d >= 0), INK, 0, 0)
        s.relief(d, r, bevel, base, gain, spec, None, tex, dith=dith); return d
    def lic(s, ang, L=9, f=.55, seed=0.):
        """Noise combed along a direction: strands of hair."""
        x, y = s.x.copy(), s.y.copy(); t = 0; c, q = np.cos(ang), np.sin(ang)
        for i in range(-L, L+1): t = t+s.n.at((s.x+c*i)*f+seed, (s.y+q*i)*f+seed)
        t = t/(2*L+1); return np.clip((t-.5)*3.2+.5, 0, 1)
    def fur(s, d, r, ang, base=.45, bevel=12, amp=.5, rag=6, L=8, f=.6, gain=.6, line=1.6, seed=0.):
        """A volume covered in hair, with a ragged edge."""
        h = s.lic(ang, L, f, seed); e = d+(h-.55)*rag; s.solid(e, r, base, bevel, gain, .1, 0, line, .5); s.light((h-.5)*amp, e < 0); return e
    def scales(s, m, u, v, size, amp=.3):
        """Overlapping plates over a masked area; u runs along the body and v across it."""
        a, b = u/size, v/size; row = np.floor(a); x = (b+.5*(row % 2)) % 1-.5; y = a-row; q = np.hypot(x*1.15, y-.05); s.light(np.where(q > .62, -amp, amp*(.35-q)*.9), m); s.light(-amp*.6*((q > .5) & (q <= .62)), m)
    def rim(s, d, r, t=.95, w=2., dx=.8, dy=.6):
        """A second light catching the edge from behind."""
        gy, gx = np.gradient(d); s.fill((d < -.2) & (d > -w) & ((gx*dx+gy*dy) > .55), r, t, .3)
    def eye(s, x, y, r, col, slit=1, ang=0.): # a glowing eye with a slit
        X, Y = rot(s.x, s.y, x, y, ang); d = np.hypot((X-x), (Y-y)*1.7)-r; s.fill(d < 1.5, INK, 0, 0); s.fill(d < 0, col, .34+.42*np.clip((Y-y)/r*1.7+.5, 0, 1), .2); s.fill(np.hypot(X-x+r*.35, Y-y-r*.05)-r*.2 < 0, col, 1, 0)
        if slit: s.fill((d < 0) & (np.abs(X-x) < .9), INK, 0, 0)
    def tooth(s, x, y, w, h, r=None, lean=0): s.solid(poly(s.x, s.y, [(x-w, y), (x+w, y), (x+lean, y+h)]), r if r is not None else BONE, .62, 2.4, .5, .2, .05, 1.2)
    def horn(s, pts, r0, r, ridges=7, base=.5):
        d, u, v = tube(s.x, s.y, pts, r0, .5); s.solid(d, r, base, r0, .6, .35, .06); s.light(-.16*(np.sin(u*ridges*6.28) > .55), d < -.6); return d
    def keep(s, fruit, name, ax, ay, glow=None):
        """Trims and files the sprite. (ax, ay) is the point it is held and turned by."""
        im = s.out(); b = im.getbbox(); im = im.crop(b); SHEETS.setdefault(fruit, {})[name] = (im, ax-b[0], ay-b[1]); return im
BONE = R('#2a1c1c #6c5244 #a88c6c #dcc8a0 #f8eccc #fffef4')
def write(out='public/arena/art/roulette/'):
    os.makedirs(out, exist_ok=True); book = json.load(open('src/components/ranked/roulette/sheets.json')) if os.path.exists('src/components/ranked/roulette/sheets.json') else {}
    for f, P in SHEETS.items():
        L = sorted(P.items(), key=lambda q: -q[1][0].height); W = max(512, max(q[1][0].width for q in L)+2); x = y = rowh = 0; at = {}
        for n, (im, ax, ay) in L:
            if x+im.width+1 > W: x = 0; y += rowh+1; rowh = 0
            at[n] = [x, y, im.width, im.height, round(ax, 1), round(ay, 1)]; x += im.width+1; rowh = max(rowh, im.height)
        T = Image.new('RGBA', (W, y+rowh)); [T.paste(P[n][0], tuple(v[:2])) for n, v in at.items()]; T = T.crop((0, 0, max(v[0]+v[2] for v in at.values()), T.height)); T.save(f'{out}{f}.webp', lossless=True, quality=100, method=6); book[f] = at; T.save(f'/tmp/mv/sheet-{f}.png')
    json.dump(book, open('src/components/ranked/roulette/sheets.json', 'w'), separators=(',', ':'), sort_keys=True)
def proof(name, fruits, W=1500):
    """Everything on one page, to look at."""
    y = 6; x = 6; rh = 0; T = Image.new('RGBA', (W, 2600), '#33405c')
    for f in fruits:
        for n, (im, _, _) in SHEETS[f].items():
            if x+im.width > W: x = 6; y += rh+6; rh = 0
            T.alpha_composite(im, (x, y)); x += im.width+8; rh = max(rh, im.height)
    T.crop((0, 0, W, y+rh+6)).save(name)
