"""The music and sound of Last Stop, played on recorded instruments. Needs the sampler (real.py and its libraries) in the folder named by SAMPLER. score.py <out.mp3>"""
import sys,os; OUTF=os.path.abspath(sys.argv[1]); os.chdir(os.environ['SAMPLER']); sys.path.insert(0,'.')
src=open('film3.py').read(); exec(src[:src.index('A=None')]); src=open('film3.py').read()
END=17.; m=Mix(END)
# The film was cut again after the music was written: this says where each moment went.
def Z(t): return t-.9 if t<13.5 else t-.25
def A(x,t,v=1.,p=0.): m.add(x,Z(t) if t>=2.3 else t,v,p)
def ch(t,d,ns,v=.3,att=.03,h=1.,c=1.): [(A(sect('choir_aahs',n+12,d,1.,att,.3,4,.03,9),t,v*c*.8),A(sect('french_horn',n,d,1.,min(att,.04),.2,3),t,v*h),A(sect('trombone',n-12 if n>50 else n,d,1.,.015,.2,2),t,v*h*.8)) for n in ns]
def stab(t,ns,v=.4,d=.13): [(A(sect('trumpet',n,d,1.,0,.07,3),t,v),A(sect('trombone',n-12,d,1.,0,.07,2),t,v*.8)) for n in ns]
def rise(t,d,n0,v=.5): A(sect('tremolo_strings',n0,d,1.,d*.8,.05,3),t,v); A(sect('tremolo_strings',n0+7,d,1.,d*.9,.05,3),t,v*.8); A(whoosh(d,120,500,3800,a=.97),t,v)
def snare(v=1.): t=T(.26); x=hp(R.randn(len(t)),1500)*np.exp(-t*19)*.8+np.sin(TAU*190*t)*np.exp(-t*26)*.7; return np.stack([x,x],1)*v
def hat(o=0): t=T(.2 if o else .05); x=hp(R.randn(len(t)),7500)*np.exp(-t*(15 if o else 85)); return np.stack([x,x],1)*.5
def scratch(d=.2,up=1): t=T(d); f=np.interp(t/d,[0,.4,1],[260,1500,300] if up else [1300,340,1100]); x=np.sign(np.sin(TAU*np.cumsum(f)/SR))*.25+sweep(R.randn(len(t)),f*2.2,3.)*1.2; x=x*np.sin(np.pi*t/d)**.5; return np.stack([x,x],1)
def busHorn(d,v=1.): return pk(sum(sect('trombone',n,d,1.,.01,.1,2)+.8*sect('french_horn',n,d,1.,.01,.1,2) for n in(46,50,53,58)))*v
def bellDing(): return pk(note('tubular_bells',88,1.6,1.,0,.9)+.6*note('tubular_bells',84,1.6,1.,0,.9)*1)
def engine(d,a,b,v=1.): t=T(d); f=np.interp(t,[0,d],[a,b]); p=np.cumsum(f)/SR*TAU; x=np.tanh(1.6*sum(np.sin(p*k+k)/k**.7 for k in(.5,1,1.5,2,3,4,6)))+.4*lp(R.randn(len(t)),900); x=lp(x,2600); return np.stack([x,np.roll(x,200)],1)*v*.5
def crowd(d,up=.3):
    t=T(d); y=sum(g*bp(R.randn(len(t)),f*.65,f*1.35) for f,g in((520,1),(1050,.8),(1900,.5),(3000,.2)))
    for _ in range(int(d*6)): a=R.rand()*d*.8; w=T(.25+R.rand()*.3); s=np.sin(TAU*((650+R.rand()*600)*w+R.choice([-1,1])*280*w*w))*np.sin(np.pi*w/w[-1])**2*.3; i=int(a*SR); n=min(len(s),len(y)-i); y[i:i+n]+=s[:n]
    y=y*np.minimum(1,t/up); return pk(np.stack([y,np.roll(y,500)],1))
