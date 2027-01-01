#!/usr/bin/env python3
"""CLOSE-004 independent GLB inventory + statistics (no Blender, no gltf-transform).

Reports nodes/meshes/primitives/materials/images, triangles counted BOTH
per-mesh (shared mesh once) and per-node-instance (shared mesh per node),
and searches node/mesh/material/image names for sheep-reference residue.
Usage: glb_inventory.py <glb> [--json out.json] [--forbid name1,name2]
Exit 1 if a forbidden name is found as node/mesh/material/image name.
"""
import collections, hashlib, json, struct, sys


def load(path):
    data = open(path, 'rb').read()
    if len(data) < 20:
        raise ValueError("file too short")
    magic, ver, length = struct.unpack('<III', data[:12])
    if magic != 0x46546C67 or length != len(data):
        raise ValueError(f"bad GLB header magic={magic:#x} length={length} actual={len(data)}")
    clen, ctype = struct.unpack('<II', data[12:20])
    g = json.loads(data[20:20 + clen])
    return data, g


def prim_tris(g, prim):
    if 'indices' in prim:
        return g['accessors'][prim['indices']]['count'] // 3
    return g['accessors'][prim['attributes']['POSITION']]['count'] // 3


def prim_verts(g, prim):
    return g['accessors'][prim['attributes']['POSITION']]['count']


def inventory(path):
    data, g = load(path)
    meshes = g.get('meshes', []); nodes = g.get('nodes', [])
    mesh_tris = [sum(prim_tris(g, p) for p in m['primitives']) for m in meshes]
    mesh_verts = [sum(prim_verts(g, p) for p in m['primitives']) for m in meshes]
    node_mesh = [n['mesh'] for n in nodes if 'mesh' in n]
    shared = {str(i): c for i, c in collections.Counter(node_mesh).items() if c > 1}
    img_bytes = 0; fmts = collections.Counter()
    for im in g.get('images', []):
        fmts[im.get('mimeType', '?')] += 1
        if 'bufferView' in im:
            img_bytes += g['bufferViews'][im['bufferView']]['byteLength']
    return {
        "file": path, "bytes": len(data),
        "sha256": hashlib.sha256(data).hexdigest(),
        "nodes": len(nodes), "meshes": len(meshes),
        "primitives": sum(len(m['primitives']) for m in meshes),
        "objects_with_mesh": len(node_mesh),
        "vertices_per_mesh": sum(mesh_verts),
        "vertices_per_node": sum(mesh_verts[i] for i in node_mesh),
        "triangles_per_mesh": sum(mesh_tris),
        "triangles_per_node": sum(mesh_tris[i] for i in node_mesh),
        "materials": len(g.get('materials', [])),
        "images": len(g.get('images', [])),
        "image_bytes": img_bytes, "image_formats": dict(fmts),
        "shared_meshes": shared,
        "node_names": [n.get('name', '') for n in nodes],
        "mesh_names": [m.get('name', '') for m in meshes],
        "material_names": [m.get('name', '') for m in g.get('materials', [])],
        "image_names": [im.get('name', '') for im in g.get('images', [])],
        "extensions": g.get('extensionsUsed', []),
    }


def main():
    path = sys.argv[1]
    forbid = []
    if '--forbid' in sys.argv:
        forbid = [s for s in sys.argv[sys.argv.index('--forbid') + 1].split(',') if s]
    inv = inventory(path)
    hits = []
    for kind in ('node_names', 'mesh_names', 'material_names', 'image_names'):
        for name in inv[kind]:
            for f in forbid:
                if f.lower() in name.lower():
                    hits.append(f"{kind}:{name}~{f}")
    print(f"FILE {path} bytes={inv['bytes']} sha256={inv['sha256']}")
    print(f"STATS nodes={inv['nodes']} meshes={inv['meshes']} primitives={inv['primitives']} "
          f"objects_with_mesh={inv['objects_with_mesh']} materials={inv['materials']} images={inv['images']}")
    print(f"TRIANGLES per_mesh={inv['triangles_per_mesh']} per_node={inv['triangles_per_node']}")
    print(f"VERTICES per_mesh={inv['vertices_per_mesh']} per_node={inv['vertices_per_node']}")
    print(f"FORBIDDEN_SEARCH {forbid} hits={hits}")
    if '--json' in sys.argv:
        json.dump(inv, open(sys.argv[sys.argv.index('--json') + 1], 'w'),
                  ensure_ascii=False, indent=1)
    print("INVENTORY_RESULT", "FAIL forbidden residue" if hits else "OK")
    return 1 if hits else 0


if __name__ == '__main__':
    sys.exit(main())
