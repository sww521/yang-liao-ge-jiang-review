import bpy, os, sys, math, random, json
from mathutils import Vector
ROOT=os.path.expanduser('~/workspace/goals/yang-liao-ge-jiang-mini-game/hidden_files/model-repair-ground-pillar-2026-12-11')
TEX=os.path.join(ROOT,'assets','textures'); ASSETS=os.path.join(ROOT,'assets')
random.seed(20261211)

def srgb(c):
    return tuple((v/255.0) for v in c)+(1.0,)
def mat_texture(name,file,rough=0.94):
    m=bpy.data.materials.new(name); m.use_nodes=True
    bsdf=m.node_tree.nodes['Principled BSDF']; bsdf.inputs['Roughness'].default_value=rough
    bsdf.inputs['Specular IOR Level'].default_value=0.22
    tex=m.node_tree.nodes.new('ShaderNodeTexImage'); tex.image=bpy.data.images.load(os.path.join(TEX,file)); tex.image.colorspace_settings.name='sRGB'
    m.node_tree.links.new(tex.outputs['Color'],bsdf.inputs['Base Color'])
    return m
def mat_vertex(name,double=False):
    m=bpy.data.materials.new(name); m.use_nodes=True
    if double: m.surface_render_method='DITHERED' if hasattr(m,'surface_render_method') else m.surface_render_method
    bsdf=m.node_tree.nodes['Principled BSDF']; bsdf.inputs['Roughness'].default_value=0.92; bsdf.inputs['Specular IOR Level'].default_value=0.2
    vc=m.node_tree.nodes.new('ShaderNodeVertexColor'); vc.layer_name='Color'
    m.node_tree.links.new(vc.outputs['Color'],bsdf.inputs['Base Color'])
    return m

class Geo:
    def __init__(self): self.v=[]; self.f=[]; self.uv=[]; self.col=[]
    def add_v(self,p,uv=(0,0),col=(1,1,1,1)):
        self.v.append(tuple(p)); self.uv.append(tuple(uv)); self.col.append(tuple(((c+0.055)/1.055)**2.4 if c>0.04045 else c/12.92 for c in col[:3])+(col[3] if len(col)>3 else 1,)); return len(self.v)-1
    def face(self,*idx): self.f.append(tuple(idx))
    def object(self,name,mat,smooth=True,weighted=True):
        me=bpy.data.meshes.new(name+'Mesh'); me.from_pydata(self.v,[],self.f); me.update()
        if self.uv:
            layer=me.uv_layers.new(name='UVMap')
            for poly in me.polygons:
                for li in poly.loop_indices: layer.data[li].uv=self.uv[me.loops[li].vertex_index]
        if self.col and len(self.col)==len(self.v) and any(any(abs(c-1.0)>1e-6 for c in col[:3]) for col in self.col):
            attr=me.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
            for i,c in enumerate(self.col): attr.data[i].color=c
        ob=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(ob)
        if mat: me.materials.append(mat)
        for p in me.polygons: p.use_smooth=smooth
        if weighted:
            bpy.context.view_layer.objects.active=ob; ob.select_set(True)
            mod=ob.modifiers.new('WeightedNormal','WEIGHTED_NORMAL'); mod.keep_sharp=True; mod.weight=50
            bpy.ops.object.modifier_apply(modifier=mod.name); ob.select_set(False)
        return ob

def ring_points(hx,hy,z,n=5.0,N=80,center=(0,0),noise=0.0,phase=0.0,scallop=0.0,scallop_freq=18,z_wave=0.0):
    pts=[]
    for i in range(N+1):
        th=2*math.pi*i/N; c=math.cos(th); s=math.sin(th); p=2.0/n
        x=hx*(math.copysign(abs(c)**p,c)); y=hy*(math.copysign(abs(s)**p,s))
        scale=1.0+noise*math.sin(7*th+phase)+noise*0.55*math.sin(13*th+phase*1.7)
        scale-=scallop*(0.5+0.5*math.sin(scallop_freq*th+phase))
        zz=z+z_wave*math.sin(scallop_freq*th+phase+0.7)
        pts.append((center[0]+x*scale,center[1]+y*scale,zz,th))
    return pts

