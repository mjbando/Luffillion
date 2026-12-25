/** The live arena behind the fight: one small shader paints the sky, the Abyss and the mirror floor at sprite resolution. */
const VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
const FS = `precision highp float;
uniform vec2 r;uniform float t,f,beat,eye,sun,crack,hz,dark,rush,cx,sway,seal;uniform vec4 flash;uniform vec2 look;uniform vec3 moon;
#define R(a) mat2(cos(a),-sin(a),sin(a),cos(a))
float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+1.),u.x),u.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+vec2(17.,9.);a*=.5;}return s;}
float b8(vec2 p){p=floor(mod(p,4.));float x=p.x,y=p.y;float v=mod(x+y*2.+mod(x,2.)*mod(y,2.)*7.+floor(x/2.)*3.+floor(y/2.)*5.,16.);return v/16.-.47;}
float seg(float d,float w){return smoothstep(w,0.,abs(d));}
vec3 pal(float k,vec3 a,vec3 b,vec3 c,vec3 d){k=clamp(k,0.,3.);return k<1.?mix(a,b,k):k<2.?mix(b,c,k-1.):mix(c,d,k-2.);}
vec3 sky(vec2 p){
 vec2 q=p-moon.xy;float d=length(q),a=atan(q.y,q.x),sw=smoothstep(.6,2.,f);
 vec2 w=R(sw*(1.6*exp(-d/90.)*2.+t*.05))*q;w=mix(q,w,sw);
 float sp=t*(.018+.03*f)+rush*.6;
 vec2 c=w*vec2(.0105,.019)*(1.-.25*sw)+vec2(sp,-sp*.25);
 float g=fb(c+1.6*vec2(fb(c+vec2(t*.02,3.)),fb(c+vec2(8.,-t*.015))));
 float g2=fb(w*vec2(.03,.045)+vec2(-sp*2.,g*3.));
 vec3 lo=pal(f,vec3(.012,.022,.075),vec3(.06,.008,.045),vec3(.018,.003,.02),vec3(.03,.004,.01));
 vec3 mi=pal(f,vec3(.05,.14,.32),vec3(.36,.035,.14),vec3(.20,.012,.07),vec3(.32,.05,.02));
 vec3 hi=pal(f,vec3(.38,.66,.92),vec3(.95,.30,.34),vec3(.78,.09,.16),vec3(1.05,.46,.12));
 float m=smoothstep(.30,.78,g)*.9+.35*(g2-.45);
 vec3 o=mix(lo,mi,smoothstep(.0,.55,m));o=mix(o,hi,smoothstep(.5,1.05,m)*(.55+.45*g2));
 // stars: they are pulled toward the hole as the hall falls
 vec2 s=floor(p*.5);float st=step(.9935,h(s))*(.4+.6*sin(t*(1.+3.*h(s+2.))+h(s+5.)*40.));o+=vec3(.7,.8,1.)*max(st,0.)*(1.-smoothstep(.1,.5,m))*(1.-.5*sw);
 // light pouring from the disc
 float R0=moon.z;vec3 lc=pal(f,vec3(.45,.75,1.1),vec3(1.2,.16,.24),vec3(1.0,.06,.16),vec3(1.4,.55,.12));
 float rays=.55+.45*pow(n(vec2(a*7.,t*.25)),2.)+.35*n(vec2(a*21.,-t*.4));
 o+=lc*exp(-max(d-R0,0.)/(26.+10.*beat))*rays*(.62+.3*beat);
 // I moon, II eclipse, III black hole with a burning ring, IV her eye
 float in_=smoothstep(R0+.8,R0-.8,d);
 vec2 mq=q/R0;float cr=fb(mq*2.6+4.);vec3 mo=mix(vec3(.42,.58,.78),vec3(.95,1.02,1.05),smoothstep(.30,.62,cr))*(1.-.28*dot(mq,mq))*(.92+.1*sin(t*.4));
 vec3 ec=vec3(.012,.0,.012)+vec3(.35,.02,.06)*pow(clamp(d/R0,0.,1.),7.);
 float disc=fb(vec2(cos(a+d*.03-t*.7),sin(a+d*.03-t*.7))*2.4+d*.05);vec3 bh=vec3(.0);
 vec3 dc=mix(mo,ec,smoothstep(.25,.8,f));dc=mix(dc,bh,smoothstep(1.3,1.8,f));
 o=mix(o,dc,in_);
 float rg=smoothstep(.25,.9,f);o+=lc*1.5*exp(-abs(d-R0)*.42)*rg*(.6+.8*disc);
 if(f>1.2){float k=smoothstep(1.2,1.9,f);vec2 e=vec2(q.x,q.y*3.6-q.x*.35);float ed=length(e);float rr=smoothstep(R0*1.0,R0*1.35,ed)*smoothstep(R0*2.7,R0*1.5,ed);float an=atan(e.y,e.x);float br=fb(vec2(cos(an-t*.9+ed*.012),sin(an-t*.9+ed*.012))*3.2+vec2(0.,ed*.09));float fr=step(0.,-q.y*3.6+q.x*.35)*1.;float vis=mix(1.-in_,1.,fr);o+=vec3(1.6,.32,.16)*rr*br*br*2.6*k*vis*(1.-eye*.8);}
 // black flame tongues licking inwards from the rim of the world
 if(f>1.5){float k=smoothstep(1.5,2.2,f);vec2 av=vec2(cos(a),sin(a));float e=fb(av*2.6+vec2(d*.02-t*.35,t*.3))+.35*n(av*9.+vec2(0.,d*.06-t*1.4));float bf=smoothstep(.62,.9,e*smoothstep(80.,230.,d)*1.5);o=mix(o,vec3(.006,.0,.012),bf*k*.9);o+=vec3(.9,.10,.06)*smoothstep(.12,.0,abs(bf-.45))*k*.5;}
 if(eye>0.){vec2 e=q-look*5.;float W=R0*2.15,ex=abs(q.x)/W,hh=R0*1.02*eye*(1.-ex*ex)*(1.-.15*ex)+(n(vec2(q.x*.12,t*.6))-.5)*4.*eye;float op=smoothstep(1.,-1.,abs(q.y)-hh)*step(ex,1.);
  float ir=length(e),ia=atan(e.y,e.x),fbx=n(vec2(ia*18.,ir*.10-t*.5))*.6+n(vec2(ia*46.,ir*.2))*.4;
  vec3 wh=mix(vec3(.85,.42,.24),vec3(.12,.01,.02),smoothstep(R0*.6,R0*1.9,abs(q.x)))*(.55+.6*n(q*vec2(.05,.3)));
  vec3 iris=mix(vec3(2.4,1.15,.25),vec3(.75,.05,.04),smoothstep(R0*.15,R0*.72,ir))*(.4+1.1*fbx);iris*=1.-.85*smoothstep(R0*.66,R0*.74,ir);
  vec3 ey=mix(iris,wh,smoothstep(R0*.72,R0*.76,ir));float pu=length(e*vec2(1./(R0*(.13+.035*sin(t*1.3)+.05*beat)),1./(R0*.56)));ey*=smoothstep(.88,1.06,pu);ey+=vec3(2.,.8,.2)*exp(-abs(pu-1.)*8.)*.5;ey*=.4+.6*smoothstep(0.,14.,hh-abs(q.y));
  o=mix(o,ey,op);o+=vec3(1.6,.4,.12)*exp(-abs(abs(q.y)-hh)*.35)*step(ex,1.)*eye*(.5+.6*n(vec2(q.x*.2,t*2.)));}
 // distant lightning inside the clouds
 float L=pow(n(vec2(t*5.,p.x*.011+40.)),14.)*3.*smoothstep(.4,1.4,f);o+=lc*L*smoothstep(.35,.8,g);
 if(sun>0.){vec2 z=p-vec2(0.,hz>0.?250.:250.);float sd=length(z);o+=vec3(1.6,.75,.2)*sun*exp(-sd/90.)*.8;}
 return o;}
vec3 floor_(vec2 p){ // p.y<0: a mirror of black marble with a seal cut into it
 float y=-p.y+3.,z=150./y,X=(p.x)*z*.11,Z=z*16.;vec2 g=vec2(X*.115,Z*.052);
 float R1=length(vec2(p.x,(p.y+34.)*3.1)),A=atan((p.y+34.)*3.1,p.x);
 vec2 rp=vec2(p.x+(n(vec2(p.x*.06,p.y*.4+t*.6))-.5)*9.*(1.+beat),-p.y*1.7+6.);vec3 raw=sky(rp),ref=raw*smoothstep(150.,0.,y);
 float mb=fb(vec2(X*.3,Z*.09)+2.*fb(vec2(X*.13,Z*.05)));
 vec3 st=mix(vec3(.018,.022,.05),vec3(.07,.085,.16),mb)*pal(f,vec3(1.),vec3(1.3,.62,.8),vec3(1.0,.42,.6),vec3(1.3,.6,.4));
 vec2 q=abs(fract(g)-.5);float ln=smoothstep(.485,.5,max(q.x,q.y));float ck=mod(floor(g.x)+floor(g.y),2.);
 vec3 c=st*(.75+.4*ck)+ref*(.40+.18*ck)*(1.-ln);c*=1.-.6*ln;
 vec3 lc=pal(f,vec3(.30,.66,1.2),vec3(1.2,.12,.26),vec3(1.3,.06,.14),vec3(1.6,.55,.10));
 // the seal
 float li=0.;li+=seg(R1-128.,1.8)+seg(R1-116.,1.2)+seg(R1-74.,1.1);
 vec2 u=vec2(p.x,(p.y+34.)*3.1);u=R(t*.06)*u;for(int i=0;i<5;i++){vec2 k=R(6.28318*float(i)/5.)*u;li+=seg(k.y-116.*.309,1.4)*step(abs(k.x),116.*.951);}
 float gl=step(.55,n(vec2(floor((A+t*.06)*19.),3.)))*step(abs(R1-122.),4.)*step(.35,fract((A+t*.06)*19.));li+=gl*.8;
 c+=lc*min(li,1.4)*(.30+.34*beat+seal*1.3);c+=lc*exp(-abs(R1-122.)/16.)*(.05+.12*beat+seal*.35);
 // cracks open with her wounds
 if(crack>0.){vec2 v=vec2(p.x*.021,p.y*.062);float e=abs(fb(v*1.3+7.)-.5)+.35*abs(n(v*4.)-.5)+.02*smoothstep(-26.,0.,p.y);float k=smoothstep(.05*crack,.0,e-.004);c=mix(c,vec3(.0),smoothstep(.085*crack,0.,e-.004)*.75);c+=mix(lc,vec3(2.,1.2,.5),.35)*k*(.7+.5*beat);}
 // from the third form on the hall is an island over the Abyss
 float isl=smoothstep(1.35,1.95,f);if(isl>0.){float ed=R1+(n(vec2(A*7.,2.))-.5)*34.+(n(vec2(A*23.,5.))-.5)*14.;float lim=mix(620.,250.,isl);float o=smoothstep(lim,lim+2.,ed);vec2 vv=vec2(p.x*.8,p.y*2.2-90.);vec3 ab=sky(R(t*.03)*vv*1.1)*.42;ab=mix(raw,ab,smoothstep(0.,-46.,p.y));c=mix(c,ab,o);c+=lc*exp(-abs(ed-lim)*.22)*isl*.7*step(2.,y);c*=1.-.65*smoothstep(lim-26.,lim,ed)*(1.-o);}
 return c;}
void main(){vec2 p=vec2(gl_FragCoord.x-r.x*.5-cx,gl_FragCoord.y-(r.y-hz));vec3 c=p.y>=0.?sky(p):floor_(p);
 c*=1.-dark;c+=flash.rgb*flash.a;
 vec2 v=gl_FragCoord.xy/r-.5;c*=1.-.55*dot(v,v)*1.5;
 c=c/(1.+c*.32)*1.18;c=pow(max(c,0.),vec3(.88));
 float dq=b8(gl_FragCoord.xy);c=floor(c*26.+.5+dq)/26.;gl_FragColor=vec4(c,1.);}`;

