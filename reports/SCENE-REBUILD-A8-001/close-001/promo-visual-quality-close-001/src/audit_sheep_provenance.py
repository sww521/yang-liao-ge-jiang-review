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




# ---- CLOSE-007 atlas local-region scan + UV triangle coverage ----
# Region score = aligned 48x48 normalized MAD of best sheep template
# variant (full/centre/quadrant x rotations/flip) inside the target.
# Calibrated separately from whole-image score: embedded positives
# <=0.464, scene negatives >=0.60 (calibration report); threshold 0.50.
REGION_THRESHOLD = 0.50


def _zarr(a):
    a = a.astype(np.float64)
    return (a - a.mean(axis=(0, 1), keepdims=True)) / (a.std(axis=(0, 1), keepdims=True) + 1e-6)


def sheep_templates(sheep_images):
    """sheep_images: list of PIL images. Returns [(name, PIL variant)]."""
    out = []
    for i, img in enumerate(sheep_images):
        W, H = img.size
        variants = {'full': img,
                    'center60': img.crop((W // 5, H // 5, 4 * W // 5, 4 * H // 5)),
                    'quad': img.crop((0, 0, W // 2, H // 2))}
        for vn, v in variants.items():
            for rn, r in [('r0', v), ('r90', v.rotate(90, expand=True)),
                          ('r180', v.rotate(180)), ('r270', v.rotate(270, expand=True)),
                          ('flip', v.transpose(Image.FLIP_LEFT_RIGHT))]:
                out.append((f'sheep{i}-{vn}-{rn}', r))
    return out


def region_scan(templates, target):
    """Multi-scale sliding-window candidate search (16px normalized
    correlation) + batched alignment refinement (48px normalized MAD,
    scale/offset/anisotropic search). Returns best match dict."""
    from numpy.lib.stride_tricks import sliding_window_view
    from scipy.ndimage import map_coordinates
    def _zgray(a):
        a = a.astype(np.float64)
        return ((a - a.mean()) / (a.std() + 1e-6)).ravel()
    T = np.stack([_zgray(np.asarray(v.convert('L').resize((16, 16), Image.LANCZOS)))
                  for _n, v in templates]).astype(np.float32)
    Tn = np.linalg.norm(T, axis=1)
    cand = []
    for frac in [0.125, 0.16, 0.2, 0.25, 0.31, 0.39, 0.49, 0.61, 0.76, 0.95]:
        for aspect in [(1, 1), (1.5, 1), (1, 1.5), (1.25, 1), (1, 1.25)]:
            tw, th = int(16 * aspect[0]), int(16 * aspect[1])
            scale = tw / (frac * 512)
            nw, nh = int(512 * scale), int(512 * scale)
            if nw > 256 or nh > 256 or nw < tw or nh < th:
                continue
            img = np.asarray(target.convert('L').resize((nw, nh), Image.LANCZOS), dtype=np.float64)[:, :, None]
            win = sliding_window_view(img, (th, tw, 1))[::2, ::2, 0]
            ny, nx = win.shape[:2]
            W = win.reshape(-1, th, tw, 1)
            yi = np.linspace(0, th - 1, 16).astype(int)
            xi = np.linspace(0, tw - 1, 16).astype(int)
            W = W[:, yi][:, :, xi]
            m = W.mean(axis=(1, 2), keepdims=True)
            sd = W.std(axis=(1, 2), keepdims=True) + 1e-6
            Wz = ((W - m) / sd).reshape(len(W), -1).astype(np.float32)
            Wn = np.linalg.norm(Wz, axis=1, keepdims=True) + 1e-9
            r = (Wz @ T.T) / (Wn * Tn)
            idx = np.argpartition(r.ravel(), -16)[-16:]
            for flat in idx:
                wi, ti = divmod(int(flat), r.shape[1])
                wy, wx = divmod(wi, nx)
                cand.append((float(r[wi, ti]), ti, (wx * 2 / nw, wy * 2 / nh, tw / nw, th / nh)))
    # Keep each template's best window so a true template is never crowded
    # out by stronger false candidates, then verify the top 16 templates.
    best_per_template = {}
    for c in cand:
        if c[1] not in best_per_template or c[0] > best_per_template[c[1]][0]:
            best_per_template[c[1]] = c
    dedup = sorted(best_per_template.values(), reverse=True)[:24]
    arr = np.asarray(target, dtype=np.float64)
    H, Wd = arr.shape[:2]
    n = 32
    grid = np.linspace(0, 1, n)
    best = {'score': 1e9, 'template': None, 'bbox': None, 'candidate_r': None}
    for r, ti, (x, y, w, h) in dedup:
        boxes = []
        for ds in (0.8, 0.88, 0.96, 1.04, 1.14, 1.26, 1.4):
            for dx in (-0.03, -0.016, -0.008, -0.003, 0, 0.003, 0.008, 0.016, 0.03):
                for dy in (-0.03, -0.016, -0.008, -0.003, 0, 0.003, 0.008, 0.016, 0.03):
                    for ax, ay in [(1, 1), (1.25, 0.8), (0.8, 1.25)]:
                        x0, y0 = (x + dx) * Wd, (y + dy) * H
                        x1, y1 = x0 + w * ds * ax * Wd, y0 + h * ds * ay * H
                        if x0 < 0 or y0 < 0 or x1 > Wd or y1 > H:
                            continue
                        boxes.append((x0, y0, x1, y1))
        if not boxes:
            continue
        B = np.array(boxes)
        xs = B[:, 0, None, None] + (B[:, 2] - B[:, 0])[:, None, None] * grid[None, None, :]
        ys = B[:, 1, None, None] + (B[:, 3] - B[:, 1])[:, None, None] * grid[None, :, None]
        xs = np.broadcast_to(xs, (len(B), n, n))
        ys = np.broadcast_to(ys, (len(B), n, n))
        crops = np.stack([map_coordinates(arr[:, :, c], [ys.ravel(), xs.ravel()],
                                          order=1, mode='nearest').reshape(len(B), n, n)
                          for c in range(3)], axis=3)
        m = crops.mean(axis=(1, 2), keepdims=True)
        sd = crops.std(axis=(1, 2), keepdims=True) + 1e-6
        cz = (crops - m) / sd
        tmpl = _zarr(np.asarray(templates[ti][1].resize((n, n), Image.LANCZOS)))
        d = np.abs(cz - tmpl).mean(axis=(1, 2, 3))
        j = int(d.argmin())
        if d[j] < best['score']:
            best = {'score': round(float(d[j]), 4), 'template': templates[ti][0],
                    'bbox': [int(v) for v in B[j]], 'candidate_r': round(r, 3)}
    # Stage-2 local refinement around the best box (finer scale/offset).
    if best['bbox'] is not None:
        ti = [n for n, _v in templates].index(best['template'])
        x0, y0, x1, y1 = best['bbox']
        bw, bh = x1 - x0, y1 - y0
        boxes = []
        for ds in (0.9, 0.94, 0.98, 1.02, 1.06, 1.1, 1.14, 1.18, 1.22, 1.26, 1.3):
            for dx in (-0.03, -0.018, -0.009, 0, 0.009, 0.018, 0.03):
                for dy in (-0.03, -0.018, -0.009, 0, 0.009, 0.018, 0.03):
                    for ax, ay in [(1, 1), (1.25, 1), (1, 1.25), (0.8, 1), (1, 0.8)]:
                        nx0, ny0 = x0 + dx * Wd, y0 + dy * H
                        nx1, ny1 = nx0 + bw * ds * ax, ny0 + bh * ds * ay
                        if nx0 < 0 or ny0 < 0 or nx1 > Wd or ny1 > H:
                            continue
                        boxes.append((nx0, ny0, nx1, ny1))
        if boxes:
            B = np.array(boxes)
            xs = B[:, 0, None, None] + (B[:, 2] - B[:, 0])[:, None, None] * grid[None, None, :]
            ys = B[:, 1, None, None] + (B[:, 3] - B[:, 1])[:, None, None] * grid[None, :, None]
            xs = np.broadcast_to(xs, (len(B), n, n))
            ys = np.broadcast_to(ys, (len(B), n, n))
            crops = np.stack([map_coordinates(arr[:, :, c], [ys.ravel(), xs.ravel()],
                                              order=1, mode='nearest').reshape(len(B), n, n)
                              for c in range(3)], axis=3)
            m = crops.mean(axis=(1, 2), keepdims=True)
            sd = crops.std(axis=(1, 2), keepdims=True) + 1e-6
            cz = (crops - m) / sd
            tmpl = _zarr(np.asarray(templates[ti][1].resize((n, n), Image.LANCZOS)))
            d = np.abs(cz - tmpl).mean(axis=(1, 2, 3))
            j = int(d.argmin())
            if d[j] < best['score']:
                best['score'] = round(float(d[j]), 4)
                best['bbox'] = [int(v) for v in B[j]]
    best['detected'] = best['score'] <= REGION_THRESHOLD
    return best



def _clip_poly(poly, axis, value, keep_below):
    """Sutherland-Hodgman clip of a convex polygon against one axis plane."""
    if not poly:
        return poly
    out = []
    for cur, nxt in zip(poly, poly[1:] + poly[:1]):
        c_in = cur[axis] <= value if keep_below else cur[axis] >= value
        n_in = nxt[axis] <= value if keep_below else nxt[axis] >= value
        if c_in:
            out.append(cur)
        if c_in != n_in:
            t = (value - cur[axis]) / (nxt[axis] - cur[axis])
            out.append(tuple(cur[k] + t * (nxt[k] - cur[k]) for k in range(2)))
    return out


def rasterize_uv_triangles(tris, res=128):
    """True triangle grid coverage: pixel-center edge-function test.

    Tiling: each triangle is clipped against every integer UV tile it
    crosses (never per-vertex modulo, which would break topology), each
    fragment is translated back into [0,1], then pixel centers inside the
    fragment (boundary inclusive) are marked. A shared boolean grid
    deduplicates shared edges and overlaps, so coverage never exceeds 1.
    Discrete grid coverage, not continuous exact area."""
    grid = np.zeros((res, res), bool)
    centers = (np.arange(res) + 0.5) / res
    for tri in tris:
        tri = np.asarray(tri, dtype=np.float64)
        if tri.shape != (3, 2):
            continue
        area2 = ((tri[1, 0] - tri[0, 0]) * (tri[2, 1] - tri[0, 1])
                 - (tri[1, 1] - tri[0, 1]) * (tri[2, 0] - tri[0, 0]))
        if abs(area2) < 1e-15:
            continue  # degenerate zero-area triangle covers no centers
        lo = np.floor(tri.min(0)).astype(int)
        hi = np.floor(tri.max(0)).astype(int)
        for ti in range(lo[0], hi[0] + 1):
            for tj in range(lo[1], hi[1] + 1):
                poly = [tuple(v) for v in tri]
                poly = _clip_poly(poly, 0, ti, False)
                poly = _clip_poly(poly, 0, ti + 1, True)
                poly = _clip_poly(poly, 1, tj, False)
                poly = _clip_poly(poly, 1, tj + 1, True)
                if len(poly) < 3:
                    continue
                frag = np.array(poly) - np.array([ti, tj], float)
                x0 = max(0, int(np.floor(frag[:, 0].min() * res)))
                x1 = min(res - 1, int(np.floor(frag[:, 0].max() * res)))
                y0 = max(0, int(np.floor(frag[:, 1].min() * res)))
                y1 = min(res - 1, int(np.floor(frag[:, 1].max() * res)))
                if x1 < x0 or y1 < y0:
                    continue
                px = centers[None, x0:x1 + 1]
                py = centers[y0:y1 + 1, None]
                inside = np.ones((y1 - y0 + 1, x1 - x0 + 1), bool)
                sign = 1.0 if _poly_area2(frag) > 0 else -1.0
                for a, b in zip(frag, np.roll(frag, -1, axis=0)):
                    edge = (b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px - a[0])
                    inside &= sign * edge >= -1e-12
                grid[y0:y1 + 1, x0:x1 + 1] |= inside
    return grid


def _poly_area2(poly):
    return float(np.sum(poly[:, 0] * np.roll(poly[:, 1], -1)
                        - np.roll(poly[:, 0], -1) * poly[:, 1]))


def uv_coverage_audit(path, res=128):
    """UV triangle grid coverage per textured material (CLOSE-008).

    Pixel-center edge-function rasterization on a 128x128 grid after
    integer-tile clipping for repeat wrapping. Discrete coverage
    fraction, not continuous exact area. Broken texture/UV/index
    references are reported as unknown with error details."""
    _data, g, buf = load_glb(path)
    from repair_nonmanifold import acc_array
    per_mat = {}
    unknown = []
    wrap_names = {33071: 'clamp', 33648: 'mirrored-repeat', 10497: 'repeat'}
    for mi, mesh in enumerate(g.get('meshes', [])):
        for pi, prim in enumerate(mesh.get('primitives', [])):
            mat_idx = prim.get('material')
            if mat_idx is None:
                continue
            if not isinstance(mat_idx, int) or mat_idx < 0 or mat_idx >= len(g.get('materials', [])):
                unknown.append(f'mesh{mi} prim{pi} material index {mat_idx} out of range')
                continue
            mat = g['materials'][mat_idx]
            slots = []
            pbr = mat.get('pbrMetallicRoughness', {})
            for slot in ('baseColorTexture', 'metallicRoughnessTexture'):
                if slot in pbr:
                    slots.append((slot, pbr[slot].get('index')))
            for slot in ('normalTexture', 'occlusionTexture', 'emissiveTexture'):
                if slot in mat:
                    slots.append((slot, mat[slot].get('index')))
            if not slots:
                continue
            rec = per_mat.setdefault(mat_idx, {
                'material_index': mat_idx, 'material_name': mat.get('name'),
                'primitive_count': 0, 'triangle_count': 0,
                'grid': np.zeros((res, res), bool),
                'uv_min': [9, 9], 'uv_max': [-9, -9], 'slots': slots,
                'wrap_mode_u': 'repeat', 'wrap_mode_v': 'repeat',
                'error_details': []})
            rec['primitive_count'] += 1
            if 'TEXCOORD_0' not in prim.get('attributes', {}):
                err = f'mesh{mi} prim{pi} material{mat_idx} textured but no TEXCOORD_0'
                unknown.append(err); rec['error_details'].append(err)
                continue
            try:
                if prim.get('mode', 4) != 4:
                    raise ValueError(f"primitive mode {prim.get('mode')} not TRIANGLES mesh{mi} prim{pi}")
                uv = acc_array(g, buf, prim['attributes']['TEXCOORD_0']).astype(np.float64)
                if 'indices' in prim:
                    idx = acc_array(g, buf, prim['indices']).ravel().astype(int)
                else:
                    idx = np.arange(len(uv))
                if len(idx) % 3 != 0:
                    raise ValueError(f'index count {len(idx)} not divisible by 3 mesh{mi} prim{pi}')
                if len(idx) and (idx.max() >= len(uv) or idx.min() < 0):
                    raise ValueError(f'index out of range prim{pi} max={idx.max()} verts={len(uv)}')
                for slot, tex_idx in slots:
                    if not isinstance(tex_idx, int) or tex_idx < 0 or tex_idx >= len(g.get('textures', [])):
                        raise ValueError(f'{slot} texture index {tex_idx} invalid material{mat_idx}')
                    tex = g['textures'][tex_idx]
                    img_idx = tex.get('source')
                    if not isinstance(img_idx, int) or img_idx < 0 or img_idx >= len(g.get('images', [])):
                        raise ValueError(f'{slot} image index {img_idx} invalid material{mat_idx}')
                    samp_idx = tex.get('sampler')
                    if samp_idx is not None:
                        if not isinstance(samp_idx, int) or samp_idx < 0 or samp_idx >= len(g.get('samplers', [])):
                            raise ValueError(f'sampler index {samp_idx} invalid material{mat_idx}')
                        samp = g['samplers'][samp_idx]
                        for axis, key in (('u', 'wrapS'), ('v', 'wrapT')):
                            wrap = samp.get(key, 10497)
                            if wrap != 10497:
                                raise ValueError(f'unsupported wrap {key}={wrap} material{mat_idx} (only Repeat implemented)')
                            rec[f'wrap_mode_{axis}'] = wrap_names.get(wrap, str(wrap))
            except Exception as e:
                err = f'mesh{mi} prim{pi} material{mat_idx} UV/texture unparseable: {type(e).__name__}: {e}'
                unknown.append(err); rec['error_details'].append(err)
                continue
            rec['uv_min'] = [min(rec['uv_min'][k], float(uv[:, k].min())) for k in range(2)]
            rec['uv_max'] = [max(rec['uv_max'][k], float(uv[:, k].max())) for k in range(2)]
            tris = uv[idx[:len(idx) // 3 * 3]].reshape(-1, 3, 2)
            rec['triangle_count'] += len(tris)
            rec['grid'] |= rasterize_uv_triangles(tris, res)
    out = []
    for mat_idx in sorted(per_mat):
        rec = per_mat[mat_idx]
        grid = rec.pop('grid')
        ys, xs = np.where(grid)
        bbox = ([round(float(xs.min()) / res, 4), round(float(ys.min()) / res, 4),
                 round(float(xs.max() + 1) / res, 4), round(float(ys.max() + 1) / res, 4)]
                if len(xs) else None)
        tiled = bool(rec['uv_min'][0] < 0 or rec['uv_min'][1] < 0
                     or rec['uv_max'][0] > 1 or rec['uv_max'][1] > 1)
        out.append({**rec,
                    'material': mat_idx, 'name': rec['material_name'],
                    'triangles': rec['triangle_count'],
                    'uv_min': [round(v, 4) for v in rec['uv_min']],
                    'uv_max': [round(v, 4) for v in rec['uv_max']],
                    'uv_min_u': round(rec['uv_min'][0], 4), 'uv_max_u': round(rec['uv_max'][0], 4),
                    'uv_min_v': round(rec['uv_min'][1], 4), 'uv_max_v': round(rec['uv_max'][1], 4),
                    'tiled': tiled, 'tiling': tiled,
                    'raster_resolution': res,
                    'covered_cells': int(grid.sum()),
                    'coverage_fraction': round(float(grid.mean()), 4),
                    'coverage_bbox': bbox, 'covered_bbox_uv': bbox,
                    'unknown': bool(rec['error_details'])})
    return {'materials': out, 'unknown': unknown,
            'algorithm': 'pixel-center edge-function triangle grid coverage, '
                         'integer-tile clipping for repeat wrap, 128x128 discrete cells'}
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


def audit(sheep_path, target_path, scene_source_paths=(), atlas_scan=False):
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
    region_results = []
    uv_result = None
    if atlas_scan:
        templates = sheep_templates([im['_pil'] for im in sheep['images']])
        for ti in target['images']:
            rr = region_scan(templates, ti['_pil'])
            region_results.append({'target_image': ti['index'], 'name': ti['name'], **rr})
            if rr['detected']:
                findings.append(f"sheep local region in target image {ti['index']} "
                                f"({ti['name']}) template={rr['template']} bbox={rr['bbox']} "
                                f"region_score={rr['score']}")
        uv_result = uv_coverage_audit(target_path)
        for u in uv_result['unknown']:
            findings.append(f'UV/texture unknown: {u}')
    for d in [sheep, target] + scene_infos:
        for im in d['images']:
            im.pop('_thumb', None); im.pop('_pil', None); im.pop('_crop_thumbs', None)
    return {'sheep_source': sheep, 'target': target,
            'scene_sources': scene_infos,
            'image_verdicts': image_verdicts,
            'target_image_classification': classified,
            'material_chains': material_chains,
            'region_scan': region_results,
            'uv_coverage': uv_result,
            'thresholds': {'mad128_report_only': SIMILAR_MAD,
                           'content_score': SIMILAR_NMAD},
            'findings': findings,
            'verdict': 'FAIL' if findings else 'NO_SHEEP_CONTENT_ALL_SOURCED'}


def main(argv):
    json_out, scene_sources, rest = None, [], argv[1:]
    atlas_scan = '--atlas-scan' in rest
    rest = [a for a in rest if a != '--atlas-scan']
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
    result = audit(rest[0], rest[1], scene_sources, atlas_scan=atlas_scan)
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
    for rr in result.get('region_scan') or []:
        print(f"REGION image={rr['target_image']} name={rr['name']} score={rr['score']} "
              f"template={rr['template']} bbox={rr['bbox']} detected={rr['detected']}")
    if result.get('uv_coverage'):
        for m in result['uv_coverage']['materials']:
            print(f"UV material={m['material']} name={m['name']} coverage={m['coverage_fraction']} "
                  f"bbox={m['covered_bbox_uv']} tiling={m['tiling']}")
        print(f"UV_UNKNOWN count={len(result['uv_coverage']['unknown'])}")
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
