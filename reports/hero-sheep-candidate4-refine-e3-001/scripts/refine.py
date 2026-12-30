"""Candidate4 five-item refine: geometry deformation + texture eye shrink + bell cap.
Reads source-original GLB, writes work-refine GLB. Skin/animation accessors untouched
except appended vertices (bell cap) copying nearest bell weights.
Params in PARAMS, recorded to evidence/logs/refine-params.json
"""
import sys, json, struct, hashlib, pathlib, io
import numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, 'scripts')
from glb_inspect import load_glb, accessor

PARAMS = {
 'horn_scale': 0.90, 'horn_falloff_dist': 0.14,
 'ear_shorten': 0.17, 'ear_root_x': 0.42,
 'bell_widen_x': 0.16, 'bell_widen_z': 0.06, 'bell_cap_y': -0.452,
 'eye_shrink': 0.90,
 'wool_smooth_iters': 20, 'wool_smooth_lambda': 0.34, 'wool_inflate': 0.004,
 'curl_amp1': 0.0110, 'curl_amp2': 0.0035,
}
SRC = 'assets/source-original/sheep-trio-runtime.glb'
OUT = 'assets/work-refine/sheep-candidate4-refine-v13.glb'
pathlib.Path('assets/work-refine').mkdir(parents=True, exist_ok=True)

data, js, binchunk = load_glb(SRC)
p = js['meshes'][0]['primitives'][0]
pos,_ = accessor(js, binchunk, p['attributes']['POSITION']); pos = pos.astype(np.float64)
nrm,_ = accessor(js, binchunk, p['attributes']['NORMAL']); nrm = nrm.astype(np.float64)
uv,_ = accessor(js, binchunk, p['attributes']['TEXCOORD_0']); uv = uv.astype(np.float64)
joints,_ = accessor(js, binchunk, p['attributes']['JOINTS_0'])
weights,_ = accessor(js, binchunk, p['attributes']['WEIGHTS_0'])
idx,_ = accessor(js, binchunk, p['indices']); faces = idx.reshape(-1,3).astype(np.int64)
orig_pos = pos.copy()
tex_img = Image.open('assets/source-original/trio-baked-2048.png').convert('RGB')
tex = np.asarray(tex_img).astype(float)/255
H,W,_ = tex.shape
col_full = tex[(np.clip(uv[:,1],0,.9999)*H).astype(int), (np.clip(uv[:,0],0,.9999)*W).astype(int)]
# weld duplicate positions: deform unique verts so seams never tear
full_pos, full_uv, full_joints, full_weights, full_faces, full_nrm = pos.copy(), uv.copy(), joints.copy(), weights.copy(), faces.copy(), nrm.copy()
uniq, inv = np.unique(np.round(pos,5), axis=0, return_inverse=True)
upos = np.zeros((len(uniq),3)); np.add.at(upos, inv, pos); upos/=np.bincount(inv)[:,None]
ucol = np.zeros((len(uniq),3)); np.add.at(ucol, inv, col_full); ucol/=np.bincount(inv)[:,None]
pos, col, faces = upos.copy(), ucol, inv[faces]
orig_upos = pos.copy()
x,y,z = pos[:,0],pos[:,1],pos[:,2]
r,g,b = col[:,0],col[:,1],col[:,2]

# adjacency
adj = [set() for _ in range(len(pos))]
for f in faces:
    for a,bb in [(f[0],f[1]),(f[1],f[2]),(f[2],f[0])]:
        adj[a].add(bb); adj[bb].add(a)