export interface StageState { t: number; f: number; beat: number; eye: number; sun: number; crack: number; hz: number; dark: number; rush: number; cx: number; seal: number; flash: number[]; look: number[]; moon: number[] }
export function makeStage(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, depth: false, preserveDrawingBuffer: false, powerPreference: "high-performance" });
  if (!gl) return null;
  const sh = (k: number, s: string) => { const o = gl.createShader(k)!; gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  let U: Record<string, WebGLUniformLocation | null> = {};
  const boot = () => {
    const P = gl.createProgram()!; gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P); gl.useProgram(P);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(P, 0, "p"); gl.vertexAttribPointer(gl.getAttribLocation(P, "p"), 2, gl.FLOAT, false, 0, 0);
    U = Object.fromEntries(["r", "t", "f", "beat", "eye", "sun", "crack", "hz", "dark", "rush", "cx", "seal", "flash", "look", "moon"].map((k) => [k, gl.getUniformLocation(P, k)]));
  };
  boot();
  const lost = (e: Event) => e.preventDefault(); canvas.addEventListener("webglcontextlost", lost); canvas.addEventListener("webglcontextrestored", boot);
  return {
    draw(s: StageState) {
      gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(U.r, canvas.width, canvas.height);
      for (const k of ["t", "f", "beat", "eye", "sun", "crack", "hz", "dark", "rush", "cx", "seal"] as const) gl.uniform1f(U[k], s[k]);
      gl.uniform4fv(U.flash, s.flash); gl.uniform2fv(U.look, s.look); gl.uniform3fv(U.moon, s.moon); gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    stop() { canvas.removeEventListener("webglcontextlost", lost); canvas.removeEventListener("webglcontextrestored", boot); gl.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
}
