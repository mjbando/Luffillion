/** The festival's living backdrop: sky, clouds, sun and sea in one small shader, from bright noon to a stormy night. */
const VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
const FS = `precision highp float;
uniform vec2 r;uniform float t,d,hz,sx,storm,whirl,rush,boom;uniform vec3 sun;uniform vec4 flash;
#define R(a) mat2(cos(a),-sin(a),sin(a),cos(a))
float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+1.),u.x),u.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+vec2(17.,9.);a*=.5;}return s;}
float b8(vec2 p){p=floor(mod(p,4.));float x=p.x,y=p.y;float v=mod(x+y*2.+mod(x,2.)*mod(y,2.)*7.+floor(x/2.)*3.+floor(y/2.)*5.,16.);return v/16.-.47;}
vec3 pal(vec3 a,vec3 b,vec3 c,vec3 e){float k=clamp(d,0.,3.);return k<1.?mix(a,b,k):k<2.?mix(b,c,k-1.):mix(c,e,k-2.);}
vec3 sunc(){return pal(vec3(1.,.97,.82),vec3(1.,.84,.48),vec3(1.,.52,.30),vec3(.72,.84,1.));}
vec3 sky(vec2 p){
 float y=clamp(p.y/230.,0.,1.);
 vec3 top=pal(vec3(.07,.33,.80),vec3(.16,.36,.80),vec3(.15,.08,.40),vec3(.012,.02,.09)),mid=pal(vec3(.26,.65,.97),vec3(.62,.68,.88),vec3(.80,.24,.42),vec3(.04,.09,.27)),low=pal(vec3(.80,.96,1.),vec3(1.,.86,.60),vec3(1.,.66,.36),vec3(.14,.27,.50));
 vec3 o=y<.38?mix(low,mid,y/.38):mix(mid,top,(y-.38)/.62);
 vec3 sc=sunc();vec2 q=p-sun.xy;float dd=length(q),a=atan(q.y,q.x);
 float nite=smoothstep(2.3,3.,d);vec2 s=floor(p*.5);o+=vec3(.8,.9,1.)*step(.991,h(s))*(.35+.65*sin(t*(1.+3.*h(s+2.))+h(s+5.)*40.))*nite*step(0.,p.y);
 o+=sc*(exp(-max(dd-sun.z,0.)/60.)*.34+exp(-max(dd-sun.z,0.)/16.)*.4)*(1.-storm*.8);
 o+=sc*.12*pow(n(vec2(a*6.+t*.03,2.)),2.)*exp(-dd/170.)*2.*(1.-nite)*(1.-storm);
 float dsc=smoothstep(sun.z+.7,sun.z-.7,dd);vec3 face=mix(sc*1.15,mix(vec3(.55,.66,.86),vec3(1.),smoothstep(.35,.6,fb(q/sun.z*2.2+3.))),nite);o=mix(o,face,dsc*(1.-storm*.85));
 // two decks of cumulus: lit from the sun's side, flat underneath
 for(int i=0;i<2;i++){float f=float(i);vec2 c=vec2(p.x*(.0105+f*.007)+t*(.006+f*.007)+sx*(.0009+f*.0012)+f*7.,p.y*(.020+f*.012)-f*1.5);float g=fb(c+vec2(0.,fb(c*2.+t*.01)*.35));float g2=fb(c+normalize(sun.xy-p+.01)*.10+vec2(0.,.05));float cv=smoothstep(.55-storm*.25+nite*.03,.64-storm*.16+nite*.03,g+(.16-abs(p.y-(120.-f*62.))/420.));
  float li=clamp(.55+(g-g2)*3.4,0.,1.);vec3 cs=pal(vec3(.60,.76,.93),vec3(.78,.62,.72),vec3(.42,.17,.42),vec3(.05,.08,.20)),cl=pal(vec3(1.),vec3(1.,.93,.78),vec3(1.,.62,.46),vec3(.28,.40,.68));vec3 cc=mix(cs,cl,li);cc=mix(cc,vec3(.05,.07,.13)+cl*.10*li,storm*.9);o=mix(o,cc,cv*(.94-.25*f)*smoothstep(-2.,14.,p.y)*(1.-dsc*.72));}
 float L=storm*pow(n(vec2(t*5.,p.x*.01+40.)),14.)*3.;o+=vec3(.6,.8,1.)*(L+boom);
 return o;}
vec3 sea(vec2 p){
 float y=-p.y+1.5,z=120./y,X=(p.x+sx*.0)*z,Z=z*22.;
 vec2 w=vec2(p.x*(z*.040+.030),Z*.085+y*.055);w.x+=sx*.03;
 float dist=1.;vec2 wc=vec2(p.x,(p.y+62.)*2.7);float wr=length(wc);float ring=0.;
 if(whirl>0.){float an=whirl*(3.4*exp(-wr/52.)*3.+t*1.6*exp(-wr/120.));vec2 v=R(an)*wc;float sp=atan(v.y,v.x);ring=whirl*smoothstep(150.,20.,wr);w=mix(w,vec2(sp*2.6+log(wr+4.)*4.2,log(wr+4.)*5.),ring);dist=1.-.92*whirl*smoothstep(46.,4.,wr);}
 float tt=t*(1.+storm*1.2);float a=fb(w*vec2(1.,1.7)+vec2(tt*.10,-tt*.42)),b=fb(w*vec2(2.3,3.6)+vec2(-tt*.16,-tt*.7)+a*1.4);float v=a*.6+b*.5;
 vec3 deep=pal(vec3(.015,.17,.45),vec3(.05,.20,.42),vec3(.12,.05,.27),vec3(.008,.03,.10)),mid=pal(vec3(.04,.42,.74),vec3(.14,.42,.62),vec3(.44,.14,.38),vec3(.02,.12,.27)),hi=pal(vec3(.36,.86,.96),vec3(.80,.84,.72),vec3(1.,.50,.42),vec3(.17,.42,.64));
 deep=mix(deep,vec3(.01,.05,.08),storm*.7);mid=mix(mid,vec3(.03,.17,.22),storm*.7);hi=mix(hi,vec3(.20,.50,.52),storm*.7);
 vec3 o=mix(deep,mid,smoothstep(.30,.60,v));o=mix(o,hi,smoothstep(.60,.80,v)*(.65+.35*b));
 float fo=smoothstep(.70,.76,v+.08*n(w*9.+tt))*smoothstep(1.,24.,y);o=mix(o,pal(vec3(1.),vec3(1.,.97,.86),vec3(1.,.82,.74),vec3(.66,.82,.95)),fo*.8);
 vec3 re=sky(vec2(p.x+(b-.5)*30.,y*1.5+6.));o=mix(o,re,.44*exp(-y/34.)+.06);
 float gx=abs(p.x-sun.x*.9+(b-.5)*26.)/(7.+y*.34);float gl=smoothstep(1.,.1,gx)*smoothstep(.50,.68,b+.1*sin(p.y*2.1+tt*3.));o+=sunc()*gl*1.1*(1.-storm*.75);
 if(whirl>0.){o*=dist;o+=vec3(.05,.95,.62)*whirl*exp(-wr/17.)*(.8+.3*sin(t*5.));float arm=smoothstep(.62,.72,fb(vec2(w.x*1.2,w.y*.8-t*1.2)))*ring;o=mix(o,vec3(.75,.98,.95),arm*.6*smoothstep(8.,44.,wr));}
 o=mix(o,sky(vec2(p.x,1.)),smoothstep(7.,0.,y)*.7);return o;}
void main(){vec2 p=vec2(gl_FragCoord.x-r.x*.5,gl_FragCoord.y-(r.y-hz));vec3 c=p.y>=0.?sky(p):sea(p);
 if(rush>0.){vec2 q=p-vec2(20.,-30.);float a=atan(q.y,q.x);c+=vec3(1.)*rush*.3*step(.86,n(vec2(a*42.,floor(t*22.))))*smoothstep(80.,190.,length(q));}
 c+=flash.rgb*flash.a;vec2 v=gl_FragCoord.xy/r-.5;c*=1.-.42*dot(v,v)*1.4;c=c/(1.+c*.16)*1.12;
 c=floor(c*30.+.5+b8(gl_FragCoord.xy))/30.;gl_FragColor=vec4(c,1.);}`;
