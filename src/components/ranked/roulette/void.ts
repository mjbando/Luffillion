/** The living backdrop: a drowned casino's gloom, a mirror floor, and fourteen domains that can swallow the whole room. */
const VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
const FS = `precision highp float;
uniform vec2 r;uniform float t,hz,rad,boom,zoom,dim;uniform float kind;uniform vec2 at,cam;uniform vec3 lo,mid,hi,ca,cb;uniform vec4 flash;
#define TAU 6.2832
float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+1.),u.x),u.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+vec2(17.,9.);a*=.5;}return s;}
vec3 vo(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.,k=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(float(x),float(y)),o=vec2(h(i+g),h(i+g+7.));float d=length(g+o-f);if(d<a){b=a;a=d;k=h(i+g+3.);}else if(d<b)b=d;}return vec3(a,b-a,k);}
float b8(vec2 p){p=floor(mod(p,4.));float x=p.x,y=p.y;return mod(x+y*2.+mod(x,2.)*mod(y,2.)*7.+floor(x/2.)*3.+floor(y/2.)*5.,16.)/16.-.47;}
vec3 rampc(float v){return v<.5?mix(lo*.35,mid,clamp(v*2.,0.,1.)):mix(mid,hi,clamp(v*2.-1.,0.,1.));}
vec3 dom(vec2 p){
 vec2 q=p-at;float d=length(q),a=atan(q.y,q.x);vec3 bk=lo*.16;
 if(kind<.5){float f=fb(vec2(p.x*.028,p.y*.018-t*1.7)+fb(p*.02+t*.3)*1.2);return rampc(clamp(f*1.7-.35-p.y*.0022,0.,1.));}
 if(kind<1.5){vec3 v=vo(p*.022+vec2(0.,fb(p*.01)*.6));return mix(rampc(.22+v.z*.4+.2*n(p*.3)),hi,smoothstep(.07,.0,v.y)*.9)+hi*.12*step(.985,h(floor(p*.5)+floor(t*6.)));}
 if(kind<2.5){vec3 o=bk+lo*.5*fb(p*.012+vec2(t*.4,0.));for(int i=0;i<4;i++){float k=float(i),s=floor(t*7.+k*3.3),x=(h(vec2(s,k))-.5)*r.x;float w=abs(p.x-x-(fb(vec2(p.y*.03,s))-.5)*90.);o+=mid*.9*exp(-w*.12)*step(.4,h(vec2(s,k+4.)))+hi*exp(-w*.7);}return o;}
 if(kind<3.5){float w=fb(vec2(a*2.6,d*.012));float c=smoothstep(.028,.0,abs(fract(a*1.6+w*1.2)-.5)*min(1.,d*.012));float c2=smoothstep(.03,0.,abs(fb(p*.013+3.)-.5));return rampc(.18+.22*fb(p*.02)+.1*sin(d*.12-t*16.))+hi*(c+c2)*.9;}
 if(kind<4.5){float s=sin(a*3.+log(d+3.)*5.-t*4.);float v=fb(vec2(a*2.+log(d+2.)*3.-t,log(d+2.)*3.+t*.6));vec3 o=mix(vec3(.01,0.,.02),mid*.75,smoothstep(.35,.8,v+s*.12)*smoothstep(10.,120.,d));return o+hi*.7*smoothstep(8.,0.,abs(d-30.));}
 if(kind<5.5){float s=pow(abs(sin(a*7.+t*.7)),5.)+.6*pow(abs(sin(a*11.-t*1.1)),9.);return rampc(clamp(.28+s*.6+40./(d+30.)-.2,0.,1.));}
 if(kind<6.5){vec3 v=vo(p*.02+vec2(t*.05,-t*.12)+fb(p*.02+t*.1)*.5);return mix(rampc(clamp(.85-v.y*1.5,0.,1.)),vec3(.05,.01,.02),smoothstep(.16,.42,v.y)*.86);}
 if(kind<7.5){vec3 o=mix(lo*.22,lo*.5,fb(p*.01));for(int i=0;i<3;i++){float k=float(i),g=p.x*cos(.5+k*.9)+p.y*sin(.5+k*.9)+sin(t+k)*6.;o+=(mid*.35+hi*.5)*smoothstep(1.1,0.,abs(mod(g,46.+k*13.)-9.));}return o;}
 if(kind<8.5){vec2 s=floor(p*.5);vec3 o=bk+mid*.42*pow(fb(p*.012+vec2(0.,t*.2)),2.);o+=hi*step(.992,h(s))*(.4+.6*sin(t*4.+h(s)*30.));float l=h(vec2(floor(p.x*.25),1.));o+=mid*.7*step(.93,l)*smoothstep(.0,.9,fract(p.y*.006+t*(.8+l)+l*9.));return o+mid*.4*smoothstep(6.,0.,abs(mod(d-t*-60.,70.)-9.));}
 if(kind<9.5){float f=fb(vec2(p.x*.024,p.y*.02-t*1.2)+fb(p*.03-t*.2));vec3 o=rampc(clamp(f*1.5-.3-abs(p.x)*.0006,0.,1.));return mix(o,vec3(1.,.82,.3),smoothstep(.66,.78,f)*.8);}
 if(kind<10.5){vec2 g=p*.036;vec2 s=vec2(1.,1.732),u=mod(g,s)-s*.5,w=mod(g+s*.5,s)-s*.5;vec2 k=dot(u,u)<dot(w,w)?u:w;k=abs(k);float e=.5-max(k.x,dot(k,vec2(.5,.866)));float id=h(floor((g-(dot(u,u)<dot(w,w)?u:w))*4.));return rampc(.12+.3*id*(.6+.4*sin(t*3.+id*20.)))+hi*smoothstep(.07,.01,e)*.8;}
 if(kind<11.5){vec3 o=bk+lo*.4*fb(p*.012+t*.05);vec2 g=abs(fract(p*.03+.5)-.5);o+=mid*.5*smoothstep(.04,0.,min(g.x,g.y));o+=hi*.5*smoothstep(5.,0.,abs(mod(d-t*90.,150.)));return o+mid*.35*smoothstep(260.,0.,d);}
 if(kind<12.5){float f=fb(vec2(p.x*.006-t*1.4+p.y*.01,p.y*.045)+fb(p*.014-t*.5)*1.4);return rampc(clamp(f*1.25-.12,0.,1.));}
 if(kind>13.5){
  if(kind<14.5){float tw=log(d+4.)*7.-t*5.;float tk=smoothstep(.06,0.,abs(fract(a/TAU*12.)-.5)-.44+.0)*step(.5,fract(d*.02-t*.6));vec3 o=mix(lo*.22,lo*.7,fb(vec2(a*2.,tw*.2)));o+=mid*.6*smoothstep(.86,1.,sin(a*2.+tw));o+=hi*.9*smoothstep(1.4,0.,abs(mod(d+t*46.,58.)-9.));return o+hi*.5*step(.93,abs(sin(a*6.)))*smoothstep(2.,0.,abs(mod(d+t*46.,58.)-14.)-4.);}
  if(kind<15.5){vec2 g=p*.03+vec2(sin(t*.6+p.y*.02)*.3,-t*.55);vec3 v=vo(g);float bb=smoothstep(.34,.30,v.x)-smoothstep(.27,.22,v.x)*.75;float f=fb(p*.014+vec2(t*.2,-t*.3));vec3 o=rampc(clamp(f*.95-p.y*.0008,0.,1.));return o+hi*bb*.55*step(.35,v.z)+hi*.8*smoothstep(.07,.03,length(fract(g)-.5+vec2(.1,-.1))*step(.8,v.z)+step(v.z,.8));}
  if(kind<16.5){vec3 o=mix(lo*.4,mid*.75,fb(p*.012+t*.05));for(int i=0;i<3;i++){float k=float(i);vec2 g=p*(.018+k*.008)+vec2(t*(.25+k*.1)+k*3.,t*(.5+k*.12));vec2 c=floor(g),f=fract(g)-.5;f+=vec2(sin(t+h(c)*9.)*.18,0.);float r=h(c)*6.+t;f=mat2(cos(r),-sin(r),sin(r),cos(r))*f;float pet=smoothstep(.03,0.,length(f*vec2(1.,2.1))-.17);o=mix(o,mix(mid,hi,h(c+4.)),pet*step(.45,h(c+8.)));}return o;}
  if(kind<17.5){vec2 g=p*.045;g.x+=mod(floor(g.y),2.)*.5;vec2 f=fract(g)-vec2(.5,1.);float sc=length(f*vec2(1.,.8));vec3 o=mix(rampc(.42+.25*fb(p*.02+t*.2)),lo*.25,smoothstep(.45,.62,sc));o+=hi*.35*smoothstep(.05,0.,abs(sc-.42));return o*(.7+.5*fb(p*.01-t*.3))+mid*.5*smoothstep(3.,0.,abs(mod(p.x*.7+p.y,120.)-t*0.-20.-9.*sin(p.y*.05)))*.6;}
  if(kind<18.5){float A=sin(t*.5)*.4;vec2 g=mat2(cos(A),-sin(A),sin(A),cos(A))*p*.028+t*.35;float ck=mod(floor(g.x)+floor(g.y),2.);vec2 f=abs(fract(g)-.5);vec3 o=mix(lo*.55,mid*.85,ck);float dm=smoothstep(.04,0.,f.x*1.3+f.y-.32);return mix(o,mix(mid,lo*.6,ck),dm)+hi*.2*pow(abs(sin(a*4.+t)),8.);}
  if(kind<19.5){vec3 v=vo(p*.017);float an=v.z*TAU;float gl=fract((p.x*cos(an)+p.y*sin(an))*.012+t*.35+v.z*3.);vec3 o=mix(lo*.5,mid,smoothstep(0.,1.,gl)*.8);o=mix(o,hi,smoothstep(.86,.97,gl));return mix(o,vec3(1.),smoothstep(.035,.0,v.y));}
  if(kind<20.5){float w=fb(vec2(p.x*.03+sin(p.y*.02+t)*.6,p.y*.007-t*.7));vec3 o=mix(vec3(.015,.012,.03),lo*.9,smoothstep(.3,.8,w));o+=mid*.7*smoothstep(.62,.8,w);float e=h(floor(p*.5+vec2(0.,-t*14.)));return o+hi*step(.996,e)+mid*.5*exp(-d*.012);}
  if(kind<21.5){float s2=step(0.,sin(a*13.+floor(t*8.)*2.1));vec2 g=mat2(.707,-.707,.707,.707)*p*.13;float dt=step(length(fract(g)-.5),.12+.32*clamp(d*.0032,0.,1.));vec3 o=mix(mid*.95,hi,clamp(.62-d*.0055,0.,1.));o=mix(o,mix(lo,mid,.35),dt*.75);return mix(o,hi,s2*smoothstep(60.,230.,d)*.55);}
  if(kind<22.5){float f=fb(vec2(a*3.,d*.02-t*1.6)+fb(vec2(a*2.+t*.3,d*.01)));vec3 o=rampc(clamp(1.25-d*.0045+f*.55-.35,0.,1.));return o+hi*.4*pow(abs(sin(a*9.+f*3.+t)),12.);}
  float q1=fb(p*.012+vec2(t*.22,-t*.12)+fb(p*.02-t*.1)*1.3);return rampc(clamp(q1*1.35-.15,0.,1.));}
 float s=step(0.,sin(a*10.+t*1.4));vec3 o=mix(vec3(1.,.62,.80),vec3(1.,.86,.93),s);vec2 g=fract(p*.05+vec2(t*.2,0.))-.5;o=mix(o,vec3(1.,.95,.6),step(length(g),.13));return mix(o,vec3(1.),smoothstep(90.,0.,d));}
vec3 hall(vec2 p){
 float y=clamp(p.y/300.,-.2,1.);float s=fb(p*.009+vec2(t*.03,-t*.04)),s2=fb(p*.02+vec2(-t*.05,-t*.09)+s);
 vec3 o=mix(vec3(.20,.045,.09),vec3(.085,.03,.105),smoothstep(0.,.8,y+s*.3-.1));o+=vec3(.55,.20,.05)*pow(s2,3.)*1.5*(1.-y*.7);
 for(int i=0;i<4;i++){float k=float(i)-1.5;float a=p.x-k*110.-(340.-p.y)*(sin(t*.35+k*1.7)*.42);o+=vec3(.9,.55,.2)*.085*smoothstep(30.+(340.-p.y)*.10,0.,abs(a))*smoothstep(360.,60.,p.y+40.);}
 o+=vec3(1.,.55,.16)*.30*exp(-length((p-vec2(0.,120.))*vec2(1.,1.1))/95.);
 vec2 g=p+vec2(sin(t*.4+floor(p.y/9.))*3.,-t*9.);float e=h(floor(g*.5));o+=vec3(1.,.7,.3)*step(.9965,e)*(.3+.7*sin(t*5.+e*90.));
 o+=ca*.34*exp(-length(p-vec2(-150.,60.))/85.)+cb*.34*exp(-length(p-vec2(150.,60.))/85.);return o;}
vec3 scene(vec2 p){vec3 o=hall(p);if(rad>0.){float d=length((p-at)*vec2(1.,1.15))+n(p*.08+t)*9.;float k=smoothstep(rad,rad-3.,d);if(k>0.)o=mix(o,dom(p),k);o+=hi*smoothstep(11.,0.,abs(d-rad))*step(d,rad+11.)*(1.-smoothstep(520.,700.,rad));}return o;}
void main(){vec2 p=(vec2(gl_FragCoord.x-r.x*.5,gl_FragCoord.y-(r.y-hz)))/mix(1.,zoom,.55)+vec2(cam.x,-cam.y)*.6;vec3 c;
 if(p.y>=0.)c=scene(p);else{float y=-p.y,z=96./(y+26.);vec2 u=vec2(p.x*z*.030,z*7.);vec2 g=fract(u);float ed=min(min(g.x,1.-g.x)/z*1.6,min(g.y,1.-g.y)*2.4/z);float ck=mod(floor(u.x)+floor(u.y),2.);vec3 m=scene(vec2(p.x+(n(vec2(p.x*.08,y*.3+t))-.5)*7.,y*2.1+4.));c=mix(vec3(.105,.035,.085),vec3(.30,.05,.085),ck)+m*(.30+.22*ck);c+=vec3(.8,.5,.15)*smoothstep(.10,.02,ed)*.62;c*=1.-.16*smoothstep(0.,200.,y);}
 c+=boom*mix(vec3(.6),hi,.5);c=mix(c,vec3(.01,.0,.02),dim);c+=flash.rgb*flash.a;vec2 v=gl_FragCoord.xy/r-.5;c*=1.-.55*dot(v,v)*1.5;c=c/(1.+c*.18)*1.14;c=floor(c*30.+.5+b8(gl_FragCoord.xy))/30.;gl_FragColor=vec4(c,1.);}`;
