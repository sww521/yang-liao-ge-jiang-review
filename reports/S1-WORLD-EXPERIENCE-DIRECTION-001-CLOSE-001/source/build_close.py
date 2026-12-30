#!/usr/bin/env python3
# YLJ-S1-WORLD-EXPERIENCE-DIRECTION-001 - ring-island world sample (isolated, PROPOSED)
# Usage: blender -b --python build_world.py -- <build|stills|anim|export|stats> [args]
# Offline Cycles sample only; NOT Creator/WeChat/device/E5 evidence. Seed fixed.
import bpy, math, random, sys, os, json
from mathutils import Vector, Matrix, Euler

SEED = 20261229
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
             alpha=1.0, emission=None, emission_strength=0.0, bump=0.25):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; bs = _bsdf(nt)
    bs.inputs['Roughness'].default_value = rough
    bs.inputs['Metallic'].default_value = metallic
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
    grass_ramp = ramp2((0.10,0.36,0.10),(0.34,0.64,0.18),0.2,0.8,(0.19,0.50,0.14))
    _link(nt, nz_big.outputs['Fac'], grass_ramp.inputs['Fac'])
    dry = ramp2((0,0,0),(1,1,1),0.62,0.85); _link(nt, nz_mid.outputs['Fac'], dry.inputs['Fac'])
    grass = mixcol(dry.outputs['Color'], grass_ramp.outputs['Color'], (0.62,0.66,0.30))
    rock_ramp = ramp2((0.36,0.34,0.32),(0.62,0.59,0.54),0.25,0.75,(0.48,0.47,0.42))
    _link(nt, nz_mid.outputs['Fac'], rock_ramp.inputs['Fac'])
    dirt_ramp = ramp2((0.36,0.26,0.15),(0.58,0.44,0.27),0.25,0.75)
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
    col = mixcol(wet_ramp.outputs['Result'], col, (0.23,0.27,0.20))
    # vertex colour: R=path dirt, G=plaza stone, B=sand shore
    vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name='mask'
    sepv = nt.nodes.new('ShaderNodeSeparateColor')
    _link(nt, vc.outputs['Color'], sepv.inputs['Color'])
    col = mixcol(sepv.outputs['Red'], col, dirt_ramp.outputs['Color'])
    stone_ramp = ramp2((0.52,0.50,0.46),(0.74,0.71,0.64),0.3,0.7)
    _link(nt, nz_fine.outputs['Fac'], stone_ramp.inputs['Fac'])
    col = mixcol(sepv.outputs['Green'], col, stone_ramp.outputs['Color'])
    col = mixcol(sepv.outputs['Blue'], col, (0.80,0.72,0.52))
    _link(nt, col, bs.inputs['Base Color'])
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=0.3; bp.inputs['Distance'].default_value=0.1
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

def water_mat(name, deep, shallow, alpha=0.85):
    m=bpy.data.materials.new(name); m.use_nodes=True
    nt=m.node_tree; bs=_bsdf(nt)
    bs.inputs['Roughness'].default_value=0.12; bs.inputs['Alpha'].default_value=alpha
    m.surface_render_method='DITHERED'
    tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.name='flow_map'
    mp.inputs['Scale'].default_value=(0.35,0.35,0.35)
    nz=nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=2.4; nz.inputs['Detail'].default_value=4.0
    ramp=nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color=(*srgb(deep),1)
    ramp.color_ramp.elements[1].color=(*srgb(shallow),1)
    _link(nt,tc.outputs['Object'],mp.inputs['Vector']); _link(nt,mp.outputs['Vector'],nz.inputs['Vector'])
    _link(nt,nz.outputs['Fac'],ramp.inputs['Fac']); _link(nt,ramp.outputs['Color'],bs.inputs['Base Color'])
    bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=0.22; bp.inputs['Distance'].default_value=0.06
    _link(nt,nz.outputs['Fac'],bp.inputs['Height']); _link(nt,bp.outputs['Normal'],bs.inputs['Normal'])
    return m