def smoothstep(t): t=np.clip(t,0,1); return t*t*(3-2*t)
def mask_weight(mask, dist):
    """weight 0 at mask boundary -> 1 deep inside, by BFS graph distance (approx euclid via edge len)"""
    from collections import deque
    d = np.full(len(pos), 1e9); dq = deque()
    for v in np.nonzero(mask)[0]:
        if any(not mask[u] for u in adj[v]):
            d[v]=0; dq.append(v)
    while dq:
        v=dq.popleft()
        for u in adj[v]:
            if mask[u]:
                nd = d[v] + np.linalg.norm(pos[v]-pos[u])
                if nd < d[u]-1e-9: d[u]=nd; dq.append(u)
    w = np.where(mask, smoothstep(d/dist), 0.0)
    return w

report = {}

# ---- 3. horns shrink ----
horn = (r>0.35)&(r<0.75)&(g>0.15)&(g<0.55)&(b<0.4)&(y>0.25)&(np.abs(x)>0.28)
hw = mask_weight(horn, PARAMS['horn_falloff_dist'])
for side in [1,-1]:
    m = horn & (np.sign(x)==side)
    root_pts = pos[m & (np.abs(x)<0.42)]
    anchor = root_pts.mean(0) if len(root_pts) else pos[m].mean(0)
    f = 1 - (1-PARAMS['horn_scale'])*hw
    pos[m] = anchor + (pos[m]-anchor)*f[m][:,None]
    report[f'horn_anchor_{side}'] = anchor.tolist()
report['horn_verts'] = int(horn.sum())

# ---- 4. ears shorten ----
ear_region = (np.abs(x)>PARAMS['ear_root_x'])&(y>-0.05)&(y<0.40)&(z>-0.38)&(z<0.52)&(r>0.72)&~((z>0.38)&(y>0.32))
ew = smoothstep((np.abs(x)-PARAMS['ear_root_x'])/0.20) * ear_region
ax = np.abs(pos[:,0])
new_ax = ax - ew*PARAMS['ear_shorten']*(ax-PARAMS['ear_root_x'])
pos[:,0] = np.sign(pos[:,0])*new_ax
report['ear_verts'] = int(ear_region.sum()); report['ear_tip_before']=float(ax[ear_region].max()); report['ear_tip_after']=float(np.abs(pos[ear_region,0]).max())

# ---- 5. bell widen ----
bell = (r>0.72)&(g>0.42)&(g<0.88)&(b<0.42)&(np.abs(x)<0.25)&(y<0.05)&(z>0.3)
bw = mask_weight(bell, 0.08)
cx, cz = -0.035, 0.66
pos[bell,0] = cx + (pos[bell,0]-cx)*(1+PARAMS['bell_widen_x']*bw[bell])
pos[bell,2] = cz + (pos[bell,2]-cz)*(1+PARAMS['bell_widen_z']*bw[bell])
# bell profile: taper top, flare rim (reference bell shape)
by = pos[bell,1]
prof = np.interp(by, [-0.55,-0.48,-0.38,-0.28,-0.18], [1.02,1.14,1.0,0.9,0.8])
pos[bell,0] = cx + (pos[bell,0]-cx)*prof
pos[bell,2] = cz + (pos[bell,2]-cz)*np.sqrt(prof)
report['bell_verts']=int(bell.sum())
report['bell_x_before']=[float(x[bell].min()),float(x[bell].max())]
report['bell_x_after']=[float(pos[bell,0].min()),float(pos[bell,0].max())]

# ---- 2. head wool: smooth + curl displacement ----
brown = (r>0.3)&(r<0.78)&(g<0.58)&(b<0.42)
face_skin = (z>0.42)&(y<0.58)&(r>0.85)&(g>0.62)
wool_region = (y>0.38)&(z>-0.42)&(~brown)&(~face_skin)&(np.abs(x)<0.52)
ww = smoothstep((y-0.38)/0.16) * wool_region
# forehead transition band gets partial weight via ww ramp already
edges = np.vstack([faces[:,[0,1]],faces[:,[1,2]],faces[:,[2,0]]])
edges = np.vstack([edges, edges[:,::-1]])
for it in range(PARAMS['wool_smooth_iters']):
    lap = np.zeros_like(pos); cnt = np.zeros(len(pos))
    np.add.at(lap, edges[:,0], pos[edges[:,1]]); np.add.at(cnt, edges[:,0], 1)
    avg = lap/np.maximum(cnt,1)[:,None]
    pos += (avg-pos)*(PARAMS['wool_smooth_lambda']*ww)[:,None]
