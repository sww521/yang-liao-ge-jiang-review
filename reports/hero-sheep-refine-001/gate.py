#!/usr/bin/env python3
import hashlib, json, os, sys
from PIL import Image
ROOT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', 'out')
MANIFEST = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'asset-sha256.txt')
fails = 0; checks = 0
def check(name, ok, detail=''):
    global fails, checks; checks += 1
    print(f"CHECK {'PASS' if ok else 'FAIL'} {name} {detail}")
    if not ok: fails += 1
required = []
for p in (70, 65, 60):
    required += [f'sheep-refine-bell{p}.blend', f'sheep-source-bell{p}.glb',
                 f'sheep-runtime-bell{p}.blend', f'sheep-runtime-bell{p}.glb',
                 f'sheep-runtime-bell{p}-opt.glb', f'stats-bell{p}.json',
                 f'stats-bell{p}-runtime.json', f'bell{p}-views.jpg']
    for v in ('front','oblique','oblique-left','side','side-left','bottom','connection'):
        required += [f'bell{p}-{v}.jpg']
required += ['compare-bell-70-65-60.jpg','compare-bottom.jpg','compare-connection.jpg',
             'compare-oblique.jpg','compare-before-after.jpg','clay-bottom.jpg','clay-connection.jpg']
for f in required:
    check(f'exists {f}', os.path.isfile(os.path.join(ROOT, f)) and os.path.getsize(os.path.join(ROOT, f)) > 0)
for p in (70, 65, 60):
    for v in ('front','oblique','oblique-left','side','side-left','bottom','connection'):
        im = Image.open(os.path.join(ROOT, f'bell{p}-{v}.jpg'))
        check(f'image-size bell{p}-{v}', im.size == (720, 720), str(im.size))
    s = json.load(open(os.path.join(ROOT, f'stats-bell{p}.json')))
    r = json.load(open(os.path.join(ROOT, f'stats-bell{p}-runtime.json')))
    check(f'stats tufts {p}', s['tufts'] == 48)
    check(f'stats runtime-tris {p}', r['total_tris'] == 60137, str(r['total_tris']))
    check(f'stats bones {p}', r['bones'] == 16)
# manifest hash verification
entries = {}
for line in open(MANIFEST):
    line = line.strip()
    if not line: continue
    h, f = line.split(None, 1); entries[f.strip().lstrip('*')] = h
check('manifest-count', len(entries) == len(required), f'{len(entries)} vs {len(required)}')
for f, h in sorted(entries.items()):
    path = os.path.join(ROOT, f)
    if not os.path.isfile(path):
        check(f'hash {f}', False, 'missing'); continue
    actual = hashlib.sha256(open(path, 'rb').read()).hexdigest()
    check(f'hash {f}', actual == h)
print(f'GATE checks={checks} failures={fails}')
sys.exit(1 if fails else 0)
