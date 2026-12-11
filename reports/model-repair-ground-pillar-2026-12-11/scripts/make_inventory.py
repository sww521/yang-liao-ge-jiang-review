import os,hashlib
ROOT=os.path.expanduser('~/workspace/goals/yang-liao-ge-jiang-mini-game/hidden_files/model-repair-ground-pillar-2026-12-11')
include=[]
for base,dirs,files in os.walk(ROOT):
    dirs[:] = [d for d in dirs if d not in ('original-check','candidate-check')]
    for f in files:
        if f.endswith('.blend1') or f=='file-inventory.md': continue
        p=os.path.join(base,f); include.append(os.path.relpath(p,ROOT))
lines=['# 文件清单（SHA-256）','',f'根目录：`{ROOT}`','', '| 文件 | 大小 (B) | SHA-256 |','|---|---:|---|']
for rel in sorted(include):
    p=os.path.join(ROOT,rel); data=open(p,'rb').read(); lines.append(f'| `{rel}` | {len(data)} | `{hashlib.sha256(data).hexdigest()}` |')
lines += ['', '说明：`renders/original-check/` 与 `renders/candidate-check/` 为过程检查图，未列入正式交付清单；正式对照图在 `renders/` 根目录。']
open(os.path.join(ROOT,'docs/file-inventory.md'),'w').write('\n'.join(lines)+'\n')
print('\n'.join(lines))
