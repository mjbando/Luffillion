"""The Hall of Champions: one painted room, lit in each tournament's own colours. python3 scripts/art/hall.py
Three plinths under a great window. The captains themselves are put on the plinths by the page."""
import sys; sys.path.insert(0, 'scripts/art'); from davy_kit import *
W, H, CX, FL = 336, 208, 168, 158; INK = ramp('#05030d')
GOLD = ramp('#2a0e10', '#6a300e', '#b06812', '#f0a828', '#ffdc68', '#fff6c0'); FIRE = ramp('#8c1a10', '#e0480e', '#ff8a1c', '#ffc840', '#fff2a0', '#fffff4')
STONE = ramp('#0a0718', '#17102c', '#261b42', '#3c2b5a', '#5a4374', '#846690', '#b894ac', '#ecc8c4'); MARB = ramp('#2a2238', '#4c4260', '#7c7090', '#aca0b8', '#d8cede', '#f6f0f4', '#ffffff')
CLOTH = {'r': ramp('#300414', '#700c24', '#b81c34', '#f04a50', '#ff9a90'), 'b': ramp('#06123c', '#0e2c7c', '#1c58c8', '#4c98ff', '#b0dcff'), 'g': ramp('#02201c', '#08503c', '#12906a', '#34d098', '#a8ffd8'), 'y': ramp('#3a1604', '#84420a', '#d08418', '#ffc038', '#ffeca0')}
NUM = {1: ['..##..', '.###..', '####..', '..##..', '..##..', '..##..', '..##..', '######'], 2: ['.####.', '##..##', '....##', '...##.', '..##..', '.##...', '##....', '######'], 3: ['#####.', '....##', '....##', '.####.', '....##', '....##', '....##', '#####.']}
def digit(k, cx, cy):
    m = np.zeros((H, W), bool); x0, y0 = int(round(cx))-3, int(round(cy))-4
    for j, r in enumerate(NUM[k]):
        for i, c in enumerate(r): m[y0+j, x0+i] = c == '#'
    return m
