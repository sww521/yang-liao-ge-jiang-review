import json, collections, hashlib, pathlib
base = pathlib.Path('hidden_files/level1-scene-landing-2026-12-11')
ext_layout = base/'line-b/extension/ylgj-prefab-auto/layout.json'
v2_layout = base/'line-a/scene/level1-layout-v2-corrected.json'
for p in (ext_layout, v2_layout):
    b = p.read_bytes()
    print(p, len(b), 'sha256', hashlib.sha256(b).hexdigest())
    d = json.loads(b)
    print(' top keys:', list(d.keys()) if isinstance(d, dict) else type(d))
    inst = d['instances'] if isinstance(d, dict) else d
    print(' instances:', len(inst))
    print(' instance keys sample:', sorted(inst[0].keys()))
    print(' meta:', {k:v for k,v in d.items() if k!='instances'} if isinstance(d,dict) else '')

d = json.loads(ext_layout.read_bytes()); inst = d['instances']
d2 = json.loads(v2_layout.read_bytes()); inst2 = d2['instances']
print('\n== ext layout.json vs line-a v2 ==')
print('same instance count:', len(inst)==len(inst2))
ids = [i['id'] for i in inst]; ids2=[i['id'] for i in inst2]
print('same id set:', set(ids)==set(ids2), 'dup ids ext:', len(ids)-len(set(ids)))
diff=0
m2={i['id']:i for i in inst2}
for i in inst:
    j=m2.get(i['id'])
    if j is None: continue
    for k in set(i)|set(j):
        if i.get(k)!=j.get(k): diff+=1
print('field diffs (same-id):', diff)

BATCHES = {
0:['ground-v4'],
1:['floater-a-v4','crate-v4','floater-140','ground-140','ground-240','ground-360','ground-thin-240'],
2:['stone-pillar-n1','spring-n2','finish-flag-n3-v2','star-n4','checkpoint-n5'],
3:['mountain-near','mountain-mid','mountain-far','cloud-small','cloud-medium','cloud-large'],
4:['grass-tuft-a','grass-tuft-b','flower-daisy','flower-yellow','clover','mushroom-v2','rock-a','rock-b','tree-round','tree-pine'],
}
asset_batch={a:n for n,ns in BATCHES.items() for a in ns}
cnt=collections.Counter(i['asset'] for i in inst)
layer=collections.Counter(i['layer'] for i in inst)
print('\n== per-asset instance counts (ext layout.json) ==')
total=0
for n in sorted(BATCHES):
    sub=0
    for a in BATCHES[n]:
        print(f'batch{n} {a}: {cnt.get(a,0)}')
        sub+=cnt.get(a,0)
    print(f'-- batch{n} assets={len(BATCHES[n])} instances={sub}')
    total+=sub
print('assets in layout:', len(cnt), 'assets in batches:', len(asset_batch))
print('layout assets not in batches:', sorted(set(cnt)-set(asset_batch)))
print('batch assets not in layout:', sorted(set(asset_batch)-set(cnt)))
print('batch instance total (incl trial batch0):', total, 'layout total:', len(inst))
print('batches1-4 instances:', total-cnt.get('ground-v4',0))
print('\n== per-layer ==')
for L in sorted(layer): print(L, layer[L])
print('layer total:', sum(layer.values()))
print('\n== batch x layer ==')
for n in sorted(BATCHES):
    c=collections.Counter(i['layer'] for i in inst if asset_batch.get(i['asset'])==n)
    print('batch',n,dict(sorted(c.items())),'sum',sum(c.values()))
print('\n== L6 decor detail ==')
c6=collections.Counter(i['asset'] for i in inst if i['layer']=='L6')
for a in sorted(c6): print(a,c6[a],'batch',asset_batch.get(a))
print('L6 total',sum(c6.values()))
print('\n== batch4 detail by layer ==')
for a in BATCHES[4]:
    c=collections.Counter(i['layer'] for i in inst if i['asset']==a)
    print(a,dict(c),'sum',sum(c.values()))
# spring / floater instances detail
print('\n== spring-n2 instances ==')
for i in inst:
    if i['asset']=='spring-n2': print(i)
print('\n== floater instances ==')
for i in inst:
    if 'floater' in i['asset']: print(i['id'],i['asset'],i['layer'],i['x'],i['y'],i.get('depth'),i.get('scale'))

print('\n== v2(95) -> ext(88) excluded ==')
eids={i['id'] for i in inst}
for i in inst2:
    if i['id'] not in eids: print(i['id'], i['asset'], i['layer'])
m={i['id']:i for i in inst2}; bad=0
for i in inst:
    j=m[i['id']]
    if (i['x'],i['y'],i['depth'],i['asset'],i['layer'])!=(j['logic']['x'],j['logic']['y'],j['logic']['depth'],j['asset'],j['layer']):
        bad+=1; print('mismatch',i['id'])
print('coord/asset/layer mismatches:',bad)
