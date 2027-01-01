"""The Grand Corrida's picture in the lobby menu, beside the decks and the fruit tree. python3 scripts/art/corrida-menu.py"""
import os, sys, importlib.util; sys.path.insert(0, 'scripts/art'); from davy_kit import *
P = importlib.util.module_from_spec(sp := importlib.util.spec_from_file_location('tree', 'scripts/art/fruit-tree.py')); sp.loader.exec_module(P); curve = P.curve
def scene(name, W, H, zoom=1., off=0.):
    """`zoom` and `off` frame the same place for the long, low card of a wide screen."""
    global X, Y, a, n; a = Art(W, H, 31); a.x, a.y = a.x/zoom-off, a.y/zoom; X, Y, n = a.x, a.y, a.n; rng = np.random.default_rng(4); CX = 292
    INK = ramp('#0a0412')
    SKY = ramp('#12062e', '#260a4a', '#471264', '#7a1a68', '#b42c5c', '#e8553e', '#ff9440', '#ffd070', '#fff4c0'); WALL = ramp('#12061c', '#2a0e2c', '#481a38', '#6e2c40', '#984a46', '#c4745a', '#eca878', '#ffe0ac'); GLOW = ramp('#7a1c10', '#d8500c', '#ff9820', '#ffd858', '#fffbd0'); SAND = ramp('#1c0818', '#3c1224', '#682430', '#98403a', '#c86a48', '#f0a060', '#ffd898')
    GOLD = ramp('#2a0e06', '#5e260a', '#9c4c10', '#d88418', '#ffbe34', '#ffe478', '#fffbd8'); STEEL = ramp('#0a0c1e', '#1e2444', '#3c4a74', '#6a7ea8', '#a2b8d4', '#d8e8f4', '#ffffff'); RED = ramp('#26020e', '#580816', '#960e24', '#d8283a', '#ff5a54', '#ffa088', '#ffe4d0'); BONE = ramp('#2e1a20', '#6a4640', '#a87c62', '#dcb88c', '#f8e6bc', '#fffbee'); DARK = ramp('#06020c', '#140818', '#2a1026')
    BL = [ramp('#26020e', '#5e0818', '#a41230', '#e43848', '#ff8a80', '#ffe0d8'), ramp('#04102e', '#0a2a66', '#1854b0', '#3a8cf0', '#94ccff', '#eef8ff'), ramp('#021c18', '#06443a', '#0e7c60', '#28bc88', '#8cf0bc', '#eafff0'), ramp('#2a1002', '#6a3004', '#b46408', '#f4a81c', '#ffdc70', '#fffbe0')]
    # dusk, with the sun going down behind the wall
    r = np.hypot((X-CX)/1.25, Y-64); a.fill(True, SKY, .1+.74*np.exp(-(r/92)**1.5)+.16*sm(20, 92, Y)+(n.fbm(X*.012, Y*.085, 5)-.5)*.5)
    for i in range(int(90*W/424)): x, y = X.min()+rng.random()*np.ptp(X), rng.random()*60; a.fill((np.abs(X-x) < .6) & (np.abs(Y-y) < .6) & (a.T < .42), SKY, .8+.2*(i % 3 == 0), 0)
    ang = np.arctan2(Y-66, X-CX); a.light(.1*(np.sin(ang*17) > .1)*sm(150, 34, r)*sm(20, 46, r), Y < 92)
    sun = np.hypot(X-CX, Y-58)-45; a.fill(sun < 0, SKY, .96-.18*sm(-45, 0, sun)-.06*(np.sin(Y*1.1) > .5)*(Y > 62), .6)
    # the bowl: three rings of arches curving round, every one of them lit
    d = np.clip((X-CX)/250, -1.04, 1.04); rim = 73-66*d**2-1.5*np.abs(np.sin(X*.05)); base = 112+3*d**2; u = (X-CX)*(1+.1*np.minimum(1, ((X-CX)/300)**2))
    body = Y > rim; a.fill((Y > rim-1.6) & ~body, INK, 0, 0); v = (Y-rim)/(base-rim); a.fill(body, WALL, .5-.24*np.abs(d)-.2*v+(n.fbm(X*.2, Y*.3)-.5)*.3+.16*np.exp(-((X-CX)/80)**2), .9)
    for k in range(3):
        y0, y1 = k/3, (k+1)/3; w = (v-y0)/(y1-y0); m = (w >= 0) & (w < 1) & body; hh = (base-rim)/3; a.fill(m & (w < 2.2/hh), WALL, .86-.3*np.abs(d), .3); a.fill(m & (w > 1-1.1/hh), INK, 0, 0); per = 13.; q = ((u+k*6.5) % per)-per/2; yy = (w-.24)*hh; ht = hh*.76; rad = 3.5; top = np.hypot(q, yy-rad-1)-rad; side = np.maximum(np.abs(q)-rad, rad+1-yy); arch = np.minimum(top, np.maximum(side, yy-ht)); on = m & (arch < 0); idx = np.floor((u+k*6.5)/per); lit = (np.sin(idx*12.9+k*5)*43758 % 1) > .2
        a.fill(m & (arch < 1.2) & (arch >= 0), WALL, .72-.25*np.abs(d), .3); a.fill(on & lit, GLOW, .3+.55*np.clip(yy/ht, 0, 1)+.1*np.sin(q*2), .8); a.fill(on & ~lit, DARK, .5, .4); head = on & lit & (np.hypot(q-1.1*np.sin(idx*3), yy-ht*.72) < 1.5+.4*np.sin(idx)); a.fill(head | (on & lit & (np.abs(q-1.1*np.sin(idx*3)) < 1.9) & (yy > ht*.86)), DARK, .25, 0)
    for i in range(-22, 12): # flagpoles along the rim
        x = CX+i*31+6; t = 73-66*min(1.08, ((x-CX)/250)**2); col = BL[i % 4]
        if abs(x-CX) > 58: a.fill((np.abs(X-x) < .7) & (Y < t) & (Y > t-15), INK, 0, 0); f = poly(X, Y, [(x, t-15), (x+10, t-12.5+np.sin(i)), (x, t-9)]); a.fill((f < 1) & (f >= 0), INK, 0, 0); a.fill(f < 0, col, .62+.15*np.sin(X*.9+i), .3)
    # the sand
    fl = 110+4*np.minimum(1.4, ((X-CX)/210)**2)+1.3*np.sin(X*.05+1); a.fill((Y > fl-1.2) & (Y < fl), INK, 0, 0); a.fill(Y > fl, SAND, .44+.34*np.exp(-((X-CX)/92)**2)-.16*sm(0, 22, Y-fl)+(n.fbm(X*.07, Y*.5)-.5)*.5); a.fill((Y > fl) & (Y < fl+1.5), SAND, .92-.34*sm(60, 260, np.abs(X-CX)), 0)
    rr = np.hypot(X-CX, (Y-128)*4.2); a.light(.2*(np.abs(rr-118) < 3)*(Y > fl)+.16*(np.abs(rr-98) < 1.6)*(Y > fl))
    # four banners on a rope, one for each block
    rope = lambda x: 15+13*np.sin(np.pi*np.clip((x+8)/204, 0, 1))-60*np.clip((np.asarray(x)-172)/60, 0, 1)**1.3; a.fill((np.abs(Y-rope(X)) < 1.8) & (X < 240), INK, 0, 0); a.fill((np.abs(Y-rope(X)) < .9) & (X < 240), GOLD, .55+.3*np.sin(X*1.1+Y), 0)
    for i, (x, c) in enumerate(zip((27, 70, 113, 156), BL)):
        y = rope(np.array(float(x)))+1; sw = 1.6*np.sin((Y-y)*.1+i*1.7)*np.clip((Y-y)/40, 0, 1); xx = X-sw; b = poly(xx, Y, [(x-13.5, y), (x+13.5, y), (x+13.5, y+43), (x, y+54), (x-13.5, y+43)]); fold = .09*np.sin((xx-x)*.5+(Y-y)*.05+i)
        a.fill((b < 1.6) & (b >= 0), INK, 0, 0); a.fill(b < 0, GOLD, .62+fold, .4); a.fill(b < -1.6, c, .44+fold*1.3-.14*sm(0, 54, Y-y)-.06*(xx-x)/13, .7); a.fill((np.abs(b+3.4) < .5), c, .8, 0)
        a.relief(box(X, Y, x, y, 16, 1.8, 1), GOLD, 2, .55, .55, .45, INK); [a.relief(circ(X, Y, x+s*16.5, y, 2.6), GOLD, 2.4, .6, .5, .5, INK) for s in (-1, 1)]
        by = y+22 # a bull's head, in gold
        for s in (-1, 1): C = curve([(x+s*3.4+sw.mean()*0, by-2.5), (x+s*8.5, by-3.5), (x+s*9.6, by-9.5)], 26); hd = np.minimum.reduce([np.hypot(xx-p, Y-q)-2.1*(1-j/30) for j, (p, q) in enumerate(C)]); a.relief(hd, BONE, 2, .62, .5, .4, INK)
        a.relief(poly(xx, Y, [(x-4.6, by-5), (x+4.6, by-5), (x+5.6, by), (x+2.8, by+7.5), (x+2, by+10.4), (x-2, by+10.4), (x-2.8, by+7.5), (x-5.6, by)]), GOLD, 3, .56, .55, .45, INK); [a.fill(np.hypot(xx-x-s*2.6, (Y-by-.6)*1.3) < 1.1, INK, 0, 0) for s in (-1, 1)]; [a.fill(np.hypot(xx-x-s*1, Y-by-8.4) < .7, INK, 0, 0) for s in (-1, 1)]
    # two braziers
    def flame(x, y, w, h, sd):
        t = np.clip((y-Y)/h, 0, 1); mid = x+np.sin(t*5+sd)*w*.28*t+(n.fbm(X*.16+sd, Y*.1+sd)-.5)*w*1.1*t; wd = w*np.sin(np.minimum(1, (1-t)*1.25+.04)*np.pi*.6)**1.2; q = 1-np.abs(X-mid)/np.maximum(wd, .1)-.2*(n.at(X*.5+sd, Y*.35) < .3)*t; m = (q > 0) & (Y < y) & (Y > y-h); a.fill(grow(m) & ~m, RED, .3, 0); a.fill(m, GLOW, .12+.95*np.clip(q, 0, 1)*(1-.45*t)+.1*(1-t), .6)
    for x, s in ((206, 1), (380, -1)):
        a.fill(np.hypot((X-x)/19, (Y-121.5)/3.6) < 1, SAND, .1, .5)
        g = np.hypot(X-x, (Y-74)*1.05); a.light(.26*sm(46, 4, g)); flame(x, 88, 11, 42, x); flame(x-5, 88, 5.5, 23, x+3); flame(x+6, 88, 5.5, 27, x+7)
        for l in (-1, 1): a.relief(seg(X, Y, x+l*5, 94, x+l*11, 121, 1.8, 1.4), GOLD, 1.8, .46, .5, .4, INK)
        a.relief(seg(X, Y, x, 94, x, 119, 1.8), GOLD, 1.8, .5, .5, .4, INK); a.relief(np.maximum(np.hypot((X-x)/1.5, Y-85)-10, 86-Y), GOLD, 5, .46, .6, .5, INK); a.relief(box(X, Y, x, 87, 17, 2.3, 1.4), GOLD, 2.3, .6, .5, .5, INK); [a.fill(np.hypot(X-x-k*8, Y-91.5) < 1.5, RED, .7, 0) for k in (-1, 0, 1)]
    # two swords, crossed behind the helmet
    def sword(x0, y0, x1, y1):
        dx, dy = x1-x0, y1-y0; L = np.hypot(dx, dy); ux, uy = dx/L, dy/L; s = (X-x0)*ux+(Y-y0)*uy; t = -(X-x0)*uy+(Y-y0)*ux; w = 5.2-.9*np.sin(np.clip(s/L, 0, 1)*np.pi)-4.9*sm(L-17, L, s); bl = np.maximum(np.abs(t)-w, np.maximum(24-s, s-L)); a.fill((bl < 1.5) & (bl >= 0), INK, 0, 0); a.fill(bl < 0, STEEL, np.where(t < 0, .88, .46)+.1*np.sin(s*.35)*(np.abs(t) < 3)+(n.at(s*.3, t*.3)-.5)*.1, .5); a.fill((bl < 0) & (np.abs(t) < .7), STEEL, .25, 0); a.fill((bl < 0) & (np.abs(bl) < 1.1) & (t < 0), STEEL, 1, 0)
        a.relief(seg(X, Y, x0+ux*5, y0+uy*5, x0+ux*20, y0+uy*20, 2.9), RED, 2.9, .4, .6, .3, INK); [a.fill((np.abs(s-k) < .7) & (np.abs(t) < 3), GOLD, .7, 0) for k in (8, 12, 16)]; gx, gy = x0+ux*22, y0+uy*22; a.relief(seg(X, Y, gx-uy*10, gy+ux*10, gx+uy*10, gy-ux*10, 2.9), GOLD, 2.9, .56, .55, .5, INK); a.relief(circ(X, Y, x0+ux*1.5, y0+uy*1.5, 4.5), GOLD, 4, .56, .55, .5, INK); a.fill(np.hypot(X-x0-ux*1.5, Y-y0-uy*1.5) < 1.7, RED, .72, 0)
    sword(CX-69, 114, CX+63, 8); sword(CX+69, 114, CX-63, 8)
    # the helmet: crest, horns, bowl, brow, mask
    cy = 66
    for i in range(-13, 14):
        an = -np.pi/2+i*.094; R0, R1 = 22, 55-abs(i)*.62+2.4*np.sin(i*2.3); ex, ey = CX+np.cos(an)*R1*.94, cy-3+np.sin(an)*R1; a.relief(seg(X, Y, CX+np.cos(an)*R0, cy-3+np.sin(an)*R0, ex, ey, 3.3, 1.9), RED, 2.6, .52-.2*abs(i)/13+.09*(i % 2), .55, .3, INK if i in (-13, 13) else None, .1)
    cr = np.hypot(X-CX, Y-cy+3); arc = np.abs(np.arctan2(X-CX, -(Y-cy+3))) < 1.3; a.fill(arc & (np.abs(cr-35) < 2.3), INK, 0, 0); a.fill(arc & (np.abs(cr-35) < 1.3), GOLD, .68+.2*np.sin(np.arctan2(Y-cy, X-CX)*30), .3)
    for s in (-1, 1):
        C = curve([(CX+s*25, cy-5), (CX+s*42, cy-3), (CX+s*56, cy-14), (CX+s*58, cy-34), (CX+s*50, cy-48)], 90); D = np.stack([np.hypot(X-p, Y-q)-(8.6*(1-(j/92)**1.25)+.5) for j, (p, q) in enumerate(C)]); h = D.min(0); k = D.argmin(0); a.relief(h, BONE, 7, .56, .6, .4, INK, .12); a.light(-.17*(np.sin(k*.5) > .62), (h < -.6) & (k < 66)); a.light(-.3*sm(64, 90, k), h < 0); a.relief(np.maximum(h-1.3, np.abs(k-8.)-5), GOLD, 3, .56, .55, .5, INK)
    dome = np.maximum(np.hypot((X-CX)*1.0, (Y-cy)*1.06)-29, Y-cy-4); a.relief(dome, STEEL, 15, .46, .62, .45, INK, .1); [a.fill((np.abs(np.hypot((X-CX)*c, 0)-np.sqrt(np.clip(29**2-((Y-cy)*1.06)**2, 0, None))) < 1.1) & (dome < -1), GOLD, .7-.1*c, .3) for c in (1.7, 3.4)]; a.relief(np.maximum(np.abs(X-CX)-3.4, dome), GOLD, 3, .56, .55, .5, INK)
    for s in (-1, 1): # cheek guards
        g = poly(X, Y, [(CX+s*29, cy), (CX+s*30, cy+18), (CX+s*25, cy+36), (CX+s*12, cy+49), (CX+s*3.4, cy+50), (CX+s*3.4, cy+22), (CX+s*9, cy+12), (CX+s*10, cy)]); a.relief(g, GOLD, 7, .48, .6, .5, INK, .1); a.fill((np.abs(g+4.4) < .6), GOLD, .22, 0); [a.relief(circ(X, Y, CX+s*px, cy+py, 1.5), STEEL, 1.5, .7, .5, .5, INK) for px, py in ((25, 12), (24.5, 24), (19, 35))]; P.swirl(a, CX+s*16, cy+30, 6, GOLD, .94, .3, 1.5, s)
    slit = np.minimum(np.maximum(np.abs(X-CX)-22, np.abs(Y-cy-13-.16*np.abs(X-CX)*-1)-5.4), np.maximum(np.abs(X-CX)-3, np.maximum(cy+10-Y, Y-cy-47))); a.fill(slit < 1.2, INK, 0, 0); a.fill(slit < 0, DARK, .1+.2*(Y-cy)/40, .3)
    for s in (-1, 1): e = poly(X, Y, [(CX+s*6.5, cy+13.4), (CX+s*18.5, cy+6.6), (CX+s*17.4, cy+12.6), (CX+s*8.5, cy+15.6)]); a.light(.3*sm(9, 0, e), slit < 0); a.fill(e < .8, RED, .6, 0); a.fill(e < -.4, GLOW, .98-.1*np.abs(X-CX-s*12)/6, .2)
    a.relief(poly(X, Y, [(CX-3.2, cy+2), (CX+3.2, cy+2), (CX+4, cy+22), (CX, cy+27), (CX-4, cy+22)]), GOLD, 3, .6, .55, .5, INK)
    bw = np.maximum(np.abs(X-CX)-33, np.abs(Y-cy-2+.006*(X-CX)**2)-4.2); a.relief(bw, GOLD, 4, .56, .6, .5, INK); [a.relief(circ(X, Y, CX+k*9.5, cy+2-.006*(k*9.5)**2, 1.6), STEEL, 1.6, .7, .5, .5, INK) for k in (-3, -2, 2, 3)]; a.relief(np.abs(X-CX)*1.1+np.abs(Y-cy-1)-9, GOLD, 4, .56, .55, .5, INK); a.relief(np.abs(X-CX)*1.1+np.abs(Y-cy-1)-6, RED, 4, .58, .6, .6, INK)
    # its foot in the sand, its shadow, and sparks over everything
    f2 = 115+1.6*np.sin(X*.21)+.8*np.sin(X*.5); m = (Y > f2) & (np.abs(X-CX) < 86); a.fill(m & (Y < f2+1.3), SAND, .96, 0); a.fill(m & (Y >= f2+1.3), SAND, .62-.3*sm(0, 16, Y-f2)-.1*np.exp(-((X-CX)/40)**2)+(n.fbm(X*.09, Y*.5)-.5)*.46)
    for i in range(70): x, y = 180+rng.random()*240, 4+rng.random()*104; z = .6+.5*(i % 4 == 0); a.fill((np.abs(X-x) < z) & (np.abs(Y-y) < z) & (a.T < .8), GLOW, .5+.5*rng.random(), 0)
    a.light(-.3*sm(190, 20, X)*sm(76, 112, Y)); a.light(-.13*sm(390, 430, X)); im = a.out().convert('RGB'); os.makedirs('public/art/corrida', exist_ok=True); im.save(f'public/art/corrida/{name}.png'); im.resize((W*3, H*3), 0).save(f'/tmp/mv/corrida-{name}.png')
scene('menu', 424, 96, .72, 108); scene('menu-wide', 760, 74, .56, 658)
