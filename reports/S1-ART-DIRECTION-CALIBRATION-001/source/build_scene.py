#!/usr/bin/env python3
# YLJ S1 ART DIRECTION CALIBRATION 001 - reproducible procedural scene
# Usage: blender -b --python build_scene.py -- <build|stills|anim|export|stats> [args]
# stills: blender -b scene.blend --python build_scene.py -- stills <preview|final> <outdir> [shot,...]
# Fixed seed. Offline Cycles render sample only; NOT Creator/WeChat/device evidence.
import bpy, bmesh, math, random, sys, os, json
from mathutils import Vector, Matrix, Euler

SEED = 20261229
random.seed(SEED)
ROOT = os.path.dirname(os.path.abspath(__file__))
SHEEP_GLB = os.environ.get("YLJ_SHEEP","/home/hatch/workspace/kaggle-game/triposg/out/sheep-runtime-v19.glb")
TEXDIR = os.environ.get("YLJ_TEXDIR","/home/hatch/workspace/tools/polyhaven")
argv = sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else ["build"]
MODE = argv[0] if argv else "build"

# ---------- deterministic value noise ----------
def _hash(ix, iy, iz=0):
    n = (ix*374761393 + iy*668265263 + iz*1274126177) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
    return ((n ^ (n >> 16)) & 0xffff) / 65535.0
def vnoise(x, y, z=0.0):
    ix, iy, iz = math.floor(x), math.floor(y), math.floor(z)
    fx, fy, fz = x-ix, y-iy, z-iz
    sx, sy, sz = fx*fx*(3-2*fx), fy*fy*(3-2*fy), fz*fz*(3-2*fz)
    def L(a,b,t): return a+(b-a)*t
    return L(L(L(_hash(ix,iy,iz),_hash(ix+1,iy,iz),sx),L(_hash(ix,iy+1,iz),_hash(ix+1,iy+1,iz),sx),sy),
             L(L(_hash(ix,iy,iz+1),_hash(ix+1,iy,iz+1),sx),L(_hash(ix,iy+1,iz+1),_hash(ix+1,iy+1,iz+1),sx),sy),sz)
def fbm(x, y, z=0.0, octs=3):
    a, f, s, tot = 0.5, 1.0, 0.0, 0.0
    for _ in range(octs):
        s += a*vnoise(x*f, y*f, z*f); tot += a; a *= 0.5; f *= 2.1
    return s/tot
def clamp(v,a,b): return max(a,min(b,v))
def sstep(a,b,v):
    t = clamp((v-a)/(b-a),0,1); return t*t*(3-2*t)

# ---------- terrain height (single source of truth for placement) ----------
def path_y(x): return 0.9*math.sin((x+16)*0.20) - 0.4
def ground_z(x, y):
    dome = 0.85*max(0.0, 1-(x/18.5)**2-(y/9.0)**2)
    bumps = (fbm(x*0.16+7, y*0.16+3)-0.5)*1.1 + (fbm(x*0.55, y*0.55)-0.5)*0.28
    plateau = 0.85*sstep(8.5, 12.5, x)          # zone4 raised rescue terrace
    hill3 = 0.55*math.exp(-((x-5.5)**2+(y-3.5)**2)/14.0)
    channel = -1.55*math.exp(-((x+2.0)/1.35)**2) * sstep(-8.5,-5.5,y)  # river channel, opens at south edge
    pond = -0.7*math.exp(-((x-6.8)**2+(y+3.4)**2)/3.2)
    z = dome + bumps + plateau + hill3 + channel + pond
    # flatten near path for readability (not across channel)
    d = abs(y-path_y(x))
    flat = dome*0.55 + plateau + hill3*0.4 - 0.15
    w = (1-sstep(0.9, 2.2, d)) * sstep(1.2, 2.4, abs(x+2.0))
    z = z*(1-w) + flat*w
    # edge falloff
    e = (x/17.5)**2 + (y/8.2)**2
    z -= 1.5*sstep(0.78, 1.05, e)
    return z

# ---------- materials (all procedural nodes, no external textures) ----------
def srgb(c): return tuple(min(1.0,max(0.0,v))**2.2 for v in c)
def principled(nt):
    return next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')
def make_mat(name, base, rough=0.85, metallic=0.0, noise_cols=None, noise_scale=4.0,
             bump=0.25, wave=None, alpha=1.0, emission=None, rough_var=0.25, image=None, image_mix=0.35):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; bsdf = principled(nt)
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metallic
    if 'Alpha' in bsdf.inputs: bsdf.inputs['Alpha'].default_value = alpha
    if alpha < 1.0:
        m.surface_render_method = 'DITHERED' if hasattr(m,'surface_render_method') else m.surface_render_method
    tex = nt.nodes.new('ShaderNodeTexCoord')
    if noise_cols or wave:
        ramp = nt.nodes.new('ShaderNodeValToRGB')
        cols = noise_cols or [base, base]
        ramp.color_ramp.elements[0].position = 0.0
        ramp.color_ramp.elements[0].color = (*srgb(cols[0]),1)
        ramp.color_ramp.elements[1].position = 1.0
        ramp.color_ramp.elements[1].color = (*srgb(cols[-1]),1)
        for i,c in enumerate(cols[1:-1]):
            el = ramp.color_ramp.elements.new((i+1)/(len(cols)-1)); el.color = (*srgb(c),1)
        if image and os.path.exists(image):
            # Poly Haven CC0 detail layer (sRGB base color), object-space repeat;
            # procedural ramp stays the art-direction color, photo only adds micro detail.
            img=bpy.data.images.load(image)
            it=nt.nodes.new('ShaderNodeTexImage'); it.image=img
            it.extension='REPEAT'
            imp=nt.nodes.new('ShaderNodeMapping')
            imp.inputs['Scale'].default_value=(0.14,0.14,0.14)
            nt.links.new(tex.outputs['Object'], imp.inputs['Vector'])
            nt.links.new(imp.outputs['Vector'], it.inputs['Vector'])
            mix=nt.nodes.new('ShaderNodeMixRGB'); mix.blend_type='MULTIPLY'
            mix.inputs['Fac'].default_value=image_mix
            nt.links.new(ramp.outputs['Color'], mix.inputs['Color1'])
            nt.links.new(it.outputs['Color'], mix.inputs['Color2'])
            nt.links.new(mix.outputs['Color'], bsdf.inputs['Base Color'])
        else:
            nt.links.new(ramp.outputs['Color'], bsdf.inputs['Base Color'])
        if wave:
            wv = nt.nodes.new('ShaderNodeTexWave')
            wv.wave_type = wave.get('type','BANDS'); wv.bands_direction = wave.get('dir','X')
            if wave.get('rings'): wv.rings_direction = wave['rings']
            wv.inputs['Scale'].default_value = wave.get('scale',6.0)
            wv.inputs['Distortion'].default_value = wave.get('dist',3.0)
            wv.inputs['Detail'].default_value = 4.0
            wv.inputs['Detail Scale'].default_value = 2.0
            mp = nt.nodes.new('ShaderNodeMapping')
            mp.inputs['Scale'].default_value = wave.get('mscale',(1,1,1))
            nt.links.new(tex.outputs['Object'], mp.inputs['Vector'])
            nt.links.new(mp.outputs['Vector'], wv.inputs['Vector'])
            nt.links.new(wv.outputs['Fac'], ramp.inputs['Fac'])
            src = wv.outputs['Fac']
        else:
            nz = nt.nodes.new('ShaderNodeTexNoise')
            nz.inputs['Scale'].default_value = noise_scale
            nz.inputs['Detail'].default_value = 5.0
            nz.inputs['Roughness'].default_value = 0.75
            mp = nt.nodes.new('ShaderNodeMapping')
            mp.inputs['Scale'].default_value = (1,1,1)
            nt.links.new(tex.outputs['Object'], mp.inputs['Vector'])
            nt.links.new(mp.outputs['Vector'], nz.inputs['Vector'])
            nt.links.new(nz.outputs['Fac'], ramp.inputs['Fac'])
            src = nz.outputs['Fac']
        if bump > 0:
            bp = nt.nodes.new('ShaderNodeBump')
            bp.inputs['Strength'].default_value = bump
            bp.inputs['Distance'].default_value = 0.06
            nt.links.new(src, bp.inputs['Height'])
            nt.links.new(bp.outputs['Normal'], bsdf.inputs['Normal'])
        if rough_var > 0:
            mr = nt.nodes.new('ShaderNodeMapRange')
            mr.inputs['From Min'].default_value = 0.0; mr.inputs['From Max'].default_value = 1.0
            mr.inputs['To Min'].default_value = clamp(rough-rough_var,0.05,1)
            mr.inputs['To Max'].default_value = clamp(rough+rough_var,0.05,1)
            nt.links.new(src, mr.inputs['Value'])
            nt.links.new(mr.outputs['Result'], bsdf.inputs['Roughness'])
    else:
        bsdf.inputs['Base Color'].default_value = (*srgb(base),1)
    if emission:
        bsdf.inputs['Emission Color'].default_value = (*srgb(emission),1)
        bsdf.inputs['Emission Strength'].default_value = 0.35
    return m

