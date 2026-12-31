import struct, json, io, math, copy
import numpy as np
from PIL import Image, ImageDraw, ImageFont

SRC='/home/hatch/workspace/yang-v4-pack2/sheep-v4-animated.glb'
OUT='/home/hatch/workspace/yang-v4-pack2/final-refine-001/sheep-v4-final.glb'
OPT='/home/hatch/workspace/yang-v4-pack2/final-refine-001/sheep-v4-optimized.glb'
d=open(SRC,'rb').read()
ln=struct.unpack('<I',d[12:16])[0]; g=json.loads(d[20:20+ln])
off=20+ln; bln=struct.unpack('<I',d[off:off+4])[0]
buf=bytearray(d[off+8:off+8+bln])

DT={5120:'i1',5121:'u1',5122:'i2',5123:'u2',5125:'u4',5126:'f4'}
NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def acc_arr(i):
    a=g['accessors'][i]; bv=g['bufferViews'][a['bufferView']]
    dt=np.dtype(DT[a['componentType']]); n=NC[a['type']]
    start=bv.get('byteOffset',0)+a.get('byteOffset',0)
    return np.frombuffer(bytes(buf),dtype=dt,count=a['count']*n,offset=start).reshape(a['count'],n),start,dt

# ---------- P0-01 idle 增强: 偏差放大1.9倍 ----------
AMP=1.9
idle=[a for a in g['animations'] if a['name']=='idle'][0]
nodes=g['nodes']
for ch in idle['channels']:
    node=nodes[ch['target']['node']]; path=ch['target']['path']
    s=idle['samplers'][ch['sampler']]
    vals,start,dt=acc_arr(s['output']); vals=vals.astype(np.float64)
    if path=='translation':
        bind=np.array(node.get('translation',[0,0,0]),float)
        vals=bind+(vals-bind)*AMP
    elif path=='scale':
        bind=np.array(node.get('scale',[1,1,1]),float)
        vals=bind+(vals-bind)*AMP
    elif path=='rotation':
        bind=np.array(node.get('rotation',[0,0,0,1]),float)
        def qmul(a,b):
            ax,ay,az,aw=a;bx,by,bz,bw=b
            return np.array([aw*bx+ax*bw+ay*bz-az*by,aw*by-ax*bz+ay*bw+az*bx,
                             aw*bz+ax*by-ay*bx+az*bw,aw*bw-ax*bx-ay*by-az*bz])
        bind_inv=np.array([-bind[0],-bind[1],-bind[2],bind[3]])
        out=[]
        for q in vals:
            rel=qmul(bind_inv,q)
            if rel[3]<0: rel=-rel
            ang=2*math.acos(min(1,rel[3])); s_=math.sin(ang/2)
            if s_<1e-8: out.append(q); continue
            axis=rel[:3]/s_; ang2=ang*AMP
            rel2=np.array([*(axis*math.sin(ang2/2)),math.cos(ang2/2)])
            out.append(qmul(bind,rel2))
        vals=np.array(out)
    vf=vals.astype(np.float32)
    buf[start:start+vf.nbytes]=vf.tobytes()
print('idle amplified x',AMP)

# ---------- P0-03 木牌+红绳几何, 摘除铃铛节点 ----------
# 木牌贴图: 木纹底 + 犟字 (SC字体)
tex_im=Image.new('RGB',(256,320),(196,154,108))
dr=ImageDraw.Draw(tex_im)
for i in range(0,320,16):
    dr.line([(0,i),(256,i+8)],fill=(178,136,92),width=3)
dr.rectangle([8,8,248,312],outline=(120,82,48),width=8)
font=None
for p in ['/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc','/usr/share/fonts/truetype/noto/NotoSansCJK-Bold.ttc']:
    try: font=ImageFont.truetype(p,170,index=2); break
    except Exception: pass
if font is None:
    import glob; print('fonts',glob.glob('/usr/share/fonts/**/*CJK*',recursive=True)[:5]); raise SystemExit('no CJK font')
dr.text((128,160),'犟',font=font,fill=(70,42,24),anchor='mm')
plaque_png=io.BytesIO(); tex_im.save(plaque_png,format='PNG'); plaque_png=plaque_png.getvalue()

def add_buffer(data,align=4):
    while len(buf)%align: buf.append(0)
    start=len(buf); buf.extend(data)
    g['bufferViews'].append({'buffer':0,'byteOffset':start,'byteLength':len(data)})
    return len(g['bufferViews'])-1
def add_accessor(bv,comp_type,count,typ,minv=None,maxv=None):
    a={'bufferView':bv,'componentType':comp_type,'count':count,'type':typ}
    if minv is not None: a['min']=minv; a['max']=maxv
    g['accessors'].append(a); return len(g['accessors'])-1

