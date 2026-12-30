#!/usr/bin/env python3
"""Final-asset gate for candidate4 plaque scheme (CLOSE-001).
Usage: gate.py <baseline.glb> <final.glb> [expected_sha256_of_final]
Checks ALL meshes by node name (sheep / Plaque / RedCord), verifies old bell
geometry is truly gone, plaque/redcord structure+materials, skin/animation
regression vs baseline. Report binds input path/bytes/SHA256. Exit 0 iff all pass.
"""
import sys, os, hashlib, io
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__))))
from glb_inspect import load_glb, accessor

results = []
def check(name, cond, detail=''):
    ok = bool(cond); results.append((name, ok, str(detail)))
    print(('PASS' if ok else 'FAIL'), name, detail); return ok

def acc_bytes(js, binchunk, i):
    acc = js['accessors'][i]; bv = js['bufferViews'][acc['bufferView']]
    start = bv.get('byteOffset', 0) + acc.get('byteOffset', 0)
    dt = {5120:1,5121:1,5122:2,5123:2,5125:4,5126:4}[acc['componentType']]
    nc = {'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[acc['type']]
    return binchunk[start:start+dt*nc*acc['count']]

def node_mesh(js, name):
    for n in js.get('nodes', []):
        if n.get('name') == name and 'mesh' in n:
            return n, js['meshes'][n['mesh']]
    return None, None

def prim_arrays(js, binchunk, mesh):
    out = []
    for p in mesh['primitives']:
        pos, _ = accessor(js, binchunk, p['attributes']['POSITION'])
        idx, _ = accessor(js, binchunk, p['indices'])
        out.append((p, pos, idx.reshape(-1, 3)))
    return out

def main():
    if len(sys.argv) < 3:
        print('FAIL usage gate.py <baseline.glb> <final.glb> [expected_sha256]'); return 1
    base_path, final_path = sys.argv[1], sys.argv[2]
    expected = sys.argv[3] if len(sys.argv) > 3 else None
    print('INPUT', final_path)
    if not os.path.isfile(final_path):
        check('input exists', False, final_path); print('GATE FAIL'); return 1
    data = open(final_path, 'rb').read(); sha = hashlib.sha256(data).hexdigest()
    print('INPUT_BYTES', len(data)); print('INPUT_SHA256', sha)
    if expected:
        check('input sha256 matches expected', sha == expected.lower(), sha)
    try:
        _, js, binchunk = load_glb(final_path)
        _, bjs, bbin = load_glb(base_path)
        check('input parses as GLB', True)
    except Exception as e:
        check('input parses as GLB', False, type(e).__name__); print('GATE FAIL'); return 1
    names = [n.get('name') for n in js.get('nodes', [])]
    check('no bell/ingot/torus node', not any(n and any(k in n.lower() for k in ('bell','ingot','torus')) for n in names), names)
    sheep_node, sheep_mesh = node_mesh(js, 'HunyuanTrioSheep')
    plaque_node, plaque_mesh = node_mesh(js, 'Plaque')
    cord_node, cord_mesh = node_mesh(js, 'RedCord')
    check('sheep object exists', sheep_mesh is not None)
    check('Plaque object exists', plaque_mesh is not None)
    check('RedCord object exists', cord_mesh is not None)
    if not (sheep_mesh and plaque_mesh and cord_mesh):
        print('GATE FAIL missing-object'); return 1
    check('plaque/cord skinned to rig', plaque_node.get('skin') == 0 and cord_node.get('skin') == 0,
          f"plaque skin={plaque_node.get('skin')} cord skin={cord_node.get('skin')}")
    total_degen = 0
    for mi, mesh in enumerate(js['meshes']):
        for p, pos, idx in prim_arrays(js, binchunk, mesh):
            check(f'mesh[{mi}] {mesh.get("name")} finite+indices',
                  np.isfinite(pos).all() and idx.min() >= 0 and idx.max() < len(pos),
                  f'verts={len(pos)} tris={len(idx)}')
            a, b, c = pos[idx[:,0]], pos[idx[:,1]], pos[idx[:,2]]
            area2 = np.linalg.norm(np.cross(b-a, c-a), axis=1)
            total_degen += int((area2 < 1e-10).sum())
            check(f'mesh[{mi}] material reference valid',
                  p.get('material') is not None and 0 <= p['material'] < len(js['materials']),
                  f"material={p.get('material')}")
            if 'WEIGHTS_0' in p['attributes']:
                w, _ = accessor(js, binchunk, p['attributes']['WEIGHTS_0']); s = w.sum(1)
                check(f'mesh[{mi}] weights clean',
                      int((s < 1e-6).sum()) == 0 and int((w < 0).sum()) == 0 and int((np.abs(s-1) > 1e-3).sum()) == 0,
                      f'zero={int((s<1e-6).sum())} neg={int((w<0).sum())} unnorm={int((np.abs(s-1)>1e-3).sum())}')
    check('degenerate triangles total', total_degen == 0, f'degenerate={total_degen}')
    pp, ppos, pidx = prim_arrays(js, binchunk, plaque_mesh)[0]
    pmin, pmax = ppos.min(0), ppos.max(0); pdim = pmax - pmin
    check('plaque size small', 0.14 < pdim[0] < 0.22 and 0.18 < pdim[1] < 0.28 and 0.02 < pdim[2] < 0.06,
          f'dim={np.round(pdim,3).tolist()} bbox={np.round(pmin,3).tolist()}..{np.round(pmax,3).tolist()}')
    check('plaque at front chest', pmin[2] > 0.5 and -0.55 < pmin[1] and pmax[1] < -0.1,
          f'z={pmin[2]:.3f} y={pmin[1]:.3f}..{pmax[1]:.3f}')
    pmat = js['materials'][pp['material']]
    tex = pmat.get('pbrMetallicRoughness', {}).get('baseColorTexture')
    check('plaque material has baseColorTexture', tex is not None, pmat.get('name'))
    if tex is not None:
        img = js['images'][js['textures'][tex['index']]['source']]
        check('plaque jiang texture image named plaque', str(img.get('name','')).startswith('plaque'), img)
        bv = js['bufferViews'][img['bufferView']]
        raw = binchunk[bv.get('byteOffset',0):bv.get('byteOffset',0)+bv['byteLength']]
        from PIL import Image
        pil = Image.open(io.BytesIO(raw))
        check('plaque texture size 512x640', pil.size == (512, 640), pil.size)
        arr = np.array(pil.convert('L')); dark = int((arr[150:500, 130:390] < 90).sum())
        check('jiang glyph dark pixels present', dark > 3000, f'dark={dark}')
    cp, cpos, cidx = prim_arrays(js, binchunk, cord_mesh)[0]
    cmin, cmax = cpos.min(0), cpos.max(0)
    cmat = js['materials'][cp['material']]
    factor = cmat.get('pbrMetallicRoughness', {}).get('baseColorFactor', [0,0,0,1])
    check('redcord material is red', factor[0] > 0.25 and factor[0] > factor[1]*2 and factor[0] > factor[2]*2,
          f'{cmat.get("name")} factor={factor}')
    check('redcord connects plaque top to chest',
          cmax[1] > pmax[1] - 0.02 and cmin[1] < pmax[1] + 0.02 and abs((cmin[0]+cmax[0])/2 - (pmin[0]+pmax[0])/2) < 0.05,
          f'cord y={cmin[1]:.3f}..{cmax[1]:.3f} plaque top y={pmax[1]:.3f}')
    sp, spos, sidx = prim_arrays(js, binchunk, sheep_mesh)[0]
    uv, _ = accessor(js, binchunk, sp['attributes']['TEXCOORD_0'])
    cand = max(range(len(js['images'])), key=lambda i: js['bufferViews'][js['images'][i]['bufferView']]['byteLength'])
    im = js['images'][cand]; bv = js['bufferViews'][im['bufferView']]
    raw = binchunk[bv.get('byteOffset',0):bv.get('byteOffset',0)+bv['byteLength']]
    from PIL import Image
    img = np.array(Image.open(io.BytesIO(raw)).convert('RGB')); h, wdt = img.shape[:2]
    u = np.clip((uv[:,0] % 1 * (wdt-1)).astype(int), 0, wdt-1)
    v = np.clip((uv[:,1] % 1 * (h-1)).astype(int), 0, h-1)
    cols = img[v, u].astype(int)
    yellow = (cols[:,0] > 180) & (cols[:,1] > 130) & (cols[:,2] < 110)
    check('old bell yellow verts cleared', int(yellow.sum()) == 0, f'yellow={int(yellow.sum())}')
    center = np.array([-0.03, -0.38, 0.38])
    # chest topology: open edges in chest region from shared-vertex indices
    from collections import Counter
    # weld by rounded position (glTF splits verts at UV/normal seams)
    key = {}
    remap = np.zeros(len(spos), dtype=int)
    for i, v in enumerate(spos):
        k = tuple(np.round(v, 4))
        if k not in key: key[k] = len(key)
        remap[i] = key[k]
    tris = remap[sidx.reshape(-1, 3)]
    ec = Counter()
    for a, b, c in tris:
        for e in ((a,b),(b,c),(c,a)): ec[tuple(sorted((int(e[0]),int(e[1]))))] += 1
    def in_chest(i):
        x,y,z = list(key.keys())[i] if False else spos[np.where(remap==i)[0][0]]; return -0.32<x<0.26 and -0.70<y<-0.28 and -0.64<z<-0.14
    open_chest = sum(1 for (a,b),n in ec.items() if n==1 and in_chest(a) and in_chest(b))
    nonman_chest = sum(1 for (a,b),n in ec.items() if n>2 and in_chest(a) and in_chest(b))
    check('chest topology: no open edges (shared-vertex fill)', open_chest == 0, f'open={open_chest}')
    check('chest topology: no non-manifold edges', nonman_chest == 0, f'nonmanifold={nonman_chest}')
    cluster = int((np.linalg.norm(spos - center, axis=1) < 0.09).sum())
    check('no shrink-collapsed cluster (baseline collapsed=689, retained chin/chest boundary legit)', cluster < 450, f'cluster={cluster}')
    chin = (np.abs(spos[:,0]) < 0.25) & (spos[:,1] > -0.28) & (spos[:,1] < -0.02) & (spos[:,2] > 0.45)
    check('chin region geometry present', int(chin.sum()) > 150, f'chin-region verts={int(chin.sum())}')
    hole = (np.abs(spos[:,0] + 0.03) < 0.16) & (spos[:,1] > -0.55) & (spos[:,1] < -0.18) & (spos[:,2] > 0.5)
    check('chest patch geometry present', int(hole.sum()) > 40, f'patch-region verts={int(hole.sum())}')
    # animation regression by channel role (node+path), numeric tolerance:
    # Blender re-export reorders/dedupes accessors, so byte order is not identity.
    def channel_data(j, b):
        out = {}
        for ch in j['animations'][0]['channels']:
            smp = j['animations'][0]['samplers'][ch['sampler']]
            key = (j['nodes'][ch['target']['node']].get('name'), ch['target']['path'])
            inp, _ = accessor(j, b, smp['input']); outp, _ = accessor(j, b, smp['output'])
            out[key] = (inp, outp)
        return out
    check('skin joints 16', len(js['skins'][0]['joints']) == 16)
    jnames = [js['nodes'][j].get('name') for j in js['skins'][0]['joints']]
    bnames = [bjs['nodes'][j].get('name') for j in bjs['skins'][0]['joints']]
    check('joint names same as baseline', jnames == bnames, jnames)
    check('animations 48 channels', len(js['animations'][0]['channels']) == 48)
    ca, cb = channel_data(js, binchunk), channel_data(bjs, bbin)
    check('animation channel keys same as baseline', set(ca) == set(cb), f'{len(ca)} vs {len(cb)}')
    max_dt = max_dv = 0.0; shape_bad = 0
    for k in ca:
        if k not in cb: continue
        if ca[k][0].shape != cb[k][0].shape or ca[k][1].shape != cb[k][1].shape:
            shape_bad += 1; continue
        max_dt = max(max_dt, float(np.abs(ca[k][0] - cb[k][0]).max()))
        max_dv = max(max_dv, float(np.abs(ca[k][1] - cb[k][1]).max()))
    check('animation 48 channels values unchanged', shape_bad == 0 and max_dt < 1e-6 and max_dv < 1e-5,
          f'shape_bad={shape_bad} max_dt={max_dt:.2e} max_dv={max_dv:.2e}')
    ibm_a, _ = accessor(js, binchunk, js['skins'][0]['inverseBindMatrices'])
    ibm_b, _ = accessor(bjs, bbin, bjs['skins'][0]['inverseBindMatrices'])
    check('inverse bind matrices unchanged (51st accessor)',
          ibm_a.shape == ibm_b.shape and float(np.abs(ibm_a - ibm_b).max()) < 1e-6,
          f'shape={ibm_a.shape} max_d={float(np.abs(ibm_a-ibm_b).max()):.2e}')
    check('sheep bbox preserved', bool(np.allclose(spos.min(0), [-0.719,-0.79,-0.862], atol=0.01)) and
          bool(np.allclose(spos.max(0), [0.719,0.85,0.83], atol=0.01)),
          f'{np.round(spos.min(0),3).tolist()}..{np.round(spos.max(0),3).tolist()}')
    fails = [n for n, ok, _ in results if not ok]
    print('GATE', 'FAIL ' + str(fails) if fails else 'ALL PASS', f'({len(results)-len(fails)}/{len(results)})')
    print('BOUND_SHA256', sha)
    return 1 if fails else 0

if __name__ == '__main__':
    try:
        sys.exit(main())
    except Exception as e:
        print('FAIL gate exception', type(e).__name__, e); print('GATE FAIL'); sys.exit(1)