def mats():
    M = {}
    M['grass_ground'] = make_mat('grass_ground',(0.16,0.42,0.10),0.95,
        noise_cols=[(0.06,0.30,0.05),(0.16,0.52,0.10),(0.40,0.68,0.16),(0.66,0.72,0.26)],noise_scale=3.2,bump=0.5,
        image=os.path.join(TEXDIR,'aerial_grass_rock_diff_1k.jpg'),image_mix=0.38)
    M['cliff'] = make_mat('cliff_rock',(0.42,0.30,0.20),0.95,
        noise_cols=[(0.23,0.16,0.11),(0.45,0.32,0.20),(0.62,0.48,0.32),(0.36,0.30,0.24)],noise_scale=3.0,bump=0.8,
        wave={'type':'BANDS','dir':'Z','scale':2.2,'dist':6.0},
        image=os.path.join(TEXDIR,'aerial_rocks_01_diff_1k.jpg'),image_mix=0.42)
    M['dirt'] = make_mat('dirt_path',(0.55,0.40,0.24),0.98,
        noise_cols=[(0.36,0.25,0.14),(0.58,0.42,0.25),(0.72,0.57,0.36)],noise_scale=5.0,bump=0.5)
    M['stone'] = make_mat('stone_slab',(0.55,0.53,0.48),0.9,
        noise_cols=[(0.34,0.34,0.32),(0.56,0.54,0.49),(0.72,0.69,0.62)],noise_scale=6.0,bump=0.6)
    M['rock'] = make_mat('rock',(0.48,0.45,0.40),0.92,
        noise_cols=[(0.20,0.19,0.17),(0.40,0.38,0.34),(0.58,0.54,0.47),(0.34,0.38,0.28)],noise_scale=4.5,bump=0.85)
    M['wood'] = make_mat('wood_plank',(0.48,0.29,0.14),0.78,
        noise_cols=[(0.42,0.24,0.11),(0.66,0.42,0.22),(0.85,0.62,0.38),(0.55,0.35,0.18)],bump=0.45,
        wave={'type':'BANDS','dir':'X','scale':5.0,'dist':4.0,'mscale':(1,3,1)})
    M['wood_dark'] = make_mat('wood_dark',(0.34,0.19,0.09),0.82,
        noise_cols=[(0.28,0.15,0.07),(0.50,0.30,0.16),(0.68,0.46,0.26)],bump=0.5,
        wave={'type':'BANDS','dir':'X','scale':5.0,'dist':4.0,'mscale':(1,3,1)})
    M['wood_red'] = make_mat('wood_red_crate',(0.55,0.16,0.10),0.72,
        noise_cols=[(0.34,0.08,0.05),(0.60,0.18,0.11),(0.78,0.32,0.18)],bump=0.4,
        wave={'type':'BANDS','dir':'X','scale':5.0,'dist':3.0,'mscale':(1,3,1)})
    M['bark'] = make_mat('bark',(0.36,0.22,0.12),0.95,
        noise_cols=[(0.16,0.09,0.05),(0.38,0.23,0.12),(0.58,0.40,0.22)],bump=0.9,
        wave={'type':'BANDS','dir':'X','scale':9.0,'dist':8.0,'mscale':(3,1,1)})
    M['stump_top'] = make_mat('stump_rings',(0.78,0.60,0.38),0.85,
        noise_cols=[(0.55,0.36,0.18),(0.82,0.64,0.40),(0.66,0.45,0.24),(0.88,0.72,0.48)],bump=0.35,
        wave={'type':'RINGS','rings':'Z','scale':6.0,'dist':0.6})
    M['rope'] = make_mat('rope',(0.62,0.48,0.30),0.95,
        noise_cols=[(0.52,0.38,0.22),(0.78,0.62,0.40),(0.92,0.78,0.56)],noise_scale=18.0,bump=0.8)
    M['leaf'] = make_mat('leaf_canopy',(0.14,0.40,0.10),0.9,
        noise_cols=[(0.04,0.22,0.05),(0.13,0.42,0.10),(0.34,0.60,0.16),(0.58,0.66,0.24)],noise_scale=16.0,bump=1.6)
    M['leaf_light'] = make_mat('leaf_light',(0.25,0.52,0.14),0.9,
        noise_cols=[(0.09,0.32,0.07),(0.28,0.56,0.15),(0.55,0.72,0.26)],noise_scale=16.0,bump=1.6)
    M['blade'] = make_mat('grass_blade',(0.18,0.48,0.11),0.85,
        noise_cols=[(0.06,0.30,0.06),(0.20,0.52,0.12),(0.48,0.68,0.20)],noise_scale=3.0,bump=0.15)
    M['moss'] = make_mat('moss',(0.16,0.44,0.12),0.98,
        noise_cols=[(0.05,0.26,0.06),(0.18,0.48,0.13),(0.42,0.62,0.20)],noise_scale=9.0,bump=0.8)
    M['spring_red'] = make_mat('spring_red_metal',(0.62,0.08,0.05),0.32,metallic=0.85,
        noise_cols=[(0.50,0.05,0.04),(0.78,0.12,0.07),(0.95,0.32,0.18)],noise_scale=6.0,bump=0.15,rough_var=0.12)
    M['iron'] = make_mat('iron_dark',(0.22,0.20,0.19),0.45,metallic=0.9,
        noise_cols=[(0.10,0.09,0.09),(0.26,0.24,0.22),(0.45,0.36,0.26)],noise_scale=7.0,bump=0.3,rough_var=0.2)
    M['bronze'] = make_mat('bell_bronze',(0.62,0.42,0.16),0.28,metallic=1.0,
        noise_cols=[(0.40,0.25,0.08),(0.68,0.46,0.18),(0.92,0.70,0.32)],noise_scale=5.0,bump=0.12,rough_var=0.1)
    M['water'] = make_mat('water_surface',(0.05,0.42,0.58),0.12,alpha=0.82,
        noise_cols=[(0.01,0.24,0.46),(0.05,0.46,0.64),(0.30,0.72,0.80)],noise_scale=4.0,bump=0.35,rough_var=0.08)
    M['falls'] = make_mat('waterfall',(0.20,0.55,0.78),0.18,alpha=0.82,
        noise_cols=[(0.01,0.22,0.48),(0.08,0.44,0.72),(0.55,0.82,0.94)],bump=0.7,rough_var=0.08,
        wave={'type':'BANDS','dir':'X','scale':26.0,'dist':9.0,'mscale':(3.0,0.30,1)})
    M['foam'] = make_mat('foam',(0.95,0.98,1.0),0.55,
        noise_cols=[(0.75,0.88,0.95),(0.97,0.99,1.0)],noise_scale=8.0,bump=0.4)
    M['cloud'] = make_mat('cloud',(0.97,0.98,1.0),1.0,emission=(0.9,0.94,1.0),
        noise_cols=[(0.82,0.88,0.97),(1.0,1.0,1.0)],noise_scale=2.0,bump=0.2)
    M['mountain'] = make_mat('mountain_far',(0.30,0.44,0.62),0.95,
        noise_cols=[(0.42,0.55,0.72),(0.58,0.70,0.85),(0.78,0.86,0.94)],noise_scale=0.10,bump=0.5)
    M['goose_wing'] = make_mat('goose_wing',(0.78,0.76,0.72),0.85,
        noise_cols=[(0.58,0.56,0.52),(0.82,0.80,0.76)],noise_scale=7.0,bump=0.35)
    M['goose'] = make_mat('goose_white',(0.96,0.95,0.92),0.75,
        noise_cols=[(0.82,0.82,0.80),(0.98,0.97,0.94)],noise_scale=6.0,bump=0.25)
    M['beak'] = make_mat('beak_orange',(0.92,0.52,0.08),0.5,
        noise_cols=[(0.75,0.36,0.04),(0.96,0.60,0.12)],noise_scale=5.0,bump=0.15)
    M['eye'] = make_mat('eye_black',(0.02,0.02,0.02),0.15)
    M['scarf'] = make_mat('scarf_red',(0.68,0.10,0.10),0.9,
        noise_cols=[(0.45,0.05,0.05),(0.72,0.13,0.12),(0.85,0.30,0.22)],noise_scale=8.0,bump=0.5)
    M['cap_blue'] = make_mat('cap_blue',(0.10,0.32,0.62),0.8,
        noise_cols=[(0.05,0.20,0.45),(0.14,0.40,0.72)],noise_scale=5.0,bump=0.3)
    M['tent'] = make_mat('tent_canvas',(0.72,0.58,0.38),0.95,
        noise_cols=[(0.50,0.38,0.22),(0.76,0.62,0.42)],noise_scale=4.0,bump=0.4)
    for nm,col in [('pink',(0.95,0.45,0.62)),('yellow',(0.98,0.80,0.25)),('purple',(0.55,0.32,0.85)),
                   ('white',(0.97,0.96,0.92)),('red',(0.85,0.12,0.14)),('orange',(0.96,0.55,0.18))]:
        M['flower_'+nm] = make_mat('flower_'+nm, col, 0.65,
            noise_cols=[tuple(c*0.7 for c in col), col, tuple(min(1,c*1.15+0.08) for c in col)],
            noise_scale=6.0, bump=0.2)
    return M

# ---------- geometry helpers ----------
class Accum:
    """Merge many transformed copies into one mesh (instance-like, low object count)."""
    def __init__(self): self.v=[]; self.f=[]
    def add(self, verts, faces, mat4=None):
        base=len(self.v)
        for p in verts:
            q = mat4 @ Vector(p) if mat4 else Vector(p)
            self.v.append(tuple(q))
        for fc in faces: self.f.append(tuple(base+i for i in fc))
    def build(self, name, mat, smooth=True):
        return mesh_obj(name, self.v, self.f, mat, smooth)

def mesh_obj(name, verts, faces, mat=None, smooth=True, loc=(0,0,0)):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces); me.update()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    ob.location = loc
    if mat: me.materials.append(mat)
    if smooth:
        for p in me.polygons: p.use_smooth = True
    return ob

def box(name, loc, dims, mat, rot=(0,0,0), bevel=0.012):
    bpy.ops.mesh.primitive_cube_add(location=loc)
    ob = bpy.context.active_object; ob.name = name
    ob.dimensions = dims; ob.rotation_euler = rot
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if mat: ob.data.materials.append(mat)
    if bevel and min(dims) > bevel*2.2:
        md = ob.modifiers.new('bev','BEVEL'); md.width = bevel; md.segments = 2
    return ob

def ellipsoid(name, loc, radii, mat, seed=0, disp=0.16, seg=18, rings=12, rot=(0,0,0), flat_bottom=False):
    verts=[]; faces=[]
    for i in range(rings+1):
        phi = math.pi*i/rings
        for j in range(seg):
            th = 2*math.pi*j/seg
            d = Vector((math.sin(phi)*math.cos(th), math.sin(phi)*math.sin(th), math.cos(phi)))
            n = 1.0 + disp*(fbm(d.x*1.6+seed, d.y*1.6+seed*0.7, d.z*1.6)-0.5)*2
            p = Vector((d.x*radii[0]*n, d.y*radii[1]*n, d.z*radii[2]*n))
            if flat_bottom: p.z = max(p.z, -radii[2]*0.55)
            verts.append(tuple(p))
    for i in range(rings):
        for j in range(seg):
            a=i*seg+j; b=i*seg+(j+1)%seg; c=(i+1)*seg+j; e=(i+1)*seg+(j+1)%seg
            faces.append((a,c,e,b))
    ob = mesh_obj(name, verts, faces, mat, True, loc)
    ob.rotation_euler = rot
    return ob

def tube(name, points, r0, r1, mat, seg=8, cap=True):
    pts=[Vector(p) for p in points]; verts=[]; faces=[]
    for i,p in enumerate(pts):
        t = i/max(1,len(pts)-1); r = r0+(r1-r0)*t
        d = (pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)])
        if d.length==0: d=Vector((0,0,1))
        d.normalize()
        u = d.cross(Vector((0,0,1)))
        if u.length<0.1: u = d.cross(Vector((1,0,0)))
        u.normalize(); v = d.cross(u)
        for j in range(seg):
            a=2*math.pi*j/seg
            q = p + (u*math.cos(a)+v*math.sin(a))*r*(1+0.10*(fbm(p.x*3+j,p.y*3)-0.5))
            verts.append(tuple(q))
    for i in range(len(pts)-1):
        for j in range(seg):
            a=i*seg+j; b=i*seg+(j+1)%seg; c=(i+1)*seg+j; e=(i+1)*seg+(j+1)%seg
            faces.append((a,b,e,c))
    if cap:
        ci=len(verts); verts.append(tuple(pts[-1]+Vector((0,0,0.01))))
        for j in range(seg): faces.append(((len(pts)-1)*seg+j,(len(pts)-1)*seg+(j+1)%seg,ci))
    return mesh_obj(name, verts, faces, mat, True)