# recompute normals for displacement direction
def compute_normals(pos, faces):
    n = np.zeros_like(pos)
    tri = pos[faces]
    fn = np.cross(tri[:,1]-tri[:,0], tri[:,2]-tri[:,0])
    for i in range(3): np.add.at(n, faces[:,i], fn)
    ln = np.linalg.norm(n,axis=1,keepdims=True); ln[ln==0]=1
    return n/ln
n1 = compute_normals(pos, faces)
px,py,pz = orig_upos[:,0],orig_upos[:,1],orig_upos[:,2]
curl = (PARAMS['curl_amp1']*np.sin(37*px+15*np.sin(27*py+9*pz))*np.sin(33*pz+13*np.sin(29*px))
        + PARAMS['curl_amp2']*np.sin(73*px+41*py)*np.sin(67*pz-37*px))
pos += n1*((curl+PARAMS['wool_inflate'])*ww)[:,None]
report['wool_verts']=int(wool_region.sum())

# ---- 5b. bell UV remap: bake-miss white spots repaired at source ----
# bell faces on full mesh: geometric box + gold/white sampled color (excl cream wool)
fc_full = full_pos[full_faces].mean(1)
fcol = col_full[full_faces].mean(1)
bell_faces_mask = (np.abs(fc_full[:,0]+0.035)<0.17)&(fc_full[:,1]>-0.55)&(fc_full[:,1]<-0.20)&(fc_full[:,2]>0.55)&(((fc_full[:,0]+0.035)/0.155)**2+((fc_full[:,2]-0.66)/0.13)**2<1.0)&(((fcol[:,0]>0.68)&(fcol[:,1]>0.38)&(fcol[:,2]<0.5))|(fcol[:,2]>0.9))
bell_face_idx = np.nonzero(bell_faces_mask)[0]
report['bell_faces_remapped']=int(len(bell_face_idx))
# duplicate vertices for bell faces with clean gold-patch UVs
src_verts = full_faces[bell_face_idx].ravel()
uniq_src, remap = np.unique(src_verts, return_inverse=True)
deformed_full = pos[inv]
cap_pos = deformed_full[uniq_src]
cap_uv = np.column_stack([
    (965 + np.clip((cap_pos[:,0]+0.17)/0.34,0,1)*90)/2048,
    (1935 + np.clip((cap_pos[:,1]+0.55)/0.37,0,1)*80)/2048])
cap_joints = full_joints[uniq_src]; cap_weights = full_weights[uniq_src]
base = len(full_pos)
cap_faces = (base + remap).reshape(-1,3)
upos_new = pos.copy()
pos = np.vstack([upos_new[inv], cap_pos]); uv = np.vstack([full_uv, cap_uv])
joints = np.vstack([full_joints, cap_joints]); weights = np.vstack([full_weights, cap_weights])
faces = full_faces.copy(); faces[bell_face_idx] = cap_faces
report['cap_verts']=int(len(cap_pos)); report['cap_faces']=int(len(cap_faces))

nrm_new = compute_normals(pos, faces)
# keep original normals where untouched (diff < 1e-6) to avoid shading change elsewhere
untouched = np.linalg.norm(pos[:len(orig_pos)]-orig_pos,axis=1) < 1e-7
nrm_out = nrm_new.copy(); nrm_out[:len(orig_pos)][untouched] = full_nrm[untouched]
nrm_out[len(orig_pos):] = full_nrm[uniq_src]
report['moved_verts']=int((~untouched).sum())
report['max_move']=float(np.linalg.norm(pos[:len(orig_pos)]-orig_pos,axis=1).max())
frozen = (orig_pos[:,1] < 0.0) & ~bell[inv]
report['frozen_below0_moved']=int((np.linalg.norm(pos[:len(orig_pos)]-orig_pos,axis=1)[frozen]>1e-7).sum())

