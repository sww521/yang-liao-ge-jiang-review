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

# CLOSE-009 reference fail-closed negative tests
def _crate_prim(g):
    for mi,mesh in enumerate(g['meshes']):
        for pi,prim in enumerate(mesh['primitives']):
            if prim.get('material')==10:
                return mi,pi,prim
def m_sampler_neg(g,buf):
    g['textures'][0]['sampler']=-1; return 'textures[0].sampler=-1'
def m_sampler_oob(g,buf):
    g['textures'][0]['sampler']=999; return 'textures[0].sampler=999'
def m_texture_neg(g,buf):
    g['materials'][10]['pbrMetallicRoughness']['baseColorTexture']['index']=-1; return 'crate baseColorTexture index=-1'
def m_image_neg(g,buf):
    g['textures'][0]['source']=-1; return 'textures[0].source=-1'
def m_material_neg(g,buf):
    mi,pi,prim=_crate_prim(g); prim['material']=-1; return f'mesh{mi} prim{pi} material=-1'
def m_clamp(g,buf):
    g['samplers'][0]['wrapS']=33071; return 'sampler0 wrapS=33071 clamp'
def m_mirrored(g,buf):
    g['samplers'][0]['wrapT']=33648; return 'sampler0 wrapT=33648 mirrored'
def m_mode(g,buf):
    mi,pi,prim=_crate_prim(g); prim['mode']=5; return f'mesh{mi} prim{pi} mode=5 strip'
def m_index_mod3(g,buf):
    mi,pi,prim=_crate_prim(g); g['accessors'][prim['indices']]['count']-=1
    return f'mesh{mi} prim{pi} index count -1 not divisible by 3'
for _name,_mut in [('sampler-neg',m_sampler_neg),('sampler-oob',m_sampler_oob),
                   ('texture-neg',m_texture_neg),('image-neg',m_image_neg),
                   ('material-neg',m_material_neg),('clamp-wrap',m_clamp),
                   ('mirrored-wrap',m_mirrored),('non-triangle-mode',m_mode),
                   ('index-mod3',m_index_mod3)]:
    run_case(_name,_mut,'unknown')

# CLOSE-009 real tiling-branch fault injection in isolated copy
import shutil
def tiling_fault():
    src_dir=os.path.dirname(os.path.abspath(__file__))
    with tempfile.TemporaryDirectory() as td:
        for f in os.listdir(src_dir):
            if f.endswith('.py'):
                shutil.copy(os.path.join(src_dir,f),os.path.join(td,f))
        target=os.path.join(td,'audit_sheep_provenance.py')
        orig=open(target).read()
        orig_hash=hashlib.sha256(orig.encode()).hexdigest()
        broken=orig.replace("for ti in range(lo[0], hi[0] + 1):",
                            "tri = tri % 1.0\n        lo = np.floor(tri.min(0)).astype(int)\n        hi = np.floor(tri.max(0)).astype(int)\n        for ti in range(lo[0], hi[0] + 1):",1)
        assert broken!=orig
        open(target,'w').write(broken)
        broken_hash=hashlib.sha256(broken.encode()).hexdigest()
        runner=os.path.join(td,'run_broken.py')
        open(runner,'w').write(
            "import sys, numpy as np\n"
            "sys.path.insert(0, %r)\n"
            "from audit_sheep_provenance import rasterize_uv_triangles\n"
            "tri=np.array([(0.9,0.2),(1.1,0.2),(1.0,0.8)])\n"
            "g=rasterize_uv_triangles([tri])\n"
            "left=bool(g[:,:13].any()); right=bool(g[:,115:].any()); mid=bool(g[:,40:88].any())\n"
            "print('broken cross-U left',left,'right',right,'middle',mid,'cells',int(g.sum()))\n"
            "sys.exit(0 if (left and right and not mid) else 1)\n" % td)
        r=subprocess.run([sys.executable,runner],capture_output=True,text=True)
        detected = r.returncode!=0
        log=(f"case=break-tiling-real\norig_source_sha256={orig_hash}\nbroken_source_sha256={broken_hash}\n"
             f"command={sys.executable} run_broken.py (isolated copy, per-vertex modulo injected)\n"
             f"stdout={r.stdout.strip()}\nstderr={r.stderr.strip()[-300:]}\nexit={r.returncode}\ndetected={detected}\n")
        open(os.path.join(LOGDIR,'uv-fault-break-tiling.log'),'w').write(log)
        print(f"{'PASS' if detected else 'FAIL'} uv_fault_break-tiling-real exit={r.returncode} {r.stdout.strip()}",flush=True)
        return detected
results.append(tiling_fault())

# recovery: original still clean
audit=uv_coverage_audit(SRC); ok=not audit['unknown']
results.append(ok); print(f"{'PASS' if ok else 'FAIL'} uv_fault_recovery_original unknown={audit['unknown']}",flush=True)
print(f"UV_FAULT_RESULT {'ALL PASS' if all(results) else 'FAIL'} {sum(results)}/{len(results)}")
sys.exit(0 if all(results) else 1)