# box plaque centered (0,0.30,0.345), size .17x.21x.022, tilt x -8deg
cx,cy,cz=0,0.27,0.35; hx,hy,hz=0.075,0.09,0.011
tilt=math.radians(-8)
corners=[]
for sx in(-1,1):
 for sy in(-1,1):
  for sz in(-1,1):
    x,y,z=sx*hx,sy*hy,sz*hz
    y2=y*math.cos(tilt)-z*math.sin(tilt); z2=y*math.sin(tilt)+z*math.cos(tilt)
    corners.append((cx+x,cy+y2,cz+z2))
# faces: front(+z) back left right top bottom, each 4 verts duplicated for UV
face_defs=[(1,1),(1,-1),(-1,0),(1,0),(0,1),(0,-1)]  # (axis sign...) simplified below
verts=[];uvs=[];idx=[]
def quad(p1,p2,p3,p4):
    base=len(verts)
    for p,u in [(p1,(0,1)),(p2,(1,1)),(p3,(1,0)),(p4,(0,0))]:
        verts.append(p);uvs.append(u)
    idx.extend([base,base+1,base+2,base,base+2,base+3])
C={(sx,sy,sz):corners[i] for i,(sx,sy,sz) in enumerate([(sx,sy,sz) for sx in(-1,1) for sy in(-1,1) for sz in(-1,1)])}
quad(C[(-1,-1,1)],C[(1,-1,1)],C[(1,1,1)],C[(-1,1,1)])      # front
quad(C[(1,-1,-1)],C[(-1,-1,-1)],C[(-1,1,-1)],C[(1,1,-1)])  # back
quad(C[(-1,-1,-1)],C[(-1,-1,1)],C[(-1,1,1)],C[(-1,1,-1)])  # left
quad(C[(1,-1,1)],C[(1,-1,-1)],C[(1,1,-1)],C[(1,1,1)])      # right
quad(C[(-1,1,1)],C[(1,1,1)],C[(1,1,-1)],C[(-1,1,-1)])      # top
quad(C[(-1,-1,-1)],C[(1,-1,-1)],C[(1,-1,1)],C[(-1,-1,1)])  # bottom
verts=np.array(verts,np.float32); uvs=np.array(uvs,np.float32); idx=np.array(idx,np.uint16)
norms=np.tile(np.array([0,0,1],np.float32),(len(verts),1))
jts=np.zeros((len(verts),4),np.uint8); jts[:,0]=1
wts=np.zeros((len(verts),4),np.float32); wts[:,0]=1

img_bv=add_buffer(plaque_png)
g['images'].append({'bufferView':img_bv,'mimeType':'image/png','name':'plaque-jiang'})
g['textures'].append({'sampler':0,'source':len(g['images'])-1})
g['materials'].append({'name':'wood-plaque','doubleSided':True,
  'pbrMetallicRoughness':{'baseColorTexture':{'index':len(g['textures'])-1},
  'metallicFactor':0,'roughnessFactor':0.8}})
plaque_mat=len(g['materials'])-1
g['materials'].append({'name':'red-rope','doubleSided':True,
  'pbrMetallicRoughness':{'baseColorFactor':[0.72,0.08,0.08,1],
  'metallicFactor':0,'roughnessFactor':0.7}})
rope_mat=len(g['materials'])-1

def make_mesh(name,verts,norms,uvs,idx,mat):
    pa=add_accessor(add_buffer(verts.tobytes()),5126,len(verts),'VEC3',
                    verts.min(0).tolist(),verts.max(0).tolist())
    na=add_accessor(add_buffer(norms.tobytes()),5126,len(norms),'VEC3')
    ua=add_accessor(add_buffer(uvs.tobytes()),5126,len(uvs),'VEC2')
    ja=add_accessor(add_buffer(np.zeros((len(verts),4),np.uint8).tobytes()),5121,len(verts),'VEC4')
    # joints=body(1)
    jj=np.zeros((len(verts),4),np.uint8); jj[:,0]=1
    bv=g['accessors'][ja]['bufferView']; st=g['bufferViews'][bv]['byteOffset']
    buf[st:st+jj.nbytes]=jj.tobytes()
    ww=np.zeros((len(verts),4),np.float32); ww[:,0]=1
    wa=add_accessor(add_buffer(ww.tobytes()),5126,len(verts),'VEC4')
    ia=add_accessor(add_buffer(idx.astype(np.uint16).tobytes()),5123,len(idx),'SCALAR')
    g['meshes'].append({'name':name,'primitives':[{'attributes':
        {'POSITION':pa,'NORMAL':na,'TEXCOORD_0':ua,'JOINTS_0':ja,'WEIGHTS_0':wa},
        'indices':ia,'material':mat}]})
    return len(g['meshes'])-1

plaque_mesh=make_mesh('plaque',verts,norms,uvs,idx,plaque_mat)

