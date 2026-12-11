#!/usr/bin/env python3
"""Verify every production GLB (Python stdlib only): parse the GLB JSON
chunk, count triangles from accessors, list meshes/materials/images/
extensions, and compare against the build *-stats.json.

Also re-checks (in the manifest step) that no new GLB embeds a texture.
Writes <stem>-verify.json next to each GLB and prints a summary table.

Usage: python3 verify_all.py <assets-dir>
"""
import json
import os
import struct
import sys


def parse_glb(path):
    d = open(path, "rb").read()
    assert d[:4] == b"glTF", "bad magic"
    ver = struct.unpack("<I", d[4:8])[0]
    jlen = struct.unpack("<I", d[12:16])[0]
    j = json.loads(d[20:20 + jlen])
    return ver, j


def tri_count(j):
    total = 0
    per_mesh = {}
    accessors = j.get("accessors", [])
    for m in j.get("meshes", []):
        n = 0
        for p in m.get("primitives", []):
            mode = p.get("mode", 4)
            assert mode == 4, f"non-triangle mode {mode}"
            if "indices" in p:
                n += accessors[p["indices"]]["count"] // 3
            else:
                n += accessors[p["attributes"]["POSITION"]]["count"] // 3
        per_mesh[m.get("name", "?")] = n
        total += n
    return total, per_mesh


def main():
    root = sys.argv[1]
    rows = []
    for dirpath, _, files in os.walk(root):
        if "textures" in dirpath:
            continue
        for f in sorted(files):
            if not f.endswith(".glb"):
                continue
            glb = os.path.join(dirpath, f)
            stem = f[:-4]
            ver, j = parse_glb(glb)
            tris, per_mesh = tri_count(j)
            mats = [m.get("name") for m in j.get("materials", [])]
            imgs = [(im.get("name"), im.get("mimeType"))
                    for im in j.get("images", [])]
            ext_u = j.get("extensionsUsed", [])
            ext_r = j.get("extensionsRequired", [])
            skins = len(j.get("skins", []))
            anims = len(j.get("animations", []))
            # bbox from POSITION min/max
            mins = [1e9] * 3
            maxs = [-1e9] * 3
            for acc in j.get("accessors", []):
                if "min" in acc and "max" in acc and len(acc["min"]) == 3:
                    for i in range(3):
                        mins[i] = min(mins[i], acc["min"][i])
                        maxs[i] = max(maxs[i], acc["max"][i])
            bbox = [round(maxs[i] - mins[i], 4) for i in range(3)]
            row = {
                "glb": os.path.relpath(glb, root),
                "bytes": os.path.getsize(glb),
                "gltf_version": ver,
                "generator": j.get("asset", {}).get("generator"),
                "extensionsUsed": ext_u,
                "extensionsRequired": ext_r,
                "nodes": len(j.get("nodes", [])),
                "meshes": len(j.get("meshes", [])),
                "triangles": tris,
                "triangles_per_mesh": per_mesh,
                "materials": mats,
                "images": imgs,
                "skins": skins,
                "animations": anims,
                "bbox_gltf_yup": bbox,
            }
            # compare with build stats when present
            sp = os.path.join(dirpath, stem + "-stats.json")
            if os.path.exists(sp):
                st = json.load(open(sp))
                row["stats_triangles"] = st.get("triangles")
                row["tris_match_stats"] = (st.get("triangles") == tris)
                row["stats_sha_match"] = (
                    st.get("glb_sha256", "") ==
                    __import__("hashlib").sha256(open(glb, "rb").read())
                    .hexdigest())
            with open(os.path.join(dirpath, stem + "-verify.json"),
                      "w") as fh:
                json.dump(row, fh, indent=2, ensure_ascii=False)
            rows.append(row)
            print(f"{row['glb']:55s} tris={tris:5d} "
                  f"mesh={row['meshes']} mat={len(mats)} img={len(imgs)} "
                  f"ext={ext_u or '-'} match={row.get('tris_match_stats')}")
    bad = [r for r in rows if r.get("tris_match_stats") is False
           or r["extensionsRequired"] or r["skins"] or r["animations"]]
    print(f"\n{len(rows)} GLBs verified; problems: {len(bad)}")
    for r in bad:
        print("PROBLEM:", r["glb"], r)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
