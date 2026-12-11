#!/usr/bin/env python3
"""Line D round-3 diagnosis: read-only GLB animation sampler (stdlib only).

Usage: python3 glb_anim_sample.py <glb-path> [glb-path ...]
Outputs a JSON report to stdout: per clip, per bone, sampled rotation (Euler deg),
translation and scale ranges, plus structure facts (nodes, channels, durations).

Sampling method: for every channel, sample at every keyframe time AND at 4
even subdivisions between consecutive keyframes (LINEAR interpolated with slerp
for quaternions; STEP held; CUBICSPLINE Hermite). Amplitude = max-min over all
samples. Rotation amplitude is reported both as Euler-component ranges and as
max angular deviation from the clip's first sampled pose (quaternion angle).
"""
import json
import math
import struct
import sys

COMP = {5120: 'b', 5121: 'B', 5122: 'h', 5123: 'H', 5125: 'I', 5126: 'f'}
NCOMP = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


def read_glb(path):
    with open(path, 'rb') as f:
        data = f.read()
    magic, version, length = struct.unpack('<III', data[:12])
    assert magic == 0x46546C67, 'not a GLB'
    clen, ctype = struct.unpack('<II', data[12:20])
    assert ctype == 0x4E4F534A, 'first chunk not JSON'
    js = json.loads(data[20:20 + clen])
    off = 20 + clen
    bin_chunk = b''
    if off < len(data):
        blen, btype = struct.unpack('<II', data[off:off + 8])
        assert btype == 0x004E4942, 'second chunk not BIN'
        bin_chunk = data[off + 8:off + 8 + blen]
    return js, bin_chunk


def read_accessor(js, bin_chunk, idx):
    acc = js['accessors'][idx]
    bv = js['bufferViews'][acc['bufferView']]
    comp = COMP[acc['componentType']]
    n = NCOMP[acc['type']]
    count = acc['count']
    base = bv.get('byteOffset', 0) + acc.get('byteOffset', 0)
    stride = bv.get('byteStride', struct.calcsize('<' + comp) * n)
    out = []
    for i in range(count):
        vals = struct.unpack_from('<' + comp * n, bin_chunk, base + i * stride)
        out.append(vals[0] if n == 1 else list(vals))
    return out


def quat_slerp(a, b, t):
    dot = sum(x * y for x, y in zip(a, b))
    if dot < 0:
        b = [-v for v in b]
        dot = -dot
    if dot > 0.9995:
        r = [x + t * (y - x) for x, y in zip(a, b)]
        n = math.sqrt(sum(v * v for v in r))
        return [v / n for v in r]
    th = math.acos(min(1.0, dot))
    s = math.sin(th)
    w0 = math.sin((1 - t) * th) / s
    w1 = math.sin(t * th) / s
    return [w0 * x + w1 * y for x, y in zip(a, b)]


def quat_angle(a, b):
    dot = abs(sum(x * y for x, y in zip(a, b)))
    return math.degrees(2 * math.acos(min(1.0, dot)))


def quat_to_euler(q):
    x, y, z, w = q
    # XYZ intrinsic (Blender convention); returns degrees
    sx = 2 * (w * x + y * z)
    cx = 1 - 2 * (x * x + y * y)
    ex = math.degrees(math.atan2(sx, cx))
    sy = 2 * (w * y - z * x)
    sy = max(-1.0, min(1.0, sy))
    ey = math.degrees(math.asin(sy))
    sz = 2 * (w * z + x * y)
    cz = 1 - 2 * (y * y + z * z)
    ez = math.degrees(math.atan2(sz, cz))
    return [ex, ey, ez]


def sample_channel(times, values, interp, t, is_rot):
    n = len(times)
    if t <= times[0]:
        i = 0
        return values[0] if interp != 'CUBICSPLINE' else values[1]
    if t >= times[-1]:
        return values[-1] if interp != 'CUBICSPLINE' else values[3 * (n - 1) + 1]
    lo, hi = 0, n - 1
    while hi - lo > 1:
        mid = (lo + hi) // 2
        if times[mid] <= t:
            lo = mid
        else:
            hi = mid
    if interp == 'STEP':
        return values[lo]
    u = (t - times[lo]) / (times[hi] - times[lo])
    if interp == 'CUBICSPLINE':
        v0 = values[3 * lo + 1]
        m0 = values[3 * lo + 2]
        v1 = values[3 * hi + 1]
        m1 = values[3 * hi]
        dt = times[hi] - times[lo]
        u2, u3 = u * u, u * u * u
        h00 = 2 * u3 - 3 * u2 + 1
        h10 = u3 - 2 * u2 + u
        h01 = -2 * u3 + 3 * u2
        h11 = u3 - u2
        if is_rot:
            # Hermite on quats is approximate; nlerp-normalize result
            r = [h00 * a + h10 * dt * b + h01 * c + h11 * dt * d
                 for a, b, c, d in zip(v0, m0, v1, m1)]
            nrm = math.sqrt(sum(v * v for v in r))
            return [v / nrm for v in r]
        return [h00 * a + h10 * dt * b + h01 * c + h11 * dt * d
                for a, b, c, d in zip(v0, m0, v1, m1)]
    # LINEAR
    if is_rot:
        return quat_slerp(values[lo], values[hi], u)
    return [a + u * (b - a) for a, b in zip(values[lo], values[hi])]


