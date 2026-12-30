#!/usr/bin/env python3
# YLJ-S1-WORLD-ART-QUALITY-REFINE-003 - promo-film style alignment refine (isolated, PROPOSED/OPEN topology/camera/sluice causality)
# Baseline CLOSE-002 e28f35b; inherits layout/cameras/gate, adds promo-driven dressing/material/light layer.
# Usage: blender -b --python build_world.py -- <build|stills|anim|export|stats> [args]
# Offline Cycles sample only; NOT Creator/WeChat/device/E5 evidence. Seed fixed.
import bpy, math, random, sys, os, json
from mathutils import Vector, Matrix, Euler

SEED = 20261230
random.seed(SEED)
ROOT = os.path.dirname(os.path.abspath(__file__))
SHEEP_GLB = os.environ.get("YLJ_SHEEP_GLB") or os.environ.get("YLJ_SHEEP")
if not SHEEP_GLB or not os.path.isfile(SHEEP_GLB):
    raise SystemExit("ERROR: set YLJ_SHEEP_GLB to sheep-runtime-v19.glb (see DEPENDENCY-MANIFEST.md); refusing to substitute another version")
argv = sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else ["build"]
MODE = argv[0] if argv else "build"

# ---------------- noise ----------------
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
def mix(a,b,t): return a+(b-a)*t
def ds_wrap(a,b):
    d = abs(a-b) % 1.0
    return min(d, 1.0-d)

# ---------------- layout: ring island, scale first (task 8.5) ----------------
# 1 unit = 1 m. Hero sheep ~1.15 m tall. Ring path radius 24.5, island diameter ~74.
# s: 0 start(S) .13 crates(SW) .26 spring bridge(W) .40 sluice(NW) .53 goose(N) .65 plaza(NE) return .65->1
PATH_R = 24.5
ZONES = {'start':0.0,'crates':0.13,'bridge':0.26,'sluice':0.40,'goose':0.53,'plaza':0.65,'return':0.83}
E_KEYS = [(0.0,0.2),(0.13,1.4),(0.26,3.2),(0.40,6.0),(0.53,2.6),(0.65,5.2),(0.83,2.0),(1.0,0.2)]
def elev(s):
    s = s % 1.0
    for i in range(len(E_KEYS)-1):
        s0,e0 = E_KEYS[i]; s1,e1 = E_KEYS[i+1]
        if s0 <= s <= s1:
            t = (s-s0)/(s1-s0); t = t*t*(3-2*t)
            return mix(e0,e1,t)
    return 0.2
def theta_of(s): return -math.pi/2 - 2*math.pi*s
def P(s, r):
    th = theta_of(s); return (r*math.cos(th), r*math.sin(th))
def frame(s):
    th = theta_of(s)
    R = Vector((math.cos(th), math.sin(th), 0))          # outward
    T = Vector((math.sin(th), -math.cos(th), 0))         # travel direction (increasing s)
    return R, T
def s_of_xy(x,y):
    return ((-math.pi/2 - math.atan2(y,x)) / (2*math.pi)) % 1.0

def _prof(r, base):
    pts = [(0,-1.6),(11,-1.5),(13.5,-0.7),(15.5,base*0.30+0.1),(17.5,base*0.62),(19.5,base*0.88),
           (21.5,base),(28.5,base),(30.5,base*0.88),(32.5,base*0.55-0.4),(34.5,base*0.25-1.6),(37,-5.5)]
    for i in range(len(pts)-1):
        if pts[i][0] <= r <= pts[i+1][0]:
            t = (r-pts[i][0])/(pts[i+1][0]-pts[i][0]); t = t*t*(3-2*t)
            return mix(pts[i][1], pts[i+1][1], t)
    return pts[-1][1]

def ground_h(x, y):
    r = math.hypot(x,y); s = s_of_xy(x,y); base = elev(s)
    h = _prof(r, base)
    ring = sstep(15.0,18.0,r) * (1-sstep(31.0,34.0,r))
    dpath = abs(r-PATH_R)
    bump_amp = ring * (0.25 + 0.85*sstep(2.6,6.0,dpath))
    h += (fbm(x*0.14+7, y*0.14+3)-0.5)*1.15*bump_amp + (fbm(x*0.5, y*0.5)-0.5)*0.22*ring
    # path flatten (readable main route)
    w = (1-sstep(1.7,3.6,dpath)) * ring
    h = mix(h, base, w*0.88)
    # start meadow gentle bowl
    cx,cy = P(0.0,PATH_R); d = math.hypot(x-cx,y-cy)
    h = mix(h, 0.25+(fbm(x*0.3,y*0.3)-0.5)*0.3, (1-sstep(4.5,8.5,d))*0.75)
    # crates pad partial flatten
    cx,cy = P(ZONES['crates'],PATH_R); d = math.hypot(x-cx,y-cy)
    h = mix(h, elev(ZONES['crates']), (1-sstep(3.5,7.0,d))*0.55)
    # gorge across ring at bridge (real depth under rope bridge)
    g = math.exp(-((ds_wrap(s,ZONES['bridge']))/0.0155)**2) * sstep(16.5,19.5,r) * (1-sstep(30.0,33.0,r))
    h = mix(h, -3.4 + (fbm(x*0.4,y*0.4)-0.5)*0.8, clamp(g*1.15,0,1))
    # sluice channel: upper pond -> gate -> falls lip -> lagoon (visual only, causality OPEN)
    c = math.exp(-((ds_wrap(s,ZONES['sluice']))/0.017)**2)
    if r < 31:
        bed_pts = [(11,-1.2),(14.5,-0.3),(16.5,0.1),(17.8,1.2),(18.6,4.55),(20,4.75),(22,5.05),(24.5,5.35),(28,5.55),(31,5.8)]
        bed = bed_pts[-1][1]
        for i in range(len(bed_pts)-1):
            if bed_pts[i][0] <= r <= bed_pts[i+1][0]:
                t=(r-bed_pts[i][0])/(bed_pts[i+1][0]-bed_pts[i][0]); bed=mix(bed_pts[i][1],bed_pts[i+1][1],t); break
        h = mix(h, bed, clamp(c*1.25,0,1)*sstep(10.5,12.5,r))
    # goose pond depression
    cx,cy = P(ZONES['goose'],19.0); d = math.hypot(x-cx,y-cy)
    h -= 1.05*math.exp(-(d/3.1)**2)
    # plaza terrace flatten
    cx,cy = P(ZONES['plaza'],PATH_R); d = math.hypot(x-cx,y-cy)
    h = mix(h, elev(ZONES['plaza']), (1-sstep(5.5,9.5,d))*0.92)
    return h

def Lpos(s, r, u=0.0, v=0.0, dz=0.0):
    """local: u along travel, v outward from ring centre line at radius r"""
    cx,cy = P(s,r); R,T = frame(s)
    x = cx + T.x*u + R.x*v; y = cy + T.y*u + R.y*v
    return Vector((x,y,ground_h(x,y)+dz))
def yaw_travel(s):
    R,T = frame(s); return math.atan2(T.y,T.x)

# ---------------- materials ----------------
def srgb(c): return tuple(min(1.0,max(0.0,v))**2.2 for v in c)
def _bsdf(nt):
    for n in nt.nodes:
        if n.type=='BSDF_PRINCIPLED': return n
