"""The ship's bell on the reminders screen, and the icons for the home screen. python3 scripts/art/remind.py <luffy.json>"""
import sys, json; sys.path.insert(0, 'scripts/art'); from davy_kit import *
INK = ramp('#060312'); GOLD = ramp('#2a0e10', '#6a300e', '#b06812', '#f0a828', '#ffdc68', '#fff6c0'); WOOD = ramp('#1c0a10', '#3c1616', '#66281c', '#944426', '#c47038', '#eeaa60'); SKY = ramp('#0a0828', '#1a1250', '#3a2078', '#6c2c88', '#b03f84', '#f0686c', '#ffa05c', '#ffd884', '#fff6cc'); SEA = ramp('#0a1038', '#142464', '#2448a0', '#3c7cd0', '#70b8f0', '#ffe0a0'); CL = ramp('#30040f', '#700c24', '#b81c34', '#f04a50', '#ff9a90')
W, H, CX = 300, 124, 150; a = Art(W, H, 12); X, Y, n = a.x, a.y, a.n; rng = np.random.default_rng(3)
def solid(q, r, t, d=.4): a.fill((q < 1.3) & (q >= 0), INK, 0, 0); a.fill(q < 0, r, t, d)
# first light over the sea
r = np.hypot((X-CX)*.72, Y-84); ang = np.arctan2(Y-84, X-CX); a.fill(True, SKY, 1.02-r/118+.07*(np.sin(ang*22) > .3)+(n.fbm(X*.02, Y*.08)-.5)*.16, .9); a.fill((np.hypot(X-CX, Y-84) < 17) & (Y < 84), SKY, 1, 0)
for x, y, w in ((54, 44, 26), (236, 36, 30), (88, 62, 18), (214, 66, 20), (24, 72, 20), (276, 74, 18)):
    q = np.minimum.reduce([np.hypot((X-x-o*w*.45)/1.25, (Y-y+abs(o)*-2.4)*1.5)-w*(.42-.09*abs(o)) for o in (-1, 0, 1, 1.7, -1.7)]); q = np.maximum(q, Y-y-4); a.fill(q < 0, SKY, .66-.03*(Y-y)+.02*(x-X)*np.sign(x-CX)*.5+(n.fbm(X*.1, Y*.14)-.5)*.2, .8)
a.fill(Y > 84, SEA, .42+.5*np.exp(-np.abs(X-CX)/(10+(Y-84)*1.1))+.16*np.sin(Y*1.3+3*n.at(X*.05, Y*.2))+(n.fbm(X*.05, Y*.5)-.5)*.3, .8)
for i in range(9): x, y = CX+rng.normal()*80, 20+rng.random()*36; a.fill((np.abs(np.abs(X-x)-3-.0*Y) < 3.2) & (np.abs(Y-y+1.4-.34*np.abs(np.abs(X-x)-3)) < .8), INK, 0, 0)
# the yard it hangs from, and ropes
bm = np.maximum(np.abs(Y-11)-6, -99); solid(bm, WOOD, .7-.06*(Y-11)+(n.fbm(X*.04, Y*.7)-.5)*.36); [a.relief(np.maximum(np.abs(X-x)-5, np.abs(Y-11)-7.6), GOLD, 3, .6, .6, .5, INK) for x in (40, 104, 196, 260)]
for s in (-1, 1):
    for k in range(3): q = np.abs(X-(CX+s*(92+k*24)+s*(Y-17)*(.1+.1*k)))-1.1; m = Y > 17; a.fill((q < 1) & (q >= 0) & m, INK, 0, 0); a.fill((q < 0) & m, WOOD, .66+.24*(np.sin(Y*1.5+k) > 0), 0)
    for k in range(7): y = 30+k*14; x0, x1 = CX+s*(92+(y-17)*.1), CX+s*(140+(y-17)*.3); m = ((X-x0)*(X-x1) < 0); q = np.abs(Y-y-1.6*np.sin((X-x0)/(x1-x0)*3.14))-.8; a.fill((q < 1) & (q >= 0) & m, INK, 0, 0); a.fill((q < 0) & m, WOOD, .8, 0)