# ---- 1. eyes shrink in texture ----
tex2 = tex.copy()
box = np.zeros((H,W),bool); box[int(0.34*H):int(0.68*H), int(0.76*W):int(0.96*W)] = True
white = box & (tex[:,:,0]>0.90)&(tex[:,:,1]>0.90)&(tex[:,:,2]>0.90)
lab,n = ndimage.label(white)
eyes=[]
for i in range(1,n+1):
    m=lab==i
    if m.sum()<500: continue
    ys,xs=np.nonzero(m); eyes.append((xs.mean(),ys.mean(),m))
print('eyes found',[(round(e[0]),round(e[1]),int(e[2].sum())) for e in eyes])
assert len(eyes)==2, 'eye detection failed'
for cx_e, cy_e, wm in eyes:
    # eye layer = sclera + pupil dark inside dilated white, excluding brow (dark above in island coords handled by distance)
    dil = ndimage.binary_dilation(wm, iterations=10)
    dark = (tex.max(2)<0.55)
    layer_mask = wm | (dark & dil)
    # remove brow: brow is elongated dark strip on one side; keep dark only within 55px of white centroid axis region
    yy,xx = np.mgrid[0:H,0:W]
    dist_c = np.hypot(xx-cx_e, yy-cy_e)
    layer_mask &= dist_c < 82
    layer_mask = ndimage.binary_fill_holes(layer_mask)
    # base inpaint: diffusion fill of layer area from surrounding skin
    fill = ndimage.binary_dilation(layer_mask, iterations=4)
    ys_,xs_ = np.nonzero(fill)
    cy0,cy1,cx0,cx1 = ys_.min()-30,ys_.max()+30,xs_.min()-30,xs_.max()+30
    work = tex2.copy()
    crop = work[cy0:cy1,cx0:cx1].copy(); fmask = fill[cy0:cy1,cx0:cx1]
    for _ in range(80):
        blur = ndimage.uniform_filter(crop, size=(9,9,1))
        crop[fmask] = blur[fmask]
    work[cy0:cy1,cx0:cx1] = crop
    # composite scaled eye layer
    s = PARAMS['eye_shrink']
    # for each output pixel near center, source = c + (p-c)/s ; alpha from layer_mask sampled same way
    R = 120
    x0,x1=int(cx_e-R),int(cx_e+R); y0,y1=int(cy_e-R),int(cy_e+R)
    yy2,xx2 = np.mgrid[y0:y1, x0:x1]
    sx = cx_e + (xx2-cx_e)/s; sy = cy_e + (yy2-cy_e)/s
    src = np.stack([ndimage.map_coordinates(tex[:,:,c], [sy,sx], order=1, mode='nearest') for c in range(3)],axis=2)
    alpha = ndimage.map_coordinates(layer_mask.astype(float), [sy,sx], order=1, mode='constant')
    alpha = np.clip(alpha*2.5,0,1)
    # only where scaled layer lands; elsewhere keep inpainted base inside fill, original outside
    region = tex2[y0:y1,x0:x1].copy()
    base_region = work[y0:y1,x0:x1]
    fill_region = fill[y0:y1,x0:x1]
    region[fill_region] = base_region[fill_region]
    region = region*(1-alpha[:,:,None]) + src*alpha[:,:,None]
    tex2[y0:y1,x0:x1] = region
    report.setdefault('eyes',[]).append({'center_px':[float(cx_e),float(cy_e)],'sclera_px':int(wm.sum()),'layer_px':int(layer_mask.sum())})