def falls_mat():
    """curve-strand water: cyan gradient by height + elongated scrolling noise streaks"""
    m=bpy.data.materials.new('falls_curve_water'); m.use_nodes=True
    nt=m.node_tree; bs=_bsdf(nt)
    bs.inputs['Roughness'].default_value=0.18; bs.inputs['Alpha'].default_value=0.92
    m.surface_render_method='DITHERED'
    tc=nt.nodes.new('ShaderNodeTexCoord')
    sep=nt.nodes.new('ShaderNodeSeparateXYZ'); _link(nt,tc.outputs['Object'],sep.inputs['Vector'])
    mr=nt.nodes.new('ShaderNodeMapRange')
    mr.inputs['From Min'].default_value=0.4; mr.inputs['From Max'].default_value=5.2
    _link(nt,sep.outputs['Z'],mr.inputs['Value'])
    ramp=nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color=(*srgb((0.92,0.98,1.0)),1)   # foam white at base
    ramp.color_ramp.elements[1].color=(*srgb((0.30,0.62,0.78)),1)  # cyan at lip
    el=ramp.color_ramp.elements.new(0.45); el.color=(*srgb((0.48,0.78,0.88)),1)
    _link(nt,mr.outputs['Result'],ramp.inputs['Fac'])
    mp=nt.nodes.new('ShaderNodeMapping'); mp.name='falls_flow_map'
    mp.inputs['Scale'].default_value=(3.2,3.2,0.30)
    nz=nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=3.0; nz.inputs['Detail'].default_value=3.0
    _link(nt,tc.outputs['Object'],mp.inputs['Vector']); _link(nt,mp.outputs['Vector'],nz.inputs['Vector'])
    streak=nt.nodes.new('ShaderNodeValToRGB')
    streak.color_ramp.elements[0].position=0.48; streak.color_ramp.elements[0].color=(0,0,0,1)
    streak.color_ramp.elements[1].position=0.78; streak.color_ramp.elements[1].color=(1,1,1,1)
    _link(nt,nz.outputs['Fac'],streak.inputs['Fac'])
    mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'
    _link(nt,streak.outputs['Color'],mx.inputs[0])
    _link(nt,ramp.outputs['Color'],mx.inputs[6])
    mx.inputs[7].default_value=(*srgb((0.97,1.0,1.0)),1)
    _link(nt,mx.outputs[2],bs.inputs['Base Color'])
    bs.inputs['Emission Color'].default_value=(*srgb((0.35,0.65,0.85)),1)
    bs.inputs['Emission Strength'].default_value=0.0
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
    ramp.color_ramp.elements[1].position=0.85; ramp.color_ramp.elements[1].color=(0.20,0.20,0.20,1)
    _link(nt,nz.outputs['Fac'],ramp.inputs['Fac'])
    _link(nt,ramp.outputs['Color'],bs.inputs['Alpha'])
    m.surface_render_method='DITHERED'
    return m

