"""Films film.ts through a lens (bloom, colour fringe, zoom blur). record.py sheet <out.png> <times> <columns> <scale> | record.py take <from frame> <to frame> <out.mp4>. FILM_ART is where art.py put its pictures."""
import sys,os,base64,threading,subprocess,time,http.server,numpy as np,cv2
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__)); R=os.path.abspath(HERE+'/../../..'); ART=os.environ['FILM_ART']; JS=ART+'/../film.js'
class Hd(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
    def translate_path(s,p): p=p.split('?')[0]; return ART+p[2:] if p.startswith('/f/') else R+'/public'+p
def post(jpg,l):
    a=cv2.imdecode(np.frombuffer(base64.b64decode(jpg.split(',')[1]),np.uint8),1); H,W=a.shape[:2]; cx,cy=l['zx']*2,l['zy']*2
    if l['zb']>.004:
        o=a.astype(np.uint16)*0+a; n=6
        for i in range(1,n): z=1+l['zb']*i/n; o+=cv2.warpAffine(a,np.float32([[z,0,cx*(1-z)],[0,z,cy*(1-z)]]),(W,H),borderMode=cv2.BORDER_REPLICATE)
        a=(o//n).astype(np.uint8)
    if l['ca']>.0012: b,g,r=cv2.split(a); f=lambda c,z:cv2.warpAffine(c,np.float32([[z,0,cx*(1-z)],[0,z,cy*(1-z)]]),(W,H),borderMode=cv2.BORDER_REPLICATE); a=cv2.merge([f(b,1+l['ca']),g,f(r,max(.9,1-l['ca']))])
    if l['bloom']>0: s=cv2.resize(a,(W//4,H//4),interpolation=cv2.INTER_AREA); s=cv2.subtract(s,(112,112,112,0)); s=cv2.addWeighted(cv2.GaussianBlur(s,(0,0),3),.5,cv2.GaussianBlur(s,(0,0),13),.66,0); a=cv2.add(a,cv2.convertScaleAbs(cv2.resize(s,(W,H)),alpha=.5*l['bloom']))
    a=cv2.multiply(a,VG,scale=1/255); a[:30]=0; a[-30:]=0; return a
yy,xx=np.mgrid[0:540,0:960]; v=np.clip(1.08-.36*(((xx-480)/560)**2+((yy-270)/330)**2),0,1); VG=np.dstack([(v*255).astype(np.uint8)]*3)
def open_():
    subprocess.run(['node','-e',f'require("{R}/node_modules/esbuild").buildSync({{entryPoints:["{HERE}/film.ts"],outfile:"{JS}",bundle:true,format:"iife",loader:{{".css":"empty"}},alias:{{"@":"{R}/src"}},define:{{"process.env.NODE_ENV":"\\"production\\"","process.env.NEXT_PUBLIC_TREASURE_UPDATE":"\\"on\\"","process.env":"{{}}"}},logLevel:"error"}})'],check=True)
    sv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Hd); threading.Thread(target=sv.serve_forever,daemon=True).start(); p=sync_playwright().start(); b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); g=b.new_page(viewport={'width':980,'height':560}); g.on('pageerror',lambda e:print('E',e)); u=f'http://127.0.0.1:{sv.server_address[1]}'
    g.route('**/x.html',lambda q:q.fulfill(body='<body>',content_type='text/html')); g.goto(u+'/x.html'); g.add_script_tag(path=JS); g.evaluate('ready'); return p,b,g
p,br,g=open_()
if sys.argv[1]=='sheet':
    I=[]
    for t in [float(x) for x in sys.argv[3].split(',')]: g.evaluate(f'shoot({max(0,t-1/60)})'); j,l=g.evaluate(f'shoot({t})'); im=post(j,l); cv2.putText(im,f'{t:.2f}',(8,24),0,.7,(0,255,0),2); I.append(im)
    n=int(sys.argv[4]); s=float(sys.argv[5]); I=[cv2.resize(i,None,fx=s,fy=s,interpolation=cv2.INTER_AREA) for i in I]
    while len(I)%n: I.append(I[0]*0)
    cv2.imwrite(sys.argv[2],np.vstack([np.hstack(I[i:i+n]) for i in range(0,len(I),n)]))
else:
    a,b=int(sys.argv[2]),int(sys.argv[3]); n=0; t0=time.time(); cv2.setNumThreads(1); ff=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','960x540','-r','60','-i','-','-vf','format=yuv420p','-c:v','libx264','-crf','8','-preset','veryfast','-threads','1',sys.argv[4]],stdin=subprocess.PIPE); g.evaluate(f'shoot({max(0,a/60-1/60)})')
    for i in range(a,b,6):
        for j,l in g.evaluate(f'[...Array({min(6,b-i)}).keys()].map(k=>shoot(({i}+k)/60))'): ff.stdin.write(post(j,l).tobytes()); n+=1
    ff.stdin.close(); ff.wait(); print(sys.argv[4],n,round(time.time()-t0),'s')
br.close(); p.stop()
