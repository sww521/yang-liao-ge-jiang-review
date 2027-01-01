#!/usr/bin/env python3
"""CLOSE-004 per-edge non-manifold topology audit (same口径 as audit_normals.py:
edge = sorted vertex-index pair within one primitive; non-manifold = >2
incident faces). Outputs one CSV row per non-manifold edge with coordinates,
adjacent face count/indices, component, duplicate-face check.
Usage: audit_topology.py <label>=<glb> [<label>=<glb> ...] [--csv out.csv]
"""
import collections, csv, json, sys

import numpy as np

sys.path.insert(0, __file__.rsplit('/', 1)[0])
from audit_normals import load, acc  # noqa: E402


def audit_file(label, path):
    data, g, buf = load(path)
    node_mesh = {}
    for n in g.get('nodes', []):
        if 'mesh' in n:
            node_mesh.setdefault(n['mesh'], []).append(n.get('name', ''))
    rows = []
    for mi, mesh in enumerate(g.get('meshes', [])):
        names = node_mesh.get(mi, []) or [mesh.get('name', f'mesh{mi}')]
        for pi, prim in enumerate(mesh['primitives']):
            if prim.get('mode', 4) != 4:
                continue
            pos = acc(g, buf, prim['attributes']['POSITION']).astype(np.float64)
            if 'indices' in prim:
                idx = acc(g, buf, prim['indices']).reshape(-1).astype(np.int64)
            else:
                idx = np.arange(len(pos))
            tri = idx[:len(idx) // 3 * 3].reshape(-1, 3)
            # connected components (union-find, same as audit_normals)
            parent = np.arange(len(pos))
            def find(a):
                while parent[a] != a:
                    parent[a] = parent[parent[a]]; a = parent[a]
                return a
            for a, b in np.vstack([tri[:, :2], tri[:, 1:], tri[:, [2, 0]]]):
                ra, rb = find(int(a)), find(int(b))
                if ra != rb:
                    parent[ra] = rb
            roots = np.array([find(i) for i in range(len(pos))])
            _, comp = np.unique(roots, return_inverse=True)
            edges = collections.defaultdict(list)
            for ti, t in enumerate(tri):
                for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])):
                    edges[tuple(sorted((int(a), int(b))))].append(ti)
            # duplicate faces (same sorted vertex triple)
            face_keys = collections.Counter(tuple(sorted(map(int, t))) for t in tri)
            for (a, b), faces in sorted(edges.items()):
                if len(faces) <= 2:
                    continue
                dup = any(face_keys[tuple(sorted(map(int, tri[f])))] > 1 for f in faces)
                rows.append({
                    "version": label, "object": ",".join(names),
                    "mesh": mesh.get('name', f'mesh{mi}'), "prim": pi,
                    "component": int(comp[a]),
                    "v0": a, "v1": b,
                    "x0": round(float(pos[a][0]), 4), "y0": round(float(pos[a][1]), 4),
                    "z0": round(float(pos[a][2]), 4),
                    "x1": round(float(pos[b][0]), 4), "y1": round(float(pos[b][1]), 4),
                    "z1": round(float(pos[b][2]), 4),
                    "edge_length": round(float(np.linalg.norm(pos[a] - pos[b])), 4),
                    "adjacent_faces": len(faces),
                    "face_indices": ";".join(map(str, faces)),
                    "on_open_boundary": "no (>2 faces, not a boundary edge)",
                    "duplicate_face_involved": "yes" if dup else "no",
                })
    return rows


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    csv_path = None
    if '--csv' in sys.argv:
        csv_path = sys.argv[sys.argv.index('--csv') + 1]
        args = [a for a in args if a != csv_path]
    all_rows = []
    for a in args:
        label, path = a.split('=', 1)
        rows = audit_file(label, path)
        focus = collections.Counter()
        for r in rows:
            for k in ('trees', 'bushes', 'rocks', 'far'):
                if k in r['object']:
                    focus[k] += 1
        print(f"TOPOLOGY {label} file={path} nonmanifold_total={len(rows)} "
              f"focus={dict(focus)}")
        for r in rows:
            if any(k in r['object'] for k in ('trees', 'bushes', 'rocks', 'far')):
                print("EDGE", json.dumps(r, ensure_ascii=False))
        all_rows.extend(rows)
    if csv_path and all_rows:
        with open(csv_path, 'w', newline='', encoding='utf-8') as f:
            w = csv.DictWriter(f, fieldnames=list(all_rows[0].keys()))
            w.writeheader(); w.writerows(all_rows)
        print(f"CSV {csv_path} rows={len(all_rows)}")
    elif csv_path:
        open(csv_path, 'w', encoding='utf-8').write(
            "version,object,mesh,prim,component,v0,v1,x0,y0,z0,x1,y1,z1,"
            "edge_length,adjacent_faces,face_indices,on_open_boundary,duplicate_face_involved\n")
        print(f"CSV {csv_path} rows=0")
    return 0


if __name__ == '__main__':
    sys.exit(main())
