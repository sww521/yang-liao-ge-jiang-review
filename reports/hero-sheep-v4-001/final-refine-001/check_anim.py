import struct, json, math
import numpy as np

d = open('/home/hatch/workspace/yang-v4-pack2/final-refine-001/sheep-v4-final.glb','rb').read()
ln = struct.unpack('<I', d[12:16])[0]
g = json.loads(d[20:20+ln])
off = 20+ln
bln = struct.unpack('<I', d[off:off+4])[0]
buf = d[off+8:off+8+bln]

DT = {5120:'i1',5121:'u1',5122:'i2',5123:'u2',5125:'u4',5126:'f4'}
NC = {'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def acc(i):
    a = g['accessors'][i]; bv = g['bufferViews'][a['bufferView']]
    dt = np.dtype(DT[a['componentType']]); n = NC[a['type']]
    start = bv.get('byteOffset',0) + a.get('byteOffset',0)
    arr = np.frombuffer(buf, dtype=dt, count=a['count']*n, offset=start)
    return arr.reshape(a['count'], n).astype(np.float64) if dt.kind=='f' else arr.reshape(a['count'], n)

nodes = g['nodes']
parent = {}
for i,n in enumerate(nodes):
    for c in n.get('children',[]): parent[c]=i

def quat_mat(q):
    x,y,z,w = q
    return np.array([
        [1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)],
        [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)],
        [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]])

def local_mat(i, anim=None, t=0.0):
    n = nodes[i]
    T = np.array(n.get('translation',[0,0,0]),dtype=float)
    R = np.array(n.get('rotation',[0,0,0,1]),dtype=float)
    S = np.array(n.get('scale',[1,1,1]),dtype=float)
    if anim:
        for ch in anim['channels']:
            if ch['target']['node'] != i: continue
            s = anim['samplers'][ch['sampler']]
            times = acc(s['input']).flatten(); vals = acc(s['output'])
            if t <= times[0]: v = vals[0]
            elif t >= times[-1]: v = vals[-1]
            else:
                k = np.searchsorted(times, t)-1
                f = (t-times[k])/(times[k+1]-times[k])
                if ch['target']['path']=='rotation':
                    a,b = vals[k], vals[k+1]
                    if np.dot(a,b) < 0: b = -b
                    v = a*(1-f)+b*f; v = v/np.linalg.norm(v)
                else:
                    v = vals[k]*(1-f)+vals[k+1]*f
            if ch['target']['path']=='translation': T = v
            elif ch['target']['path']=='rotation': R = v
            elif ch['target']['path']=='scale': S = v
    M = np.eye(4); M[:3,:3] = quat_mat(R) @ np.diag(S); M[:3,3] = T
    return M

def world_mats(anim=None, t=0.0):
    W = {}
    def calc(i):
        if i in W: return W[i]
        M = local_mat(i, anim, t)
        if i in parent: M = calc(parent[i]) @ M
        W[i] = M; return M
    for i in range(len(nodes)): calc(i)
    return W

skin = g['skins'][0]; joints = skin['joints']
ibm_raw = acc(skin['inverseBindMatrices'])  # column-major
IBMs = [ibm_raw[k].reshape(4,4).T for k in range(len(joints))]

prim = g['meshes'][1]['primitives'][0]['attributes']
pos = acc(prim['POSITION']); jts = acc(prim['JOINTS_0']).astype(int); wts = acc(prim['WEIGHTS_0'])
print(f"Mesh_0 顶点 {len(pos)} 权重和范围 {wts.sum(1).min():.4f}..{wts.sum(1).max():.4f} 关节索引最大 {jts.max()} (joints数 {len(joints)})")

def skinned(anim=None, t=0.0):
    W = world_mats(anim, t)
    JM = [W[joints[k]] @ IBMs[k] for k in range(len(joints))]
    out = np.zeros_like(pos)
    ph = np.hstack([pos, np.ones((len(pos),1))])
    for c in range(4):
        M = np.array([JM[j] for j in jts[:,c]])          # N x4x4
        out += wts[:,c:c+1] * np.einsum('nij,nj->ni', M, ph)[:, :3]
    return out

bind = skinned()
err = np.linalg.norm(bind-pos, axis=1)
print(f"绑定姿势自检: 蒙皮后与原始顶点最大偏差 {err.max():.6f} 米, 平均 {err.mean():.6f} (应接近0)")

for anim in g['animations']:
    dur = max(acc(s['input']).max() for s in anim['samplers'])
    fps = 60; frames = int(dur*fps)+1
    prev = None; maxjump = 0; maxdisp = 0; worst = None
    first = None
    for f in range(frames):
        t = dur*f/(frames-1)
        cur = skinned(anim, t)
        if first is None: first = cur
        maxdisp = max(maxdisp, np.linalg.norm(cur-first,axis=1).max())
        if prev is not None:
            dj = np.linalg.norm(cur-prev,axis=1).max()
            if dj > maxjump: maxjump, worst = dj, t
        prev = cur
    # loop seam: last vs first
    seam = np.linalg.norm(prev-first,axis=1).max()
    print(f"{anim['name']}: 时长{dur:.2f}s 逐帧最大位移 {maxjump*100:.2f}cm/帧(最差时刻{worst}s) "
          f"全程最大活动 {maxdisp*100:.1f}cm 循环接缝跳变 {seam*100:.2f}cm")
