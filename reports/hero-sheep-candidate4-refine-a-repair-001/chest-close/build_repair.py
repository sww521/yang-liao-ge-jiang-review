import bpy, bmesh, math, mathutils, sys, os, json, hashlib
# Route A repair: from baseline cabc...940. Protect chin skin + chest fur faces,
# delete only bell-yellow faces touching the collapsed cluster, small continuous
# patch behind plaque, no clump balls. Plaque object kept from baseline.
BASE = 'baseline/sheep-candidate4-baseline-2bd53a9b.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=BASE)
sheep = bpy.data.objects['HunyuanTrioSheep']; rig = bpy.data.objects['SheepRig']
for name in ('Icosphere', 'Torus'):
    if name in bpy.data.objects:
        bpy.data.objects.remove(bpy.data.objects[name], do_unlink=True)
plaque = bpy.data.objects['Plaque']
print('BASELINE objects', [o.name for o in bpy.data.objects])
print('SHEEP BEFORE verts', len(sheep.data.vertices), 'polys', len(sheep.data.polygons))
# sample baked texture per vertex
mat = sheep.data.materials[0]
img = None
for n in mat.node_tree.nodes:
    if n.type == 'TEX_IMAGE' and n.image and n.image.size[0] >= 2048:
        img = n.image
W, H = img.size; px = img.pixels[:]
uvl = sheep.data.uv_layers.active
def vcolor(vi):
    # average uv of loops for vertex
    us = vs = 0.0; c = 0
    for poly in sheep.data.polygons:
        for li in poly.loop_indices:
            if sheep.data.loops[li].vertex_index == vi:
                u, v = uvl.data[li].uv; us += u % 1; vs += v % 1; c += 1
    if not c: return (0, 0, 0)
    x = min(W - 1, int(us / c * W)); y = min(H - 1, int(vs / c * H))
    i = (y * W + x) * 4
    return (px[i] * 255, px[i + 1] * 255, px[i + 2] * 255)
# faster: loop uv per face directly
face_col = []
for poly in sheep.data.polygons:
    rs = gs = bs = 0.0
    for li in poly.loop_indices:
        u, v = uvl.data[li].uv
        x = min(W - 1, int((u % 1) * W)); y = min(H - 1, int((v % 1) * H))
        i = (y * W + x) * 4
        rs += px[i]; gs += px[i + 1]; bs += px[i + 2]
    n = len(poly.loop_indices)
    face_col.append((rs / n * 255, gs / n * 255, bs / n * 255))
C = mathutils.Vector((-0.03, -0.38, -0.38))  # blender coords of collapsed bell
delete_idx = []; protect_skin = protect_white = 0
for i, poly in enumerate(sheep.data.polygons):
    cent = poly.center
    touch = any((sheep.data.vertices[vi].co - C).length < 0.09 for vi in poly.vertices)
    if not touch: continue
    r, g, b = face_col[i]
    yellow = r > 170 and g > 120 and b < 120
    skin = r > 215 and 150 < g < 225 and 110 < b < 205
    white = min(r, g, b) > 195
    vs = [sheep.data.vertices[vi].co for vi in poly.vertices]
    maxedge = max((vs[a] - vs[b]).length for a in range(len(vs)) for b in range(a + 1, len(vs)))
    if yellow:
        delete_idx.append(i)
    elif skin:
        protect_skin += 1
    elif white:
        protect_white += 1
print('CLASSIFY delete_bell_yellow', len(delete_idx), 'protect_skin', protect_skin, 'protect_white', protect_white)
json.dump({'delete_bell_yellow_faces': len(delete_idx), 'protect_skin_faces': protect_skin,
           'protect_white_fur_faces': protect_white}, open('intermediate/face-classification.json', 'w'))