export interface SkyState { t: number; d: number; hz: number; sx: number; storm: number; whirl: number; rush: number; boom: number; sun: number[]; flash: number[] }
export function makeSky(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, depth: false, powerPreference: "high-performance" }); if (!gl) return null;
  const sh = (k: number, s: string) => { const o = gl.createShader(k)!; gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  let U: Record<string, WebGLUniformLocation | null> = {};
  const boot = () => { const P = gl.createProgram()!; gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P); gl.useProgram(P); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(P, "p"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); U = Object.fromEntries(["r", "t", "d", "hz", "sx", "storm", "whirl", "rush", "boom", "sun", "flash"].map((k) => [k, gl.getUniformLocation(P, k)])); };
  boot(); const lost = (e: Event) => e.preventDefault(); canvas.addEventListener("webglcontextlost", lost); canvas.addEventListener("webglcontextrestored", boot);
  return {
    draw(s: SkyState) { gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(U.r, canvas.width, canvas.height); for (const k of ["t", "d", "hz", "sx", "storm", "whirl", "rush", "boom"] as const) gl.uniform1f(U[k], s[k]); gl.uniform3fv(U.sun, s.sun); gl.uniform4fv(U.flash, s.flash); gl.drawArrays(gl.TRIANGLES, 0, 3); },
    stop() { canvas.removeEventListener("webglcontextlost", lost); canvas.removeEventListener("webglcontextrestored", boot); gl.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
}