def _link(nt,a,b): nt.links.new(a,b)
def make_mat(name, base, rough=0.85, metallic=0.0, noise_cols=None, noise_scale=4.0,
             alpha=1.0, emission=None, emission_strength=0.0, bump=0.25, subsurface=0.0, sheen=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; bs = _bsdf(nt)
    bs.inputs['Roughness'].default_value = rough
    bs.inputs['Metallic'].default_value = metallic
    if subsurface>0:
        bs.inputs['Subsurface Weight'].default_value=subsurface
        bs.inputs['Subsurface Radius'].default_value=(0.35,0.55,0.18)
        bs.inputs['Subsurface Scale'].default_value=0.06
    if sheen>0:
        bs.inputs['Sheen Weight'].default_value=sheen
        bs.inputs['Sheen Roughness'].default_value=0.55
        bs.inputs['Sheen Tint'].default_value=(*srgb((0.85,0.95,0.70)),1)
    bs.inputs['Base Color'].default_value = (*srgb(base),1)
    if alpha < 1.0:
        bs.inputs['Alpha'].default_value = alpha
        m.surface_render_method = 'DITHERED'
    if emission:
        bs.inputs['Emission Color'].default_value = (*srgb(emission),1)
        bs.inputs['Emission Strength'].default_value = emission_strength
    if noise_cols:
        tc = nt.nodes.new('ShaderNodeTexCoord')
        mp = nt.nodes.new('ShaderNodeMapping')
        nz = nt.nodes.new('ShaderNodeTexNoise')
        nz.inputs['Scale'].default_value = noise_scale
        nz.inputs['Detail'].default_value = 5.0
        ramp = nt.nodes.new('ShaderNodeValToRGB')
        ramp.color_ramp.elements[0].color = (*srgb(noise_cols[0]),1)
        ramp.color_ramp.elements[1].color = (*srgb(noise_cols[1]),1)
        if len(noise_cols) > 2:
            el = ramp.color_ramp.elements.new(0.55); el.color = (*srgb(noise_cols[2]),1)
        _link(nt, tc.outputs['Object'], mp.inputs['Vector'])
        _link(nt, mp.outputs['Vector'], nz.inputs['Vector'])
        _link(nt, nz.outputs['Fac'], ramp.inputs['Fac'])
        _link(nt, ramp.outputs['Color'], bs.inputs['Base Color'])
        if bump > 0:
            bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump
            bp.inputs['Distance'].default_value = 0.12
            _link(nt, nz.outputs['Fac'], bp.inputs['Height'])
            _link(nt, bp.outputs['Normal'], bs.inputs['Normal'])
    return m

def wood_mat(name, dark, light, scale=3.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; bs = _bsdf(nt); bs.inputs['Roughness'].default_value = 0.8
    tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (scale, scale*0.35, scale)
    wv = nt.nodes.new('ShaderNodeTexWave'); wv.wave_type='BANDS'; wv.bands_direction='X'
    wv.inputs['Scale'].default_value = 6.0; wv.inputs['Distortion'].default_value = 3.5
    wv.inputs['Detail'].default_value = 4.0
    nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 2.2
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (*srgb(dark),1)
    ramp.color_ramp.elements[1].color = (*srgb(light),1)
    el = ramp.color_ramp.elements.new(0.5); el.color = (*srgb(mix3(dark,light,0.5)),1)
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type='FLOAT'; mx.inputs[0].default_value=0.35
    _link(nt, tc.outputs['Object'], mp.inputs['Vector'])
    _link(nt, mp.outputs['Vector'], wv.inputs['Vector'])
    _link(nt, mp.outputs['Vector'], nz.inputs['Vector'])
    _link(nt, wv.outputs['Fac'], mx.inputs[2]); _link(nt, nz.outputs['Fac'], mx.inputs[3])
    _link(nt, mx.outputs[0], ramp.inputs['Fac'])
    _link(nt, ramp.outputs['Color'], bs.inputs['Base Color'])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=0.35; bp.inputs['Distance'].default_value=0.08
    _link(nt, mx.outputs[0], bp.inputs['Height']); _link(nt, bp.outputs['Normal'], bs.inputs['Normal'])
    return m
def mix3(a,b,t): return tuple(mix(a[i],b[i],t) for i in range(3))

def ground_mat():
    """8.4 layered: slope(Normal Z)+height(Position Z)+noise -> rock/dirt/grass; vertex colour path/plaza/wet."""
    m = bpy.data.materials.new('ground_layered'); m.use_nodes = True
    nt = m.node_tree; bs = _bsdf(nt); bs.inputs['Roughness'].default_value = 0.92
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    sepn = nt.nodes.new('ShaderNodeSeparateXYZ')
    _link(nt, geo.outputs['Normal'], sepn.inputs['Vector'])
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sepp = nt.nodes.new('ShaderNodeSeparateXYZ')
    _link(nt, tc.outputs['Object'], sepp.inputs['Vector'])
    def noise(scale, detail=5.0):
        nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=scale
        nz.inputs['Detail'].default_value=detail
        _link(nt, tc.outputs['Object'], nz.inputs['Vector']); return nz
    nz_big = noise(0.16); nz_mid = noise(0.55); nz_fine = noise(2.6)
    def ramp2(c0,c1,p0=0.25,p1=0.75,c2=None):
        rp = nt.nodes.new('ShaderNodeValToRGB')
        rp.color_ramp.elements[0].position=p0; rp.color_ramp.elements[0].color=(*srgb(c0),1)
        rp.color_ramp.elements[1].position=p1; rp.color_ramp.elements[1].color=(*srgb(c1),1)
        if c2:
            el=rp.color_ramp.elements.new(0.52); el.color=(*srgb(c2),1)
        return rp
    def mathnode(op, a=None, b=None):
        n = nt.nodes.new('ShaderNodeMath'); n.operation=op
        if a is not None:
            if hasattr(a,'name') or str(type(a)).endswith("Socket'>"): _link(nt,a,n.inputs[0])
            else: n.inputs[0].default_value=a
        if b is not None:
            try: _link(nt,b,n.inputs[1])
            except Exception: n.inputs[1].default_value=b
        return n
    def mixcol(fac, c1, c2):
        n = nt.nodes.new('ShaderNodeMix'); n.data_type='RGBA'
        if fac is not None: _link(nt, fac, n.inputs[0])
        if isinstance(c1, tuple): n.inputs[6].default_value=(*srgb(c1),1)
        else: _link(nt, c1, n.inputs[6])
        if isinstance(c2, tuple): n.inputs[7].default_value=(*srgb(c2),1)
        else: _link(nt, c2, n.inputs[7])
        return n.outputs[2]
    # grass two-tone by big noise; dry patches by mid noise
    grass_ramp = ramp2((0.11,0.33,0.10),(0.34,0.57,0.20),0.15,0.85,(0.21,0.46,0.15))
    _link(nt, nz_big.outputs['Fac'], grass_ramp.inputs['Fac'])
    dry = ramp2((0,0,0),(1,1,1),0.72,0.92); _link(nt, nz_mid.outputs['Fac'], dry.inputs['Fac'])
    grass = mixcol(dry.outputs['Color'], grass_ramp.outputs['Color'], (0.47,0.54,0.27))
    rock_ramp = ramp2((0.38,0.37,0.34),(0.64,0.61,0.55),0.25,0.75,(0.50,0.50,0.44))
    _link(nt, nz_mid.outputs['Fac'], rock_ramp.inputs['Fac'])
    dirt_ramp = ramp2((0.42,0.33,0.21),(0.66,0.54,0.37),0.25,0.75)
    _link(nt, nz_fine.outputs['Fac'], dirt_ramp.inputs['Fac'])
    # slope mask with noise-broken boundary
    pert = mathnode('MULTIPLY_ADD', nz_mid.outputs['Fac'], 0.16)
    pert.inputs[2].default_value = -0.08
    slope = mathnode('ADD', sepn.outputs['Z'], pert.outputs[0])
    slope_ramp = ramp2((0,0,0),(1,1,1),0.58,0.80); _link(nt, slope.outputs[0], slope_ramp.inputs['Fac'])
    col = mixcol(slope_ramp.outputs['Color'], rock_ramp.outputs['Color'], grass)
    # height: high = drier/lighter, low near water = wet dark
    h_ramp = nt.nodes.new('ShaderNodeMapRange')
    h_ramp.inputs['From Min'].default_value=4.5; h_ramp.inputs['From Max'].default_value=7.5
    h_ramp.inputs['To Min'].default_value=0.0; h_ramp.inputs['To Max'].default_value=0.35
    _link(nt, sepp.outputs['Z'], h_ramp.inputs['Value'])
    col = mixcol(h_ramp.outputs['Result'], col, (0.55,0.60,0.34))
    wet_ramp = nt.nodes.new('ShaderNodeMapRange')
    wet_ramp.inputs['From Min'].default_value=0.9; wet_ramp.inputs['From Max'].default_value=-0.4
    wet_ramp.inputs['To Min'].default_value=0.0; wet_ramp.inputs['To Max'].default_value=0.75
    _link(nt, sepp.outputs['Z'], wet_ramp.inputs['Value'])
    col = mixcol(wet_ramp.outputs['Result'], col, (0.28,0.34,0.25))
    # vertex colour: R=path dirt, G=plaza stone, B=sand shore
    vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name='mask'
    sepv = nt.nodes.new('ShaderNodeSeparateColor')
    _link(nt, vc.outputs['Color'], sepv.inputs['Color'])
    col = mixcol(sepv.outputs['Red'], col, dirt_ramp.outputs['Color'])
    stone_ramp = ramp2((0.52,0.50,0.46),(0.74,0.71,0.64),0.3,0.7)
    _link(nt, nz_fine.outputs['Fac'], stone_ramp.inputs['Fac'])
    col = mixcol(sepv.outputs['Green'], col, stone_ramp.outputs['Color'])
    col = mixcol(sepv.outputs['Blue'], col, (0.82,0.75,0.57))
    speck = ramp2((0,0,0),(1,1,1),0.58,0.9); _link(nt, nz_fine.outputs['Fac'], speck.inputs['Fac'])
    col = mixcol(speck.outputs['Color'], col, (0.52,0.66,0.34))
    _link(nt, col, bs.inputs['Base Color'])
    rgh = nt.nodes.new('ShaderNodeMapRange'); rgh.inputs['From Min'].default_value=0.2; rgh.inputs['From Max'].default_value=0.8
    rgh.inputs['To Min'].default_value=0.82; rgh.inputs['To Max'].default_value=0.98
    _link(nt, nz_mid.outputs['Fac'], rgh.inputs['Value']); _link(nt, rgh.outputs['Result'], bs.inputs['Roughness'])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=0.22; bp.inputs['Distance'].default_value=0.1
    _link(nt, nz_fine.outputs['Fac'], bp.inputs['Height']); _link(nt, bp.outputs['Normal'], bs.inputs['Normal'])
    return m

def stump_top_mat():
    """concentric rings: distance from object centre in XY -> sine bands"""
    m = bpy.data.materials.new('stump_rings_concentric'); m.use_nodes=True
    nt=m.node_tree; bs=_bsdf(nt); bs.inputs['Roughness'].default_value=0.85
    tc=nt.nodes.new('ShaderNodeTexCoord')
    sep=nt.nodes.new('ShaderNodeSeparateXYZ'); _link(nt,tc.outputs['Object'],sep.inputs['Vector'])
    comb=nt.nodes.new('ShaderNodeCombineXYZ')
    _link(nt,sep.outputs['X'],comb.inputs['X']); _link(nt,sep.outputs['Y'],comb.inputs['Y'])
    vm=nt.nodes.new('ShaderNodeVectorMath'); vm.operation='LENGTH'
    _link(nt,comb.outputs['Vector'],vm.inputs[0])
    nz=nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=3.0
    _link(nt,tc.outputs['Object'],nz.inputs['Vector'])
    pert=nt.nodes.new('ShaderNodeMath'); pert.operation='MULTIPLY_ADD'
    _link(nt,nz.outputs['Fac'],pert.inputs[0]); pert.inputs[1].default_value=0.05; pert.inputs[2].default_value=-0.025
    dist=nt.nodes.new('ShaderNodeMath'); dist.operation='ADD'
    _link(nt,vm.outputs['Value'],dist.inputs[0]); _link(nt,pert.outputs[0],dist.inputs[1])
    mul=nt.nodes.new('ShaderNodeMath'); mul.operation='MULTIPLY'
    _link(nt,dist.outputs[0],mul.inputs[0]); mul.inputs[1].default_value=42.0
    sine=nt.nodes.new('ShaderNodeMath'); sine.operation='SINE'; _link(nt,mul.outputs[0],sine.inputs[0])
    ramp=nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color=(*srgb((0.55,0.38,0.20)),1)
    ramp.color_ramp.elements[1].color=(*srgb((0.85,0.68,0.44)),1)
    mr=nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value=-1; mr.inputs['From Max'].default_value=1
    _link(nt,sine.outputs[0],mr.inputs['Value']); _link(nt,mr.outputs['Result'],ramp.inputs['Fac'])
    _link(nt,ramp.outputs['Color'],bs.inputs['Base Color'])
    return m

def water_mat(name, deep, shallow, alpha=0.88):
    """deep->shallow by large noise, fresnel sky sheen, two-scale ripple bump (no transmission)."""
    m=bpy.data.materials.new(name); m.use_nodes=True
    nt=m.node_tree; bs=_bsdf(nt)
    bs.inputs['Roughness'].default_value=0.17; bs.inputs['Alpha'].default_value=alpha
    bs.inputs['Specular IOR Level'].default_value=0.65
    m.surface_render_method='DITHERED'
    tc=nt.nodes.new('ShaderNodeTexCoord')
    mp=nt.nodes.new('ShaderNodeMapping'); mp.name='flow_map'; mp.inputs['Scale'].default_value=(0.22,0.22,0.22)
    nz=nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=1.6; nz.inputs['Detail'].default_value=4.0
    ramp=nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position=0.25; ramp.color_ramp.elements[0].color=(*srgb(deep),1)
    ramp.color_ramp.elements[1].position=0.8; ramp.color_ramp.elements[1].color=(*srgb(shallow),1)
    _link(nt,tc.outputs['Object'],mp.inputs['Vector']); _link(nt,mp.outputs['Vector'],nz.inputs['Vector'])
    _link(nt,nz.outputs['Fac'],ramp.inputs['Fac'])
    fres=nt.nodes.new('ShaderNodeFresnel'); fres.inputs['IOR'].default_value=1.33
    mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'
    _link(nt,fres.outputs['Fac'],mx.inputs[0]); _link(nt,ramp.outputs['Color'],mx.inputs[6])
    mx.inputs[7].default_value=(*srgb((0.28,0.54,0.70)),1)
    _link(nt,mx.outputs[2],bs.inputs['Base Color'])
    mp2=nt.nodes.new('ShaderNodeMapping'); mp2.name='ripple_map'; mp2.inputs['Scale'].default_value=(1.4,1.4,1.4)
    nz2=nt.nodes.new('ShaderNodeTexNoise'); nz2.inputs['Scale'].default_value=2.2; nz2.inputs['Detail'].default_value=3.0
    _link(nt,tc.outputs['Object'],mp2.inputs['Vector']); _link(nt,mp2.outputs['Vector'],nz2.inputs['Vector'])
    bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=0.32; bp.inputs['Distance'].default_value=0.05
    _link(nt,nz2.outputs['Fac'],bp.inputs['Height']); _link(nt,bp.outputs['Normal'],bs.inputs['Normal'])
    return m

def falls_mat():
    """continuous curtain: deep cyan body, elongated multi-scale streaks (no equal spacing),
    foam only near base + sparse high streaks, alpha fades at side edges."""
    m=bpy.data.materials.new('falls_curve_water'); m.use_nodes=True
    nt=m.node_tree; bs=_bsdf(nt)
    bs.inputs['Roughness'].default_value=0.16
    m.surface_render_method='DITHERED'
    tc=nt.nodes.new('ShaderNodeTexCoord')
    sep=nt.nodes.new('ShaderNodeSeparateXYZ'); _link(nt,tc.outputs['Object'],sep.inputs['Vector'])
    mr=nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value=-0.6; mr.inputs['From Max'].default_value=6.0
    _link(nt,sep.outputs['Z'],mr.inputs['Value'])
    ramp=nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position=0.0; ramp.color_ramp.elements[0].color=(*srgb((0.72,0.88,0.90)),1)
    ramp.color_ramp.elements[1].position=1.0; ramp.color_ramp.elements[1].color=(*srgb((0.05,0.32,0.47)),1)
    el=ramp.color_ramp.elements.new(0.35); el.color=(*srgb((0.13,0.50,0.62)),1)
    el2=ramp.color_ramp.elements.new(0.7); el2.color=(*srgb((0.10,0.45,0.58)),1)
    _link(nt,mr.outputs['Result'],ramp.inputs['Fac'])
    def streak_layer(scale_xyz, noise_scale, detail, lo, hi, map_name):
        mp=nt.nodes.new('ShaderNodeMapping'); mp.name=map_name
        mp.inputs['Scale'].default_value=scale_xyz
        nz=nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=noise_scale
        nz.inputs['Detail'].default_value=detail; nz.inputs['Roughness'].default_value=0.62
        _link(nt,tc.outputs['Object'],mp.inputs['Vector']); _link(nt,mp.outputs['Vector'],nz.inputs['Vector'])
        rp=nt.nodes.new('ShaderNodeValToRGB')
        rp.color_ramp.elements[0].position=lo; rp.color_ramp.elements[0].color=(0,0,0,1)
        rp.color_ramp.elements[1].position=hi; rp.color_ramp.elements[1].color=(1,1,1,1)
        _link(nt,nz.outputs['Fac'],rp.inputs['Fac'])
        return rp.outputs['Color'], nz.outputs['Fac']
    big,_=streak_layer((0.55,0.55,0.10),1.5,3.0,0.42,0.85,'falls_flow_map')
    mid,midfac=streak_layer((1.7,1.7,0.22),2.0,4.0,0.64,0.95,'falls_mid_map')
    fine,_=streak_layer((4.5,4.5,0.7),2.4,3.0,0.80,0.98,'falls_fine_map')
    def mixc(fac,c1,c2):
        n=nt.nodes.new('ShaderNodeMix'); n.data_type='RGBA'
        _link(nt,fac,n.inputs[0])
        if isinstance(c1,tuple): n.inputs[6].default_value=(*srgb(c1),1)
        else: _link(nt,c1,n.inputs[6])
        if isinstance(c2,tuple): n.inputs[7].default_value=(*srgb(c2),1)
        else: _link(nt,c2,n.inputs[7])
        return n.outputs[2]
    col=mixc(big,ramp.outputs['Color'],(0.32,0.64,0.72))
    col=mixc(mid,col,(0.72,0.89,0.93))
    col=mixc(fine,col,(0.98,1.0,1.0))
    _link(nt,col,bs.inputs['Base Color'])
    bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=0.35; bp.inputs['Distance'].default_value=0.05
    _link(nt,midfac,bp.inputs['Height']); _link(nt,bp.outputs['Normal'],bs.inputs['Normal'])
    # alpha: mostly opaque body, fade at |x| edges, slightly clearer at top
    absx=nt.nodes.new('ShaderNodeMath'); absx.operation='ABSOLUTE'; _link(nt,sep.outputs['X'],absx.inputs[0])
    edge=nt.nodes.new('ShaderNodeMapRange')
    edge.inputs['From Min'].default_value=2.2; edge.inputs['From Max'].default_value=3.1
    edge.inputs['To Min'].default_value=0.94; edge.inputs['To Max'].default_value=0.35
    _link(nt,absx.outputs[0],edge.inputs['Value']); _link(nt,edge.outputs['Result'],bs.inputs['Alpha'])
    return m

def grass_vcol_mat():
    """vertex-colour gradient blades (root dark -> tip yellow-green) + soft sheen/subsurface."""
    m=bpy.data.materials.new('grass_blade_vcol'); m.use_nodes=True
    nt=m.node_tree; bs=_bsdf(nt); bs.inputs['Roughness'].default_value=0.72
    bs.inputs['Sheen Weight'].default_value=0.22; bs.inputs['Sheen Roughness'].default_value=0.6
    bs.inputs['Sheen Tint'].default_value=(*srgb((0.80,0.92,0.62)),1)
    vc=nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name='col'
    tc=nt.nodes.new('ShaderNodeTexCoord')
    nz=nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=7.0; nz.inputs['Detail'].default_value=3.0
    _link(nt,tc.outputs['Object'],nz.inputs['Vector'])
    ramp=nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color=(*srgb((0.82,0.88,0.78)),1)
    ramp.color_ramp.elements[1].color=(*srgb((1.05,1.02,0.88)),1)
    _link(nt,nz.outputs['Fac'],ramp.inputs['Fac'])
    mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=1.0
    _link(nt,vc.outputs['Color'],mx.inputs[6]); _link(nt,ramp.outputs['Color'],mx.inputs[7])
    _link(nt,mx.outputs[2],bs.inputs['Base Color'])
    return m

def rock_moss_mat(name='rock_moss', wet=False):
    """warm grey rock, moss on up-facing surfaces, darker wet band when wet=True."""
    m=bpy.data.materials.new(name); m.use_nodes=True
    nt=m.node_tree; bs=_bsdf(nt); bs.inputs['Roughness'].default_value=0.45 if wet else 0.92
    geo=nt.nodes.new('ShaderNodeNewGeometry')
    sepn=nt.nodes.new('ShaderNodeSeparateXYZ'); _link(nt,geo.outputs['Normal'],sepn.inputs['Vector'])
    tc=nt.nodes.new('ShaderNodeTexCoord')
    nz=nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=2.6; nz.inputs['Detail'].default_value=5.0
    _link(nt,tc.outputs['Object'],nz.inputs['Vector'])
    ramp=nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color=(*srgb((0.30,0.32,0.30) if wet else (0.42,0.41,0.38)),1)
    ramp.color_ramp.elements[1].color=(*srgb((0.52,0.55,0.50) if wet else (0.70,0.68,0.62)),1)
    el=ramp.color_ramp.elements.new(0.55); el.color=(*srgb((0.46,0.48,0.42) if wet else (0.58,0.57,0.50)),1)
    _link(nt,nz.outputs['Fac'],ramp.inputs['Fac'])
    up=nt.nodes.new('ShaderNodeMapRange')
    up.inputs['From Min'].default_value=0.35; up.inputs['From Max'].default_value=0.85
    up.inputs['To Min'].default_value=0.0; up.inputs['To Max'].default_value=0.75
    _link(nt,sepn.outputs['Z'],up.inputs['Value'])
    mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'
    _link(nt,up.outputs['Result'],mx.inputs[0]); _link(nt,ramp.outputs['Color'],mx.inputs[6])
    mx.inputs[7].default_value=(*srgb((0.30,0.46,0.24)),1)
    _link(nt,mx.outputs[2],bs.inputs['Base Color'])
    bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=0.55; bp.inputs['Distance'].default_value=0.09
    _link(nt,nz.outputs['Fac'],bp.inputs['Height']); _link(nt,bp.outputs['Normal'],bs.inputs['Normal'])
    return m

def cliff_mat():
    m=bpy.data.materials.new('cliff_strata'); m.use_nodes=True
    nt=m.node_tree; bs=_bsdf(nt); bs.inputs['Roughness'].default_value=0.95
    tc=nt.nodes.new('ShaderNodeTexCoord')
    sep=nt.nodes.new('ShaderNodeSeparateXYZ'); _link(nt,tc.outputs['Object'],sep.inputs['Vector'])
    nz=nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=0.8; nz.inputs['Detail'].default_value=4.0
    _link(nt,tc.outputs['Object'],nz.inputs['Vector'])
    pert=nt.nodes.new('ShaderNodeMath'); pert.operation='MULTIPLY_ADD'
    _link(nt,nz.outputs['Fac'],pert.inputs[0]); pert.inputs[1].default_value=1.6; pert.inputs[2].default_value=-0.8
    zz=nt.nodes.new('ShaderNodeMath'); zz.operation='ADD'
    _link(nt,sep.outputs['Z'],zz.inputs[0]); _link(nt,pert.outputs[0],zz.inputs[1])
    mul=nt.nodes.new('ShaderNodeMath'); mul.operation='MULTIPLY'
    _link(nt,zz.outputs[0],mul.inputs[0]); mul.inputs[1].default_value=1.15
    sine=nt.nodes.new('ShaderNodeMath'); sine.operation='SINE'; _link(nt,mul.outputs[0],sine.inputs[0])
    ramp=nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color=(*srgb((0.40,0.38,0.34)),1)
    ramp.color_ramp.elements[1].color=(*srgb((0.62,0.58,0.50)),1)
    el=ramp.color_ramp.elements.new(0.5); el.color=(*srgb((0.50,0.50,0.43)),1)
    mr=nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value=-1; mr.inputs['From Max'].default_value=1
    _link(nt,sine.outputs[0],mr.inputs['Value']); _link(nt,mr.outputs['Result'],ramp.inputs['Fac'])
    _link(nt,ramp.outputs['Color'],bs.inputs['Base Color'])
    bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=0.6; bp.inputs['Distance'].default_value=0.15
    _link(nt,nz.outputs['Fac'],bp.inputs['Height']); _link(nt,bp.outputs['Normal'],bs.inputs['Normal'])
    return m

def mist_mat():
    m=bpy.data.materials.new('mist_card'); m.use_nodes=True
    nt=m.node_tree; bs=_bsdf(nt)
    bs.inputs['Base Color'].default_value=(*srgb((0.95,0.98,1.0)),1)
    bs.inputs['Roughness'].default_value=1.0
    tc=nt.nodes.new('ShaderNodeTexCoord')
    nz=nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=1.6; nz.inputs['Detail'].default_value=4.0
    _link(nt,tc.outputs['Generated'],nz.inputs['Vector'])
    ramp=nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position=0.35; ramp.color_ramp.elements[0].color=(0,0,0,1)
    ramp.color_ramp.elements[1].position=0.85; ramp.color_ramp.elements[1].color=(0.13,0.13,0.13,1)
    _link(nt,nz.outputs['Fac'],ramp.inputs['Fac'])
    _link(nt,ramp.outputs['Color'],bs.inputs['Alpha'])
    m.surface_render_method='DITHERED'
    return m

def cobble_mat():
    """plaza cobblestones: voronoi cells = stones, distance-to-edge = mossy seams, per-cell tone."""
    m=bpy.data.materials.new('plaza_cobble'); m.use_nodes=True
    nt=m.node_tree; bs=_bsdf(nt); bs.inputs['Roughness'].default_value=0.88
    tc=nt.nodes.new('ShaderNodeTexCoord')
    mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1.15,1.15,1.15)
    vor=nt.nodes.new('ShaderNodeTexVoronoi'); vor.feature='DISTANCE_TO_EDGE'
    vor.inputs['Scale'].default_value=5.6; vor.inputs['Randomness'].default_value=0.85
    vor2=nt.nodes.new('ShaderNodeTexVoronoi'); vor2.feature='F1'
    vor2.inputs['Scale'].default_value=5.6; vor2.inputs['Randomness'].default_value=0.85
    nz=nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=5.0; nz.inputs['Detail'].default_value=4.0
    for n in (vor,vor2,nz):
        _link(nt,tc.outputs['Object'],mp.inputs['Vector']) if n is vor else None
        _link(nt,mp.outputs['Vector'],n.inputs['Vector'])
    seam=nt.nodes.new('ShaderNodeValToRGB')
    seam.color_ramp.elements[0].position=0.0; seam.color_ramp.elements[0].color=(0,0,0,1)
    seam.color_ramp.elements[1].position=0.09; seam.color_ramp.elements[1].color=(1,1,1,1)
    _link(nt,vor.outputs['Distance'],seam.inputs['Fac'])
    tone=nt.nodes.new('ShaderNodeValToRGB')
    tone.color_ramp.elements[0].color=(*srgb((0.48,0.46,0.42)),1)
    tone.color_ramp.elements[1].color=(*srgb((0.78,0.74,0.66)),1)
    el=tone.color_ramp.elements.new(0.5); el.color=(*srgb((0.62,0.60,0.54)),1)
    _link(nt,vor2.outputs['Color'],tone.inputs['Fac'])
    mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'
    _link(nt,seam.outputs['Color'],mx.inputs[0])
    mx.inputs[6].default_value=(*srgb((0.30,0.36,0.24)),1)
    _link(nt,tone.outputs['Color'],mx.inputs[7])
    _link(nt,mx.outputs[2],bs.inputs['Base Color'])
    bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=0.7; bp.inputs['Distance'].default_value=0.08
    _link(nt,vor.outputs['Distance'],bp.inputs['Height']); _link(nt,bp.outputs['Normal'],bs.inputs['Normal'])
    return m

def mats():
    M={}
    M['ground']=ground_mat()
    M['cliff']=cliff_mat()
    M['rock']=rock_moss_mat('rock_moss')
    M['wet_rock']=rock_moss_mat('wet_rock_moss',wet=True)
    M['stone']=make_mat('stone_slab',(0.52,0.50,0.46),0.9,noise_cols=[(0.40,0.39,0.36),(0.66,0.63,0.56)],noise_scale=3.0)
    M['wood']=wood_mat('wood_plank',(0.42,0.27,0.14),(0.72,0.52,0.30))
    M['wood_dark']=wood_mat('wood_dark',(0.30,0.19,0.10),(0.55,0.38,0.20))
    M['wood_red']=wood_mat('wood_red_crate',(0.55,0.24,0.13),(0.82,0.45,0.26))
    M['bark']=make_mat('bark',(0.36,0.25,0.16),0.95,noise_cols=[(0.24,0.16,0.10),(0.50,0.37,0.23)],noise_scale=5.0,bump=0.7)
    M['stump_top']=stump_top_mat()
    M['leaf']=make_mat('leaf_canopy',(0.16,0.46,0.16),0.9,noise_cols=[(0.08,0.28,0.10),(0.30,0.54,0.20),(0.17,0.42,0.16)],noise_scale=5.5,bump=0.65,sheen=0.18)
    M['leaf_dark']=make_mat('leaf_inner_dark',(0.13,0.30,0.14),0.95,noise_cols=[(0.07,0.22,0.09),(0.20,0.40,0.17)],noise_scale=5.0,bump=0.6,sheen=0.12)
    M['leaf_light']=make_mat('leaf_light',(0.38,0.66,0.24),0.9,noise_cols=[(0.20,0.46,0.16),(0.46,0.68,0.28)],noise_scale=5.5,bump=0.65,sheen=0.2)
    M['leaf_warm']=make_mat('leaf_warm',(0.46,0.58,0.24),0.9,noise_cols=[(0.28,0.44,0.13),(0.56,0.66,0.26)],noise_scale=5.5,bump=0.65,sheen=0.2)
    M['grass_blade']=grass_vcol_mat()
    M['broadleaf']=make_mat('broadleaf',(0.24,0.50,0.22),0.8,noise_cols=[(0.14,0.38,0.15),(0.40,0.64,0.28)],noise_scale=4.5,bump=0.35,sheen=0.2)
    M['moss']=make_mat('moss_patch',(0.30,0.50,0.24),0.95,noise_cols=[(0.18,0.38,0.16),(0.46,0.62,0.30)],noise_scale=9.0,bump=0.5)
    M['rope']=make_mat('rope',(0.62,0.50,0.34),0.95,noise_cols=[(0.48,0.38,0.24),(0.76,0.64,0.44)],noise_scale=8.0)
    M['iron']=make_mat('iron_dark',(0.22,0.23,0.26),0.45,metallic=0.85,noise_cols=[(0.14,0.15,0.18),(0.38,0.40,0.44)],noise_scale=4.0)
    M['bronze']=make_mat('bell_bronze',(0.72,0.50,0.22),0.32,metallic=0.92,noise_cols=[(0.55,0.38,0.16),(0.92,0.70,0.34),(0.62,0.58,0.36)],noise_scale=2.5,bump=0.2)
    M['spring_red']=make_mat('spring_red_metal',(0.72,0.18,0.12),0.38,metallic=0.55,noise_cols=[(0.55,0.12,0.09),(0.88,0.30,0.18)],noise_scale=4.0)
    M['water']=water_mat('lagoon_water',(0.015,0.30,0.44),(0.10,0.62,0.62),0.94)
    M['pond']=water_mat('pond_water',(0.04,0.42,0.48),(0.28,0.76,0.68),0.92)
    M['falls']=falls_mat()
    M['foam']=make_mat('foam',(0.96,0.99,1.0),0.55,noise_cols=[(0.82,0.92,0.96),(1.0,1.0,1.0)],noise_scale=6.0,bump=0.3)
    M['mist']=mist_mat()
    M['cloud']=make_mat('cloud',(0.97,0.98,1.0),1.0,noise_cols=[(0.84,0.89,0.96),(1.0,1.0,1.0)],noise_scale=0.9,bump=0.08,sheen=0.3)
    M['goose']=make_mat('goose_white',(0.96,0.95,0.92),0.85,noise_cols=[(0.86,0.85,0.82),(1.0,1.0,0.98)],noise_scale=5.0,bump=0.15)
    M['goose_wing']=make_mat('goose_wing',(0.82,0.82,0.80),0.88,noise_cols=[(0.68,0.69,0.68),(0.92,0.92,0.90)],noise_scale=6.0)
    M['beak']=make_mat('beak_orange',(0.92,0.50,0.12),0.6)
    M['eye']=make_mat('eye_black',(0.05,0.05,0.06),0.3)
    M['scarf']=make_mat('scarf_red',(0.78,0.16,0.14),0.9,noise_cols=[(0.62,0.10,0.10),(0.90,0.28,0.20)],noise_scale=6.0)
    M['straw']=make_mat('straw',(0.78,0.64,0.34),0.95,noise_cols=[(0.62,0.48,0.22),(0.90,0.78,0.48)],noise_scale=9.0)
    M['egg']=make_mat('egg',(0.94,0.90,0.80),0.6)
    M['banner_red']=make_mat('banner_red',(0.80,0.22,0.18),0.9)
    M['banner_teal']=make_mat('banner_teal',(0.12,0.55,0.58),0.9)
    M['banner_gold']=make_mat('banner_gold',(0.90,0.66,0.20),0.9)
    M['lantern']=make_mat('lantern',(1.0,0.80,0.45),0.6,emission=(1.0,0.72,0.35),emission_strength=0.7)
    M['blob']=make_mat('blob_shadow',(0.05,0.10,0.05),1.0,alpha=0.16)
    M['far1']=make_mat('far_mountain_near',(0.20,0.48,0.30),1.0,noise_cols=[(0.10,0.34,0.20),(0.36,0.62,0.34)],noise_scale=0.35,bump=0.7)
    M['far2']=make_mat('far_mountain_mid',(0.28,0.54,0.52),1.0,noise_cols=[(0.16,0.42,0.42),(0.44,0.68,0.58)],noise_scale=0.3,bump=0.5)
    M['far3']=make_mat('far_mountain_far',(0.62,0.76,0.86),1.0,noise_cols=[(0.52,0.68,0.80),(0.76,0.86,0.92)],noise_scale=0.25,bump=0.2)
    M['cobble']=cobble_mat()
    M['tile']=make_mat('roof_tile',(0.62,0.30,0.18),0.82,noise_cols=[(0.44,0.20,0.12),(0.80,0.44,0.26)],noise_scale=5.0,bump=0.5)
    M['banner_blue']=make_mat('banner_blue',(0.10,0.28,0.62),0.88,noise_cols=[(0.06,0.18,0.46),(0.18,0.40,0.78)],noise_scale=3.0)
    M['cream']=make_mat('cream_cloth',(0.96,0.90,0.76),0.9,noise_cols=[(0.86,0.78,0.62),(1.0,0.96,0.86)],noise_scale=4.0)
    M['awning_red']=make_mat('awning_red',(0.78,0.24,0.20),0.88)
    M['soil']=make_mat('soil_dark',(0.30,0.21,0.13),0.98,noise_cols=[(0.18,0.12,0.07),(0.44,0.32,0.20)],noise_scale=6.0,bump=0.6)
    M['copper']=make_mat('copper_pipe',(0.62,0.34,0.18),0.34,metallic=0.9,noise_cols=[(0.42,0.22,0.12),(0.86,0.52,0.28),(0.36,0.52,0.44)],noise_scale=3.0,bump=0.2)
    M['gold_trim']=make_mat('gold_trim',(0.92,0.68,0.28),0.28,metallic=0.92,noise_cols=[(0.70,0.48,0.16),(1.0,0.84,0.42)],noise_scale=2.5)
    M['flower_red']=make_mat('flower_red',(0.82,0.20,0.20),0.72)
    M['balloon_blue']=make_mat('balloon_blue',(0.16,0.48,0.92),0.32)
    M['balloon_pink']=make_mat('balloon_pink',(0.94,0.52,0.68),0.32)
    M['balloon_yellow']=make_mat('balloon_yellow',(0.97,0.80,0.28),0.32)
    for nm,col in [('flower_pink',(0.93,0.58,0.68)),('flower_yellow',(0.96,0.82,0.38)),
                   ('flower_white',(0.97,0.96,0.92)),('flower_purple',(0.66,0.54,0.86)),
                   ('flower_orange',(0.94,0.62,0.32))]:
        M[nm]=make_mat(nm,col,0.75)
    return M

# ---------------- geometry helpers ----------------
def mesh_obj(name, verts, faces, mat=None, smooth=True, loc=(0,0,0), coll=None, colors=None):
    me = bpy.data.meshes.new(name+'_mesh')
    me.from_pydata([tuple(v) for v in verts], [], faces); me.update()
    ob = bpy.data.objects.new(name, me)
    (coll or bpy.context.collection).objects.link(ob)
    ob.location = loc
    if mat: me.materials.append(mat)
    if colors:
        attr=me.color_attributes.new(name='col',type='FLOAT_COLOR',domain='POINT')
        for i,c in enumerate(colors): attr.data[i].color=(*c,1.0)
    if smooth:
        for p in me.polygons: p.use_smooth = True
    return ob
class Accum:
    def __init__(self): self.v=[]; self.f=[]; self.c=[]
    def add(self, verts, faces, m4=None, colors=None):
        base=len(self.v)
        for v in verts:
            vv = Vector(v)
            if m4: vv = m4 @ vv
            self.v.append(tuple(vv))
        if colors: self.c.extend(colors)
        elif self.c: self.c.extend([(1,1,1)]*len(verts))
        for f in faces: self.f.append(tuple(base+i for i in f))
    def build(self, name, mat, smooth=True, coll=None):
        return mesh_obj(name, self.v, self.f, mat, smooth, coll=coll,
                        colors=self.c if len(self.c)==len(self.v) else None)
def blade_geom(h=0.35, w=0.045, lean=0.14, yaw=0.0, base=(0,0,0), curl=0.0):
    """curved tapered ribbon: wide near root-third, soft rounded tip, centre ridge.
    Returns verts/faces/colors(root dark -> tip yellow-green)."""
    dx,dy=math.cos(yaw),math.sin(yaw); px,py=-dy,dx
    rows=[(0.0,0.45),(0.28,0.85),(0.55,0.72),(0.8,0.42),(1.0,0.06)]
    verts=[]; cols=[]
    c_root=srgb((0.14,0.34,0.11)); c_mid=srgb((0.27,0.52,0.18)); c_tip=srgb((0.58,0.72,0.30))
    for t,wf in rows:
        bend=lean*(t*t)*1.6; zz=h*(t-0.18*t*t*abs(lean)*2)
        cx=base[0]+dx*bend+px*curl*t*t; cy=base[1]+dy*bend+py*curl*t*t
        hw=w*wf
        verts += [(cx-px*hw,cy-py*hw,base[2]+zz),(cx,cy,base[2]+zz+0.012),(cx+px*hw,cy+py*hw,base[2]+zz)]
        c=mix3(c_root,c_mid,t*1.6) if t<0.6 else mix3(c_mid,c_tip,(t-0.6)/0.4)
        cols += [c,c,c]
    faces=[]
    for i in range(len(rows)-1):
        a=3*i; faces += [(a,a+1,a+4,a+3),(a+1,a+2,a+5,a+4)]
    return verts,faces,cols
def oval_leaf_geom(length=0.34,width=0.16,yaw=0.0,tilt=0.5,base=(0,0,0.02)):
    dx,dy=math.cos(yaw),math.sin(yaw); px,py=-dy,dx
    rows=[(0.0,0.15,0.0),(0.35,1.0,0.35),(0.7,0.85,0.75),(1.0,0.08,1.0)]
    verts=[]; cols=[]
    for t,wf,zf in rows:
        cx=base[0]+dx*length*t; cy=base[1]+dy*length*t
        zz=base[2]+math.sin(tilt)*length*0.55*zf-0.10*length*t*t
        hw=width*0.5*wf
        verts += [(cx-px*hw,cy-py*hw,zz),(cx,cy,zz+0.02),(cx+px*hw,cy+py*hw,zz)]
        c=mix3(srgb((0.16,0.40,0.15)),srgb((0.38,0.62,0.25)),t); cols += [c,c,c]
    faces=[]
    for i in range(3):
        a=3*i; faces += [(a,a+1,a+4,a+3),(a+1,a+2,a+5,a+4)]
    return verts,faces,cols
def box_geom(dims):
    x,y,z = dims[0]/2,dims[1]/2,dims[2]/2
    v=[(-x,-y,-z),(x,-y,-z),(x,y,-z),(-x,y,-z),(-x,-y,z),(x,-y,z),(x,y,z),(-x,y,z)]
    f=[(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)]
    return v,f
def box(name, loc, dims, mat, rot=(0,0,0), coll=None, bevel=0.02):
    v,f = box_geom(dims)
    ob = mesh_obj(name, v, f, mat, False, tuple(loc), coll)
    ob.rotation_euler = rot
    if bevel>0:
        mod = ob.modifiers.new('bev','BEVEL'); mod.width=min(bevel,min(dims)*0.3); mod.segments=2
    return ob
def ellipsoid(name, loc, radii, mat, seed=0, disp=0.16, seg=18, rings=12, rot=(0,0,0), coll=None, flat_bottom=False, faceted=False):
    verts=[]; faces=[]
    for ri in range(rings+1):
        phi = math.pi*ri/rings
        for si in range(seg):
            th = 2*math.pi*si/seg
            d = 1 + disp*(fbm(math.cos(th)*1.6+seed*3.1, math.sin(th)*1.6+phi*1.3, seed)-0.5)*2
            x = radii[0]*d*math.sin(phi)*math.cos(th)
            y = radii[1]*d*math.sin(phi)*math.sin(th)
            z = radii[2]*d*math.cos(phi)
            if flat_bottom: z = max(z, -radii[2]*0.55)
            verts.append((x,y,z))
    for ri in range(rings):
        for si in range(seg):
            a=ri*seg+si; b=ri*seg+(si+1)%seg; c=(ri+1)*seg+si; e=(ri+1)*seg+(si+1)%seg
            faces.append((a,c,e,b))
    ob = mesh_obj(name, verts, faces, mat, not faceted, tuple(loc), coll)
    ob.rotation_euler = rot
    return ob
def tube(name, points, r0, r1, mat, seg=8, coll=None):
    pts=[Vector(p) for p in points]; verts=[]; faces=[]
    for i,p in enumerate(pts):
        t = i/max(1,len(pts)-1); r = mix(r0,r1,t)
        tang = (pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)])
        if tang.length==0: tang=Vector((0,0,1))
        tang.normalize()
        up = Vector((0,0,1)) if abs(tang.z)<0.9 else Vector((1,0,0))
        n1 = tang.cross(up).normalized(); n2 = tang.cross(n1).normalized()
        for j in range(seg):
            a=2*math.pi*j/seg
            verts.append(tuple(p + (n1*math.cos(a)+n2*math.sin(a))*r))
    for i in range(len(pts)-1):
        for j in range(seg):
            a=i*seg+j; b=i*seg+(j+1)%seg; c=(i+1)*seg+j; e=(i+1)*seg+(j+1)%seg
            faces.append((a,b,e,c))
    return mesh_obj(name, verts, faces, mat, True, coll=coll)
