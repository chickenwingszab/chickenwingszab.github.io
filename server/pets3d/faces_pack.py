# The portraits of faces.py on their backdrops: python faces_pack.py <folder with the five png>  writes faces.js (256 px each, inside the script, because
# pictures and frames are drawn from it) and home/cast.webp (all five in a row, for the first page).
import base64, io, os, sys
from PIL import Image
D=sys.argv[1]; R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'); B=dict(dog=('#e3d3bc','#c9b394'),cat=('#d8c8d4','#b7a0b2'),rabbit=('#e0e7ec','#bccad4'),bear=('#ccd6c5','#a5b39c'),pig=('#f0e0da','#d9bfb6'))
rgb=lambda h:tuple(int(h[i:i+2],16) for i in(1,3,5)); out={}
def back(n,a,b):
    a,b=rgb(a),rgb(b); im=Image.new('RGB',(1,n)); [im.putpixel((0,y),tuple(round(p+(q-p)*y/(n-1)) for p,q in zip(a,b))) for y in range(n)]; return im.resize((n,n)).convert('RGBA')
for k,(a,b) in B.items():
    f=Image.open(f'{D}/{k}.png').convert('RGBA'); n=f.width
    if k=='rabbit': q=round(n*.80); f=f.crop(((n-q)//2,n-q,(n-q)//2+q,n)); n=q # the ears leave the portrait at the top
    im=back(n,a,b); im.alpha_composite(f); o=io.BytesIO(); im.convert('RGB').resize((256,256),Image.LANCZOS).save(o,'WEBP',quality=84,method=6); out[k]=base64.b64encode(o.getvalue()).decode()
open(f'{R}/faces.js','w').write('// The five profile pictures. Written by server/pets3d/faces_pack.py.\nconst Faces = {\n'+',\n'.join(f"  {k}: 'data:image/webp;base64,{v}'" for k,v in out.items())+'\n};\n')
W,H=1500,700; c=Image.new('RGBA',(W,H))
for k,x,w,y in (('cat',250,560,150),('pig',1250,560,150),('bear',500,610,105),('rabbit',1010,760,-52),('dog',752,680,62)):
    f=Image.open(f'{D}/{k}.png').convert('RGBA').resize((w,w),Image.LANCZOS); t=Image.new('RGBA',(W,H)); t.paste(f,(x-w//2,y)); c.alpha_composite(t)
c.save(f'{R}/home/cast.webp',quality=86,method=6); print({k:len(v) for k,v in out.items()},os.path.getsize(f'{R}/home/cast.webp'))