def mats():
    M={}
    M['ground']=ground_mat()
    M['cliff']=make_mat('cliff_rock',(0.45,0.42,0.38),0.95,noise_cols=[(0.32,0.30,0.28),(0.60,0.56,0.50),(0.42,0.44,0.36)],noise_scale=0.7,bump=0.6)
    M['rock']=make_mat('rock',(0.52,0.50,0.46),0.92,noise_cols=[(0.38,0.37,0.35),(0.68,0.65,0.58),(0.50,0.52,0.44)],noise_scale=2.0,bump=0.5)
    M['wet_rock']=make_mat('wet_rock',(0.30,0.32,0.30),0.42,noise_cols=[(0.18,0.22,0.20),(0.42,0.46,0.42)],noise_scale=2.4,bump=0.4)
    M['stone']=make_mat('stone_slab',(0.52,0.50,0.46),0.9,noise_cols=[(0.40,0.39,0.36),(0.66,0.63,0.56)],noise_scale=3.0)
    M['wood']=wood_mat('wood_plank',(0.42,0.27,0.14),(0.72,0.52,0.30))
    M['wood_dark']=wood_mat('wood_dark',(0.30,0.19,0.10),(0.55,0.38,0.20))
    M['wood_red']=wood_mat('wood_red_crate',(0.55,0.24,0.13),(0.82,0.45,0.26))
    M['bark']=make_mat('bark',(0.36,0.25,0.16),0.95,noise_cols=[(0.24,0.16,0.10),(0.50,0.37,0.23)],noise_scale=5.0,bump=0.7)
    M['stump_top']=stump_top_mat()
    M['leaf']=make_mat('leaf_canopy',(0.16,0.44,0.15),0.9,noise_cols=[(0.08,0.32,0.10),(0.30,0.60,0.20),(0.17,0.47,0.16)],noise_scale=3.2,bump=0.5)
    M['leaf_light']=make_mat('leaf_light',(0.28,0.58,0.20),0.9,noise_cols=[(0.17,0.46,0.14),(0.44,0.72,0.27)],noise_scale=3.2,bump=0.5)
    M['leaf_warm']=make_mat('leaf_warm',(0.42,0.56,0.18),0.9,noise_cols=[(0.28,0.45,0.12),(0.60,0.70,0.26)],noise_scale=3.2,bump=0.5)
    M['grass_blade']=make_mat('grass_blade',(0.36,0.64,0.26),0.9,noise_cols=[(0.18,0.48,0.16),(0.50,0.78,0.30)],noise_scale=6.0,bump=0.1)
    M['rope']=make_mat('rope',(0.62,0.50,0.34),0.95,noise_cols=[(0.48,0.38,0.24),(0.76,0.64,0.44)],noise_scale=8.0)
    M['iron']=make_mat('iron_dark',(0.22,0.23,0.26),0.45,metallic=0.85,noise_cols=[(0.14,0.15,0.18),(0.38,0.40,0.44)],noise_scale=4.0)
    M['bronze']=make_mat('bell_bronze',(0.72,0.50,0.22),0.32,metallic=0.92,noise_cols=[(0.55,0.38,0.16),(0.92,0.70,0.34),(0.62,0.58,0.36)],noise_scale=2.5,bump=0.2)
    M['spring_red']=make_mat('spring_red_metal',(0.72,0.18,0.12),0.38,metallic=0.55,noise_cols=[(0.55,0.12,0.09),(0.88,0.30,0.18)],noise_scale=4.0)
    M['water']=water_mat('lagoon_water',(0.05,0.42,0.55),(0.35,0.82,0.85),0.86)
    M['pond']=water_mat('pond_water',(0.08,0.45,0.48),(0.45,0.85,0.80),0.88)
    M['falls']=falls_mat()
    M['foam']=make_mat('foam',(0.96,0.99,1.0),0.55,noise_cols=[(0.82,0.92,0.96),(1.0,1.0,1.0)],noise_scale=6.0,bump=0.3)
    M['mist']=mist_mat()
    M['cloud']=make_mat('cloud',(0.98,0.99,1.0),1.0,noise_cols=[(0.88,0.92,0.98),(1.0,1.0,1.0)],noise_scale=1.2,bump=0.1)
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
    M['blob']=make_mat('blob_shadow',(0.02,0.05,0.02),1.0,alpha=0.22)
    M['far1']=make_mat('far_mountain_near',(0.55,0.74,0.72),1.0,emission=(0.55,0.74,0.72),emission_strength=0.65)
    M['far2']=make_mat('far_mountain_mid',(0.55,0.72,0.86),1.0,emission=(0.55,0.72,0.86),emission_strength=0.50)
    M['far3']=make_mat('far_mountain_far',(0.68,0.82,0.95),1.0,emission=(0.68,0.82,0.95),emission_strength=0.55)
    for nm,col in [('flower_pink',(0.95,0.45,0.62)),('flower_yellow',(0.98,0.80,0.20)),
                   ('flower_white',(0.98,0.97,0.94)),('flower_purple',(0.58,0.40,0.85)),
                   ('flower_orange',(0.96,0.52,0.18))]:
        M[nm]=make_mat(nm,col,0.75)
    return M

# ---------------- geometry helpers ----------------
def mesh_obj(name, verts, faces, mat=None, smooth=True, loc=(0,0,0), coll=None):
    me = bpy.data.meshes.new(name+'_mesh')
    me.from_pydata([tuple(v) for v in verts], [], faces); me.update()
    ob = bpy.data.objects.new(name, me)
    (coll or bpy.context.collection).objects.link(ob)
    ob.location = loc
    if mat: me.materials.append(mat)
    if smooth:
        for p in me.polygons: p.use_smooth = True
    return ob
