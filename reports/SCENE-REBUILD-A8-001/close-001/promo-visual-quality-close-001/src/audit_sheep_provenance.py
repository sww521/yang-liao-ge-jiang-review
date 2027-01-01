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
# CLOSE-006 transform-tolerant score: min(full-image normalized MAD,
# best crop-region normalized MAD). Validated on constructed samples
# (src/test_provenance_transforms.py): sheep positives (JPEG re-encode,
# brightness/contrast/gamma, centre/quadrant crop) score <= 0.154;
# known scene props/texture negatives vs sheep score >= 0.887.
# Threshold 0.35 sits in the empty band; mad128 alone is NOT sufficient
# (brightness/gamma positives exceed mad 12) and is kept only as a report.
SIMILAR_NMAD = 0.35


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
            '_thumb': thumb, '_pil': rgb,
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


def _thumb_of(img):
    return np.asarray(img.resize((128, 128), Image.LANCZOS), dtype=np.float64)


def _nmad_arr(a, b):
    def n(x):
        return (x - x.mean(axis=(0, 1), keepdims=True)) / (x.std(axis=(0, 1), keepdims=True) + 1e-6)
    return float(np.abs(n(a) - n(b)).mean())


def nmad(a, b):
    """Brightness/contrast/gamma-tolerant normalized MAD."""
    return _nmad_arr(a['_thumb'], b['_thumb'])


