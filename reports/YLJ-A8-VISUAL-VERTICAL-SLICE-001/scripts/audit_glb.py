#!/usr/bin/env python3
"""Independent GLB audit: materials/textures/tris/alpha/sheep-residue/overdraw estimate."""
import json, struct, sys, os
def load(path):
    d = open(path, "rb").read()
    assert d[:4] == b"glTF", "not glb"
    ln = struct.unpack("<I", d[12:16])[0]
    return d, json.loads(d[20:20+ln])
def audit(path):
    d, g = load(path)
    mats = [m.get("name", "?") for m in g.get("materials", [])]
    alpha = [(m.get("name"), m.get("alphaMode", "OPAQUE")) for m in g.get("materials", [])]
    tris = 0; prims = 0; transparent_tris = 0
    for mesh in g.get("meshes", []):
        for p in mesh["primitives"]:
            prims += 1
            acc = g["accessors"][p["indices"]] if "indices" in p else g["accessors"][p["attributes"]["POSITION"]]
            t = acc["count"] // 3; tris += t
            mi = p.get("material")
            if mi is not None and g["materials"][mi].get("alphaMode") == "BLEND":
                transparent_tris += t
    nodes = [n.get("name", "") for n in g.get("nodes", [])]
    sheep = [n for n in nodes if "sheep" in n.lower() or "plaque" in n.lower()]
    falls_mats = [m for m in mats if "falls" in m]
    bad = []
    if sheep: bad.append(f"sheep residue {sheep}")
    if not falls_mats: bad.append("no dedicated falls material")
    if any("veg" in m and "falls" in m for m in mats): bad.append("falls on veg material")
    images = g.get("images", [])
    return {"file": os.path.basename(path), "bytes": len(d), "nodes": len(nodes),
            "meshes": len(g.get("meshes", [])), "primitives": prims, "triangles": tris,
            "materials": mats, "alpha_modes": alpha, "transparent_triangles": transparent_tris,
            "transparent_ratio": round(transparent_tris/max(1, tris), 4),
            "images": len(images), "sheep_residue": sheep, "problems": bad}
if __name__ == "__main__":
    out = [audit(p) for p in sys.argv[1:]]
    print(json.dumps(out, ensure_ascii=False, indent=1))
    sys.exit(1 if any(o["problems"] for o in out) else 0)
