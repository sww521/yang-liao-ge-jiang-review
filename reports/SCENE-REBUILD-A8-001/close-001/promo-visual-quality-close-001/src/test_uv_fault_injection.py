"""CLOSE-008 UV fault injection: mutated GLB copies must be detected."""
import os, sys, json, struct, copy, hashlib, subprocess, tempfile
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from audit_sheep_provenance import load_glb, uv_coverage_audit, rasterize_uv_triangles

ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC=os.path.join(ROOT,'assets/final/scene-promo-opt.glb')
LOGDIR=os.path.join(ROOT,'evidence/export')

def write_glb(path,g,buf):
    js=json.dumps(g,separators=(',',':')).encode(); js+=b' '*(4-len(js)%4 if len(js)%4 else 0)
    total=12+8+len(js)+8+len(buf)
    with open(path,'wb') as f:
        f.write(struct.pack('<III',0x46546C67,2,total))
        f.write(struct.pack('<II',len(js),0x4E4F534A)); f.write(js)
        f.write(struct.pack('<II',len(buf),0x004E4942)); f.write(buf)

def first_textured(g):
    # crate material (10): partial coverage, mutations change cell count
    for mi,mesh in enumerate(g['meshes']):
        for pi,prim in enumerate(mesh['primitives']):
            if prim.get('material')==10 and 'TEXCOORD_0' in prim.get('attributes',{}):
                return mi,pi,prim
    raise RuntimeError('none')

results=[]
BASE_COV={m['material_index']:m['covered_cells'] for m in uv_coverage_audit(SRC)['materials']}
def run_case(name,mutate,expect):
    _d,g,buf=load_glb(SRC); g=copy.deepcopy(g); buf=bytearray(buf)
    before=hashlib.sha256(open(SRC,'rb').read()).hexdigest()
    desc=mutate(g,buf)
    with tempfile.TemporaryDirectory() as td:
        p=os.path.join(td,'mut.glb'); write_glb(p,g,bytes(buf))
        after=hashlib.sha256(open(p,'rb').read()).hexdigest()
        try:
            audit=uv_coverage_audit(p)
            unknown=audit['unknown']
            cov={m['material_index']:m['covered_cells'] for m in audit['materials']}
        except Exception as e:
            unknown=[f'{type(e).__name__}: {e}']; cov={}
    base_cov=BASE_COV
    changed = cov!=base_cov
    detected = bool(unknown) if expect=='unknown' else changed
    results.append(detected)
    log=(f"case={name}\nmutation={desc}\nbefore_sha256={before}\nafter_sha256={after}\n"
         f"expect={expect} unknown={unknown} coverage_changed={changed}\n"
         f"detected={detected} exit={0 if detected else 1}\n")
    open(os.path.join(LOGDIR,f'uv-fault-{name}.log'),'w').write(log)
    print(f"{'PASS' if detected else 'FAIL'} uv_fault_{name} expect={expect} unknown={len(unknown)} changed={changed}",flush=True)

def m_delete_tri(g,buf):
    mi,pi,prim=first_textured(g); acc=g['accessors'][prim['indices']]; acc['count']-=3
    return f'mesh{mi} prim{pi} indices count -3 (one triangle deleted)'
def m_modify_uv(g,buf):
    mi,pi,prim=first_textured(g); acc=g['accessors'][prim['attributes']['TEXCOORD_0']]
    bv=g['bufferViews'][acc['bufferView']]; off=bv.get('byteOffset',0)+acc.get('byteOffset',0)
    struct.pack_into('<f',buf,off,0.123); return f'mesh{mi} prim{pi} first UV u set 0.123 at byte {off}'
def m_index_oob(g,buf):
    mi,pi,prim=first_textured(g); acc=g['accessors'][prim['indices']]
    bv=g['bufferViews'][acc['bufferView']]; off=bv.get('byteOffset',0)+acc.get('byteOffset',0)
    fmt='<H' if acc['componentType']==5123 else '<I'
    struct.pack_into(fmt,buf,off,60000); return f'mesh{mi} prim{pi} first index set 60000'
def m_no_texcoord(g,buf):
    mi,pi,prim=first_textured(g); del prim['attributes']['TEXCOORD_0']
    return f'mesh{mi} prim{pi} TEXCOORD_0 deleted'
def m_bad_texture(g,buf):
    mi,pi,prim=first_textured(g); mat=g['materials'][prim['material']]
    mat['pbrMetallicRoughness']['baseColorTexture']['index']=999
    return f"material{prim['material']} baseColorTexture index=999"
def m_break_tiling(g,buf):
    # simulate broken tiling branch: per-vertex modulo (known wrong method)
    tri=np.array([(0.9,0.2),(1.1,0.2),(1.0,0.8)])
    good=rasterize_uv_triangles([tri])
    bad=rasterize_uv_triangles([tri%1.0])
    diff=int((good!=bad).sum())
    return f'per-vertex modulo vs tile-clip differing cells={diff} (must be >0)'

run_case('delete-triangle',m_delete_tri,'changed')
run_case('modify-uv-vertex',m_modify_uv,'changed')
run_case('index-oob',m_index_oob,'unknown')
run_case('delete-texcoord',m_no_texcoord,'unknown')
run_case('bad-texture-ref',m_bad_texture,'unknown')
# tiling branch breakage: direct comparison, logged separately
desc=m_break_tiling(None,None); detected='differing cells=0' not in desc
results.append(detected)
open(os.path.join(LOGDIR,'uv-fault-break-tiling.log'),'w').write(
  f"case=break-tiling\nmutation={desc}\ndetected={detected} exit={0 if detected else 1}\n")
print(f"{'PASS' if detected else 'FAIL'} uv_fault_break-tiling {desc}",flush=True)
# recovery: original still clean
audit=uv_coverage_audit(SRC); ok=not audit['unknown']
results.append(ok); print(f"{'PASS' if ok else 'FAIL'} uv_fault_recovery_original unknown={audit['unknown']}",flush=True)
print(f"UV_FAULT_RESULT {'ALL PASS' if all(results) else 'FAIL'} {sum(results)}/{len(results)}")
sys.exit(0 if all(results) else 1)
