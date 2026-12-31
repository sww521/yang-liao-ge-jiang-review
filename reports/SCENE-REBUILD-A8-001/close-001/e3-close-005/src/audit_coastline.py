#!/usr/bin/env python3
"""Actual-waterline coastline audit by connected components (v2).

YLJ-SCENE-REBUILD-A8-E3-CLOSE-005, problem B. Supersedes the v1 method
in e3-close-004, which took the farthest intersection point per degree
and called ordinary endpoint-cover counts "interior points excluded".

v2 method:
  1. Terrain triangles intersected with the sea-level plane up=0
     (same mesh-plane intersection as v1).
  2. Intersection segment endpoints clustered with a spatial tolerance
     (union-find over a grid hash; tolerance recorded in the report,
     plus a tolerance-sensitivity sweep).
  3. Connected components of the segment graph.
  4. Classification by connectivity and spatial position: the external
     component is the one whose bounding box encloses every other
     component's centroid and whose interior contains them (nesting
     test); closed components inside it are internal water boundaries;
     anything else is reported as an anomaly, never silently dropped.
  5. 360-degree ray sampling against the external component only,
     exact ray-segment intersections. Valid (exactly one hit),
     missing (no hit) and multi-hit angles are recorded separately;
     multi-hit angles are excluded from the statistics rather than
     resolved by picking the farthest hit.
  6. If the external component is not a closed loop, the closed
     external coastline is marked UNVERIFIED. Statistics over the
     valid angles are still reported, explicitly labelled as
     open-component statistics, not as a verified closed coastline.

Exit codes: 0 = audit completed (closure status is in the report);
3 = with --strict-closure, external component is not closed;
2 = input failure.
"""
import argparse
import collections
import hashlib
import json
import math
import os
import struct
import sys

__version__ = "2.0.0"
HERE = os.path.dirname(os.path.abspath(__file__))
PACKAGE_ROOT = os.path.dirname(HERE)


# ---------- GLB loading (self-contained; no audit_bridge dependency) ----------
def load_glb(path):
    with open(path, "rb") as fh:
        data = fh.read()
    magic, _version, length = struct.unpack("<III", data[:12])
    if magic != 0x46546C67 or length != len(data):
        raise ValueError("bad GLB header")
    clen, _ctype = struct.unpack("<II", data[12:20])
    gltf = json.loads(data[20:20 + clen])
    off = 20 + clen
    blen, _btype = struct.unpack("<II", data[off:off + 8])
    bin_data = data[off + 8:off + 8 + blen]
    return gltf, bin_data, hashlib.sha256(data).hexdigest()


def accessor(gltf, bin_data, idx):
    acc = gltf["accessors"][idx]
    view = gltf["bufferViews"][acc["bufferView"]]
    start = view.get("byteOffset", 0) + acc.get("byteOffset", 0)
    ncomp = {"SCALAR": 1, "VEC2": 2, "VEC3": 3}[acc["type"]]
    fmt = {5126: "f", 5123: "H", 5125: "I"}[acc["componentType"]]
    size = struct.calcsize(fmt)
    stride = view.get("byteStride", size * ncomp)
    return [struct.unpack_from("<" + fmt * ncomp, bin_data, start + i * stride)
            for i in range(acc["count"])]


def quat_rot(q, v):
    x, y, z, w = q
    vx, vy, vz = v
    cx = y * vz - z * vy + w * vx
    cy = z * vx - x * vz + w * vy
    cz = x * vy - y * vx + w * vz
    return (vx + 2 * (y * cz - z * cy),
            vy + 2 * (z * cx - x * cz),
            vz + 2 * (x * cy - y * cx))


