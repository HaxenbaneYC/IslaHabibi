import cv2,numpy as np,sys
from geo import A
G=lambda a,s:cv2.GaussianBlur(a,(0,0),s)
def ramp(v,st):
    xs=[s[0] for s in st];return np.dstack([np.interp(v,xs,[s[1][c] for s in st]) for c in(2,1,0)]).astype(np.float32)/255
SEA=[(0,(16,92,150)),(.2,(24,130,180)),(.45,(44,176,198)),(.72,(104,216,208)),(1,(186,242,222))]
GRN=[(0,(28,80,46)),(.3,(54,118,56)),(.6,(98,154,72)),(.85,(156,188,98)),(1,(228,216,164))]
def swell(h,w,wl,ang,spread,seed):
    """height field of wind waves: noise filtered to one wavelength and direction"""
    rng=np.random.default_rng(seed);F=np.fft.rfft2(rng.normal(size=(h,w)).astype(np.float32))
    fy=np.fft.fftfreq(h)[:,None];fx=np.fft.rfftfreq(w)[None];k=np.hypot(fx,fy)+1e-9
    th=np.arctan2(fy,fx)-ang;th=(th+np.pi/2)%np.pi-np.pi/2
    z=np.fft.irfft2(F*np.exp(-(np.log(k*wl)/.28)**2)*np.exp(-(th/spread)**2),s=(h,w));return (z/z.std()).astype(np.float32)
def crests(H,W,d,mind,ws,seed):
    """hand-drawn wave crests: sets of curved, tapered strokes with a lit face, never touching land"""
    rng=np.random.default_rng(seed);R=np.zeros((H,W),np.uint8);F=np.zeros((H,W),np.uint8);pts=[]
    wx=G(rng.normal(size=(H,W)).astype(np.float32),90*ws);wx/=wx.std()
    for _ in range(14000):
        x,y=rng.uniform(0,W),rng.uniform(0,H);L=rng.uniform(90,300)*ws
        if d[int(y),int(x)]<mind+18 or any(abs(x-p)<(L+l)*.42 and abs(y-q)<33*ws or (x-p)**2+(y-q)**2<(46*ws)**2 for p,q,l in pts): continue
        pts.append((x,y,L));n=1+int(rng.random()<.45);wl=rng.uniform(58,88)*ws;ph=rng.uniform(0,6.28);am=rng.uniform(2.6,5.2)*ws
        for i in range(n):
            l=L*(1-.45*i);m=int(l/3)+8;t=np.linspace(0,1,m);px=x+(t-.5)*l+(rng.uniform(-.2,.2)*L if i else 0);xi=np.clip(px.astype(int),0,W-1);yi=int(np.clip(y,0,H-1))
            c=np.sin(2*np.pi*px/wl+ph);py=y+i*13*ws+am*(c+.22*np.cos(4*np.pi*px/wl+2*ph))+5*ws*wx[yi,xi]-(t-.5)*l*.05
            wd=np.sin(np.pi*t)**.6*(1.0+2.9*np.clip(-c,0,1)**1.5)*ws*(1-.3*i)+.5;ok=d[np.clip(py.astype(int),0,H-1),xi]>mind
            for u in range(m-1):
                if not(ok[u] and ok[u+1]): continue
                p0,p1=[(int(px[v]*16),int(py[v]*16)) for v in(u,u+1)];al=int((95+150*max(0,-c[u]))*np.sin(np.pi*t[u])**.4*(1-.3*i));cv2.line(R,p0,p1,al,max(1,int(round(wd[u]))),cv2.LINE_AA,4)
                if i==0: cv2.line(F,(p0[0],p0[1]+int(80*ws)),(p1[0],p1[1]+int(80*ws)),int(170*np.sin(np.pi*t[u])),max(2,int(7*ws)),cv2.LINE_AA,4)
    return G(R.astype(np.float32)/255,.75),G(F.astype(np.float32)/255,3)
