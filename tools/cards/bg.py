from make import *; from cfg import P; import sys
for k in (sys.argv[1:] or P):
    p=P[k]; sd=p['seed']; pp=paper(p,sd); m=brush(p['box'],sd+5); b=backdrop(p,sd)
    # salpicaduras del color del fondo
    r=np.random.default_rng(sd+3); sp=np.zeros((H,W),np.uint8); x0,y0,x1,y1=p['box']
    for _ in range(26):
        side=r.random()<.5; x=int((x0-r.uniform(20,110)) if side else (x1+r.uniform(20,80))); y=int(r.uniform(y0-30,y1+20)); cv2.circle(sp,(x,y),int(r.choice([1,2,2,3,4,8])),255,-1,cv2.LINE_AA)
    m2=np.maximum(m,sp.astype(np.float32)/255*.8)
    out,_=place(None,k,p,m2,b,pp)
    out=out.astype(np.float32)
    for (x,y,sx,sy) in ((1118,72,1,1),(1948,72,-1,1),(1118,1018,1,-1),(1948,1018,-1,-1)):
        for a,c in (((x,y),(x+48*sx,y)),((x,y),(x,y+48*sy))):
            t=np.zeros((H,W),np.uint8); cv2.line(t,a,c,255,2); t=(t.astype(np.float32)/255*.32)[...,None]; out=out*(1-t)+hx(p['edge'])*.7*t
    out+=np.random.default_rng(sd+9).normal(0,2.2,out.shape)
    a=torn(sd+70,p.get('tear',10)); cv2.imwrite(f'b/{k}.png',np.dstack([np.clip(out,0,255),a*255]).astype(np.uint8)); print(k)
