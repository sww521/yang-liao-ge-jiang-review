import sys; sys.path.insert(0, 'scripts')
from glb_inspect import *
import numpy as np
from PIL import Image, ImageDraw
# front projection wireframe of chest/chin region, final vs baseline
for label, path in [('final', 'output/sheep-candidate4-a-repair.glb'),
                    ('baseline', 'baseline/sheep-candidate4-baseline-2bd53a9b.glb')]:
    data, js, binchunk = load_glb(path)
    p = js['meshes'][0]['primitives'][0]
    pos, _ = accessor(js, binchunk, p['attributes']['POSITION'])
    idx, _ = accessor(js, binchunk, p['indices']); idx = idx.reshape(-1, 3)
    img = Image.new('RGB', (900, 900), (250, 250, 250)); d = ImageDraw.Draw(img)
    def proj(v):
        return (450 + v[0] * 1100, 450 - (v[1] + 0.25) * 1100)
    drawn = 0
    for tri in idx:
        c = pos[tri].mean(0)
        if abs(c[0]) < 0.42 and -0.75 < c[1] < 0.05 and c[2] > 0.25:
            pts = [proj(pos[i]) for i in tri]
            d.line(pts + [pts[0]], fill=(70, 70, 90), width=1); drawn += 1
    d.text((20, 20), f'{label} chest/chin wireframe faces={drawn}', fill=(0, 0, 0))
    img.save(f'visual-evidence/wireframe-{label}.jpg', quality=92)
    print(label, drawn)
