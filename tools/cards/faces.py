# Caras para las ventanas: un cuadrado de la tarjeta sin letra (b/<clave>.png), 256 px. Se ven en un círculo.
from PIL import Image
import sys
BOX={ # x, y, lado; la cara va en el centro del círculo, no del cuerpo
'salida':(1445,110,500),'azaka':(1262,85,470),'river':(1155,85,770),'musharib':(1305,112,490),'hew':(1290,185,460),
'faroul':(1232,130,650),'qawasha':(1275,195,440),'eku':(1262,145,440),'shago':(1260,125,500)}
if __name__=='__main__':
    for k in (sys.argv[1:] or BOX):
        x,y,s=BOX[k]; Image.open(f'b/{k}.png').convert('RGB').crop((x,y,x+s,y+s)).resize((256,256),Image.LANCZOS).save(f'{k}-face.webp',quality=88,method=6)
