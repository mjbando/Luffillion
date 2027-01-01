"""The music and sound of Thor Elephant Gun, played on recorded instruments. Needs the sampler (real.py and its libraries) in the folder named by SAMPLER. score.py <out.mp3>"""
import sys,os; OUTF=os.path.abspath(sys.argv[1]); os.chdir(os.environ['SAMPLER']); sys.path.insert(0,'.')
src=open('film3.py').read(); exec(src[:src.index('A=None')]); END=15.06; m=Mix(END); A=m.add
def ch(t,d,ns,v=.3,att=.03,h=1.,c=1.): [(A(sect('choir_aahs',n+12,d,1.,att,.3,4,.03,9),t,v*c*.8),A(sect('french_horn',n,d,1.,min(att,.04),.2,3),t,v*h),A(sect('trombone',n-12 if n>50 else n,d,1.,.015,.2,2),t,v*h*.8)) for n in ns]
def stab(t,ns,v=.4,d=.13): [(A(sect('trumpet',n,d,1.,0,.07,3),t,v),A(sect('trombone',n-12,d,1.,0,.07,2),t,v*.8)) for n in ns]
def rise(t,d,n0,v=.5): A(sect('tremolo_strings',n0,d,1.,d*.8,.05,3),t,v); A(sect('tremolo_strings',n0+7,d,1.,d*.9,.05,3),t,v*.8); A(whoosh(d,120,500,3800,a=.97),t,v)
def crowd(d,up=.3):
    t=T(d); y=sum(g*bp(R.randn(len(t)),f*.65,f*1.35) for f,g in((520,1),(1050,.8),(1900,.5),(3000,.2)))
    for _ in range(int(d*6)): a=R.rand()*d*.8; w=T(.25+R.rand()*.3); s=np.sin(TAU*((650+R.rand()*600)*w+R.choice([-1,1])*280*w*w))*np.sin(np.pi*w/w[-1])**2*.3; i=int(a*SR); n=min(len(s),len(y)-i); y[i:i+n]+=s[:n]
    y=y*np.minimum(1,t/up); return pk(np.stack([y,np.roll(y,500)],1))
