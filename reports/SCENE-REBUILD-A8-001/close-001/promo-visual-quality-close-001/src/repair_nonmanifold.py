#!/usr/bin/env python3
"""CLOSE-004 non-manifold edge repair by vertex splitting (geometry-preserving).

Root cause (proven in evidence/topology): Blender export and weld output have
0 non-manifold edges in trees/rocks/far; gltf-transform simplify (meshopt
collapse) creates edges shared by 4 faces. This step splits the two edge
vertices for the surplus incident faces: positions/normals/uv/colors are
copied verbatim, triangle count and triangle position multiset are unchanged,
only vertex count grows by 2 per repaired edge-face-group. No face is moved,
added or removed, so the visible surface is identical.

Usage: repair_nonmanifold.py <in.glb> <out.glb>
Exit 1 on parse failure or if non-manifold edges remain after repair.
"""
import collections, hashlib, json, struct, sys

import numpy as np

DT = {5126: '<f4', 5123: '<u2', 5125: '<u4', 5121: '<u1', 5122: '<i2', 5120: '<i1'}
NCOMP = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


def load(path):
    data = open(path, 'rb').read()
    magic, ver, length = struct.unpack('<III', data[:12])
    if magic != 0x46546C67 or length != len(data):
        raise ValueError("bad GLB header")
    clen, _ = struct.unpack('<II', data[12:20])
    g = json.loads(data[20:20 + clen])
    off = 20 + clen
    blen, _ = struct.unpack('<II', data[off:off + 8])
    buf = data[off + 8:off + 8 + blen]
    return data, g, buf


def acc_array(g, buf, idx):
    a = g['accessors'][idx]; bv = g['bufferViews'][a['bufferView']]
    dt = DT[a['componentType']]; ncomp = NCOMP[a['type']]
    start = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    stride = bv.get('byteStride', np.dtype(dt).itemsize * ncomp)
    raw = np.frombuffer(buf, dtype=np.uint8, offset=start)
    arr = np.lib.stride_tricks.as_strided(
        raw, shape=(a['count'], ncomp * np.dtype(dt).itemsize), strides=(stride, 1))
    return np.ascontiguousarray(arr).view(dt).reshape(a['count'], ncomp).copy()


def nonmanifold_edges(tri):
    edges = collections.defaultdict(list)
    for ti, t in enumerate(tri):
        for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])):
            edges[tuple(sorted((int(a), int(b))))].append(ti)
    return {e: v for e, v in edges.items() if len(v) > 2}


def tri_position_hash(pos, tri):
    """Hash of the triangle position multiset (geometry fingerprint).

    CLOSE-005 correction: each triangle is three complete XYZ vertex
    tuples; the tuples are sorted within the triangle (XYZ components are
    never split apart), then all triangles are sorted, then SHA256 over
    the canonical float64 bytes plus the triangle count. The previous
    version sorted the nine coordinates flat, which could not distinguish
    an XYZ component swap (proven red by src/test_geometry_hash.py).
    """
    verts = pos.astype(np.float64)[tri]              # (n, 3, 3)
    order = np.lexsort((verts[:, :, 2], verts[:, :, 1], verts[:, :, 0]), axis=1)
    tris = np.take_along_axis(verts, order[:, :, None], axis=1)
    flat = tris.reshape(len(tri), 9)
    order = np.lexsort(flat.T[::-1])
    canon = np.ascontiguousarray(flat[order])
    h = hashlib.sha256()
    h.update(struct.pack('<q', len(tri)))
    h.update(canon.tobytes())
    return h.hexdigest()


