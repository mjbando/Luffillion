"""The picture that comes with a link to the game, in three versions: before the tournament, during it, and the rest of the year.
Run `python3 scripts/art/corrida-menu.py share` first: it paints the arena at this shape."""
import base64, io, sys
from PIL import Image
from playwright.sync_api import sync_playwright
b64 = lambda p: base64.b64encode(open(p, 'rb').read()).decode()
def pic(im): b = io.BytesIO(); im.save(b, 'PNG'); return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
arena = pic(Image.open('/tmp/lu/share-bg.png')); dawn = pic(Image.open('public/art/ranks/won.png').convert('RGB').crop((0, 50, 480, 302)).resize((2400, 1260), 0).resize((1200, 630), Image.LANCZOS))
s = Image.open('public/art/s-beast-luffy-b03326cd.png'); hero = pic(s.crop((0, 0, 76, s.height)))
CSS = f"""@font-face{{font-family:P;src:url(data:font/woff2;base64,{b64('public/arena/fonts/pixelify-700.woff2')})}}@font-face{{font-family:V;src:url(data:font/woff2;base64,{b64('public/arena/fonts/vt323.woff2')})}}
*{{margin:0;box-sizing:border-box;font-variant-ligatures:none}}body{{width:1200px;height:630px;overflow:hidden;position:relative;background:#0c0820}}.bg{{position:absolute;inset:0;width:1200px;height:630px;image-rendering:pixelated}}
.vg{{position:absolute;inset:0;background:radial-gradient(120% 110% at 64% 62%,#0000 55%,#05030dbb)}}
.t{{position:absolute;font:700 100px/0.86 P;white-space:nowrap;letter-spacing:.01em}}.t span{{position:relative;display:block;color:#0000;background:linear-gradient(#fff8d8 12%,#ffe27a 38%,#ffb02e 60%,#d8641c 88%);background-clip:text;-webkit-background-clip:text}}
.t i{{position:absolute;inset:0;font-style:normal;color:#1a0718;-webkit-text-stroke:18px #1a0718;paint-order:stroke;text-shadow:0 8px 0 #1a0718,0 12px 0 #1a0718}}.t u{{position:absolute;inset:0;text-decoration:none;color:#7a2410;-webkit-text-stroke:4px #7a2410;text-shadow:0 5px 0 #7a2410}}
.b{{position:absolute;font:400 54px/1 V;letter-spacing:.04em;color:#ffefc4;white-space:nowrap}}.plate{{background:#12081cf2;border:4px solid #ffc94a;box-shadow:0 0 0 5px #12081c,0 0 0 8px #7a3a14;padding:13px 24px 15px}}.k{{color:#ffcf6a;letter-spacing:.16em;text-shadow:0 4px 0 #12081c,4px 0 0 #12081c,-4px 0 0 #12081c,0 -4px 0 #12081c}}"""
T = lambda s, x, y, size: f'<div class="t" style="left:{x}px;top:{y}px;font-size:{size}px"><i>{s}</i><u>{s}</u><span>{s}</span></div>'
def arena_page(when, hot): return f'<img class="bg" src="{arena}"><div class="vg"></div><div class="b k" style="left:62px;top:36px;font-size:42px">48-HOUR TOURNAMENT</div>{T("THE GRAND", 60, 86, 74)}{T("CORRIDA", 58, 152, 148)}<div class="b plate" style="left:62px;bottom:40px;font-size:47px;letter-spacing:.02em;{"background:#a3152c;color:#fff" if hot else ""}">{when}</div><div class="b k" style="right:50px;top:36px;font-size:42px;letter-spacing:.06em">LUFFILLION.COM</div>'
PAGES = {'soon': arena_page('OPENS SAT, JAN 2 &middot; 6 PM ET', False), 'live': arena_page('LIVE NOW', True),
 'home': f'<img class="bg" src="{dawn}"><img src="{hero}" style="position:absolute;left:50%;bottom:112px;height:304px;transform:translateX(-50%);image-rendering:pixelated;filter:drop-shadow(0 0 0 #000)"><div style="position:absolute;inset:0;display:grid;justify-items:center;align-content:start;padding-top:54px"><div style="position:relative" class="c">{T("LUFFILLION", 0, 0, 172).replace("position:absolute","")}</div></div><div class="b plate" style="left:50%;bottom:26px;transform:translateX(-50%);font-size:46px">ONE PIECE TRIVIA &middot; DAILY AND RANKED</div><style>.c .t{{position:relative;left:0!important;top:0!important}}</style>'}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome'); g = b.new_page(viewport={'width': 1200, 'height': 630})
    for k, h in PAGES.items():
        g.set_content(f'<style>{CSS}</style>{h}'); g.evaluate('document.fonts.ready'); g.wait_for_timeout(400); im = Image.open(io.BytesIO(g.screenshot())).convert('RGB'); im.save(f'public/art/share/{k}.jpg', quality=90, subsampling=0, optimize=True, progressive=True)
    b.close()