def gt(t,ns,sp=.022,v=.6,d=.9): [A(note('acoustic_guitar_nylon',n,d,1.,0,.15),t+i*sp,v*(.85+.15*R.rand()),(i/len(ns)-.5)*.6) for i,n in enumerate(ns)]
def clap(t,v=.5): x=hp(R.randn(int(.09*SR)),900)*np.exp(-T(.09)*60); A(np.stack([x,np.roll(x,90)],1)/np.abs(x).max(),t,v,R.uniform(-.5,.5))
def flames(d,v=1.,a=.05): t=T(d); x=bp(R.randn(len(t)),90,900)*(.7+.3*np.sin(TAU*9*t+2*np.sin(TAU*3*t)))+.35*hp(R.randn(len(t))*(R.rand(len(t))<.004),1500)*9; x*=np.minimum(1,t/a)*np.minimum(1,(t[-1]-t)/.25); return pk(np.stack([x,np.roll(x,700)],1))*v
BR=lambda *n:n; Dm=(50,57,62,65); Eb=(51,58,63,67); D=(50,57,62,66,69)
# stone does not open its eyes
A(sect('contrabass',38,1.05,1.,.3,.1,4),0,.8); A(rumble(1.,120),0,.5); [A(S(f'bfh1_rock_falling_0{i+1}',.7,.5,rel=.3),.05+i*.13,.3,(-1)**i*.6) for i in range(3)]; A(anvil(.45,1.2),.42,.8); A(boom(1.,120,30,4),.42,1.3); ch(.42,.5,(38,39,45,50),.45,.01); A(roar(.55,50,34),.45,.5)
# one of them is a great deal bigger than the other
A(boom(1.1,110,26,4),1.3,1.4); A(S('slam_01',.5,1.2,rel=.8),1.3,1.); A(crowd(1.5,.3),1.05,.3); [A(big(.72,.7),1.+i*.4,.8) for i in range(4)]; ch(1.,.38,(38,45,50,53),.42); ch(1.4,.38,(38,45,50,53,57),.45); ch(1.8,.74,(39,46,51,55,58),.5); gt(1.,(38,45,50,53,57),v=.5); gt(1.8,(39,46,51,55,58,63),v=.5); A(whoosh(.75,200,700,1800,a=.9),1.55,.7); [A(note('trumpet',n,l,1.,0,.08),a,.42) for a,l,n in((1.,.16,62),(1.2,.16,65),(1.4,.3,69),(1.8,.16,70),(2.,.5,67))]
# he looks up at it
A(sect('tremolo_strings',74,.46,1.,.3,.03,3),2.6,.45); A(sect('tremolo_strings',75,.46,1.,.3,.03,3),2.6,.35); A(big(.6,.5),2.62,.5); A(big(.6,.5),2.84,.6); A(anvil(1.1,1.),3.06,.9); A(boom(1.2,130,28,4),3.06,1.5); A(crash(),3.06,.7); A(thunder(.8,1.4),3.06,.8); ch(3.06,.55,(38,44,50,53,57),.5,.01)
# from the knuckles back, it goes black
b0=int(3.7*SR); m.b[b0-400:b0]*=np.linspace(1,0,400)[:,None]; m.b[b0:]=0
rise(3.72,1.02,62,.7); A(whoosh(.9,90,300,1500,a=.9),3.84,.9); [A(anvil(1.6+i*.1,.3),3.9+i*.09,.14+.025*i,(-1)**i*.5) for i in range(9)]; [A(big(.7,.3),3.72+i*.17,.35+.07*i) for i in range(6)]; A(anvil(.5,1.6),4.78,1.3); A(S('bfh1_metal_hit_03',.6,1.2,rel=.6),4.78,1.); A(boom(1.1,140,30,4),4.78,1.5); A(thunder(.6,1.6),4.79,.9); stab(4.78,(50,57,62,65),.5,.3)
# he throws it behind him, and it keeps going
A(whoosh(.7,400,1800,5200,a=.75),5.28,1.1); t=T(1.5); f=70+190*(t/1.5)**1.6; A(np.tanh(lp(np.sign(np.sin(TAU*np.cumsum(f*(1+.03*np.sin(TAU*23*t)))/SR)),900)*1.5)*np.interp(t,[0,.1,1.3,1.5],[0,.35,.9,0]),5.32,.26); rise(5.9,.98,62,1.); [A(big(.8+.03*i,.35),5.2+1.68*(1-(1-i/15)**1.5),.45+.04*i,(-1)**i*.3) for i in range(15)]; [A(sect('string_ensemble_1',n,.1,1.,0,.04,3),5.24+i*.1,.45) for i,n in enumerate((50,53,57,62,61,62,65,69,68,69,74,77,76,77,81,82))]; A(whoosh(.5,200,800,2200,a=.95),6.3,.8)
# let go
k=int(6.86*SR); m.b[k-500:k]*=np.linspace(1,0,500)[:,None]; m.b[k:]=0
A(S('cannon_01',.7,1.4,rel=.6),6.9,1.3); A(boom(1.2,170,30,4),6.9,1.6); A(whoosh(.9,600,3000,7000,a=.9),6.9,1.1); A(thunder(.9,1.5),6.95,.6); [A(big(1.1,.25),6.9+i*.1125,.7) for i in range(8)]; ch(6.9,.44,(38,45,50,57,62),.5,.01); ch(7.35,.44,(39,46,51,58,63),.52,.01); [A(note('trumpet',n,l,1.,0,.06),a,.5) for a,l,n in((6.9,.2,74),(7.13,.2,77),(7.35,.4,79))]
# what the colossus sees
rise(7.8,.78,69,1.2); A(whoosh(.78,150,900,6000,a=.99),7.8,1.3); [A(big(1.1+i*.04,.22),7.8+.78*(1-(1-i/11)**1.5),.5+.05*i) for i in range(11)]; [A(sect('choir_aahs',n,.78,1.,.5,.02,3),7.8,.45) for n in(62,63,69,74)]
n0=int(8.6*SR); m.b[n0-300:n0]*=np.linspace(1,0,300)[:,None]; m.b[n0:]=0 # everything stops for the ink
A(big(1.1,.5),8.6,1.5); A(anvil(.42,1.),8.6,1.); t=T(.36); A(np.sin(TAU*46*t)*np.interp(t,[0,.02,.3,.36],[0,.6,.4,0]),8.61,.8); A(hp(np.sin(TAU*5200*t)*.05+R.randn(len(t))*.02,2000)*np.interp(t,[0,.1,.36],[0,1,.2]),8.62,.8); A(big(.85,.3),8.8,.9)
# one
A(boom(.7,120,32,4),8.96,1.2); A(rumble(.6,200),8.97,.9); [A(S(f'bfh1_rock_falling_0{i%4+1}',1.2-.1*i,.4,rel=.2),8.98+i*.07,.5,(-1)**i*.6) for i in range(8)]; A(whoosh(.58,200,700,5000,a=.99),9.,.9)
A(boom(2.6,120,20,5),9.58,2.); A(S('explosion_01',.38,3.2,rel=1.8),9.58,1.6); A(S('cannon_01',.42,2.4,rel=1.2),9.58,1.2); A(thunder(2.2,1.8),9.59,1.); A(crash(),9.58,1.); A(rumble(1.5,160),9.64,1.); A(S(GONG[0],.45,3.5,rel=2.),9.58,1.); ch(9.58,1.1,(38,45,50,54,57,62),.56,.01); [A(S(f'bfh1_rock_falling_0{i%4+1}',.9-.05*i,.9,rel=.5),9.8+i*.16,.45,(-1)**i*.7) for i in range(8)]; A(whoosh(.5,300,1500,4000,a=.9),10.4,.7); A(crowd(1.3,.6),10.3,.3)
# he did not even move his feet
A(swish(3,1.2,.3),11.3,.6); A(anvil(1.5,.3),11.55,.3); A(sect('voice_oohs',62,1.1,1.,.3,.15,4),11.4,.3); A(sect('voice_oohs',69,1.1,1.,.3,.15,4),11.4,.25); [A(note('acoustic_guitar_nylon',n,.8,1.,0,.3),11.42+i*.16,.6,(-1)**i*.3) for i,n in enumerate((69,70,74,78,79,81,86))]; A(S('bfh1_metal_hit_03',.9,1.4,rel=.8),11.92,1.); A(boom(.7,110,34,4),11.92,.8); rise(12.05,.5,69,.6)
H=12.56; A(boom(1.6,140,28,4),H,1.4); A(crash(),H,.9); A(S(GONG[0],.6,3.,rel=1.6),H,.6); A(thunder(.9,1.8),H,.6); A(crowd(2.5,.06)*np.interp(T(2.5),[0,1.5,2.5],[1,1,.4])[:,None],H,.5); ch(H,.62,(38,45,50,54,57,62),.45,.02); ch(H+.64,.3,(43,50,55,59,62),.45,.02); ch(H+.96,.3,(45,52,57,61,64),.45,.02); gt(H,(50,57,62,66,69,74),.012,.6)
[(A(note('trumpet',n,l,1.,0,.09),H+a,.5,-.15),A(sect('french_horn',n-12,l,1.,0,.1,3),H+a,.4,.2),A(sect('string_ensemble_1',n,l,1.,.01,.1,4),H+a,.4)) for a,l,n in((0,.3,74),(.32,.15,76),(.48,.15,78),(.64,.3,79),(.96,.15,81),(1.12,.15,79))]; [A(big(.85,.5),H+i*.16,.75 if i%2==0 else .45) for i in range(8)]; [clap(H+.08+i*.16,.28) for i in range(8)]
[(stab(x,(62,66,69,74),.5,d),A(big(.8,.9),x,1.)) for x,d in((H+1.28,.1),(H+1.44,.1),(H+1.6,.75))]; ch(H+1.6,.75,(38,45,50,54,57,62,66),.5,.01); A(boom(1.1,120,32,4),H+1.6,1.); [A(note('orchestral_harp',n,.7,1.,0,.3),x,.4) for n,x in((98,H+.5),(102,H+.58))]
y=verb(m.b[:int(END*SR)],'hall',.17,False)[:int(END*SR)]; y=np.tanh(norm(y,1.7))*.93; n=int(.5*SR); y[-n:]*=np.linspace(1,0,n)[:,None]; write(OUTF,y,'160k'); e=np.sqrt((y**2).mean(1)); print([round(float(e[int(i*SR/4):int((i+1)*SR/4)].mean()),2) for i in range(int(END*4))],len(y)/SR,np.abs(y).max())
