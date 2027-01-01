/** The living world behind the fight: aurora, storm and moon over a lake of black ice, painted by one shader at sprite resolution. Something very long swims under the ice. */
const VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
const FS = `precision highp float;
uniform vec2 r;uniform float t,f,beat,hz,dark,crack,rush,cx,serp,calm,gale;uniform vec4 flash;uniform vec3 bolt;
#define R(a) mat2(cos(a),-sin(a),sin(a),cos(a))
float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+1.),u.x),u.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+vec2(17.,9.);a*=.5;}return s;}
float b8(vec2 p){p=floor(mod(p,4.));float x=p.x,y=p.y;float v=mod(x+y*2.+mod(x,2.)*mod(y,2.)*7.+floor(x/2.)*3.+floor(y/2.)*5.,16.);return v/16.-.47;}
vec3 pal(float k,vec3 a,vec3 b,vec3 c,vec3 d){k=clamp(k,0.,3.);return k<1.?mix(a,b,k):k<2.?mix(b,c,k-1.):mix(c,d,k-2.);}
float curtain(vec2 p,float s,float o){float x=p.x*.0062*s+o,w=fb(vec2(x*1.6+t*.035,o+t*.05))*1.7+.35*sin(x*3.+t*.22),y=(p.y-92.-o*13.)/115.,e=y-w*.55+.32;float ray=.45+.55*pow(n(vec2(p.x*.13*s+w*9.,t*.5+o)),1.6);return smoothstep(0.,.07,e)*exp(-max(e,0.)*3.1)*ray*1.35;}
vec3 sky(vec2 p){
 float y=clamp(p.y/260.,0.,1.);
 vec3 lo=pal(f,vec3(.05,.20,.34),vec3(.12,.10,.36),vec3(.24,.08,.34),vec3(1.05,.30,.08)),mi=pal(f,vec3(.022,.07,.18),vec3(.045,.03,.17),vec3(.08,.02,.17),vec3(.42,.05,.045)),up=pal(f,vec3(.006,.012,.05),vec3(.012,.008,.055),vec3(.02,.004,.06),vec3(.07,.006,.03));
 vec3 o=mix(mix(lo,mi,smoothstep(0.,.38,y)),up,smoothstep(.3,1.,y));
 vec2 s=floor(p*.5);float st=step(.9925,h(s))*(.35+.65*sin(t*(1.+3.*h(s+2.))+h(s+5.)*40.));o+=vec3(.75,.88,1.)*max(st,0.)*smoothstep(.12,.5,y)*(1.-smoothstep(1.6,2.6,f));
 // the moon behind the tree, ringed with runes; in the end it is swallowed
 vec2 q=p-vec2(0.,152.);float d=length(q),a=atan(q.y,q.x),R0=82.;vec3 lc=pal(f,vec3(.42,.95,1.05),vec3(.62,.55,1.35),vec3(1.05,.42,1.25),vec3(1.6,.62,.14));
 float rays=.5+.5*pow(n(vec2(a*6.,t*.2)),2.)+.3*n(vec2(a*19.,-t*.3));o+=lc*exp(-max(d-R0,0.)/(38.+12.*beat))*rays*(.42+.16*beat);
 vec2 mq=q/R0;float cr=fb(mq*2.4+vec2(4.,1.));vec3 mo=mix(vec3(.30,.52,.72),vec3(.86,1.02,1.08),smoothstep(.30,.64,cr))*(1.-.35*dot(mq,mq))*.78;mo=mix(mo,mo*vec3(.75,.62,1.25),clamp(f,0.,1.));mo=mix(mo,mo*vec3(1.2,.5,1.1),clamp(f-1.,0.,1.));
 float ecl=smoothstep(2.1,2.9,f);vec3 bl=vec3(.02,.0,.01)+vec3(1.,.28,.05)*pow(clamp(d/R0,0.,1.),9.);o=mix(o,mix(mo,bl,ecl),smoothstep(R0+.8,R0-.8,d));
 o+=lc*exp(-abs(d-R0)*.5)*(.3+1.1*ecl);
 float an=a+t*.045,cell=floor(an*17.),gl=step(.4,n(vec2(cell*3.7,floor((d-96.)/2.5)*1.9)))*step(abs(d-101.),5.)*step(.28,fract(an*17.));o+=lc*(gl*(.30+.4*beat)+exp(-abs(d-109.)*1.1)*.4+exp(-abs(d-93.)*1.4)*.3);
 // aurora: curtains of light that follow the song
 float A=calm*(1.-.55*smoothstep(2.2,3.,f));vec3 g1=pal(f,vec3(.10,1.05,.72),vec3(.32,.40,1.45),vec3(1.05,.20,1.05),vec3(1.4,.38,.10)),g2=pal(f,vec3(.12,.55,1.20),vec3(.75,.25,1.35),vec3(.25,.55,1.55),vec3(1.3,.75,.20));
 o+=(g1*curtain(p,1.,0.)+g2*curtain(p+vec2(60.,-30.),.8,2.7)*.8+mix(g1,g2,.5)*curtain(p-vec2(90.,-62.),1.25,5.1)*.55)*A*(.62+.34*beat);
 // cloud banks, heavier every time he changes
 vec2 c=p*vec2(.0092,.021)+vec2(t*(.012+.02*f+.05*gale)+rush,0.);float m=fb(c+1.5*vec2(fb(c+vec2(t*.02,3.)),fb(c+vec2(8.,-t*.02))));float den=smoothstep(.62-.10*f,.95-.10*f,m+.28*y);
 vec3 cd=mix(up*.7,mix(mi,lo,.5)*1.4,smoothstep(.35,.8,fb(c*2.3+m)));cd+=lc*.22*smoothstep(150.,20.,abs(d-R0));o=mix(o,cd,den*(.30+.2*min(f,2.5)));
 // lightning inside the clouds, and the flash of a bolt that lands
 float L=pow(n(vec2(t*4.5,p.x*.009+40.)),13.)*4.*smoothstep(.35,1.2,f);o+=lc*L*(.4+den);o+=vec3(.75,.85,1.5)*bolt.z*exp(-abs(p.x-bolt.x)/90.)*(.25+.9*m);
 // far mountains
 float mt=22.+34.*fb(vec2(p.x*.014+3.,1.))+13.*n(vec2(p.x*.05,4.))+max(0.,abs(p.x)-110.)*.06;float k=smoothstep(mt+1.,mt-1.,p.y);float sn=smoothstep(.40,.62,n(vec2(p.x*.11+p.y*.12,p.y*.13))+.35*smoothstep(mt-20.,mt,p.y));vec3 mc=mix(mi*.55+vec3(.0,.008,.02),lo*.75+vec3(.05,.08,.12)*(1.-ecl),sn);o=mix(o,mc,k*.94);
 o+=lo*exp(-p.y/16.)*(.35+.25*n(vec2(p.x*.02-t*.12,t*.1)));
 return o;}
vec3 ice(vec2 p){
 float y=-p.y+3.,z=150./y,X=p.x*z*.11,Z=z*16.;
 vec2 rp=vec2(p.x+(n(vec2(p.x*.05,p.y*.32+t*.35))-.5)*8.*(1.+beat),-p.y*1.75+5.);vec3 ref=sky(rp)*smoothstep(170.,0.,y);
 vec3 lc=pal(f,vec3(.20,.95,1.10),vec3(.50,.48,1.5),vec3(1.05,.35,1.35),vec3(1.7,.52,.08)),deep=pal(f,vec3(.012,.052,.10),vec3(.018,.024,.10),vec3(.035,.014,.10),vec3(.055,.014,.022));
 float mb=fb(vec2(X*.32,Z*.10)+1.7*fb(vec2(X*.14,Z*.05))),fz=fb(vec2(X*1.4,Z*.4));
 vec3 c=deep*(.6+1.3*mb)+ref*(.42+.26*smoothstep(.3,.7,mb));c+=vec3(.16,.30,.42)*(1.-.75*smoothstep(2.2,3.,f))*smoothstep(.60,.86,fz)*.32;
 // what swims below: a long body passing slowly from side to side
 if(serp>0.){float T=t*.16,hx=sin(T)*330.,dir=cos(T)>0.?1.:-1.,u=(hx-p.x)*dir;float wv=sin(p.x*.022+t*.7)*8.+sin(p.x*.009-t*.3)*9.,cy=-46.+wv,w=15.*smoothstep(-6.,40.,u)*smoothstep(560.,200.,u);float q=smoothstep(w+5.,w-3.,abs(p.y-cy))*serp*step(.5,w);float sc=step(.55,n(vec2(p.x*.32,(p.y-cy)*.5)));c=mix(c,c*.22+lc*.035*sc,q*.85);c+=lc*q*exp(-abs(abs(p.y-cy)-w)*.6)*.16;float ey=length(vec2(p.x-hx+dir*17.,(p.y-cy-2.)*1.7));c+=lc*serp*exp(-ey*.42)*1.6;}
 // great slabs of ice laid as a floor: a dark joint, a lit upper edge, each with its own depth of blue
 vec2 q0=vec2(X*.062,Z*.052);q0+=(vec2(n(vec2(X*.21,Z*.16)),n(vec2(X*.17+9.,Z*.13)))-.5)*vec2(.42,.34);float row=floor(q0.y);q0.x+=.5*mod(row,2.)+.21*h(vec2(row,4.));vec2 id=vec2(floor(q0.x),row),fq=fract(q0);float gx=.0068*z,gy=.832*z/y,wob=(n(p*.35)-.5)*1.6;
 float jx=min(fq.x,1.-fq.x)/gx+wob,jy=min(fq.y,1.-fq.y)/gy+wob*.5,far=smoothstep(3.,20.,y),j=min(jx,jy);float th=h(id+3.1);c*=1.+(th-.45)*.55*far;c+=vec3(.05,.10,.15)*step(.72,th)*n(vec2(X*3.,Z*.9))*far*(1.-.6*smoothstep(2.2,3.,f));
 float jo=(1.-smoothstep(.6,1.5,j))*far;c=mix(c,deep*.22+lc*crack*(.30+.4*beat)*smoothstep(.32,.7,n(vec2(X*.4+t*.1,Z*.2))),jo);float tp=step(fq.y,.5);c+=vec3(.42,.66,.80)*(1.-.62*smoothstep(2.2,3.,f))*smoothstep(1.4,1.9,jy)*smoothstep(3.6,2.4,jy)*(1.-tp)*far*.34;c+=lc*exp(-j*.4)*crack*.30*far*(1.+beat)*smoothstep(.35,.75,n(vec2(X*.4+t*.1,Z*.2)));
 float sc=smoothstep(.80,.9,n(vec2(p.x*.09+p.y*.31,p.x*.02-p.y*.12)))*step(.62,n(vec2(p.x*.7,p.y*1.2)));c+=vec3(.30,.48,.6)*sc*.22*far;
 // the dais where he stands: a ring of gold set in the ice, and runes that burn between its rims
 float R1=length(vec2(p.x,(p.y+30.)*3.1)),A=atan((p.y+30.)*3.1,p.x),af=fract(A*3.8197),ai=floor(A*3.8197);vec2 rq=vec2((af-.5)*6.,(R1-131.)/2.6);float g1=step(abs(rq.x+1.2),.32)*step(abs(rq.y),3.),g2=step(abs(rq.y-rq.x*(h(vec2(ai,2.))>.5?1.:-1.)-1.),.42)*step(abs(rq.x),1.5),g3=step(abs(rq.x-1.3),.32)*step(abs(rq.y+1.),2.)*step(.45,h(vec2(ai,9.)));float gl=max(g1,max(g2,g3));
 float b1=smoothstep(2.6,1.9,abs(R1-145.)),b2=smoothstep(2.3,1.6,abs(R1-117.)),bv=.55+.45*sin(A*2.+1.2);vec3 gold=mix(vec3(.30,.14,.03),vec3(1.25,.82,.28),bv*.8);c=mix(c,c*.32,smoothstep(148.,144.,R1)*smoothstep(114.,118.,R1)*.75);c=mix(c,gold*(.55+.5*n(vec2(A*30.,R1))),max(b1,b2));c+=lc*gl*(.55+.75*beat);c+=lc*exp(-abs(R1-131.)*.08)*.10*(1.+2.*beat);
 vec2 st=vec2(cos(A*4.),R1);float ray=smoothstep(.985,1.,st.x)*step(R1,113.)*step(30.,R1);c=mix(c,gold*.6,ray*.8);
 c+=vec3(.8,.9,1.5)*bolt.z*.5*exp(-abs(p.x-bolt.x)/60.);return c;}
void main(){vec2 p=vec2(gl_FragCoord.x-r.x*.5-cx,gl_FragCoord.y-(r.y-hz));vec3 c=p.y>=0.?sky(p):ice(p);
 c*=1.-dark;c+=flash.rgb*flash.a;vec2 v=gl_FragCoord.xy/r-.5;c*=1.-.8*dot(v,v);
 c=c/(1.+c*.32)*1.2;c=pow(max(c,0.),vec3(.9));float dq=b8(gl_FragCoord.xy);c=floor(c*32.+.5+dq)/32.;gl_FragColor=vec4(c,1.);}`;
