#!/usr/bin/env python3
"""CLOSE-006 transform samples + GLB injection tests for provenance audit.

Positive samples: sheep source images transformed (JPEG re-encode/resize,
brightness, contrast, gamma, centre crop, quadrant crop) must be detected.
Negative samples: known scene props/texture images must not match sheep.
Injection: transformed sheep / props / unknown-noise images are written
into an isolated copy of the final GLB (image 0 payload replaced, buffer
rebuilt) and the real audit CLI is run on it; exit codes are asserted.
Original final GLB is never modified (hash checked before/after).
Exit 0 = all pass.
"""
import glob, hashlib, io, json, os, struct, subprocess, sys, tempfile

from PIL import Image, ImageEnhance
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from audit_sheep_provenance import (SIMILAR_NMAD, content_score, describe,
                                    describe_source, load_glb, mad)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHEEP = os.path.join(ROOT, 'creator-test/project/assets/sheep/sheep-candidate4-final.glb')
FINAL = os.path.join(ROOT, 'assets/final/scene-promo-opt.glb')
SCENE_SOURCES = sorted(glob.glob(os.path.join(ROOT, 'assets/source/props/*.glb')) +
                       glob.glob(os.path.join(ROOT, 'assets/source/textures/*.png')))
results = []


def check(name, cond, detail=''):
    results.append(cond)
    print(f"{'PASS' if cond else 'FAIL'} {name} {detail}")