def repair_primitive(g, buf, prim):
    """Returns (new_attrs dict name->array, new_indices, report dict)."""
    attrs = {name: acc_array(g, buf, ai) for name, ai in prim['attributes'].items()}
    pos = attrs['POSITION']
    if 'indices' in prim:
        idx = acc_array(g, buf, prim['indices']).reshape(-1).astype(np.int64)
    else:
        idx = np.arange(len(pos), dtype=np.int64)
    tri = idx[:len(idx) // 3 * 3].reshape(-1, 3).copy()
    before_nm = nonmanifold_edges(tri)
    geo_before = tri_position_hash(pos.astype(np.float64), tri)
    repaired = 0
    # Iterate: each pass splits surplus faces of every non-manifold edge.
    # Splitting cannot create new non-manifold edges (duplicated vertices are
    # only referenced by the faces moved to them), but loop to prove closure.
    for _ in range(10):
        nm = nonmanifold_edges(tri)
        if not nm:
            break
        for (a, b), faces in sorted(nm.items()):
            for fi in faces[2:]:  # first two faces keep original vertices
                for v in (a, b):
                    new_idx = len(attrs['POSITION'])
                    for name in attrs:
                        attrs[name] = np.vstack([attrs[name], attrs[name][v:v + 1]])
                    tri[fi] = [new_idx if x == v else x for x in tri[fi]]
                repaired += 1
    after_nm = nonmanifold_edges(tri)
    geo_after = tri_position_hash(attrs['POSITION'].astype(np.float64), tri)
    # CLOSE-005: every split (appended) vertex must copy ALL attributes
    # (position/normal/uv/color/...) verbatim from an original vertex.
    n_orig = len(pos)
    orig_rows = {name: {arr[i].tobytes() for i in range(n_orig)}
                 for name, arr in
                 ((n, acc_array(g, buf, prim['attributes'][n])) for n in attrs)}
    attr_copy_ok = all(attrs[name][i].tobytes() in orig_rows[name]
                       for name in attrs
                       for i in range(n_orig, len(attrs[name])))
    return attrs, tri.reshape(-1), {
        "triangles": int(len(tri)),
        "vertices_before": int(len(pos)),
        "vertices_after": int(len(attrs['POSITION'])),
        "nonmanifold_before": len(before_nm),
        "nonmanifold_after": len(after_nm),
        "split_face_groups": repaired,
        "geometry_hash_before": geo_before,
        "geometry_hash_after": geo_after,
        "geometry_unchanged": geo_before == geo_after,
        "attribute_copy_verbatim": bool(attr_copy_ok),
    }


def main():
    src, dst = sys.argv[1], sys.argv[2]
    data, g, buf = load(src)
    node_mesh = {}
    for n in g.get('nodes', []):
        if 'mesh' in n:
            node_mesh.setdefault(n['mesh'], []).append(n.get('name', ''))
    # Rebuild binary buffer: keep every original bufferView payload, append
    # new accessor payloads for repaired primitives.
    payloads = []
    for bv in g['bufferViews']:
        s = bv.get('byteOffset', 0)
        payloads.append(buf[s:s + bv['byteLength']])
    reports = []
    for mi, mesh in enumerate(g.get('meshes', [])):
        for pi, prim in enumerate(mesh['primitives']):
            if prim.get('mode', 4) != 4 or 'POSITION' not in prim.get('attributes', {}):
                continue
            attrs, idx, rep = repair_primitive(g, buf, prim)
            rep.update(object=",".join(node_mesh.get(mi, []) or [mesh.get('name', '')]),
                       mesh=mesh.get('name', f'mesh{mi}'), prim=pi)
            reports.append(rep)
            if rep["nonmanifold_before"] == 0:
                continue
            # Write back: new bufferViews/accessors for every attribute + indices.
            for name, arr in attrs.items():
                old = g['accessors'][prim['attributes'][name]]
                raw = np.ascontiguousarray(arr).tobytes()
                payloads.append(raw)
                g['bufferViews'].append({"buffer": 0, "byteOffset": 0, "byteLength": len(raw)})
                new_acc = {"bufferView": len(g['bufferViews']) - 1,
                           "componentType": old['componentType'],
                           "count": int(len(arr)), "type": old['type']}
                if name == 'POSITION':
                    new_acc["min"] = arr.min(axis=0).astype(float).tolist()
                    new_acc["max"] = arr.max(axis=0).astype(float).tolist()
                g['accessors'].append(new_acc)
                prim['attributes'][name] = len(g['accessors']) - 1
            # Keep 16-bit indices when possible to avoid package bloat.
            if len(idx) and int(idx.max()) < 65536:
                raw = idx.astype('<u2').tobytes(); ctype = 5123
            else:
                raw = idx.astype('<u4').tobytes(); ctype = 5125
            payloads.append(raw)
            g['bufferViews'].append({"buffer": 0, "byteOffset": 0, "byteLength": len(raw)})
            g['accessors'].append({"bufferView": len(g['bufferViews']) - 1,
                                   "componentType": ctype, "count": int(len(idx)),
                                   "type": "SCALAR"})
            prim['indices'] = len(g['accessors']) - 1
    # Assign offsets with 4-byte alignment.
    out = bytearray(); offsets = []
    for p in payloads:
        while len(out) % 4:
            out.append(0)
        offsets.append(len(out)); out += p
    for bv, off in zip(g['bufferViews'], offsets):
        bv['byteOffset'] = off
    g['buffers'][0]['byteLength'] = len(out)
    js = json.dumps(g, ensure_ascii=False, separators=(',', ':')).encode('utf-8')
    while len(js) % 4:
        js += b' '
    while len(out) % 4:
        out.append(0)
    total = 12 + 8 + len(js) + 8 + len(out)
    with open(dst, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, total))
        f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js)
        f.write(struct.pack('<II', len(out), 0x004E4942)); f.write(out)
    tot_before = sum(r["nonmanifold_before"] for r in reports)
    tot_after = sum(r["nonmanifold_after"] for r in reports)
    for r in reports:
        if r["nonmanifold_before"] or r["object"] in ("trees_merged", "rocks_merged",
                                                      "far_islands_merged", "bushes_merged"):
            print("REPAIR", json.dumps(r, ensure_ascii=False))
    print(f"REPAIR_TOTAL nonmanifold_before={tot_before} nonmanifold_after={tot_after} "
          f"geometry_unchanged_all={all(r['geometry_unchanged'] for r in reports)}")
    print(f"OUT {dst} bytes={total} sha256={hashlib.sha256(open(dst,'rb').read()).hexdigest()}")
    ok = tot_after == 0 and all(r['geometry_unchanged'] and r['attribute_copy_verbatim'] for r in reports)
    print("REPAIR_RESULT", "OK" if ok else "FAIL")
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main())