bm = bmesh.new(); bm.from_mesh(sheep.data); bm.faces.ensure_lookup_table()
bmesh.ops.delete(bm, geom=[bm.faces[i] for i in delete_idx], context='FACES')
# remove orphan verts
orphans = [v for v in bm.verts if not v.link_faces]
bmesh.ops.delete(bm, geom=orphans, context='VERTS')
bm.to_mesh(sheep.data); bm.free()
print('SHEEP AFTER BELL DELETE verts', len(sheep.data.vertices), 'polys', len(sheep.data.polygons))
# recolor any remaining yellow-sampled boundary verts to white fur uv (texture transition)
uvl = sheep.data.uv_layers.active
recolored = 0
for poly in sheep.data.polygons:
    for li in poly.loop_indices:
        vi = sheep.data.loops[li].vertex_index
        if (sheep.data.vertices[vi].co - C).length < 0.22:
            u, v = uvl.data[li].uv
            x = min(W - 1, int((u % 1) * W)); y = min(H - 1, int((v % 1) * H))
            i = (y * W + x) * 4
            r, g, b = px[i] * 255, px[i + 1] * 255, px[i + 2] * 255
            if r > 100 and g > 70 and b < 120:
                target = sheep.data.vertices[vi].co.copy()
                for poly2 in sheep.data.polygons:
                    for li2 in poly2.loop_indices:
                        if (sheep.data.vertices[sheep.data.loops[li2].vertex_index].co - target).length < 0.002:
                            uvl.data[li2].uv = (0.125, 0.50)
                recolored += 1
print('RECOLORED boundary loops', recolored)
# smooth stretched chest-fur boundary verts back onto chest surface (no deletion)
for v in sheep.data.vertices:
    x, y, z = v.co
    if -0.28 < x < 0.22 and -0.58 < z < -0.30 and y < -0.42:
        v.co.y = y * 0.35 + (-0.565) * 0.65
print('SMOOTHED chest boundary verts')
# targeted: seam vert with bell-yellow uv island (0.864, 0.678 blender) in chest box
for poly in sheep.data.polygons:
    for li in poly.loop_indices:
        u, v = uvl.data[li].uv
        co = sheep.data.vertices[sheep.data.loops[li].vertex_index].co
        if 0.80 < (u % 1) < 0.92 and 0.60 < (v % 1) < 0.76 and abs(co.x + 0.036) < 0.04 and abs(co.y + 0.52) < 0.06 and abs(co.z + 0.394) < 0.04:
            uvl.data[li].uv = (0.125, 0.50); recolored += 1
# boundary-following fill: fill the real hole left by bell deletion, no radial disc
# REAL boundary topology fusion: fill hole from actual boundary ring, shared verts
bm0=bmesh.new();bm0.from_mesh(sheep.data);bm0.faces.ensure_lookup_table()
pinch=mathutils.Vector((-0.03,-0.52,-0.38))
pf=[f for f in bm0.faces if (f.calc_center_median()-pinch).length<0.09]
print('PINCH faces removed',len(pf))
bmesh.ops.delete(bm0,geom=pf,context='FACES');bm0.to_mesh(sheep.data);bm0.free()
bm=bmesh.new();bm.from_mesh(sheep.data);bm.edges.ensure_lookup_table();bm.verts.ensure_lookup_table()
bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=0.0005)
bm.edges.ensure_lookup_table()
boundary=[e for e in bm.edges if len(e.link_faces)==1 and all(-0.32<v.co.x<0.26 and -0.70<v.co.y<-0.28 and -0.64<v.co.z<-0.14 for v in e.verts)]
print('BOUNDARY edges before fill',len(boundary))
res=bmesh.ops.holes_fill(bm,edges=boundary,sides=0)
tri=bmesh.ops.triangulate(bm,faces=res['faces'])
sub=list({e for f in tri['faces'] for e in f.edges})
bmesh.ops.subdivide_edges(bm,edges=sub,cuts=3,use_grid_fill=True)
bm.faces.ensure_lookup_table();bm.edges.ensure_lookup_table()
fill_faces=[f for f in bm.faces if -0.22<f.calc_center_median().x<0.16 and -0.64<f.calc_center_median().y<-0.36 and -0.54<f.calc_center_median().z<-0.22]
fill_verts=list({v for f in fill_faces for v in f.verts})
# relax fill + 1-ring neighbours (not skin: y>-0.45 & z>-0.30 chin area excluded by z)
ring=set(fill_verts)
for v in list(ring):
    for e in v.link_edges: ring.add(e.other_vert(v))
relax=[v for v in ring if not (v.co.z>-0.28 and v.co.y<-0.42)]
for _ in range(80):
    moves={}
    for v in relax:
        ns=[e.other_vert(v) for e in v.link_edges]
        if ns:
            avg=sum((n.co for n in ns),mathutils.Vector())/len(ns)
            moves[v]=v.co.lerp(avg,0.55)
    for v,co in moves.items(): v.co=co
