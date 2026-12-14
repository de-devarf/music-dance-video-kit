import sys,glob,subprocess,shutil
from PIL import Image
name,a,b=sys.argv[1],sys.argv[2],sys.argv[3]
d=f'work/stills/{name}'; shutil.rmtree(d,ignore_errors=True)
r=subprocess.run([sys.executable,'-X','utf8','tools/web-engine/render_web.py','work/page','--frames-dir',d,'--start',a,'--end',b],capture_output=True,text=True)
fs=sorted(glob.glob(d+'/*.jp*g'))
if not fs: print(r.stdout[-800:],r.stderr[-800:])
w,h=384,216; cols=6; rows=(len(fs)+cols-1)//cols
im=Image.new('RGB',(cols*w,rows*h))
for i,f in enumerate(fs): im.paste(Image.open(f).convert('RGB').resize((w,h)),((i%cols)*w,(i//cols)*h))
im.save(f'work/stills/{name}.jpg',quality=85); print(len(fs))
