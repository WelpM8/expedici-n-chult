import cv2, numpy as np, sys, os
from crop import C
W,H=2000,1084
rng=None
def noise(h,w,s,seed,sy=None):
    r=np.random.default_rng(seed); sy=sy or s
    n=r.random((max(2,int(h/sy)+2),max(2,int(w/s)+2)),dtype=np.float32)
    return cv2.resize(n,(w,h),interpolation=cv2.INTER_CUBIC)
def fbm(h,w,s,seed,o=5,sy=None):
    t=np.zeros((h,w),np.float32);a=1;k=0
    for i in range(o):
        t+=a*noise(h,w,max(1.5,s/2**i),seed+i*7,max(1.5,(sy or s)/2**i));k+=a;a*=.55
    return t/k
hx=lambda c: np.array([int(c[i:i+2],16) for i in (5,3,1)],np.float32)
def paper(p,seed):
    base=np.ones((H,W,3),np.float32)*hx(p['paper'])
    n=fbm(H,W,420,seed)-.5; base*=1+n[...,None]*.16
    grain=np.random.default_rng(seed).normal(0,1,(H,W)).astype(np.float32); grain=cv2.GaussianBlur(grain,(0,0),1.1); base+=grain[...,None]*7
    fib=noise(H,W,60,seed+3,2.2)-.5; base+=fib[...,None]*7
    # manchas de tinte
    st=np.clip((fbm(H,W,300,seed+40)-.56)*5,0,1); base=base*(1-st[...,None]*.28)+hx(p['stain'])*st[...,None]*.28
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
    d=np.minimum(np.minimum(xx,W-xx),np.minimum(yy,H-yy))+ (fbm(H,W,120,seed+9)-.5)*70
    e=np.exp(-np.clip(d,0,None)/62)[...,None]; base=base*(1-e*.55)+hx(p['edge'])*e*.55
    if p.get('ruled'):
        for y in range(70,H,54): base[y:y+2]=base[y:y+2]*.82+hx(p['ruled'])*.18
    for (kind,pos) in p.get('folds',[('v',1050)]):
        g=np.exp(-np.abs((xx if kind=='v' else yy)-pos)/2.0); side=np.where((xx if kind=='v' else yy)>pos,1,-1)*np.exp(-np.abs((xx if kind=='v' else yy)-pos)/60)
        base*=1+(side*.045)[...,None]; base*=1-(g*.17)[...,None]
    return base
def torn(seed,amp=9,burn=False):
    r=np.random.default_rng(seed); a=np.zeros((H,W),np.uint8)
    def line(n,base,amp):
        l=(noise(1,n,90,r.integers(1e6))[0]-.5)*amp*1.6+(noise(1,n,17,r.integers(1e6))[0]-.5)*amp*1.2+(noise(1,n,4,r.integers(1e6))[0]-.5)*amp*.6
        return np.clip(base+l,1,None)
    t,b,l,rr=line(W,9,amp),line(W,9,amp),line(H,9,amp),line(H,9,amp)
    yy,xx=np.mgrid[0:H,0:W]
    a=((yy>t[None,:])&(yy<H-b[None,:])&(xx>l[:,None])&(xx<W-rr[:,None])).astype(np.float32)
    return cv2.GaussianBlur(a,(0,0),.8)
def brush(box,seed,slant=-.09,rough=1.0):
    x0,y0,x1,y1=box; r=np.random.default_rng(seed); m=np.zeros((H,W),np.float32)
    lf=lambda s:(noise(1,H,150,s)[0]-.5)*150+(noise(1,H,46,s+1)[0]-.5)*90
    L,R=lf(seed+1)*rough,lf(seed+2)*rough; y=y0
    while y<y1:
        h=int(r.integers(2,7)); s1=r.exponential(26)*rough; s2=r.exponential(26)*rough
        a=int(x0+L[y]-s1+18);b=int(x1+R[y]+s2-18)
        for k in range(h):
            yy=y+k
            if yy>=H: break
            m[yy,max(0,a+k*2):min(W,b-k*2)]=1
        y+=h
    # bordes de arriba y abajo inclinados, como una brocha ancha
    M=np.float32([[1,0,0],[slant,1,-slant*(x0+x1)/2]]); m=cv2.warpAffine(m,M,(W,H))
    dry=noise(H,W,260,seed+8,2.4); edge=cv2.GaussianBlur(m,(0,0),26); m*=np.where((edge<.8)&(dry>.72),.0,1)
    return cv2.GaussianBlur(m,(0,0),.9)
def ridge(w,h,base,amp,s,seed,spk=0):
    l=base+(fbm(1,w,s,seed,4,1)[0]-.5)*amp*2
    if spk: l-= (noise(1,w,22,seed+4)[0]*.6+noise(1,w,9,seed+6)[0]*.4)**2*spk*2*noise(1,w,90,seed+5)[0]
    return l
