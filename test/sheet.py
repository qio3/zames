# Склеить скриншоты прогона в листы: sheet.py <папка> <метка>
from PIL import Image,ImageDraw
import glob,os,sys
D,tag=sys.argv[1],sys.argv[2]; D=open(f'{D}/{tag}.last').read().strip(); f=sorted(glob.glob(f'{D}/{tag}-*.jpg')); ph=[x for x in f if '-ph-' in x]; tv=[x for x in f if '-ph-' not in x]
def sheet(L,w,h,c,o):
    if not L: return
    r=(len(L)+c-1)//c; im=Image.new('RGB',(c*w,r*(h+16)),'black'); d=ImageDraw.Draw(im)
    for i,x in enumerate(L): im.paste(Image.open(x).convert('RGB').resize((w,h)),(i%c*w,i//c*(h+16)+16)); d.text((i%c*w+4,i//c*(h+16)+2),os.path.basename(x)[:-4].encode('ascii','ignore').decode(),fill='white')
    im.save(o); print(o)
for k in range(0,len(tv),12): sheet(tv[k:k+12],640,360,3,f'{D}/_{tag}_tv{k//12}.png')
sheet(ph,195,422,9,f'{D}/_{tag}_ph.png')