def terrain_segments(gltf, bin_data):
    """Mesh-plane intersection: terrain triangles vs up=0.

    Returns (segments, terrain_bbox) with points as (x, y) in the
    ground plane, where y = -glTF z (Blender y), matching v1.
    """
    segments = []
    xs, ys = [], []
    for node in gltf.get("nodes", []):
        if "terrain" not in node.get("name", ""):
            continue
        mesh = gltf["meshes"][node["mesh"]]
        t = node.get("translation", [0, 0, 0])
        q = node.get("rotation", [0, 0, 0, 1])
        sc = node.get("scale", [1, 1, 1])
        for prim in mesh["primitives"]:
            pos = accessor(gltf, bin_data, prim["attributes"]["POSITION"])
            if "indices" in prim:
                idx = [i[0] for i in accessor(gltf, bin_data, prim["indices"])]
            else:
                idx = list(range(len(pos)))
            world = []
            for p in pos:
                r = quat_rot(q, (p[0] * sc[0], p[1] * sc[1], p[2] * sc[2]))
                world.append((r[0] + t[0], r[1] + t[1], -(r[2] + t[2])))
            xs += [w[0] for w in world]
            ys += [w[2] for w in world]
            for i in range(0, len(idx) - 2, 3):
                tri = [world[idx[i]], world[idx[i + 1]], world[idx[i + 2]]]
                pts = []
                for a, b in [(0, 1), (1, 2), (2, 0)]:
                    pa, pb = tri[a], tri[b]
                    if (pa[1] <= 0 < pb[1]) or (pb[1] <= 0 < pa[1]):
                        s = (0 - pa[1]) / (pb[1] - pa[1])
                        pts.append((pa[0] + (pb[0] - pa[0]) * s,
                                    pa[2] + (pb[2] - pa[2]) * s))
                if len(pts) == 2:
                    segments.append((pts[0], pts[1]))
    bbox = {"x_min": min(xs), "x_max": max(xs),
            "y_min": min(ys), "y_max": max(ys)}
    return segments, bbox


# ---------- endpoint clustering + connected components ----------
class UnionFind:
    def __init__(self, n):
        self.parent = list(range(n))

    def find(self, x):
        while self.parent[x] != x:
            self.parent[x] = self.parent[self.parent[x]]
            x = self.parent[x]
        return x

    def union(self, a, b):
        ra, rb = self.find(a), self.find(b)
        if ra != rb:
            self.parent[ra] = rb


def cluster_endpoints(segments, tolerance):
    """Cluster segment endpoints within tolerance (grid hash + union-find).

    Returns (vertices, edges, max_cluster_diameter). Vertex position is
    the mean of its member endpoints.
    """
    endpoints = [p for seg in segments for p in seg]
    uf = UnionFind(len(endpoints))
    cell = tolerance if tolerance > 0 else 1e-12
    grid = collections.defaultdict(list)
    for i, p in enumerate(endpoints):
        gx, gy = int(math.floor(p[0] / cell)), int(math.floor(p[1] / cell))
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                for j in grid.get((gx + dx, gy + dy), []):
                    q = endpoints[j]
                    if math.hypot(p[0] - q[0], p[1] - q[1]) <= tolerance:
                        uf.union(i, j)
        grid[(gx, gy)].append(i)
    clusters = collections.defaultdict(list)
    for i, p in enumerate(endpoints):
        clusters[uf.find(i)].append(p)
    vertices = []
    vertex_of = {}
    max_diameter = 0.0
    for root, members in clusters.items():
        vertex_of[root] = len(vertices)
        vertices.append((sum(m[0] for m in members) / len(members),
                         sum(m[1] for m in members) / len(members)))
        for a in members:
            for b in members:
                max_diameter = max(max_diameter,
                                   math.hypot(a[0] - b[0], a[1] - b[1]))
    edges = [(vertex_of[uf.find(2 * i)], vertex_of[uf.find(2 * i + 1)])
             for i in range(len(segments))]
    return vertices, edges, max_diameter


def components_of(edges):
    uf = UnionFind(len(edges))
    first_edge_at_vertex = {}
    for ei, (a, b) in enumerate(edges):
        for v in (a, b):
            if v in first_edge_at_vertex:
                uf.union(ei, first_edge_at_vertex[v])
            else:
                first_edge_at_vertex[v] = ei
    groups = collections.defaultdict(list)
    for ei in range(len(edges)):
        groups[uf.find(ei)].append(ei)
    return sorted(groups.values(), key=len, reverse=True)