deg=[f for f in bm.faces if f.calc_area()<1e-10]
print('DEGENERATE faces removed',len(deg))
if deg: bmesh.ops.delete(bm,geom=deg,context='FACES')
bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
bm.edges.ensure_lookup_table()
open_after=[e for e in bm.edges if len(e.link_faces)==1 and all(-0.32<v.co.x<0.26 and -0.70<v.co.y<-0.28 and -0.64<v.co.z<-0.14 for v in e.verts)]
nonman=[e for e in bm.edges if len(e.link_faces)>2]
print('BOUNDARY edges after fill',len(open_after),'NONMANIFOLD',len(nonman),'FILL faces',len(fill_faces))
bm.to_mesh(sheep.data);bm.free()
uvl=sheep.data.uv_layers.active
for poly in sheep.data.polygons:
    c=poly.center
    if -0.22<c.x<0.16 and -0.64<c.y<-0.36 and -0.54<c.z<-0.22:
        poly.use_smooth=True
        for li in poly.loop_indices:
            co=sheep.data.vertices[sheep.data.loops[li].vertex_index].co
            uvl.data[li].uv=(0.125+co.x*0.18,0.50+(co.z+0.38)*0.18)
vg_chest=sheep.vertex_groups.get('chest')
for v in sheep.data.vertices:
    if -0.22<v.co.x<0.16 and -0.64<v.co.y<-0.36 and -0.54<v.co.z<-0.22 and sum(g.weight for g in v.groups)<0.01:
        vg_chest.add([v.index],1.0,'REPLACE')
print('SHEEP FINAL verts',len(sheep.data.vertices),'polys',len(sheep.data.polygons))
# red cord: two thin strands + knot (approved scheme, rebuilt deterministically)
cord_mat = bpy.data.materials.new('redcord'); cord_mat.use_nodes = True
bsdf = cord_mat.node_tree.nodes['Principled BSDF']
bsdf.inputs['Base Color'].default_value = (0.75, 0.03, 0.03, 1); bsdf.inputs['Roughness'].default_value = 0.55
cord_objs = []
for sx in (-0.055, 0.0):
    cu = bpy.data.curves.new('cord', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 0.0085; cu.bevel_resolution = 3
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(2)
    pts = [(sx, -0.655, -0.25), (sx * 1.5, -0.665, -0.185), (sx * 0.7, -0.62, -0.13)]
    for bp, co in zip(sp.bezier_points, pts):
        bp.co = co; bp.handle_left_type = bp.handle_right_type = 'AUTO'
    ob = bpy.data.objects.new('RedCordPart', cu); bpy.context.scene.collection.objects.link(ob)
    cord_objs.append(ob)
bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, radius=0.02, location=(-0.027, -0.66, -0.238))
knot = bpy.context.object; knot.scale = (1.3, 0.7, 0.8)
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
cord_objs.append(knot)
for ob in cord_objs:
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True)
    bpy.context.view_layer.objects.active = ob; bpy.ops.object.convert(target='MESH')
    ob.data.materials.append(cord_mat)
    vg = ob.vertex_groups.new(name='chest'); vg.add(list(range(len(ob.data.vertices))), 1.0, 'REPLACE')
    mod = ob.modifiers.new('Armature', 'ARMATURE'); mod.object = rig
