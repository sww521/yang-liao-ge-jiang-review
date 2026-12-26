#!/usr/bin/env python3
"""S1 art sample software renderer: same geometry/camera, A/B/C palettes.
Renders real fluffy-sheep-v2.glb meshes + procedural ground/crate/spring/
mountains. Concept/sample evidence only, not Creator/WeChat proof."""
import struct, json, math, pathlib
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = pathlib.Path(__file__).parent
OUT = ROOT.parent / "renders"; OUT.mkdir(exist_ok=True)
W, H = 1280, 720

def load_glb(path):
    d = path.read_bytes()
    ln, _ = struct.unpack('<I4s', d[12:20]); j = json.loads(d[20:20+ln])
    off = 20 + ln; bln, _ = struct.unpack('<I4s', d[off:off+8]); buf = d[off+8:off+8+bln]
    def acc(i):
        a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]
        dt = {5126:'f4',5123:'u2',5125:'u4',5121:'u1'}[a['componentType']]
        n = {'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
        arr = np.frombuffer(buf, dtype=dt, count=a['count']*n,
                            offset=bv.get('byteOffset',0)+a.get('byteOffset',0))
        return arr.reshape(-1, n)
    mats = [m.get('pbrMetallicRoughness',{}).get('baseColorFactor',[1,1,1,1])[:3]
            for m in j.get('materials',[])]
    tris = []  # (verts Nx3x3, color rgb 0-1)
    # node transforms (translation/rotation/scale, no skinning: bind pose)
    def node_mat(nd):
        t = nd.get('translation',[0,0,0]); s = nd.get('scale',[1,1,1])
        q = nd.get('rotation',[0,0,0,1]); x,y,z,w = q
        R = np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],
                      [2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],
                      [2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
        M = np.eye(4); M[:3,:3] = R @ np.diag(s); M[:3,3] = t; return M
    def walk(idx, parent):
        nd = j['nodes'][idx]; M = parent @ node_mat(nd)
        if 'mesh' in nd:
            for pr in j['meshes'][nd['mesh']]['primitives']:
                pos = acc(pr['attributes']['POSITION']).astype(float)
                idxs = acc(pr['indices']).reshape(-1).astype(int)
                pos = (M[:3,:3] @ pos.T).T + M[:3,3]
                col = mats[pr['material']] if 'material' in pr else [1,1,1]
                tris.append((pos[idxs].reshape(-1,3,3), np.array(col)))
        for c in nd.get('children',[]): walk(c, M)
    for sc in j['scenes'][j.get('scene',0)]['nodes']: walk(sc, np.eye(4))
    return tris

def box(cx,cy,cz,sx,sy,sz,col):
    x0,x1,y0,y1,z0,z1 = cx-sx/2,cx+sx/2,cy-sy/2,cy+sy/2,cz-sz/2,cz+sz/2
    v = np.array([[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],
                  [x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],float)
    f = [(0,1,2),(0,2,3),(4,6,5),(4,7,6),(0,4,5),(0,5,1),
         (2,6,7),(2,7,3),(0,3,7),(0,7,4),(1,5,6),(1,6,2)]
    return [(v[list(t)].reshape(1,3,3), np.array(col,float)) for t in f]

def cone(cx,cy,cz,r,h,col,seg=24):
    out=[]; apex=np.array([cx,cy+h,cz])
    for i in range(seg):
        a1,a2 = 2*math.pi*i/seg, 2*math.pi*(i+1)/seg
        p1=np.array([cx+r*math.cos(a1),cy,cz+r*math.sin(a1)])
        p2=np.array([cx+r*math.cos(a2),cy,cz+r*math.sin(a2)])
        out.append((np.array([[p1,p2,apex]]), np.array(col,float)))
    return out

def helix(cx,cy,cz,r,h,turns,tube,col):
    out=[]; steps=90
    for i in range(steps):
        t1,t2=i/steps,(i+1)/steps
        a1,a2=2*math.pi*turns*t1,2*math.pi*turns*t2
        p1=np.array([cx+r*math.cos(a1),cy+h*t1,cz+r*math.sin(a1)])
        p2=np.array([cx+r*math.cos(a2),cy+h*t2,cz+r*math.sin(a2)])
        d=p2-p1; side=np.cross(d,[0,1,0]); side/= (np.linalg.norm(side)+1e-9)
        out.append((np.array([[p1-side*tube,p1+side*tube,p2+side*tube],
                              [p1-side*tube,p2+side*tube,p2-side*tube]]),
                    np.array(col,float)))
    return out

def disc(cx,cy,cz,r,col,seg=40):
    out=[]
    for i in range(seg):
        a1,a2=2*math.pi*i/seg,2*math.pi*(i+1)/seg
        out.append((np.array([[[cx,cy,cz],
            [cx+r*math.cos(a1),cy,cz+r*math.sin(a1)],
            [cx+r*math.cos(a2),cy,cz+r*math.sin(a2)]]]),np.array(col,float)))
    return out

def hexcol(h): return tuple(int(h[i:i+2],16)/255 for i in (1,3,5))

PALETTES = {
 'A': dict(name='A-soft-felt', sky_top='#8FD0EE', sky_bot='#FFF3D6',
   mtn_far='#B9CFE0', mtn_near='#8FB4CC', grass='#7CC46E', grass2='#97D487',
   dirt='#B98A63', wood='#C79A68', wood_dark='#9A6B42', wood_end='#E8C491',
   spring='#D8DEE6', signal='#E4574D', base='#5E7A8A', sun=0.5, amb=0.5),
 'B': dict(name='B-toybox-vivid', sky_top='#4FB6E8', sky_bot='#FFE9B8',
   mtn_far='#8FC3E8', mtn_near='#5E97C4', grass='#4FB84A', grass2='#79D95E',
   dirt='#C07A45', wood='#D98E3F', wood_dark='#8A4F22', wood_end='#F2C063',
   spring='#F2F5F9', signal='#F03A2E', base='#2E6E8E', sun=0.62, amb=0.46),
 'C': dict(name='C-balanced-mix', sky_top='#74C4E6', sky_bot='#FFF0D2',
   mtn_far='#A8C8DE', mtn_near='#7FA8C9', grass='#69B85C', grass2='#8FD07A',
   dirt='#A9744F', wood='#C08A54', wood_dark='#8A5A34', wood_end='#E3BC8A',
   spring='#E4E9F0', signal='#E8483C', base='#4E7086', sun=0.56, amb=0.48),
}

def build_scene(pal, sheep_tris):
    T=[]
    # ground island + patches + dirt path
    T+=disc(0,-0.02,0,7.5,hexcol(pal['grass']))
    T+=disc(-2.6,0.0,1.8,2.2,hexcol(pal['grass2']))
    T+=disc(3.0,0.0,-1.2,2.6,hexcol(pal['grass2']))
    T+=disc(0.4,0.01,2.6,1.7,hexcol(pal['dirt']))
    # mountains far
    T+=cone(-6.5,-0.1,-9,4.2,4.6,hexcol(pal['mtn_far']))
    T+=cone(0.5,-0.1,-11,5.2,5.6,hexcol(pal['mtn_far']))
    T+=cone(6.8,-0.1,-9,4.0,4.2,hexcol(pal['mtn_near']))
    T+=cone(-3.4,-0.1,-7.5,3.0,3.2,hexcol(pal['mtn_near']))
    # crate right with edge beams
    cx,cy,cz,s=2.45,0.55,0.9,1.1
    T+=box(cx,cy,cz,s,s,s,hexcol(pal['wood']))
    for dx in (-s/2,s/2):
        for dz in (-s/2,s/2):
            T+=box(cx+dx,cy,cz+dz,0.14,s+0.04,0.14,hexcol(pal['wood_dark']))
    T+=box(cx,cy+s/2,cz,s+0.06,0.13,s+0.06,hexcol(pal['wood_end']))
    T+=box(cx,cy-s/2+0.07,cz,s+0.06,0.13,s+0.06,hexcol(pal['wood_dark']))
    # spring left: base, coil, red signal top
    sx,sz=-2.5,0.7
    T+=disc(sx,0.03,sz,0.62,hexcol(pal['base']))
    T+=box(sx,0.09,sz,1.0,0.14,1.0,hexcol(pal['base']))
    T+=helix(sx,0.16,sz,0.34,0.72,4.5,0.075,hexcol(pal['spring']))
    T+=box(sx,0.95,sz,0.95,0.14,0.95,hexcol(pal['signal']))
    T+=disc(sx,1.03,sz,0.30,hexcol('#FFFFFF'))
    # sheep center, yaw toward camera-left, scale to ~1.35 high
    allv=np.concatenate([t[0].reshape(-1,3) for t in sheep_tris])
    mn,mx=allv.min(0),allv.max(0); h=mx[1]-mn[1]; sc=1.95/h
    yaw=math.radians(28); R=np.array([[math.cos(yaw),0,math.sin(yaw)],[0,1,0],
                                       [-math.sin(yaw),0,math.cos(yaw)]])
    ctr=(mn+mx)/2
    for verts,col in sheep_tris:
        v=(verts-ctr)*sc; v=v@R.T; v=v+np.array([0,1.0,0.6])
        T.append((v,col))
    return T

def render(pal, tris, cam_dist=8.2, cam_h=4.4, look_y=0.7, zoom=1.0):
    img=Image.new('RGB',(W,H))
    px=np.zeros((H,W,3))
    top,bot=np.array(hexcol(pal['sky_top'])),np.array(hexcol(pal['sky_bot']))
    for y in range(H):
        t=y/H; px[y,:]=top*(1-t)+bot*t
    img=Image.fromarray((px*255).astype('uint8'))
    dr=ImageDraw.Draw(img,'RGBA')
    # contact shadow blob under sheep
    def project(v):
        # camera at (0,cam_h,cam_dist) looking at (0,look_y,0), oblique top-down
        fwd=np.array([0,look_y-cam_h,-cam_dist]); fwd/=np.linalg.norm(fwd)
        right=np.array([1,0,0.]); up=np.cross(right,fwd)
        rel=v-np.array([0,cam_h,cam_dist])
        x=rel@right; y=rel@up; z=rel@fwd
        f=(H*1.05)*zoom
        return np.stack([W/2+x*f/np.maximum(z,0.1), H/2-y*f/np.maximum(z,0.1)],-1), z
    # shadow
    sh,_=project(np.array([[0,0.02,0.6]])); r=120*zoom
    dr.ellipse([sh[0,0]-r,sh[0,1]-r*0.32,sh[0,0]+r,sh[0,1]+r*0.32],fill=(40,70,40,90))
    sun=np.array([-0.45,0.85,0.35]); sun/=np.linalg.norm(sun)
    flat=[]
    for verts,col in tris:
        for tri in verts:
            n=np.cross(tri[1]-tri[0],tri[2]-tri[0]); ln=np.linalg.norm(n)
            if ln<1e-9: continue
            n=n/ln; diff=max(0.0,abs(float(n@sun)))
            shade=pal['amb']+pal['sun']*diff
            # warm rim-ish boost on bright wool
            c=np.clip(col*shade,0,1)
            pts,z=project(tri)
            if (z<0.5).any(): continue
            flat.append((float(z.mean()),pts,tuple((c*255).astype(int))))
    flat.sort(key=lambda e:-e[0])
    for _,pts,c in flat:
        dr.polygon([tuple(p) for p in pts],fill=c+(255,))
    return img.filter(ImageFilter.GaussianBlur(0.4))

def main():
    sheep=load_glb(ROOT/'assets/fluffy-sheep-v2.glb')
    stats={}
    for key,pal in PALETTES.items():
        tris=build_scene(pal,sheep)
        img=render(pal,tris); img.save(OUT/f"{pal['name']}-full.png")
        close=render(pal,tris,cam_dist=4.6,cam_h=2.6,look_y=0.75,zoom=1.15)
        close.save(OUT/f"{pal['name']}-sheep-closeup.png")
        img.convert('L').convert('RGB').save(OUT/f"{pal['name']}-grayscale.png")
        stats[key]=dict(triangles=sum(len(t[0]) for t in tris),
                        sheep_triangles=sum(len(t[0]) for t in sheep))
        print(key,stats[key])
    (ROOT.parent/'render-stats.json').write_text(json.dumps(stats,indent=1))

if __name__=='__main__': main()
