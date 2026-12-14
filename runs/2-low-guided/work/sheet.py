import sys,glob,subprocess,shutil,os
from PIL import Image
name=sys.argv[1]; times=sys.argv[2]; cols=int(sys.argv[3]) if len(sys.argv)>3 else 4
d=f'work/stills/{name}'
shutil.rmtree(d,ignore_errors=True)
r=subprocess.run([sys.executable,'-X','utf8','tools/web-engine/render_web.py','work/page','--stills',times,'--out',d],capture_output=True,text=True)
if r.returncode!=0 or 'rror' in r.stdout+r.stderr: print((r.stdout+r.stderr)[-1500:])
fs=sorted(glob.glob(d+'/*.png'))
w,h=480,270
rows=(len(fs)+cols-1)//cols
im=Image.new('RGB',(cols*w,rows*h))
for i,f in enumerate(fs):
    im.paste(Image.open(f).convert('RGB').resize((w,h),Image.LANCZOS),((i%cols)*w,(i//cols)*h))
im.save(f'work/stills/{name}.jpg',quality=88)
print(len(fs),'stills')