def curve_obj(name, points, radius, mat, cyclic=False, bevel_res=2):
    cu = bpy.data.curves.new(name,'CURVE'); cu.dimensions='3D'
    cu.bevel_depth = radius; cu.bevel_resolution = bevel_res
    sp = cu.splines.new('POLY'); sp.points.add(len(points)-1)
    for i,p in enumerate(points): sp.points[i].co = (*p,1.0)
    sp.use_cyclic_u = cyclic
    ob = bpy.data.objects.new(name, cu)
    bpy.context.collection.objects.link(ob)
    if mat: cu.materials.append(mat)
    return ob

def catenary(a, b, sag, n=14):
    a,b=Vector(a),Vector(b); pts=[]
    for i in range(n+1):
        t=i/n; p=a.lerp(b,t); p.z -= sag*4*t*(1-t); pts.append(tuple(p))
    return pts

def knot(loc, s, M, name='knot'):
    ellipsoid(name, loc, (s*1.25,s,s*0.85), M['rope'], seed=random.uniform(0,9), disp=0.28, seg=10, rings=7)
    a=random.uniform(0,6.28)
    curve_obj(name+'_tail', [loc,(loc[0]+math.cos(a)*s*1.6,loc[1]+math.sin(a)*s*1.6,loc[2]-s*1.3),
                             (loc[0]+math.cos(a+0.6)*s*2.2,loc[1]+math.sin(a+0.6)*s*2.2,loc[2]-s*2.4)], s*0.34, M['rope'])

def avoid(x,y,path_d=1.15):
    if abs(y-path_y(x))<path_d and abs(x+2.0)>1.7: return True
    if abs(x+2.0)<1.55: return True
    if (x/17.2)**2+(y/7.9)**2>0.94: return True
    return False

# ---------- scene builders ----------
def build_terrain(M):
    NX, NY = 120, 58
    verts=[]; faces=[]; idx={}
    for iy in range(NY+1):
        for ix in range(NX+1):
            x=-18+36*ix/NX; y=-8.6+17.2*iy/NY
            if (x/18.0)**2+(y/8.6)**2>1.0: continue
            idx[(ix,iy)]=len(verts)
            verts.append((x,y,ground_z(x,y)))
    for iy in range(NY):
        for ix in range(NX):
            q=[idx.get((ix,iy)),idx.get((ix+1,iy)),idx.get((ix+1,iy+1)),idx.get((ix,iy+1))]
            if None not in q: faces.append(tuple(q))
    mesh_obj('terrain', verts, faces, M['grass_ground'], True)
    # cliff skirt: displaced elliptical lathe under rim
    verts=[]; faces=[]; SEG=110; rows=[(1.0,0.25),(0.99,-1.1),(0.94,-2.6),(0.84,-4.2),(0.66,-5.8),(0.40,-7.2),(0.0,-8.2)]
    for ri,(rs,dz) in enumerate(rows):
        for j in range(SEG):
            a=2*math.pi*j/SEG
            x=math.cos(a)*18.0*rs; y=math.sin(a)*8.6*rs
            top = ground_z(clamp(x,-17.4,17.4), clamp(y,-8.0,8.0))
            n = 1+0.10*(fbm(math.cos(a)*3+ri*0.8, math.sin(a)*3)-0.5)*2
            verts.append((x*n, y*n, (top if ri==0 else -0.6)+dz))
    for ri in range(len(rows)-1):
        for j in range(SEG):
            a=ri*SEG+j; b=ri*SEG+(j+1)%SEG; c=(ri+1)*SEG+j; e=(ri+1)*SEG+(j+1)%SEG
            faces.append((a,b,e,c))
    mesh_obj('cliff', verts, faces, M['cliff'], True)
    # dirt ribbon + stone slabs along path
    verts=[]; faces=[]; N=90
    for i in range(N+1):
        x=-15.5+30.5*i/N; y=path_y(x)
        for s in (-0.85,0.85):
            verts.append((x, y+s, ground_z(x,y+s)+0.035))
    for i in range(N):
        if abs((-15.5+30.5*i/N)+2.0)<1.9: continue
        a=2*i; faces.append((a,a+1,a+3,a+2))
    mesh_obj('dirt_path', verts, faces, M['dirt'], True)
    slab_acc=Accum()
    for i in range(64):
        x=-15.2+30.0*i/63+random.uniform(-0.12,0.12)
        if abs(x+2.0)<2.0: continue
        y=path_y(x)+random.uniform(-0.38,0.38)
        r=random.uniform(0.24,0.38)
        # flattened displaced disc
        vv=[]; ff=[]; SEG2=9
        vv.append((0,0,0.11))
        for j in range(SEG2):
            a=2*math.pi*j/SEG2; rr=r*(0.8+0.4*fbm(j*1.3,x))
            vv.append((math.cos(a)*rr, math.sin(a)*rr*0.8, 0.03))
        for j in range(SEG2): ff.append((0,1+j,1+(j+1)%SEG2))
        m4=Matrix.Translation((x,y,ground_z(x,y)+0.045)) @ Euler((0,0,random.uniform(0,3))).to_matrix().to_4x4()
        slab_acc.add(vv,ff,m4)
    slab_acc.build('stone_slabs', M['stone'], True)