# restore brows exactly from original (eye shrink layer ate brow edges)
brow = box & (tex[:,:,0]>0.06)&(tex[:,:,0]<0.5)&(tex[:,:,1]<0.28)&(tex[:,:,0]>tex[:,:,1]*1.6)
near_eye = np.zeros((H,W),bool)
for cx_e, cy_e, wm in eyes:
    yy,xx = np.mgrid[0:H,0:W]
    near_eye |= np.hypot(xx-cx_e, yy-cy_e) < 140
brow &= near_eye
brow_dil = brow
tex2[brow_dil] = tex[brow_dil]
report['brow_restored_px'] = int(brow_dil.sum())

# despeckle: remove tiny isolated dark baked spots on light areas (forehead etc)
dark_spot = (tex2.max(2)<0.45)
lab_s,n_s = ndimage.label(dark_spot)
sizes = ndimage.sum(dark_spot, lab_s, range(1,n_s+1)) if n_s else []
small = np.isin(lab_s, [i+1 for i,sz in enumerate(sizes) if sz<140])
light_near = ndimage.uniform_filter(tex2.mean(2), size=15) > 0.72
speck = small & light_near
med = np.stack([ndimage.median_filter(tex2[:,:,c], size=9) for c in range(3)],axis=2)
tex2[speck] = med[speck]
report['despeckle_px'] = int(speck.sum())

# repaint bell gold patch clean (its own island area) with soft gradient
for yy in range(1925,2025):
    t=(yy-1925)/100
    tex2[yy,945:1075] = [1.0-0.08*t, 0.82-0.20*t, 0.07-0.04*t]
new_tex = Image.fromarray((np.clip(tex2,0,1)*255).astype(np.uint8))
tex_buf = io.BytesIO(); new_tex.save(tex_buf, format='PNG')
new_tex_bytes = tex_buf.getvalue()
new_tex.save('assets/work-refine/trio-baked-refine-2048.png')