def curve_obj(name, points, radius, mat, cyclic=False, bevel_res=3, coll=None, taper=None):
    cu = bpy.data.curves.new(name+'_curve','CURVE'); cu.dimensions='3D'
    cu.bevel_depth=radius; cu.bevel_resolution=bevel_res; cu.resolution_u=6
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(points)-1)
    for bp,p in zip(sp.bezier_points, points):
        bp.co=tuple(p); bp.handle_left_type='AUTO'; bp.handle_right_type='AUTO'
    sp.use_cyclic_u=cyclic
    ob=bpy.data.objects.new(name,cu); (coll or bpy.context.collection).objects.link(ob)
    if mat: cu.materials.append(mat)
    return ob
def catenary(a,b,sag,n=14):
    a,b=Vector(a),Vector(b); pts=[]
    for i in range(n+1):
        t=i/n; p=a.lerp(b,t); p.z -= sag*4*t*(1-t); pts.append(tuple(p))
    return pts
def lathe(name, profile, mat, seg=28, loc=(0,0,0), coll=None):
    verts=[]; faces=[]
    for (r,z) in profile:
        for j in range(seg):
            a=2*math.pi*j/seg; verts.append((r*math.cos(a),r*math.sin(a),z))
    for i in range(len(profile)-1):
        for j in range(seg):
            a=i*seg+j; b=i*seg+(j+1)%seg; c=(i+1)*seg+j; e=(i+1)*seg+(j+1)%seg
            faces.append((a,b,e,c))
    return mesh_obj(name,verts,faces,mat,True,tuple(loc),coll)
def disc(name, loc, radius, mat, seg=36, coll=None, rz=0.0):
    verts=[(0,0,0)]; faces=[]
    for j in range(seg):
        a=2*math.pi*j/seg; verts.append((radius*math.cos(a),radius*math.sin(a),0))
    for j in range(seg): faces.append((0,1+j,1+(j+1)%seg))
    ob=mesh_obj(name,verts,faces,mat,True,tuple(loc),coll); ob.rotation_euler=(0,0,rz)
    return ob
def empty_obj(name, loc=(0,0,0), parent=None):
    ob=bpy.data.objects.new(name,None); bpy.context.collection.objects.link(ob)
    ob.location=loc
    if parent: ob.parent=parent
    return ob
def parent_keep(ob, parent):
    ob.parent=parent
    ob.matrix_parent_inverse = parent.matrix_world.inverted()

# ---------------- terrain (continuous 3D, 8.3) ----------------
def build_terrain(M):
    radii=[0.6,2,4,6,8,10,11.5,13,14.2,15.4,16.6,17.8,19,20.2,21.4,22.6,23.8,25,26.2,27.4,28.6,29.8,31,32.2,33.4,34.6,35.8,37]
    NT=240; verts=[]; faces=[]; masks=[]
    plaza_c=P(ZONES['plaza'],PATH_R)
    for r in radii:
        for j in range(NT):
            th=2*math.pi*j/NT; x=r*math.cos(th); y=r*math.sin(th)
            z=ground_h(x,y); verts.append((x,y,z))
            s=s_of_xy(x,y)
            path_m=(1-sstep(1.05,1.85,abs(r-PATH_R)))*sstep(15,18,r)*(1-sstep(30,32,r))
            if ds_wrap(s,ZONES['bridge'])<0.02: path_m*=0.25
            plaza_m=(1-sstep(4.2,6.2,math.hypot(x-plaza_c[0],y-plaza_c[1])))*0.95
            sand_m=(1-sstep(0.35,0.9,abs(z-0.18)))*sstep(12.5,14.5,r)*(1-sstep(16.5,18.5,r))
            masks.append((path_m,plaza_m,sand_m,1.0))
    NR=len(radii)
    for i in range(NR-1):
        for j in range(NT):
            a=i*NT+j; b=i*NT+(j+1)%NT; c=(i+1)*NT+j; e=(i+1)*NT+(j+1)%NT
            faces.append((a,c,e,b))
    ob=mesh_obj('terrain_ring',verts,faces,M['ground'],True)
    attr=ob.data.color_attributes.new(name='mask',type='FLOAT_COLOR',domain='POINT')
    for i,mk in enumerate(masks): attr.data[i].color=mk
    # cliff underside (floating island body)
    verts=[]; faces=[]; SEG=140
    rows=[(37,0.0),(36.4,-2.2),(34.6,-5.0),(31,-8.0),(25,-11.0),(16,-13.6),(6,-15.2),(0.01,-15.8)]
    for ri,(rr,dz) in enumerate(rows):
        for j in range(SEG):
            a=2*math.pi*j/SEG
            n=1+0.07*(fbm(math.cos(a)*2.6+ri*0.9,math.sin(a)*2.6)-0.5)*2
            x=math.cos(a)*rr*n; y=math.sin(a)*rr*n
            top=ground_h(clamp(x,-36,36),clamp(y,-36,36)) if ri==0 else -4.6
            verts.append((x,y,(top if ri==0 else 0)+dz))
    for ri in range(len(rows)-1):
        for j in range(SEG):
            a=ri*SEG+j; b=ri*SEG+(j+1)%SEG; c=(ri+1)*SEG+j; e=(ri+1)*SEG+(j+1)%SEG
            faces.append((a,c,e,b))
    mesh_obj('island_cliff',verts,faces,M['cliff'],True)
    # lagoon + gorge stream + goose pond water (3D space, 2D flow texture per doc15 4.5)
    disc('lagoon_water',(0,0,0.16),15.6,M['water'],64)
    # shore foam ribbon: irregular alpha-noise edge where water meets sand (no hard circle)
    acc=Accum(); SEG3=140
    for j in range(SEG3+1):
        a=2*math.pi*j/SEG3
        r_in=14.55+0.55*fbm(math.cos(a)*3+4,math.sin(a)*3)
        r_out=15.85+0.45*fbm(math.cos(a)*2.4+9,math.sin(a)*2.4)
        acc.add([(r_in*math.cos(a),r_in*math.sin(a),0.20),(r_out*math.cos(a),r_out*math.sin(a),0.19)],[])
    acc.f=[(2*j,2*j+1,2*j+3,2*j+2) for j in range(SEG3)]
    acc.build('shore_foam_ribbon',M['foam'],True)
    # lily pads + buds break up the flat lake surface near shore
    for i in range(26):
        a=random.uniform(0,6.28); rr=random.uniform(11.5,14.2)
        x,y=rr*math.cos(a),rr*math.sin(a)
        pad=disc('lily_pad',(x,y,0.21),random.uniform(0.28,0.55),M['broadleaf'],14)
        pad.scale=(1.0,random.uniform(0.75,0.95),1.0); pad.rotation_euler=(0,0,random.uniform(0,3))
        if i%5==0:
            ellipsoid('lily_bud',(x+0.15,y+0.1,0.34),(0.09,0.09,0.13),M['flower_pink'],seed=i,seg=8,rings=6)
    gx,gy=P(ZONES['bridge'],24.5)
    stream=disc('gorge_stream',(gx,gy,-3.05),4.6,M['pond'],36)
    stream.scale=(1.0,1.9,1.0); stream.rotation_euler=(0,0,yaw_travel(ZONES['bridge'])+math.pi/2)
    px,py=P(ZONES['goose'],19.0)
    disc('goose_pond',(px,py,elev(ZONES['goose'])-0.62),3.0,M['pond'],36)
    # path ribbon mask mesh (GN proximity target, hidden) + avoid discs
    verts=[]; faces=[]; N=180
    for i in range(N+1):
        s=i/N
        for rr in (PATH_R-1.9,PATH_R+1.9):
            x,y=P(s,rr); verts.append((x,y,ground_h(x,y)+0.05))
    for i in range(N):
        a=2*i; faces.append((a,a+1,a+3,a+2))
    pm=mesh_obj('PathMaskMesh',verts,faces,None,True); pm.hide_render=True
    acc=Accum()
    for (s,r,rad) in [(0.0,PATH_R,3.2),(ZONES['crates'],PATH_R,4.2),(0.235,PATH_R,3.4),
                      (ZONES['bridge'],PATH_R,4.6),(ZONES['sluice'],21,5.2),(ZONES['sluice'],PATH_R,3.6),
                      (ZONES['goose'],PATH_R,3.6),(ZONES['goose'],19,3.6),(ZONES['plaza'],PATH_R,6.4),(0.0,30.5,6.5),(0.985,PATH_R,4.5)]:
        cx,cy=P(s,r); vv=[(cx,cy,ground_h(cx,cy)+0.05)]; ff=[]
        for j in range(16):
            a=2*math.pi*j/16; x=cx+rad*math.cos(a); y=cy+rad*math.sin(a)
            vv.append((x,y,ground_h(x,y)+0.05))
        for j in range(16): ff.append((0,1+j,1+(j+1)%16))
        acc.add(vv,ff)
    av=acc.build('AvoidMaskMesh',None); av.hide_render=True
    # stone slabs along path (readable route, near detail)
    acc=Accum()
    for i in range(150):
        s=i/150+random.uniform(-0.0015,0.0015)
        if ds_wrap(s,ZONES['bridge'])<0.021 or ds_wrap(s,ZONES['sluice'])<0.012: continue
        r=PATH_R+random.uniform(-0.9,0.9); x,y=P(s,r)
        rad=random.uniform(0.20,0.32); vv=[(0,0,0.055)]; ff=[]; SEG2=9
        for j in range(SEG2):
            a=2*math.pi*j/SEG2; rr=rad*(0.8+0.4*fbm(j*1.3,i))
            vv.append((math.cos(a)*rr,math.sin(a)*rr*0.8,0.02))
        for j in range(SEG2): ff.append((0,1+j,1+(j+1)%SEG2))
        m4=Matrix.Translation((x,y,ground_h(x,y)+0.015))@Euler((0,0,random.uniform(0,3))).to_matrix().to_4x4()
        acc.add(vv,ff,m4)
    acc.build('path_stone_slabs',M['stone'],True)
    return ob

def build_far(M):
    """three grounded ridge layers with real depth (rows base->crest), far tree speckle,
    soft cloud clusters; no flat bands, no mist sphere/wall, no floating hills."""
    # distant land as annulus heightfields (ground continuing to horizon,
    # not ring walls): hills grow with radius, faceted, colour fades by layer
    layers=[(52,122,-2.2,5.2,M['far1'],3),(116,178,-1.2,9.0,M['far2'],7),(172,268,0.2,15.0,M['far3'],11)]
    for (r0,r1,hbase,hamp,mat,seed) in layers:
        SEG=170; ROWS=7; verts=[]; faces=[]
        for ri in range(ROWS):
            t=ri/(ROWS-1)
            for j in range(SEG+1):
                a=2*math.pi*j/SEG
                rr=r0+(r1-r0)*t
                hill=fbm(math.cos(a)*3.1+seed+rr*0.012,math.sin(a)*3.1+seed*1.7+rr*0.012)
                hill2=fbm(math.cos(a)*7.3+seed*2,math.sin(a)*7.3+rr*0.03)
                zz=hbase+hamp*(t**1.6)*(0.25+1.35*hill**1.7)+1.4*t*max(0,hill2-0.55)
                if ri==0: zz=min(zz,-0.9)
                verts.append((rr*math.cos(a),rr*math.sin(a),zz))
        for ri in range(ROWS-1):
            for j in range(SEG):
                a=ri*(SEG+1)+j; faces.append((a,a+1,a+SEG+2,a+SEG+1))
        mesh_obj(f'far_ridge_{r0}',verts,faces,mat,False)
    # clouds: flattened multi-puff clusters, flat-ish bottoms, high and far
    clouds=empty_obj('CloudsDrift')
    for i in range(11):
        a=random.uniform(0,2*math.pi); rad=random.uniform(75,125); z=random.uniform(30,48)
        cx,cy=rad*math.cos(a),rad*math.sin(a); sc=random.uniform(3.2,6.0)
        for k in range(7):
            ox=random.uniform(-1.5,1.5)*sc*0.75; oy=random.uniform(-0.5,0.5)*sc*0.5
            oz=random.uniform(-0.15,0.55)*sc*0.32-abs(ox)*0.10
            rr=sc*random.uniform(0.42,0.72)
            ob=ellipsoid(f'cloud_{i}_{k}',(cx+ox,cy+oy,z+oz),(rr,rr*0.72,rr*0.42),
                         M['cloud'],seed=i*7+k,disp=0.13,seg=14,rings=9,flat_bottom=True)
            parent_keep(ob,clouds)
    return clouds

# ---------------- scatter sources + Geometry Nodes (8.1, real GN trees) ----------------
def make_collection(name):
    c=bpy.data.collections.new(name); bpy.context.scene.collection.children.link(c); return c
def _grass_tuft(M,coll,name,n_blades,h_range,w_range,lean_range,seed_off=0):
    acc=Accum()
    for b in range(n_blades):
        a=random.uniform(0,6.28); rr=random.uniform(0,0.19)
        base=(rr*math.cos(a),rr*math.sin(a),-0.02)
        yaw=random.uniform(0,6.28)
        v,f,c=blade_geom(h=random.uniform(*h_range),w=random.uniform(*w_range),
                         lean=random.uniform(*lean_range),yaw=yaw,base=base,
                         curl=random.uniform(-0.08,0.08))
        acc.add(v,f,colors=c)
    # low clover leaves at tuft base soften ground contact
    for b in range(3):
        v,f,c=oval_leaf_geom(length=random.uniform(0.16,0.26),width=0.13,
                             yaw=random.uniform(0,6.28),tilt=0.35,base=(random.uniform(-0.14,0.14),random.uniform(-0.14,0.14),0.01))
        acc.add(v,f,colors=c)
    return acc.build(name,M['grass_blade'],True,coll=coll)

