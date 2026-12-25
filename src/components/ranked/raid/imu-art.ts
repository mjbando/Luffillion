/** Imu's own pixels, in parts so she can move: her celestial sprite, her demon form and her trident. */
const {min,max,sin,cos,PI,abs,floor}=Math,T=PI*2,clip=(x:number)=>max(0,min(1,x)),mix=(x:number,y:number,k:number)=>x+(y-x)*k
export const IMU={PW:120,PH:110,PX:60,PY:12,QW:280,QH:230,QX:140,QY:90}
/* ---------- the game's celestial Imu, same pixels, split into parts so she can move ---------- */
const ink='#100e21',silver='#a6b4ce',iceC='#e0ebf6',whiteC='#fffaf0',gold_='#efa93b',sun='#ffe488',wine='#591639',red='#af263e',ruby='#ec4151',rose='#ff8272',peach='#ffdbac',steel='#696883',umber='#6b332e'
let g: CanvasRenderingContext2D, X = 0, Y = 0, S = 1, wind = 0;
type Img = HTMLCanvasElement;
function b(c:string,x:number,y:number,w=1,h=1){g.fillStyle=c;g.fillRect(X+(S<0?-x-w+1:x),Y+y,w,h)}
function l(c:string,...v:number[]){for(let i=0;i<v.length-2;i+=2){const [x,y,a,d]=v.slice(i,i+4),m=max(1,abs(x-a),abs(y-d));for(let j=0;j<=m;j++)b(c,Math.round(x+(a-x)*j/m),Math.round(y+(d-y)*j/m))}}
function p_(c:string,...v:number[]){const ys=v.filter((_,i)=>i%2);v.push(v[0],v[1]);for(let y=min(...ys);y<=max(...ys);y++){const s:number[]=[];for(let i=0;i<v.length-2;i+=2){const a=v[i+1],d=v[i+3];if((a>y)!=(d>y))s.push(Math.round(v[i]+(v[i+2]-v[i])*(y-a)/(d-a)))}s.sort((a,b)=>a-b);for(let j=0;j<s.length;j+=2)b(c,s[j],y,s[j+1]-s[j]+1)}l(c,...v)}
function e(c:string,x:number,y:number,w:number,h=w){for(let j=-h;j<=h;j++){let r=Math.round(w*Math.sqrt(1-j*j/h/h));b(c,x-r,y+j,r*2+1)}}
function both(fn:(k:number)=>void){for(const k of [-1,1]){S=k;fn(k)}S=1}
function part(w:number,h:number,ox:number,oy:number,f:()=>void,edge=ink):Img{const c=document.createElement('canvas');c.width=w;c.height=h;g=c.getContext('2d',{willReadFrequently:true})!;X=ox;Y=oy;S=1;f();if(edge){const a=g.getImageData(0,0,w,h).data;g.globalCompositeOperation='destination-over';g.fillStyle=edge;for(let j=0;j<a.length;j+=4)if(a[j+3]>99)g.fillRect(j/4%w-1,floor(j/4/w)-1,3,3)}return c}
const PW=120,PH=110,PX=60,PY=12,black='#100d20',violet='#362349',pearl='#bfaede',plum='#493150'
const pt=(f:()=>void)=>part(PW,PH,PX,PY,f)
function wingPart(k:number){return pt(()=>{S=k
 for(let j=0;j<8;j++){let x=47-j*2,y=8+j*5;p_(ink,10,31,24,21+j*3,x,y,x-3,y+7,26,37+j*2,12,43);l(violet,16,37+j,29,28+j*3,x-2,y+4);l('#614276',x-8,y+6,x-2,y+2)}
 for(let j=0;j<6;j++){let x=46-j*2,y=9+j*5;l('#635783',x,y,x-3,y+6,x-9,y+10,x-14,y+11);l('#352847',x-2,y+4,x-8,y+7,x-13,y+8);let u=27-j,v=23+j*4;l('#594370',u-6,v+4,u,v+1,u+4,v-2,u+3,v+2,u-1,v+5)}})}
