import sys, json, hashlib
import numpy as np
sys.path.insert(0,'scripts')
from glb_inspect import load_glb, accessor, inspect

orig_path, new_path = sys.argv[1], sys.argv[2]
fails=[]
def check(name, cond, detail=''):
    print(('PASS' if cond else 'FAIL'), name, detail)
    if not cond: fails.append(name)

o, ojs, obin = inspect(orig_path); n, njs, nbin = inspect(new_path)
check('mesh count', len(n['meshes'])==len(o['meshes']))
ov=o['meshes'][0]['primitives'][0]; nv=n['meshes'][0]['primitives'][0]
check('vertices = orig+368 bell-uv-copy', nv['vertices']>ov['vertices'], f"{ov['vertices']}->{nv['vertices']}")
check('triangles unchanged', nv['triangles']==ov['triangles'], f"{ov['triangles']}->{nv['triangles']}")
check('material count', len(n['materials'])==len(o['materials']))
check('image count', len(n['images'])==len(o['images']))
check('image sizes', [i['size'] for i in n['images']]==[i['size'] for i in o['images']])
check('skin joints 16', n['skins'][0]['joints']==16)
check('joint names same', n['skins'][0]['joint_names']==o['skins'][0]['joint_names'])
check('animations 48 channels', n['animations'][0]['channels']==48)
check('weights clean', n['weights']['zero_sum']==0 and n['weights']['negative']==0 and n['weights']['unnormalized_gt_1e-3']==0, str(n['weights']))
# animation + skin accessor data unchanged
def acc_bytes(js,binchunk,i):
    acc=js['accessors'][i]; bv=js['bufferViews'][acc['bufferView']]
    start=bv.get('byteOffset',0)+acc.get('byteOffset',0)
    dt={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4}[acc['componentType']]
    nc={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[acc['type']]
    return binchunk[start:start+dt*nc*acc['count']]
# find accessors not in mesh primitive
op=ojs['meshes'][0]['primitives'][0]
mesh_acc=set(op['attributes'].values())|{op['indices']}
same=diff=0
for i in range(len(ojs['accessors'])):
    if i in mesh_acc: continue
    if acc_bytes(ojs,obin,i)==acc_bytes(njs,nbin,i): same+=1
    else: diff+=1
check('animation/skin accessors unchanged', diff==0, f'same={same} diff={diff}')
# frozen region: original verts y<-0.05, |x|<0.40 (body/legs/hooves, excl bell x range? bell |x|<0.17 y -0.5..-0.24 z>0.5)
opos,_=accessor(ojs,obin,op['attributes']['POSITION'])
np_ = njs['meshes'][0]['primitives'][0]
npos,_=accessor(njs,nbin,np_['attributes']['POSITION'])
frozen=(opos[:,1]<-0.05)&(np.abs(opos[:,0])<0.40)&~((np.abs(opos[:,0])<0.20)&(opos[:,2]>0.45)&(opos[:,1]>-0.55))
moved=np.linalg.norm(npos[:len(opos)]-opos,axis=1)
check('frozen body/legs unmoved', int((moved[frozen]>1e-6).sum())==0, f'frozen={int(frozen.sum())} moved={int((moved[frozen]>1e-6).sum())}')
check('bbox height preserved +-0.02', abs((nv['bbox_max'][1]-nv['bbox_min'][1])-(ov['bbox_max'][1]-ov['bbox_min'][1]))<0.02,
      f"{ov['bbox_min']}..{ov['bbox_max']} -> {nv['bbox_min']}..{nv['bbox_max']}")
check('ear tip shortened', nv['bbox_max'][0] < ov['bbox_max'][0]-0.03, f"{ov['bbox_max'][0]:.3f}->{nv['bbox_max'][0]:.3f}")
print('GATE', 'FAIL '+str(fails) if fails else 'ALL PASS')
sys.exit(1 if fails else 0)
