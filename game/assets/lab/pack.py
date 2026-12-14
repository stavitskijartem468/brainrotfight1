from PIL import Image,ImageFilter,ImageChops
from pathlib import Path
import sys
import numpy as np
root=Path(__file__).resolve().parent
key=sys.argv[1];p=Path(sys.argv[2])/key
a=Image.open(str(p)+'-AO.png').convert('L');n=Image.open(str(p)+'-NORMAL.png').convert('RGB')
# Fade rays that hit a grazing or back-facing surface. Keep AO conservative.
mask=n.getchannel(2).point(lambda z:max(0,min(255,(z-170)*4)))
n=Image.composite(n,Image.new('RGB',n.size,(128,128,255)),mask)
a=a.filter(ImageFilter.MedianFilter(3)).point(lambda z:210+45*z/255)
n.save(root/(key+'-n.webp'),quality=92);a.save(root/(key+'-ao.webp'),quality=88)
if key.endswith('2048'):
 r,g,_=n.split()
 def diff(im,x,y):return ImageChops.subtract(ImageChops.offset(im,x,y),ImageChops.offset(im,-x,-y),2,128)
 ImageChops.blend(diff(r,1,0),diff(g,0,1),.5).save(root/(key+'-curvature.webp'),quality=80)