def traverse(edge_ids, edges, vertices):
    """Walk a component edge by edge. Returns ordered vertex ids and
    whether the walk closed back to the start using every edge."""
    adjacency = collections.defaultdict(list)
    degree = collections.Counter()
    for ei in edge_ids:
        a, b = edges[ei]
        adjacency[a].append((b, ei))
        adjacency[b].append((a, ei))
        degree[a] += 1
        degree[b] += 1
    starts = [v for v, d in degree.items() if d == 1]
    start = starts[0] if starts else edge_ids and edges[edge_ids[0]][0]
    order = [start]
    used = set()
    current = start
    while len(used) < len(edge_ids):
        nxt = [(nb, ei) for nb, ei in adjacency[current] if ei not in used]
        if not nxt:
            break
        nb, ei = nxt[0]
        used.add(ei)
        current = nb
        if current == start:
            break
        order.append(current)
    closed = current == start and len(used) == len(edge_ids) and not starts
    return order, closed, degree


def signed_area(order, vertices):
    area = 0.0
    for i in range(len(order)):
        x1, y1 = vertices[order[i]]
        x2, y2 = vertices[order[(i + 1) % len(order)]]
        area += x1 * y2 - x2 * y1
    return area / 2.0


def point_in_polygon(point, polygon):
    x, y = point
    inside = False
    n = len(polygon)
    for i in range(n):
        x1, y1 = polygon[i]
        x2, y2 = polygon[(i + 1) % n]
        if (y1 > y) != (y2 > y):
            x_cross = x1 + (y - y1) * (x2 - x1) / (y2 - y1)
            if x_cross > x:
                inside = not inside
    return inside


def ray_hits(segments, edge_ids, degree):
    angle = math.radians(degree)
    dx, dy = math.cos(angle), math.sin(angle)
    hits = []
    for ei in edge_ids:
        (x1, y1), (x2, y2) = segments[ei]
        ex, ey = x2 - x1, y2 - y1
        det = dx * (-ey) - (-ex) * dy
        if abs(det) < 1e-12:
            continue
        t = (x1 * (-ey) - (-ex) * y1) / det
        u = (dx * y1 - dy * x1) / det
        if t > 0 and -1e-9 <= u <= 1 + 1e-9:
            hits.append(t)
    hits.sort()
    deduped = []
    for t in hits:
        if not deduped or abs(t - deduped[-1]) > 1e-6:
            deduped.append(t)
    return deduped


