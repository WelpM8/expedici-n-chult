from PIL import Image
import os
# Carpeta con las imágenes de origen (`<clave>.png`); el resto se escribe en la carpeta desde la que se ejecuta.
U=os.environ.get('CARD_SRC','./src/')
C={ # caja x0,y0,x1,y1 en fracciones
'river':(.52,.0,1,1),'azaka':(.56,.0,.99,.99),'faroul':(.44,.04,.98,.98),'hew':(0,0,1,1),
'musharib':(.52,.02,.99,.98),'qawasha':(0,0,1,1),'eku':(0,0,1,1),'shago':(0,0,1,1),'salida':(.52,.02,.98,.98)}
if __name__=='__main__':
    ims=[]
    for k,(a,b,c,d) in C.items():
        m=Image.open(U+k+'.png').convert('RGB'); w,h=m.size; m=m.crop((int(a*w),int(b*h),int(c*w),int(d*h))); m=m.resize((1300,int(m.height*1300/m.width)),Image.LANCZOS) if m.width>1300 else m; m.save(f'p_{k}.png'); ims.append(m); print(k,m.size)
    W=640; s=Image.new('RGB',(W*4,1500)); 
    for n,m in enumerate(ims): 
        t=m.resize((W,int(m.height*W/m.width))); s.paste(t,((n%4)*W,(n//4)*750))
    s.save('crops.png')