def _leaf_puffs(parts,M,coll,prefix,centre,radii,n,seed,mat_cycle):
    for i in range(n):
        # shell distribution with gaps: direction biased outward/up
        th=random.uniform(0,6.28); ph=math.acos(random.uniform(-0.55,1.0))
        rr=random.uniform(0.55,1.0)
        x=centre[0]+radii[0]*rr*math.sin(ph)*math.cos(th)
        y=centre[1]+radii[1]*rr*math.sin(ph)*math.sin(th)
        z=centre[2]+radii[2]*rr*math.cos(ph)
        pr=random.uniform(0.13,0.24)*(radii[0]/2.2+0.45)
        parts.append(ellipsoid(f'{prefix}_puff{i}',(x,y,z),
                     (pr,pr*random.uniform(0.8,1.0),pr*0.72),
                     mat_cycle[i%len(mat_cycle)],seed=seed+i,disp=0.50,seg=8,rings=6,coll=coll,faceted=True))
    return parts

def build_scatter_sources(M):
    src=make_collection('ScatterSrc')
    # grass: 3 tuft variants (short lawn / medium meadow / tall+wide mix) - GN picks per instance
    grass_coll=make_collection('GrassSrc')
    _grass_tuft(M,grass_coll,'src_grass_short',30,(0.14,0.26),(0.016,0.026),(0.02,0.09))
    _grass_tuft(M,grass_coll,'src_grass_medium',32,(0.24,0.42),(0.018,0.030),(0.04,0.15))
    _grass_tuft(M,grass_coll,'src_grass_tall',28,(0.38,0.62),(0.020,0.034),(0.06,0.20))
    # broadleaf rosette
    acc=Accum()
    for b in range(9):
        v,f,c=oval_leaf_geom(length=random.uniform(0.22,0.37),width=random.uniform(0.11,0.17),
                             yaw=2*math.pi*b/9+random.uniform(-0.25,0.25),tilt=random.uniform(0.35,0.75))
        acc.add(v,f,colors=c)
    broad=acc.build('src_broadleaf',M['grass_blade'],True,coll=src)
    # moss / ground-cover patch: flattened noisy disc cluster
    moss_parts=[ellipsoid('src_moss_a',(0,0,0.035),(0.40,0.35,0.085),M['moss'],seed=3,disp=0.38,seg=12,rings=8,coll=src,flat_bottom=True),
                ellipsoid('src_moss_b',(0.32,0.16,0.03),(0.27,0.24,0.07),M['moss'],seed=4,disp=0.38,seg=10,rings=7,coll=src,flat_bottom=True),
                ellipsoid('src_moss_c',(-0.30,-0.14,0.03),(0.24,0.22,0.065),M['leaf_light'],seed=5,disp=0.38,seg=10,rings=7,coll=src,flat_bottom=True)]
    moss=join_objects(moss_parts,'src_moss')
    # flowers: smaller rounded petals, leafy base, softer colours
    flowers=make_collection('FlowerSrc')
    for vi,col in enumerate(['flower_pink','flower_yellow','flower_white','flower_purple','flower_orange']):
        parts=[]
        parts.append(tube(f'src_flower{vi}_stem',[(0,0,0),(0.04,0.02,0.26)],0.016,0.011,M['broadleaf'],5,coll=flowers))
        acc=Accum()
        for lf in range(4):
            v,f,c=oval_leaf_geom(length=0.20,width=0.11,yaw=2*math.pi*lf/4+vi,tilt=0.4)
            acc.add(v,f,colors=c)
        parts.append(acc.build(f'src_flower{vi}_leaves',M['grass_blade'],True,coll=flowers))
        acc=Accum()
        for pp in range(7):
            a=2*math.pi*pp/7
            # rounded petal: 3-row oval tilted up
            for (t,wf,zz) in [(0.0,0.25,0.285),(0.55,1.0,0.315),(1.0,0.35,0.345)]:
                cx=0.115*t*math.cos(a); cy=0.115*t*math.sin(a)
                px,py=-math.sin(a),math.cos(a); hw=0.045*wf
                acc.add([(cx-px*hw,cy-py*hw,zz),(cx+px*hw,cy+py*hw,zz)],[])
            base_i=len(acc.v)-6
            acc.f += [(base_i,base_i+1,base_i+3,base_i+2),(base_i+2,base_i+3,base_i+5,base_i+4)]
        parts.append(acc.build(f'src_flower{vi}_petals',M[col],True,coll=flowers))
        parts.append(ellipsoid(f'src_flower{vi}_core',(0,0,0.315),(0.038,0.038,0.03),M['banner_gold'],seg=8,rings=6,coll=flowers))
        join_objects(parts,f'src_flower_{vi}')
    # bush: dark core + leaf-puff shell (no smooth balls)
    bush_parts=[ellipsoid('src_bush_core',(0,0,0.40),(0.58,0.52,0.42),M['leaf_dark'],seed=5,disp=0.34,seg=12,rings=9,coll=src)]
    _leaf_puffs(bush_parts,M,src,'src_bush',(0,0,0.46),(0.72,0.64,0.52),44,11,[M['leaf'],M['leaf_light'],M['leaf_warm']])
    bush=join_objects(bush_parts,'src_bush')
    # small faceted mossy rock
    rock=ellipsoid('src_rock',(0,0,0.15),(0.44,0.36,0.28),M['rock'],seed=9,disp=0.42,seg=11,rings=8,coll=src,flat_bottom=True,faceted=True)
    # reed clump: curved ribbons + few cattail heads
    acc=Accum()
    for b in range(13):
        a=random.uniform(0,6.28); rr=random.uniform(0,0.24); x,y=rr*math.cos(a),rr*math.sin(a)
        v,f,c=blade_geom(h=random.uniform(0.75,1.25),w=0.032,lean=random.uniform(0.04,0.22),
                         yaw=random.uniform(0,6.28),base=(x,y,-0.03),curl=random.uniform(-0.06,0.06))
        acc.add(v,f,colors=c)
    reed=acc.build('src_reed',M['grass_blade'],True,coll=src)
    # trees: 3 structurally distinct variants, recursive branches + puff canopy
    trees=make_collection('TreeSrc')
    variants=[# (height, spread, lean, canopy_z_ratio, puff_n, leaf cycle)
        (4.4,1.85,0.18,0.80,170,[M['leaf'],M['leaf_light'],M['leaf']]),
        (3.2,1.55,-0.10,0.74,150,[M['leaf_light'],M['leaf_warm'],M['leaf']]),
        (3.9,1.45,0.55,0.82,155,[M['leaf_warm'],M['leaf'],M['leaf_light']])]
    for vi,(hgt,spread,lean,czr,puff_n,cycle) in enumerate(variants):
        parts=[]
        # root flare
        for ri in range(5):
            a=2*math.pi*ri/5+vi
            parts.append(tube(f'src_tree{vi}_root{ri}',
                [(0.10*math.cos(a),0.10*math.sin(a),0.42),(0.62*math.cos(a),0.62*math.sin(a),-0.06)],
                0.15,0.05,M['bark'],6,coll=trees))
        trunk_pts=[(0,0,-0.18),(lean*0.25,0.05,hgt*0.34),(lean*0.65,-0.04,hgt*0.58),(lean,0.06,hgt*czr)]
        parts.append(tube(f'src_tree{vi}_trunk',trunk_pts,0.42,0.15,M['bark'],9,coll=trees))
        branch_tips=[]
        for bi in range(6):
            a=2*math.pi*bi/6+vi*0.8+random.uniform(-0.25,0.25)
            start_z=hgt*(0.52+0.07*(bi%3))
            sx=lean*(start_z/hgt)
            mid=(sx+math.cos(a)*spread*0.48,math.sin(a)*spread*0.48,start_z+hgt*0.16)
            tip=(lean+math.cos(a)*spread*random.uniform(0.75,1.0),
                 math.sin(a)*spread*random.uniform(0.75,1.0),hgt*(czr+random.uniform(0.02,0.22)))
            parts.append(tube(f'src_tree{vi}_br{bi}',[(sx,0,start_z),mid,tip],0.13,0.035,M['bark'],6,coll=trees))
            branch_tips.append(tip)
            # secondary twig
            a2=a+random.uniform(-0.7,0.7)
            tip2=(mid[0]+math.cos(a2)*spread*0.42,mid[1]+math.sin(a2)*spread*0.42,mid[2]+hgt*0.18)
            parts.append(tube(f'src_tree{vi}_tw{bi}',[mid,tip2],0.055,0.02,M['bark'],5,coll=trees))
            branch_tips.append(tip2)
        centre=(lean,0,hgt*(czr+0.14)); radii=(spread,spread*0.92,spread*0.66)
        parts.append(ellipsoid(f'src_tree{vi}_core',centre,
                     (radii[0]*0.72,radii[1]*0.72,radii[2]*0.72),M['leaf_dark'],
                     seed=vi*7+2,disp=0.36,seg=12,rings=9,coll=trees))
        _leaf_puffs(parts,M,trees,f'src_tree{vi}',centre,radii,puff_n,vi*31+7,cycle)
        join_objects(parts,f'src_tree_{vi}')
    for c in (src,flowers,trees,grass_coll):
        for ob in c.objects: ob.hide_render=True
    return {'grass':grass_coll,'broad':broad,'moss':moss,'bush':bush,'rock':rock,'reed':reed,
            'flowers':flowers,'trees':trees}

def join_objects(parts,name):
    bpy.ops.object.select_all(action='DESELECT')
    for p in parts: p.select_set(True)
    bpy.context.view_layer.objects.active=parts[0]
    bpy.ops.object.join()
    ob=bpy.context.view_layer.objects.active; ob.name=name
    return ob

def gn_scatter(name, terrain, path_mask, avoid_mask, density_max, scale_range, seed,
               instance_obj=None, instance_coll=None, wind_amp=0.0,
               height_range=(-0.3,8.5), radial_range=(15.2,32.5), slope_min=0.62,
               noise_scale=0.22, path_clear=2.5, avoid_clear=1.2):
    """Real Geometry Nodes tree: ObjectInfo(terrain)->DistributePointsOnFaces(density field:
    noise clump x slope x height x radial x path-proximity x avoid-proximity)->InstanceOnPoints
    [-> wind SetPosition by SceneTime]. Host mesh is a dummy; output is instances only."""
    nt=bpy.data.node_groups.new('GN_'+name,'GeometryNodeTree')
    nt.interface.new_socket(name='Geometry',in_out='INPUT',socket_type='NodeSocketGeometry')
    nt.interface.new_socket(name='Geometry',in_out='OUTPUT',socket_type='NodeSocketGeometry')
    gin=nt.nodes.new('NodeGroupInput'); gout=nt.nodes.new('NodeGroupOutput')
    def N(typ,x=0,y=0):
        n=nt.nodes.new(typ); n.location=(x,y); return n
    def Lk(a,b): nt.links.new(a,b)
    oi=N('GeometryNodeObjectInfo',-900,300); oi.inputs['Object'].default_value=terrain
    dist=N('GeometryNodeDistributePointsOnFaces',-350,300); dist.distribute_method='POISSON'
    dist.inputs['Density Max'].default_value=density_max
    dist.inputs['Seed'].default_value=seed
    dist.inputs['Distance Min'].default_value=0.0
    Lk(oi.outputs['Geometry'],dist.inputs['Mesh'])
    pos=N('GeometryNodeInputPosition',-900,-100)
    nrm=N('GeometryNodeInputNormal',-900,-300)
    sepn=N('ShaderNodeSeparateXYZ',-700,-300); Lk(nrm.outputs['Normal'],sepn.inputs['Vector'])
    sepp=N('ShaderNodeSeparateXYZ',-700,-100); Lk(pos.outputs['Position'],sepp.inputs['Vector'])
    def ramp_node(p0,p1,x,y):
        rp=N('ShaderNodeValToRGB',x,y)
        rp.color_ramp.elements[0].position=p0; rp.color_ramp.elements[0].color=(0,0,0,1)
        rp.color_ramp.elements[1].position=p1; rp.color_ramp.elements[1].color=(1,1,1,1)
        return rp
    def math_node(op,x,y,a=None,b=None):
        n=N('ShaderNodeMath',x,y); n.operation=op
        if a is not None: Lk(a,n.inputs[0])
        if b is not None:
            try: Lk(b,n.inputs[1])
            except Exception: n.inputs[1].default_value=b
        return n
    def map_range(x,y,fmin,fmax,tmin,tmax):
        n=N('ShaderNodeMapRange',x,y)
        n.inputs['From Min'].default_value=fmin; n.inputs['From Max'].default_value=fmax
        n.inputs['To Min'].default_value=tmin; n.inputs['To Max'].default_value=tmax
        n.clamp=True; return n
    # noise clumping
    nz=N('ShaderNodeTexNoise',-700,80); nz.inputs['Scale'].default_value=noise_scale; nz.inputs['Detail'].default_value=4.0
    Lk(pos.outputs['Position'],nz.inputs['Vector'])
    clump=map_range(-480,80,0.32,0.72,0,1); Lk(nz.outputs['Fac'],clump.inputs['Value'])
    # slope mask
    slope=map_range(-480,-300,slope_min,slope_min+0.22,0,1); Lk(sepn.outputs['Z'],slope.inputs['Value'])
    # height mask (fade both ends)
    h1=map_range(-480,-140,height_range[0],height_range[0]+0.8,0,1); Lk(sepp.outputs['Z'],h1.inputs['Value'])
    h2=map_range(-480,-220,height_range[1],height_range[1]-1.2,0,1); Lk(sepp.outputs['Z'],h2.inputs['Value'])
    # radial mask: length of XY
    comb=N('ShaderNodeCombineXYZ',-700,-480); Lk(sepp.outputs['X'],comb.inputs['X']); Lk(sepp.outputs['Y'],comb.inputs['Y'])
    vlen=N('ShaderNodeVectorMath',-560,-480); vlen.operation='LENGTH'; Lk(comb.outputs['Vector'],vlen.inputs[0])
    r1=map_range(-400,-440,radial_range[0],radial_range[0]+1.6,0,1); Lk(vlen.outputs['Value'],r1.inputs['Value'])
    r2=map_range(-400,-520,radial_range[1],radial_range[1]-1.8,0,1); Lk(vlen.outputs['Value'],r2.inputs['Value'])
    # proximity masks (path + avoid zones stay clear)
    def prox_mask(target,clear,x,y):
        oi2=N('GeometryNodeObjectInfo',x-260,y); oi2.inputs['Object'].default_value=target
        px=N('GeometryNodeProximity',x,y); px.target_element='FACES'
        Lk(oi2.outputs['Geometry'],px.inputs['Geometry'])
        Lk(pos.outputs['Position'],px.inputs['Sample Position'])
        mr=map_range(x+180,y,clear*0.55,clear,0,1); Lk(px.outputs['Distance'],mr.inputs['Value'])
        return mr.outputs['Result']
    pm=prox_mask(path_mask,path_clear,-700,520)
    am=prox_mask(avoid_mask,avoid_clear,-700,700)
    # density factor = product of masks (Colour->float via SeparateColor red)
    factors=[clump.outputs['Result'],slope.outputs['Result'],h1.outputs['Result'],h2.outputs['Result'],
             r1.outputs['Result'],r2.outputs['Result'],pm,am]
    acc=factors[0]
    for i,f in enumerate(factors[1:]):
        acc=math_node('MULTIPLY',-120,-60-i*70,acc,f).outputs[0]
    Lk(acc,dist.inputs['Density Factor'])
    # instancing
    inst=N('GeometryNodeInstanceOnPoints',-80,300)
    Lk(dist.outputs['Points'],inst.inputs['Points'])
    if instance_coll is not None:
        ci=N('GeometryNodeCollectionInfo',-350,560)
        ci.inputs['Collection'].default_value=instance_coll
        ci.inputs['Separate Children'].default_value=True
        ci.inputs['Reset Children'].default_value=True
        Lk(ci.outputs['Instances'],inst.inputs['Instance'])
        inst.inputs['Pick Instance'].default_value=True
        rv=N('FunctionNodeRandomValue',-350,700); rv.data_type='INT'
        rv.inputs[4].default_value=0; rv.inputs[5].default_value=len(instance_coll.objects)-1
        rv.inputs['Seed'].default_value=seed+5
        Lk(rv.outputs[2],inst.inputs['Instance Index'])
    else:
        oi3=N('GeometryNodeObjectInfo',-350,560); oi3.inputs['Object'].default_value=instance_obj
        oi3.inputs['As Instance'].default_value=True
        Lk(oi3.outputs['Geometry'],inst.inputs['Instance'])
    rvrot=N('FunctionNodeRandomValue',-350,120); rvrot.data_type='FLOAT'
    rvrot.inputs[2].default_value=0.0; rvrot.inputs[3].default_value=6.283; rvrot.inputs['Seed'].default_value=seed+1
    combrot=N('ShaderNodeCombineXYZ',-180,120); Lk(rvrot.outputs[1],combrot.inputs['Z'])
    Lk(combrot.outputs['Vector'],inst.inputs['Rotation'])
    rvsc=N('FunctionNodeRandomValue',-350,20); rvsc.data_type='FLOAT'
    rvsc.inputs[2].default_value=scale_range[0]; rvsc.inputs[3].default_value=scale_range[1]
    rvsc.inputs['Seed'].default_value=seed+2
    combsc=N('ShaderNodeCombineXYZ',-180,20)
    for k in ('X','Y','Z'): Lk(rvsc.outputs[1],combsc.inputs[k])
    Lk(combsc.outputs['Vector'],inst.inputs['Scale'])
    out_geo=inst.outputs['Instances']
    if wind_amp>0:
        st=N('GeometryNodeInputSceneTime',120,520)
        ph=math_node('MULTIPLY_ADD',300,520,st.outputs['Seconds'],2.0)
        ph.inputs[2].default_value=0.0
        # phase = time*2 + position.x*0.55 + position.y*0.35 (field on instances)
        sepp2=N('ShaderNodeSeparateXYZ',120,300); Lk(pos.outputs['Position'],sepp2.inputs['Vector'])
        t1=math_node('MULTIPLY',300,300,sepp2.outputs['X'],0.55)
        t2=math_node('MULTIPLY',300,220,sepp2.outputs['Y'],0.35)
        t3=math_node('ADD',460,300,t1.outputs[0],t2.outputs[0])
        t4=math_node('ADD',460,420,t3.outputs[0],ph.outputs[0])
        sn=math_node('SINE',620,420,t4.outputs[0])
        amp=math_node('MULTIPLY',620,320,sn.outputs[0],wind_amp)
        off=N('ShaderNodeCombineXYZ',780,360)
        Lk(amp.outputs[0],off.inputs['X'])
        ampz=math_node('MULTIPLY',620,240,sn.outputs[0],wind_amp*0.35)
        Lk(ampz.outputs[0],off.inputs['Z'])
        setp=N('GeometryNodeSetPosition',950,300)
        Lk(out_geo,setp.inputs['Geometry']); Lk(off.outputs['Vector'],setp.inputs['Offset'])
        out_geo=setp.outputs['Geometry']
    Lk(out_geo,gout.inputs['Geometry'])
    host=mesh_obj('GNHost_'+name,[(0,0,-60),(0.01,0,-60),(0,0.01,-60)],[(0,1,2)],None,False)
    mod=host.modifiers.new('GN_'+name,'NODES'); mod.node_group=nt
    return host

# ---------------- props & zones ----------------
def crate(M,pos,size=1.0,yaw=0.0,red=False,tipped=False):
    g=empty_obj('crate',tuple(pos)); g.rotation_euler=(math.radians(78) if tipped else 0,0,yaw)
    mat=M['wood_red'] if red else M['wood']
    body=box('crate_body',(0,0,size/2),(size,size,size),mat,bevel=0.03); parent_keep(body,g)
    for sx in (-1,1):
        for sy in (-1,1):
            post=box('crate_post',(sx*(size/2-0.05),sy*(size/2-0.05),size/2),(0.11,0.11,size+0.04),M['wood_dark'],bevel=0.015)
            parent_keep(post,g)
    for zz in (0.09,size-0.09):
        for sy in (-1,1):
            rail=box('crate_rail',(0,sy*(size/2+0.015),zz),(size+0.03,0.07,0.16),M['wood_dark'],bevel=0.01)
            parent_keep(rail,g)
    diag=box('crate_diag',(0,size/2+0.02,size/2),(size*1.28,0.06,0.15),M['wood_dark'],
             rot=(0,0,math.radians(42)),bevel=0.01); parent_keep(diag,g)
    return g
def stump(M,pos,s=1.0):
    g=empty_obj('stump',tuple(pos))
    body=lathe('stump_body',[(0.52*s,0),(0.46*s,0.18*s),(0.42*s,0.62*s),(0.44*s,0.78*s)],M['bark'],18)
    parent_keep(body,g)
    top=disc('stump_top_rings',(0,0,0.79*s),0.44*s,M['stump_top'],24); parent_keep(top,g)
    for i in range(5):
        a=2*math.pi*i/5+0.4
        root=tube('stump_root',[(0.3*s*math.cos(a),0.3*s*math.sin(a),0.22*s),
                                (0.75*s*math.cos(a),0.75*s*math.sin(a),0.02)],0.11*s,0.05*s,M['bark'],6)
        parent_keep(root,g)
    return g
def barrel(M,pos,s=1.0):
    return lathe('barrel',[(0.30*s,0),(0.38*s,0.3*s),(0.40*s,0.55*s),(0.36*s,0.85*s),(0.30*s,0.95*s)],
                 M['wood'],16,tuple(pos))