# the bell, swung a little to the right, mid ring
px, py = rot(X, Y, CX, 20, .2); a.relief(np.abs(np.hypot(px-CX, py-22)-5)-1.7, GOLD, 2, .6, .6, .5, INK)
yy = (py-28)/56; hw = 15+4*np.clip(yy, 0, 1)+17*np.clip(yy, 0, 1)**4.2; top = np.hypot((px-CX)/15, (py-42)/15)-1; body = np.where(py < 42, top*15, np.abs(px-CX)-hw); body = np.maximum(body, py-84); u = (px-CX)/np.maximum(hw, 1)
solid(body, GOLD, .5+.42*np.exp(-((u+.38)/.2)**2)-.34*np.maximum(u, 0)**1.4*1.2+.2*np.exp(-((u-.84)/.09)**2)-.1*sm(60, 84, py)+(n.fbm(px*.07, py*.07)-.5)*.1, .5)
for y, w in ((48, 1.4), (53, .7), (74, 1.6), (79, .7)): a.light(.22, (body < 0) & (np.abs(py-y) < w)); a.light(-.26, (body < 0) & (np.abs(py-y-w-.7) < .7))
lip = np.maximum(np.abs(px-CX)-38, np.abs(py-85)-2.6); a.relief(lip, GOLD, 2.6, .7, .5, .5, INK); k = np.hypot(px-CX+9, py-92)-5.6; solid(k, GOLD, .7-.05*(px-CX+9), .3)
em = np.minimum(np.abs(px-CX)*2.2+np.abs(py-63)*.7, np.abs(px-CX)*.8+np.abs(py-63)*2.2)-7; a.fill((em < 1.2) & (em >= 0) & (body < 0), GOLD, .1, 0); a.fill(em < 0, CL, .7-.05*(px-CX), .2)
# its rope, and the ring of it in the air
q = np.abs(X-CX+22-4*np.sin((Y-94)*.13))-1.5; m = (Y > 95) & (Y < 122); a.fill((q < 1) & (q >= 0) & m, INK, 0, 0); a.fill((q < 0) & m, CL, .6+.3*(np.sin(Y*1.4) > 0), 0)
for s in (-1, 1):
    for R_ in (52, 63, 74): d = np.abs(np.hypot(X-CX, Y-62)-R_)-1.1; w_ = np.abs(np.arctan2(Y-62, (X-CX)*s)) < .5-.06*(R_-52)/11; a.fill((d < 1.1) & (d >= 0) & w_, INK, 0, 0); a.fill((d < 0) & w_, GOLD, 1, 0)
a.light(-.24*sm(.75, 1.2, np.hypot((X-CX)/165, (Y-60)/80)), True); a.out().convert('RGB').save('public/art/remind/bell.png', optimize=True)

# ───── the icon: first light, and the captain everybody starts with
def icon(N, spr):
    b = Art(64, 64, 7); x, y = b.x, b.y; an = np.arctan2(y-38, x-32); rr = np.hypot(x-32, y-38); b.fill(True, SKY, .92-rr/66+.13*(np.sin(an*16) > 0), .7); b.fill(y > 49, SEA, .5+.4*np.exp(-np.abs(x-32)/14)+.14*np.sin(y*1.6+x*.2), .7); b.fill((y > 47.8) & (y < 49), INK, 0, 0); im = b.out().convert('RGBA')
    d = json.load(open(spr)); g = Image.new('RGBA', (d['w']+2, d['h']+2)); 
    for rows in d['rows']:
        for j, row in enumerate(rows):
            for i, ch in enumerate(row):
                c = d['pal'].get(ch)
                if c: g.putpixel((i+1, j+1), tuple(hx(c[:7]))+(255,))
    al = np.array(g)[..., 3] > 0; out = grow(al) & ~al; arr = np.array(g); g = Image.fromarray(arr); k = max(1, int(54//g.height)); g = g.resize((g.width*k, g.height*k), 0); im.alpha_composite(g, ((64-g.width)//2, 57-g.height)); return im.convert('RGB')
i = icon(64, sys.argv[1]); i.resize((512, 512), 0).save('public/icons/icon-512.png', optimize=True); i.resize((192, 192), 0).save('public/icons/icon-192.png', optimize=True); i.resize((192, 192), 0).resize((180, 180), Image.LANCZOS).save('public/icons/apple-touch-icon.png', optimize=True)
# Android draws this one in plain white
b = Art(24, 24); x, y = b.x, b.y; q = np.minimum(np.maximum(np.abs(x-12)-np.where(y < 9, 4.4, 4.4+np.clip((y-9)/8, 0, 1)**2.4*5), np.maximum(3-y, y-17.5)), np.minimum(np.hypot(x-12, y-20)-2.2, np.hypot(x-12, y-3)-1.6)); m = np.zeros((24, 24, 4), np.uint8); m[q < 0] = 255; Image.fromarray(m).resize((96, 96), 0).save('public/icons/badge-96.png', optimize=True)