def analyze(path):
    js, bin_chunk = read_glb(path)
    nodes = js.get('nodes', [])
    skins = js.get('skins', [])
    meshes = js.get('meshes', [])
    report = {
        'file': path,
        'node_count': len(nodes),
        'node_names': [n.get('name') for n in nodes],
        'skins': len(skins),
        'meshes': len(meshes),
        'morph_targets': sum(len(m.get('primitives', [{}])[0].get('targets', []))
                             for m in meshes),
        'animations': [],
    }
    # bone nodes = nodes with a name in the known set, or all nodes targeted by anims
    for anim in js.get('animations', []):
        # collect per-node channels
        per_node = {}
        duration = 0.0
        for ch in anim['channels']:
            samp = anim['samplers'][ch['sampler']]
            times = read_accessor(js, bin_chunk, samp['input'])
            vals = read_accessor(js, bin_chunk, samp['output'])
            duration = max(duration, max(times))
            node_idx = ch['target']['node']
            name = nodes[node_idx].get('name', f'node{node_idx}')
            per_node.setdefault(name, {})[ch['target']['path']] = {
                'times': times, 'values': vals,
                'interp': samp.get('interpolation', 'LINEAR'),
                'keys': len(times),
            }
        # sample grid: every keyframe time + 4 subdivisions between consecutive keys
        all_times = sorted({t for chs in per_node.values() for ch in chs.values()
                            for t in ch['times']})
        grid = set(all_times)
        for a, b in zip(all_times, all_times[1:]):
            for k in range(1, 5):
                grid.add(a + (b - a) * k / 5)
        grid = sorted(grid)
        bones = {}
        for name, chs in per_node.items():
            bone = {'channels': {p: c['keys'] for p, c in chs.items()},
                    'interp': {p: c['interp'] for p, c in chs.items()}}
            # rotation
            if 'rotation' in chs:
                c = chs['rotation']
                eulers = []
                quats = []
                for t in grid:
                    q = sample_channel(c['times'], c['values'], c['interp'], t, True)
                    quats.append(q)
                    eulers.append(quat_to_euler(q))
                bone['rot_euler_range_deg'] = [
                    round(max(e[i] for e in eulers) - min(e[i] for e in eulers), 3)
                    for i in range(3)]
                bone['rot_max_dev_deg'] = round(
                    max(quat_angle(quats[0], q) for q in quats), 3)
                bone['rot_euler_start_deg'] = [round(v, 3) for v in eulers[0]]
                bone['rot_euler_end_deg'] = [round(v, 3) for v in eulers[-1]]
            if 'translation' in chs:
                c = chs['translation']
                vecs = [sample_channel(c['times'], c['values'], c['interp'], t, False)
                        for t in grid]
                bone['trans_range'] = [
                    round(max(v[i] for v in vecs) - min(v[i] for v in vecs), 5)
                    for i in range(3)]
                bone['trans_max_disp'] = round(
                    max(math.dist(vecs[0], v) for v in vecs), 5)
                bone['trans_start'] = [round(v, 5) for v in vecs[0]]
            if 'scale' in chs:
                c = chs['scale']
                vecs = [sample_channel(c['times'], c['values'], c['interp'], t, False)
                        for t in grid]
                bone['scale_range'] = [
                    round(max(v[i] for v in vecs) - min(v[i] for v in vecs), 5)
                    for i in range(3)]
                bone['scale_min'] = [round(min(v[i] for v in vecs), 5) for i in range(3)]
                bone['scale_max'] = [round(max(v[i] for v in vecs), 5) for i in range(3)]
            bones[name] = bone
        report['animations'].append({
            'name': anim.get('name'),
            'duration': round(duration, 4),
            'channel_count': len(anim['channels']),
            'sample_points': len(grid),
            'bones': bones,
        })
    return report


if __name__ == '__main__':
    out = [analyze(p) for p in sys.argv[1:]]
    print(json.dumps(out, ensure_ascii=False, indent=1))