def rock_cluster(M,pos,scale=1.0,seed=0,mat=None):
    mat=mat or M['rock']
    ellipsoid('rock_big',tuple(pos+Vector((0,0,0.32*scale))),(0.95*scale,0.78*scale,0.62*scale),mat,
              seed=seed,disp=0.40,seg=13,rings=9,rot=(0,0,seed),flat_bottom=True,faceted=True)
    ellipsoid('rock_small',tuple(pos+Vector((0.82*scale,0.38*scale,0.18*scale))),(0.52*scale,0.44*scale,0.36*scale),mat,
              seed=seed+3,disp=0.40,seg=11,rings=8,flat_bottom=True,faceted=True)
    ellipsoid('rock_small2',tuple(pos+Vector((-0.72*scale,-0.32*scale,0.14*scale))),(0.40*scale,0.34*scale,0.28*scale),mat,
              seed=seed+6,disp=0.40,seg=11,rings=8,flat_bottom=True,faceted=True)
    ellipsoid('rock_pebble',tuple(pos+Vector((0.25*scale,-0.75*scale,0.08*scale))),(0.26*scale,0.22*scale,0.16*scale),mat,
              seed=seed+8,disp=0.36,seg=9,rings=7,flat_bottom=True,faceted=True)
    # moss skirt grounds the cluster (contact transition, no floating look)
    skirt=ellipsoid('rock_moss_skirt',tuple(pos+Vector((0,0,0.03*scale))),
              (1.02*scale,0.88*scale,0.10*scale),M['moss'],seed=seed+11,disp=0.34,seg=14,rings=8,flat_bottom=True)
    skirt.scale=(1,1,0.55)

def signpost(M,pos,yaw):
    g=empty_obj('signpost',tuple(pos)); g.rotation_euler=(0,0,yaw)
    post=box('sign_post',(0,0,0.85),(0.13,0.13,1.7),M['wood_dark']); parent_keep(post,g)
    b1=box('sign_board1',(0.42,0,1.45),(1.05,0.06,0.26),M['wood'],rot=(0,0,math.radians(-6))); parent_keep(b1,g)
    b2=box('sign_board2',(-0.36,0,1.12),(0.9,0.06,0.24),M['wood_red'],rot=(0,0,math.radians(9))); parent_keep(b2,g)
    cap=ellipsoid('sign_cap',(0,0,1.78),(0.16,0.16,0.12),M['wood_red'],seg=10,rings=7); parent_keep(cap,g)
    return g

def build_start(M):
    s=ZONES['start']
    signpost(M,Lpos(s,PATH_R,2.6,2.3),yaw_travel(s))
    stump(M,Lpos(s,PATH_R,-3.4,3.6),1.15)
    rock_cluster(M,Lpos(s,PATH_R,4.6,-3.4),1.1,seed=21)
    rock_cluster(M,Lpos(s,PATH_R,-6.0,-2.6),0.8,seed=24)
    # low fence arc guiding eye forward (open, not enclosing)
    for i in range(6):
        p=Lpos(s-0.012+i*0.0045,PATH_R+3.4)
        box('start_fence_post',tuple(p+Vector((0,0,0.42))),(0.11,0.11,0.85),M['wood_dark'],
            rot=(0,0,yaw_travel(s)))
    # carrot patch hint (exploration reward cue, visual only)
    for i in range(7):
        p=Lpos(s,PATH_R,-5.2+random.uniform(-0.7,0.7),3.0+random.uniform(-0.6,0.6))
        ellipsoid('carrot_top',tuple(p+Vector((0,0,0.16))),(0.09,0.09,0.17),M['leaf_light'],seed=i,seg=8,rings=6)
        ellipsoid('carrot_tip',tuple(p+Vector((0,0,0.03))),(0.07,0.07,0.07),M['flower_orange'],seed=i,seg=8,rings=6)

def build_crates(M):
    s=ZONES['crates']; yaw=yaw_travel(s)
    # crates partly blocking path: "can I push it?" readable, gap left open
    crate(M,Lpos(s,PATH_R,0.4,0.9),1.25,yaw+0.15)
    crate(M,Lpos(s,PATH_R,0.5,0.9,1.25),0.95,yaw-0.2,red=True)
    crate(M,Lpos(s,PATH_R,-1.1,1.6),1.0,yaw+0.5)
    crate(M,Lpos(s,PATH_R,2.2,-2.6),1.1,yaw-0.3)
    crate(M,Lpos(s,PATH_R,3.4,-1.8),0.85,yaw+0.9,tipped=True)
    crate(M,Lpos(s,PATH_R,-3.2,-2.8),1.35,yaw+0.1,red=True)
    barrel(M,Lpos(s,PATH_R,-2.2,2.8),1.0); barrel(M,Lpos(s,PATH_R,-1.5,3.3),0.85)
    # timber frame + hanging crate on rope (structure, not warehouse)
    R,T=frame(s)
    for u in (-2.6,2.6):
        p=Lpos(s,PATH_R,u,3.6)
        box('frame_post',tuple(p+Vector((0,0,1.9))),(0.24,0.24,3.9),M['wood_dark'],rot=(0,0,yaw))
    p1=Lpos(s,PATH_R,-2.6,3.6)+Vector((0,0,3.85)); p2=Lpos(s,PATH_R,2.6,3.6)+Vector((0,0,3.85))
    tube('frame_beam',[tuple(p1),tuple(p2)],0.15,0.15,M['wood_dark'],8)
    mid=(p1+p2)/2
    curve_obj('hang_rope',[tuple(mid),tuple(mid+Vector((0,0,-1.5)))],0.035,M['rope'])
    crate(M,mid+Vector((0,0,-2.35)),0.8,yaw+0.4)
    # ramp planks + rope coils + posts
    rp=Lpos(s,PATH_R,1.9,1.1)
    box('ramp_plank',tuple(rp+Vector((0,0,0.42))),(2.4,1.1,0.10),M['wood'],
        rot=(0,math.radians(-19),yaw))
    for i,(u,v) in enumerate([(-4.2,1.2),(4.4,2.2),(-4.6,-1.6)]):
        p=Lpos(s,PATH_R,u,v)
        tube('moor_post',[tuple(p+Vector((0,0,-0.1))),tuple(p+Vector((0,0,0.95)))],0.13,0.11,M['wood_dark'],8)
        lathe('rope_coil',[(0.30,0),(0.34,0.10),(0.30,0.20)],M['rope'],16,tuple(p+Vector((0.45,0.2,0.02))))
    stump(M,Lpos(s,PATH_R,5.2,3.2),0.9)
    rock_cluster(M,Lpos(s,PATH_R,-5.6,3.8),1.0,seed=31)

def build_bridge(M):
    s=ZONES['bridge']; yaw=yaw_travel(s); R,T=frame(s)
    cx,cy=P(s,PATH_R); deck_z=elev(s)+0.62
    centre=Vector((cx,cy,deck_z))
    bridge=empty_obj('BridgeGroup',tuple(centre)); bridge.rotation_euler=(0,0,yaw)
    # deck planks along local X (travel), sagging arc
    acc=Accum()
    NP=26; L=11.5
    for i in range(NP):
        t=i/(NP-1); x=-L/2+L*t; z=-0.42*4*t*(1-t)
        slope=math.atan2(-0.42*4*(1-2*t)/L*1.0,1)
        v,f=box_geom((0.40,2.7,0.11))
        m4=Matrix.Translation((x,0,z))@Euler((0,-slope,random.uniform(-0.015,0.015))).to_matrix().to_4x4()
        acc.add(v,f,m4)
    deck=acc.build('bridge_deck_planks',M['wood'],False); parent_keep(deck,bridge)
    for side in (-1.28,1.28):
        for zz,sag in [(0.95,0.55),(0.45,0.48)]:
            pts=[]
            for i in range(15):
                t=i/14; x=-L/2+L*t; z=zz-0.42*4*t*(1-t)-sag*4*t*(1-t)*0.55
                pts.append((x,side,z))
            rope=curve_obj('bridge_rope',pts,0.045,M['rope']); parent_keep(rope,bridge)
        for i in range(9):
            t=i/8; x=-L/2+L*t; z=-0.42*4*t*(1-t)
            post=tube('bridge_baluster',[(x,side,z),(x,side,z+0.92-0.30*4*t*(1-t))],0.035,0.03,M['wood_dark'],6)
            parent_keep(post,bridge)
    for ex in (-L/2-0.4,L/2+0.4):
        for side in (-1.45,1.45):
            post=box('bridge_anchor_post',(ex,side,0.55),(0.26,0.26,2.3),M['wood_dark']); parent_keep(post,bridge)
        beam=box('bridge_anchor_beam',(ex,0,1.55),(0.22,3.2,0.24),M['wood_dark']); parent_keep(beam,bridge)
    # spring launcher before bridge (clear readable device) + landing pad after
    sp=Lpos(s-0.024,PATH_R,0,-3.1)
    box('spring_base',tuple(sp+Vector((0,0,0.14))),(1.7,1.7,0.28),M['wood_dark'],rot=(0,0,yaw))
    pts=[]
    for i in range(121):
        t=i/120; a=t*math.pi*2*5.5
        pts.append(tuple(sp+Vector((0.52*math.cos(a),0.52*math.sin(a),0.28+t*1.05))))
    curve_obj('spring_coil_red',pts,0.085,M['spring_red'],bevel_res=2)
    box('spring_platform',tuple(sp+Vector((0,0,1.45))),(1.55,1.55,0.16),M['wood_red'],rot=(0,0,yaw))
    lp=Lpos(s+0.026,PATH_R,0,-2.9)
    disc('landing_pad',tuple(lp+Vector((0,0,0.07))),1.25,M['straw'],24)
    disc('landing_ring',tuple(lp+Vector((0,0,0.10))),0.8,M['banner_red'],24)
    rock_cluster(M,Lpos(s,PATH_R,-7.5,3.6),1.3,seed=41)
    rock_cluster(M,Lpos(s,PATH_R,7.8,-3.8),1.1,seed=44)
    return bridge

def gear(M,pos,radius,yaw,name):
    g=empty_obj(name,tuple(pos)); g.rotation_euler=(0,0,yaw)
    # rim torus approximated by lathe ring + hub + spokes + teeth (gear, not ship wheel)
    rim=lathe(name+'_rim',[(radius*0.82,-0.13),(radius*0.97,-0.10),(radius*0.97,0.10),(radius*0.82,0.13)],
              M['iron'],28)
    rim.rotation_euler=(math.pi/2,0,0); parent_keep(rim,g)
    hub=tube(name+'_hub',[(0,-0.30,0),(0,0.30,0)],radius*0.24,radius*0.24,M['wood_dark'],12)
    parent_keep(hub,g)
    acc=Accum()
    NT=14
    for i in range(NT):
        a=2*math.pi*i/NT
        v,f=box_geom((radius*0.30,0.22,radius*0.24))
        m4=Matrix.Translation((radius*1.02*math.cos(a),0,radius*1.02*math.sin(a)))@Euler((0,-a,0)).to_matrix().to_4x4()
        acc.add(v,f,m4)
    teeth=acc.build(name+'_teeth',M['iron'],False); parent_keep(teeth,g)
    for i in range(5):
        a=2*math.pi*i/5
        spoke=tube(name+'_spoke',[(0,0,0),(radius*0.82*math.cos(a),0,radius*0.82*math.sin(a))],
                   radius*0.09,radius*0.07,M['wood'],8)
        parent_keep(spoke,g)
    return g

def build_sluice(M):
    s=ZONES['sluice']; yaw=yaw_travel(s); R,T=frame(s)
    # upper pond water + stone bridge over channel on path
    px,py=P(s,27.5)
    pond=disc('upper_pond',(px,py,5.34),3.2,M['pond'],36); pond.scale=(1.0,1.5,1.0)
    pond.rotation_euler=(0,0,yaw)
    bp=Lpos(s,PATH_R,0,0); bp.z=elev(s)+0.55
    deck=box('channel_bridge',tuple(bp),(5.6,3.0,0.28),M['stone'],rot=(0,0,yaw))
    for side in (-1.35,1.35):
        off=T*0+R*side
        box('channel_bridge_rail',tuple(bp+off+Vector((0,0,0.55))),(5.6,0.16,0.16),M['wood_dark'],rot=(0,0,yaw))
        for u in (-2.4,-0.8,0.8,2.4):
            box('channel_bridge_post',tuple(bp+T*u+off+Vector((0,0,0.28))),(0.14,0.14,0.7),M['wood_dark'],rot=(0,0,yaw))
    # gate structure astride channel at r=21 (monumental vs sheep)
    gx,gy=P(s,21.0); base_z=4.55
    gate_root=empty_obj('SluiceRoot',(gx,gy,base_z)); gate_root.rotation_euler=(0,0,yaw)
    # local: X = travel(tangential, across channel), Y = outward(radial, upstream +)
    for side in (-2.85,2.85):
        tower=box('sluice_tower',(side,0,2.5),(1.15,1.5,5.6),M['stone'],bevel=0.05); parent_keep(tower,gate_root)
        cap=box('sluice_tower_cap',(side,0,5.45),(1.45,1.8,0.35),M['wood_dark']); parent_keep(cap,gate_root)
        brace=tube('sluice_brace',[(side,-1.9,-0.2),(side,-0.4,3.4)],0.13,0.11,M['wood_dark'],8); parent_keep(brace,gate_root)
    beam=box('sluice_beam',(0,0,5.55),(7.2,0.42,0.48),M['wood_dark']); parent_keep(beam,gate_root)
    beam2=box('sluice_beam2',(0,0,4.55),(6.6,0.30,0.34),M['wood']); parent_keep(beam2,gate_root)
    # moving gate panel (planks + iron bands)
    gate=empty_obj('GatePanel',(0,0,0),parent=gate_root)
    for i in range(7):
        x=-2.1+i*0.7
        plank=box('gate_plank',(x,0,1.75),(0.66,0.20,3.6),M['wood'] if i%2 else M['wood_dark'],bevel=0.02)
        parent_keep(plank,gate)
    for zz in (0.55,1.75,2.95):
        band=box('gate_iron_band',(0,-0.14,zz),(4.7,0.08,0.30),M['iron'],bevel=0.01); parent_keep(band,gate)
    # gears + axle + chains + counterweights
    gears=[]
    for side in (-3.55,3.55):
        g=gear(M,Vector((gx,gy,base_z))+T*side+Vector((0,0,4.15)),1.18,yaw,'sluice_gear')
        gears.append(g)
    axle=tube('sluice_axle',[tuple(Vector((gx,gy,base_z+4.15))-T*3.7),tuple(Vector((gx,gy,base_z+4.15))+T*3.7)],
              0.16,0.16,M['wood_dark'],10)
    chains=[]
    for side in (-1.9,1.9):
        acc=Accum()
        for i in range(16):
            z=5.35-i*0.21
            v,f=box_geom((0.17,0.07,0.24)) if i%2 else box_geom((0.07,0.17,0.24))
            m4=Matrix.Translation((side,0,z))
            acc.add(v,f,m4)
        ch=acc.build('sluice_chain',M['iron'],False); parent_keep(ch,gate_root); chains.append(ch)
        cw=box('counterweight',(side*1.55,0.55,3.1),(0.62,0.62,0.95),M['stone'],bevel=0.04)
        parent_keep(cw,gate_root)
    # waterfall: ONE continuous curtain mesh (curve-swept profile x width, solidified)
    # local frame: X across (tangential), Y radial profile, Z height; origin at lip centre
    lipx,lipy=P(s,18.2)
    curtain_root=empty_obj('FallsCurtainRoot',(lipx,lipy,0)); curtain_root.rotation_euler=(0,0,yaw)
    prof=[(1.7,5.32),(0.9,5.22),(0.25,4.95),(-0.35,4.35),(-0.95,3.45),(-1.55,2.45),(-2.15,1.55),(-2.75,0.78),(-3.35,0.22),(-3.85,0.10)]
    NW=33; verts=[]; faces=[]
    for j,(py,pz) in enumerate(prof):
        wid=2.45*(1+0.20*j/(len(prof)-1))*(1+0.05*math.sin(j*1.7))
        for i in range(NW):
            u=-1+2*i/(NW-1)
            edge=1-0.13*abs(u)**3
            wob=0.07*math.sin(u*5.0+j*1.1)+0.09*(fbm(u*2.6+9,j*0.7)-0.5)
            verts.append((u*wid,py+wob*0.5-0.30*u*u,pz*edge+wob*0.22))
    for j in range(len(prof)-1):
        for i in range(NW-1):
            a=j*NW+i; faces.append((a,a+1,a+1+NW,a+NW))
    curtain=mesh_obj('FallsCurtain',verts,faces,M['falls'],True)
    sol=curtain.modifiers.new('thickness','SOLIDIFY'); sol.thickness=0.30; sol.offset=0.0
    parent_keep(curtain,curtain_root)
    # thin side sheets hugging wet rock (secondary layer, same continuous language)
    for side in (-1,1):
        v2=[];f2=[]
        for j,(py,pz) in enumerate(prof):
            for i,u in enumerate((0.0,0.5,1.0)):
                v2.append((side*(2.45+0.85*u),py-0.35-0.5*u,pz*(1-0.25*u)))
        for j in range(len(prof)-1):
            for i in range(2):
                a=j*3+i; f2.append((a,a+1,a+4,a+3))
        sh=mesh_obj(f'FallsSideSheet_{side}',v2,f2,M['falls'],True)
        sh.modifiers.new('t','SOLIDIFY').thickness=0.12
        parent_keep(sh,curtain_root)
    strands=[curtain]
    # foam + mist + splash + wet rocks at base
    fx,fy=P(s,14.2)
    foam=disc('falls_foam',(fx,fy,0.24),2.9,M['foam'],36); foam.scale=(1.25,0.8,1); foam.rotation_euler=(0,0,yaw)
    foam2=disc('falls_foam2',(fx,fy,0.30),1.9,M['foam'],30); foam2.rotation_euler=(0,0,yaw+0.5)
    for i in range(5):
        p=Vector((fx,fy,0.9+i*0.35))+T*random.uniform(-2.2,2.2)-R*random.uniform(0,1.2)
        mist=box('falls_mist',tuple(p),(2.9-i*0.25,0.06,0.95),M['mist'],rot=(0,0,yaw),bevel=0)
        mist['anim_mist']=i
    acc=Accum()
    for i in range(46):
        a=random.uniform(0,6.28); rr=random.uniform(0.6,2.7)
        x=fx+rr*math.cos(a)*1.2; y=fy+rr*math.sin(a)*0.75
        z=0.30+random.uniform(0,0.85)*(1-rr/3.2)
        vv=[(0,0,0.16),(0.07,0,-0.05),(-0.05,0.06,-0.05),(-0.05,-0.06,-0.05)]
        ff=[(0,1,2),(0,2,3),(0,3,1),(1,3,2)]
        acc.add(vv,ff,Matrix.Translation((x,y,z)))
    splash=acc.build('falls_splash',M['foam'],True)
    # foam blob clusters along impact line (irregular, not a white disc edge)
    for i in range(34):
        t=random.uniform(-1,1)
        p=Vector((fx,fy,0.26))+T*(t*2.9)-R*(0.4+1.5*abs(t)+random.uniform(0,0.7))
        rr=random.uniform(0.16,0.42)*(1.15-0.5*abs(t))
        ellipsoid('falls_foam_blob',tuple(p),(rr,rr*0.8,rr*0.38),M['foam'],
                  seed=70+i,disp=0.36,seg=9,rings=6,flat_bottom=True)
    for side in (-3.4,3.4):
        p=Vector((fx,fy,0.2))+T*side
        rock_cluster(M,p,1.25,seed=int(50+side),mat=M['wet_rock'])
    # floating platforms in lagoon (rise when gate opens - visual candidate)
    platforms=[]
    for i,(ds_,rr) in enumerate([(0.012,12.6),(0.028,11.4),(-0.014,12.2)]):
        x,y=P(s+ds_,rr)
        g=empty_obj(f'FloatPlatform_{i}',(x,y,0.28))
        for k in range(5):
            plank=box('raft_plank',(-0.9+k*0.45,0,0.10),(0.42,2.3,0.16),M['wood'] if k%2 else M['wood_dark'])
            parent_keep(plank,g)
        barrel_o=barrel(M,Vector((0,0,0)),0.62); barrel_o.location=(0.75,0.75,0.16); parent_keep(barrel_o,g)
        platforms.append(g)
    rock_cluster(M,Lpos(s,PATH_R,-6.4,3.4),1.2,seed=57)
    stump(M,Lpos(s,PATH_R,6.0,-3.6),1.0)
    return {'root':gate_root,'gate':gate,'gears':gears,'strands':strands,
            'foam':[foam,foam2],'splash':splash,'platforms':platforms,'chains':chains}

