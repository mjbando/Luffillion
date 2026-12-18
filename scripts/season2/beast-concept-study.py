from PIL import Image, ImageDraw, ImageFilter
from pathlib import Path
P=Path('.cache/season2-beast');P.mkdir(exist_ok=True)
INK='#0a131e'; DEEP='#2e3b46'; MID='#566a72'; HIL='#91a8a8'; PALE='#e2ece1'; WHITE='#fbfff5'; SHADE='#9db4b0'; GOLD='#f6ebcf'; ELECTRIC='#f5cf61'

def sprite(which):
 im=Image.new('RGBA',(96,96)); d=ImageDraw.Draw(im)
 def poly(points, fill, outline=INK, width=2):
  d.polygon(points,fill=fill); d.line(points+[points[0]],fill=outline,width=width,joint='curve')
 def line(points,color,width): d.line(points,fill=color,width=width,joint='curve')
 def stroke(points,fill,w): line(points,INK,w+4);line(points,fill,w)
 def ellipse(b,fill,outline=None,width=1): d.ellipse(b,fill=fill,outline=outline,width=width)
 # Composition coordinates. Each silhouette is a different pose, not palette swaps.
 if which==0:
  hip=(48,62); neck=(48,39); head=(48,29); lk=(37,74); lf=(27,84); rk=(59,74); rf=(69,84); le=(28,49); lh=(22,57); re=(68,49); rh=(74,57); tail=[(60,62),(77,65),(86,58),(85,49),(79,48),(76,52)]; label='guardian'
 elif which==1:
  hip=(41,69); neck=(50,51); head=(58,40); lk=(27,72); lf=(15,81); rk=(57,75); rf=(71,83); le=(28,57); lh=(15,70); re=(70,55); rh=(79,69); tail=[(30,68),(16,59),(12,46),(18,37),(26,40),(27,46)];label='crouch'
 else:
  hip=(48,61); neck=(47,40); head=(45,29); lk=(35,71); lf=(27,82); rk=(67,66); rf=(75,75); le=(25,48); lh=(18,59); re=(68,38); rh=(75,28);tail=[(57,62),(72,66),(82,62),(87,53),(84,46),(78,47)];label='storm'
 # prominent tail behind body, with edge highlights
 stroke(tail,DEEP,7); line(tail[1:-1],HIL,1)
 # cloud mantle, irregular layered lobes; separated from body
 cx,cy=neck
 for dx,dy,rx,ry in [(-17,-8,6,5),(-23,-4,5,7),(-24,4,5,6),(-18,8,6,4),(17,-8,6,5),(23,-4,5,7),(24,4,5,6),(18,8,6,4)]:
  ellipse((cx+dx-rx-1,cy+dy-ry-1,cx+dx+rx+1,cy+dy+ry+1),INK)
  ellipse((cx+dx-rx,cy+dy-ry,cx+dx+rx,cy+dy+ry),PALE)
  line([(cx+dx-2,cy+dy+2),(cx+dx-3,cy+dy),(cx+dx-1,cy+dy-2),(cx+dx+1,cy+dy-1)],SHADE,1)
 # legs, toes
 for knee,foot in [(lk,lf),(rk,rf)]:
  stroke([hip,knee,foot],DEEP,10); line([knee,(foot[0],foot[1]-2)],MID,3)
  ellipse((foot[0]-6,foot[1]-2,foot[0]+6,foot[1]+3),INK); ellipse((foot[0]-5,foot[1]-1,foot[0]+5,foot[1]+2),MID)
  for t in [-3,0,3]: line([(foot[0]+t,foot[1]+1),(foot[0]+t+1,foot[1]+2)],PALE,1)
 # torso and long arms
 for elbow,hand in [(le,lh),(re,rh)]:
  stroke([(cx+(-10 if elbow==le else 10),cy+3),elbow,hand],DEEP,9)
  line([elbow,(int((elbow[0]+hand[0])/2),int((elbow[1]+hand[1])/2))],MID,2)
  hx,hy=hand; ellipse((hx-6,hy-5,hx+6,hy+6),INK); ellipse((hx-5,hy-4,hx+5,hy+5),MID)
  for t in [-3,0,3]:
   line([(hx+t,hy),(hx+t,hy+3)],HIL,1); ellipse((hx+t,hy+3,hx+t+1,hy+4),PALE)
 # torso
 poly([(cx-11,cy-3),(cx+11,cy-3),(cx+13,cy+7),(hip[0]+10,hip[1]-3),(hip[0]-10,hip[1]-3),(cx-13,cy+7)],DEEP)
 line([(cx-9,cy+1),(cx-6,cy+11),(hip[0]-8,hip[1]-5)],MID,2);line([(cx+9,cy+1),(cx+6,cy+11),(hip[0]+7,hip[1]-5)],MID,2)
 # Offset shoulder muscle, ribs and abdominal texture.
 line([(cx-10,cy+3),(cx-5,cy+5),(cx-2,cy+3)],MID,2); line([(cx+10,cy+3),(cx+5,cy+5),(cx+2,cy+3)],MID,2)
 line([(cx-5,cy+15),(cx-3,cy+16)],HIL,1);line([(cx+3,cy+16),(cx+5,cy+15)],HIL,1)
 # X scar on chest: recognizable Luffy mark
 line([(cx-4,cy+4),(cx+4,cy+12)],GOLD,1);line([(cx+4,cy+4),(cx-4,cy+12)],GOLD,1)
 # shorts, cloth folds
 x,y=hip
 poly([(x-12,y-5),(x+11,y-5),(x+14,y+7),(x+5,y+11),(x,y+5),(x-5,y+11),(x-15,y+7)],PALE)
 line([(x-10,y-1),(x-8,y+7)],SHADE,2);line([(x+9,y-1),(x+10,y+7)],SHADE,2);line([(x-2,y+1),(x,y+5)],SHADE,1)
 # sash with a knot and trailing ends
 poly([(x-13,y-7),(x+12,y-7),(x+13,y-3),(x-13,y-3)],WHITE)
 line([(x-12,y-4),(x+10,y-4)],SHADE,1)
 poly([(x+10,y-7),(x+15,y-5),(x+14,y),(x+9,y-2)],GOLD)
 poly([(x+14,y-3),(x+22,y),(x+25,y+5),(x+15,y+3)],PALE)
 # head outline, fierce grin and fangs
 x,y=head
 ellipse((x-12,y-12,x+12,y+12),INK); ellipse((x-10,y-10,x+10,y+10),DEEP)
 # face highlights and eyes
 line([(x-9,y-4),(x-6,y-6),(x-2,y-5)],MID,2);line([(x+3,y-5),(x+7,y-6),(x+9,y-4)],MID,2)
 poly([(x-8,y-3),(x-3,y-2),(x-3,y),(x-7,y)],WHITE,INK,1); poly([(x+3,y-2),(x+8,y-3),(x+7,y),(x+3,y)],WHITE,INK,1)
 ellipse((x-6,y-2,x-5,y-1),INK);ellipse((x+5,y-2,x+6,y-1),INK)
 poly([(x-8,y+2),(x-5,y+7),(x,y+9),(x+5,y+7),(x+8,y+2),(x+5,y+4),(x,y+5),(x-5,y+4)],INK)
 for q in [-5,-2,1,4]: poly([(x+q,y+3),(x+q+2,y+3),(x+q+1,y+6)],WHITE,WHITE,1)
 # rising cloud hair with asymmetrical flame tips and shaded curls
 poly([(x-11,y-7),(x-15,y-11),(x-13,y-15),(x-10,y-14),(x-11,y-21),(x-6,y-18),(x-4,y-25),(x,y-20),(x+4,y-25),(x+7,y-18),(x+12,y-20),(x+12,y-14),(x+16,y-12),(x+12,y-7),(x+8,y-9),(x+5,y-6),(x+1,y-9),(x-3,y-6),(x-7,y-9)],PALE)
 line([(x-10,y-15),(x-8,y-18),(x-5,y-17),(x-4,y-14),(x-6,y-13),(x-8,y-14)],SHADE,1);line([(x-3,y-20),(x,y-21),(x+2,y-18),(x+1,y-16),(x-1,y-17)],SHADE,1);line([(x+5,y-16),(x+8,y-17),(x+10,y-15),(x+9,y-12),(x+7,y-12)],SHADE,1)
 line([(x-12,y-11),(x-10,y-8),(x-7,y-8)],WHITE,1); line([(x+1,y-11),(x+3,y-9),(x+5,y-9)],WHITE,1)
 # wrists clouds, dark spiral line for shape
 for hx,hy in [lh,rh]:
  ellipse((hx-7,hy-9,hx+7,hy-3),INK); ellipse((hx-6,hy-8,hx+6,hy-4),PALE)
  line([(hx-4,hy-6),(hx-1,hy-7),(hx+1,hy-5)],SHADE,1)
 # final variant weapon, kept separate so hand contact is visible
 if which==2:
  # bolt from raised right hand through sky, drawn before fist overlay
  poly([(rh[0]-1,rh[1]-2),(rh[0]+4,rh[1]-14),(rh[0]+1,rh[1]-14),(rh[0]+8,rh[1]-29),(rh[0]+7,rh[1]-16),(rh[0]+11,rh[1]-16),(rh[0]+2,rh[1]+1)],ELECTRIC,INK,1)
  ellipse((rh[0]-4,rh[1]-4,rh[0]+4,rh[1]+4),MID,INK,1)
  for t in [-2,0,2]: line([(rh[0]+t,rh[1]-1),(rh[0]+t,rh[1]+2)],PALE,1)
 # Tight, consistent padding: effects must not shrink the body. A thin cool
 # separation line keeps the dark form readable against the game's dark stage.
 alpha=im.getchannel('A'); ring=alpha.filter(ImageFilter.MaxFilter(3))
 edge=Image.new('RGBA', im.size, '#617e80'); edge.putalpha(ring.point(lambda p: int(p * .8)))
 im=Image.alpha_composite(edge, im)
 box=im.getbbox(); left,top,right,bottom=box; side=max(right-left,bottom-top)+4
 x0=(left+right-side)//2; y0=(top+bottom-side)//2
 im=im.crop((x0,y0,x0+side,y0+side)).resize((96,96),Image.Resampling.NEAREST)
 im.save(P/f'beast-{label}.png')
 im.resize((576,576),Image.Resampling.NEAREST).save(P/f'beast-{label}-zoom.png')
for n in range(3):sprite(n)

# The preview imports inline data; no draft image is placed in public/.
# Run from repository root with Pillow installed to regenerate it.
import base64
out = Path('src/app/preview-season2-beast/concept-data.ts')
with out.open('w', encoding='utf-8') as f:
 f.write('// Generated study sprites; not unlockable game characters.\nexport const BEAST_CONCEPTS = [\n')
 for name in ('guardian', 'crouch', 'storm'):
  data = base64.b64encode((P / f'beast-{name}.png').read_bytes()).decode('ascii')
  f.write(f'  {{ name: "{name}", src: "data:image/png;base64,{data}" }},\n')
 f.write('] as const;\n')