def stacked(name,rings,mat,N=72,repeat=5.0,vscale=0.72,cap_top=True,cap_bottom=True,smooth=True):
    g=Geo(); ring_idx=[]
    for spec in rings:
        z,hx,hy=spec[0],spec[1],spec[2]; n=spec[3] if len(spec)>3 else 5.0; noise=spec[4] if len(spec)>4 else 0.0; phase=spec[5] if len(spec)>5 else 0.0; center=spec[6] if len(spec)>6 else (0,0)
        pts=ring_points(hx,hy,z,n,N,center,noise,phase); idx=[]
        for i,(x,y,zz,th) in enumerate(pts): idx.append(g.add_v((x,y,zz),(i/N*repeat,zz*vscale)))
        ring_idx.append(idx)
    for r in range(len(rings)-1):
        for i in range(N): g.face(ring_idx[r][i],ring_idx[r][i+1],ring_idx[r+1][i+1],ring_idx[r+1][i])
    # caps
    for which,ri in [('bottom',0),('top',len(rings)-1)]:
        if which=='bottom' and not cap_bottom: continue
        if which=='top' and not cap_top: continue
        spec=rings[ri]; center=spec[6] if len(spec)>6 else (0,0); ci=g.add_v((center[0],center[1],spec[0]),(0.5,0.5))
        for i in range(N):
            if which=='top': g.face(ring_idx[ri][i],ring_idx[ri][i+1],ci)
            else: g.face(ring_idx[ri][i+1],ring_idx[ri][i],ci)
    return g.object(name,mat,smooth=smooth,weighted=True)

def cushion_cap(name,skirt,top_levels,mat,N=96,repeat=6.0,center=(0,0),n=5.0,phase=0.0,zmax=None):
    """skirt: (z,hx,hy,scallop,z_wave); top_levels: (scale,z,undulation). Last skirt ring is boundary."""
    g=Geo(); rings=[]
    for z,hx,hy,scallop,zw in skirt:
        pts=ring_points(hx,hy,z,n,N,center,0.0,phase,scallop,18,zw); idx=[]
        for i,(x,y,zz,th) in enumerate(pts): idx.append(g.add_v((x,y,zz),(i/N*repeat,0.08+zz*0.16)))
        rings.append(idx)
    bhx,bhy=skirt[-1][1],skirt[-1][2]
    for scale,zbase,und in top_levels:
        pts=ring_points(bhx*scale,bhy*scale,zbase,n,N,center,0.0,phase,0.0,18,0.0); idx=[]
        for x,y,zz,th in pts:
            z=zbase+und*math.sin(3*th+phase)*(1-scale)+und*0.55*math.sin(7*th+phase*2)*(1-scale)
            if zmax is not None: z=min(z,zmax)
            idx.append(g.add_v((x,y,z),((x-center[0])/(2*bhx)+0.5,(y-center[1])/(2*bhy)+0.5)))
        rings.append(idx)
    for r in range(len(rings)-1):
        for i in range(N): g.face(rings[r][i],rings[r][i+1],rings[r+1][i+1],rings[r+1][i])
    ci=g.add_v((center[0],center[1],top_levels[-1][1]),(0.5,0.5))
    for i in range(N): g.face(rings[-1][i],rings[-1][i+1],ci)
    return g.object(name,mat,smooth=True,weighted=True)

def add_ellipsoid(g,center,radii,color,lon=7,lat=4,rot=0.0):
    cx,cy,cz=center; rx,ry,rz=radii; start=len(g.v)
    for j in range(lat+1):
        phi=math.pi*j/lat
        for i in range(lon):
            th=2*math.pi*i/lon+rot
            x=cx+rx*math.sin(phi)*math.cos(th); y=cy+ry*math.sin(phi)*math.sin(th); z=cz+rz*math.cos(phi)
            shade=0.88+0.12*math.cos(phi)
            g.add_v((x,y,z),(0,0),tuple(min(1,c*shade) for c in color[:3])+(1,))
    for j in range(lat):
        for i in range(lon):
            a=start+j*lon+i; b=start+j*lon+(i+1)%lon; c=start+(j+1)*lon+(i+1)%lon; d=start+(j+1)*lon+i
            g.face(a,b,c,d)

