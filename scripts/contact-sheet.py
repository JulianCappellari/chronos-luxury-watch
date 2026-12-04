"""Contact sheet of capture-craft-precision stills. python scripts/contact-sheet.py <dir> <label> <viewport>"""
import sys
from PIL import Image
d, label, vp = sys.argv[1:4]
fs = ['m0.9', 'm0.5', 'm0.2', '0', '0.3', '0.7', '1.2']
w, h, s = (1440, 900, 0.4) if vp == 'desktop' else (390, 844, 0.5)
ims = [Image.open(f'{d}/{label}-{vp}-{f}.png').resize((int(w*s), int(h*s))) for f in fs]
cols = 4 if vp == 'desktop' else 7
rows = -(-len(ims) // cols)
sheet = Image.new('RGB', (ims[0].width*cols, ims[0].height*rows))
for k, i in enumerate(ims): sheet.paste(i, ((k % cols)*i.width, (k//cols)*i.height))
sheet.save(f'{d}/_sheet-{label}-{vp}.png')
