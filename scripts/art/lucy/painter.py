"""A pixel-art painter. Shapes are laid flat, chiselled at their edges, lit in a few hard steps, and inked."""
import numpy as np, cairocffi as cairo, cv2, math
from PIL import Image
def hx(s): s=s.lstrip('#'); return tuple(int(s[i:i+2],16) for i in (0,2,4))
def ramp(*c): return np.array([hx(x) for x in c],float)
B4=(np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])+.5)/16-.5
def cr(P,n=10,closed=False):
    """a smooth line through points; a point written (x,y,1) is a hard corner"""
    P=[tuple(p) for p in P]; N=len(P); out=[]
    rng=range(N if closed else N-1)
    for i in rng:
        a,b,c,d=(P[(i-1)%N] if closed or i>0 else P[0]),P[i],P[(i+1)%N],(P[(i+2)%N] if closed or i+2<N else P[-1])
        if len(b)>2: a=b
        if len(c)>2: d=c
        for k in range(n):
            t=k/n; out.append(tuple(.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t**3) for j in (0,1)))
    if not closed: out.append(P[-1][:2])
    return out
def taper(P,w0,w1,n=10,bulge=0,pw=1.):
    """outline of a limb or horn along P"""
    c=np.array(cr(P,n)); d=np.gradient(c,axis=0); d/=np.maximum(1e-6,np.hypot(d[:,0],d[:,1]))[:,None]; t=np.linspace(0,1,len(c)); w=(w0+(w1-w0)*t**pw+bulge*np.sin(np.pi*t))[:,None]; nrm=np.stack([-d[:,1],d[:,0]],1); return [tuple(p) for p in np.concatenate([c+nrm*w,(c-nrm*w)[::-1]])]
def noise(w,h,sx,sy=None,seed=0,oct=3):
    r=np.random.RandomState(seed); sy=sy or sx; o=np.zeros((h,w)); a=1.;s=0
    for k in range(oct):
        gw,gh=max(2,int(w/sx*2**k)+2),max(2,int(h/sy*2**k)+2); o+=a*cv2.resize(r.rand(gh,gw).astype('f4'),(w,h),interpolation=cv2.INTER_CUBIC); s+=a; a*=.5
    return o/s