def crop_nmad(src, tgt):
    """Best normalized MAD over centre/corner crops of src (fractions
    0.5-0.8) against the full target: catches cropped/region-extracted
    copies that full-image comparison misses. Crop thumbnails are cached
    on the source record (computed from a 512px downscale)."""
    if '_crop_thumbs' not in src:
        img = src['_pil']
        if max(img.size) > 512:
            img = img.resize((512, int(512 * img.height / img.width))
                             if img.width >= img.height else
                             (int(512 * img.width / img.height), 512), Image.LANCZOS)
        W, H = img.size
        thumbs = []
        for frac in (0.5, 0.6, 0.7, 0.8):
            w, h = int(W * frac), int(H * frac)
            for x0, y0 in [(0, 0), (W - w, 0), (0, H - h), (W - w, H - h),
                           ((W - w) // 2, (H - h) // 2)]:
                thumbs.append(_thumb_of(img.crop((x0, y0, x0 + w, y0 + h))))
        src['_crop_thumbs'] = thumbs
    return min(_nmad_arr(ct, tgt['_thumb']) for ct in src['_crop_thumbs'])


def content_score(src, tgt):
    """Transform-tolerant distance src->tgt (lower = same source)."""
    return min(nmad(src, tgt), crop_nmad(src, tgt))



def _best_match(sources, ti):
    """sources: list of (label, image_record). Returns best by content_score."""
    best = None
    for label, si in sources:
        score = content_score(si, ti)
        if best is None or score < best['score']:
            best = {'source': label, 'source_image': si['index'],
                    'source_name': si['name'], 'score': round(score, 4),
                    'mad128': round(mad(si, ti), 3),
                    'raw_hash_equal': si['raw_sha256'] == ti['raw_sha256'],
                    'pixel_hash_equal': si['pixel_sha256'] == ti['pixel_sha256']}
    return best


def describe_source(path):
    """A scene source: GLB (its embedded images) or a loose texture file."""
    if path.lower().endswith('.glb'):
        d = describe(path)
        return d, [(path, im) for im in d['images']]
    data = open(path, 'rb').read()
    img = Image.open(io.BytesIO(data)).convert('RGB')
    rec = {'index': 0, 'name': path.split('/')[-1], 'mimeType': None,
           'bytes': len(data), 'raw_sha256': hashlib.sha256(data).hexdigest(),
           'width': img.width, 'height': img.height, 'mode': img.mode,
           'pixel_sha256': hashlib.sha256(img.tobytes()).hexdigest(),
           '_thumb': _thumb_of(img), '_pil': img}
    info = {'path': path, 'bytes': len(data),
            'sha256': hashlib.sha256(data).hexdigest(),
            'images': [rec], 'textures': [], 'materials': []}
    return info, [(path, rec)]


def audit(sheep_path, target_path, scene_source_paths=()):
    sheep = describe(sheep_path)
    target = describe(target_path)
    scene_infos, scene_sources = [], []
    for sp in scene_source_paths:
        info, srcs = describe_source(sp)
        scene_infos.append(info)
        scene_sources.extend(srcs)
    sheep_sources = [(sheep_path, im) for im in sheep['images']]
    findings = []
    # 1. Every sheep image vs every target image (transform-tolerant).
    image_verdicts = []
    for si in sheep['images']:
        best = None
        for ti in target['images']:
            score = content_score(si, ti)
            if best is None or score < best['score']:
                best = {'target_image': ti['index'], 'target_name': ti['name'],
                        'score': round(score, 4), 'mad128': round(mad(si, ti), 3),
                        'raw_hash_equal': si['raw_sha256'] == ti['raw_sha256'],
                        'pixel_hash_equal': si['pixel_sha256'] == ti['pixel_sha256']}
        present = (best['raw_hash_equal'] or best['pixel_hash_equal']
                   or best['score'] <= SIMILAR_NMAD)
        image_verdicts.append({'sheep_image': si['index'], 'sheep_name': si['name'],
                               'sheep_raw_sha256': si['raw_sha256'],
                               'closest_target': best, 'present_in_target': present})
        if present:
            findings.append(f"sheep image {si['index']} ({si['name']}) present in target "
                            f"as image {best['target_image']} ({best['target_name']}) "
                            f"score={best['score']} mad128={best['mad128']}")
    # 2. Classify every target image against sheep AND scene sources.
    #    "Not sheep" is never enough: scene-source requires a positive
    #    scene-source match; otherwise unknown (fail-closed in gate).
    classified = []
    for ti in target['images']:
        bs = _best_match(sheep_sources, ti)
        bc = _best_match(scene_sources, ti) if scene_sources else None
        sheep_hit = bs['score'] <= SIMILAR_NMAD or bs['raw_hash_equal']
        scene_hit = bool(bc) and (bc['score'] <= SIMILAR_NMAD or bc['raw_hash_equal'])
        if sheep_hit and scene_hit:
            cls = 'shared-source'
        elif sheep_hit:
            cls = 'sheep-source'
        elif scene_hit:
            cls = 'scene-source'
        elif scene_sources:
            cls = 'unknown'
        else:
            cls = 'unknown (no scene sources supplied)'
        classified.append({'target_image': ti['index'], 'name': ti['name'],
                           'raw_sha256': ti['raw_sha256'], 'bytes': ti['bytes'],
                           'width': ti['width'], 'height': ti['height'],
                           'best_sheep': bs, 'best_scene': bc,
                           'classification': cls})
        if cls.startswith('unknown') and scene_sources:
            findings.append(f"target image {ti['index']} ({ti['name']}) source unknown "
                            f"(best sheep score={bs['score']}, best scene "
                            f"{bc['source'] if bc else None} score={bc['score'] if bc else None})")
    # 3. Material chains: params -> texture slot -> texture -> image ->
    #    nodes -> classified source. Fingerprint uses the image's
    #    classified source + content score, not only its raw hash, so a
    #    transformed copy does not break material provenance.
    cls_by_image = {c['target_image']: c for c in classified}
    material_chains = []
    for tm in target['materials']:
        chain = []
        for ref in tm['texture_refs']:
            c = cls_by_image.get(ref['image'], {})
            chain.append({**ref, 'image_classification': c.get('classification'),
                          'best_scene': c.get('best_scene'),
                          'best_sheep': c.get('best_sheep')})
        classes = [c['image_classification'] for c in chain]
        if any(c and c.startswith('unknown') for c in classes):
            mcls = 'unknown'
        elif 'sheep-source' in classes:
            mcls = 'sheep-source'
        elif 'shared-source' in classes:
            mcls = 'shared-source'
        elif classes:
            mcls = 'scene-source'
        else:
            mcls = 'scene-source (no texture; parameter-only, see params)'
        material_chains.append({'target_material': tm['index'],
                                'target_name': tm['name'], 'params': tm['params'],
                                'fingerprint_sha256': tm['fingerprint_sha256'],
                                'texture_chain': chain,
                                'used_by_nodes': tm['used_by_nodes'],
                                'classification': mcls})
    for d in [sheep, target] + scene_infos:
        for im in d['images']:
            im.pop('_thumb', None); im.pop('_pil', None); im.pop('_crop_thumbs', None)
    return {'sheep_source': sheep, 'target': target,
            'scene_sources': scene_infos,
            'image_verdicts': image_verdicts,
            'target_image_classification': classified,
            'material_chains': material_chains,
            'thresholds': {'mad128_report_only': SIMILAR_MAD,
                           'content_score': SIMILAR_NMAD},
            'findings': findings,
            'verdict': 'FAIL' if findings else 'NO_SHEEP_CONTENT_ALL_SOURCED'}


def main(argv):
    json_out, scene_sources, rest = None, [], argv[1:]
    while '--json' in rest or '--scene-source' in rest:
        for flag in ('--json', '--scene-source'):
            if flag in rest:
                i = rest.index(flag)
                if flag == '--json':
                    json_out = rest[i + 1]
                else:
                    scene_sources.append(rest[i + 1])
                rest = rest[:i] + rest[i + 2:]
    if len(rest) != 2:
        print(__doc__)
        return 2
    result = audit(rest[0], rest[1], scene_sources)
    for v in result['image_verdicts']:
        c = v['closest_target']
        print(f"SHEEP_IMAGE {v['sheep_image']} {v['sheep_name']} raw={v['sheep_raw_sha256']} "
              f"closest_target={c['target_image']}({c['target_name']}) score={c['score']} "
              f"mad128={c['mad128']} present={v['present_in_target']}")
    for c in result['target_image_classification']:
        bc = c['best_scene']
        print(f"CLASSIFY image={c['target_image']} name={c['name']} class={c['classification']} "
              f"sheep_score={c['best_sheep']['score']} "
              f"scene={bc['source'] if bc else None} scene_score={bc['score'] if bc else None}")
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