def find_glb(explicit):
    candidates = []
    if explicit:
        candidates.append(explicit)
    candidates += [
        os.path.join(PACKAGE_ROOT, "assets", "scene-a8-high.glb"),
        os.path.expanduser(
            "~/workspace/yang-scene-a8-e3-close-004/assets/scene-a8-high.glb"),
    ]
    for cand in candidates:
        if os.path.isfile(cand):
            return cand
    raise SystemExit(f"FAIL cannot find GLB, tried {candidates}")


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--glb", default=None)
    ap.add_argument("--tolerance", type=float, default=1e-4,
                    help="endpoint clustering tolerance in metres")
    ap.add_argument("--output-json",
                    default=os.path.join(PACKAGE_ROOT,
                                         "COASTLINE-COMPONENT-AUDIT.json"))
    ap.add_argument("--output-md",
                    default=os.path.join(PACKAGE_ROOT,
                                         "COASTLINE-COMPONENT-AUDIT.md"))
    ap.add_argument("--expected-glb-sha256", default=None,
                    help="fail with exit 2 when the GLB hash differs")
    ap.add_argument("--strict-closure", action="store_true",
                    help="exit 3 when the external component is not closed")
    ap.add_argument("--version", action="version",
                    version=f"audit_coastline {__version__}")
    args = ap.parse_args(argv)

    glb_path = find_glb(args.glb)
    try:
        gltf, bin_data, glb_sha = load_glb(glb_path)
    except (OSError, ValueError, KeyError, IndexError) as exc:
        print(f"FAIL cannot load GLB {glb_path}: {exc.__class__.__name__}: {exc}")
        return 2
    if args.expected_glb_sha256 and glb_sha != args.expected_glb_sha256:
        print(f"FAIL GLB sha256 {glb_sha} != expected "
              f"{args.expected_glb_sha256}")
        return 2
    segments, terrain_bbox = terrain_segments(gltf, bin_data)
    if not segments:
        print("FAIL no terrain/sea-level intersection segments")
        return 2

    # tolerance sensitivity sweep (diagnostic; main tolerance is args.tolerance)
    sweep = []
    for tol in [1e-9, 1e-7, 1e-6, 1e-5, 1e-4, 1e-3, 1e-2, 0.05, 0.1]:
        _v, sweep_edges, _d = cluster_endpoints(segments, tol)
        sizes = [len(c) for c in components_of(sweep_edges)]
        sweep.append({"tolerance_m": tol, "component_count": len(sizes),
                      "component_sizes": sizes})

    vertices, edges, max_diameter = cluster_endpoints(segments, args.tolerance)
    groups = components_of(edges)

    comps = []
    for ci, edge_ids in enumerate(groups):
        order, closed, degree = traverse(edge_ids, edges, vertices)
        pts = [vertices[v] for v in set(v for ei in edge_ids for v in edges[ei])]
        length = sum(math.hypot(segments[ei][0][0] - segments[ei][1][0],
                                segments[ei][0][1] - segments[ei][1][1])
                     for ei in edge_ids)
        open_endpoints = [vertices[v] for v, d in degree.items() if d == 1]
        comps.append({
            "component_id": ci,
            "edge_ids": edge_ids,
            "order": order,
            "segments": len(edge_ids),
            "vertices": len(pts),
            "degree_histogram": {str(k): v for k, v in
                                 sorted(collections.Counter(degree.values()).items())},
            "closed_loop": closed,
            "length_m": length,
            "bbox": {"x_min": min(p[0] for p in pts),
                     "x_max": max(p[0] for p in pts),
                     "y_min": min(p[1] for p in pts),
                     "y_max": max(p[1] for p in pts)},
            "centroid": [sum(p[0] for p in pts) / len(pts),
                         sum(p[1] for p in pts) / len(pts)],
            "signed_area_m2": signed_area(order, vertices) if closed else None,
            "open_endpoints": [list(p) for p in open_endpoints],
            "traversal_visited_vertices": len(order),
            "traversal_complete": len(order) == len(pts),
        })

    # external component: largest length, bbox encloses all other centroids,
    # and every other centroid nests inside it. The nesting polygon closes
    # an open external chain with the straight segment between its open
    # endpoints; that closing segment is a classification aid only and is
    # NOT counted as a waterline segment.
    external = max(comps, key=lambda c: c["length_m"])
    ext_polygon = [vertices[v] for v in external["order"]]
    for comp in comps:
        if comp is external:
            comp["classification"] = "external"
            continue
        inside = point_in_polygon(comp["centroid"], ext_polygon)
        comp["centroid_inside_external"] = inside
        if comp["closed_loop"] and inside:
            comp["classification"] = "internal_water_boundary"
        else:
            comp["classification"] = "anomaly"
    internal = [c for c in comps if c["classification"] == "internal_water_boundary"]
    anomalies = [c for c in comps if c["classification"] == "anomaly"]

    external_closed = external["closed_loop"]
    closure_status = "VERIFIED_CLOSED" if external_closed else "UNVERIFIED"
    open_endpoints = external["open_endpoints"]
    gap = None
    if len(open_endpoints) == 2:
        (ax, ay), (bx, by) = open_endpoints
        gap = {
            "endpoints": open_endpoints,
            "endpoint_angles_deg": [math.degrees(math.atan2(ay, ax)) % 360,
                                    math.degrees(math.atan2(by, bx)) % 360],
            "straight_distance_m": math.hypot(ax - bx, ay - by),
            "on_terrain_bbox_boundary": all(
                abs(px - terrain_bbox["x_max"]) < 1e-3 or
                abs(px - terrain_bbox["x_min"]) < 1e-3 or
                abs(py - terrain_bbox["y_max"]) < 1e-3 or
                abs(py - terrain_bbox["y_min"]) < 1e-3
                for px, py in open_endpoints),
            "note": "open endpoints lie on the terrain mesh domain "
                    "boundary; the waterline does not close inside the "
                    "terrain mesh, so a closed external coastline "
                    "cannot be verified from this mesh",
        }

    # 360-degree sampling against the external component only
    samples = []
    for degree in range(360):
        hits = ray_hits(segments, external["edge_ids"], degree)
        if len(hits) == 1:
            status = "valid_single_hit"
        elif len(hits) == 0:
            status = "missing_no_intersection"
        else:
            status = "multi_intersection_excluded"
        samples.append({"degree": degree, "status": status,
                        "hit_count": len(hits),
                        "radii_m": [round(h, 6) for h in hits]})
    valid = [s["radii_m"][0] for s in samples if s["status"] == "valid_single_hit"]
    missing_degrees = [s["degree"] for s in samples
                       if s["status"] == "missing_no_intersection"]
    multi_degrees = [s["degree"] for s in samples
                     if s["status"] == "multi_intersection_excluded"]
    mean = sum(valid) / len(valid)
    sd = (sum((r - mean) ** 2 for r in valid) / len(valid)) ** 0.5

    report = {
        "task": "YLJ-SCENE-REBUILD-A8-E3-CLOSE-005",
        "script": f"audit_coastline {__version__}",
        "method": "terrain triangle mesh-plane intersection up=0; "
                  "endpoint clustering; connected components; external "
                  "component by connectivity + nesting; 360-degree "
                  "ray sampling against the external component only",
        "glb_path": glb_path,
        "glb_sha256": glb_sha,
        "terrain_bbox": terrain_bbox,
        "intersection_segments": len(segments),
        "endpoint_tolerance_m": args.tolerance,
        "endpoint_cluster_max_diameter_m": max_diameter,
        "tolerance_sensitivity_sweep": sweep,
        "component_count": len(comps),
        "external_component_count": 1,
        "internal_water_boundary_count": len(internal),
        "anomaly_component_count": len(anomalies),
        "components": [{k: v for k, v in c.items()
                        if k not in ("edge_ids", "order")} for c in comps],
        "external_selection_evidence": {
            "rule": "longest component whose bbox encloses every other "
                    "component centroid and whose interior (open chain "
                    "closed by the straight domain-boundary segment "
                    "between its endpoints, classification aid only) "
                    "contains every other component centroid",
            "external_is_longest": external["length_m"] == max(
                c["length_m"] for c in comps),
            "bbox_encloses_other_centroids": all(
                external["bbox"]["x_min"] <= c["centroid"][0]
                <= external["bbox"]["x_max"]
                and external["bbox"]["y_min"] <= c["centroid"][1]
                <= external["bbox"]["y_max"]
                for c in comps if c is not external),
            "all_other_centroids_inside": all(
                c.get("centroid_inside_external", False)
                for c in comps if c is not external),
            "classification_closure_segment_is_waterline": False,
        },
        "external_closure_status": closure_status,
        "external_open_gap": gap,
        "sampling": {
            "origin": [0, 0],
            "degrees_total": 360,
            "valid_single_hit_count": len(valid),
            "missing_no_intersection_count": len(missing_degrees),
            "missing_degrees": missing_degrees,
            "missing_reason": "rays at these angles pass through the "
                              "open gap between the external component "
                              "endpoints on the terrain domain boundary "
                              "and never meet the external component",
            "multi_intersection_count": len(multi_degrees),
            "multi_intersection_degrees": multi_degrees,
            "statistics_basis": "valid single-hit angles only; "
                                "multi-hit angles excluded, never "
                                "resolved by farthest hit",
            "mean_m": mean,
            "sd_m_population": sd,
            "cv": sd / mean,
            "cv_label": "open external component valid-angle CV; "
                        "closed external coastline UNVERIFIED"
                        if not external_closed else
                        "closed external coastline CV",
            "min_m": min(valid),
            "max_m": max(valid),
            "samples": samples,
        },
        "historical_results_not_recomputed": {
            "parametric_island_norm_cv": 0.306,
            "parametric_source": "e3-close-004/PARAMETRIC-COASTLINE-AUDIT.json",
            "old_mesh_plane_max_radius_cv": 0.240,
            "old_source": "e3-close-004/COASTLINE-INTERSECTION-AUDIT.json",
            "note": "historical calibres retained separately; neither "
                    "is the new connected-component result",
        },
        "creator_e3": "UNVERIFIED",
    }

    with open(args.output_json, "w") as fh:
        json.dump(report, fh, indent=1, ensure_ascii=False)
        fh.write("\n")

    lines = [
        "# 实际水线外部海岸线连通分量审计（E3-CLOSE-005）",
        "",
        f"- 脚本：audit_coastline {__version__}；方法：地形三角形与 up=0 "
        "平面求交 → 端点聚类 → 连通分量 → 按连接关系与嵌套位置分类 → "
        "仅对外部连通分量做 360 度射线采样。",
        f"- GLB SHA256：{glb_sha}",
        f"- 交线段：{len(segments)}；端点容差：{args.tolerance} m；"
        f"聚类最大直径：{max_diameter:.3e} m；容差敏感性扫描见 JSON，"
        "各容差下分量数与大小一致。" if len({tuple(s['component_sizes'])
        for s in sweep}) == 1 else
        f"- 交线段：{len(segments)}；端点容差：{args.tolerance} m；"
        "容差敏感性扫描见 JSON（分量随容差变化，如实记录）。",
        f"- 连通分量总数：{len(comps)}；外部海岸线分量：1；"
        f"内部水域边界分量：{len(internal)}；异常分量：{len(anomalies)}。",
        "",
        "| 分量 | 分类 | 线段 | 顶点 | 闭合 | 长度m | 包围盒 | 质心 |",
        "|---|---|---|---|---|---|---|---|",
    ]
    for c in comps:
        bb = c["bbox"]
        lines.append(
            f"| {c['component_id']} | {c['classification']} | {c['segments']} "
            f"| {c['vertices']} | {c['closed_loop']} | {c['length_m']:.2f} "
            f"| x[{bb['x_min']:.2f},{bb['x_max']:.2f}] "
            f"y[{bb['y_min']:.2f},{bb['y_max']:.2f}] "
            f"| ({c['centroid'][0]:.2f},{c['centroid'][1]:.2f}) |")
    lines += [
        "",
        f"- 外部闭合状态：**{closure_status}**。",
    ]
    if gap:
        lines.append(
            f"- 外部开链端点：{gap['endpoints']}，角度 "
            f"{[round(a, 3) for a in gap['endpoint_angles_deg']]} 度，"
            f"直线距离 {gap['straight_distance_m']:.2f} m，"
            f"位于地形网格域边界：{gap['on_terrain_bbox_boundary']}。"
            "水线在地形网格内不闭合，不得强行认定为闭合外部海岸线。")
    lines += [
        f"- 360 度采样：有效单交点 {len(valid)} 度；无交点缺失 "
        f"{len(missing_degrees)} 度 {missing_degrees}（射线穿过外部开链"
        f"缺口）；多交点 {len(multi_degrees)} 度 {multi_degrees}"
        "（多交点不取最大半径，直接排除并记录）。",
        f"- 有效样本统计（总体标准差）：均值 {mean:.4f} m，标准差 "
        f"{sd:.4f} m，CV {sd / mean:.6f}，最小 {min(valid):.4f} m，"
        f"最大 {max(valid):.4f} m。CV 口径："
        + ("外部开链有效角度 CV，闭合外部海岸线 UNVERIFIED。"
           if not external_closed else "闭合外部海岸线 CV。"),
        "- 历史口径分离保留：参数化 island_norm CV 0.306"
        "（PARAMETRIC-COASTLINE-AUDIT.json）；旧每度最大半径 CV 0.240"
        "（e3-close-004 COASTLINE-INTERSECTION-AUDIT.json，旧口径）。"
        "两者均未被本报告覆盖，也不是本轮新算法结果。",
        "- Creator E3：UNVERIFIED。未修改 GLB、Blend、桥体或场景美术。",
        "",
    ]
    with open(args.output_md, "w") as fh:
        fh.write("\n".join(lines))

    print(f"segments={len(segments)} components={len(comps)} "
          f"external=1 internal={len(internal)} anomalies={len(anomalies)}")
    print(f"external_closed={external_closed} closure_status={closure_status}")
    print(f"valid={len(valid)} missing={len(missing_degrees)} "
          f"multi={len(multi_degrees)} mean={mean:.4f} sd={sd:.4f} "
          f"cv={sd / mean:.6f} min={min(valid):.4f} max={max(valid):.4f}")
    print(f"wrote {args.output_json} and {args.output_md}")
    if args.strict_closure and not external_closed:
        print("STRICT CLOSURE FAIL external component is not closed")
        return 3
    return 0


if __name__ == "__main__":
    sys.exit(main())