bpy.ops.object.select_all(action='DESELECT')
for ob in cord_objs: ob.select_set(True)
bpy.context.view_layer.objects.active = cord_objs[0]; bpy.ops.object.join()
cord = bpy.context.object; cord.name = 'RedCord'
# dedupe baseline plaque verts (32 degenerate tris inherited, design unchanged)
bm = bmesh.new(); bm.from_mesh(plaque.data)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0001)
bm.to_mesh(plaque.data); bm.free()
print('PLAQUE kept verts', len(plaque.data.vertices), 'polys', len(plaque.data.polygons))
print('REDCORD verts', len(cord.data.vertices), 'polys', len(cord.data.polygons))
os.makedirs('output', exist_ok=True)
bpy.ops.export_scene.gltf(filepath='output/sheep-candidate4-a-repair.glb', export_format='GLB')
bpy.ops.wm.save_as_mainfile(filepath='output/sheep-candidate4-a-repair.blend')
print('EXPORTED output/sheep-candidate4-a-repair.glb')
# ---- renders ----
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.device = 'CPU'; sc.cycles.use_denoising = True
w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (0.80, 0.90, 0.97, 1)
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sc.collection.objects.link(sun)
sun.data.energy = 3.0; sun.rotation_euler = (math.radians(50), 0, math.radians(30))
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
def render(name, loc, tgt, res=640):
    sc.render.resolution_x = res; sc.render.resolution_y = res; cam.location = loc
    cam.rotation_euler = (mathutils.Vector(tgt) - mathutils.Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = f'visual-evidence/{name}.jpg'
    sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 92
    bpy.ops.render.render(write_still=True); print('RENDER', name, flush=True)
views = [('front', (0, -4, 0.15), (0, 0, 0.03)), ('left-front45', (-2.83, -2.83, 0.6), (0, 0, 0.03)),
         ('right-front45', (2.83, -2.83, 0.6), (0, 0, 0.03)), ('left90', (-4, -0.6, 0.2), (0, 0, 0)),
         ('right90', (4, -0.6, 0.2), (0, 0, 0)), ('back', (0, 4, 0.4), (0, 0, 0)),
         ('chin-front', (0, -2.2, -0.05), (0, -0.5, -0.18)), ('chin-left', (-1.4, -1.7, -0.05), (0, -0.5, -0.18)),
         ('chin-right', (1.4, -1.7, -0.05), (0, -0.5, -0.18)), ('chin-up', (0, -1.8, -1.3), (0, -0.45, -0.1)),
         ('chest-front', (0, -2.2, -0.3), (0, -0.55, -0.35)), ('chest-left', (-1.4, -1.7, -0.25), (0, -0.55, -0.35)),
         ('chest-right', (1.4, -1.7, -0.25), (0, -0.55, -0.35)), ('chest-side', (-2.2, -0.6, -0.3), (0, -0.5, -0.35)),
         ('plaque-front', (0, -1.7, -0.32), (-0.03, -0.6, -0.36)), ('plaque-side', (-1.5, -0.9, -0.32), (-0.03, -0.6, -0.36)),
         ('plaque-back', (0.9, 0.6, -0.3), (-0.03, -0.6, -0.36)), ('headtop', (0.8, -1.6, 2.2), (0, 0, 0.45)),
         ('body-legs', (1.6, -2.6, -0.9), (0, 0, -0.45))]
for n, l, t in views: render(n, l, t)
# hidden plaque/cord chest
plaque.hide_render = True; cord.hide_render = True
render('chest-hidden-plaque', (0, -2.2, -0.3), (0, -0.55, -0.35))
render('chin-hidden-plaque', (0, -2.2, -0.05), (0, -0.5, -0.18))
plaque.hide_render = False; cord.hide_render = False
sheep.hide_render = True
render('plaque-back-alone', (0, 0.8, -0.36), (-0.03, -0.6, -0.36))
sheep.hide_render = False
# clay
clay = bpy.data.materials.new('clay'); clay.use_nodes = True
clay.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.75, 0.75, 0.78, 1)
saved = {}
for ob in (sheep, plaque, cord):
    saved[ob.name] = [m for m in ob.data.materials]
    ob.data.materials.clear(); ob.data.materials.append(clay)
render('clay-front', (0, -4, 0.15), (0, 0, 0.03))
render('clay-chest', (0, -2.2, -0.3), (0, -0.55, -0.35))
render('clay-chin-up', (0, -1.8, -1.3), (0, -0.45, -0.1))
for ob in (sheep, plaque, cord):
    ob.data.materials.clear()
    for m in saved[ob.name]: ob.data.materials.append(m)
# wireframe overlay via freestyle-like: use wireframe modifier copy render is heavy; use viewport opengl not available headless.
# Instead export wireframe image from mesh edges projection (matplotlib-free PIL in separate script).
# animation frames
for f in (1, 8, 16, 24):
    sc.frame_set(f); render(f'anim-f{f}', (0, -4, 0.15), (0, 0, 0.03))
    render(f'anim-chest-f{f}', (0, -2.2, -0.3), (0, -0.55, -0.35))
print('ALL RENDERS DONE')