class Accum:
    def __init__(self): self.v=[]; self.f=[]
    def add(self, verts, faces, m4=None):
        base=len(self.v)
        for v in verts:
            vv = Vector(v)
            if m4: vv = m4 @ vv
            self.v.append(tuple(vv))
        for f in faces: self.f.append(tuple(base+i for i in f))
    def build(self, name, mat, smooth=True, coll=None):
        return mesh_obj(name, self.v, self.f, mat, smooth, coll=coll)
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
def ellipsoid(name, loc, radii, mat, seed=0, disp=0.16, seg=18, rings=12, rot=(0,0,0), coll=None, flat_bottom=False):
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
    ob = mesh_obj(name, verts, faces, mat, True, tuple(loc), coll)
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
        rad=random.uniform(0.24,0.38); vv=[(0,0,0.10)]; ff=[]; SEG2=9
        for j in range(SEG2):
            a=2*math.pi*j/SEG2; rr=rad*(0.8+0.4*fbm(j*1.3,i))
            vv.append((math.cos(a)*rr,math.sin(a)*rr*0.8,0.02))
        for j in range(SEG2): ff.append((0,1+j,1+(j+1)%SEG2))
        m4=Matrix.Translation((x,y,ground_h(x,y)+0.04))@Euler((0,0,random.uniform(0,3))).to_matrix().to_4x4()
        acc.add(vv,ff,m4)
    acc.build('path_stone_slabs',M['stone'],True)
    return ob

def build_far(M):
    """2D-assisted far layers (doc15 4.6): ridge silhouette bands + mist ring + cloud cards + low-poly islets"""
    for (rad,hbase,hamp,mat,seed) in [(95,1.5,4.5,M['far1'],3),(125,4.5,6.5,M['far2'],7),(160,8.5,8.5,M['far3'],11)]:
        verts=[]; faces=[]; SEG=160
        for j in range(SEG+1):
            a=2*math.pi*j/SEG
            top=hbase+hamp*(0.25+1.15*fbm(math.cos(a)*2.2+seed,math.sin(a)*2.2+seed)**1.7)+2.2*max(0,fbm(math.cos(a)*5+seed*2,math.sin(a)*5)-0.62)
            verts.append((rad*math.cos(a),rad*math.sin(a),-14))
            verts.append((rad*math.cos(a),rad*math.sin(a),top))
        for j in range(SEG):
            a=2*j; faces.append((a,a+2,a+3,a+1))
        ob=mesh_obj(f'far_ridge_{rad}',verts,faces,mat,False)
        ob.data.materials[0]=mat
    # mist ring band (alpha, softens ridge bases)
    verts=[]; faces=[]; SEG=120; rad=64
    for j in range(SEG+1):
        a=2*math.pi*j/SEG
        verts.append((rad*math.cos(a),rad*math.sin(a),-6))
        verts.append((rad*math.cos(a),rad*math.sin(a),7+3*fbm(math.cos(a)*3,math.sin(a)*3)))
    for j in range(SEG):
        a=2*j; faces.append((a,a+2,a+3,a+1))
    _mr=mesh_obj('mist_ring',verts,faces,M['mist'],False); _mr.hide_render=True  # mist ring read as white wall in preview; far hills+ridges carry depth
    # clouds: soft 3D clusters (few, far) drifting
    clouds=empty_obj('CloudsDrift')
    for i in range(14):
        a=random.uniform(0,2*math.pi); rad=random.uniform(58,105); z=random.uniform(24,42)
        cx,cy=rad*math.cos(a),rad*math.sin(a); sc=random.uniform(2.6,5.2)
        for k in range(4):
            ob=ellipsoid(f'cloud_{i}_{k}',(cx+random.uniform(-1,1)*sc*0.9,cy+random.uniform(-1,1)*sc*0.5,
                         z+random.uniform(-0.4,0.7)),(sc,sc*0.62,sc*0.34),M['cloud'],seed=i*4+k,disp=0.10,seg=14,rings=9)
            parent_keep(ob,clouds)
    # distant rolling hills grounded below horizon (no floating islets)
    for i,(s_,rad,sc) in enumerate([(0.08,78,1.4),(0.34,86,1.8),(0.58,80,1.2),(0.78,90,1.6),(0.92,76,1.1)]):
        x,y=P(s_,rad)
        ellipsoid(f'far_hill_{i}',(x,y,-3.5*sc),(11*sc,8*sc,5.2*sc),M['far1'] if i%2 else M['far2'],seed=i*3,disp=0.28,seg=18,rings=10)
    return clouds

# ---------------- scatter sources + Geometry Nodes (8.1, real GN trees) ----------------
def make_collection(name):
    c=bpy.data.collections.new(name); bpy.context.scene.collection.children.link(c); return c