def pil_images(path):
    _data, g, buf = load_glb(path)
    out = []
    for im in g.get('images', []):
        bv = g['bufferViews'][im['bufferView']]
        raw = buf[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']]
        out.append(Image.open(io.BytesIO(raw)).convert('RGB'))
    return out


def rec_of(img, name='sample'):
    from audit_sheep_provenance import _thumb_of
    return {'index': 0, 'name': name, 'raw_sha256': '', 'pixel_sha256': '',
            '_thumb': _thumb_of(img), '_pil': img}


def transforms(img):
    buf = io.BytesIO()
    img.resize((512, 512)).save(buf, 'JPEG', quality=75)
    W, H = img.size
    return {
        'jpeg512_q75': Image.open(io.BytesIO(buf.getvalue())).convert('RGB'),
        'resize256': img.resize((256, 256)),
        'brightness1.25': ImageEnhance.Brightness(img).enhance(1.25),
        'contrast0.75': ImageEnhance.Contrast(img).enhance(0.75),
        'gamma1.4': Image.fromarray((255 * (np.asarray(img) / 255) ** 1.4).astype('uint8')),
        'crop_center60': img.crop((W // 5, H // 5, 4 * W // 5, 4 * H // 5)).resize((512, 512)),
        'crop_quadrant': img.crop((0, 0, W // 2, H // 2)).resize((512, 512)),
    }


def inject_image(final_path, image_index, pil_img, fmt, out_path):
    """Replace one embedded image payload in a copy of the GLB."""
    _data, g, buf = load_glb(final_path)
    payloads = []
    for bv in g['bufferViews']:
        s = bv.get('byteOffset', 0)
        payloads.append(buf[s:s + bv['byteLength']])
    bio = io.BytesIO()
    pil_img.save(bio, fmt, quality=80) if fmt == 'JPEG' else pil_img.save(bio, fmt)
    new_raw = bio.getvalue()
    bv_idx = g['images'][image_index]['bufferView']
    payloads[bv_idx] = new_raw
    g['images'][image_index]['mimeType'] = 'image/jpeg' if fmt == 'JPEG' else 'image/png'
    out = bytearray(); offsets = []
    for p in payloads:
        while len(out) % 4:
            out.append(0)
        offsets.append(len(out)); out += p
    for bv, off in zip(g['bufferViews'], offsets):
        bv['byteOffset'] = off
        bv['byteLength'] = len(payloads[g['bufferViews'].index(bv)])
    g['buffers'][0]['byteLength'] = len(out)
    js = json.dumps(g, ensure_ascii=False, separators=(',', ':')).encode()
    while len(js) % 4:
        js += b' '
    while len(out) % 4:
        out.append(0)
    total = 12 + 8 + len(js) + 8 + len(out)
    with open(out_path, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, total))
        f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js)
        f.write(struct.pack('<II', len(out), 0x004E4942)); f.write(out)
    return hashlib.sha256(new_raw).hexdigest(), hashlib.sha256(open(out_path, 'rb').read()).hexdigest()


def run_audit(target, with_sources=True):
    cmd = [sys.executable, os.path.join(ROOT, 'src/audit_sheep_provenance.py'),
           SHEEP, target]
    if with_sources:
        for sp in SCENE_SOURCES:
            cmd += ['--scene-source', sp]
    r = subprocess.run(cmd, capture_output=True, text=True, cwd=ROOT)
    return r


def main():
    final_sha_before = hashlib.sha256(open(FINAL, 'rb').read()).hexdigest()
    sheep = describe(SHEEP)
    sheep_imgs = pil_images(SHEEP)
    # --- positive transform samples (score vs own source) ---
    pos_scores = []
    for i, (si, img) in enumerate(zip(sheep['images'], sheep_imgs)):
        for label, t in transforms(img).items():
            tr = rec_of(t)
            score = content_score(si, tr)
            pos_scores.append(score)
            check(f'positive sheep{i} {label}', score <= SIMILAR_NMAD,
                  f'score={score:.4f} mad128={mad(si, tr):.2f}')
    # --- negative samples: scene sources vs sheep ---
    neg_scores = []
    for sp in SCENE_SOURCES:
        _info, srcs = describe_source(sp)
        for _label, rec in srcs:
            best = min(content_score(si, rec) for si in sheep['images'])
            neg_scores.append(best)
            check(f'negative {os.path.basename(sp)}', best > SIMILAR_NMAD,
                  f'best_sheep_score={best:.4f}')
    print(f'THRESHOLD score<={SIMILAR_NMAD} positives_max={max(pos_scores):.4f} '
          f'negatives_min={min(neg_scores):.4f} '
          f'false_negatives={sum(s > SIMILAR_NMAD for s in pos_scores)}/{len(pos_scores)} '
          f'false_positives={sum(s <= SIMILAR_NMAD for s in neg_scores)}/{len(neg_scores)}')
    # --- GLB injection tests (isolated copies) ---
    with tempfile.TemporaryDirectory() as td:
        cases = []
        t = transforms(sheep_imgs[1])
        cases.append(('inject_sheep_jpeg', t['jpeg512_q75'], 'JPEG', 1))
        cases.append(('inject_sheep_crop', t['crop_center60'], 'PNG', 1))
        cases.append(('inject_sheep_color', t['gamma1.4'], 'PNG', 1))
        goose = pil_images(os.path.join(ROOT, 'assets/source/props/goose.glb'))[0]
        cases.append(('inject_props_goose', goose.resize((512, 512)), 'JPEG', 0))
        rng = np.random.default_rng(20270101)
        noise = Image.fromarray(rng.integers(0, 256, (512, 512, 3), dtype='uint8'))
        cases.append(('inject_unknown_noise', noise, 'PNG', 1))
        for name, img, fmt, expect_rc in cases:
            out = os.path.join(td, name + '.glb')
            raw_sha, glb_sha = inject_image(FINAL, 0, img, fmt, out)
            r = run_audit(out)
            verdict = [ln for ln in r.stdout.splitlines() if ln.startswith(('VERDICT', 'FINDING'))]
            check(name, r.returncode == expect_rc,
                  f'injected_raw_sha256={raw_sha} glb_sha256={glb_sha} '
                  f'exit={r.returncode} expect={expect_rc} {verdict}')
    final_sha_after = hashlib.sha256(open(FINAL, 'rb').read()).hexdigest()
    check('final_glb_unmodified', final_sha_before == final_sha_after, final_sha_after)
    print(f"RESULT {'ALL PASS' if all(results) else 'FAILURES'} {sum(results)}/{len(results)}")
    return 0 if all(results) else 1


if __name__ == '__main__':
    sys.exit(main())