export const makeIM=()=>({
 corona:pt(()=>{for(let j=0;j<105;j++){let a=j/104*4.82-3.98;e(black,Math.round(cos(a)*23),24+Math.round(sin(a)*20),3)}}),
 wing:[wingPart(-1),wingPart(1)],
 cape:pt(()=>both(()=>{p_(wine,9,28,22,23,17,32,28,56,36,80,19,72);p_(red,12,28,20,25,16,32,28,61,17,51);b(wine,11,74,5,10);b(rose,12,76,2,7);b(ink,10,83,9,2);l('#994145',12,77,14,78,12,79,14,81)})),
 tail:pt(()=>p_(ink,10,58,33,56,38,48,38,42,34,46,36,34,43,44,40,43,40,51,35,58,14,61)),
 skirt:pt(()=>{p_(ink,-11,40,12,40,15,53,24,63,31,79,20,81,-8,78,-26,82,-31,77,-21,57);p_(gold_,-11,51,10,49,16,54,22,61,0,58,-18,55)
  for(let j=-2;j<=2;j++)l(whiteC,5*j,51,7*j,56,8*j,58)
  p_(gold_,-24,65,-13,61,13,65,21,63,26,68,12,70,-15,66,-25,69);p_(sun,-27,73,-19,70,4,74,23,71,28,77,5,78,-21,75,-29,78)
  for(const [x,y] of [[15,61],[-4,68],[-21,73]]){e(black,x,y,5,4);e(iceC,x,y,4,3);b(whiteC,x-2,y+1,5,4);b(ink,x-2,y,2,2);b(ink,x+1,y,2,2);b(ink,x,y+3);for(const k of [-1,1]){l(silver,x+k*3,y-2,x+k*6,y-3,x+k*7,y,x+k*5,y+2);b(whiteC,x+k*6,y-2);b(ink,x+k*2,y-1,1,2)}b(ink,x,y+1);b(steel,x-1,y+3);b(steel,x+1,y+3)}}),
 torso:pt(()=>{p_(wine,-12,29,10,28,10,44,-11,44);p_('#cb4a62',-10,32,8,30,7,42,-8,42);b('#62332d',-11,43,23,6);b(peach,-11,43,22,2);e(sun,0,46,3);e(black,0,46,2);b('#ffdb97',-3,32,2);b(whiteC,-2,34);b(sun,-2,37,2);for(let j=0;j<7;j++){let x=j*3-9;b(sun,x,44);b(whiteC,x,47)}e(umber,0,46,3);e(sun,0,46,2);e(ink,0,46,1)}),
 arm:[-1,1].map(k=>pt(()=>{S=k;p_(wine,8,31,14,32,19,44,21,52,18,54,12,46,9,42);p_('#cc586a',10,32,14,34,18,43,16,46,12,41);for(let j=0;j<4;j++){b(whiteC,11+j*2,34+j*3);b(whiteC,13+j,38+j*2);b(peach,2+j%2*4+8,33+j*2)}l(black,14,46,20,43,18,46)})),
 cuff:pt(()=>both(()=>{e(pearl,9,48,4);e(black,9,48,2)})),
 scythe:pt(()=>{l(silver,-17,47,-35,71);l(whiteC,-16,47,-34,71);p_(ink,-33,67,-38,68,-38,74,-43,73,-43,78,-48,77,-45,83,-37,83,-31,77);l(iceC,-47,79,-44,82,-38,82,-33,78,-32,72);l(whiteC,-34,68,-20,50)}),
 head:[-1,0,1].map(w=>pt(()=>{wind=w;e(pearl,0,24,10,10);e('#983044',-1,25,7,7);e('#d85b68',-2,25,5,6);b(black,-7,24,6,2);b(whiteC,-6,25,4);b('#fb1832',-4,25);b(wine,-3,29,4)
  both(k=>{p_(pearl,6,17,11,19,10,27,15,34,12,33,15+wind,42,11,40,8,34,5,33,7,29,5,24);p_(whiteC,6,17,10,20,9,27,13,32,10,31,13+wind,39,9,35,6,31,8,27,5,23);p_(black,4,18,8,9,7,13,10,17,7,22);l(plum,6,18,8,15,8,19)})
  p_(whiteC,-6,20,-2,15,4,16,9,25,4,23,8,30,3,28,-1,22,-5,23);p_(pearl,-9,24,-7,32,-2,35,0,40,5+wind,44,0,43,-5,40,-7,35,-10,31);l(whiteC,-9,26,-8,31,-3,35,-2,39,3+wind,43)
  both(k=>{p_(ink,6,20,9,16,8,10,11,16,9,21);l('#75496f',8,18,10,16,8,12);l(whiteC,6,29,8,32,7,35,9,38,12,39)})
  l(ink,-7,23,-2,24,-4,26,-7,25);b(whiteC,-6,24,3);b(red,-5,24,1,2);b(rose,-4,24);l('#762239',-4,28,-1,28);l(pearl,-2,18,0,22,4,25,3,23)
  for(let k=0;k<3;k++){let x=12+k*2-4,y=24+k*3;l('#9182ac',x,y,x+3,y+3,x+3+wind,y+6);l(iceC,x,y-1,x+3,y+2,x+3+wind,y+5)}
  l(wine,-4,28,0,28);l('#ff948d',-3,29,-1,29);l('#dcdaf9',-4,19,-1,21,0,23)}))})