def build_scatter_sources(M):
    src=make_collection('ScatterSrc')
    # grass tuft: 7 bent blades merged (3D geometry, not alpha cards - doc15 4.3)
    acc=Accum()
    for b in range(5):
        a=2*math.pi*b/7+random.uniform(-0.3,0.3); lean=random.uniform(0.16,0.38); h=random.uniform(0.16,0.30)
        dx,dy=math.cos(a),math.sin(a); px,py=-dy,dx; w=0.075
        vv=[(-px*w,-py*w,0),(px*w,py*w,0),
            (dx*lean*0.4-px*w*0.7,dy*lean*0.4-py*w*0.7,h*0.55),(dx*lean*0.4+px*w*0.7,dy*lean*0.4+py*w*0.7,h*0.55),
            (dx*lean,dy*lean,h)]
        acc.add(vv,[(0,1,3,2),(2,3,5-1,4)] if False else [(0,1,3,2),(2,3,4)])
    tuft=acc.build('src_grass_tuft',M['grass_blade'],True,coll=src)
    # flower variants: stem tube + petal disc + centre, joined per variant
    flowers=make_collection('FlowerSrc')
    for vi,col in enumerate(['flower_pink','flower_yellow','flower_white','flower_purple','flower_orange']):
        parts=[]
        parts.append(tube(f'src_flower{vi}_stem',[(0,0,0),(0.03,0,0.30)],0.018,0.013,M['grass_blade'],5,coll=flowers))
        acc=Accum()
        for p in range(6):
            a=2*math.pi*p/6
            acc.add([(0,0,0.32),(0.10*math.cos(a-0.35),0.10*math.sin(a-0.35),0.35),
                     (0.15*math.cos(a),0.15*math.sin(a),0.37),(0.10*math.cos(a+0.35),0.10*math.sin(a+0.35),0.35)],
                    [(0,1,2,3)])
        parts.append(acc.build(f'src_flower{vi}_petals',M[col],True,coll=flowers))
        parts.append(ellipsoid(f'src_flower{vi}_core',(0,0,0.36),(0.045,0.045,0.035),M['banner_gold'],seg=8,rings=6,coll=flowers))
        join_objects(parts,f'src_flower_{vi}')
    # bush: displaced flattened cluster (not a plain ball)
    bush_parts=[ellipsoid('src_bush_a',(0,0,0.42),(0.62,0.55,0.45),M['leaf'],seed=5,disp=0.30,seg=14,rings=10,coll=src),
                ellipsoid('src_bush_b',(0.42,0.18,0.30),(0.40,0.36,0.30),M['leaf_light'],seed=6,disp=0.30,seg=12,rings=9,coll=src),
                ellipsoid('src_bush_c',(-0.40,-0.12,0.28),(0.36,0.34,0.27),M['leaf'],seed=7,disp=0.30,seg=12,rings=9,coll=src)]
    bush=join_objects(bush_parts,'src_bush')
    # small rock
    rock=ellipsoid('src_rock',(0,0,0.16),(0.42,0.34,0.26),M['rock'],seed=9,disp=0.34,seg=12,rings=9,coll=src,flat_bottom=True)
    # reed clump for shores
    acc=Accum()
    for b in range(9):
        a=random.uniform(0,6.28); rr=random.uniform(0,0.22); x,y=rr*math.cos(a),rr*math.sin(a)
        h=random.uniform(0.8,1.25); lean=random.uniform(-0.12,0.12)
        acc.add([(x-0.025,y,0),(x+0.025,y,0),(x+lean,y,h)],[(0,1,2)])
    reed=acc.build('src_reed',M['leaf_light'],True,coll=src)
    # trees: 3 variants, branching trunk + multi-cluster canopy (anti ball-stack)
    trees=make_collection('TreeSrc')
    for vi,(leafmat,hgt,spread) in enumerate([(M['leaf'],3.6,1.5),(M['leaf_light'],3.0,1.25),(M['leaf_warm'],3.3,1.4)]):
        parts=[]
        lean=random.uniform(-0.25,0.25)
        parts.append(tube(f'src_tree{vi}_trunk',[(0,0,-0.15),(lean*0.4,0,hgt*0.45),(lean,0.1,hgt*0.72)],
                          0.38,0.16,M['bark'],8,coll=trees))
        for bi in range(4):
            a=2*math.pi*bi/4+vi
            parts.append(tube(f'src_tree{vi}_br{bi}',
                [(lean*0.7,0.05,hgt*0.58),(lean+math.cos(a)*spread*0.55,math.sin(a)*spread*0.55,hgt*0.82)],
                0.10,0.045,M['bark'],6,coll=trees))
        for ci in range(13):
            a=2*math.pi*ci/7+vi*0.7; rr=spread*(0.35+0.55*fbm(ci*1.7,vi))
            cz=hgt*(0.78+0.30*fbm(ci*2.3,vi+9))
            parts.append(ellipsoid(f'src_tree{vi}_can{ci}',
                (lean+math.cos(a)*rr,math.sin(a)*rr,cz),
                (spread*0.44,spread*0.40,spread*0.32),leafmat if ci%3 else M['leaf_light'],
                seed=vi*10+ci,disp=0.48,seg=12,rings=9,coll=trees))
        parts.append(ellipsoid(f'src_tree{vi}_top',(lean,0,hgt*1.08),
                     (spread*0.72,spread*0.66,spread*0.50),leafmat,seed=vi*3+1,disp=0.30,seg=14,rings=10,coll=trees))
        join_objects(parts,f'src_tree_{vi}')
    for c in (src,flowers,trees):
        for ob in c.objects: ob.hide_render=True
    return {'tuft':tuft,'bush':bush,'rock':rock,'reed':reed,'flowers':flowers,'trees':trees}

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
    ellipsoid('rock_big',tuple(pos+Vector((0,0,0.35*scale))),(0.95*scale,0.78*scale,0.62*scale),mat,
              seed=seed,disp=0.32,seg=16,rings=11,rot=(0,0,seed),flat_bottom=True)
    ellipsoid('rock_small',tuple(pos+Vector((0.8*scale,0.35*scale,0.2*scale))),(0.5*scale,0.42*scale,0.34*scale),mat,
              seed=seed+3,disp=0.32,seg=12,rings=9,flat_bottom=True)
    ellipsoid('rock_small2',tuple(pos+Vector((-0.7*scale,-0.3*scale,0.15*scale))),(0.38*scale,0.32*scale,0.26*scale),mat,
              seed=seed+6,disp=0.32,seg=12,rings=9,flat_bottom=True)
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
    prof=[(1.6,5.30),(0.7,5.12),(0.0,4.72),(-0.8,3.85),(-1.6,2.75),(-2.4,1.65),(-3.1,0.72),(-3.7,0.18)]
    NW=25; verts=[]; faces=[]
    for j,(py,pz) in enumerate(prof):
        wid=2.55*(1+0.16*j/(len(prof)-1))
        for i in range(NW):
            u=-1+2*i/(NW-1)
            edge=1-0.10*abs(u)**3
            wob=0.10*math.sin(u*7.0+j*1.3)+0.06*fbm(u*3+9,j*0.8)
            verts.append((u*wid,py+wob*0.4-0.22*u*u,pz*edge+wob*0.25))
    for j in range(len(prof)-1):
        for i in range(NW-1):
            a=j*NW+i; faces.append((a,a+1,a+1+NW,a+NW))
    curtain=mesh_obj('FallsCurtain',verts,faces,M['falls'],True)
    sol=curtain.modifiers.new('thickness','SOLIDIFY'); sol.thickness=0.34; sol.offset=0.0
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
        mist=box('falls_mist',tuple(p),(3.4-i*0.3,0.06,1.15),M['mist'],rot=(0,0,yaw),bevel=0)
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
    blob=ellipsoid('BlobShadow',(0,0,0.03),(0.85,1.05,0.035),M['blob'],seed=1,disp=0.05,seg=18,rings=8)
    blob.parent=hero
    ld=bpy.data.lights.new('RimLight','AREA'); ld.energy=140; ld.color=(1.0,0.78,0.52)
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
    ramp.color_ramp.elements[0].color=(0.62,0.78,0.92,1)
    el=ramp.color_ramp.elements.new(0.34); el.color=(0.80,0.90,1.0,1)
    el2=ramp.color_ramp.elements.new(0.52); el2.color=(0.30,0.62,1.0,1)
    ramp.color_ramp.elements[1].position=1.0
    ramp.color_ramp.elements[1].color=(0.10,0.38,0.95,1)
    nt.links.new(tc.outputs['Normal'],sep.inputs['Vector'])
    nt.links.new(sep.outputs['Z'],mr.inputs['Value'])
    nt.links.new(mr.outputs['Result'],ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'],bg.inputs['Color'])
    bg.inputs['Strength'].default_value=1.12
    ld=bpy.data.lights.new('Sun','SUN'); ld.energy=5.1; ld.color=(1.0,0.85,0.64); ld.angle=math.radians(2.0)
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
    return S

def animate():
    sc=bpy.context.scene; sc.frame_start=1; sc.frame_end=144; sc.render.fps=12
    # gate opens with weight: slow ease, gears turn, chains/counterweights follow via set_gate keys
    gate=bpy.data.objects['GatePanel']
    for f,val in [(1,0.0),(42,0.0),(66,1.0),(144,1.0)]:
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
            for f,ang in [(1,0.0),(42,0.0),(66,2.4),(144,2.4)]:
                o.rotation_euler=(0,ang,base.z); o.keyframe_insert('rotation_euler',frame=f)
            o.rotation_euler=base
    # bridge gentle sway + platforms bob + mist drift + clouds drift
    bridge=bpy.data.objects['BridgeGroup']; bz=bridge.location.z
    for f in range(1,145,12):
        t=(f-1)/12.0
        bridge.location.z=bz+0.045*math.sin(t*2.6)
        bridge.rotation_euler=(0.006*math.sin(t*2.6+0.7),0,yaw_travel(ZONES['bridge']))
        bridge.keyframe_insert('location',frame=f); bridge.keyframe_insert('rotation_euler',frame=f)
    for o in bpy.context.scene.objects:
        if o.get('anim_mist') is not None:
            bx=o.location.x
            for f in (1,144):
                o.location.x=bx+0.8*(f-1)/143.0; o.keyframe_insert('location',frame=f)
    clouds=bpy.data.objects['CloudsDrift']
    for f in (1,144):
        clouds.location.x=2.2*(f-1)/143.0; clouds.keyframe_insert('location',frame=f)
    # water / falls flow scroll (2D flow layer on 3D water, doc15 4.5)
    for mat_name,speed,axis in [('lagoon_water',0.35,'x'),('pond_water',0.3,'x'),('falls_curve_water',1.9,'z')]:
        m=bpy.data.materials.get(mat_name)
        if not m: continue
        for n in m.node_tree.nodes:
            if n.type=='MAPPING':
                for f in (1,144):
                    v=[0.0,0.0,0.0]
                    if axis=='x': v[0]=speed*(f-1)/143.0
                    else: v[2]=-speed*(f-1)/143.0
                    n.inputs['Location'].default_value=tuple(v)
                    n.inputs['Location'].keyframe_insert('default_value',frame=f)
    # journey: visual demonstration only (not playable logic)
    S=shots(); cam=bpy.data.objects['Cam']
    journey=[(1,'zone_start'),(24,'zone_crates'),(42,'key_env_before'),(66,'key_env_after'),(84,'zone_goose'),(102,'key_rescue'),(114,'close_sheep_lamb'),(132,'zone_return'),(144,'zone_start')]
    for f,name in journey:
        cloc,target,lens,(hp,hd),lamb_mode,gate_f=S[name]
        sc.frame_set(f)
        cam.location=cloc; cam.data.lens=lens; look_at(cam,target)
        cam.keyframe_insert('location',frame=f); cam.keyframe_insert('rotation_euler',frame=f)
        cam.data.keyframe_insert('lens',frame=f)
        place_hero(hp,hd,'back' if f>=114 else lamb_mode)
        hero=bpy.data.objects['HeroEmpty']; lamb=bpy.data.objects['LambEmpty']
        hero.keyframe_insert('location',frame=f); hero.keyframe_insert('rotation_euler',frame=f)
        lamb.keyframe_insert('location',frame=f); lamb.keyframe_insert('rotation_euler',frame=f)
    set_gate(0.65)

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
    gn_scatter('grass',terrain,path_mask,avoid,11.0,(0.8,1.5),101,instance_obj=src['tuft'],
               wind_amp=0.035,slope_min=0.55,noise_scale=0.20,path_clear=2.1)
    gn_scatter('flowers',terrain,path_mask,avoid,4.2,(0.8,1.35),202,instance_coll=src['flowers'],
               wind_amp=0.025,slope_min=0.68,noise_scale=0.30,path_clear=2.3)
    gn_scatter('bushes',terrain,path_mask,avoid,0.52,(0.7,1.5),303,instance_obj=src['bush'],
               wind_amp=0.012,slope_min=0.60,noise_scale=0.16,path_clear=3.9,avoid_clear=2.6)
    gn_scatter('trees',terrain,path_mask,avoid,0.40,(0.85,1.45),404,instance_coll=src['trees'],
               wind_amp=0.0,slope_min=0.66,noise_scale=0.13,path_clear=5.6,avoid_clear=4.0,
               radial_range=(19.5,32.0))
    gn_scatter('rocks',terrain,path_mask,avoid,0.36,(0.5,1.6),505,instance_obj=src['rock'],
               slope_min=0.0,noise_scale=0.25,path_clear=2.8,avoid_clear=1.6)
    gn_scatter('reeds',terrain,path_mask,avoid,15.0,(0.8,1.3),606,instance_obj=src['reed'],
               wind_amp=0.04,slope_min=0.35,noise_scale=0.4,path_clear=3.0,
               height_range=(-0.25,1.15),radial_range=(13.8,17.5))
    build_hero(M); build_light_camera(M)
    hp,hd=hero_at(0.012,0,-0.6); place_hero(hp,hd,'nest')
    animate()
    print('BUILD_OK objects',len(bpy.context.scene.objects))

def setup_render(samples,res_x,res_y):
    sc=bpy.context.scene; sc.render.engine='CYCLES'
    sc.cycles.samples=samples; sc.cycles.use_denoising=True
    sc.cycles.denoiser='OPENIMAGEDENOISE'
    sc.cycles.use_adaptive_sampling=True; sc.cycles.adaptive_threshold=0.045
    sc.cycles.max_bounces=3; sc.cycles.diffuse_bounces=1; sc.cycles.glossy_bounces=1
    sc.cycles.transmission_bounces=1; sc.cycles.transparent_max_bounces=4
    sc.cycles.device='CPU'
    sc.render.resolution_x=res_x; sc.render.resolution_y=res_y; sc.render.resolution_percentage=100
    sc.view_settings.view_transform='Standard'
    pass # Standard transform: saturated spring colours like promo
    sc.view_settings.exposure=-0.12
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
    if quality=='preview': setup_render(14,640,360)
    elif quality=='mid': setup_render(28,960,540)
    else: setup_render(int(os.environ.get('YLJ_SAMPLES','26')),1280,720)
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
    outdir=argv[1]; os.makedirs(outdir,exist_ok=True)
    setup_render(int(os.environ.get('YLJ_ANIM_SAMPLES','10')),
                 int(os.environ.get('YLJ_ANIM_W','854')),int(os.environ.get('YLJ_ANIM_H','480')))
    bpy.context.scene.cycles.adaptive_threshold=0.08
    # rebuild animation keys with fixed staging order (blend may carry stale keys)
    for o in bpy.context.scene.objects:
        if o.name.startswith(('GatePanel','FallsCurtainRoot','FloatPlatform_','counterweight','sluice_gear','BridgeGroup','CloudsDrift')) or o.name in ('falls_foam','falls_foam2') or o.get('anim_mist') is not None:
            o.animation_data_clear()
            if o.type=='CURVE': o.data.animation_data_clear()
    for mn in ('lagoon_water','pond_water','falls_curve_water'):
        m=bpy.data.materials.get(mn)
        if m and m.node_tree: m.node_tree.animation_data_clear()
    animate()
    cam=bpy.data.objects['Cam']
    # lamb breathing + hero bob keys (staging only)
    hero=bpy.data.objects['HeroEmpty']; lamb=bpy.data.objects['LambEmpty']
    hz=hero.location.z; lz=lamb.location.z
    for f in range(1,145,8):
        tt=(f-1)/12.0
        s=0.46*(1+0.022*math.sin(tt*3.1+0.6)); lamb.scale=(s,s,s); lamb.keyframe_insert('scale',frame=f)
    sc=bpy.context.scene; sc.frame_start=int(os.environ.get('YLJ_ANIM_START','1')); sc.frame_end=int(os.environ.get('YLJ_ANIM_FRAMES','72'))
    sc.frame_step=int(os.environ.get('YLJ_ANIM_STEP','1')); sc.render.filepath=os.path.join(outdir,'frame_')
    bpy.ops.render.render(animation=True)
    print('ANIM_DONE')
elif MODE=='export':
    out=argv[1]
    # structural GLB subset: scatter hosts + far cards excluded (full scene is the .blend)
    bpy.ops.object.select_all(action='DESELECT')
    n=0
    for ob in bpy.context.scene.objects:
        if ob.name.startswith('GNHost_') or ob.name.startswith('far_ridge') or ob.name=='mist_ring' \
           or ob.hide_render or ob.name in ('PathMaskMesh','AvoidMaskMesh'):
            continue
        ob.select_set(True); n+=1
    print('EXPORT_SELECT',n)
    bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_yup=True,
                              export_apply=True,export_animations=False,use_selection=True)
    print('EXPORTED',out,os.path.getsize(out))
elif MODE=='stats':
    stats()
