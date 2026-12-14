"""Contact sheet of stills: python work/sheet.py name t0,t1,... [cols]  or  name start:end:step"""
import subprocess, sys, shutil
from pathlib import Path
from PIL import Image, ImageDraw
name, spec = sys.argv[1], sys.argv[2]
cols = int(sys.argv[3]) if len(sys.argv) > 3 else 4
if ':' in spec:
    a, b, s = map(float, spec.split(':')); ts = []; x = a
    while x < b - 1e-9: ts.append(round(x, 3)); x += s
else:
    ts = [float(x) for x in spec.split(',')]
out = Path('work/stills') / name
shutil.rmtree(out, ignore_errors=True)
r = subprocess.run([sys.executable, '-X', 'utf8', 'tools/web-engine/render_web.py', 'work/page', '--stills', ','.join(f'{t:.3f}' for t in ts), '--out', str(out)], capture_output=True, text=True)
log = [l for l in (r.stdout + r.stderr).splitlines() if 'still ' not in l and 'X4122' not in l and 'warning X' not in l]
print('\n'.join(log[-25:]))
tw, th = 1920 // cols, 1080 // cols
rows = (len(ts) + cols - 1) // cols
sheet = Image.new('RGB', (tw * cols, th * rows))
d = ImageDraw.Draw(sheet)
for i, t in enumerate(ts):
    f = out / f'still-{t:08.3f}.png'
    if not f.exists(): continue
    im = Image.open(f).convert('RGB').resize((tw, th), Image.LANCZOS)
    x, y = (i % cols) * tw, (i // cols) * th
    sheet.paste(im, (x, y)); d.text((x + 6, y + 4), f'{t:.2f}', fill=(255, 255, 0))
sheet.save(out / 'sheet.png'); print('sheet', out / 'sheet.png', len(ts))