/** Bright parts, small, and then blurred one way at a time. */
const LIT = `precision mediump float;uniform sampler2D a,b;uniform vec2 px;uniform float md;
vec3 at(vec2 u){vec4 q=texture2D(b,u);return texture2D(a,u).rgb*(1.-q.a)+q.rgb;}
void main(){vec2 u=gl_FragCoord.xy*px;if(md<.5){vec3 c=(at(u+px*vec2(-.25,-.25))+at(u+px*vec2(.25,-.25))+at(u+px*vec2(-.25,.25))+at(u+px*vec2(.25,.25)))*.25;float m=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.52,.95,m),1.);}
else{vec2 d=md<1.5?vec2(px.x,0.):vec2(0.,px.y);vec3 c=texture2D(a,u).rgb*.2;c+=(texture2D(a,u+d*1.4).rgb+texture2D(a,u-d*1.4).rgb)*.17;c+=(texture2D(a,u+d*3.4).rgb+texture2D(a,u-d*3.4).rgb)*.12;c+=(texture2D(a,u+d*5.8).rgb+texture2D(a,u-d*5.8).rgb)*.075;c+=(texture2D(a,u+d*8.6).rgb+texture2D(a,u-d*8.6).rgb)*.035;gl_FragColor=vec4(c,1.);}}`;
/** The whole picture put together: shockwaves bend it, hard hits split its colours, and everything bright glows. */
const END = `precision highp float;uniform sampler2D a,b,g;uniform vec2 r;uniform float t,ca,zb,heat,f,hz,amt;uniform vec2 zc;uniform vec4 s0,s1,s2,s3;uniform vec3 edge;
vec3 at(vec2 u){vec4 q=texture2D(b,u);return texture2D(a,u).rgb*(1.-q.a)+q.rgb;}
vec2 sh(vec2 p,vec4 s){if(s.w==0.)return vec2(0.);vec2 d=p-s.xy;float l=length(d),w=10.+s.z*.16,k=(l-s.z)/w;return d/max(l,1.)*exp(-k*k)*s.w;}
void main(){vec2 p=gl_FragCoord.xy,q=p;q-=sh(p,s0)+sh(p,s1)+sh(p,s2)+sh(p,s3);if(heat>0.){float k=heat*smoothstep(hz-20.,hz+120.,p.y);q.x+=sin(p.y*.11+t*7.)*1.3*k;q.y+=sin(p.x*.07+t*5.)*.8*k;}
vec2 u=q/r;vec3 c;if(zb>.002){c=vec3(0.);vec2 d=(zc/r-u)*zb;float o=fract(sin(dot(floor(p*.5),vec2(12.9898,78.233)))*43758.5);for(int i=0;i<7;i++)c+=at(u+d*(float(i)+o)/7.);c/=7.;}else if(ca>.0004){vec2 d=(u-.5)*ca;c=vec3(at(u+d).r,at(u).g,at(u-d).b);}else c=at(u);
c+=texture2D(g,p/r).rgb*amt;
float l=dot(c,vec3(.3,.55,.15));vec3 tn=f<1.?mix(vec3(.96,1.,1.05),vec3(.97,.97,1.10),f):f<2.?mix(vec3(.97,.97,1.10),vec3(1.05,.94,1.08),f-1.):mix(vec3(1.05,.94,1.08),vec3(1.10,.97,.92),clamp(f-2.,0.,1.));c=mix(vec3(l),c,1.14)*tn;c=mix(c,c*c*(3.-2.*c),.22);
vec2 v=p/r-.5;float e=dot(v,v);c+=edge*smoothstep(.12,.5,e);gl_FragColor=vec4(c,1.);}`;
export interface StageState { t: number; f: number; beat: number; hz: number; dark: number; crack: number; rush: number; cx: number; serp: number; calm: number; gale: number; flash: number[]; bolt: number[] }
/** `shocks`: up to four of [x, y, radius, strength], in pixels of the finished picture from its bottom left. */
export interface PostState { t: number; f: number; hz: number; ca: number; zb: number; zc: [number, number]; heat: number; amt: number; edge: number[]; shocks: number[][] }
const ONE = ["t", "f", "beat", "hz", "dark", "crack", "rush", "cx", "serp", "calm", "gale"] as const;
/** `fs` and `names` put another world in the Loki raid's place; both are finished the same way. */
export function makeStage(canvas: HTMLCanvasElement, fs = FS, names: readonly string[] = ONE) {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, depth: false, preserveDrawingBuffer: false, powerPreference: "high-performance" }); if (!gl) return null;
  const sh = (k: number, s: string) => { const o = gl.createShader(k)!; gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  interface Prog { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> } interface Target { tex: WebGLTexture; fb: WebGLFramebuffer; w: number; h: number }
  const prog = (src: string, names: string[]): Prog => { const p = gl.createProgram()!; gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, src)); gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p); return { p, u: Object.fromEntries(names.map((k) => [k, gl.getUniformLocation(p, k)])) }; };
  const tex = (f: number) => { const x = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, x); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v); return x; };
  const target = (o: Target | null, w: number, h: number, f: number): Target => { if (o && o.w === w && o.h === h) return o; if (o) { gl.deleteTexture(o.tex); gl.deleteFramebuffer(o.fb); } const x = tex(f); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); const fb = gl.createFramebuffer()!; gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x, 0); return { tex: x, fb, w, h }; };
  let world: Prog, lit: Prog, end: Prog, A: Target | null = null, B: Target | null = null, C: Target | null = null, top: WebGLTexture;
  const boot = () => { A = B = C = null; world = prog(fs, ["r", "flash", "bolt", ...names]); lit = prog(LIT, ["a", "b", "px", "md"]); end = prog(END, ["a", "b", "g", "r", "t", "ca", "zb", "heat", "f", "hz", "amt", "zc", "s0", "s1", "s2", "s3", "edge"]); top = tex(gl.NEAREST); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); };
  boot(); const lost = (e: Event) => e.preventDefault(); canvas.addEventListener("webglcontextlost", lost); canvas.addEventListener("webglcontextrestored", boot);
  const pass = (o: Target | null, w: number, h: number) => { gl.bindFramebuffer(gl.FRAMEBUFFER, o ? o.fb : null); gl.viewport(0, 0, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3); }, bind = (i: number, x: WebGLTexture) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); };
  return {
    /** Paints the world, straight to the screen or, with `off`, aside for `finish`. */
    draw(s: StageState | Record<string, number | number[]>, w: number, h: number, off: boolean) { if (off) A = target(A, w, h, gl.NEAREST); gl.useProgram(world.p); const U = world.u; gl.uniform2f(U.r, w, h); const S = s as unknown as Record<string, number>; for (const k of names) gl.uniform1f(U[k], S[k]); gl.uniform4fv(U.flash, s.flash as number[]); gl.uniform3fv(U.bolt, s.bolt as number[]); pass(off ? A : null, w, h); },
    /** Lays the drawn field over the world and finishes the picture. */
    finish(field: HTMLCanvasElement, s: PostState) {
      const W = canvas.width, H = canvas.height, w = max(8, W >> 2), h = max(8, H >> 2); if (!A) return; bind(1, top); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, field); B = target(B, w, h, gl.LINEAR); C = target(C, w, h, gl.LINEAR);
      gl.useProgram(lit.p); gl.uniform1i(lit.u.a, 0); gl.uniform1i(lit.u.b, 1); gl.uniform2f(lit.u.px, 1 / w, 1 / h); bind(1, top); for (const [m, from, to] of [[0, A, B], [1, B, C], [2, C, B]] as const) { bind(0, from.tex); gl.uniform1f(lit.u.md, m); pass(to, w, h); }
      const u = end.u; gl.useProgram(end.p); bind(0, A.tex); bind(1, top); bind(2, B.tex); gl.uniform1i(u.a, 0); gl.uniform1i(u.b, 1); gl.uniform1i(u.g, 2); gl.uniform2f(u.r, W, H); for (const k of ["t", "f", "hz", "ca", "zb", "heat", "amt"] as const) gl.uniform1f(u[k], s[k]); gl.uniform2f(u.zc, s.zc[0], s.zc[1]); gl.uniform3fv(u.edge, s.edge); for (let i = 0; i < 4; i++) gl.uniform4fv(u[`s${i}`], s.shocks[i] ?? [0, 0, 0, 0]); pass(null, W, H);
    },
    stop() { canvas.removeEventListener("webglcontextlost", lost); canvas.removeEventListener("webglcontextrestored", boot); gl.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
}
const { max } = Math;