def backdrop(p,seed):
    sky0,sky1=hx(p['sky'][0]),hx(p['sky'][1]); yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
    t=np.clip((yy-60)/(H-160)+(fbm(H,W,380,seed)-.5)*.5,0,1)[...,None]; img=sky0*(1-t)+sky1*t
    gx,gy,gr,gc=p['glow']; g=np.exp(-(((xx-gx)**2+(yy-gy)**2)/(2*gr**2)))[...,None]; img=img*(1-g*.75)+hx(gc)*g*.75
    for n,(c,base,amp,s,spk) in enumerate(p['ridges']):
        l=ridge(W,H,base,amp,s,seed+30+n*11,spk); m=np.clip((yy-l[None,:])/3,0,1)[...,None]
        shade=(1-.25*np.clip((yy-l[None,:])/500,0,1))[...,None]; img=img*(1-m)+hx(c)*shade*m
    if p.get('extra'): img=p['extra'](img,xx,yy,seed)
    # textura de pincel: ruido estirado en diagonal que mueve y aclara
    a=noise(H,W,150,seed+60,9); b=noise(H,W,70,seed+61,5); tx=(a*.6+b*.4)-.5
    M=cv2.getRotationMatrix2D((W/2,H/2),p.get('ang',14),1.25); tx=cv2.warpAffine(tx,M,(W,H),flags=cv2.INTER_CUBIC)
    mx=(xx+tx*46).astype(np.float32); my=(yy+tx*26).astype(np.float32); img=cv2.remap(img.astype(np.float32),mx,my,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT)
    return np.clip(img*(1+tx[...,None]*.42),0,255)
# Dibujos a tinta sobre papel claro: el papel entra desde el borde hasta la línea negra. Los huecos cerrados se dicen aquí.
FLAT={'eku':[(.57,.392),(.758,.404),(.584,.462),(.897,.435),(.874,.449),(.832,.561),(.792,.616)],'hew':[(.653,.205),(.332,.349),(.303,.378)],'qawasha':[(.225,.235),(.592,.345),(.589,.362),(.582,.396),(.58,.412)]}
DROP={'eku':[(.06,.81,.127,.87)],'hew':[(.09,.835,.14,.90)],'qawasha':[(.08,.825,.105,.85)]}
def flat(k):
    im=cv2.imread(f'p_{k}.png'); h,w=im.shape[:2]; hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV); g=cv2.GaussianBlur(im,(0,0),1.0); lab=cv2.cvtColor(g,cv2.COLOR_BGR2LAB).astype(np.int16)
    L,A,B=lab[...,0],lab[...,1]-128,lab[...,2]-128; sat=cv2.GaussianBlur(hsv,(0,0),1)[...,1]
    free=((L>158)&(sat<82)&(np.abs(A)<13)&(B<34)).astype(np.uint8); n,lb,st,_=cv2.connectedComponentsWithStats(free,connectivity=4)
    edge=set(np.unique(np.concatenate([lb[0],lb[-1],lb[:,0],lb[:,-1]])))-{0}
    for (x,y) in FLAT[k]: edge.add(lb[int(y*h),int(x*w)])
    q=1-np.isin(lb,list(edge-{0})).astype(np.uint8); q=cv2.morphologyEx(q,cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
    dark=L<120
    for (x0,y0,x1,y1) in DROP.get(k,[]):
        t=q[int(y0*h):int(y1*h),int(x0*w):int(x1*w)]; t[~cv2.dilate(dark[int(y0*h):int(y1*h),int(x0*w):int(x1*w)].astype(np.uint8),np.ones((3,3))).astype(bool)]=0
    n,lb,st,_=cv2.connectedComponentsWithStats(q); big=st[1:,4].max(); q=np.isin(lb,[i for i in range(1,n) if st[i,4]>big*.02]).astype(np.uint8)
    return im,q
def portrait(k):
    if k in FLAT: return flat(k)
    if os.path.exists(f'q_{k}.png'): return cv2.imread(f'p_{k}.png'),(cv2.imread(f'q_{k}.png',0)>127).astype(np.uint8)  # recorte hecho aparte
    im=cv2.imread(f'p_{k}.png'); h,w=im.shape[:2]
    top=0
    while im[top].mean()<200 and top<30: top+=1
    im[:top+2]=im[top+3]
    hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV); 
    paperish=((hsv[...,1]<34)&(hsv[...,2]>205)).astype(np.uint8)
    gm=np.full((h,w),cv2.GC_PR_BGD,np.uint8)
    hard=((hsv[...,2]<170)|(hsv[...,1]>70)).astype(np.uint8); hard=cv2.morphologyEx(hard,cv2.MORPH_OPEN,np.ones((5,5),np.uint8))
    n,lab,st,_=cv2.connectedComponentsWithStats(hard); keep=np.zeros_like(hard)
    for i in range(1,n):
        if st[i,4]>2600: keep[lab==i]=1
    close=cv2.morphologyEx(keep,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(41,41)))
    gm[close==1]=cv2.GC_PR_FGD; gm[cv2.erode(keep,np.ones((5,5)))==1]=cv2.GC_FGD
    far=cv2.dilate(close,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(61,61)))==0; gm[far]=cv2.GC_BGD
    for (cx,cy,rx,ry) in HINT.get(k,[]): cv2.ellipse(gm,(int(cx*w),int(cy*h)),(int(rx*w),int(ry*h)),0,0,360,int(cv2.GC_FGD),-1)
    cv2.grabCut(im,gm,None,np.zeros((1,65)),np.zeros((1,65)),6,cv2.GC_INIT_WITH_MASK)
    m=((gm==1)|(gm==3)).astype(np.uint8)
    n,lab,st,_=cv2.connectedComponentsWithStats(m); q=np.zeros_like(m)
    for i in range(1,n):
        if st[i,4]>1800: q[lab==i]=1
    inv=1-q; n,lab,st,_=cv2.connectedComponentsWithStats(inv)
    for i in range(1,n):
        if st[i,4]<90: q[lab==i]=1
    return im,q