def add_blade(g,base,height,width,lean_dir,lean,color_base,color_tip):
    bx,by,bz=base; dx,dy=lean_dir; px,py=-dy,dx; idx=[]
    for t,wscale in [(0,1),(0.55,0.62)]:
        cx=bx+dx*lean*t*t; cy=by+dy*lean*t*t; cz=bz+height*t; w=width*wscale
        col=tuple(color_base[k]*(1-t)+color_tip[k]*t for k in range(3))+(1,)
        idx.append(g.add_v((cx-px*w,cy-py*w,cz),(0,0),col)); idx.append(g.add_v((cx+px*w,cy+py*w,cz),(0,0),col))
    tip=g.add_v((bx+dx*lean,by+dy*lean,bz+height),(0,0),color_tip+(1,))
    g.face(idx[0],idx[1],idx[3],idx[2]); g.face(idx[2],idx[3],tip)

def add_tuft(g,x,y,z,height=0.15,scale=1.0):
    blades=5
    for i in range(blades):
        a=2*math.pi*i/blades+random.uniform(-0.35,0.35); lean=random.uniform(0.025,0.075)*scale
        h=height*random.uniform(0.64,1.00)
        base=(x+math.cos(a)*0.018*scale,y+math.sin(a)*0.018*scale,z)
        cb=random.choice([(0.20,0.42,0.16),(0.24,0.48,0.18),(0.18,0.38,0.15)])
        ct=random.choice([(0.43,0.66,0.25),(0.52,0.72,0.30),(0.38,0.62,0.24)])
        add_blade(g,base,h,random.uniform(0.016,0.026)*scale,(math.cos(a),math.sin(a)),lean,cb,ct)

def add_flower(g,x,y,z,r=0.045):
    petal=random.choice([(0.96,0.94,0.86),(0.98,0.82,0.28),(0.96,0.72,0.72),(0.98,0.90,0.55)])
    center_col=(0.95,0.62,0.12)
    # stem
    add_blade(g,(x,y,z-0.025),0.055,0.008,(0.2,0.1),0.008,(0.20,0.42,0.16),(0.32,0.58,0.22))
    top=z+0.035
    for i in range(5):
        a=2*math.pi*i/5+random.uniform(-0.1,0.1); dx,dy=math.cos(a),math.sin(a); px,py=-dy,dx
        inner=g.add_v((x+dx*r*0.18,y+dy*r*0.18,top),(0,0),petal+(1,))
        left=g.add_v((x+dx*r*0.62-px*r*0.34,y+dy*r*0.62-py*r*0.34,top+0.006),(0,0),petal+(1,))
        outer=g.add_v((x+dx*r,y+dy*r,top+0.012),(0,0),petal+(1,))
        right=g.add_v((x+dx*r*0.62+px*r*0.34,y+dy*r*0.62+py*r*0.34,top+0.006),(0,0),petal+(1,))
        g.face(inner,left,outer); g.face(inner,outer,right)
    ci=g.add_v((x,y,top+0.022),(0,0),center_col+(1,)); ring=[]
    for i in range(6):
        a=2*math.pi*i/6; ring.append(g.add_v((x+math.cos(a)*r*0.30,y+math.sin(a)*r*0.30,top+0.008),(0,0),center_col+(1,)))
    for i in range(6): g.face(ring[i],ring[(i+1)%6],ci)