# ---- rewrite GLB: repack buffer, replace POSITION/NORMAL/TEXCOORD/indices + baseColor image ----
# collect accessor raw data
def acc_raw(idx_):
    acc = js['accessors'][idx_]; bv = js['bufferViews'][acc['bufferView']]
    start = bv.get('byteOffset',0)+acc.get('byteOffset',0)
    dt = {5120:'i1',5121:'u1',5122:'i2',5123:'u2',5125:'u4',5126:'f4'}[acc['componentType']]
    ncomp = {'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[acc['type']]
    size = np.dtype(dt).itemsize*ncomp*acc['count']
    return binchunk[start:start+size]

new_arrays = {
 p['attributes']['POSITION']: pos.astype(np.float32).tobytes(),
 p['attributes']['NORMAL']: nrm_out.astype(np.float32).tobytes(),
 p['attributes']['TEXCOORD_0']: uv.astype(np.float32).tobytes(),
 p['attributes']['JOINTS_0']: joints.astype(np.uint8).tobytes(),
 p['attributes']['WEIGHTS_0']: weights.astype(np.float32).tobytes(),
 p['indices']: faces.astype(np.uint32).ravel().tobytes(),
}
# update accessor counts/min/max
for name, arr in [('POSITION',pos),('NORMAL',nrm_out),('TEXCOORD_0',uv)]:
    acc = js['accessors'][p['attributes'][name]]
    acc['count'] = len(arr)
    if name=='POSITION':
        acc['min']=arr.min(0).tolist(); acc['max']=arr.max(0).tolist()
js['accessors'][p['attributes']['JOINTS_0']]['count']=len(joints)
js['accessors'][p['attributes']['WEIGHTS_0']]['count']=len(weights)
js['accessors'][p['indices']]['count']=int(faces.size)
js['accessors'][p['indices']]['componentType']=5125

# images: replace baseColor (index in textures[1]?) find image used by baseColorTexture
base_tex_idx = js['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']
base_img_idx = js['textures'][base_tex_idx]['source']
# normal-map fine curl detail splatted at head-wool UVs
nrm_img = Image.open('assets/source-original/trio-baked-normal-1024.png').convert('RGB')
ntex = np.asarray(nrm_img).astype(float)/255
NH,NW,_ = ntex.shape
mask = np.zeros((NH,NW),float)
wool_full = np.nonzero(wool_region[inv])[0]
for v in wool_full:
    uu,vv = full_uv[v]; cxp,cyp = int(uu*NW),int(vv*NH)
    mask[max(0,cyp-5):cyp+6, max(0,cxp-5):cxp+6] = 1
mask = ndimage.gaussian_filter(mask, 3); mask = np.clip(mask*1.6,0,1)
rng = np.random.default_rng(7)
height = ndimage.gaussian_filter(rng.standard_normal((NH,NW)), 1.6)
height += 0.6*np.sin(np.arange(NW)[None,:]*0.55+3*np.sin(np.arange(NH)[:,None]*0.21))
gy,gx = np.gradient(height)
nvec = ntex*2-1
nvec[:,:,0] += gx*0.22*mask; nvec[:,:,1] += gy*0.22*mask
nvec /= np.linalg.norm(nvec,axis=2,keepdims=True)
ntex2 = np.clip(nvec*0.5+0.5,0,1)
ntex2[958:1016,474:536] = [0.5,0.5,1.0]
nbuf = io.BytesIO(); Image.fromarray((ntex2*255).astype(np.uint8)).save(nbuf,format='PNG')
normal_tex_bytes = nbuf.getvalue()
Image.fromarray((ntex2*255).astype(np.uint8)).save('assets/work-refine/trio-baked-normal-refine-1024.png')
report['normal_detail_mask_px']=int((mask>0.5).sum())

img_bytes = {}
for i,im in enumerate(js['images']):
    bv=js['bufferViews'][im['bufferView']]
    img_bytes[i]=binchunk[bv.get('byteOffset',0):bv.get('byteOffset',0)+bv['byteLength']]
img_bytes[base_img_idx]=new_tex_bytes
norm_tex_idx = js['materials'][0]['normalTexture']['index']
norm_img_idx = js['textures'][norm_tex_idx]['source']
img_bytes[norm_img_idx]=normal_tex_bytes

# repack: one bufferView per accessor + per image, 4-byte align
out_bin = bytearray(); new_views=[]
def add_view(raw, target=None):
    while len(out_bin)%4: out_bin.append(0)
    off=len(out_bin); out_bin.extend(raw)
    v={'buffer':0,'byteOffset':off,'byteLength':len(raw)}
    if target: v['target']=target
    new_views.append(v); return len(new_views)-1

for i,acc in enumerate(js['accessors']):
    raw = new_arrays.get(i, acc_raw(i))
    old_bv = js['bufferViews'][acc['bufferView']]
    acc['bufferView'] = add_view(raw, old_bv.get('target'))
    acc.pop('byteOffset',None)
for i,im in enumerate(js['images']):
    im['bufferView'] = add_view(img_bytes[i])
js['bufferViews']=new_views
js['buffers']=[{'byteLength':len(out_bin)}]
js_bytes = json.dumps(js,separators=(',',':')).encode()
while len(js_bytes)%4: js_bytes+=b' '
while len(out_bin)%4: out_bin.append(0)
glb = struct.pack('<III',0x46546C67,2,12+8+len(js_bytes)+8+len(out_bin))
glb += struct.pack('<II',len(js_bytes),0x4E4F534A)+js_bytes
glb += struct.pack('<II',len(out_bin),0x004E4942)+bytes(out_bin)
pathlib.Path(OUT).write_bytes(glb)
report['out']=OUT; report['out_bytes']=len(glb); report['out_sha256']=hashlib.sha256(glb).hexdigest()
report['params']=PARAMS
pathlib.Path('evidence/logs/refine-params.json').write_text(json.dumps(report,ensure_ascii=False,indent=1))
print(json.dumps(report,ensure_ascii=False,indent=1))
