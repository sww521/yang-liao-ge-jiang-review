import struct, json, sys, hashlib, pathlib
import numpy as np
from PIL import Image
import io

def load_glb(path):
    data = pathlib.Path(path).read_bytes()
    magic, ver, length = struct.unpack('<III', data[:12])
    assert magic == 0x46546C67, hex(magic)
    off = 12; js = None; binchunk = None
    while off < len(data):
        clen, ctype = struct.unpack('<II', data[off:off+8]); off += 8
        chunk = data[off:off+clen]; off += clen
        if ctype == 0x4E4F534A: js = json.loads(chunk)
        elif ctype == 0x004E4942: binchunk = chunk
    return data, js, binchunk

DT = {5120:'i1',5121:'u1',5122:'i2',5123:'u2',5125:'u4',5126:'f4'}
NC = {'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def accessor(js, binchunk, idx):
    acc = js['accessors'][idx]
    bv = js['bufferViews'][acc['bufferView']]
    dt = np.dtype(DT[acc['componentType']])
    n = NC[acc['type']]
    start = bv.get('byteOffset',0) + acc.get('byteOffset',0)
    stride = bv.get('byteStride')
    if stride and stride != dt.itemsize*n:
        raw = np.frombuffer(binchunk, dtype=np.uint8, count=stride*acc['count'], offset=start)
        raw = raw.reshape(acc['count'], stride)[:, :dt.itemsize*n].copy()
        arr = raw.view(dt).reshape(acc['count'], n)
    else:
        arr = np.frombuffer(binchunk, dtype=dt, count=acc['count']*n, offset=start).reshape(acc['count'], n)
    if acc.get('normalized'):
        arr = arr.astype(np.float64) / np.iinfo(dt).max
    return arr.copy(), acc

def inspect(path):
    data, js, binchunk = load_glb(path)
    out = {'file': str(path), 'bytes': len(data), 'sha256': hashlib.sha256(data).hexdigest()}
    out['meshes'] = []
    for m in js.get('meshes', []):
        prims = []
        for p in m['primitives']:
            pos, _ = accessor(js, binchunk, p['attributes']['POSITION'])
            idx, _ = accessor(js, binchunk, p['indices']) if 'indices' in p else (None, None)
            prims.append({'attrs': list(p['attributes'].keys()), 'vertices': int(len(pos)),
                          'triangles': int(len(idx)//3) if idx is not None else None,
                          'material': p.get('material'),
                          'bbox_min': pos.min(0).tolist(), 'bbox_max': pos.max(0).tolist()})
        out['meshes'].append({'name': m.get('name'), 'primitives': prims})
    out['materials'] = [{'name': m.get('name'), 'pbr': m.get('pbrMetallicRoughness', {}),
                         'normalTexture': m.get('normalTexture')} for m in js.get('materials', [])]
    out['images'] = []
    for im in js.get('images', []):
        bv = js['bufferViews'][im['bufferView']]
        raw = binchunk[bv.get('byteOffset',0):bv.get('byteOffset',0)+bv['byteLength']]
        try:
            pil = Image.open(io.BytesIO(raw)); size = pil.size; fmt = pil.format
        except Exception as e:
            size = None; fmt = str(e)
        out['images'].append({'name': im.get('name'), 'mime': im.get('mimeType'), 'bytes': bv['byteLength'],
                              'size': size, 'format': fmt})
    out['textures'] = js.get('textures', [])
    out['nodes'] = [{'name': n.get('name'), 'mesh': n.get('mesh'), 'skin': n.get('skin'),
                     'children': n.get('children'), 'translation': n.get('translation'),
                     'rotation': n.get('rotation'), 'scale': n.get('scale')} for n in js.get('nodes', [])]
    out['skins'] = [{'name': s.get('name'), 'joints': len(s['joints']),
                     'joint_names': [js['nodes'][j].get('name') for j in s['joints']]} for s in js.get('skins', [])]
    out['animations'] = [{'name': a.get('name'), 'channels': len(a['channels']),
                          'samplers': len(a['samplers'])} for a in js.get('animations', [])]
    out['extensionsUsed'] = js.get('extensionsUsed')
    # weights check on first primitive
    p = js['meshes'][0]['primitives'][0]
    if 'JOINTS_0' in p['attributes']:
        w, _ = accessor(js, binchunk, p['attributes']['WEIGHTS_0'])
        s = w.sum(1)
        out['weights'] = {'zero_sum': int((s < 1e-6).sum()), 'negative': int((w < 0).sum()),
                          'unnormalized_gt_1e-3': int((np.abs(s-1) > 1e-3).sum()),
                          'max_influences_nonzero': int((w > 0).sum(1).max())}
    return out, js, binchunk

if __name__ == '__main__':
    for path in sys.argv[1:]:
        out, _, _ = inspect(path)
        print(json.dumps(out, ensure_ascii=False, indent=1))