def finish(objects,base):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects: o.select_set(True)
    bpy.context.view_layer.objects.active=objects[0]
    bpy.ops.file.pack_all()
    blend=os.path.join(ASSETS,base+'.blend'); glb=os.path.join(ASSETS,base+'.glb')
    bpy.ops.wm.save_as_mainfile(filepath=blend)
    bpy.ops.export_scene.gltf(filepath=glb,export_format='GLB',use_selection=True,export_apply=True,export_yup=True)
    # stats
    mn=[1e9]*3; mx=[-1e9]*3; tris=0
    for o in objects:
        o.data.calc_loop_triangles(); tris+=len(o.data.loop_triangles)
        for c in o.bound_box:
            w=o.matrix_world@Vector(c)
            for i in range(3): mn[i]=min(mn[i],w[i]); mx[i]=max(mx[i],w[i])
    stats={'base':base,'objects':[o.name for o in objects],'bbox_min':mn,'bbox_max':mx,'dims':[mx[i]-mn[i] for i in range(3)],'tris':tris,'blend_bytes':os.path.getsize(blend),'glb_bytes':os.path.getsize(glb)}
    with open(os.path.join(ROOT,'docs',base+'-stats.json'),'w') as f: json.dump(stats,f,indent=2)
    print('STATS',json.dumps(stats))