/* Trident she calls down: original weapon, same pixel size as the character */
export const makeTRI=()=>part(40,128,20,6,()=>{both(()=>{p_('#1b1830',2,27,9,24,12,14,10,2,14,8,16,17,12,28,5,32,2,32);l('#5d5a86',11,5,14,15,11,25,5,29);l('#cfe9ff',11,4,14,12);p_('#7d1a33',4,33,8,37,3,41)})
 p_('#1b1830',-2,28,-3,10,0,0,3,10,2,28);l('#cfe9ff',-1,24,-1,9,0,2);l('#5d5a86',1,24,1,10);b('#221d3c',-2,28,5,88);b('#6e6a9c',-1,30,1,84);b('#aeb4e0',-1,44,1,8);b('#aeb4e0',-1,74,1,14);for(let j=0;j<4;j++)b('#7d1a33',-2,52+j*16,5,2);e('#7d1a33',0,33,3);e('#ff3b5c',0,33,2);b('#ffd0d6',-1,32);p_('#1b1830',-3,114,3,114,0,121)},'#07060f')
export function tone(img:Img,ramp:number[][],amt=1):Img{const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const a=c.getContext('2d')!;a.drawImage(img,0,0);const d=a.getImageData(0,0,c.width,c.height);for(let i=0;i<d.data.length;i+=4){if(!d.data[i+3])continue;const L=(d.data[i]*.35+d.data[i+1]*.5+d.data[i+2]*.15)/255,k=min(ramp.length-1.001,L**.8*(ramp.length-1)),j=floor(k),f=k-j;for(let n=0;n<3;n++)d.data[i+n]=mix(d.data[i+n],mix(ramp[j][n],ramp[j+1][n],f),amt)}a.putImageData(d,0,0);return c}
export const solid=(img:Img,col:string):Img=>{const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const a=c.getContext('2d')!;a.drawImage(img,0,0);a.globalCompositeOperation='source-in';a.fillStyle=col;a.fillRect(0,0,c.width,c.height);return c}
/* ---------- her own demon form: her sprite underneath, new horns, wings, claws and halo on top ---------- */
const QW=280,QH=230,QX=140,QY=90,qt=(f:()=>void)=>part(QW,QH,QX,QY,f,'#06020a')
const NIGHT=[[8,3,12],[30,7,26],[78,10,36],[176,24,48],[255,96,52],[255,214,130]]
const D_=(img:Img)=>g.drawImage(img,QX-PX,QY-PY)
function dEye(x:number,y:number,r:number,c1='#ff2446'){p_('#06020a',x-r-2,y,x-1,y-r,x+1,y-r,x+r+2,y,x+1,y+r,x-1,y+r);p_('#fff0dc',x-r-1,y,x,y-r+1,x+r+1,y,x,y+r-1);e(c1,x,y,max(1,r-1));b('#ffd27a',x-1,y-1);b('#06020a',x,y-max(1,r-2),1,max(1,r-2)*2+1)}
const dWingC:Record<number,Img>={}
export function dWing(q:number){const key=Math.round(clip(q)*16);return dWingC[key]??=qt(()=>{const u=key/16,P=(x0:number,y0:number,x1:number,y1:number):number[]=>[Math.round(mix(x0,x1,u)),Math.round(mix(y0,y1,u))],E=P(20,4,54,-34),t=P(26,-26,122,-70),f=[P(40,34,132,-20),P(38,56,116,18),P(32,74,92,48),P(22,82,62,66)],m=(a:number[],b:number[],k:number):number[]=>[Math.round((a[0]+b[0])/2-k),Math.round((a[1]+b[1])/2-k*.9)],cs=[m(t,f[0],9*u+3),m(f[0],f[1],8*u+2),m(f[1],f[2],7*u+2),m(f[2],f[3],6*u+1)],o=(v:number[],k:number)=>v.map(n=>Math.round(n-k))
 S=1
 p_('#1a0820',10,28,...E,...t,...cs[0],...f[0],...cs[1],...f[1],...cs[2],...f[2],...cs[3],...f[3],10,56)
 p_('#290826',12,30,...E,...o(cs[0],5),...o(f[0],7),...o(cs[1],4),...o(f[1],7),...o(cs[2],4),...o(f[2],6),14,54)
 p_('#4d0d36',14,32,...E,...o(cs[1],14*u+4),...o(cs[2],10*u+3),16,50)
 for(const v of f){l('#0d0312',...E,...v);l('#d02a55',E[0]+1,E[1]+1,Math.round(mix(E[0],v[0],.7)),Math.round(mix(E[1],v[1],.7)))}
 for(let w=0;w<4;w++){l(w<1?'#ff6a72':'#24091e',10,26+w,E[0],E[1]+w);l(w<1?'#ff6a72':'#24091e',E[0],E[1]+w,t[0],t[1]+w)}
 if(u>.35)for(let i=0;i<3;i++){const a=mix(E[0],(f[i][0]+f[i+1][0])/2,.62),d=mix(E[1],(f[i][1]+f[i+1][1])/2,.62);dEye(Math.round(a),Math.round(d),u>.7?4-Number(i>1):3)}
 for(const v of [E,t,...f.slice(0,3)]){p_('#efa93b',v[0]-1,v[1]+1,v[0]+3,v[1]-9,v[0]+4,v[1]+2);l('#ffe488',v[0]+1,v[1],v[0]+3,v[1]-7)}})}