export interface VoidState { t: number; hz: number; rad: number; boom: number; zoom: number; dim: number; kind: number; at: number[]; cam: number[]; lo: number[]; mid: number[]; hi: number[]; ca: number[]; cb: number[]; flash: number[] }
const F1 = ["t", "hz", "rad", "boom", "zoom", "dim", "kind"] as const, F2 = ["at", "cam"] as const, F3 = ["lo", "mid", "hi", "ca", "cb"] as const;
export function makeVoid(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, depth: false, powerPreference: "high-performance" }); if (!gl) return null; let U: Record<string, WebGLUniformLocation | null> = {};
  const sh = (k: number, s: string) => { const o = gl.createShader(k)!; gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  const boot = () => { const P = gl.createProgram()!; gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P); gl.useProgram(P); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(P, "p"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); U = Object.fromEntries(["r", "flash", ...F1, ...F2, ...F3].map((k) => [k, gl.getUniformLocation(P, k)])); };
  boot(); const lost = (e: Event) => e.preventDefault(); canvas.addEventListener("webglcontextlost", lost); canvas.addEventListener("webglcontextrestored", boot);
  return { draw(s: VoidState) { gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(U.r, canvas.width, canvas.height); for (const k of F1) gl.uniform1f(U[k], s[k]); for (const k of F2) gl.uniform2fv(U[k], s[k]); for (const k of F3) gl.uniform3fv(U[k], s[k]); gl.uniform4fv(U.flash, s.flash); gl.drawArrays(gl.TRIANGLES, 0, 3); }, stop() { canvas.removeEventListener("webglcontextlost", lost); canvas.removeEventListener("webglcontextrestored", boot); gl.getExtension("WEBGL_lose_context")?.loseContext(); } };
}
export const rgb = (h: string) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