# 红绳: 颈部圆环 tube
seg,tube_seg=48,8; R=0.205; r=0.014; center=np.array([0,0.43,0.05]); tilt2=math.radians(32)
rv=[];rn=[];ru=[];ri=[]
for i in range(seg+1):
    a=2*math.pi*i/seg
    ring=np.array([R*math.cos(a),0,R*math.sin(a)])
    for j in range(tube_seg+1):
        b=2*math.pi*j/tube_seg
        off=np.array([r*math.cos(b)*math.cos(a),r*math.sin(b),r*math.cos(b)*math.sin(a)])
        p=center+ring+off
        # tilt around x at center
        y=p[1]-center[1]; z=p[2]-center[2]
        p[1]=center[1]+y*math.cos(tilt2)-z*math.sin(tilt2)
        p[2]=center[2]+y*math.sin(tilt2)+z*math.cos(tilt2)
        rv.append(p); rn.append(off/np.linalg.norm(off)); ru.append((i/seg,j/tube_seg))
for i in range(seg):
    for j in range(tube_seg):
        a=i*(tube_seg+1)+j; b=a+tube_seg+1
        ri.extend([a,b,a+1,b,b+1,a+1])
rope_mesh=make_mesh('red-rope',np.array(rv,np.float32),np.array(rn,np.float32),
                    np.array(ru,np.float32),np.array(ri,np.uint16),rope_mat)
# 木牌吊绳: 两根细绳从颈环到木牌顶 (用细长box近似, 红色)
# (省略独立吊绳几何, 颈环下沿与木牌顶相接: 木牌顶y=0.405, 颈环前下沿约y=0.40 z=0.25)

g['nodes'].append({'name':'plaque','mesh':plaque_mesh,'skin':0})
g['nodes'].append({'name':'red-rope','mesh':rope_mesh,'skin':0})
plaque_node=len(g['nodes'])-2; rope_node=len(g['nodes'])-1
arm=[n for n in g['nodes'] if n.get('name')=='SheepArm'][0]
arm['children']=[c for c in arm['children'] if g['nodes'][c].get('name') not in ('bell','Sphere','Sphere.001')]
arm['children'].extend([plaque_node,rope_node])
print('plaque+rope added, bell detached, arm children',arm['children'])


# 木牌吊绳: 两根红色细绳 V 形连接木牌顶与颈侧
def cord(p1,p2,r=0.009,seg=8):
    p1=np.array(p1,float);p2=np.array(p2,float);axis=p2-p1;axis/=np.linalg.norm(axis)
    u=np.cross(axis,[0,0,1]);u/=np.linalg.norm(u);v=np.cross(axis,u)
    vs=[];ns=[];us=[];idx=[]
    for i,p in enumerate([p1,p2]):
        for j in range(seg+1):
            a=2*math.pi*j/seg;off=r*(math.cos(a)*u+math.sin(a)*v)
            vs.append(p+off);ns.append(off/r);us.append((j/seg,i))
    for j in range(seg):
        a=j;b=j+seg+1;idx.extend([a,b,a+1,b,b+1,a+1])
    return np.array(vs,np.float32),np.array(ns,np.float32),np.array(us,np.float32),np.array(idx,np.uint16)
cv=[];cn=[];cu=[];ci=[];base=0
for p1,p2 in [((-0.05,0.355,0.365),(-0.17,0.50,0.20)),((0.05,0.355,0.365),(0.17,0.50,0.20))]:
    a,b,c,dd=cord(p1,p2);cv.append(a);cn.append(b);cu.append(c);ci.append(dd+base);base+=len(a)
cord_mesh=make_mesh('plaque-cord',np.vstack(cv),np.vstack(cn),np.vstack(cu),np.concatenate(ci),rope_mat)
g['nodes'].append({'name':'plaque-cord','mesh':cord_mesh,'skin':0})
arm['children'].append(len(g['nodes'])-1)

g['buffers'][0]['byteLength']=len(buf)
def write_glb(path,gg,bb):
    js=json.dumps(gg,separators=(',',':')).encode(); js+=b' '*((4-len(js)%4)%4)
    bb=bytes(bb); bb+=b'\x00'*((4-len(bb)%4)%4)
    out=b'glTF'+struct.pack('<II',2,12+8+len(js)+8+len(bb))+struct.pack('<I',len(js))+b'JSON'+js+struct.pack('<I',len(bb))+b'BIN\x00'+bb
    open(path,'wb').write(out); print(path,len(out))
write_glb(OUT,g,buf)

# ---------- P0-06 优化版: 主贴图 PNG->JPEG q85 ----------
g2=copy.deepcopy(g); buf2=bytearray(buf)
bv=g2['bufferViews'][g2['images'][0]['bufferView']]
tex=Image.open(io.BytesIO(bytes(buf2[bv.get('byteOffset',0):bv.get('byteOffset',0)+bv['byteLength']]))).convert('RGB')
jb=io.BytesIO(); tex.save(jb,format='JPEG',quality=85); jb=jb.getvalue()
while len(buf2)%4: buf2.append(0)
start=len(buf2); buf2.extend(jb)
g2['bufferViews'].append({'buffer':0,'byteOffset':start,'byteLength':len(jb)})
g2['images'][0]={'bufferView':len(g2['bufferViews'])-1,'mimeType':'image/jpeg','name':'Image_0'}
g2['buffers'][0]['byteLength']=len(buf2)
write_glb(OPT,g2,buf2)
print('main texture png',bv['byteLength'],'-> jpeg',len(jb))