class Art:
    def __init__(s,w,h,light=(-.55,-.75)):
        s.w,s.h=w,h; s.rgb=np.zeros((h,w,3)); s.a=np.zeros((h,w),bool); s.em=np.zeros((h,w)); s.L=np.array(light)/np.hypot(*light); s.yy,s.xx=np.mgrid[0:h,0:w]; s.T=(1,0,0,0) # scale, dx, dy, flip
    def at(s,scale=1,dx=0,dy=0,flip=False): s.T=(scale,dx,dy,flip); return s
    def P(s,p): k,dx,dy,f=s.T; return [((-x if f else x)*k+dx,y*k+dy) for x,y in [q[:2] for q in p]]
    def mask(s,p,raw=False):
        p=p if raw else s.P(p); sf=cairo.ImageSurface(cairo.FORMAT_A8,s.w,s.h); c=cairo.Context(sf); c.set_antialias(cairo.ANTIALIAS_NONE); c.move_to(*p[0]); [c.line_to(*q) for q in p[1:]]; c.close_path(); c.fill(); st=sf.get_stride(); return np.frombuffer(sf.get_data(),np.uint8).reshape(s.h,st)[:,:s.w]>127
    def line(s,p,col,w=1.,em=0,closed=False,alpha=1.,over=None):
        p=s.P(p); sf=cairo.ImageSurface(cairo.FORMAT_A8,s.w,s.h); c=cairo.Context(sf); c.set_antialias(cairo.ANTIALIAS_NONE); c.set_line_width(w); c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_line_join(cairo.LINE_JOIN_ROUND); c.move_to(*p[0]); [c.line_to(*q) for q in p[1:]]
        if closed: c.close_path()
        c.stroke(); m=np.frombuffer(sf.get_data(),np.uint8).reshape(s.h,sf.get_stride())[:,:s.w]>127
        if over is not None: m&=over
        if col is not None: s.rgb[m]=s.rgb[m]*(1-alpha)+np.array(hx(col) if isinstance(col,str) else col)*alpha; s.a|=m
        if em: s.em[m]=np.maximum(s.em[m],em)
        return m
    def shape(s,p,R,bev=6,base=.42,k=.5,grad=(0,0),tex=0,tsx=9,tsy=None,seed=1,ink='#07050f',levels=None,dither=.55,rim=None,rimk=.0,gloss=0,clip=None,raw=False,flat=False,shadow=0,ao=True,ex=None):
        """p outline, R ramp dark to light; bev is how wide the chiselled edge is; grad adds light across x and y"""
        m=p if isinstance(p,np.ndarray) else s.mask(p,raw)
        if clip is not None: m=m&clip
        if not m.any(): return m
        ys,xs=np.where(m); y0,y1,x0,x1=max(0,ys.min()-3),min(s.h,ys.max()+4),max(0,xs.min()-3),min(s.w,xs.max()+4); sl=(slice(y0,y1),slice(x0,x1)); M=m[sl]
        if shadow and s.a.any(): # it throws a shadow on whatever is under it
            sh=np.zeros_like(m); d=int(shadow); sh[d:,int(d*.6):]=m[:-d,:-int(d*.6)] if int(d*.6) else m[:-d]; sh&=~m&s.a; s.rgb[sh]*=.62
        df=cv2.distanceTransform(np.pad(M,1).astype('u1'),cv2.DIST_L2,5)[1:-1,1:-1]; hgt=np.clip(df/bev,0,1); hgt=np.sin(hgt*np.pi/2)*bev; hs=cv2.GaussianBlur(hgt.astype('f4'),(0,0),max(.6,bev*.16)); gy,gx=np.gradient(hs); lit=-(gx*s.L[0]+gy*s.L[1])
        u=(s.xx[sl]-xs.min())/max(1,np.ptp(xs))-.5; v=(s.yy[sl]-ys.min())/max(1,np.ptp(ys))-.5; l=base+(0 if flat else k*lit)+grad[0]*u+grad[1]*v
        if tex: l=l+tex*(noise(x1-x0,y1-y0,tsx,tsy,seed)-.5)*2
        if gloss: l=l+gloss*np.clip(lit*1.6-.62,0,1)
        if ex is not None: l=l+ex[sl]
        n=len(R)-1; q=np.clip(l*n+B4[s.yy[sl]%4,s.xx[sl]%4]*dither,0,n); q=np.round(q).astype(int); col=R[q]; s.rgb[sl][M]=col[M]; s.a|=m; s.em[sl][M]=0
        if ink is not None:
            e=np.pad(M,1); edge=M&~(e[:-2,1:-1]&e[2:,1:-1]&e[1:-1,:-2]&e[1:-1,2:]); s.rgb[sl][edge]=hx(ink)
        if rim: # one bright line just inside the lit edge
            e=np.pad(M,2); inner=M&~(~e[2:-2,2:-2]); up=~(e[int(2+np.sign(s.L[1])):int(2+np.sign(s.L[1]))+M.shape[0],2:-2]&e[2:-2,int(2+np.sign(s.L[0])):int(2+np.sign(s.L[0]))+M.shape[1]]); E=M&up; off=1 if ink is not None else 0
            if off: S=np.zeros_like(E); dy,dx=(-int(np.sign(s.L[1])),-int(np.sign(s.L[0]))); S=np.roll(np.roll(E,dy,0),dx,1)&M&~E; E=S
            c=np.array(hx(rim)); s.rgb[sl][E]=s.rgb[sl][E]*(1-(rimk or .85))+c*(rimk or .85)
        return m
    def glowline(s,p,w=1.6,em=1.): return s.line(p,None,w,em)
    def speck(s,m,col,dens,seed=3): r=np.random.RandomState(seed).rand(s.h,s.w); q=m&(r<dens); s.rgb[q]=hx(col)
    def img(s,trim=False):
        o=np.zeros((s.h,s.w,4),'u1'); o[...,:3]=np.clip(s.rgb,0,255); o[...,3]=s.a*255; o[~s.a]=0; return Image.fromarray(o)
    def glow(s): o=np.zeros((s.h,s.w,4),'u1'); o[...,:3]=255; o[...,3]=np.clip(s.em,0,1)*255; o[s.em<=0]=0; return Image.fromarray(o)