HINT={'faroul':[(.686,.42,.11,.08)],'musharib':[(.555,.28,.175,.148),(.46,.52,.09,.12)]}
FADE={'river':[(.38,1,.47,.63,105,75),(.08,.36,.80,.93,60,255)],'faroul':[(0,.62,.62,.74,130,70)]}
def fade(k,im,q):
    h,w=q.shape; yy,xx=np.mgrid[0:h,0:w].astype(np.float32); yy/=h; xx/=w; hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV); a=np.ones((h,w),np.float32)
    for (x0,x1,y0,y1,v,sat) in FADE.get(k,[]):
        t=np.clip((yy-y0)/(y1-y0),0,1)*((xx>x0)&(xx<x1)); lum=np.clip((hsv[...,2].astype(np.float32)-v)/60,0,1)*(hsv[...,1]<sat); a*=1-cv2.GaussianBlur((t*lum).astype(np.float32),(0,0),4)
    return a
def place(img,k,p,mask,bg,paperimg):
    im,q=portrait(k); fd=fade(k,im,q); ys,xs=np.where(q>0); x0,x1,y0,y1=xs.min(),xs.max(),ys.min(),ys.max(); pad=14
    x0,y0=max(0,x0-pad),max(0,y0-pad);x1,y1=min(im.shape[1],x1+pad),min(im.shape[0],y1+pad); im,q,fd=im[y0:y1,x0:x1],q[y0:y1,x0:x1],fd[y0:y1,x0:x1]
    im=cv2.bilateralFilter(im,5,16,3); s=p['h']/im.shape[0]; im=cv2.resize(im,None,fx=s,fy=s,interpolation=cv2.INTER_LANCZOS4).astype(np.float32); bl=cv2.GaussianBlur(im,(0,0),1.6); im=np.clip(im+(im-bl)*.7,0,255)
    qa=cv2.resize(q.astype(np.float32),(im.shape[1],im.shape[0]),interpolation=cv2.INTER_CUBIC); hard=cv2.GaussianBlur(qa,(0,0),2.2)
    core=np.clip((cv2.GaussianBlur(cv2.erode((hard>.5).astype(np.float32),np.ones((5,5))),(0,0),2.2)-.15)/.7,0,1)
    if k in FLAT: core=np.clip((cv2.GaussianBlur(cv2.erode((qa>.5).astype(np.float32),np.ones((3,3))),(0,0),1.0)-.1)/.8,0,1)
    core*=cv2.resize(fd,(qa.shape[1],qa.shape[0]))
    h,w=qa.shape; cx,cy=p['at']; X,Y=int(cx-w/2),int(cy-h/2)
    F=np.zeros((H,W,3),np.float32)+246; A=np.zeros((H,W),np.float32); Q=np.zeros((H,W),np.float32)
    sx0,sy0=max(0,X),max(0,Y); sx1,sy1=min(W,X+w),min(H,Y+h); F[sy0:sy1,sx0:sx1]=im[sy0-Y:sy1-Y,sx0-X:sx1-X]; A[sy0:sy1,sx0:sx1]=core[sy0-Y:sy1-Y,sx0-X:sx1-X]; Q[sy0:sy1,sx0:sx1]=np.clip(cv2.GaussianBlur(cv2.dilate((hard>.5).astype(np.float32),np.ones((9,9))),(0,0),3)[sy0-Y:sy1-Y,sx0-X:sx1-X],0,1)
    under=paperimg*(1-mask[...,None])+bg*mask[...,None]
    # sombra suave del cuerpo sobre el fondo
    sh=cv2.GaussianBlur(np.roll(A,(14,10),(0,1)),(0,0),20)*mask; under=under*(1-.32*sh[...,None])
    ratio=np.clip(F/(200 if k in FLAT else 238),0,1); soft=under*(ratio*Q[...,None]+(1-Q[...,None]))
    out=soft*(1-A[...,None])+F*A[...,None]
    # por debajo de `cut`, el cuerpo se queda dentro del brochazo
    yy=np.mgrid[0:H,0:W][0].astype(np.float32); low=np.clip((yy-p['cut'])/60,0,1)[...,None]; inside=mask[...,None]
    base=paperimg*(1-inside)+out*inside
    return out*(1-low)+base*low, A