def goose(M,pos,yaw,scale=1.0,pose='alert'):
    g=empty_obj('goose',tuple(pos)); g.rotation_euler=(0,0,yaw); g.scale=(scale,scale,scale)
    body=ellipsoid('goose_body',(0,0,0.62),(0.78,0.52,0.48),M['goose'],seed=3,disp=0.07,seg=18,rings=12)
    parent_keep(body,g)
    for side in (-1,1):
        wing=ellipsoid('goose_wing',(-0.08,side*0.46,0.72),(0.62,0.16,0.34),M['goose_wing'],
                       seed=4,disp=0.08,seg=14,rings=9,rot=(side*0.25,0.1,0))
        parent_keep(wing,g)
    tail=ellipsoid('goose_tail',(-0.78,0,0.82),(0.34,0.30,0.20),M['goose'],seed=5,disp=0.1,seg=10,rings=7,rot=(0,-0.6,0))
    parent_keep(tail,g)
    if pose=='alert':
        neck_pts=[(0.55,0,0.78),(0.82,0,1.18),(0.78,0,1.62),(0.95,0,1.92)]
        head_c=(1.02,0,2.02)
    else:
        neck_pts=[(0.55,0,0.78),(0.95,0,0.95),(1.25,0,0.72)]
        head_c=(1.34,0,0.66)
    neck=tube('goose_neck',neck_pts,0.17,0.13,M['goose'],10); parent_keep(neck,g)
    head=ellipsoid('goose_head',head_c,(0.30,0.22,0.24),M['goose'],seed=6,disp=0.05,seg=14,rings=10)
    parent_keep(head,g)
    beak=ellipsoid('goose_beak',(head_c[0]+0.34,0,head_c[2]-0.04),(0.30,0.15,0.10),M['beak'],seed=1,disp=0.03,seg=10,rings=7)
    parent_keep(beak,g)
    for side in (-1,1):
        eye=ellipsoid('goose_eye',(head_c[0]+0.14,side*0.19,head_c[2]+0.08),(0.045,0.045,0.045),M['eye'],seg=8,rings=6)
        parent_keep(eye,g)
        leg=tube('goose_leg',[(0.05,side*0.22,0.38),(0.05,side*0.22,0.02)],0.045,0.04,M['beak'],6)
        parent_keep(leg,g)
        foot=ellipsoid('goose_foot',(0.14,side*0.22,0.03),(0.20,0.13,0.035),M['beak'],seg=8,rings=5)
        parent_keep(foot,g)
    return g

def build_goose(M):
    s=ZONES['goose']; yaw=yaw_travel(s)
    gp=Lpos(s,PATH_R,-0.6,-1.2)
    goose(M,gp,yaw+2.65,1.12,'alert')          # facing incoming player, readable
    goose(M,Lpos(s,19.8,2.8,0),yaw+0.7,0.62,'graze')
    goose(M,Lpos(s,20.6,-3.4,0),yaw-0.9,0.55,'graze')
    # nest + eggs by pond
    np_=Lpos(s,20.8,3.6,0)
    lathe('goose_nest',[(0.25,0.02),(0.75,0.10),(0.95,0.30),(0.80,0.42),(0.45,0.34)],M['straw'],20,tuple(np_))
    for i,(dx,dy) in enumerate([(0,0),(0.3,0.15),(-0.28,0.18)]):
        ellipsoid('goose_egg',tuple(np_+Vector((dx,dy,0.40))),(0.17,0.14,0.20),M['egg'],seg=10,rings=8)
    # feathers + footprints: territory clues (2D-decal-like ground detail, doc15 4.9)
    acc=Accum()
    for i in range(26):
        p=Lpos(s,PATH_R,random.uniform(-6,6),random.uniform(-4.5,2.5))
        vv=[(0,0,0.02),(0.20,0.055,0.035),(0.42,0,0.02),(0.20,-0.055,0.035)]
        m4=Matrix.Translation(tuple(p))@Euler((0,0,random.uniform(0,6.28))).to_matrix().to_4x4()
        acc.add(vv,[(0,1,2,3)],m4)
    acc.build('goose_feathers',M['goose'],True)
    acc=Accum()
    for i in range(22):
        t=i/21; u=-7+14*t; v=-2.6+2.2*math.sin(t*5.2)+(0.35 if i%2 else -0.35)
        p=Lpos(s,PATH_R,u,v)
        vv=[(0,0,0.015),(0.22,0.10,0.015),(0.30,0,0.015),(0.22,-0.10,0.015)]
        m4=Matrix.Translation(tuple(p))@Euler((0,0,yaw+random.uniform(-0.4,0.4))).to_matrix().to_4x4()
        acc.add(vv,[(0,1,2,3)],m4)
    acc.build('goose_footprints',M['wet_rock'],True)
    # warning sign (flat symbol board = 2D assist per doc15 4.1/4.7, no new gameplay)
    sp=Lpos(s,PATH_R,-6.8,2.6)
    g=empty_obj('goose_sign',tuple(sp)); g.rotation_euler=(0,0,yaw+math.pi)
    post=box('sign_post',(0,0,0.7),(0.11,0.11,1.4),M['wood_dark']); parent_keep(post,g)
    board=box('sign_board',(0,0,1.55),(0.95,0.07,0.85),M['wood']); parent_keep(board,g)
    tri=mesh_obj('sign_triangle',[(-0.30,0.06,-0.26),(0.30,0.06,-0.26),(0,0.06,0.34)],[(0,1,2)],M['banner_red'],False)
    tri.location=(0,0,1.55); parent_keep(tri,g)
    rock_cluster(M,Lpos(s,PATH_R,6.6,3.4),1.15,seed=61)
    stump(M,Lpos(s,PATH_R,-7.6,-3.2),0.95)

def build_plaza(M):
    s=ZONES['plaza']; yaw=yaw_travel(s); R,T=frame(s)
    cx,cy=P(s,PATH_R); cz=elev(s)
    # stepped stone terrace
    for i,(rad,zz) in enumerate([(7.6,-0.55),(6.6,-0.28),(5.6,0.0)]):
        disc(f'plaza_step_{i}',(cx,cy,cz+zz),rad,M['stone'],40)
    # bell arch: stone pillars + timber roof + bronze bell (landmark, not goal)
    root=empty_obj('BellPlaza',(cx,cy,cz)); root.rotation_euler=(0,0,yaw)
    # local X travel, Y outward; arch faces lagoon (-Y)
    for sx in (-2.3,2.3):
        for sy in (-1.15,1.15):
            pil=box('bell_pillar',(sx,sy,2.6),(0.72,0.72,5.2),M['stone'],bevel=0.05); parent_keep(pil,root)
            cap=box('bell_pillar_cap',(sx,sy,5.32),(0.95,0.95,0.28),M['wood_dark']); parent_keep(cap,root)
    for sy in (-1.15,1.15):
        beam=box('bell_beam',(0,sy,5.62),(5.9,0.38,0.44),M['wood_dark']); parent_keep(beam,root)
    ridge=box('bell_ridge',(0,0,6.85),(6.3,0.34,0.36),M['wood_dark']); parent_keep(ridge,root)
    for sy,ang in [(-1,0.62),(1,-0.62)]:
        roof=box('bell_roof',(0,sy*0.95,6.28),(6.5,2.35,0.16),M['wood_red'],rot=(ang,0,0),bevel=0.02)
        parent_keep(roof,root)
    for sx in (-2.3,0,2.3):
        rafter=tube('bell_rafter',[(sx,-1.5,5.55),(sx,0,6.85),(sx,1.5,5.55)],0.09,0.09,M['wood'],6)
        parent_keep(rafter,root)
    bell_profile=[(0.16,2.05),(0.42,1.95),(0.78,1.62),(0.98,1.10),(1.08,0.55),(1.22,0.16),(1.30,0.0),(1.12,-0.06),(0.95,0.10)]
    bell=lathe('morning_bell',bell_profile,M['bronze'],36,(0,0,3.05)); parent_keep(bell,root)
    knob=ellipsoid('bell_knob',(0,0,5.28),(0.20,0.20,0.24),M['bronze'],seg=10,rings=8); parent_keep(knob,root)
    rope=curve_obj('bell_rope',[(0.55,0,3.4),(0.72,0.1,2.2),(0.62,0,1.15)],0.045,M['rope']); parent_keep(rope,root)
    # banners + lanterns (small 2D-cloth assist, doc15 6.2 restraint)
    for i,sx in enumerate([-1.9,-0.65,0.65,1.9]):
        mat=[M['banner_red'],M['banner_teal'],M['banner_gold'],M['banner_red']][i]
        ban=box('plaza_banner',(sx,-1.38,4.55),(0.62,0.05,1.55),mat,bevel=0); parent_keep(ban,root)
    for sx in (-3.6,3.6):
        post=box('lantern_post',(sx,-2.6,1.25),(0.15,0.15,2.5),M['wood_dark']); parent_keep(post,root)
        lamp=box('lantern_lamp',(sx,-2.6,2.72),(0.44,0.44,0.52),M['lantern'],bevel=0.03); parent_keep(lamp,root)
        cap=box('lantern_cap',(sx,-2.6,3.08),(0.62,0.62,0.12),M['wood_red']); parent_keep(cap,root)
    # low fence arcs + lamb nest (rescue focus, unobstructed)
    for i in range(9):
        a=math.radians(-125+i*16)
        p=Vector((cx+6.9*math.cos(a+yaw),cy+6.9*math.sin(a+yaw),cz+0.45))
        box('plaza_fence',tuple(p),(0.11,0.11,0.9),M['wood_dark'],rot=(0,0,a+yaw))
    nest_p=Lpos(s,PATH_R,3.1,-2.7); nest_p.z=cz+0.02
    lathe('lamb_nest',[(0.3,0.02),(0.95,0.12),(1.2,0.36),(1.0,0.5),(0.55,0.4)],M['straw'],22,tuple(nest_p))
    rock_cluster(M,Lpos(s,PATH_R,-6.8,3.8),1.2,seed=71)
    stump(M,Lpos(s,PATH_R,6.4,3.4),1.05)
    return root

def build_return(M):
    s=0.83; yaw=yaw_travel(s)
    signpost(M,Lpos(s,PATH_R,3.0,2.6),yaw+math.pi)
    rock_cluster(M,Lpos(s,PATH_R,-4.5,-3.4),1.0,seed=81)
    stump(M,Lpos(s,PATH_R,5.4,-3.2),0.9)
    # inner shortcut candidate: faint inner path stones + closed gate stones (PROPOSED, not open)
    acc=Accum()
    for i in range(46):
        ss=0.68+0.30*i/45
        x,y=P(ss,17.6+0.5*math.sin(ss*40))
        rad=random.uniform(0.26,0.4); vv=[(0,0,0.09)]; ff=[]
        for j in range(8):
            a=2*math.pi*j/8; vv.append((rad*math.cos(a),rad*0.8*math.sin(a),0.02))
        for j in range(8): ff.append((0,1+j,1+(j+1)%8))
        acc.add(vv,ff,Matrix.Translation((x,y,ground_h(x,y)+0.04)))
    acc.build('inner_shortcut_stones_candidate',M['stone'],True)
    gx,gy=P(0.685,20.5)
    rock_cluster(M,Vector((gx,gy,ground_h(gx,gy))),1.35,seed=88)

# ---------------- hero / lamb (frozen asset imported read-only, not modified) ----------------
def import_sheep(name,scale=1.0):
    before=set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(filepath=SHEEP_GLB)
    new=[o for o in bpy.context.scene.objects if o not in before]
    empty=bpy.data.objects.new(name,None); bpy.context.collection.objects.link(empty)
    for o in new:
        if o.name.startswith('Icosphere'):
            bpy.data.objects.remove(o,do_unlink=True); continue
        if o.parent is None:
            o.parent=empty; o.location.z+=0.79
    empty.scale=(scale,scale,scale)
    return empty
def build_hero(M):
    hero=import_sheep('HeroEmpty',1.0)
    lamb=import_sheep('LambEmpty',0.46)
    pts=[(math.cos(2*math.pi*k/24)*0.34,-0.58+math.sin(2*math.pi*k/24)*0.10,
          0.62+math.sin(2*math.pi*k/24)*0.30) for k in range(25)]
    scarf=curve_obj('lamb_scarf',pts,0.075,M['scarf'],cyclic=True); scarf.parent=lamb
    tail=curve_obj('lamb_scarf_tail',[(0.30,-0.62,0.55),(0.44,-0.55,0.30),(0.40,-0.48,0.08)],0.065,M['scarf'])
    tail.parent=lamb
    blob=ellipsoid('BlobShadow',(0,0,0.025),(0.78,0.98,0.03),M['blob'],seed=1,disp=0.05,seg=18,rings=8)
    blob.parent=hero
    ld=bpy.data.lights.new('RimLight','AREA'); ld.energy=85; ld.color=(1.0,0.78,0.52)
    ld.shape='DISK'; ld.size=3.2
    rim=bpy.data.objects.new('RimLight',ld); bpy.context.collection.objects.link(rim)
    rim.parent=hero; rim.location=(-2.8,3.6,3.4)
    rim.rotation_euler=(math.radians(55),0,math.radians(-140))
    return hero,lamb
def face_yaw(direction):
    d=Vector(direction); return math.atan2(d.x,-d.y)   # sheep forward = local -Y
def place_hero(pos, face_dir, lamb_mode='nest'):
    hero=bpy.data.objects['HeroEmpty']; lamb=bpy.data.objects['LambEmpty']
    for o in [hero,lamb]+list(hero.children_recursive)+list(lamb.children_recursive):
        o.animation_data_clear()
    hero.location=tuple(pos); hero.rotation_euler=(0,0,face_yaw(face_dir))
    if lamb_mode=='back':
        back=Vector(pos)+Vector((0,0,1.10))-Vector(face_dir).normalized()*0.30
        lamb.location=tuple(back); lamb.rotation_euler=(0,0,face_yaw(face_dir))
    elif lamb_mode=='rescue':
        nest=Lpos(ZONES['plaza'],PATH_R,3.1,-2.7); nest.z=elev(ZONES['plaza'])+0.42
        lamb.location=tuple(nest); lamb.rotation_euler=(0,0,face_yaw(Vector(pos)-nest))
    else:
        nest=Lpos(ZONES['plaza'],PATH_R,3.1,-2.7); nest.z=elev(ZONES['plaza'])+0.42
        lamb.location=tuple(nest); lamb.rotation_euler=(0,0,face_yaw(Vector((0,0,0))-nest))

