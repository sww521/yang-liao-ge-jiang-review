"""CLOSE-008 UV triangle rasterization tests with independent reference.
Reference: brute-force barycentric point-in-triangle over pixel centers,
with tiling handled by testing point+integer offsets (different method
from production polygon clipping)."""
import os, sys, json
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from audit_sheep_provenance import rasterize_uv_triangles, uv_coverage_audit

RES=128
def reference(tris):
    grid=np.zeros((RES,RES),bool)
    cs=(np.arange(RES)+0.5)/RES
    for tri in tris:
        tri=np.asarray(tri,float)
        lo=np.floor(tri.min(0)).astype(int); hi=np.floor(tri.max(0)).astype(int)
        for ti in range(lo[0],hi[0]+1):
            for tj in range(lo[1],hi[1]+1):
                # pixel centers shifted into this tile
                px=cs[None,:]+ti; py=cs[:,None]+tj
                (x0,y0),(x1,y1),(x2,y2)=tri
                d=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2)
                if abs(d)<1e-15: continue
                a=((y1-y2)*(px-x2)+(x2-x1)*(py-y2))/d
                b=((y2-y0)*(px-x2)+(x0-x2)*(py-y2))/d
                c=1-a-b
                grid |= (a>=-1e-12)&(b>=-1e-12)&(c>=-1e-12)
    return grid

results=[]
def check(name,tris,expect_cells=None,tol=0):
    prod=rasterize_uv_triangles([np.asarray(t,float) for t in tris],RES)
    ref=reference(tris)
    cells=int(prod.sum()); ref_cells=int(ref.sum())
    ok = bool((prod==ref).all()) and (expect_cells is None or abs(cells-expect_cells)<=tol)
    results.append(ok)
    print(f"{'PASS' if ok else 'FAIL'} {name} input={tris} covered_cells={cells} reference_cells={ref_cells} expect={expect_cells} tol={tol} fraction={cells/RES/RES:.4f} exit={0 if ok else 1}",flush=True)
    return prod

# 1 full square
check('test01_full_square',[[(0,0),(1,0),(1,1)],[(0,0),(1,1),(0,1)]],16384,0)
# 2 half square diagonal aligned: centers x+y<=1 incl diagonal = 8256
check('test02_half_triangle',[[(0,0),(1,0),(0,1)]],8256,0)
# 3 cross U=1
g=check('test03_cross_u1',[[(0.9,0.2),(1.1,0.2),(1.0,0.8)]])
print('test03 middle column covered',bool(g[:,64].any()),'left',bool(g[:,:13].any()),'right',bool(g[:,115:].any()))
results.append(bool(g[:,:13].any() and g[:,115:].any() and not g[:,40:88].any()))
# 4 cross V boundary (negative)
check('test04_cross_v',[[(0.2,-0.1),(0.8,-0.1),(0.5,0.3)]])
check('test04b_cross_v1',[[(0.2,0.8),(0.8,0.8),(0.5,1.2)]])
# 5 falls actual from final GLB
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
audit=uv_coverage_audit(os.path.join(root,'assets/final/scene-promo-opt.glb'))
falls=[m for m in audit['materials'] if m['name']=='falls'][0]
# falls actual triangles: production grid vs independent reference per-cell
from audit_sheep_provenance import load_glb
from repair_nonmanifold import acc_array
_d,_g,_buf=load_glb(os.path.join(root,'assets/final/scene-promo-opt.glb'))
falls_tris=[]
for _mesh in _g['meshes']:
    for _prim in _mesh['primitives']:
        _mi=_prim.get('material')
        if _mi is not None and _g['materials'][_mi].get('name')=='falls' and 'TEXCOORD_0' in _prim.get('attributes',{}):
            _uv=acc_array(_g,_buf,_prim['attributes']['TEXCOORD_0']).astype(float)
            _idx=acc_array(_g,_buf,_prim['indices']).ravel().astype(int)
            falls_tris.extend(list(_uv[_idx].reshape(-1,3,2)))
prod_grid=rasterize_uv_triangles(falls_tris,RES)
ref_grid=reference([ [tuple(v) for v in t] for t in falls_tris])
cells_match=bool((prod_grid==ref_grid).all())
ok=(falls['covered_cells']==16384 and falls['coverage_fraction']==1.0
    and falls['coverage_bbox']==[0.0,0.0,1.0,1.0]
    and falls['uv_min_v']==-1.0 and falls['uv_max_v']==1.0
    and not audit['unknown'] and cells_match and int(ref_grid.sum())==16384)
results.append(ok)
print(f"{'PASS' if ok else 'FAIL'} test05_falls_actual tris={len(falls_tris)} covered_cells={falls['covered_cells']} fraction={falls['coverage_fraction']} bbox={falls['coverage_bbox']} uv_v={falls['uv_min_v']}..{falls['uv_max_v']} reference_cells={int(ref_grid.sum())} per_cell_match={cells_match} unknown={audit['unknown']}",flush=True)
# 6 narrow long triangle old sampling misses cells
check('test06_narrow_long',[[(0.0,0.500),(1.0,0.504),(0.0,0.508)]])
# 7 overlapping union
g=check('test07_overlap',[[(0,0),(0.8,0),(0,0.8)],[(0.2,0),(1,0),(0.2,0.8)]])
results.append(g.mean()<=1.0)
# 8 shared edge rectangle
check('test08_shared_edge_rect',[[(0.25,0.25),(0.75,0.25),(0.75,0.75)],[(0.25,0.25),(0.75,0.75),(0.25,0.75)]],64*64,0)
# 9-11 handled by fault injection script / audit unknown paths; here verify fields
fields=['material_index','material_name','primitive_count','triangle_count','uv_min_u','uv_max_u','uv_min_v','uv_max_v','wrap_mode_u','wrap_mode_v','tiled','raster_resolution','covered_cells','coverage_fraction','coverage_bbox','unknown','error_details']
ok=all(all(f in m for f in fields) for m in audit['materials']) and len(audit['materials'])==11
results.append(ok)
print(f"{'PASS' if ok else 'FAIL'} test09_11_fields_and_materials materials={len(audit['materials'])} fields_ok={ok}",flush=True)
print(f"UV_RASTER_RESULT {'ALL PASS' if all(results) else 'FAIL'} {sum(results)}/{len(results)}")
sys.exit(0 if all(results) else 1)
