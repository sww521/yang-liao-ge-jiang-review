#!/usr/bin/env python3
"""CLOSE-005 sheep material/texture provenance audit (content-level).

Parses the sheep reference source GLB and a target GLB independently and
compares embedded images by raw bytes SHA256, decoded pixel SHA256, and a
resize-tolerant content distance (mean abs diff of 128x128 RGB thumbnails),
because the optimize pipeline resizes/re-encodes textures (proven: the
before GLB sheep images have different raw hashes than the source).
Materials are compared by canonical parameter fingerprint (name removed,
texture indices replaced by the referenced image content hashes), never by
name alone. Reference chains material -> texture -> image and the nodes
using each material are reported for both files.

Usage:
  audit_sheep_provenance.py <sheep.glb> <target.glb> [--json out.json]
Exit 0 = no sheep-exclusive image/material content in target.
Exit 1 = sheep-exclusive content found (or parse failure).
"""
import hashlib, io, json, struct, sys

from PIL import Image
import numpy as np

SIMILAR_MAD = 12.0  # mean abs diff (0-255) at 128x128; resized copies score <5


def load_glb(path):
    data = open(path, 'rb').read()
    magic, _ver, length = struct.unpack('<III', data[:12])
    if magic != 0x46546C67 or length != len(data):
        raise ValueError(f'bad GLB header: {path}')
    clen, _ = struct.unpack('<II', data[12:20])
    g = json.loads(data[20:20 + clen])
    off = 20 + clen
    blen, _ = struct.unpack('<II', data[off:off + 8])
    return data, g, data[off + 8:off + 8 + blen]