export const makeDI=(IM:ReturnType<typeof makeIM>)=>({
 halo:qt(()=>{const cy=16;for(let j=0;j<26;j++){const a=j/26*T-PI/2,L=j%2?44:j%4?54:62,w=.055;p_('#12061a',Math.round(cos(a-w)*37),cy+Math.round(sin(a-w)*37),Math.round(cos(a)*L),cy+Math.round(sin(a)*L),Math.round(cos(a+w)*37),cy+Math.round(sin(a+w)*37));if(!(j%2))l('#efa93b',Math.round(cos(a)*41),cy+Math.round(sin(a)*41),Math.round(cos(a)*(L-3)),cy+Math.round(sin(a)*(L-3)))}
  for(let j=0;j<220;j++){const a=j/220*T;e('#12061a',Math.round(cos(a)*35),cy+Math.round(sin(a)*35),4)}for(let j=0;j<260;j++){const a=j/260*T;b('#7a1038',Math.round(cos(a)*31),cy+Math.round(sin(a)*31));b('#efa93b',Math.round(cos(a)*39),cy+Math.round(sin(a)*39))}}),
 tail:[0,1,2,3].map(k=>qt(()=>{const w=[0,3,4,1][k];both(s=>{const q=[[8,66],[30,86+w],[52,82],[66,62-w],[60,44],[72,30+w]];for(let j=0;j<5;j++)for(let i=0;i<5;i++)l(j<1?'#c3224f':'#24091e',q[i][0],q[i][1]+j,q[i+1][0],q[i+1][1]+j);for(let i=1;i<5;i++)p_('#efa93b',q[i][0]-1,q[i][1],q[i][0]+3,q[i][1]-8,q[i][0]+4,q[i][1]+1);p_('#c3224f',66,32+w,73,12+w,82,30+w,73,26+w)})})),
 cloak:qt(()=>both(()=>{p_('#12061a',6,26,24,24,30,44,40,70,52,96,46,92,44,108,36,96,32,114,24,99,18,118,12,100,5,110,0,96,0,60);p_('#3a0a26',8,30,20,28,26,48,34,72,42,90,34,86,30,98,22,90,16,102,8,92);p_('#7a1038',10,34,17,32,21,52,27,74,30,84,22,80,18,88,12,78);l('#ff6a72',24,25,30,44,40,70,50,93)})),
 hair:[0,1,2,3].map(k=>qt(()=>both(s=>{const w=[0,3,5,2][k]*s;p_('#bfaede',6,14,13,18,19,34,24+w,52,21+w,66,28+w,84,17+w,70,17+w,54,9,36);p_('#fffaf0',7,16,12,20,16,34,21+w,52,19+w,64,24+w,78,18+w,62,18+w,50,11,34);p_('#bfaede',14,26,24,36,34+w,40,40+w,54,32+w,47,22,43);l('#fffaf0',15,28,24,38,33+w,43,38+w,51)}))),
 skirt:qt(()=>D_(tone(IM.skirt,NIGHT))),
 torso:qt(()=>{D_(tone(IM.torso,NIGHT));both(()=>{p_('#efa93b',2,33,11,30,12,35,4,38);l('#ffe488',3,34,10,31)});dEye(0,40,4,'#ff4a2a')}),
 arm:[-1,1].map(k=>qt(()=>{S=k;p_('#170720',12,27,24,24,32,32,35,46,41,60,38,72,28,74,22,62,18,48,12,40);p_('#3c0b30',15,29,24,27,30,34,33,48,38,60,35,69,29,68,25,58,21,46,15,38);p_('#7a1038',18,30,24,29,28,36,29,44,23,40);l('#ff6a72',18,27,25,25,31,32)
  for(let y=0;y<3;y++){l('#efa93b',25-Number(y>1),56+y,37+Number(y>0),52+y)}l('#ffe488',26,56,36,52);for(let j=0;j<3;j++)p_('#efa93b',32+j*2,34+j*7,43+j*2,28+j*7,34+j*2,40+j*7)
  for(let j=0;j<4;j++){const x=22+j*6;p_('#170720',x,70,x+3,70,x+3,80,x,80);l('#7a1038',x+1,71,x+1,79);p_('#fff0dc',x,80,x+3,80,x+(j<2?-1:3),91)}})),
 pauldron:qt(()=>both(()=>{p_('#12061a',10,28,16,21,27,20,34,30,26,34,14,35);p_('#efa93b',12,28,17,23,26,22,31,29,25,31,14,32);e('#100d20',22,27,6,5);e('#fffaf0',22,26,5,4);b('#fffaf0',19,29,6,3);b('#100d20',19,25,2,3);b('#100d20',23,25,2,3);b('#100d20',20,31);b('#100d20',22,31);b('#ff2446',19,26,1,1);b('#ff2446',23,26,1,1)
  for(let j=0;j<3;j++)p_('#fff0dc',26+j*3,22+j*3,34+j*3,10+j*5,30+j*3,25+j*3)})),
 head:[0,1,2].map(i=>qt(()=>{D_(IM.head[i])
  {const d=g.getImageData(0,0,QW,QH),A=d.data;for(let j=0;j<A.length;j+=4){if(A[j+3]&&A[j]>70&&A[j]-A[j+2]>38&&A[j]>A[j+1]*1.35){A[j]=44;A[j+1]=6;A[j+2]=26}}g.putImageData(d,0,0)}
  // horns: a tall pair and a swept pair
  both(()=>{p_('#12061a',4,17,12,13,20,2,22,-16,14,-36,30,-20,33,-2,26,12,14,21);p_('#4a0f30',8,17,14,13,23,1,25,-15,22,-24,29,-16,30,-2,24,10,13,19);l('#fff0dc',15,-34,28,-19,32,-3);l('#ff6a72',31,0,25,10);for(let j=0;j<5;j++)l('#efa93b',20+min(j,2)*1-(j>3?3:0),-14+j*6,30-(j>3?4:0),-11+j*6)
   p_('#12061a',10,20,20,18,32,22,40,16,46,4,44,20,34,29,20,26);l('#fff0dc',45,7,42,18,33,26);l('#4a0f30',14,21,21,20,32,24,39,19)})
  // crown between them
  for(let j=-2;j<=2;j++){p_('#efa93b',j*4-2,16,j*4,(j?9:3)+abs(j),j*4+2,16);b('#ffe488',j*4,(j?11:5)+abs(j),1,4)}b('#efa93b',-10,15,21,2);b('#ff2446',-1,11,2,3)
  // awake now: burning eyes, bared fangs, mark down the face
  p_('#0a0108',-10,22,-3,25,-3,28,-9,27);p_('#0a0108',1,25,7,22,7,26,1,28);p_('#ffb03a',-9,23,-4,25,-4,26,-8,26);p_('#ffb03a',2,25,6,23,5,26,2,26);b('#fff6d0',-7,24,3,2);b('#fff6d0',3,24,3,2);b('#ff2446',-6,24,1,2);b('#ff2446',4,24,1,2)
  p_('#0a0108',-6,29,4,29,3,33,-5,33);for(let j=0;j<5;j++)b('#fffaf0',-6+j*2,29,1,j%4?1:4);for(let j=0;j<4;j++)b('#e8c9b8',-5+j*2,33);b('#ff2446',-1,17,1,5)})),
})
export const makeTRI2=(TRI:Img)=>tone(TRI,[[16,4,10],[120,26,16],[228,84,24],[255,190,70],[255,248,214]])
