#!/usr/bin/env python3
"""Compute WeChat main/subpackage byte sizes from a real build output zip or dir.
Main = all files not under any game.json subPackages root. No estimation."""
import sys, os, json, hashlib, zipfile, pathlib
def load(src):
    files={}
    if os.path.isdir(src):
        for p in pathlib.Path(src).rglob('*'):
            if p.is_file(): files[str(p.relative_to(src)).replace(os.sep,'/')]=p.read_bytes()
    else:
        z=zipfile.ZipFile(src)
        for i in z.infolist():
            if not i.is_dir(): files[i.filename]=z.read(i.filename)
        # strip common top folder if game.json not at root
        if 'game.json' not in files:
            cands=[n for n in files if n.endswith('/game.json')]
            if len(cands)==1:
                prefix=cands[0][:-len('game.json')]
                files={n[len(prefix):]:b for n,b in files.items() if n.startswith(prefix)}
    return files
def main(src):
    files=load(src)
    if 'game.json' not in files: print('FAIL no game.json at build root'); return 1
    gj=json.loads(files['game.json'].decode('utf-8'))
    subs=gj.get('subPackages') or gj.get('subpackages') or []
    roots=[]
    for s in subs:
        r=(s.get('root') or '').strip('/')
        if r: roots.append((s.get('name',''),r+'/'))
    roots.sort(key=lambda x:-len(x[1]))
    buckets={'__main__':[]}
    for name,r in roots: buckets[r]=[]
    for n,b in sorted(files.items()):
        hit=next((r for _,r in roots if n.startswith(r)),'__main__')
        buckets[hit].append((n,len(b),hashlib.sha256(b).hexdigest()))
    total=0
    for k,v in buckets.items():
        s=sum(x[1] for x in v); total+=s
        print(f"[{k}] files={len(v)} bytes={s} MB={s/1000000:.4f} MiB={s/1048576:.4f}")
        for n,sz,h in v: print(f"  {sz}\t{h}\t{n}")
    print(f"[TOTAL] files={len(files)} bytes={total}")
    print("game.json="+json.dumps(gj,ensure_ascii=False))
    wasm=[(n,len(b),hashlib.sha256(b).hexdigest()) for n,b in files.items() if n.endswith('bullet.release.wasm.wasm')]
    print(f"bullet_wasm={wasm}")
    if not wasm: print('FAIL bullet.release.wasm.wasm missing'); return 2
    if not any(n.startswith(r) for n,_,_ in wasm for _,r in roots):
        print('FAIL bullet wasm not under any subpackage root'); return 3
    main_bytes=sum(x[1] for x in buckets['__main__'])
    print(f"main_le_3.5MB_decimal={main_bytes<=3500000} main_le_3.5MiB={main_bytes<=int(3.5*1048576)} main_le_4MB_decimal={main_bytes<=4000000}")
    return 0
if __name__=='__main__': sys.exit(main(sys.argv[1]))