Q=60/140; bass=lambda n,d,v=.5: (lambda t: np.tanh(lp(saw(np.full(len(t),440*2**((n-69)/12))),620)*2.2)*np.minimum(1,t/.004)*np.minimum(1,(t[-1]-t)/.02)*v)(T(d))
def beatbar(t0,t1,roots,v=1.,half=False):
    i=0; t=t0
    while t<t1-.02:
        A(kick(),t,.95*v); (i%2==1) and A(snare(),t,.75*v); [A(hat(j==2),t+j*Q/4,(.55 if j==2 else .32)*v,.3) for j in range(4) if t+j*Q/4<t1]; r=roots[(i//2)%len(roots)]; [A(np.stack([bass(r,Q/4*.9)]*2,1),t+j*Q/4,.5*v) for j in(0,2,3) if t+j*Q/4<t1]; i+=1; t+=Q
# the road, rain, somebody humming
t=T(1.5); rn=hp(R.randn(len(t)),2600)*.05*np.interp(t,[0,.12,1.3,1.5],[0,1,1,0]); A(np.stack([rn,np.roll(rn,777)],1),0,1.); A(sect('contrabass',38,1.45,1.,.1,.2,3),0,.6); A(sect('voice_oohs',57,1.4,1.,.4,.2,4),0,.3); A(big(.7,.9),.02,.6)
for i,(a,n) in enumerate(((.06,62),(.27,69),(.49,67),(.7,65),(.91,69),(1.12,74))): A(note('orchestral_harp',n+12,.8,1.,0,.4),a,.5,(-1)**i*.4); A(sect('cello',n-12,.25,1.,.02,.1,2),a,.22)
[A(kick(),k*Q,.35) for k in(1,2,2.5)]; [A(S(f'metal_hit_0{R.randint(1,6)}',2.2,.12),a,.12,-.7) for a in(.2,.29,.5)]; rise(.74,.66,62,.6)
# he ties it
A(sect('tremolo_strings',74,.7,1.,.5,.03,3),2.3,.4); [A(big(.8,.5),2.3+i*.24,.5+.1*i) for i in range(3)]; A(whoosh(.68,300,900,2600,a=.96),2.33,.6); A(S('Swish 3',.5,.5),2.62,.5)
A(clang(.7,900,1),3.02,.7); A(boom(.6,150,50,3),3.02,.8); A(snare(),3.02,.8); A(S('spell_fire_01',1.1,1.1,rel=.5),3.26,.9); A(boom(1.3,130,32,4),3.28,1.2); A(S(GONG[0],.8,2.4,rel=1.2),3.28,.7); A(crash(),3.28,.6); ch(3.28,.62,(38,45,50,53,57),.45); A(roarR(1.,.5,2,.7),3.3,.45); [A(S('Twirl 1',1.6+.1*i,.3),3.3+i*.1,.3,(-1)**i*.8) for i in range(3)]
# and lets it go
A(big(1.1,.3),3.95,1.2); A(scratch(.2),3.95,.7); A(whoosh(.24,700,3600,900,a=.3),4.13,1.1); A(boom(.9,150,36,4),4.15,1.1); A(crash(),4.15,.5); [A(whoosh(.14,900+i*200,2600+i*250,1100,a=.5),4.3+i*.082,.6,(-1)**i*.6) for i in range(5)]; [A(scratch(.09,i%2),4.3+i*.082,.22,(-1)**i*.5) for i in range(5)]
stab(4.15,(62,65,69),.42); stab(4.36,(62,65,69),.3); stab(4.57,(60,64,67),.4); A(S('Swish 5',.7,.3),4.74,.7); A(clang(.8,500,2),4.77,.6); A(boom(1.,140,34,4),4.77,1.2); A(S('slam_01',.8,1.,rel=.5),4.77,.8); A(crash(),4.77,.6); stab(4.77,(65,69,74),.55,.4); ch(4.77,.45,(38,45,50),.35); [A(scratch(.1,i%2),5.02+i*.09,.3,(-1)**i*.4) for i in range(3)]
# stop requested
A(sect('contrabass',38,.4,1.,.02,.1,3),5.3,.5); A(whoosh(.3,300,900,2600,a=.95),5.4,.5); A(bellDing(),5.7,1.); A(bellDing(),5.93,.55,.3); A(hat(1),5.7,.6); rise(5.72,.4,69,.6)
A(boom(1.5,160,28,4),6.12,1.3); A(S('rocket_01',.7,1.4,rel=.7),6.12,.8); A(whoosh(.9,700,3200,6500,a=.7),6.12,1.); A(crash(),6.12,.6); [A(sect('string_ensemble_1',n,.1,1.,0,.05,3),6.14+i*.043,.5) for i,n in enumerate((50,53,57,62,65,69,74,77,81,86,89))]; A(rockR(1.,.7),6.14,.5)
def click(): # his mouse: down, and up again
    t=T(.12); x=hp(R.randn(len(t)),1800)*(np.exp(-t*420)+.7*np.exp(-np.maximum(0,t-.055)*520)*(t>.055))+np.sin(TAU*2900*t)*np.exp(-t*300)*.5; return pk(np.stack([x,x],1))
m.add(click(),4.79,1.1); m.add(click(),15.47,.8); m.add(S('Swish 4',1.4,.12),15.35,.3)
# round the moon: the tune
beatbar(6.6,9.19,(38,34,41,36)); A(whoosh(.5,400,2600,700,a=.6),6.6,.7,-.6); A(engine(1.7,70,150),6.6,.5); [A(whoosh(.55,300,1700,500,a=.5),x,.6,p) for x,p in((7.0,.6),(7.4,-.6),(7.85,.7))]; A(busHorn(.12),7.05,.4); A(busHorn(.3),7.24,.45)
TUNE=((0,.75,74),(.75,.75,77),(1.5,.5,79),(2,.75,81),(2.75,.75,79),(3.5,.5,77),(4,.75,79),(4.75,.75,81),(5.5,.5,84),(6,.75,86),(6.75,.9,81))
for b,l,n in TUNE:
    a=6.6+b*Q; A(sect('trumpet',n-12,l*Q*.95,1.,0,.08,3),a,.5,-.15); A(sect('french_horn',n-12,l*Q*.95,1.,0,.1,3),a,.4,.2); A(sect('string_ensemble_1',n,l*Q*.95,1.,.01,.1,4),a,.4)
for i,ns in enumerate(((50,57,62,65),(46,53,58,62),(53,57,60,65),(48,55,60,64))): [A(sect('choir_aahs',n+(12 if n<55 else 0),Q*1.95,1.,.05,.15,3,.03),6.6+i*Q*2,.14) for n in ns]
rise(7.75,.52,64,.5)
# all aboard
A(whoosh(.36,300,900,2600,a=.97),8.3,.6); A(boom(1.,130,34,4),8.66,1.1); A(S('slam_01',.9,.9,rel=.4),8.66,.8); A(engine(1.7,60,95),8.3,.45); rise(8.85,.43,69,.7); A(engine(.34,60,210),8.92,.8); A(engine(.8,150,330),9.24,1.); A(S('rocket_01',.8,1.2,rel=.6),9.24,.8); A(S('spell_fire_01',.8,1.,rel=.5),9.24,.7); A(boom(1.6,110,26,4),9.28,1.3); A(S(GONG[0],.5,3.,rel=1.6),9.28,.8); A(thunder(1.6,1.3),9.29,.7); A(busHorn(.62),9.3,.75); ch(9.28,.7,(38,45,50,53,57,62),.42,.02); A(crash(),9.28,.7); [A(big(.75,1.),9.28+k*Q,.7) for k in(0,1)]; [A(whoosh(.4,300,1500,500,a=.4),9.3+k*.16,.35,(-1)**k*.7) for k in range(3)]; m.add(whoosh(.5,500,2600,6000,a=.97),8.6,.9)
# nowhere to get off
A(sect('church_organ',38,1.2,1.,.02,.05,3),10.0,.45); A(sect('church_organ',44,1.2,1.,.3,.05,2),10.0,.3); [A(kick(),10.+1.2*(1-(1-i/15)**1.5),.5+.03*i) for i in range(15)]; [A(big(.9+i*.03,.5),10.+1.2*(1-(1-i/9)**1.5),.45+.05*i,(-1)**i*.4) for i in range(9)]; A(engine(1.2,90,330),10.0,.8); rise(10.0,1.2,62,1.)
A(S('Swish 2',1.,.2),10.3,.8); A(engine(.14,240,260),10.3,.9); A(clang(.3,1200,1),10.44,.6); A(S('spell_fire_01',1.4,.2),10.44,.7); [A(bellDing(),10.6+i*.08,.35) for i in range(2)]; A(busHorn(.42),10.77,.8); [A(sect('choir_aahs',n,1.2,1.,.7,.03,3),10.,.3) for n in(61,62,68)]
MU=m.b; n0=int(10.3*SR); MU[n0-300:n0]*=np.linspace(1,0,300)[:,None]; MU[n0:]=0 # everything stops for the ink
A(big(1.2,.4),11.2,1.3); A(clang(.45,600,1),11.2,.7); A(scratch(.13,0),11.2,.5); t=T(.42); A(np.sin(TAU*52*t)*np.interp(t,[0,.02,.32,.42],[0,.5,.35,0]),11.22,.6); A(hp(R.randn(len(t))*.03+np.sin(TAU*5200*t)*.05,2000)*np.interp(t,[0,.1,.42],[0,1,.3]),11.22,.8); A(bellDing(),11.5,.7)
# everybody hears it
A(boom(2.4,115,22,5),11.65,1.7); A(S('explosion_01',.42,3.,rel=1.6),11.65,1.4); A(S('cannon_01',.45,2.2,rel=1.1),11.65,1.); A(thunder(2.4,1.8),11.66,1.); A(crash(),11.65,.9); A(rumble(1.4,170),11.7,.9); [A(boom(.8,140-i*8,36,4),11.72+i*.1,.5,(-1)**i*.6) for i in range(7)]; ch(11.65,1.1,(38,45,50,54,57,62),.45,.02); A(whoosh(1.1,2600,900,300,a=.05),11.72,.7,.6); [A(S('Twirl 1',1.3-.08*i,.3),11.8+i*.14,.28*(1-i*.1),.2+.1*i) for i in range(7)]
# as far as the moon
A(whoosh(.26,600,2400,5200,a=.97),12.86,.9); A(boom(1.3,150,34,5),13.11,1.4); A(S('slam_01',.6,1.4,rel=.8),13.11,1.); A(rockR(1.,.6),13.12,.9); A(clang(.8,350,2),13.11,.6); [A(iceR(.4,1.2,4),13.15+i*.07,.3,(-1)**i*.6) for i in range(4)]
[m.add(rockR(.3,1.3+.1*i),12.45+i*.09,.16*(1-i*.15),(-1)**i*.7) for i in range(4)]; m.add(sect('voice_oohs',69,.6,1.,.1,.2,3),12.27,.2) # a moment of nothing, and then somebody presses play
m.add(scratch(.07),12.78,.35); m.add(kick(),12.83,.9); m.add(bellDing(),12.83,1.); m.add(boom(.5,120,48,3),12.83,.5); [m.add(note('orchestral_harp',n,.6,1.,0,.3),12.85+i*.045,.45,(-1)**i*.5) for i,n in enumerate((74,78,81,86,90))]; m.add(crowd(.6,.4),12.85,.3)
# thank you for riding
A(engine(.8,190,60),13.6,.6,-.3); t=T(.7); sq=sum(np.sin(TAU*np.cumsum(f*(1-.25*t/.7)+26*np.sin(TAU*33*t))/SR) for f in(1700,2240,2900))*.12+bp(R.randn(len(t)),1500,5000)*.4; sq*=np.sin(np.pi*t/.7)**.6; A(np.stack([sq*.9,sq],1),13.68,.45); A(hp(R.randn(int(.6*SR)),4200)*np.exp(-T(.6)*7),14.32,.35); A(S('slam_01',.7,.7,rel=.4),14.32,.5)
A(crowd(3.4,.25)*np.interp(T(3.4),[0,1.9,3.4],[1,1,.35])[:,None],14.0,.42); beatbar(14.0,15.7,(38,34),.75); A(busHorn(.1),14.4,.5); A(busHorn(.22),14.56,.55)
for b,l,n in ((0,.75,74),(.75,.75,77),(1.5,.5,79),(2,.75,81),(2.75,.6,79),(3.4,.5,77)): a=14.0+b*Q; A(sect('trumpet',n-12,l*Q*.95,1.,0,.08,3),a,.4,-.15); A(sect('french_horn',n-12,l*Q*.95,1.,0,.1,3),a,.35,.2); A(sect('string_ensemble_1',n,l*Q*.95,1.,.01,.1,4),a,.35)
A(whoosh(.34,900,500,1800,a=.9),14.46,.4); A(boom(.8,130,40,4),14.8,.8); A(big(.9,.7),14.8,.7); [A(whoosh(.11,700,1900+i*200,800,a=.5),15.14+i*.1,.3,.3) for i in range(6)]; rise(15.25,.46,69,.6); A(S('Swish 4',1.4,.12),15.69,.6)
A(boom(1.6,140,28,4),15.72,1.3); A(clang(1.8,460,1),15.72,.6); A(crash(),15.72,.9); A(S(GONG[0],.6,3.,rel=1.6),15.72,.7); stab(15.72,(62,66,69,74),.5,.14); stab(15.93,(60,64,67,72),.45,.12); stab(16.15,(62,66,69,74),.6,.75); ch(16.15,.8,(38,45,50,54,57,62),.45,.02); [A(big(.8,1.),x,.9) for x in(15.72,15.93,16.15,16.26,16.37)]; [A(snare(),x,.6) for x in(15.72,15.93,16.15)]; A(bellDing(),16.58,.6,.3); A(note('orchestral_harp',98,.9,1.,0,.4),16.58,.4); m.add(bellDing(),15.63,.35,.4); m.add(S('Twirl 1',1.7,.25),15.62,.3,.3)
y=verb(m.b[:int(END*SR)],'hall',.17,False)[:int(END*SR)]; y=np.tanh(norm(y,1.7))*.93; n=int(.6*SR); y[-n:]*=np.linspace(1,0,n)[:,None]; write(OUTF,y,'160k')
e=np.sqrt((y**2).mean(1)); print([round(float(e[int(i*SR/4):int((i+1)*SR/4)].mean()),2) for i in range(int(END*4))],len(y)/SR,np.abs(y).max())