def paint(k,W,reefk=1.,shorew=24,wave=1.,relk=1.,out=2.6,deep=0.,fo=1.,ws=1.):
    sat=cv2.imread(k+'2.png');ter=cv2.imread(k+'2_t.png');h0,w0=sat.shape[:2];s=W/w0;H=int(h0*s)
    ip=cv2.INTER_AREA if s<1 else cv2.INTER_CUBIC
    ti=ter.astype(int);seam=((ti[...,0]>1.35*ti[...,2]+8)&(ti[...,2]<125)).astype(np.uint8)
    tl=cv2.cvtColor(ter,cv2.COLOR_BGR2GRAY);depth=tl.copy()
    tl[seam>0]=int(np.median(tl[seam==0]));tl=cv2.morphologyEx(tl,cv2.MORPH_CLOSE,np.ones((9,9) if k=='ae' else (3,3)))
    sat=cv2.resize(sat,(W,H),interpolation=ip);tl=cv2.resize(tl,(W,H),interpolation=ip).astype(np.float32)/236
    m=cv2.resize(255-seam*255,(W,H),interpolation=ip)
    m=(G(m,.8)>127).astype(np.uint8);n,lab,st,_=cv2.connectedComponentsWithStats(m)
    keep=np.zeros(n,np.uint8);keep[1:]=st[1:,4]>18;land=keep[lab]
    # fill inland lakes/specks so only real sea is sea
    n,lab,st,_=cv2.connectedComponentsWithStats(1-land);keep=np.zeros(n,np.uint8);keep[1:]=st[1:,4]<500;land=land|keep[lab]
    la=G(land.astype(np.float32),.8)[...,None];f=sat.astype(np.float32)/255
    if k=='fl': f=G(f,1.3)
    # ---- sea
    gr=G(f[...,1],3)-G(f[...,2],3);reef=np.clip((gr-.045)/.23,0,1)*reefk*(1-land);reef=G(reef.astype(np.float32),5)
    d=cv2.distanceTransform(1-land,cv2.DIST_L2,5);v=np.clip(reef*1.1+.6*np.exp(-d/shorew)+.16*np.exp(-d/(shorew*4)),0,1)
    sea=ramp(v,SEA)
    if deep:
        dp=cv2.resize(depth,(W,H),interpolation=ip).astype(np.float32);dp[land>0]=np.median(dp[land==0]);dp=G(dp,2);dp=(dp-dp[land==0].mean())/dp[land==0].std();sea*=(1+deep*np.clip(dp,-2,2))[...,None]
    a=np.deg2rad(80);z=.62*swell(H,W,34,a,.34,1)+.38*swell(H,W,15,a+.35,.5,2)+.22*swell(H,W,7.5,a-.2,.8,3)
    gust=G(np.random.default_rng(9).normal(size=(H,W)).astype(np.float32),60);gust=np.clip(.95+.35*gust/gust.std(),.55,1.6)
    gx=cv2.Sobel(z,cv2.CV_32F,1,0,ksize=3)/8;gy=cv2.Sobel(z,cv2.CV_32F,0,1,ksize=3)/8
    lit=-(gx*.75+gy*.66);lit/=lit.std();calm=np.clip(d/(shorew*.9),.35,1)
    sea=sea*(1+.052*wave*np.clip(lit,-2.2,2.6)*gust*calm)[...,None]
    crest=np.clip((z-1.75+.25*(gust-1))/.5,0,1)*np.clip(lit*.8+.35,0,1);crest=G(crest,.7)*np.clip((d-6)/14,0,1)
    sea+=(np.array([1.0,.98,.93])-sea)*np.clip(crest*.62*wave,0,.7)[...,None]
    ridge,face=crests(H,W,d,34*fo+16,ws,21)
    under=G(np.roll(ridge,(9,0),(0,1)),4);sea=sea*(1-.26*under)[...,None]
    sea+=(np.array([.80,.80,.36])-sea)*np.clip(face*.30,0,.5)[...,None];sea+=(np.array([1.0,.99,.96])-sea)*np.clip(ridge*.72,0,.8)[...,None]
    # surf: broken foam lines that follow the real coast
    j=swell(H,W,42,.3,3,5)*2.2;br=G(np.random.default_rng(4).normal(size=(H,W)).astype(np.float32),7);br/=br.std()
    for off,wd,al in((8,1.5,.8),(17,1.3,.5),(29,1.2,.3)):
        off*=fo;ln=np.exp(-((d+j*off/17-off)/wd)**2)*np.clip(br*1.3+.55,0,1);sea+=(1-sea)*(ln*al)[...,None]
    # ---- land: real satellite colour, green areas graded greener, desert kept desert
    x=np.clip(f*(2.4 if k in('si','ph','en','ce','siw','enw','cew') else 1.28),0,1)**(.8 if k in('si','ph','en','ce','siw','enw','cew') else .85);l=x.mean(2)
    gn=np.clip((G(f[...,1]-f[...,2],6)-.004)/.03,0,1)[...,None]
    lo,hi=np.percentile(l[(land>0)],[2,99.3]);p=ramp(np.clip((l-lo)/(hi-lo),0,1)**.85,GRN)
    g=x.mean(2,keepdims=True);des=np.clip(g+(x-g)*.92,0,1)*np.array([.93,1.0,1.03]);gre=p*.62+np.clip(x*np.array([.78,.98,.98]),0,1)*.38
    L=(gre*gn+des*(1-gn)).astype(np.float32)
    L=np.clip(L+(L-G(L,1.6))*(.45 if k!='fl' else 0),0,1)
    r1=G(tl,1.3);r2=G(tl,12);r3=G(tl,40);rl=1+((r1-r2)*2.6+(r2-r3)*1.6)*relk
    # sunlit side: relief shifted against itself gives warm highlights on ridges facing the light
    hl=np.clip((np.roll(G(tl,2),(-3,-3),(0,1))-G(tl,2))*3.2*relk,-.25,.3)
    L=L*np.clip(rl+hl,.32,1.4)[...,None]+np.clip(hl,0,1)[...,None]*np.array([.05,.13,.16])
    # ---- join
    sh=G(np.roll(land.astype(np.float32),(6,5),(0,1)),4)*(1-land);sh[:10]=0;sh[:,:9]=0
    o=sea*(1-la)*(1-.22*sh[...,None])+L*la
    e=int(round(out));kk=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*e+1,)*2)
    ring=G(cv2.dilate(land,kk).astype(np.float32),.8)*(1-la[...,0]);o=o*(1-ring[...,None]*.9)+np.array([.93,.98,1.0])*ring[...,None]*.9
    o*=np.array([.955,1.0,1.035]);cv2.imwrite(k+'_map.png',(np.clip(o,0,1)*255).astype(np.uint8));print(k,W,H)
if __name__=='__main__':
    J={'siw':dict(W=1500,wave=1.4,fo=.8,ws=.9),'enw':dict(W=1500,wave=1.4,fo=.8,ws=.9),'cew':dict(W=1500,wave=1.4,fo=.8,ws=.9),'gu':dict(W=1500,reefk=.7,shorew=14,wave=1.3,fo=.65,ws=.75,deep=.05),'en':dict(W=1700,wave=1.45),'ce':dict(W=1700,wave=1.45),'si':dict(W=1700,wave=1.45),'ae':dict(W=1700,reefk=.8,shorew=20,wave=1.4),'ph':dict(W=1700,reefk=.8,shorew=13,out=2,deep=.05,relk=1.1,wave=1.3,fo=.62,ws=.72),'fl':dict(W=2600,reefk=.4,shorew=9,out=1.6,deep=.06,wave=1.1,relk=.8,fo=.6,ws=.62)}
    for k in sys.argv[1:] or J: paint(k,**J[k])