def image_records(g, buf):
    recs = []
    for i, im in enumerate(g.get('images', [])):
        bv = g['bufferViews'][im['bufferView']]
        raw = buf[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']]
        img = Image.open(io.BytesIO(raw))
        rgb = img.convert('RGB')
        thumb = np.asarray(rgb.resize((128, 128), Image.LANCZOS), dtype=np.float64)
        recs.append({
            'index': i, 'name': im.get('name'), 'mimeType': im.get('mimeType'),
            'bytes': len(raw), 'raw_sha256': hashlib.sha256(raw).hexdigest(),
            'width': img.width, 'height': img.height, 'mode': img.mode,
            'pixel_sha256': hashlib.sha256(rgb.tobytes()).hexdigest(),
            '_thumb': thumb,
        })
    return recs


def texture_records(g, images):
    return [{'index': i, 'name': t.get('name'), 'source_image': t.get('source'),
             'sampler': t.get('sampler'),
             'image_raw_sha256': images[t['source']]['raw_sha256'] if 'source' in t else None}
            for i, t in enumerate(g.get('textures', []))]


def material_fingerprint(mat, textures):
    """Canonical params with name dropped and texture refs replaced by the
    referenced image raw hash, so generic names cannot hide provenance."""
    def canon(v, key=None):
        if isinstance(v, dict):
            if set(v) <= {'index', 'texCoord', 'scale', 'strength'} and 'index' in v and key and 'Texture' in key:
                tex = textures[v['index']]
                return {'image_raw_sha256': tex['image_raw_sha256'],
                        **{k: canon(val, k) for k, val in v.items() if k != 'index'}}
            return {k: canon(val, k) for k, val in sorted(v.items()) if k != 'name'}
        if isinstance(v, list):
            return [canon(x, key) for x in v]
        return v
    return canon(mat)


def material_records(g, textures):
    # node -> mesh -> primitive -> material usage
    mesh_mats = {}
    for mi, mesh in enumerate(g.get('meshes', [])):
        mesh_mats[mi] = [p.get('material') for p in mesh.get('primitives', [])]
    users = {}
    for node in g.get('nodes', []):
        if 'mesh' in node:
            for mat_idx in mesh_mats.get(node['mesh'], []):
                if mat_idx is not None:
                    users.setdefault(mat_idx, []).append(node.get('name'))
    recs = []
    for i, m in enumerate(g.get('materials', [])):
        tex_refs = []
        def walk(v, key=''):
            if isinstance(v, dict):
                if 'index' in v and 'Texture' in key:
                    t = textures[v['index']]
                    tex_refs.append({'slot': key, 'texture': v['index'],
                                     'image': t['source_image'],
                                     'image_raw_sha256': t['image_raw_sha256']})
                for k, val in v.items():
                    walk(val, k)
            elif isinstance(v, list):
                for x in v:
                    walk(x, key)
        walk(m)
        fp = material_fingerprint(m, textures)
        recs.append({'index': i, 'name': m.get('name'), 'params': m,
                     'fingerprint_sha256': hashlib.sha256(
                         json.dumps(fp, sort_keys=True).encode()).hexdigest(),
                     'texture_refs': tex_refs,
                     'used_by_nodes': sorted(set(users.get(i, [])))})
    return recs


def describe(path):
    data, g, buf = load_glb(path)
    images = image_records(g, buf)
    textures = texture_records(g, images)
    materials = material_records(g, textures)
    return {'path': path, 'bytes': len(data),
            'sha256': hashlib.sha256(data).hexdigest(),
            'images': images, 'textures': textures, 'materials': materials}


def mad(a, b):
    return float(np.abs(a['_thumb'] - b['_thumb']).mean())


def audit(sheep_path, target_path):
    sheep = describe(sheep_path)
    target = describe(target_path)
    findings = []
    # 1. Every sheep image vs every target image (content, not name).
    image_verdicts = []
    for si in sheep['images']:
        best = None
        for ti in target['images']:
            d = mad(si, ti)
            if best is None or d < best['mad128']:
                best = {'target_image': ti['index'], 'target_name': ti['name'],
                        'mad128': round(d, 3),
                        'raw_hash_equal': si['raw_sha256'] == ti['raw_sha256'],
                        'pixel_hash_equal': si['pixel_sha256'] == ti['pixel_sha256']}
        present = best['raw_hash_equal'] or best['pixel_hash_equal'] or best['mad128'] <= SIMILAR_MAD
        image_verdicts.append({'sheep_image': si['index'], 'sheep_name': si['name'],
                               'sheep_raw_sha256': si['raw_sha256'],
                               'closest_target': best,
                               'present_in_target': present})
        if present:
            findings.append(f"sheep image {si['index']} ({si['name']}) present in target "
                            f"as image {best['target_image']} ({best['target_name']}) mad128={best['mad128']}")
    # 2. Material parameter fingerprints (name-blind).
    sheep_fps = {m['fingerprint_sha256']: m for m in sheep['materials']}
    material_verdicts = []
    for tm in target['materials']:
        match = sheep_fps.get(tm['fingerprint_sha256'])
        material_verdicts.append({'target_material': tm['index'], 'target_name': tm['name'],
                                  'fingerprint_sha256': tm['fingerprint_sha256'],
                                  'matches_sheep_material': match['name'] if match else None,
                                  'texture_refs': tm['texture_refs'],
                                  'used_by_nodes': tm['used_by_nodes']})
        if match:
            findings.append(f"target material {tm['index']} ({tm['name']}) parameter fingerprint "
                            f"matches sheep material {match['name']}")
    # 3. Classify target images: sheep-exclusive / scene / shared / unknown.
    sheep_hashes = {i['raw_sha256'] for i in sheep['images']}
    classified = []
    for ti in target['images']:
        nearest = min((mad(si, ti), si['name']) for si in sheep['images'])
        if ti['raw_sha256'] in sheep_hashes or nearest[0] <= SIMILAR_MAD:
            cls = 'sheep-exclusive'
        else:
            cls = 'scene (no sheep content match)'
        classified.append({'target_image': ti['index'], 'name': ti['name'],
                           'raw_sha256': ti['raw_sha256'], 'bytes': ti['bytes'],
                           'width': ti['width'], 'height': ti['height'],
                           'nearest_sheep_image': nearest[1],
                           'nearest_mad128': round(nearest[0], 3),
                           'classification': cls})
    for d in (sheep, target):
        for im in d['images']:
            im.pop('_thumb', None)
    return {'sheep_source': sheep, 'target': target,
            'image_verdicts': image_verdicts,
            'material_verdicts': material_verdicts,
            'target_image_classification': classified,
            'similarity_threshold_mad128': SIMILAR_MAD,
            'findings': findings,
            'verdict': 'SHEEP_CONTENT_PRESENT' if findings else 'NO_SHEEP_CONTENT'}


def main(argv):
    json_out = None
    rest = argv[1:]
    if '--json' in rest:
        i = rest.index('--json')
        json_out = rest[i + 1]
        rest = rest[:i] + rest[i + 2:]
    args = rest
    if len(args) != 2:
        print(__doc__)
        return 2
    result = audit(args[0], args[1])
    for v in result['image_verdicts']:
        c = v['closest_target']
        print(f"SHEEP_IMAGE {v['sheep_image']} {v['sheep_name']} raw={v['sheep_raw_sha256']} "
              f"closest_target={c['target_image']}({c['target_name']}) mad128={c['mad128']} "
              f"raw_equal={c['raw_hash_equal']} pixel_equal={c['pixel_hash_equal']} "
              f"present={v['present_in_target']}")
    for v in result['material_verdicts']:
        if v['matches_sheep_material']:
            print(f"MATERIAL_MATCH target={v['target_material']}({v['target_name']}) "
                  f"sheep={v['matches_sheep_material']}")
    print(f"TARGET materials={len(result['target']['materials'])} "
          f"textures={len(result['target']['textures'])} images={len(result['target']['images'])}")
    for f in result['findings']:
        print('FINDING', f)
    print('VERDICT', result['verdict'])
    if json_out:
        with open(json_out, 'w', encoding='utf-8') as fh:
            json.dump(result, fh, ensure_ascii=False, indent=1)
        print('JSON_WRITTEN', json_out)
    return 1 if result['findings'] else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