def paint(name, glass, beam, banners, seed):
    a = Art(W, H, seed); X, Y, n = a.x, a.y, a.n; rng = np.random.default_rng(seed)
    def solid(q, r, t, d=.4): a.fill((q < 1.3) & (q >= 0), INK, 0, 0); a.fill(q < 0, r, t, d)
    BEAM = ramp(*beam)
    # ───── the wall: big dressed blocks, darker towards the corners
    row = np.floor(Y/16); joint = ((Y % 16) < 1) | (((X+(row % 2)*18) % 36) < 1); d = np.hypot((X-CX)/150, (Y-70)/110)
    a.fill(True, STONE, .52-.34*d+(n.fbm(X*.06, Y*.06)-.5)*.2-.12*joint+.05*(((Y-1) % 16) < 1), .7)
    # a carved gold frieze along the top
    a.relief(np.maximum(Y-13, -99), STONE, 5, .42, .5, .2, INK); a.fill((Y > 4) & (Y < 9) & (np.abs(((X-CX+6) % 12)-6)+np.abs(Y-6.5)*1.6 < 4.2), GOLD, .68, .2); a.fill((Y > 11) & (Y < 13), GOLD, .6, .2)
    # ───── two side niches, each with a long banner
    for sx, cols in ((-1, banners[:2]), (1, banners[2:])):
        for j, c in enumerate(cols):
            x = CX+sx*(76+j*38) if sx > 0 else CX-(114-j*38); ar = np.maximum(np.where(Y < 52, np.hypot(X-x, Y-52)-14, np.abs(X-x)-14), Y-132)
            a.fill((ar < 5) & (ar >= 1.3), STONE, .7-.02*(X-x), .3); solid(ar, STONE, .1+.1*sm(30, 130, Y))
            q = X-x-.7*np.sin(Y*.1+x); b = np.maximum(np.abs(q)-10, np.maximum(44-Y, Y-(112+np.abs(q)*.0)-(10-np.abs(q))*.9)); solid(b, GOLD, .7-.02*q, .2); a.fill(b < -1.6, CLOTH[c], .54+.2*np.sin(q*.6+.6)-.2*sm(50, 118, Y), .5)
            em = np.minimum(np.hypot(q, Y-72)-3.2, np.maximum(np.abs(q)*.55+np.abs(Y-72)*.55-4.6+1.9*np.minimum(np.abs(q), np.abs(Y-72))/2, -99)); em = np.minimum(em, np.minimum(np.abs(q)*2.6+np.abs(Y-72)*.62, np.abs(q)*.95+np.abs(Y-72)*2.6)-7); a.fill((em < 1.4) & (em >= 0) & (b < -2), CLOTH[c], .08, 0); a.fill((em < 0) & (b < -2.4), GOLD, .84-.03*q, .2); a.relief(np.maximum(np.abs(X-x)-12.5, np.abs(Y-43)-1.9), GOLD, 2, .66, .5, .5, INK)
    # ───── the great window: a sun of coloured glass
    wy, R = 74, 50; win = np.maximum(np.where(Y < wy, np.hypot(X-CX, Y-wy)-R, np.abs(X-CX)-R), Y-150)
    a.light(.3*np.exp(-np.maximum(win, 0)/20)); a.fill((win < 9) & (win >= 1.3), STONE, .8-.006*(X-CX)*.9-.002*(Y-20)+.1*((np.floor(np.arctan2(wy-Y, X-CX)*5.5) % 2) < 1)*(Y < wy), .35); a.fill((win < 10.3) & (win >= 9), INK, 0, 0); a.fill((win < 3) & (win >= 0), GOLD, .7-.01*(X-CX), .2); a.fill((win < 0) & (win > -1.3), INK, 0, 0)
    G = [ramp(*g) for g in glass]; r = np.hypot(X-CX, Y-wy); ang = np.arctan2(Y-wy, X-CX); inside = win < -1.3
    seg_ = np.floor((ang/np.pi+1)*8+.5) % 2; bandr = np.digitize(r, [13, 27, 40]); lead = np.zeros(X.shape, bool)
    for i in range(3): a.fill(inside & (bandr == i+1) & (seg_ == 0), G[(i+1) % len(G)], .74-.004*r+(n.fbm(X*.14, Y*.14)-.5)*.3, .6); a.fill(inside & (bandr == i+1) & (seg_ == 1), G[(i+2) % len(G)], .6-.004*r+(n.fbm(X*.14+9, Y*.14)-.5)*.3, .6)
    a.fill(inside & (Y > wy) & (r > 40), G[1], .52-.005*(Y-wy)+.12*((np.floor((X-CX)/12.5) % 2) == 0)+(n.fbm(X*.14, Y*.14)-.5)*.3, .6); a.fill(inside & (r < 13), GOLD, .98-.02*r, .3)
    sp = np.abs(((ang/np.pi+1)*8+.5) % 1-.5); lead |= (sp > .5-.9/np.maximum(r, 4)*1.25) & (r > 13) & ((Y < wy) | (r < 40)); lead |= (np.abs(r-13) < .8) | (np.abs(r-27) < .8) | ((np.abs(r-40) < .9)); lead |= (Y > wy) & (r > 40) & ((np.abs(((X-CX+6.2) % 12.5)-6.2) > 5.7) | (np.abs((Y % 19)-9) > 8.7)); a.fill(inside & lead, INK, 0, 0)
    # a crown at its heart
    cr = np.minimum(np.maximum(np.abs(X-CX)-7, np.abs(Y-wy-4)-1.8), np.maximum(poly(X, Y, [(CX-7, wy+3), (CX-8, wy-6), (CX-3.6, wy-1), (CX, wy-8), (CX+3.6, wy-1), (CX+8, wy-6), (CX+7, wy+3)]), -99)); a.fill((cr < 1.2) & (cr >= 0), INK, 0, 0); a.fill(cr < 0, CLOTH['r'], .62-.03*(X-CX), .2)
    # ───── light falling from it
    for k, (x0, w, am) in enumerate(((-34, 9, .1), (-8, 15, .15), (24, 10, .11))): c = CX+x0+(Y-30)*(x0*.011); a.light(am*sm(w+(Y-30)*.09, 0, np.abs(X-c))*sm(30, 90, Y))
    # ───── four fluted columns in front
    for x, w in ((14, 15), (W-14, 15)):
        q = (X-x)/w; cyl = np.sqrt(np.clip(1-q*q, 0, 1)); sh = np.maximum(np.abs(X-x)-w, np.maximum(24-Y, Y-FL-4)); fl = .12*np.sin(np.arcsin(np.clip(q, -1, 1))*9); solid(sh, MARB, .2+.46*cyl-.3*q*np.sign(x-CX)*-1*.9+fl-.16*sm(30, 160, Y), .5)
        for y0, y1, e in ((12, 18, 5), (19, 23, 2.5), (FL-7, FL-2, 3), (FL-1, FL+6, 6)): a.relief(np.maximum(np.abs(X-x)-w-e, np.maximum(y0-Y, Y-y1)), GOLD if y0 in (19, FL-7) else MARB, 2.4, .6, .5, .4, INK)
        for o in (-1, 1): a.relief(np.hypot(X-x-o*(w-1), Y-27)-5, GOLD, 4, .58, .6, .5, INK); a.fill(np.hypot(X-x-o*(w-1), Y-27) < 1.6, INK, 0, 0)
    # ───── a polished floor: squares running away to the window, holding its light
    dep = np.maximum(Y-FL, .01)/(H-FL); z = 1/(.16+dep*.84); u = (X-CX)*z*.055; v = z*3.1; chk = ((np.floor(u)+np.floor(v)) % 2); fl_ = Y > FL; a.fill(fl_, STONE, .26+.2*chk+.16*dep+(n.fbm(X*.05, Y*.3)-.5)*.14, .6); a.fill((Y > FL-1.3) & (Y <= FL), INK, 0, 0)
    gl = np.exp(-((X-CX)/(54+70*dep))**2)*(1-.45*dep); a.fill(fl_ & (gl > .12) & (np.abs((v*.5) % 1-.5) > .06), BEAM, .1+.5*gl+.07*chk+(n.fbm(X*.05, Y*.35)-.5)*.16, .9)
    # a runner of cloth up to the champion
    cw = 15+30*dep; cp = np.abs(X-CX)-cw; m = fl_ & (cp < 0); a.fill(fl_ & (cp < 1.3) & (cp >= 0), INK, 0, 0); a.fill(m, CLOTH['r'], .5+.12*np.exp(-((X-CX)/18)**2)-.1*((v*1.5 % 1) < .12)+(n.fbm(X*.3, Y*.3)-.5)*.14, .6); a.fill(m & (cp > -3.2-2*dep) & (cp < -1.2), GOLD, .72, .2)
    # ───── plinths: marble drums with a gold lip and the place on a shield
    for place, x, top, hw in ((2, CX-82, 138, 31), (3, CX+82, 143, 31), (1, CX, 122, 35)):
        bot = 190 if place == 1 else 186; a.light(-.26, fl_ & (np.hypot((X-x-3)/1.25, (Y-bot-1)*3) < hw+5) & (Y > bot-4))
        def drum(y0, y1, w, r_, t, dd=.45):
            q = (X-x)/w; cv = np.sqrt(np.clip(1-q*q, 0, 1))*3.4; s = np.maximum(np.abs(X-x)-w, np.maximum(y0-Y, Y-y1-cv)); solid(s, r_, t+.34*np.sqrt(np.clip(1-q*q, 0, 1))-.26*q, dd)
        drum(bot-9, bot, hw+5, MARB, .28); a.fill((np.abs(X-x) < hw+4) & (Y > bot-9) & (Y < bot-7.6), MARB, .95, 0); drum(top+6, bot-9, hw-2, MARB, .2+.1*(n.fbm(X*.07+x, Y*.16, 5) > .56)); a.light(-.1, (np.abs(X-x) < hw-2) & (Y > top+8) & (Y < top+14)); drum(top, top+6, hw+2, GOLD, .34, .3)
        el = np.hypot((X-x)/(hw+2), (Y-top)/4.2)-1; a.fill((el < .05) & (el >= 0), INK, 0, 0); a.fill(el < 0, MARB, .8-.0035*(X-x)-.1*(Y > top+1), .4); a.fill((el < -.1) & (el > -.2), GOLD, .7, 0)
        cy = (top+bot)/2+1; C = {1: GOLD, 2: ramp('#1c2238', '#4a5878', '#8c9cbc', '#c4d2e8', '#f4faff'), 3: ramp('#2c0f0a', '#6c2c18', '#b05c34', '#e49860', '#ffd8ac')}[place]; a.relief(np.hypot((X-x), (Y-cy))-11.5, C, 4, .56, .6, .5, INK); a.fill(np.hypot(X-x, Y-cy) < 8.2, INK, 0, 0); a.fill(np.hypot(X-x, Y-cy) < 7.4, CLOTH['r'] if place == 1 else STONE, .4, .3); w_ = digit(place, x, cy); a.fill(grow(w_), INK, 0, 0); a.fill(w_, C, .88, .1)
        for o in (-1, 1):
            for j in range(5): t = -1.1+j*.48; lx_, ly_ = x+o*(15+2.2*np.cos(t)), cy+13*np.sin(t); px, py = rot(X, Y, lx_, ly_, o*(t*.9+.5)); a.fill(np.hypot((px-lx_)/1.5, (py-ly_)/3.3) < 1, C, .78-.1*j*.5, .2)
    # ───── fire bowls between them
    for x in (CX-124, CX+124):
        a.relief(np.maximum(np.abs(X-x)-3-.9*np.abs(Y-164)*.12, np.maximum(146-Y, Y-180)), GOLD, 3, .5, .6, .3, INK); a.relief(np.maximum(np.abs(X-x)-10, np.abs(Y-181)-2.4), GOLD, 2.4, .6, .5, .4, INK); fh = np.maximum(0, 1-np.hypot((X-x-2*np.sin(Y*.22+x))/np.maximum(2+8*np.clip((Y-112)/26, 0, 1), .5), np.maximum(Y-138, 0)/5))*(Y > 112)*(Y < 144); mf = fh > .04; a.light(.32*np.exp(-(np.hypot(X-x, Y-130)/34)**2), ~mf); a.fill(grow(mf) & ~mf, INK, 0, 0); a.fill(mf, FIRE, .12+fh*1.05, .4); a.relief(np.maximum(np.hypot((X-x)/1.5, Y-139)-9.5, 141-Y), GOLD, 5, .56, .62, .5, INK); a.relief(np.maximum(np.abs(X-x)-15.5, np.abs(Y-141)-2), GOLD, 2, .68, .5, .6, INK)
    for i in range(40): x, y = CX+(rng.random()-.5)*130, 30+rng.random()*110; a.fill((np.abs(X-x) < .6) & (np.abs(Y-y) < .6), BEAM, .92 if i % 3 else .7, 0)
    a.light(-.22*sm(.72, 1.25, np.hypot((X-CX)/185, (Y-100)/130)), True); a.out().convert('RGB').save(f'public/art/hall/{name}.png', optimize=True)
paint('corrida', (('#5c1408', '#c04010', '#ff9c28', '#ffe07a'), ('#4c0618', '#a01430', '#ec3c48', '#ff9c8c'), ('#3c1060', '#7c2ca4', '#c060e0', '#f0b4ff')), ('#4a1410', '#a8401c', '#f08c34', '#ffd070', '#fff4c8'), 'rbgy', 4)
paint('dressrosa', (('#0a3c5c', '#1480ac', '#4cd0ec', '#c8fbff'), ('#0c1c64', '#2450c0', '#5c94ff', '#bcd8ff'), ('#5c3404', '#b87410', '#ffc83c', '#fff0a4')), ('#0c2a4c', '#1c5c94', '#4cacdc', '#a4e8f8', '#f0ffff'), 'byby', 9)