def build_ground():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    grass=mat_texture('GrassSoft','grass-soft-1024.jpg',0.96)
    dirt=mat_texture('DirtStrata','dirt-strata-512.jpg',0.95)
    rock=mat_texture('RockStrata','rock-strata-512.jpg',0.97)
    detail_mat=mat_vertex('DetailVertexColor',True)
    objs=[]
    objs.append(stacked('GroundRockBase',[
        (0.00,3.16,1.855,11.0,0.004,0.4),(0.08,3.225,1.905,11.0,0.004,0.9),(0.30,3.19,1.880,11.0,0.004,1.4),
        (0.55,3.235,1.910,11.0,0.004,2.0),(0.82,3.205,1.890,11.0,0.004,2.5),(0.96,3.262,1.922,11.0,0.003,3.0)],rock,N=72,repeat=3,vscale=1.05,smooth=False))
    objs.append(stacked('GroundDirtLayer',[
        (0.76,3.225,1.900,11.0,0.003,1.1),(1.02,3.250,1.918,11.0,0.003,1.7),(1.24,3.235,1.910,11.0,0.003,2.2),
        (1.42,3.262,1.930,11.0,0.002,2.8),(1.54,3.282,1.942,11.0,0.002,3.3),(1.62,3.268,1.932,11.0,0.002,3.8)],dirt,N=72,repeat=4,vscale=0.82,smooth=True))
    objs.append(cushion_cap('GroundGrassCushion',[
        (1.470,3.240,1.925,0.016,0.052),(1.555,3.285,1.968,0.010,0.030),(1.660,3.29435,1.9766,0.000,0.004),
        (1.740,3.288,1.972,0.002,0.004),(1.765,3.275,1.962,0.000,0.000)],
        [(1.00,1.765,0.000),(0.94,1.782,0.004),(0.86,1.7865,0.003),(0.74,1.784,0.005),(0.60,1.782,0.005),(0.44,1.784,0.004),(0.28,1.782,0.003),(0.14,1.784,0.002)],
        grass,N=96,repeat=6,n=11.0,phase=0.35,zmax=1.7865))
    g=Geo()
    placed=0; guard=0
    while placed<84 and guard<3000:
        guard+=1; x=random.uniform(-3.02,3.02); y=random.uniform(-1.72,1.72)
        q=(abs(x)/3.29435)**5+(abs(y)/1.9766)**5
        if q>0.82: continue
        edge=q>0.42
        if not edge and random.random()<0.45: continue
        if abs(y)<0.48 and abs(x)<2.45 and random.random()<0.80: continue
        z=1.752+0.026*(1-q)
        h=min(random.uniform(0.14,0.225),1.9765-z-0.01)
        add_tuft(g,x,y,z,h,random.uniform(1.15,1.55)); placed+=1
    for _ in range(24):
        for attempt in range(100):
            x=random.uniform(-2.92,2.92); y=random.uniform(-1.66,1.66); q=(abs(x)/3.29435)**5+(abs(y)/1.9766)**5
            if q<0.80 and not(abs(y)<0.42 and abs(x)<2.3): break
        add_flower(g,x,y,1.772+0.018*(1-q),random.uniform(0.048,0.072))
    # embedded side pebbles, warm/grey only
    pebble_cols=[(0.48,0.45,0.40),(0.62,0.52,0.38),(0.42,0.34,0.26),(0.56,0.50,0.44)]
    for _ in range(34):
        side=random.choice(['front','front','back','back','left','right']); z=random.uniform(0.16,1.40)
        hx=3.20 if z<0.85 else 3.245; hy=1.875 if z<0.85 else 1.915
        rx=random.uniform(0.08,0.17); ry=random.uniform(0.04,0.075); rz=random.uniform(0.05,0.12)
        if side in ('front','back'):
            x=random.uniform(-2.85,2.85); surf=hy*max(0.25,(1-(abs(x)/hx)**5)**0.2); y=(surf-ry*0.68)*(1 if side=='back' else -1)
            add_ellipsoid(g,(x,y,z),(rx,ry,rz),random.choice(pebble_cols),7,4,random.uniform(0,3))
        else:
            y=random.uniform(-1.55,1.55); surf=hx*max(0.25,(1-(abs(y)/hy)**5)**0.2); x=(surf-rx*0.72)*(1 if side=='right' else -1)
            add_ellipsoid(g,(x,y,z),(rx,ry,rz),random.choice(pebble_cols),7,4,random.uniform(0,3))
    # Chunky embedded rock blocks on the lower layer.
    chunk_cols=[(0.50,0.46,0.40),(0.42,0.38,0.33),(0.58,0.52,0.44),(0.47,0.40,0.32)]
    for sign in (-1,1):
        for i in range(15):
            x=-2.95+i*(5.9/14)+random.uniform(-0.07,0.07); z=random.uniform(0.18,0.72)
            add_ellipsoid(g,(x,sign*1.855,z),(random.uniform(0.17,0.27),0.075,random.uniform(0.09,0.15)),random.choice(chunk_cols),7,4,random.uniform(0,3))
        for i in range(8):
            y=-1.45+i*(2.9/7)+random.uniform(-0.05,0.05); z=random.uniform(0.18,0.72)
            add_ellipsoid(g,(sign*3.185,y,z),(0.075,random.uniform(0.16,0.24),random.uniform(0.09,0.15)),random.choice(chunk_cols),7,4,random.uniform(0,3))
    # Plush scalloped grass lip lobes and low top mounds (sample-image silhouette).
    lip_cols=[(0.30,0.55,0.20),(0.36,0.62,0.23),(0.27,0.50,0.19),(0.42,0.68,0.27)]
    for i in range(28):
        x=-3.05+i*(6.10/27)+random.uniform(-0.035,0.035)
        for sign in (-1,1):
            add_ellipsoid(g,(x,sign*1.868,1.535+random.uniform(-0.03,0.03)),(random.uniform(0.16,0.23),0.105,random.uniform(0.10,0.14)),random.choice(lip_cols),7,4,random.uniform(0,3))
    for i in range(13):
        y=-1.62+i*(3.24/12)+random.uniform(-0.03,0.03)
        for sign in (-1,1):
            add_ellipsoid(g,(sign*3.160,y,1.535+random.uniform(-0.03,0.03)),(0.105,random.uniform(0.15,0.21),random.uniform(0.10,0.14)),random.choice(lip_cols),7,4,random.uniform(0,3))
    objs.append(g.object('GroundDetailTuftsFlowersPebbles',detail_mat,smooth=True,weighted=False))
    finish(objs,'ground-v4-candidate-v2')

