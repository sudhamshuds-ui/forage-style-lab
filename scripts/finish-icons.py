"""
The ingredient icons' last step: trim, centre and size the cut-outs painted by prototypes/icons.html
(one <id>.png each), with a touch more colour, since they are seen tiny.

  python scripts/finish-icons.py <folder of cut-outs> src/ingredients/icons docs/ui/kitchen/assets/icons

The first folder gets 128 px icons for the app, the second 320 px ones for Paper. Needs pillow and numpy.
"""
import os,sys
from PIL import Image, ImageFilter, ImageEnhance
import numpy as np
src,app,doc=sys.argv[1:4]
for d in (app,doc): os.makedirs(d,exist_ok=True)
# How much of its square each fills: round, heavy things a little less, so they all look the same size.
FILL={'apple':.94,'tomato':.94,'orange':.97,'cabbage':.95,'onion':.98,'garlic':.98,'pepper':.95,'peach':.97,'lemon':.98,'mushroom':.95,'strawberry':.96,'spinach':.96,'rice':1,'eggs':.98,'potato':.98,'blueberries':.95}
def finish(f,S):
    n=f[:-4]; im=Image.open(f'{src}/{f}').convert('RGBA'); im.putalpha(im.getchannel('A').filter(ImageFilter.MinFilter(5)))
    rgb=ImageEnhance.Contrast(ImageEnhance.Color(im.convert('RGB')).enhance(1.14)).enhance(1.05); rgb.putalpha(im.getchannel('A')); im=rgb
    r,g,b,a=[np.asarray(c,dtype=np.float32) for c in im.split()]; A=a/255
    pm=Image.merge('RGBA',[Image.fromarray((c*A).round().astype('uint8')) for c in (r,g,b)]+[Image.fromarray(a.astype('uint8'))]); pm=pm.crop(pm.getchannel('A').getbbox())
    k=FILL.get(n,1)*S*.97/max(pm.size); pm=pm.resize((max(1,round(pm.width*k)),max(1,round(pm.height*k))),Image.LANCZOS)
    c=Image.new('RGBA',(S,S),(0,0,0,0)); c.paste(pm,((S-pm.width)//2,(S-pm.height)//2)); r,g,b,a=[np.asarray(x,dtype=np.float32) for x in c.split()]; A=np.maximum(a/255,1e-3)
    return Image.merge('RGBA',[Image.fromarray(np.clip(x/A,0,255).astype('uint8')) for x in (r,g,b)]+[Image.fromarray(a.astype('uint8'))])
for f in sorted(os.listdir(src)):
    if f.endswith('.png'): finish(f,128).save(f'{app}/{f[:-4]}.webp',quality=90,method=6); finish(f,320).save(f'{doc}/{f[:-4]}.webp',quality=92,method=6)
print(len(os.listdir(app)),'icons', sum(os.path.getsize(f'{app}/{x}') for x in os.listdir(app))//1024,'KB for the app')