def build_vegetation(M):
    # grass blades: bent tapered strip, merged in 4x3 chunks for phased wind
    blade_v=[(-0.026,0,0),(0.026,0,0),(-0.021,0.02,0.34),(0.021,0.02,0.34),
             (-0.016,0.07,0.66),(0.016,0.07,0.66),(0,0.15,1.0)]
    blade_f=[(0,1,3,2),(2,3,5,4),(4,5,6)]
    chunks={}
    placed=0; tries=0
    while placed<18000 and tries<110000:
        tries+=1
        x=random.uniform(-17,17); y=random.uniform(-8.1,8.1)
        if (x/17.4)**2+(y/8.3)**2>0.97: continue
        # clumping: density noise -> sparse/dense patches; tall at edges like promo
        dens=fbm(x*0.35+20,y*0.35)
        if random.random()>0.25+dens*1.05: continue
        dpath=abs(y-path_y(x))
        if dpath<0.45 and abs(x+2)>1.8: continue
        if abs(x+2)<1.5: continue
        edge=sstep(0.55,0.95,(x/17.4)**2+(y/8.3)**2)
        h=random.uniform(0.16,0.36)+edge*random.uniform(0.14,0.42)
        if random.random()<0.10: h*=1.45  # tall tufts
        key=(int((x+18)//9), int((y+9)//6))
        acc=chunks.setdefault(key,Accum())
        m4=(Matrix.Translation((x,y,ground_z(x,y)-0.02))
            @ Euler((random.uniform(-0.22,0.22),random.uniform(-0.22,0.22),random.uniform(0,6.28))).to_matrix().to_4x4()
            @ Matrix.Diagonal((random.uniform(0.8,1.5),1,h,1)))
        acc.add(blade_v,blade_f,m4); placed+=1
    print('GRASS_BLADES',placed)
    for (cx,cy),acc in sorted(chunks.items()):
        ob=acc.build(f'grass_chunk_{cx}_{cy}', M['blade'], False)
        ob.data.materials[0]=M['blade']
        # double-sided look via material already; store phase
        ob['wind_phase']=random.uniform(0,6.28)
    # flowers: clustered patches, stems + petal discs merged per color
    stem_acc=Accum(); petal_acc={c:Accum() for c in ['pink','yellow','purple','white','red','orange']}
    centers=[]
    for _ in range(70):
        for _try in range(30):
            x=random.uniform(-16,16); y=random.uniform(-7.4,7.4)
            if not avoid(x,y,1.25): centers.append((x,y)); break
    centers += [(-9.6,-3.4),(-6.2,2.8),(-4.4,-3.8),(0.8,3.2),(4.2,-3.6),(8.6,2.6),(11.5,-3.2),(14.2,2.8)]
    nf=0
    for (cx,cy) in centers:
        col=random.choice(list(petal_acc.keys()))
        for _ in range(random.randint(7,16)):
            x=cx+random.gauss(0,0.55); y=cy+random.gauss(0,0.42)
            if avoid(x,y,0.95): continue
            z=ground_z(x,y); h=random.uniform(0.22,0.42)
            stem_acc.add([(-0.014,0,0),(0.014,0,0),(0,0,h)],[(0,1,2)],
                         Matrix.Translation((x,y,z)))
            r=random.uniform(0.052,0.085); vv=[]; ff=[]
            for j in range(6):
                a=2*math.pi*j/6
                vv.append((math.cos(a)*r,math.sin(a)*r,0.012*math.sin(a*3)))
            vv.append((0,0,0.03))
            for j in range(6): ff.append((6,j,(j+1)%6))
            m4=Matrix.Translation((x,y,z+h)) @ Euler((random.uniform(-0.5,0.5),random.uniform(-0.5,0.5),random.uniform(0,3))).to_matrix().to_4x4()
            petal_acc[col].add(vv,ff,m4); nf+=1
    print('FLOWERS',nf)
    stem_acc.build('flower_stems', M['blade'], False)
    for c,acc in petal_acc.items():
        if acc.v: acc.build('flowers_'+c, M['flower_'+c], False)
    # bushes + rocks merged variants
    bush_acc=Accum(); rock_acc=Accum()
    def blob(acc,x,y,z,rx,ry,rz,seed,disp=0.34):
        seg,rings=12,8; vv=[]; ff=[]
        for i in range(rings+1):
            phi=math.pi*i/rings
            for j in range(seg):
                th=2*math.pi*j/seg
                d=Vector((math.sin(phi)*math.cos(th),math.sin(phi)*math.sin(th),math.cos(phi)))
                n=1+disp*(fbm(d.x*1.8+seed,d.y*1.8,d.z*1.8)-0.5)*2
                vv.append((d.x*rx*n,d.y*ry*n,max(d.z*rz*n,-rz*0.5)))
        for i in range(rings):
            for j in range(seg):
                a=i*seg+j;b=i*seg+(j+1)%seg;c=(i+1)*seg+j;e=(i+1)*seg+(j+1)%seg
                ff.append((a,c,e,b))
        acc.add(vv,ff,Matrix.Translation((x,y,z)))
    nb=0
    for _ in range(64):
        x=random.uniform(-16.5,16.5); y=random.uniform(-7.6,7.6)
        if avoid(x,y,1.35): continue
        s=random.uniform(0.22,0.55)
        for k in range(random.randint(2,4)):
            blob(bush_acc,x+random.gauss(0,s*0.5),y+random.gauss(0,s*0.4),ground_z(x,y)+s*0.42,
                 s,s*0.85,s*0.62,random.uniform(0,20))
        nb+=1
    bush_acc.build('bushes', M['leaf_light'], True); print('BUSHES',nb)
    nr=0
    for _ in range(70):
        x=random.uniform(-16.8,16.8); y=random.uniform(-7.9,7.9)
        if avoid(x,y,1.2) and random.random()<0.8: continue
        s=random.uniform(0.16,0.62)
        blob(rock_acc,x,y,ground_z(x,y)+s*0.28,s,s*random.uniform(0.7,1.0),s*0.72,random.uniform(0,30),disp=0.42)
        nr+=1
    # hero rocks near waterfall / channel banks
    for (x,y,s) in [(-3.9,-4.6,0.9),(-0.2,-4.9,0.8),(-3.8,3.4,0.85),(-0.3,3.8,0.7),(7.6,-3.0,0.6)]:
        blob(rock_acc,x,y,ground_z(x,y)+s*0.3,s,s*0.85,s*0.75,random.uniform(0,30),disp=0.42)
    rock_acc.build('rocks', M['rock'], False); print('ROCKS',nr)

def build_tree(M,x,y,s=1.0,seed=0):
    z=ground_z(x,y)
    lean=random.uniform(-0.5,0.5); lean2=random.uniform(-0.3,0.3)
    pts=[(x,y,z-0.2),(x+lean*0.25,y+lean2*0.4,z+0.85*s),
         (x+lean*0.8,y+lean2,z+1.7*s),(x+lean*0.55,y+lean2*1.3,z+2.4*s)]
    tube('tree_trunk',pts,0.36*s,0.12*s,M['bark'],seg=10)
    # root flare + moss ring transition
    for k in range(5):
        a=k*1.26+seed
        tube('tree_root',[(x,y,z+0.42*s),(x+math.cos(a)*0.62*s,y+math.sin(a)*0.5*s,z+0.10*s),
                          (x+math.cos(a)*0.95*s,y+math.sin(a)*0.78*s,z-0.05)],0.15*s,0.045*s,M['bark'],seg=7)
    ellipsoid('tree_moss',(x,y,z+0.05),(0.85*s,0.7*s,0.14*s),M['moss'],seed=seed,disp=0.45,seg=14,rings=8)
    top=Vector(pts[-1]); mid=Vector(pts[2])
    clusters=[]
    for k in range(11):
        a=random.uniform(0,6.28); rr=random.uniform(0,1.35)*s
        cx=top.x+math.cos(a)*rr; cy=top.y+math.sin(a)*rr*0.78
        cz=top.z+random.uniform(0.05,1.25)*s - rr*0.22
        clusters.append((cx,cy,cz))
    for k,(cx,cy,cz) in enumerate(clusters):
        src = top if k%3 else mid
        end=Vector((cx,cy,cz-0.25*s))
        tube('tree_branch',[tuple(src),tuple(src.lerp(end,0.55)+Vector((0,0,0.18*s))),tuple(end)],
             0.10*s,0.035*s,M['bark'],seg=7)
        r=random.uniform(0.42,0.78)*s
        mat=[M['leaf'],M['leaf_light'],M['moss']][k%3]
        ellipsoid('canopy',(cx,cy,cz),(r,r*0.88,r*0.74),mat,
                  seed=seed+k*3.7,disp=0.62,seg=16,rings=11)
        # satellite leaf puffs break the sphere silhouette
        for j in range(4):
            a=random.uniform(0,6.28)
            ellipsoid('canopy_puff',(cx+math.cos(a)*r*0.85,cy+math.sin(a)*r*0.7,cz+random.uniform(-0.1,0.35)*s),
                      (r*0.45,r*0.4,r*0.36),M['leaf_light'] if j else M['leaf'],
                      seed=seed+k*7+j,disp=0.72,seg=12,rings=8)
def build_trees(M):
    spots=[(-14.5,3.6,1.15),(-12.6,-5.1,0.8),(-8.6,4.3,1.25),(-9.6,-5.7,0.62),
           (1.6,4.6,1.2),(4.6,4.2,1.0),(7.8,4.4,1.3),(9.7,-5.2,0.8),
           (13.8,4.2,1.2),(15.8,-3.8,0.9),(-15.9,-3.4,0.85),(2.6,-5.5,0.7)]
    for i,(x,y,s) in enumerate(spots): build_tree(M,x,y,s,seed=i*2.7)

# ---------- props ----------
def crate(M,x,y,size=1.0,rot=0.0,red=False,tipped=False,zoff=0.0):
    z=ground_z(x,y)+zoff
    mat=M['wood_red'] if red else M['wood']
    dark=M['wood_dark']
    s=size; cz=z+s*0.5
    tilt=math.radians(78) if tipped else 0.0
    if tipped: cz=z+s*0.42
    def L(dx,dy,dz):
        ca,sa=math.cos(rot),math.sin(rot)
        return (x+dx*ca-dy*sa, y+dx*sa+dy*ca, cz+dz)
    # plank walls: 3 horizontal planks front/back, 3 sides, top planks
    for i,dz in enumerate((-s*0.32,0.0,s*0.32)):
        for sy in (-1,1):
            box('crate_plank',L(0,sy*s*0.47,dz),(s*0.96,s*0.07,s*0.28),mat,(tilt,0,rot))
        for sx in (-1,1):
            box('crate_plank',L(sx*s*0.47,0,dz),(s*0.07,s*0.88,s*0.28),mat,(tilt,0,rot))
    for i in range(3):
        box('crate_top',L(-s*0.32+i*s*0.32,0,s*0.48),(s*0.28,s*0.96,s*0.07),mat,(tilt,0,rot))
    # corner battens + edge frame
    for sx in (-1,1):
        for sy in (-1,1):
            box('crate_batten',L(sx*s*0.48,sy*s*0.48,0),(s*0.13,s*0.13,s*1.02),dark,(tilt,0,rot))
    for dz in (-s*0.48,s*0.48):
        for sy in (-1,1):
            box('crate_frame',L(0,sy*s*0.49,dz),(s*1.02,s*0.09,s*0.12),dark,(tilt,0,rot))
    # rope wrap: two loops + knot (promo signature)
    for axis in ('y','x'):
        pts=[]
        for k in range(25):
            a=2*math.pi*k/24
            if axis=='y': dx,dy,dz=math.cos(a)*s*0.56,0,math.sin(a)*s*0.56
            else: dx,dy,dz=0,math.cos(a)*s*0.56,math.sin(a)*s*0.56
            pts.append(L(dx,dy,dz))
        curve_obj('crate_rope',pts,s*0.048,M['rope'],cyclic=True)
    knot(L(s*0.52,-s*0.30,s*0.30),s*0.12,M,'crate_knot')
    return cz+s*0.55

def stump(M,x,y,s=1.0):
    z=ground_z(x,y)
    tube('stump',[(x,y,z-0.1),(x+0.05*s,y,z+0.55*s),(x-0.03*s,y+0.04*s,z+1.0*s)],0.58*s,0.50*s,M['bark'],seg=14)
    # top disc with rings + irregular rim
    vv=[(x-0.03*s,y+0.04*s,z+1.02*s)]; ff=[]
    for j in range(16):
        a=2*math.pi*j/16; r=0.50*s*(0.92+0.14*fbm(j*1.7,x))
        vv.append((x-0.03*s+math.cos(a)*r,y+0.04*s+math.sin(a)*r,z+1.0*s+0.02*math.sin(a*3)))
    for j in range(16): ff.append((0,1+j,1+(j+1)%16))
    mesh_obj('stump_top',vv,ff,M['stump_top'],True)
    ellipsoid('stump_moss',(x+0.38*s,y+0.24*s,z+1.02*s),(0.20*s,0.16*s,0.07*s),M['moss'],seed=x,disp=0.4,seg=12,rings=8)
    for k in range(4):
        a=k*1.57+0.4
        tube('stump_root',[(x,y,z+0.30*s),(x+math.cos(a)*0.75*s,y+math.sin(a)*0.65*s,z+0.02)],0.14*s,0.05*s,M['bark'],seg=7)
    pts=[(x+math.cos(2*math.pi*k/24)*0.60*s,y+math.sin(2*math.pi*k/24)*0.60*s,z+0.28*s) for k in range(25)]
    curve_obj('stump_rope',pts,0.045*s,M['rope'],cyclic=True)
    knot((x+0.55*s,y-0.25*s,z+0.28*s),0.09*s,M,'stump_knot')

def barrel(M,x,y,s=1.0):
    z=ground_z(x,y)
    tube('barrel',[(x,y,z),(x,y,z+0.45*s),(x,y,z+0.9*s)],0.34*s,0.30*s,M['wood'],seg=14)
    for dz in (0.16,0.72):
        pts=[(x+math.cos(2*math.pi*k/24)*0.37*s,y+math.sin(2*math.pi*k/24)*0.37*s,z+dz*s) for k in range(25)]
        curve_obj('barrel_hoop',pts,0.028*s,M['iron'],cyclic=True)

def helix(M,x,y,z0,h,r,mat,name='spring'):
    pts=[]
    turns=5.5; n=90
    for i in range(n+1):
        t=i/n; a=t*turns*2*math.pi
        pts.append((x+math.cos(a)*r,y+math.sin(a)*r,z0+t*h))
    return curve_obj(name,pts,r*0.26,mat,bevel_res=2)

def build_zone1(M):
    # crate array: mostly natural wood, red restrained (signal discipline)
    crate(M,-10.8,2.6,1.25,0.15,red=True)
    crate(M,-10.7,2.55,1.05,-0.08,red=False,zoff=1.22)
    crate(M,-9.3,3.1,1.0,0.4)
    crate(M,-11.9,0.9,0.95,-0.3)
    crate(M,-8.6,1.9,0.85,0.9,red=True)
    crate(M,-12.6,3.4,0.8,0.2)
    crate(M,-9.9,-1.9,0.9,0.5,tipped=True)   # return-trip trace: toppled crate
    crate(M,-7.4,3.6,0.75,-0.5)
    stump(M,-9.4,-3.6,1.15)
    stump(M,-13.8,-2.2,0.8)
    barrel(M,-12.2,-1.4,1.0); barrel(M,-11.5,-2.1,0.85)
    # haystack + straw spill
    ellipsoid('haystack',(-13.9,2.2,ground_z(-13.9,2.2)+0.42),(0.72,0.64,0.56),
              make_mat('straw',(0.78,0.62,0.28),0.95,noise_cols=[(0.55,0.40,0.16),(0.82,0.66,0.32),(0.95,0.82,0.48)],noise_scale=14.0,bump=0.7),
              seed=4,disp=0.3,seg=16,rings=11)
    # signpost (no text) + fence along path
    z=ground_z(-8.2,-0.6)
    tube('sign_post',[(-8.2,-0.6,z),(-8.15,-0.6,z+1.25)],0.07,0.055,M['wood_dark'],seg=8)
    box('sign_board',(-8.05,-0.6,z+1.12),(0.85,0.06,0.24),M['wood'],(0,0,0.12))
    box('sign_board2',(-8.28,-0.6,z+0.86),(0.65,0.06,0.20),M['wood'],(0,0,-0.35))
    for i in range(7):
        x=-14.5+i*1.35; y=path_y(x)-1.55; zz=ground_z(x,y)
        tube('fence_post',[(x,y,zz-0.05),(x+random.uniform(-0.05,0.05),y,zz+0.72)],0.06,0.05,M['wood_dark'],seg=7)
    # butterflies (memory point, animated)
    for i,(bx,by,col) in enumerate([(-9.6,-3.2,'pink'),(-6.0,2.6,'yellow')]):
        bz=ground_z(bx,by)+0.85
        for s in (-1,1):
            w=ellipsoid(f'butterfly{i}',(bx+s*0.11,by,bz),(0.13,0.09,0.02),M['flower_'+col],seed=i,disp=0.1,seg=10,rings=6)
            w.rotation_euler=(0,s*0.6,0)
            w['bfly']=i

def build_bridge(M):
    y0=path_y(-2.0)
    # thick planks across channel x -4.4..0.4, gentle arc
    plank_tops=[]
    for i in range(10):
        x=-4.3+i*0.52
        t=i/9; z=0.62+math.sin(t*math.pi)*0.42
        plank_tops.append((x,z))
        box('bridge_plank',(x,y0,z),(0.46,2.15,0.13),M['wood'] if i%3 else M['wood_dark'],
            (0,math.cos(t*math.pi)*0.10,random.uniform(-0.02,0.02)),bevel=0.02)
    # side beams + posts
    for sy in (-1,1):
        pts=[(x,y0+sy*0.92,z-0.14) for x,z in plank_tops]
        curve_obj('bridge_beam',pts,0.075,M['wood_dark'])
        for x in (-4.55,0.55):
            zz=ground_z(x,y0+sy*1.05)
            tube('bridge_post',[(x,y0+sy*1.05,zz-0.2),(x,y0+sy*1.05,zz+1.35)],0.13,0.11,M['bark'],seg=10)
            pts2=[(x+math.cos(2*math.pi*k/16)*0.16,y0+sy*1.05+math.sin(2*math.pi*k/16)*0.16,zz+1.05) for k in range(17)]
            curve_obj('post_rope',pts2,0.035,M['rope'],cyclic=True)
        # rope handrail catenary segments + knots at planks
        rail=[(x,y0+sy*0.98,z+0.78) for x,z in plank_tops]
        curve_obj('bridge_rope',rail,0.058,M['rope'])
        for x,z in plank_tops[::2]:
            knot((x,y0+sy*0.98,z+0.55),0.075,M,'bridge_knot')
            curve_obj('rope_drop',[(x,y0+sy*0.98,z+0.78),(x,y0+sy*1.0,z+0.1)],0.042,M['rope'])
    # red springs under bridge (signal) + standalone spring pad east bank
    for x in (-3.3,-2.0,-0.7):
        for sy in (-0.68,0.68):
            helix(M,x,y0+sy,-0.55,1.05,0.30,M['spring_red'],'bridge_spring')
            box('spring_base',(x,y0+sy,-0.62),(0.62,0.62,0.12),M['wood_dark'])
    sx,sy2=1.35,y0+1.9; sz=ground_z(sx,sy2)
    box('spring_pad_base',(sx,sy2,sz+0.09),(1.05,1.05,0.18),M['wood_dark'],bevel=0.03)
    helix(M,sx,sy2,sz+0.18,0.62,0.34,M['spring_red'],'pad_spring')
    box('spring_pad_top',(sx,sy2,sz+0.88),(1.0,1.0,0.14),M['wood'],bevel=0.03)
    # landing pad: pale disc + ring (route readability)
    lx,ly=2.9,y0+1.9; lz=ground_z(lx,ly)
    vv=[(lx,ly,lz+0.07)]; ff=[]
    for j in range(18):
        a=2*math.pi*j/18; vv.append((lx+math.cos(a)*0.85,ly+math.sin(a)*0.72,lz+0.05))
    for j in range(18): ff.append((0,1+j,1+(j+1)%18))
    mesh_obj('landing_pad',vv,ff,make_mat('landing_pale',(0.72,0.78,0.42),0.95,
        noise_cols=[(0.55,0.66,0.30),(0.80,0.85,0.50)],noise_scale=6.0,bump=0.3),True)

def build_water(M):
    # river ribbon in channel, flowing south to island edge
    verts=[]; faces=[]; N=40
    for i in range(N+1):
        y=5.0-13.4*i/N
        for s in (-1.12,1.12):
            verts.append((-2.0+s+0.12*math.sin(y*1.3+s),y,-0.52+0.03*math.sin(y*2.2)))
    for i in range(N):
        a=2*i; faces.append((a,a+1,a+3,a+2))
    w=mesh_obj('river',verts,faces,M['water'],True); w['anim_water']=1
    # upper pool behind sluice
    vv=[(-2.0,6.6,1.52)]; ff=[]
    for j in range(20):
        a=2*math.pi*j/20; vv.append((-2.0+math.cos(a)*1.7,6.6+math.sin(a)*1.25,1.50))
    for j in range(20): ff.append((0,1+j,1+(j+1)%20))
    mesh_obj('upper_pool',vv,ff,M['water'],True)
    # waterfall curved sheet
    verts=[]; faces=[]; NX,NZ=14,16
    for iz in range(NZ+1):
        t=iz/NZ
        z=1.55-t*2.15; y=5.05-math.sin(t*1.35)*0.85
        for ix in range(NX+1):
            x=-3.25+2.5*ix/NX
            bulge=0.16*math.sin(ix/NX*math.pi)*(0.4+t)
            verts.append((x,y-bulge+0.05*fbm(ix*0.8,iz*0.8),z))
    for iz in range(NZ):
        for ix in range(NX):
            a=iz*(NX+1)+ix; faces.append((a,a+1,a+NX+2,a+NX+1))
    f=mesh_obj('waterfall',verts,faces,M['falls'],True); f['anim_falls']=1
    # second offset sheet + side rivulets = volume, not one board
    for dx,dy,wd in ((-0.55,-0.22,0.55),(0.62,-0.18,0.45)):
        vv2=[]; ff2=[]
        for iz in range(NZ+1):
            t=iz/NZ; z=1.55-t*2.15; y=5.05-math.sin(t*1.35)*0.85+dy
            for ix in range(7):
                vv2.append((-2.0+dx-wd+2*wd*ix/6, y-0.10*math.sin(ix/6*math.pi), z))
        for iz in range(NZ):
            for ix in range(6):
                a=iz*7+ix; ff2.append((a,a+1,a+8,a+7))
        mesh_obj('waterfall_sheet',vv2,ff2,M['falls'],True)
    # white flow streaks riding the falls surface
    for k in range(16):
        fx=-3.15+2.3*k/15+random.uniform(-0.05,0.05)
        pts=[]
        for iz in range(9):
            t=iz/8; pts.append((fx+0.05*math.sin(t*5+k),5.02-math.sin(t*1.35)*0.85-0.20-0.10*t,1.55-t*2.15))
        curve_obj('falls_streak',pts,0.028,M['foam'])
    # dark wet rock band behind falls
    ellipsoid('wet_rock',(-2.0,5.15,0.35),(1.75,0.55,1.35),
              make_mat('wet_rock',(0.16,0.18,0.16),0.35,noise_cols=[(0.08,0.10,0.09),(0.24,0.28,0.24),(0.14,0.22,0.18)],noise_scale=5.0,bump=0.7,rough_var=0.15),
              seed=4,disp=0.42,seg=18,rings=12)
    # sluice frame + raised gate + wheel
    for sx in (-3.55,-0.45):
        zz=ground_z(sx,5.3)
        tube('sluice_post',[(sx,5.3,zz-0.2),(sx,5.3,2.65)],0.16,0.13,M['wood_dark'],seg=10)
    box('sluice_beam',(-2.0,5.3,2.62),(3.6,0.24,0.26),M['wood_dark'],bevel=0.03)
    for i in range(5):
        box('gate_plank',(-3.05+i*0.53,5.28,2.05),(0.47,0.10,1.05),M['wood'],bevel=0.015)
    for dz in (1.72,2.38):
        box('gate_batten',(-2.0,5.20,dz),(2.75,0.08,0.16),M['iron'])
    for sx in (-3.55,-0.45):  # diagonal braces post->beam
        tube('sluice_brace',[(sx,5.3,1.15),(-2.0+(sx+2.0)*0.45,5.3,2.55)],0.07,0.06,M['wood_dark'],seg=8)
    for cx in (-2.9,-1.1):  # chains beam->gate top
        curve_obj('gate_chain',[(cx,5.28,2.62),(cx+0.05,5.24,2.35),(cx,5.28,2.58)],0.035,M['iron'])
    curve_obj('wheel_rope',[(0.05,4.55,2.15),(-0.5,5.0,2.6),(-1.1,5.28,2.62)],0.04,M['rope'])
    # wheel on east bank, facing south (camera)
    wx,wy,wz=0.05,4.55,1.55
    pts=[(wx+math.cos(2*math.pi*k/28)*0.62,wy,wz+math.sin(2*math.pi*k/28)*0.62) for k in range(29)]
    curve_obj('sluice_wheel',pts,0.085,M['wood_dark'],cyclic=True)
    for k in range(6):
        a=k*math.pi/3
        curve_obj('wheel_spoke',[(wx,wy,wz),(wx+math.cos(a)*0.62,wy,wz+math.sin(a)*0.62)],0.045,M['wood_dark'])
        box('wheel_tooth',(wx+math.cos(a+0.26)*0.72,wy,wz+math.sin(a+0.26)*0.72),(0.16,0.12,0.16),M['iron'],(0,-a,0))
    pts_b=[(wx+math.cos(2*math.pi*k/28)*0.62,wy+0.38,wz+math.sin(2*math.pi*k/28)*0.62) for k in range(29)]
    curve_obj('sluice_wheel_b',pts_b,0.07,M['wood_dark'],cyclic=True)
    for k in range(8):
        a=k*math.pi/4
        box('wheel_paddle',(wx+math.cos(a)*0.62,wy+0.19,wz+math.sin(a)*0.62),(0.30,0.38,0.07),M['wood'],(0,-a,0))
    tube('wheel_axle',[(wx,wy+0.35,wz),(wx,wy-0.25,wz)],0.09,0.09,M['iron'],seg=10)
    zz=ground_z(wx,wy+0.5)
    tube('wheel_post',[(wx,wy+0.5,zz-0.1),(wx,wy+0.35,wz)],0.12,0.10,M['wood_dark'],seg=9)
    # foam + splash at falls base (merged, animated bob)
    acc=Accum()
    for _ in range(140):
        x=random.uniform(-3.5,-0.5); y=random.uniform(3.1,4.5); r=random.uniform(0.09,0.30)
        seg,rings=8,5; vv=[]; ff=[]
        for i in range(rings+1):
            phi=math.pi*i/rings
            for j in range(seg):
                th=2*math.pi*j/seg
                vv.append((math.sin(phi)*math.cos(th)*r,math.sin(phi)*math.sin(th)*r,math.cos(phi)*r*0.55))
        for i in range(rings):
            for j in range(seg):
                a=i*seg+j;b=i*seg+(j+1)%seg;c=(i+1)*seg+j;e=(i+1)*seg+(j+1)%seg
                ff.append((a,c,e,b))
        acc.add(vv,ff,Matrix.Translation((x,y,-0.42+random.uniform(0,0.16))))
    foam=acc.build('falls_foam',M['foam'],True); foam['anim_foam']=1
    acc2=Accum()
    for _ in range(110):
        x=random.gauss(-2.0,0.8); y=random.gauss(3.9,0.35); z=random.uniform(-0.3,0.75); r=random.uniform(0.03,0.09)
        vv=[(r,0,0),(-r,0,0),(0,r,0),(0,-r,0),(0,0,r*1.6),(0,0,-r)]
        ff=[(4,0,2),(4,2,1),(4,1,3),(4,3,0),(5,2,0),(5,1,2),(5,3,1),(5,0,3)]
        acc2.add(vv,ff,Matrix.Translation((x,y,z)))
    sp=acc2.build('splash_drops',M['foam'],True); sp['anim_splash']=1
    # floating logs (return-route state change visual)
    for (x,y,rot) in [(-2.1,0.9,0.25),(-1.8,-3.4,-0.4)]:
        tube('float_log',[(x-math.cos(rot)*0.85,y-math.sin(rot)*0.85,-0.38),
                          (x,y,-0.33),(x+math.cos(rot)*0.85,y+math.sin(rot)*0.85,-0.38)],
             0.17,0.15,M['bark'],seg=10)
    # pond zone3 + reeds + lilies
    px,py=6.8,-3.4; pz=ground_z(px,py)+0.42
    vv=[(px,py,pz)]; ff=[]
    for j in range(22):
        a=2*math.pi*j/22; vv.append((px+math.cos(a)*1.85,py+math.sin(a)*1.35,pz-0.02))
    for j in range(22): ff.append((0,1+j,1+(j+1)%22))
    mesh_obj('pond',vv,ff,M['water'],True)
    for _ in range(26):
        a=random.uniform(0,6.28); x=px+math.cos(a)*random.uniform(1.5,2.0); y=py+math.sin(a)*random.uniform(1.1,1.5)
        z=ground_z(x,y); h=random.uniform(0.7,1.25)
        tube('reed',[(x,y,z),(x+random.uniform(-0.12,0.12),y,z+h)],0.022,0.010,M['blade'],seg=5)
    for _ in range(7):
        x=px+random.gauss(0,0.8); y=py+random.gauss(0,0.55)
        ellipsoid('lily',(x,y,pz+0.03),(0.26,0.22,0.035),M['leaf_light'],seed=x,disp=0.15,seg=12,rings=6)

def goose(M,x,y,rot=0.0,pose='alert'):
    z=ground_z(x,y); ca,sa=math.cos(rot),math.sin(rot)
    def L(dx,dy,dz): return (x+dx*ca-dy*sa, y+dx*sa+dy*ca, z+dz)
    body=ellipsoid('goose_body',L(0,0,0.52),(0.42,0.58,0.40),M['goose'],seed=x,disp=0.10,seg=18,rings=12)
    body.rotation_euler=(0,0,rot)
    tail=ellipsoid('goose_tail',L(0,0.58,0.72),(0.24,0.30,0.20),M['goose'],seed=y,disp=0.12,seg=12,rings=8)
    tail.rotation_euler=(-0.7,0,rot)
    for s in (-1,1):
        wing=ellipsoid('goose_wing',L(s*0.42,0.08,0.60),(0.11,0.46,0.28),M['goose_wing'],seed=x+s,disp=0.16,seg=12,rings=8)
        wing.rotation_euler=(0.25,0,rot)
    if pose=='alert':
        neck=[L(0,-0.42,0.60),L(0,-0.66,0.92),L(0,-0.50,1.30)]; head=L(0,-0.56,1.48)
    elif pose=='graze':
        neck=[L(0,-0.42,0.62),L(0,-0.72,0.95),L(0,-0.82,0.82)]; head=L(0,-0.88,0.88)
    else:
        neck=[L(0,-0.42,0.62),L(0.14,-0.55,0.95),L(0.30,-0.48,1.22)]; head=L(0.36,-0.46,1.34)
    tube('goose_neck',neck,0.15,0.11,M['goose'],seg=10)
    h=ellipsoid('goose_head',head,(0.19,0.26,0.19),M['goose'],seed=x+9,disp=0.06,seg=14,rings=10)
    h.rotation_euler=(0,0,rot)
    # beak forward (-Y local)
    bk=ellipsoid('goose_beak',L(head[0]-x if False else 0,0,0),(0.01,0.01,0.01),M['beak'],seg=6,rings=4) if False else None
    fwd=Vector((sa,-ca,0))  # local -Y in world
    bp=Vector(head)+fwd*0.26+Vector((0,0,-0.03))
    beak=ellipsoid('goose_beak',tuple(bp),(0.11,0.21,0.07),M['beak'],seed=1,disp=0.05,seg=12,rings=8)
    beak.rotation_euler=(0,0,rot)
    side=Vector((ca,sa,0))
    for s in (-1,1):
        ep=Vector(head)+side*s*0.15+fwd*0.10+Vector((0,0,0.05))
        ellipsoid('goose_eye',tuple(ep),(0.035,0.035,0.035),M['eye'],seg=8,rings=6)
    if pose!='sit':
        for s in (-1,1):
            tube('goose_leg',[L(s*0.16,0,0.30),L(s*0.16,0,0.03)],0.035,0.03,M['beak'],seg=6)
            box('goose_foot',L(s*0.16,-0.08,0.025),(0.16,0.26,0.04),M['beak'],(0,0,rot))

def build_zone3(M):
    goose(M,5.6,0.9,rot=2.6,pose='alert')    # stern goose facing path
    goose(M,7.4,2.2,rot=0.7,pose='graze')    # unbothered goose
    goose(M,4.6,2.9,rot=-0.8,pose='sit')
    # feather territory markers
    acc=Accum()
    for _ in range(60):
        x=random.gauss(6.0,1.9); y=random.gauss(1.2,1.5)
        if avoid(x,y,0.7): continue
        z=ground_z(x,y)+0.06
        vv=[(0,0,0),(0.16,0.05,0.02),(0.30,0,0.05),(0.16,-0.05,0.02)]
        ff=[(0,1,2),(0,2,3)]
        acc.add(vv,ff,Matrix.Translation((x,y,z))@Euler((0,0,random.uniform(0,6.28))).to_matrix().to_4x4())
    acc.build('feathers',M['goose'],False)
    stump(M,8.9,3.4,0.9)
    # rescue channel entrance: stone arch hint + pale edge stones
    for s in (-1,1):
        x,y=9.6,path_y(9.6)+s*1.35; z=ground_z(x,y)
        ellipsoid('channel_rock',(x,y,z+0.55),(0.62,0.55,0.85),M['rock'],seed=x+s,disp=0.4,seg=14,rings=10)

def build_zone4(M):
    # rescue terrace platform + morning bell tower (landmark, no light pillar)
    px,py=12.2,path_y(12.2); pz=ground_z(px,py)
    vv=[(px,py,pz+0.10)]; ff=[]
    for j in range(22):
        a=2*math.pi*j/22; vv.append((px+math.cos(a)*1.9,py+math.sin(a)*1.55,pz+0.07))
    for j in range(22): ff.append((0,1+j,1+(j+1)%22))
    mesh_obj('rescue_platform',vv,ff,M['stone'],True)
    # scattered straw nest where lamb waits
    ellipsoid('lamb_nest',(px+0.7,py+0.5,pz+0.16),(0.85,0.70,0.22),
              make_mat('straw2',(0.80,0.64,0.30),0.95,noise_cols=[(0.56,0.42,0.18),(0.85,0.70,0.36)],noise_scale=16.0,bump=0.7),
              seed=7,disp=0.35,seg=14,rings=9)
    bx,by=14.6,3.4; bz=ground_z(bx,by)
    for dx,dy in ((-0.85,-0.85),(0.85,-0.85),(-0.85,0.85),(0.85,0.85)):
        tube('bell_post',[(bx+dx,by+dy,bz-0.15),(bx+dx*0.82,by+dy*0.82,bz+3.1)],0.14,0.11,M['wood_dark'],seg=10)
    for dz in (1.1,2.2,3.05):
        for sy in (-1,1):
            box('bell_beam',(bx,by+sy*0.85,bz+dz),(1.95,0.16,0.18),M['wood'],bevel=0.02)
        for sx in (-1,1):
            box('bell_beam',(bx+sx*0.85,by,bz+dz),(0.16,1.85,0.18),M['wood'],bevel=0.02)
    # roof: 4-sided cone displaced
    bpy.ops.mesh.primitive_cone_add(location=(bx,by,bz+3.75),radius1=1.85,radius2=0.12,depth=1.25,vertices=4)
    roof=bpy.context.active_object; roof.name='bell_roof'; roof.rotation_euler=(0,0,math.radians(45))
    roof.data.materials.append(M['wood_dark'])
    # bell lathe profile
    prof=[(0.10,0.62),(0.34,0.58),(0.46,0.42),(0.52,0.18),(0.60,-0.05),(0.66,-0.16),(0.60,-0.22)]
    verts=[]; faces=[]; SEG=24
    for r,dz in prof:
        for j in range(SEG):
            a=2*math.pi*j/SEG
            verts.append((bx+math.cos(a)*r,by+math.sin(a)*r,bz+2.45+dz))
    for i in range(len(prof)-1):
        for j in range(SEG):
            a=i*SEG+j;b=i*SEG+(j+1)%SEG;c=(i+1)*SEG+j;e=(i+1)*SEG+(j+1)%SEG
            faces.append((a,b,e,c))
    mesh_obj('morning_bell',verts,faces,M['bronze'],True)
    curve_obj('bell_rope',[(bx,by,bz+3.05),(bx+0.06,by,bz+2.55),(bx,by,bz+2.30)],0.04,M['rope'])
    curve_obj('bell_pull',[(bx+0.45,by-0.5,bz+2.3),(bx+0.55,by-0.62,bz+1.2),(bx+0.5,by-0.58,bz+0.55)],0.032,M['rope'])
    knot((bx+0.5,by-0.58,bz+0.5),0.09,M,'bell_knot')
    crate(M,11.0,3.3,0.8,0.3); barrel(M,15.4,0.6,0.9)
    stump(M,10.8,-3.0,1.0)

def build_far(M):
    # distant mountains: displaced cones, two depth layers, snow caps
    for (x,y,h,r,mat) in [(-30,40,13,11,M['mountain']),(-13,44,16,13,M['mountain']),
                          (4,42,14,12,M['mountain']),(21,40,12,10,M['mountain']),(36,38,10,9,M['mountain']),
                          (-21,31,8.5,7.5,None),(-4,33,10,8.5,None),(13,31,9,8,None),(28,29,7.5,6.5,None)]:
        near = make_mat('mountain_near',(0.24,0.40,0.58),0.95,
              noise_cols=[(0.30,0.44,0.62),(0.48,0.62,0.78),(0.68,0.79,0.90)],noise_scale=0.12,bump=0.6)
        bpy.ops.mesh.primitive_cone_add(location=(x,y,h*0.5-5.5),radius1=r,radius2=r*0.05,depth=h,vertices=24)
        o=bpy.context.active_object; o.name='mountain_far'; o.scale=(1,0.55,1)
        for v in o.data.vertices:
            n=1+0.30*(fbm(v.co.x*0.16+x,v.co.y*0.16,v.co.z*0.16)-0.5)*2
            v.co.x*=n; v.co.y*=n
        o.data.materials.append(mat or near); bpy.ops.object.shade_smooth()
        bpy.ops.mesh.primitive_cone_add(location=(x,y,h*0.90-5.5),radius1=r*0.17,radius2=r*0.04,depth=h*0.20,vertices=18)
        o2=bpy.context.active_object; o2.name='snow_cap'; o2.scale=(1,0.55,1)
        o2.data.materials.append(M['cloud']); bpy.ops.object.shade_smooth()
    # distant floating islets; hunter camp + cave silhouettes (FL-01, low saturation)
    def islet(x,y,z,s,camp=False,cave=False):
        ellipsoid('islet_top',(x,y,z),(3.2*s,2.2*s,0.7*s),M['leaf'],seed=x,disp=0.22,seg=18,rings=11)
        bpy.ops.mesh.primitive_cone_add(location=(x,y,z-2.3*s),radius1=0.35*s,radius2=2.9*s,depth=4.2*s,vertices=20)
        o=bpy.context.active_object; o.name='islet_cliff'; o.scale=(1,0.7,1)
        o.data.materials.append(M['mountain']); bpy.ops.object.shade_smooth()
        for dx,dy in ((-1.4,0.6),(1.2,0.9),(0.2,-0.8)):
            ellipsoid('islet_tree',(x+dx*s,y+dy*s,z+1.15*s),(0.85*s,0.75*s,0.8*s),M['leaf_light'],seed=x+dx,disp=0.36,seg=12,rings=8)
            tube('islet_trunk',[(x+dx*s,y+dy*s,z+0.2*s),(x+dx*s,y+dy*s,z+0.75*s)],0.12*s,0.09*s,M['bark'],seg=7)
        if camp:
            bpy.ops.mesh.primitive_cone_add(location=(x-0.4*s,y-0.2*s,z+0.95*s),radius1=1.05*s,radius2=0.05,depth=1.5*s,vertices=4)
            t=bpy.context.active_object; t.name='hunter_tent_far'; t.rotation_euler=(0,0,0.6)
            t.data.materials.append(M['tent'])
            ellipsoid('campfire_far',(x+0.9*s,y-0.7*s,z+0.45*s),(0.22*s,0.22*s,0.30*s),
                      make_mat('ember_far',(0.85,0.42,0.12),0.6,emission=(0.9,0.4,0.1),
                               noise_cols=[(0.6,0.2,0.05),(0.95,0.55,0.15)],noise_scale=6.0,bump=0.2),
                      seed=3,disp=0.3,seg=10,rings=7)
        if cave:
            ellipsoid('cave_mound_far',(x,y+0.4*s,z+0.8*s),(1.7*s,1.2*s,1.25*s),M['rock'],seed=x,disp=0.38,seg=16,rings=11)
            ellipsoid('cave_mouth_far',(x,y-0.85*s,z+0.75*s),(0.62*s,0.30*s,0.72*s),
                      make_mat('cave_dark',(0.05,0.045,0.04),1.0),seed=1,disp=0.12,seg=12,rings=8)
    islet(33,29,-3.0,1.25,camp=True)
    islet(-34,30,-2.5,1.2,cave=True)
    islet(-40,16,-6.0,0.9); islet(41,14,-6.5,1.0); islet(7,36,-5.0,0.85)
    # cloud sea below + drifting puffs
    acc=Accum()
    def puff(acc,x,y,z,s):
        seg,rings=12,8; vv=[]; ff=[]
        for i in range(rings+1):
            phi=math.pi*i/rings
            for j in range(seg):
                th=2*math.pi*j/seg
                d=Vector((math.sin(phi)*math.cos(th),math.sin(phi)*math.sin(th),math.cos(phi)))
                n=1+0.30*(fbm(d.x*1.5+x,d.y*1.5,d.z*1.5)-0.5)*2
                vv.append((d.x*s*n,d.y*s*0.72*n,d.z*s*0.42*n))
        for i in range(rings):
            for j in range(seg):
                a=i*seg+j;b=i*seg+(j+1)%seg;c=(i+1)*seg+j;e=(i+1)*seg+(j+1)%seg
                ff.append((a,c,e,b))
        acc.add(vv,ff,Matrix.Translation((x,y,z)))
    for _ in range(46):
        a=random.uniform(0,6.28); r=random.uniform(13,30)
        puff(acc,math.cos(a)*r,math.sin(a)*r*0.62+2,random.uniform(-10.5,-7.0),random.uniform(1.6,3.4))
    for (x,y,z,s) in [(-14,-10,-7.5,3.0),(10,-11,-8,3.4),(0,-13,-8.5,3.8)]:
        puff(acc,x,y,z,s)
    cl=acc.build('clouds',M['cloud'],True); cl['anim_clouds']=1
    # mid-sky clouds between island and ridges (third depth layer)
    acc2=Accum()
    for (x,y,z,sc) in [(-19,19,5.0,3.2),(-6,22,6.5,4.0),(9,20,5.5,3.4),(21,23,7.0,4.2),(0,16,4.2,2.4)]:
        for k in range(5):
            puff(acc2,x+random.uniform(-2.2,2.2),y+random.uniform(-0.8,0.8),z+random.uniform(-0.4,0.7),sc*random.uniform(0.45,0.75))
    mc=acc2.build('clouds_mid',M['cloud'],True); mc['anim_clouds']=1
    acc3=Accum()
    for i in range(22):
        puff(acc3,-34+68*i/21+random.uniform(-1.5,1.5),random.uniform(13,20),random.uniform(-3.4,-1.8),random.uniform(2.2,3.8))
    cs=acc3.build('cloud_sea',M['cloud'],True); cs['anim_clouds']=1

def import_sheep(name,scale=1.0):
    before=set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(filepath=SHEEP_GLB)
    new=[o for o in bpy.context.scene.objects if o not in before]
    empty=bpy.data.objects.new(name,None)
    bpy.context.collection.objects.link(empty)
    for o in new:
        if o.name.startswith('Icosphere'):
            bpy.data.objects.remove(o,do_unlink=True); continue
        if o.parent is None:
            o.parent=empty
            o.location.z+=0.79  # feet to empty origin
    empty.scale=(scale,scale,scale)
    return empty

def build_hero(M):
    hero=import_sheep('HeroEmpty',1.0)
    lamb=import_sheep('LambEmpty',0.46)
    # red scarf on lamb (neck at local y~-0.62*? lamb scaled by empty; add in lamb local space)
    pts=[(math.cos(2*math.pi*k/24)*0.34,-0.58+math.sin(2*math.pi*k/24)*0.10,
          0.62+math.sin(2*math.pi*k/24)*0.30) for k in range(25)]
    scarf=curve_obj('lamb_scarf',pts,0.075,M['scarf'],cyclic=True)
    scarf.parent=lamb
    tail=curve_obj('lamb_scarf_tail',[(0.30,-0.62,0.55),(0.44,-0.55,0.30),(0.40,-0.48,0.08)],0.065,M['scarf'])
    tail.parent=lamb
    # blob contact shadow + warm rim light ride with hero
    blob=ellipsoid('BlobShadow',(0,0,0.03),(1.05,1.28,0.035),
                   make_mat('blob_shadow',(0.02,0.05,0.02),1.0,alpha=0.42),seed=1,disp=0.05,seg=18,rings=8)
    blob.parent=hero
    ld=bpy.data.lights.new('RimLight','AREA'); ld.energy=90; ld.color=(1.0,0.78,0.52); ld.shape='DISK'; ld.size=3.0
    rim=bpy.data.objects.new('RimLight',ld); bpy.context.collection.objects.link(rim)
    rim.parent=hero; rim.location=(-2.6,3.4,3.2); rim.rotation_euler=(math.radians(55),0,math.radians(-140))
    return hero,lamb

def build_light_camera(M):
    # sky: Nishita + warm sun (spring daytime, FL-05)
    w=bpy.data.worlds.new('Sky'); bpy.context.scene.world=w; w.use_nodes=True
    nt=w.node_tree; bg=nt.nodes['Background']
    tc=nt.nodes.new('ShaderNodeTexCoord')
    sep=nt.nodes.new('ShaderNodeSeparateXYZ')
    ramp=nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position=0.435
    ramp.color_ramp.elements[0].color=(*srgb((0.82,0.89,0.96)),1)
    el=ramp.color_ramp.elements.new(0.50); el.color=(*srgb((0.45,0.72,0.97)),1)
    ramp.color_ramp.elements[1].position=0.62
    ramp.color_ramp.elements[1].color=(*srgb((0.13,0.44,0.92)),1)
    nt.links.new(tc.outputs['Generated'],sep.inputs['Vector'])
    nt.links.new(sep.outputs['Z'],ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'],bg.inputs['Color'])
    bg.inputs['Strength'].default_value=1.05
    ld=bpy.data.lights.new('Sun','SUN'); ld.energy=4.3; ld.color=(1.0,0.84,0.62); ld.angle=math.radians(2.2)
    sun=bpy.data.objects.new('Sun',ld); bpy.context.collection.objects.link(sun)
    sun.rotation_euler=(math.radians(48),math.radians(12),math.radians(-128))
    cam_data=bpy.data.cameras.new('Cam'); cam_data.lens=36; cam_data.clip_end=300
    cam=bpy.data.objects.new('Cam',cam_data); bpy.context.collection.objects.link(cam)
    bpy.context.scene.camera=cam
    return cam

def look_at(cam,target):
    d=Vector(target)-Vector(cam.location)
    cam.rotation_euler=d.to_track_quat('-Z','Y').to_euler()

# shots: cam, target, lens, hero(x,y,rot_deg), lamb mode
SHOTS={
 'main':      ((-7.4,-11.4,4.8),(-3.0,2.2,1.1),36,(-5.7,-2.7,24),'nest'),
 'zone1':     ((-11.8,-10.8,5.8),(-10.0,1.6,0.7),38,(-8.6,-1.1,38),'nest'),
 'zone2':     ((-2.2,-12.2,6.4),(-1.8,2.6,0.8),36,(-4.9,-0.4,85),'nest'),
 'zone3':     ((5.8,-11.2,6.2),(5.9,2.0,0.7),38,(4.4,-1.0,42),'nest'),
 'zone4':     ((10.6,-7.6,4.4),(12.3,0.6,1.2),40,(11.9,-1.1,30),'back'),
 'close_grass':((-7.4,-5.6,2.2),(-8.6,-2.2,0.25),52,(-6.6,-0.9,65),'nest'),
 'close_crate':((-8.3,-2.0,3.1),(-10.6,2.5,1.0),50,(-6.6,-0.9,65),'nest'),
 'close_stump':((8.1,0.6,3.4),(8.9,3.4,0.95),52,(-6.6,-0.9,65),'nest'),
 'close_rock': ((8.2,-4.6,2.4),(9.6,-1.2,0.35),50,(-4.9,-0.4,85),'nest'),
 'close_falls':((-2.0,-2.6,2.6),(-2.0,4.4,0.7),42,(-4.9,-0.4,85),'nest'),
 'close_spring':((0.2,-3.6,1.7),(1.35,1.8,0.75),50,(-4.9,-0.4,85),'nest'),
 'close_sheep':((2.0,-5.2,1.8),(4.35,-1.15,0.9),50,(4.4,-1.0,42),'nest'),
}
def place_actors(hero_pos,lamb_mode):
    hero=bpy.data.objects['HeroEmpty']; lamb=bpy.data.objects['LambEmpty']
    for _o in [hero,lamb]+list(hero.children_recursive)+list(lamb.children_recursive): _o.animation_data_clear()
    hx,hy,hrot=hero_pos; hz=ground_z(hx,hy)
    hero.location=(hx,hy,hz+0.02); hero.rotation_euler=(0,0,math.radians(hrot))
    if lamb_mode=='back':
        #趴背: on hero back, same heading (visual staging only)
        back=Vector((hx-0.05,hy-0.12,hz+1.12))
        lamb.location=tuple(back); lamb.rotation_euler=(0,0,math.radians(hrot))
    else:
        px,py=12.9,path_y(12.2)+0.5
        lamb.location=(px,py,ground_z(px,py)+0.30); lamb.rotation_euler=(0,0,math.radians(-55))

def setup_render(samples,res_x,res_y):
    sc=bpy.context.scene
    sc.render.engine='CYCLES'
    sc.cycles.samples=samples; sc.cycles.use_denoising=True
    sc.cycles.denoiser='OPENIMAGEDENOISE'
    sc.cycles.use_adaptive_sampling=True; sc.cycles.adaptive_threshold=0.05
    sc.cycles.max_bounces=5; sc.cycles.diffuse_bounces=2; sc.cycles.glossy_bounces=2
    sc.cycles.transmission_bounces=2; sc.cycles.transparent_max_bounces=4
    sc.cycles.device='GPU' if os.environ.get('YLJ_GPU')=='1' else 'CPU'
    if sc.cycles.device=='GPU':
        prefs=bpy.context.preferences.addons['cycles'].preferences
        for ct in ('CUDA','OPTIX'):
            try:
                prefs.compute_device_type=ct; prefs.get_devices()
                for d in prefs.devices: d.use=True
                print('GPU_DEVICES',ct,[d.name for d in prefs.devices]); break
            except Exception as e:
                print('GPU_FAIL',ct,e)
    sc.render.resolution_x=res_x; sc.render.resolution_y=res_y
    sc.render.resolution_percentage=100
    sc.view_settings.view_transform='AgX'
    try: sc.view_settings.look='Medium High Contrast'
    except Exception: pass
    sc.view_settings.exposure=0.18
    sc.render.film_transparent=False

def animate():
    sc=bpy.context.scene; sc.frame_start=1; sc.frame_end=72
    sc.render.fps=24
    # grass chunks: phased sway (non-synchronous)
    for ob in bpy.context.scene.objects:
        if ob.name.startswith('grass_chunk'):
            ph=ob.get('wind_phase',0.0)
            for f in range(1,73,12):
                t=(f-1)/24.0
                ob.location=(0.035*math.sin(t*2.1+ph),0.02*math.sin(t*1.7+ph*1.3),0.012*math.sin(t*2.6+ph))
                ob.keyframe_insert('location',frame=f)
        if ob.get('anim_foam') or ob.get('anim_splash'):
            base=0.0; amp=0.07 if ob.get('anim_splash') else 0.035
            for f in range(1,73,6):
                ob.location.z=base+amp*abs(math.sin((f-1)/24.0*5.2))
                ob.keyframe_insert('location',frame=f)
        if ob.get('anim_clouds'):
            for f in (1,72):
                ob.location.x=0.9*(f-1)/71.0
                ob.keyframe_insert('location',frame=f)
        if 'bfly' in ob:
            bx,by,bz=ob.location.x,ob.location.y,ob.location.z; ph=ob['bfly']*2.4
            for f in range(1,73,12):
                t=(f-1)/24.0
                ob.location=(bx+0.55*math.sin(t*0.9+ph),by+0.4*math.sin(t*1.3+ph),bz+0.22*math.sin(t*2.8+ph))
                ob.keyframe_insert('location',frame=f)
    # water / falls flow: animate mapping location
    for mat_name,speed in (('water_surface',0.55),('waterfall',1.6)):
        m=bpy.data.materials.get(mat_name)
        if not m: continue
        for n in m.node_tree.nodes:
            if n.type=='MAPPING':
                for f in (1,72):
                    n.inputs['Location'].default_value=(0.0,-speed*(f-1)/71.0,0.0)
                    n.inputs['Location'].keyframe_insert('default_value',frame=f)
    # hero breathing bob
    hero=bpy.data.objects['HeroEmpty']
    base_z=hero.location.z
    for f in range(1,73,12):
        hero.location.z=base_z+0.018*math.sin((f-1)/24.0*2.4)
        hero.keyframe_insert('location',frame=f)

def build_all():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    random.seed(SEED)
    M=mats()
    build_terrain(M); build_vegetation(M); build_trees(M)
    build_zone1(M); build_bridge(M); build_water(M)
    build_zone3(M); build_zone4(M); build_far(M)
    build_hero(M); build_light_camera(M)
    place_actors(SHOTS['main'][3],'nest')
    animate()
    print('BUILD_OK objects',len(bpy.context.scene.objects))

def stats():
    tris=0; meshes=0; curves=0
    for ob in bpy.context.scene.objects:
        if ob.type=='MESH':
            meshes+=1
            tris+=sum(len(p.vertices)-2 for p in ob.data.polygons)
        elif ob.type=='CURVE': curves+=1
    mats_used=sorted({m.name for ob in bpy.context.scene.objects if ob.type in ('MESH','CURVE')
                      for m in ob.data.materials if m})
    print('STATS_JSON',json.dumps({'objects':len(bpy.context.scene.objects),'mesh_objects':meshes,
        'curve_objects':curves,'triangles_static':tris,'materials':len(mats_used),
        'material_names':mats_used},ensure_ascii=False))

if MODE=='build':
    build_all(); stats()
    out=argv[1] if len(argv)>1 else os.path.join(ROOT,'scene.blend')
    bpy.ops.wm.save_as_mainfile(filepath=out)
    print('SAVED',out)
elif MODE=='stills':
    quality=argv[1]; outdir=argv[2]
    shots=argv[3].split(',') if len(argv)>3 else list(SHOTS.keys())
    os.makedirs(outdir,exist_ok=True)
    if quality=='preview': setup_render(24,640,360)
    elif quality=='mid': setup_render(96,1280,720)
    else: setup_render(int(os.environ.get('YLJ_SAMPLES','384')),1280,720)
    cam=bpy.data.objects['Cam']
    for name in shots:
        cloc,target,lens,hero_pos,lamb_mode=SHOTS[name]
        cam.location=cloc; cam.data.lens=lens; look_at(cam,target)
        place_actors(hero_pos,lamb_mode)
        bpy.context.scene.frame_set(1)
        bpy.context.scene.render.filepath=os.path.join(outdir,name+'.png')
        bpy.ops.render.render(write_still=True)
        print('RENDERED',name,flush=True)
elif MODE=='anim':
    outdir=argv[1]; os.makedirs(outdir,exist_ok=True)
    setup_render(int(os.environ.get('YLJ_ANIM_SAMPLES','64')),int(os.environ.get('YLJ_ANIM_W','960')),int(os.environ.get('YLJ_ANIM_H','540')))
    cam=bpy.data.objects['Cam']
    cloc,target,lens,hero_pos,lamb_mode=SHOTS['zone2']
    cam.location=(-2.4,-10.5,7.2); cam.data.lens=38; look_at(cam,(-1.9,2.2,0.5))
    place_actors((-4.9,-0.4,85),'nest')
    sc=bpy.context.scene; sc.frame_start=1; sc.frame_end=int(os.environ.get('YLJ_ANIM_FRAMES','72'))
    sc.render.filepath=os.path.join(outdir,'frame_')
    bpy.ops.render.render(animation=True)
    print('ANIM_DONE')
elif MODE=='export':
    out=argv[1]
    # realize bevels etc. via apply on export; explicit yup (export-cocos skill)
    bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_yup=True,
                              export_apply=True,export_animations=False)
    print('EXPORTED',out,os.path.getsize(out))
elif MODE=='stats':
    stats()
