/** The Colosseum's sky and ring, painted by one shader at sprite resolution. `f` runs through the four acts of the day: a golden afternoon, torchlit night, the cage, and the last sunset. */
export const SKY = `precision highp float;
uniform vec2 r;uniform float t,f,beat,hz,dark,cx,cage,wind,glory;uniform vec4 flash;uniform vec3 bolt;
float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+1.),u.x),u.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+vec2(17.,9.);a*=.5;}return s;}
float b8(vec2 p){p=floor(mod(p,4.));float x=p.x,y=p.y;float v=mod(x+y*2.+mod(x,2.)*mod(y,2.)*7.+floor(x/2.)*3.+floor(y/2.)*5.,16.);return v/16.-.47;}
vec3 pal(float k,vec3 a,vec3 b,vec3 c,vec3 d){k=clamp(k,0.,3.);return k<1.?mix(a,b,k):k<2.?mix(b,c,k-1.):mix(c,d,k-2.);}
float wt(float a){return max(0.,1.-abs(f-a));}
vec3 sky(vec2 p){
 float y=clamp(p.y/340.,0.,1.);float day=wt(0.),nt=wt(1.),cg=wt(2.),end=wt(3.);
 vec3 lo=pal(f,vec3(1.05,.78,.46),vec3(.16,.20,.46),vec3(.52,.07,.11),vec3(1.20,.50,.20)),mi=pal(f,vec3(.42,.70,.90),vec3(.055,.075,.24),vec3(.26,.02,.09),vec3(.62,.17,.30)),up=pal(f,vec3(.10,.38,.74),vec3(.014,.018,.085),vec3(.07,.004,.05),vec3(.13,.05,.27));
 vec3 o=mix(mix(lo,mi,smoothstep(.05,.45,y)),up,smoothstep(.40,1.,y));
 // stars, and the river of them behind the palace
 float dk=nt+.5*cg;vec2 s=floor(p*.5);float st=step(.988,h(s))*(.35+.65*sin(t*(1.+3.*h(s+2.))+h(s+5.)*40.));float mw=exp(-pow((p.y-190.-p.x*.42)/62.,2.));o+=vec3(.55,.45,1.)*mw*fb(p*.018+3.)*.42*nt;o+=vec3(.9,.92,1.)*(max(st,0.)+step(.955,h(s+9.))*mw*.35)*smoothstep(.14,.5,y)*dk;
 // the sun: high to one side at first, sinking right behind the palace at the end
 vec2 sp=mix(vec2(118.,205.),vec2(0.,128.),end/(day+end+.001));float R0=mix(22.,104.,end/(day+end+.001)),d=length(p-sp),a=atan(p.y-sp.y,p.x-sp.x),sn=day+end;
 float ray=.55+.45*n(vec2(a*7.+t*.05,t*.12))*n(vec2(a*17.,-t*.2+4.));vec3 sc=mix(vec3(1.2,.95,.55),vec3(1.5,.55,.16),end);
 o+=sc*sn*(exp(-max(d-R0,0.)/(40.+22.*end))*ray*(mix(.50,.42,end)+.10*beat)+mix(.12,.14,end)*exp(-max(d-R0,0.)/150.));o=mix(o,mix(vec3(1.5,1.32,.86),vec3(1.75,.62+.5*clamp((p.y-sp.y)/R0*.5+.5,0.,1.),.24),end),smoothstep(R0+.7,R0-.7,d)*sn);
 if(end>.01){float bar=step(.62,fract((p.y-sp.y)*.085+t*.12))*smoothstep(sp.y+10.,sp.y-R0,p.y);o=mix(o,mix(mi,lo,.4),bar*smoothstep(R0,R0-1.,d)*end*.75);}
 // the moon: white at night, an eye once the cage is down
 vec2 mq=p-vec2(-112.,212.);float md=length(mq),M=28.;vec3 mc=pal(f,vec3(1.),vec3(.82,.90,1.10),vec3(1.4,.16,.14),vec3(1.4,.3,.2));float mn=nt+cg;float cr=fb(mq*.075+3.);
 o+=mc*exp(-max(md-M,0.)/28.)*.24*mn;o=mix(o,mc*mix(.40,.86,smoothstep(.30,.58,cr))*(1.-.25*dot(mq/M,mq/M)),smoothstep(M+.7,M-.7,md)*mn);
 // clouds, lit from wherever the light is
 vec2 c=vec2(p.x*.0066+t*(.010+.03*wind),p.y*.0165);float m=fb(c+1.2*vec2(fb(c*1.3+vec2(t*.012,3.)),fb(c+vec2(8.,-t*.012)))),m2=fb(c+vec2(.05,.09)+1.2*vec2(fb(c*1.3+vec2(t*.012,3.)),fb(c+vec2(8.,-t*.012))));
 float den=smoothstep(.55-.06*cg,.76,m+.10*(1.-y)-.05*nt),lit=clamp((m-m2)*7.+.55,0.,1.);vec3 cd=mix(pal(f,vec3(.66,.62,.76),vec3(.05,.065,.19),vec3(.14,.01,.05),vec3(.46,.13,.24)),pal(f,vec3(1.22,1.10,.92),vec3(.26,.32,.60),vec3(.72,.10,.12),vec3(1.5,.66,.26)),lit);o=mix(o,cd,den*(.82-.25*nt)*smoothstep(0.,.10,y));
 // the cage: strings of light falling from one point, far above the palace
 if(cage>0.){vec2 q=p-vec2(0.,430.);float an=atan(q.x,-q.y),L=length(q),k=an*22.,id=floor(k),fr=abs(fract(k)-.5)*L/22.,on=step(1.-cage,h(vec2(id,3.))),fall=smoothstep(0.,40.,L-560.*(1.-cage));vec3 sw=vec3(1.1,.94,.98);float shine=.45+.55*pow(n(vec2(id*3.1,L*.012+t*1.7)),2.);o+=sw*(smoothstep(1.05,.35,fr)*.75+exp(-fr*.9)*.16)*on*shine*(1.-fall*0.)*(.75+.4*beat)*smoothstep(560.*cage+30.,560.*cage-10.,L);o+=vec3(1.2,.5,.6)*exp(-length(p-vec2(0.,330.))/60.)*.5*cage;}
 // a bird of prey's shadow of light for the winner
 o+=vec3(1.4,1.02,.42)*glory*exp(-abs(p.x)/(26.+p.y*.10))*(.45+.25*n(vec2(p.x*.09,p.y*.02-t*1.6)));
 o+=vec3(.9,.9,1.4)*bolt.z*exp(-abs(p.x-bolt.x)/90.)*(.25+.9*m);
 return o;}
vec3 ground(vec2 p){
 float y=max(1.,-p.y),d=6812./y,X=p.x*d/262.,Z=d-122.,R=length(vec2(X,Z)),A=atan(X,-Z);float day=wt(0.),nt=wt(1.),cg=wt(2.),end=wt(3.),q=d/262.;
 vec3 li=pal(f,vec3(1.12,1.,.84),vec3(.40,.46,.80),vec3(.70,.42,.50),vec3(1.12,.76,.62));
 // raked sand out to the wall
 float g=fb(vec2(X*.11,Z*.11)),gr=n(vec2(p.x*.9,p.y*1.6)),rake=.5+.5*sin(R*.62+2.4*n(vec2(X*.05,Z*.05)));vec3 sand=mix(vec3(.50,.33,.18),vec3(.98,.76,.46),.30+.42*g+.16*rake+.14*(gr-.5));
 vec3 c=sand;
 // the ditch: deep green water with the crowd shivering in it
 float w=smoothstep(171.,169.,R)*smoothstep(97.,99.,R);if(w>0.){float rp=sin(R*.5-t*2.2+4.*n(vec2(X*.05+t*.2,Z*.05)))*.5+.5,sp=n(vec2(X*.16+t*.5,Z*.5-t*.3));vec3 deep=pal(f,vec3(.02,.26,.32),vec3(.015,.09,.20),vec3(.09,.012,.06),vec3(.16,.08,.14)),ref=pal(f,vec3(.36,.68,.72),vec3(.20,.34,.70),vec3(.42,.08,.16),vec3(1.05,.42,.18));vec3 wc=mix(deep,ref,.22+.38*rp*sp);float cr=step(.60,n(vec2(floor(p.x*.33),floor(R*.35)+floor(t*5.))));wc+=ref*cr*.10;float gl=smoothstep(.80,.92,n(vec2(X*.35-t*.4,Z*1.1+t*.5)));wc+=pal(f,vec3(1.1,1.,.8),vec3(.6,.72,1.1),vec3(1.1,.3,.3),vec3(1.4,.8,.35))*gl*.75;wc*=1.-.55*smoothstep(160.,170.,R)-.35*smoothstep(108.,98.,R);c=mix(c,wc/max(li,.3),w);}
 // coping stones on both banks
 float k1=smoothstep(178.,176.5,R)*smoothstep(168.,169.5,R),k2=smoothstep(98.5,97.,R)*smoothstep(89.,90.5,R),kb=max(k1,k2);float cn=fract(A*(k1>k2?18.:11.));vec3 cs=mix(vec3(.46,.38,.36),vec3(.94,.84,.70),.55+.35*n(vec2(A*40.,R*.4)));cs*=.45+.55*smoothstep(.0,.05,min(cn,1.-cn));c=mix(c,cs,kb);
 // the ring: rings of cut stone round a sun of red and gold
 float s=smoothstep(90.5,89.5,R);if(s>0.){float ro=floor(R/14.),fr=fract(R/14.),nn=max(6.,floor(ro*7.)),of=mod(ro,2.)*.5,fa=fract(A/6.2832*nn+of),id=floor(A/6.2832*nn+of);float jw=.55*q+.35,e=min(min(fr,1.-fr)*14.,min(fa,1.-fa)*6.2832/nn*R);float th=h(vec2(id,ro));vec3 st=mix(vec3(.56,.43,.36),vec3(.92,.78,.62),.32+.40*th+.30*(n(vec2(X*.5,Z*.5))-.5));st*=1.+.10*(gr-.5);float jt=smoothstep(jw*1.6,jw*.4,e);st=mix(st,st*.36,jt);st+=.13*smoothstep(jw*3.2,jw*1.6,e)*(1.-jt)*step(fr,.5);
  // old cuts and scuffs
  float cut=smoothstep(.83,.88,n(vec2(X*.22+Z*.9,X*.06-Z*.05)))*step(.5,n(vec2(X*.09,Z*.09+7.)));st*=1.-.3*cut;
  float pt=abs(fract(A/6.2832*16.+.5)-.5)*2.,rr=26.+16.*(1.-pt)*step(.0,1.);float sunr=smoothstep(rr+.8,rr-.8,R),core=smoothstep(19.5,18.5,R),rim=smoothstep(1.6,.6,abs(R-21.5)),rm2=smoothstep(1.8,.8,abs(R-86.)),rm3=smoothstep(1.2,.5,abs(R-62.));
  vec3 red=vec3(.72,.11,.12)*(.82+.3*n(vec2(X*.6,Z*.6))),au=mix(vec3(.60,.32,.07),vec3(1.25,.86,.30),.5+.5*sin(A*3.+1.+t*.2));st=mix(st,mod(floor(A/6.2832*32.),2.)<.5?red:au*.82,sunr*(1.-.25*jt));st=mix(st,red*.8,core);st=mix(st,au,max(rim,max(rm2,rm3)));
  float bull=smoothstep(1.4,.5,abs(length(vec2(X,(Z+9.)*1.0))-11.))*step(Z,-7.);float hd=smoothstep(6.2,5.2,length(vec2(X*1.25,Z-1.5)));st=mix(st,au*1.05,max(bull,hd)*core);
  c=mix(c,st,s);c+=pal(f,vec3(1.,.7,.2),vec3(1.,.55,.18),vec3(1.2,.12,.16),vec3(1.5,.55,.12))*(max(rim,max(rm2,rm3)))*s*(.10+.55*beat*(nt+cg+end)*.6+.6*glory);}
 c*=li;
 // light on the floor: torches at night, a low sun at the end
 c+=vec3(1.,.48,.14)*(nt+.7*cg)*.30*exp(-abs(R-150.)/42.)*(.8+.2*n(vec2(t*6.,A*3.)));c+=vec3(1.5,.62,.18)*end*.30*exp(-abs(p.x)/(30.+y*1.5));c+=vec3(1.3,1.1,.7)*glory*.5*exp(-pow(R/60.,2.));
 float sh=smoothstep(26.,16.,y);c*=1.-.45*sh;
 c+=vec3(.9,.9,1.4)*bolt.z*.4*exp(-abs(p.x-bolt.x)/60.);return c;}
void main(){vec2 p=vec2(gl_FragCoord.x-r.x*.5-cx,gl_FragCoord.y-(r.y-hz));vec3 c=p.y>=-1.?sky(p):ground(p);
 c*=1.-dark;c+=flash.rgb*flash.a;vec2 v=gl_FragCoord.xy/r-.5;c*=1.-.55*dot(v,v);
 c=c/(1.+c*.28)*1.16;c=pow(max(c,0.),vec3(.92));float dq=b8(gl_FragCoord.xy);c=floor(c*32.+.5+dq)/32.;gl_FragColor=vec4(c,1.);}`;
export const SKY_NAMES = ["t", "f", "beat", "hz", "dark", "cx", "cage", "wind", "glory"] as const;
