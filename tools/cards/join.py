import cv2,numpy as np,sys,glob
ks=sys.argv[1:] or 'salida azaka river musharib hew faroul qawasha'.split()
for k in ks:
    b=cv2.imread(f'b/{k}.png',-1).astype(np.float32); t=cv2.imread(f'html/{k}.png',-1).astype(np.float32); a=t[...,3:]/255
    # tinta: multiplica un poco con el papel, así se nota la fibra
    pap=b[...,:3]; ink=t[...,:3]*(.55+.45*pap/255); out=pap*(1-a*.93)+ink*a*.93; al=b[...,3:]
    r=np.dstack([out,al]); r[al[...,0]<1,:3]=pap[540,20]; cv2.imwrite(f'out_{k}.png',np.clip(r,0,255).astype(np.uint8))