def build_pillar():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    stone=mat_texture('PillarStone','pillar-stone-512.jpg',0.96)
    moss=mat_texture('MossSoft','moss-soft-512.jpg',0.97)
    detail_mat=mat_vertex('DetailVertexColor',True)
    cx,cy=0.00475,0.00055; objs=[]
    rings=[
        (0.00,0.4977,0.49485,5.2,0.000,0.2,(cx,cy)),(0.07,0.492,0.489,5.2,0.0012,0.7,(cx,cy)),
        (0.18,0.462,0.459,5.2,0.0015,1.2,(cx,cy)),(0.42,0.455,0.452,5.2,0.0015,1.8,(cx,cy)),
        (0.58,0.472,0.469,5.2,0.0015,2.3,(cx,cy)),(0.86,0.452,0.449,5.2,0.0015,2.9,(cx,cy)),
        (1.04,0.468,0.465,5.2,0.0015,3.4,(cx,cy)),(1.30,0.450,0.447,5.2,0.0015,4.0,(cx,cy)),
        (1.50,0.466,0.463,5.2,0.0015,4.5,(cx,cy)),(1.74,0.458,0.455,5.2,0.0015,5.0,(cx,cy)),
        (1.88,0.472,0.469,5.2,0.0012,5.5,(cx,cy)),(1.96,0.458,0.455,5.2,0.0012,6.0,(cx,cy))]
    objs.append(stacked('StonePillarBody',rings,stone,N=64,repeat=3,vscale=1.0,smooth=True))
    objs.append(cushion_cap('StonePillarMossTop',[
        (1.925,0.430,0.427,0.010,0.018),(1.975,0.445,0.442,0.006,0.010),(2.005,0.438,0.435,0.000,0.000)],
        [(1.00,2.000,0.000),(0.88,2.038,0.003),(0.70,2.052,0.003),(0.48,2.0566,0.002),(0.26,2.0566,0.001)],
        moss,N=72,repeat=3,center=(cx,cy),n=5.2,phase=1.1,zmax=2.0566))
    g=Geo()
    for _ in range(34):
        a=random.uniform(0,2*math.pi); r=random.uniform(0.14,0.33)
        x=cx+math.cos(a)*r; y=cy+math.sin(a)*r*0.96; z=2.018+0.030*(1-r/0.42)
        h=min(random.uniform(0.075,0.125),2.0566-z-0.004)
        if h>0.025: add_tuft(g,x,y,z,h,1.18)
    for _ in range(7):
        a=random.uniform(0,2*math.pi); r=random.uniform(0.18,0.31)
        add_flower(g,cx+math.cos(a)*r,cy+math.sin(a)*r,1.995,random.uniform(0.034,0.050))
    stone_cols=[(0.68,0.63,0.55),(0.58,0.54,0.47),(0.74,0.69,0.60),(0.62,0.57,0.49)]
    for _ in range(14):
        side=random.choice(['front','back','left','right']); z=random.uniform(0.22,1.72)
        rx=random.uniform(0.055,0.105); ry=random.uniform(0.030,0.055); rz=random.uniform(0.045,0.095)
        if side in ('front','back'):
            x=cx+random.uniform(-0.32,0.32); y=cy+(0.452-ry*0.52)*(1 if side=='back' else -1)
            add_ellipsoid(g,(x,y,z),(rx,ry,rz),random.choice(stone_cols),7,4,random.uniform(0,3))
        else:
            y=cy+random.uniform(-0.32,0.32); x=cx+(0.455-rx*0.58)*(1 if side=='right' else -1)
            add_ellipsoid(g,(x,y,z),(rx,ry,rz),random.choice(stone_cols),7,4,random.uniform(0,3))
    # Organic moss edge lobes, kept inset from the stone collar.
    moss_cols=[(0.28,0.52,0.20),(0.35,0.60,0.23),(0.42,0.68,0.27)]
    for i in range(22):
        a=2*math.pi*i/22+random.uniform(-0.05,0.05)
        x=cx+math.cos(a)*0.392; y=cy+math.sin(a)*0.389
        add_ellipsoid(g,(x,y,1.982+random.uniform(-0.010,0.010)),(random.uniform(0.065,0.092),random.uniform(0.060,0.085),random.uniform(0.045,0.060)),random.choice(moss_cols),7,4,random.uniform(0,3))
    objs.append(g.object('StonePillarDetailTuftsFlowersStones',detail_mat,smooth=True,weighted=False))
    finish(objs,'stone-pillar-n1-candidate-v2')

which=sys.argv[sys.argv.index('--')+1]
if which=='ground': build_ground()
elif which=='pillar': build_pillar()
else: raise ValueError(which)