def build_light_camera(M):
    w=bpy.data.worlds.new('Sky'); bpy.context.scene.world=w; w.use_nodes=True
    nt=w.node_tree; bg=nt.nodes['Background']
    tc=nt.nodes.new('ShaderNodeTexCoord'); sep=nt.nodes.new('ShaderNodeSeparateXYZ')
    mr=nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value=-0.28; mr.inputs['From Max'].default_value=0.62
    ramp=nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position=0.0
    ramp.color_ramp.elements[0].color=(0.55,0.78,0.98,1)
    el=ramp.color_ramp.elements.new(0.34); el.color=(0.10,0.42,0.96,1)
    el2=ramp.color_ramp.elements.new(0.52); el2.color=(0.06,0.36,0.92,1)
    ramp.color_ramp.elements[1].position=1.0
    ramp.color_ramp.elements[1].color=(0.03,0.26,0.85,1)
    nt.links.new(tc.outputs['Normal'],sep.inputs['Vector'])
    nt.links.new(sep.outputs['Z'],mr.inputs['Value'])
    nt.links.new(mr.outputs['Result'],ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'],bg.inputs['Color'])
    bg.inputs['Strength'].default_value=1.12
    ld=bpy.data.lights.new('Sun','SUN'); ld.energy=6.4; ld.color=(1.0,0.88,0.70); ld.angle=math.radians(2.6)
    sun=bpy.data.objects.new('Sun',ld); bpy.context.collection.objects.link(sun)
    sun.rotation_euler=(math.radians(50),math.radians(14),math.radians(-125))
    cam_data=bpy.data.cameras.new('Cam'); cam_data.lens=36; cam_data.clip_end=500
    cam=bpy.data.objects.new('Cam',cam_data); bpy.context.collection.objects.link(cam)
    bpy.context.scene.camera=cam
    return cam
def look_at(cam,target):
    d=Vector(target)-Vector(cam.location)
    cam.rotation_euler=d.to_track_quat('-Z','Y').to_euler()

# ---------------- gate state / shots / animation ----------------
SLUICE=None; BRIDGE=None; CLOUDS=None
def set_gate(f):
    """f 0 closed .. 1 open. Visual candidate only; causality/water rules OPEN."""
    gate=bpy.data.objects['GatePanel']; gate.location.z=2.55*f
    for gname in [o.name for o in bpy.context.scene.objects if o.name.startswith('sluice_gear') and o.type=='EMPTY']:
        bpy.data.objects[gname].rotation_euler=(0,0,yaw_travel(ZONES['sluice']))
        # rotate gear children around local Y via empty rotation composition: use rotation on rim group
    for o in bpy.context.scene.objects:
        if o.name=='FallsCurtainRoot':
            o.scale=(0.16+0.84*f,1.0,0.55+0.45*f)
        if o.name.startswith('FloatPlatform_'):
            o.location.z=0.28+0.55*f
        if o.name.startswith('counterweight'):
            o.location.z=3.1-1.5*f
    pond=bpy.data.objects.get('upper_pond')
    if pond: pond.location.z=5.52-0.34*f; pond.scale=(0.82+0.18*f,1.5*(0.82+0.18*f),1)
    lag=bpy.data.objects.get('lagoon_water')
    if lag: lag.location.z=0.04+0.14*f
    for nm in ('falls_foam','falls_foam2'):
        o=bpy.data.objects.get(nm)
        if o:
            base=1.25 if nm=='falls_foam' else 1.0
            o.scale=(base*(0.65+0.35*f),0.8*(0.65+0.35*f) if nm=='falls_foam' else (0.65+0.35*f),1)

def zone_cam(s, back, side, height, target_u=0.0, target_v=0.0, target_dz=1.0, r=PATH_R):
    R,T=frame(s); cx,cy=P(s,r)
    cam=Vector((cx,cy,ground_h(cx,cy)))-T*back+R*side+Vector((0,0,height))
    tgt=Lpos(s,r,target_u,target_v)+Vector((0,0,target_dz))
    return tuple(cam),tuple(tgt)
def hero_at(s,u=0.0,v=0.0,r=PATH_R):
    p=Lpos(s,r,u,v); R,T=frame(s)
    return tuple(p+Vector((0,0,0.02))), tuple(T)
def sluice_cam(back_t,rad,height,tgt_rad=19.0,tgt_z=3.0):
    R,T=frame(ZONES['sluice']); cx,cy=P(ZONES['sluice'],rad)
    cam=Vector((cx,cy,height))+T*back_t
    tx,ty=P(ZONES['sluice'],tgt_rad)
    return tuple(cam),(tx,ty,tgt_z)
def shots():
    S={}
    S['overview']=((44,-56,33),(0,5,0.5),36,hero_at(0.0,0,0),'nest',0.85)
    hp,hd=hero_at(0.012,-2.8,-0.6)
    S['main']=((-1.2,-35.2,3.4),(2.8,-12,1.2),40,(hp,tuple(Vector((0.30,1,0)).normalized())),'nest',0.85)
    c,t=zone_cam(0.0,11,-6,5.5,2.0,0,0.8); S['zone_start']=(c,t,38,hero_at(0.004,0,-0.5),'nest',0.65)
    c,t=zone_cam(0.20,0,-19,9.5,-3.0,0,1.0); S['zone_crates_bridge']=(c,t,30,hero_at(ZONES['crates'],2.8,-0.8),'nest',0.65)
    c,t=sluice_cam(12,4.5,10.5,tgt_z=3.2); S['zone_sluice']=(c,t,40,hero_at(ZONES['sluice'],-3.4,1.6),'nest',1.0)
    c,t=zone_cam(0.59,2,-21,10,0.5,-1.0,1.4); S['zone_goose_plaza']=(c,t,30,hero_at(ZONES['goose'],-3.2,0.6),'nest',0.65)
    c,t=zone_cam(0.93,3.6,1.2,1.9,0.5,3.2,0.30); S['close_grass']=(c,t,50,hero_at(0.945,1.5,0),'nest',0.65)
    c,t=zone_cam(ZONES['crates'],5.2,-4.6,3.0,0.2,0.9,0.9); S['close_crate']=(c,t,48,hero_at(ZONES['crates'],-3.4,-0.8),'nest',0.65)
    c,t=zone_cam(0.0,3.2,-3.4,2.6,-3.4,3.6,0.75); S['close_stump']=(c,t,50,hero_at(0.0,-1.2,0.6),'nest',0.65)
    c,t=zone_cam(0.83,7.5,-6.5,3.6,-4.5,-3.4,0.6); S['close_rock']=(c,t,48,hero_at(0.83,-1.6,0),'back',0.65)
    c,t=sluice_cam(8,7,5.5,tgt_z=2.8); S['close_falls']=(c,t,42,hero_at(ZONES['sluice'],-4.2,1.8),'nest',1.0)
    c,t=zone_cam(ZONES['sluice'],-7.5,-9.5,5.0,1.2,-3.5,3.4); S['close_sluice_mech']=(c,t,44,hero_at(ZONES['sluice'],-3.4,1.6),'nest',0.35)
    hp,hd=hero_at(0.83,0,0)
    Rr,Tt=frame(0.83); hd=tuple((Tt*0.72-Rr*0.70).normalized())
    c,t=zone_cam(0.83,3.4,-5.4,2.3,0.3,0,1.05); S['close_sheep_lamb']=(c,t,50,(hp,hd),'back',0.65)
    c,t=sluice_cam(11,4.0,8.5,tgt_z=3.4)
    S['key_env_before']=(c,t,38,hero_at(ZONES['sluice'],-3.4,1.6),'nest',0.0)
    S['key_env_after']=(c,t,38,hero_at(ZONES['sluice'],-3.4,1.6),'nest',1.0)
    hp,hd=hero_at(ZONES['plaza'],1.2,-1.4)
    R,T=frame(ZONES['plaza']); nest=Lpos(ZONES['plaza'],PATH_R,3.1,-2.7)
    hd=tuple((nest-Vector(hp)).normalized())
    c,t=zone_cam(ZONES['plaza'],8.5,-8.0,5.2,1.8,-1.8,1.3)
    S['key_rescue']=(c,t,42,(hp,hd),'rescue',0.65)
    hp,hd=hero_at(0.825,0,0)
    c,t=zone_cam(0.825,9.0,-7.0,5.2,1.2,0.4,1.1)
    S['key_return']=(c,t,40,(hp,hd),'back',0.65)
    c,t=zone_cam(ZONES['crates'],10,-9,6.0,0,0,1.0); S['zone_crates']=(c,t,38,hero_at(ZONES['crates'],-3.0,-0.6),'nest',0.65)
    c,t=zone_cam(ZONES['goose'],9,-10,5.6,0.5,-0.5,1.1); S['zone_goose']=(c,t,38,hero_at(ZONES['goose'],-3.4,0.8),'nest',0.65)
    c,t=zone_cam(ZONES['plaza'],9,-8.5,5.4,1.6,-1.6,1.3); S['zone_rescue']=(c,t,40,hero_at(ZONES['plaza'],0.6,-1.2),'rescue',0.85)
    hp,hd=hero_at(0.86,0,0); c,t=zone_cam(0.86,9.5,-7.5,5.4,1.0,0.3,1.1); S['zone_return']=(c,t,40,(hp,hd),'back',0.9)
    c,t=zone_cam(0.06,6.5,-5.5,3.2,-2.0,2.5,2.2); S['close_tree']=(c,t,46,hero_at(0.06,-1.5,0),'nest',0.65)
    c,t=sluice_cam(7.5,7.5,5.2,tgt_z=2.8); S['close_falls_curtain']=(c,t,44,hero_at(ZONES['sluice'],-4.4,1.8),'nest',1.0)
    c,t=zone_cam(0.0,14,-13,7.5,6.0,-2.0,2.0); S['far_depth']=(c,t,34,hero_at(0.0,0,-0.6),'nest',0.85)
    c,t=zone_cam(0.012,8.5,-3.5,5.0,4.0,-0.5,0.9); S['player_cam_start']=(c,t,40,hero_at(0.012,0,-0.6),'nest',0.65)
    # --- CLOSE-002 supplementary fixed cameras (13.1 items not in previous set) ---
    c,t=zone_cam(0.94,7.0,-5.0,3.4,1.0,2.0,0.5); S['grass_mid']=(c,t,44,hero_at(0.945,1.5,0),'nest',0.65)
    c,t=zone_cam(0.06,10.5,-8.0,5.0,-2.0,2.5,2.4); S['tree_mid']=(c,t,42,hero_at(0.06,-1.5,0),'nest',0.65)
    c,t=sluice_cam(9.5,9.0,3.2,tgt_rad=15.5,tgt_z=0.6); S['water_shore']=(c,t,46,hero_at(ZONES['sluice'],-4.4,1.8),'nest',1.0)
    c,t=zone_cam(0.83,5.0,-4.2,2.6,-4.5,-3.4,0.5); S['rock_ground']=(c,t,48,hero_at(0.83,-1.6,0),'back',0.65)
    c,t=zone_cam(ZONES['plaza'],12,-11,8.0,1.0,-1.0,1.6); S['plaza_overall']=(c,t,38,hero_at(ZONES['plaza'],0.6,-1.2),'rescue',0.85)
    c,t=zone_cam(0.012,6.0,-4.6,2.8,3.0,-1.0,1.0); S['sheep_world']=(c,t,46,hero_at(0.012,0,-0.6),'nest',0.85)
    c,t=zone_cam(0.30,13,-12,7.0,4.0,-2.0,2.2); S['lighting_check']=(c,t,36,hero_at(ZONES['bridge'],-4.0,0),'nest',0.85)
    c,t=zone_cam(0.0,17,-15,9.0,5.0,-2.0,1.8); S['grass_far']=(c,t,36,hero_at(0.0,0,-0.6),'nest',0.65)
    c,t=zone_cam(0.06,16,-13,8.5,-2.0,2.0,2.6); S['tree_far']=(c,t,36,hero_at(0.06,-1.5,0),'nest',0.65)
    c,t=sluice_cam(15,3.0,11.5,tgt_z=3.0); S['falls_far']=(c,t,38,hero_at(ZONES['sluice'],-3.4,1.6),'nest',1.0)
    # REFINE-003 showcase cameras (labelled showcase, not frozen game camera)
    c,t=zone_cam(ZONES['plaza'],9.5,-11.5,1.7,0.4,-0.4,3.2); S['plaza_low_showcase']=(c,t,42,hero_at(ZONES['plaza'],0.6,-1.2),'rescue',0.85)
    c,t=zone_cam(0.02,16,-13,6.5,5.0,-2.0,2.2); S['world_showcase']=(c,t,38,hero_at(0.012,0,-0.6),'nest',0.85)
    c,t=zone_cam(ZONES['bridge'],13,-15,8.0,0,0,1.2); S['bridge_showcase']=(c,t,40,hero_at(ZONES['bridge'],-4.0,0),'nest',0.85)
    return S

def animate():
    sc=bpy.context.scene; sc.frame_start=1; sc.frame_end=288; sc.render.fps=24
    # gate opens with weight: slow ease, gears turn, chains/counterweights follow via set_gate keys
    gate=bpy.data.objects['GatePanel']
    for f,val in [(1,0.0),(84,0.0),(132,1.0),(288,1.0)]:
        sc.frame_set(f); set_gate(val)  # frame first: frame_set would override staged values
        gate.keyframe_insert('location',frame=f)
        for o in bpy.context.scene.objects:
            if o.name=='FallsCurtainRoot':
                o.keyframe_insert('scale',frame=f)
            elif o.name.startswith('FloatPlatform_') or o.name.startswith('counterweight') or o.name in ('falls_foam','falls_foam2'):
                o.keyframe_insert('scale',frame=f); o.keyframe_insert('location',frame=f)
    # gear rotation (children of gear empties rotate around local Y)
    for o in bpy.context.scene.objects:
        if o.type=='EMPTY' and o.name.startswith('sluice_gear'):
            base=o.rotation_euler.copy()
            for f,ang in [(1,0.0),(84,0.0),(132,2.4),(288,2.4)]:
                o.rotation_euler=(0,ang,base.z); o.keyframe_insert('rotation_euler',frame=f)
            o.rotation_euler=base
    # bridge gentle sway + platforms bob + mist drift + clouds drift
    bridge=bpy.data.objects['BridgeGroup']; bz=bridge.location.z
    for f in range(1,289,12):
        t=(f-1)/24.0
        bridge.location.z=bz+0.045*math.sin(t*2.6)
        bridge.rotation_euler=(0.006*math.sin(t*2.6+0.7),0,yaw_travel(ZONES['bridge']))
        bridge.keyframe_insert('location',frame=f); bridge.keyframe_insert('rotation_euler',frame=f)
    for o in bpy.context.scene.objects:
        if o.get('anim_mist') is not None:
            bx=o.location.x
            for f in (1,144):
                o.location.x=bx+0.8*(f-1)/143.0; o.keyframe_insert('location',frame=f)
    clouds=bpy.data.objects['CloudsDrift']
    for f in (1,288):
        clouds.location.x=2.2*(f-1)/287.0; clouds.keyframe_insert('location',frame=f)
    # water / falls flow scroll (2D flow layer on 3D water, doc15 4.5)
    for mat_name,speed,axis in [('lagoon_water',0.35,'x'),('pond_water',0.3,'x'),('falls_curve_water',1.9,'z')]:
        m=bpy.data.materials.get(mat_name)
        if not m: continue
        for n in m.node_tree.nodes:
            if n.type=='MAPPING':
                for f in (1,288):
                    v=[0.0,0.0,0.0]
                    if axis=='x': v[0]=speed*(f-1)/287.0
                    else: v[2]=-speed*(f-1)/287.0
                    n.inputs['Location'].default_value=tuple(v)
                    n.inputs['Location'].keyframe_insert('default_value',frame=f)
    # journey: visual demonstration only (not playable logic)
    S=shots(); cam=bpy.data.objects['Cam']
    journey=[(1,'zone_start'),(48,'zone_crates'),(84,'key_env_before'),(132,'key_env_after'),(168,'zone_goose'),(204,'key_rescue'),(228,'close_sheep_lamb'),(264,'zone_return'),(288,'zone_start')]
    for f,name in journey:
        cloc,target,lens,(hp,hd),lamb_mode,gate_f=S[name]
        sc.frame_set(f)
        cam.location=cloc; cam.data.lens=lens; look_at(cam,target)
        cam.keyframe_insert('location',frame=f); cam.keyframe_insert('rotation_euler',frame=f)
        cam.data.keyframe_insert('lens',frame=f)
        place_hero(hp,hd,'back' if f>=228 else lamb_mode)
        hero=bpy.data.objects['HeroEmpty']; lamb=bpy.data.objects['LambEmpty']
        hero.keyframe_insert('location',frame=f); hero.keyframe_insert('rotation_euler',frame=f)
        lamb.keyframe_insert('location',frame=f); lamb.keyframe_insert('rotation_euler',frame=f)
    set_gate(0.65)


# ---------------- REFINE-003 promo-driven dressing layer ----------------
def _flower_bed(M,centre,rad,n=42,cols=('flower_red','flower_pink','flower_yellow','flower_white')):
    disc('flower_bed_soil',tuple(centre+Vector((0,0,0.06))),rad,M['soil'],24)
    for i in range(n):
        a=random.uniform(0,6.28); rr=rad*math.sqrt(random.uniform(0.05,0.95))
        p=centre+Vector((rr*math.cos(a),rr*math.sin(a),0.16+random.uniform(0,0.14)))
        ellipsoid('bed_leaf',tuple(p),(0.22,0.19,0.11),M['leaf'] if i%3 else M['leaf_light'],seed=i,seg=8,rings=6)
        ellipsoid('bed_flower',tuple(p+Vector((0,0,0.11))),(0.052,0.052,0.042),M[cols[i%len(cols)]],seed=i+9,seg=8,rings=6)

def _lantern(M,pos,h=2.4,red=True):
    tube('lantern_pole',[tuple(pos),tuple(pos+Vector((0,0,h)))],0.055,0.045,M['wood_dark'],7)
    ellipsoid('lantern_globe',tuple(pos+Vector((0,0,h+0.22))),(0.21,0.21,0.26),
              M['banner_red'] if red else M['lantern'],seed=3,seg=12,rings=9)
    disc('lantern_cap2',tuple(pos+Vector((0,0,h+0.50))),0.26,M['wood_dark'],12)

def _bunting(M,a,b,n=9):
    pts=catenary(tuple(a),tuple(b),0.55,16)
    curve_obj('bunting_rope',pts,0.022,M['rope'])
    cols=[M['banner_blue'],M['banner_red'],M['banner_gold'],M['banner_teal'],M['cream']]
    for i in range(n):
        t=(i+0.5)/n; idx=min(15,int(t*16)); p=Vector(pts[idx])
        tri=mesh_obj('bunting_flag',[( -0.17,0,0),(0.17,0,0),(0,0,-0.42)],[(0,1,2)],cols[i%len(cols)],False)
        tri.location=tuple(p); tri.rotation_euler=(0,0,math.atan2(b.y-a.y,b.x-a.x))

def _stall(M,pos,yaw,awning):
    g=empty_obj('market_stall',tuple(pos)); g.rotation_euler=(0,0,yaw)
    for sx in (-1.15,1.15):
        for sy in (-0.75,0.75):
            post=box('stall_post',(sx,sy,1.05),(0.13,0.13,2.1),M['wood_dark']); parent_keep(post,g)
    counter=box('stall_counter',(0,0.55,0.62),(2.5,0.85,0.95),M['wood'],bevel=0.03); parent_keep(counter,g)
    for i in range(7):
        strip=box('stall_awning',(-1.35+i*0.45,0,2.42),(0.46,2.15,0.07),
                  awning if i%2 else M['cream'],rot=(0.34,0,0)); parent_keep(strip,g)
    for i in range(5):
        jar=lathe('stall_jar',[(0.13,0),(0.19,0.16),(0.15,0.34),(0.10,0.40)],
                  [M['copper'],M['banner_teal'],M['flower_orange'],M['banner_gold'],M['wood_red']][i],12,
                  (-0.9+i*0.45,0.55,1.12)); parent_keep(jar,g)
    for i in range(6):
        ellipsoid('stall_fruit',(-0.85+i*0.34,0.18,1.18),(0.11,0.11,0.10),
                  [M['flower_orange'],M['flower_red'],M['banner_gold']][i%3],seed=i,seg=8,rings=6)
        parent_keep(bpy.context.scene.objects[-1],g)
    return g

def build_refine_dressing(M):
    """Promo-film alignment layer. Visual only: no topology/path/camera/causality change.
    Cloud sea + floating islets + rim vines (anti-sand-disc), lake foam/ripples,
    falls white streaks/splash, festival plaza, route flower/lantern framing."""
    # --- cloud sea below/around island + nearer puffy clouds ---
    clouds=bpy.data.objects.get('CloudsDrift')
    for i in range(46):
        a=random.uniform(0,6.28); rad=random.uniform(40,92); z=random.uniform(-11,-3.5)
        cx,cy=rad*math.cos(a),rad*math.sin(a); sc=random.uniform(3.5,7.5)
        for k in range(4):
            ox=random.uniform(-1.4,1.4)*sc*0.7; oy=random.uniform(-0.5,0.5)*sc*0.5
            rr=sc*random.uniform(0.4,0.68)
            ob=ellipsoid(f'cloudsea_{i}_{k}',(cx+ox,cy+oy,z+random.uniform(-0.4,0.7)),
                         (rr,rr*0.74,rr*0.40),M['cloud'],seed=i*4+k,disp=0.12,seg=12,rings=8,flat_bottom=True)
            if clouds: parent_keep(ob,clouds)
    for i in range(18):
        a=i/18*6.28+random.uniform(-0.15,0.15); rad=random.uniform(48,82); z=random.uniform(12,27)
        cx,cy=rad*math.cos(a),rad*math.sin(a); sc=random.uniform(4.0,7.0)
        for k in range(5):
            ox=random.uniform(-1.5,1.5)*sc*0.72; oy=random.uniform(-0.5,0.5)*sc*0.5
            rr=sc*random.uniform(0.42,0.7)
            ob=ellipsoid(f'skycloud_{i}_{k}',(cx+ox,cy+oy,z+random.uniform(-0.3,0.9)-abs(ox)*0.08),
                         (rr,rr*0.72,rr*0.44),M['cloud'],seed=200+i*5+k,disp=0.12,seg=12,rings=8,flat_bottom=True)
            if clouds: parent_keep(ob,clouds)
    # --- distant floating islets (visual depth, not playable, not topology) ---
    for i,(ang,rad,z,sc) in enumerate([(0.4,92,4,0.8),(1.5,112,9,1.05),(2.6,98,0,0.7),(3.7,120,12,1.2),
                                       (4.8,94,6,0.8),(5.7,114,2,0.95),(0.95,132,16,1.35),(4.2,136,18,1.45)]):
        cx,cy=rad*math.cos(ang),rad*math.sin(ang)
        ellipsoid(f'far_islet_cliff_{i}',(cx,cy,z-3.0*sc),(5.2*sc,4.8*sc,4.3*sc),M['rock'],seed=i,disp=0.34,seg=14,rings=10)
        ellipsoid(f'far_islet_top_{i}',(cx,cy,z+0.15*sc),(6.1*sc,5.7*sc,1.25*sc),M['far1'],seed=50+i,disp=0.18,seg=16,rings=10)
        for t in range(7):
            tx=cx+random.uniform(-4,4)*sc; ty=cy+random.uniform(-4,4)*sc
            tube(f'far_islet_trunk_{i}_{t}',[(tx,ty,z+0.4*sc),(tx,ty,z+2.0*sc)],0.16*sc,0.10*sc,M['bark'],6)
            ellipsoid(f'far_islet_tree_{i}_{t}',(tx,ty,z+2.9*sc),(1.25*sc,1.15*sc,0.95*sc),
                      M['leaf'] if t%2 else M['leaf_light'],seed=i*7+t,disp=0.3,seg=10,rings=7)
        # mini falls off two islets (promo language)
        if i in (1,5):
            box(f'far_islet_falls_{i}',(cx+5.6*sc,cy,z-2.6*sc),(0.9*sc,1.5*sc,5.6*sc),M['falls'],bevel=0)
    # --- island rim: rocks, vines, flower fringe (breaks cut edge) ---
    for i in range(64):
        a=i/64*6.28+random.uniform(-0.03,0.03); r=random.uniform(32.6,35.2)
        x,y=r*math.cos(a),r*math.sin(a); z=ground_h(x,y)
        if i%2==0:
            ellipsoid('rim_rock',(x,y,z+0.18),(random.uniform(0.4,0.85),random.uniform(0.35,0.7),random.uniform(0.3,0.55)),
                      M['rock'],seed=i,disp=0.4,seg=10,rings=7,flat_bottom=True,faceted=True)
        if i%3==0:
            top=Vector((x*1.015,y*1.015,z+0.1))
            pts=[tuple(top),tuple(top+Vector((0.35*math.cos(a),0.35*math.sin(a),-1.1))),
                 tuple(top+Vector((0.55*math.cos(a+0.2),0.55*math.sin(a+0.2),-2.3-random.uniform(0,1.2))))]
            curve_obj('rim_vine',pts,0.045,M['leaf_dark'])
            for k in range(4):
                p=Vector(pts[1]).lerp(Vector(pts[2]),k/3)
                ellipsoid('rim_vine_leaf',tuple(p),(0.20,0.16,0.12),M['leaf_light'] if k%2 else M['leaf'],seed=i+k,seg=8,rings=6)
        if i%4==1:
            ellipsoid('rim_flower',(x,y,z+0.32),(0.10,0.10,0.08),
                      M[['flower_pink','flower_yellow','flower_white'][i%3]],seed=i,seg=8,rings=6)
    # --- lake: foam blobs, ripple rings, sparkles, extra lilies ---
    for i in range(90):
        a=random.uniform(0,6.28); rr=random.uniform(13.9,15.4)
        x,y=rr*math.cos(a),rr*math.sin(a); s=random.uniform(0.14,0.38)
        ellipsoid('lake_foam_blob',(x,y,0.24),(s,s*0.75,s*0.32),M['foam'],seed=300+i,disp=0.35,seg=8,rings=6,flat_bottom=True)
    for i in range(10):
        a=random.uniform(0,6.28); rr=random.uniform(4,12.5); x,y=rr*math.cos(a),rr*math.sin(a)
        rad=random.uniform(0.5,1.25)
        pts=[(x+rad*math.cos(t),y+rad*0.72*math.sin(t),0.23) for t in [j/22*6.28 for j in range(23)]]
        curve_obj('lake_ripple',pts,0.016,M['foam'])
    for i in range(28):
        a=random.uniform(0,6.28); rr=random.uniform(2,13.8); x,y=rr*math.cos(a),rr*math.sin(a)
        disc('lake_sparkle',(x,y,0.225),random.uniform(0.10,0.26),M['foam'],10)
    for i in range(22):
        a=random.uniform(0,6.28); rr=random.uniform(10.5,14.0); x,y=rr*math.cos(a),rr*math.sin(a)
        pad=disc('lily_pad2',(x,y,0.22),random.uniform(0.34,0.66),M['broadleaf'],14)
        pad.rotation_euler=(0,0,random.uniform(0,3))
    # --- falls: white streaks over curtain + splash arcs + more foam ---
    s=ZONES['sluice']; R,T=frame(s); lipx,lipy=P(s,18.2)
    prof=[(1.7,5.32),(0.9,5.22),(0.25,4.95),(-0.35,4.35),(-0.95,3.45),(-1.55,2.45),(-2.15,1.55),(-2.75,0.78),(-3.35,0.22)]
    for i in range(15):
        u=random.uniform(-2.15,2.15); pts=[]
        for (py,pz) in prof:
            local=Vector((lipx,lipy,0))+T*u+R*(py-0.30*(u/2.45)**2-0.24)
            pts.append((local.x,local.y,pz+random.uniform(-0.05,0.08)))
        curve_obj('falls_white_streak',pts,random.uniform(0.018,0.042),M['foam'])
    fx,fy=P(s,14.2)
    for i in range(70):
        t=random.uniform(-1,1)
        p=Vector((fx,fy,0.30))+T*(t*3.1)-R*(random.uniform(-0.2,1.9))
        rr=random.uniform(0.15,0.46)
        ellipsoid('falls_foam_blob2',tuple(p),(rr,rr*0.8,rr*0.40),M['foam'],seed=400+i,disp=0.36,seg=9,rings=6,flat_bottom=True)
    for i in range(60):
        t=random.uniform(-1,1); h=random.uniform(0.5,1.7)*(1-0.45*abs(t))
        p=Vector((fx,fy,0.35+h))+T*(t*2.7)-R*random.uniform(0,1.1)
        ellipsoid('falls_splash_drop',tuple(p),(0.07,0.07,0.11),M['foam'],seed=500+i,seg=7,rings=5)
    # sluice copper pipes + valve + stone blocks
    gx,gy=P(s,21.0)
    for side in (-3.15,3.15):
        base=Vector((gx,gy,4.55))+T*side
        tube('sluice_copper_pipe',[tuple(base+Vector((0,0,0.2))),tuple(base+R*1.6+Vector((0,0,0.5))),
             tuple(base+R*2.6+Vector((0,0,1.6)))],0.17,0.15,M['copper'],10)
        wheel=lathe('sluice_valve',[(0.42,-0.05),(0.52,0),(0.42,0.05)],M['spring_red'],18,
                    tuple(base+R*1.7+Vector((0,0,1.75))))
        wheel.rotation_euler=(math.pi/2,0,yaw_travel(s))
    for i in range(18):
        u=-4.4+i*0.52; p=Vector((gx,gy,4.35))+T*u-R*2.05
        box('sluice_stone_block',tuple(p),(0.50,0.55,0.62),M['stone'],rot=(0,0,yaw_travel(s)+random.uniform(-0.05,0.05)),bevel=0.04)
    # --- route framing: flower beds, lanterns, fences along path edges ---
    for i in range(28):
        ss=i/28+0.012
        if ds_wrap(ss,ZONES['bridge'])<0.025 or ds_wrap(ss,ZONES['sluice'])<0.02 or ds_wrap(ss,ZONES['plaza'])<0.03: continue
        side=1 if i%2 else -1
        p=Lpos(ss,PATH_R,random.uniform(-1,1),side*random.uniform(3.1,3.9))
        _flower_bed(M,p,random.uniform(0.85,1.25),n=26,
                    cols=('flower_pink','flower_yellow','flower_white','flower_purple'))
        if i%3==0:
            _lantern(M,Lpos(ss,PATH_R,1.6,-side*2.75),2.15,red=(i%6==0))
    # --- bridge balloons + anchor lanterns (promo cue, visual only) ---
    bs=ZONES['bridge']; bp=Lpos(bs,PATH_R,-6.5,3.4)
    for i,(mat,off) in enumerate([(M['balloon_blue'],(0,0,4.6)),(M['balloon_pink'],(0.85,0.3,5.3)),(M['balloon_yellow'],(-0.8,0.25,5.1))]):
        top=bp+Vector(off)
        ellipsoid('promo_balloon',tuple(top),(0.52,0.52,0.64),mat,seed=i,seg=14,rings=10)
        curve_obj('balloon_string',[tuple(bp+Vector((0,0,1.0))),tuple(top+Vector((0,0,-0.62)))],0.016,M['rope'])
    _lantern(M,Lpos(bs,PATH_R,-6.2,-2.9),2.3); _lantern(M,Lpos(bs,PATH_R,6.2,2.9),2.3)
    # --- crates moss/rope/sacks ---
    cs=ZONES['crates']
    for (u,v,zz) in [(0.5,0.9,2.55),(-1.1,1.6,1.05),(2.2,-2.6,1.15),(-3.2,-2.8,1.40)]:
        p=Lpos(cs,PATH_R,u,v,zz)
        ellipsoid('crate_moss',tuple(p),(0.55,0.48,0.13),M['moss'],seed=int(u*10+v),disp=0.35,seg=10,rings=7,flat_bottom=True)
    for (u,v) in [(-4.4,0.4),(4.6,0.8),(0.2,-4.0)]:
        p=Lpos(cs,PATH_R,u,v)
        ellipsoid('grain_sack',tuple(p+Vector((0,0,0.36))),(0.50,0.44,0.42),M['straw'],seed=int(u),disp=0.18,seg=12,rings=9)
        lathe('sack_tie',[(0.16,0),(0.20,0.10),(0.13,0.20)],M['rope'],12,tuple(p+Vector((0,0,0.88))))
    # --- PLAZA festival rebuild dressing (hero scene) ---
    ps=ZONES['plaza']; yaw=yaw_travel(ps); R,T=frame(ps)
    cx,cy=P(ps,PATH_R); cz=elev(ps); centre=Vector((cx,cy,cz))
    cob=disc('plaza_cobble_top',(cx,cy,cz+0.045),6.75,M['cobble'],48)
    # border ring stones + inner gold ring line
    for i in range(44):
        a=i/44*6.28; p=centre+Vector((6.85*math.cos(a),6.85*math.sin(a),0.16))
        box('plaza_border_stone',tuple(p),(0.72,0.42,0.30),M['stone'],rot=(0,0,a),bevel=0.05)
    pts=[tuple(centre+Vector((4.6*math.cos(t),4.6*math.sin(t),0.10))) for t in [j/40*6.28 for j in range(41)]]
    curve_obj('plaza_gold_ring',pts,0.045,M['gold_trim'])
    root=bpy.data.objects['BellPlaza']
    # timber cladding on pillars + diagonal braces + beam ornaments
    for sx in (-2.3,2.3):
        for sy in (-1.15,1.15):
            post=box('bell_timber_post',(sx,sy-0.42 if sy<0 else sy+0.42,2.7),(0.34,0.20,5.4),M['wood_dark'],bevel=0.03)
            parent_keep(post,root)
            brace=tube('bell_brace',[(sx,sy,3.6),(sx*0.45,sy,5.35)],0.085,0.075,M['wood_dark'],7); parent_keep(brace,root)
            foot=box('bell_pillar_foot',(sx,sy,0.28),(1.05,1.05,0.56),M['stone'],bevel=0.05); parent_keep(foot,root)
    # roof tile ridges + ridge ornaments (cloud scrolls = flattened ellipsoids)
    for sy,ang in [(-1,0.62),(1,-0.62)]:
        for k in range(9):
            x=-3.0+k*0.75
            ridge=tube('roof_tile_ridge',[(x,sy*0.12,6.78),(x,sy*1.85,5.86)],0.085,0.085,M['tile'],7)
            parent_keep(ridge,root)
    for sx in (-3.25,3.25):
        orn=ellipsoid('ridge_cloud_ornament',(sx,0,7.18),(0.52,0.30,0.34),M['gold_trim'],seed=7,seg=12,rings=8)
        parent_keep(orn,root)
        orn2=ellipsoid('ridge_cloud_ornament2',(sx*0.92,0,7.42),(0.34,0.24,0.26),M['tile'],seed=8,seg=10,rings=7)
        parent_keep(orn2,root)
    # bell decorative rings + chains to beams
    for zz,rr in [(3.35,1.28),(3.95,1.10),(4.55,0.88)]:
        ring_pts=[(rr*math.cos(t),rr*math.sin(t),zz) for t in [j/28*6.28 for j in range(29)]]
        ring=curve_obj('bell_gold_ring',ring_pts,0.045,M['gold_trim']); parent_keep(ring,root)
    for sx in (-1.7,1.7):
        chain_pts=[(sx,-1.15,5.55),(sx*0.55,-0.55,5.15),(0.25 if sx>0 else -0.25,0,5.05)]
        ch=curve_obj('bell_chain',chain_pts,0.04,M['iron']); parent_keep(ch,root)
    # blue goose banners on front pillars + red lanterns under eaves
    for sx in (-2.3,2.3):
        ban=box('goose_banner',(sx,-1.62,3.55),(0.78,0.06,2.15),M['banner_blue'],bevel=0.01); parent_keep(ban,root)
        disc_o=disc('goose_banner_disc',(sx,-1.67,3.95),0.27,M['cream'],18)
        disc_o.rotation_euler=(math.pi/2,0,0); parent_keep(disc_o,root)
        goose_mini=ellipsoid('goose_banner_mark',(sx,-1.70,3.95),(0.17,0.035,0.13),M['goose'],seed=2,seg=10,rings=7)
        parent_keep(goose_mini,root)
    for sx in (-2.9,-1.45,1.45,2.9):
        lamp=ellipsoid('eave_lantern',(sx,-1.55,5.05),(0.24,0.24,0.30),M['banner_red'],seed=4,seg=12,rings=9)
        parent_keep(lamp,root)
        cord=tube('lantern_cord',[(sx,-1.55,5.55),(sx,-1.55,5.32)],0.02,0.02,M['rope'],5); parent_keep(cord,root)
    # flower beds flanking plaza (red roses like promo, kept off route centre)
    for (u,v) in [(-4.6,-3.4),(4.8,-3.2),(-5.2,2.6),(5.4,2.8),(0,-5.6)]:
        p=Lpos(ps,PATH_R,u,v); p.z=cz+0.02
        _flower_bed(M,p,1.35,n=52)
    # market stalls around back/sides (outside operation space)
    _stall(M,Lpos(ps,PATH_R,-7.6,4.6),yaw+0.5,M['awning_red'])
    _stall(M,Lpos(ps,PATH_R,7.8,4.4),yaw-0.5,M['banner_teal'])
    _stall(M,Lpos(ps,PATH_R,-8.4,-1.8),yaw+1.25,M['banner_gold'])
    _stall(M,Lpos(ps,PATH_R,8.6,-1.6),yaw-1.25,M['banner_blue'])
    # flag poles + bunting across plaza front
    poles=[]
    for (u,v) in [(-6.2,-4.6),(6.2,-4.6),(-6.6,3.8),(6.6,3.8)]:
        p=Lpos(ps,PATH_R,u,v); p.z=cz
        tube('flag_pole',[tuple(p),tuple(p+Vector((0,0,4.6)))],0.06,0.045,M['wood_dark'],7)
        flag=box('plaza_flag',tuple(p+Vector((0.55,0,4.25))),(1.15,0.05,0.62),M['banner_blue'],rot=(0,0,yaw),bevel=0)
        poles.append(p+Vector((0,0,4.55)))
        _lantern(M,p+Vector((0.7,0.7,0)),2.0)
    _bunting(M,poles[0],poles[1],11); _bunting(M,poles[0],poles[2],9); _bunting(M,poles[1],poles[3],9)
    # plaza goose (promo blue-cap goose cue) + barrels/flower boxes
    gp=Lpos(ps,PATH_R,-6.2,-5.4); gp.z=cz+0.05
    g=goose(M,gp,yaw+2.4,0.60,'alert')
    for (u,v) in [(-5.8,-0.6),(5.9,-0.4),(-4.2,5.2),(4.4,5.0)]:
        p=Lpos(ps,PATH_R,u,v); p.z=cz+0.02; barrel(M,p,0.95)
        _flower_bed(M,p+Vector((0,0,0.92)),0.42,n=14)
    print('REFINE_DRESSING_OK')


def build_all():
    global SLUICE,BRIDGE,CLOUDS
    bpy.ops.wm.read_factory_settings(use_empty=True)
    random.seed(SEED)
    M=mats()
    terrain=build_terrain(M)
    CLOUDS=build_far(M)
    build_start(M); build_crates(M)
    BRIDGE=build_bridge(M)
    SLUICE=build_sluice(M)
    build_goose(M); build_plaza(M); build_return(M)
    src=build_scatter_sources(M)
    path_mask=bpy.data.objects['PathMaskMesh']; avoid=bpy.data.objects['AvoidMaskMesh']
    gn_scatter('grass',terrain,path_mask,avoid,5.6,(0.75,1.35),101,instance_coll=src['grass'],
               wind_amp=0.022,slope_min=0.52,noise_scale=0.17,path_clear=2.35)
    gn_scatter('broadleaf',terrain,path_mask,avoid,1.7,(0.7,1.4),707,instance_obj=src['broad'],
               wind_amp=0.014,slope_min=0.60,noise_scale=0.24,path_clear=2.7)
    gn_scatter('moss',terrain,path_mask,avoid,0.85,(0.7,1.7),808,instance_obj=src['moss'],
               slope_min=0.45,noise_scale=0.20,path_clear=2.2)
    gn_scatter('flowers',terrain,path_mask,avoid,2.0,(0.75,1.25),202,instance_coll=src['flowers'],
               wind_amp=0.016,slope_min=0.66,noise_scale=0.30,path_clear=2.5)
    gn_scatter('bushes',terrain,path_mask,avoid,0.38,(0.65,1.35),303,instance_obj=src['bush'],
               wind_amp=0.008,slope_min=0.58,noise_scale=0.15,path_clear=4.1,avoid_clear=2.8)
    gn_scatter('trees',terrain,path_mask,avoid,0.40,(0.95,1.55),404,instance_coll=src['trees'],
               wind_amp=0.0,slope_min=0.64,noise_scale=0.12,path_clear=5.8,avoid_clear=4.2,
               radial_range=(19.5,32.0))
    gn_scatter('rocks',terrain,path_mask,avoid,0.42,(0.45,1.45),505,instance_obj=src['rock'],
               slope_min=0.0,noise_scale=0.25,path_clear=2.9,avoid_clear=1.7)
    gn_scatter('reeds',terrain,path_mask,avoid,13.0,(0.8,1.25),606,instance_obj=src['reed'],
               wind_amp=0.028,slope_min=0.32,noise_scale=0.4,path_clear=3.0,
               height_range=(-0.25,1.15),radial_range=(13.8,17.5))
    build_refine_dressing(M)
    build_hero(M); build_light_camera(M)
    hp,hd=hero_at(0.012,0,-0.6); place_hero(hp,hd,'nest')
    animate()
    print('BUILD_OK objects',len(bpy.context.scene.objects))

def setup_render(samples,res_x,res_y):
    sc=bpy.context.scene; sc.render.engine='CYCLES'
    sc.cycles.samples=samples; sc.cycles.use_denoising=True
    sc.cycles.denoiser='OPENIMAGEDENOISE'
    sc.cycles.use_adaptive_sampling=True; sc.cycles.adaptive_threshold=0.06
    sc.cycles.max_bounces=3; sc.cycles.diffuse_bounces=1; sc.cycles.glossy_bounces=1
    sc.cycles.transmission_bounces=1; sc.cycles.transparent_max_bounces=6
    sc.cycles.use_fast_gi=True; sc.cycles.ao_bounces=1
    sc.render.use_persistent_data=True; sc.render.dither_intensity=1.0
    if os.environ.get('YLJ_DEVICE')=='GPU':
        prefs=bpy.context.preferences.addons['cycles'].preferences
        for backend in ('OPTIX','CUDA'):
            try:
                prefs.compute_device_type=backend; prefs.get_devices()
                for d in prefs.devices: d.use=(d.type!='CPU')
                if any(d.use for d in prefs.devices): break
            except Exception: continue
        sc.cycles.device='GPU'
        print('RENDER_DEVICE GPU',[(d.name,d.type,d.use) for d in prefs.devices],flush=True)
    else:
        sc.cycles.device='CPU'
    sc.render.resolution_x=res_x; sc.render.resolution_y=res_y; sc.render.resolution_percentage=100
    sc.view_settings.view_transform='AgX'
    sc.view_settings.look='AgX - Punchy'
    sc.view_settings.exposure=0.50
    sc.render.film_transparent=False
    sc.render.image_settings.file_format='PNG'

def stats():
    inst_by_host={}
    for ob in list(bpy.context.scene.objects):
        for mod in ob.modifiers:
            if mod.type=='NODES' and mod.node_group and ob.name.startswith('GNHost_'):
                nt=mod.node_group
                gout=[n for n in nt.nodes if n.bl_idname=='NodeGroupOutput'][0]
                src=gout.inputs['Geometry'].links[0].from_socket
                real=nt.nodes.new('GeometryNodeRealizeInstances')
                nt.links.new(src,real.inputs['Geometry'])
                nt.links.new(real.outputs['Geometry'],gout.inputs['Geometry'])
                dg=bpy.context.evaluated_depsgraph_get()
                ev=ob.evaluated_get(dg); me=ev.to_mesh()
                inst_by_host[ob.name]={'realized_verts':len(me.vertices),'realized_polys':len(me.polygons)}
                ev.to_mesh_clear()
                nt.nodes.remove(real); nt.links.new(src,gout.inputs['Geometry'])
    inst=sum(v['realized_polys'] for v in inst_by_host.values())
    tris=0; meshes=0; curves=0; gn=[]
    for ob in bpy.context.scene.objects:
        if ob.type=='MESH':
            meshes+=1; tris+=sum(len(p.vertices)-2 for p in ob.data.polygons)
        elif ob.type=='CURVE': curves+=1
        for mod in ob.modifiers:
            if mod.type=='NODES' and mod.node_group:
                gn.append({'host':ob.name,'tree':mod.node_group.name,
                           'nodes':[n.bl_idname for n in mod.node_group.nodes]})
    mats_used=sorted({m.name for ob in bpy.context.scene.objects if ob.type in ('MESH','CURVE')
                      for m in ob.data.materials if m})
    print('STATS_JSON',json.dumps({'objects':len(bpy.context.scene.objects),'mesh_objects':meshes,
        'curve_objects':curves,'triangles_static_no_instances':tris,'gn_realized_polys_total':inst,'gn_by_host':inst_by_host,
        'materials':len(mats_used),'material_names':mats_used,'gn_trees':gn},ensure_ascii=False))

if MODE=='build':
    build_all(); stats()
    out=argv[1] if len(argv)>1 else os.path.join(ROOT,'scene.blend')
    bpy.ops.wm.save_as_mainfile(filepath=out); print('SAVED',out)
elif MODE=='stills':
    quality=argv[1]; outdir=argv[2]
    names=argv[3].split(',') if len(argv)>3 else list(shots().keys())
    os.makedirs(outdir,exist_ok=True)
    if quality=='preview': setup_render(10,640,360)
    elif quality=='mid': setup_render(28,960,540)
    else: setup_render(int(os.environ.get('YLJ_SAMPLES','20')),1280,720)
    for o in bpy.context.scene.objects:
        if o.name.startswith(('GatePanel','FallsCurtainRoot','FloatPlatform_','counterweight','sluice_gear','BridgeGroup','Cam','HeroEmpty','LambEmpty')) or o.name in ('falls_foam','falls_foam2','upper_pond','lagoon_water'):
            o.animation_data_clear()
    cam=bpy.data.objects['Cam']; S=shots()
    for name in names:
        cloc,target,lens,(hp,hd),lamb_mode,gate_f=S[name]
        cam.location=cloc; cam.data.lens=lens; look_at(cam,target)
        place_hero(hp,hd,lamb_mode); set_gate(gate_f)
        bpy.context.scene.frame_set(30)
        # frame_set reapplies animation; re-assert staging after it
        place_hero(hp,hd,lamb_mode); set_gate(gate_f)
        cam.location=cloc; look_at(cam,target)
        bpy.context.scene.render.filepath=os.path.join(outdir,name+'.png')
        bpy.ops.render.render(write_still=True)
        print('RENDERED',name,flush=True)
elif MODE=='anim':
    # 4 clips, real rendered frames at 24fps (no metadata tricks, no frame duplication)
    clip=argv[1]; outdir=argv[2]; os.makedirs(outdir,exist_ok=True)
    setup_render(int(os.environ.get('YLJ_ANIM_SAMPLES','10')),1280,720)
    bpy.context.scene.cycles.adaptive_threshold=float(os.environ.get('YLJ_ANIM_THRESHOLD','0.07'))
    bpy.context.scene.render.fps=24
    for o in bpy.context.scene.objects:
        if o.name.startswith(('GatePanel','FallsCurtainRoot','FloatPlatform_','counterweight','sluice_gear','BridgeGroup','CloudsDrift','Cam','HeroEmpty','LambEmpty')) or o.name in ('falls_foam','falls_foam2','upper_pond','lagoon_water') or o.get('anim_mist') is not None:
            o.animation_data_clear()
    S=shots(); cam=bpy.data.objects['Cam']
    def smooth(t): return t*t*(3-2*t)
    def lerp3(a,b,t): return tuple(mix(a[i],b[i],t) for i in range(3))
    def stage(shot_a,shot_b,t,gate_f=None,lamb_mode=None,hero_override=None):
        ca,ta,la,(hpa,hda),lma,gfa=S[shot_a]; cb,tb,lb,(hpb,hdb),lmb,gfb=S[shot_b]
        cam.location=lerp3(ca,cb,t); cam.data.lens=mix(la,lb,t); look_at(cam,lerp3(ta,tb,t))
        if hero_override:
            hp,hd=hero_override
        else:
            hp=lerp3(hpa,hpb,t); hd=tuple((Vector(hda)*(1-t)+Vector(hdb)*t).normalized())
        place_hero(hp,hd,lamb_mode or (lma if t<0.5 else lmb))
        set_gate(gate_f if gate_f is not None else mix(gfa,gfb,t))
    CLIPS={'world':72,'vegetation':48,'falls':56,'plaza':64}
    n=int(os.environ.get('YLJ_CLIP_FRAMES',CLIPS[clip]))
    f0=int(os.environ.get('YLJ_CLIP_START','1')); f1=int(os.environ.get('YLJ_CLIP_END',str(n)))
    for f in range(f0,f1+1):
        t=(f-1)/max(1,n-1); bpy.context.scene.frame_set(f)
        if clip=='world':
            if t<0.55: stage('overview','main',smooth(t/0.55),gate_f=mix(0.65,0.9,t))
            else: stage('main','zone_sluice',smooth((t-0.55)/0.45),gate_f=mix(0.9,1.0,t),lamb_mode='nest')
        elif clip=='vegetation':
            if t<0.5: stage('close_grass','grass_mid',smooth(t/0.5))
            else: stage('grass_mid','close_tree',smooth((t-0.5)/0.5))
        elif clip=='falls':
            gt=smooth(clamp((t-0.18)/0.64,0,1))
            stage('key_env_before','close_falls_curtain',smooth(t)*0.55,gate_f=gt,lamb_mode='nest')
        elif clip=='plaza':
            if t<0.55: stage('plaza_overall','plaza_low_showcase',smooth(t/0.55),lamb_mode='rescue')
            else: stage('plaza_low_showcase','key_rescue',smooth((t-0.55)/0.45),lamb_mode='rescue')
        bpy.context.scene.render.filepath=os.path.join(outdir,f'frame_{f:04d}.png')
        bpy.ops.render.render(write_still=True)
        print('CLIP_FRAME',clip,f,flush=True)
    print('ANIM_DONE',clip,n)
elif MODE=='export':
    out=argv[1]
    # structural GLB subset: scatter hosts + far cards excluded (full scene is the .blend)
    bpy.ops.object.select_all(action='DESELECT')
    n=0
    for ob in bpy.context.scene.objects:
        if (os.environ.get('YLJ_EXPORT_OPT','1')=='1' and (ob.name.startswith('GNHost_') or ob.name.startswith('far_ridge') or ob.name.startswith('cloud_') or ob.name=='far_treeline')) or ob.name=='mist_ring' \
           or ob.hide_render or ob.name in ('PathMaskMesh','AvoidMaskMesh'):
            continue
        ob.select_set(True); n+=1
    print('EXPORT_SELECT',n)
    bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_yup=True,
                              export_apply=True,export_animations=False,use_selection=True)
    print('EXPORTED',out,os.path.getsize(out))
elif MODE=='stats':
    stats()
