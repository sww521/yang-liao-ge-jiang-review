import bpy, math, mathutils, bmesh, sys
argv = sys.argv[sys.argv.index('--')+1:]
VARIANT = argv[0]  # plaque | ingot
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='assets/work-refine/sheep-candidate4-refine-v13.glb')
sc = bpy.context.scene
rig = [o for o in bpy.data.objects if o.type=='ARMATURE'][0]
sheep = [o for o in bpy.data.objects if o.type=='MESH'][0]
# delete bell verts (front chest box, Blender coords front=-Y up=Z)
# hide bell: shrink its verts into chest interior (no hole)
import mathutils as mu
center = mu.Vector((-0.03, -0.38, -0.38)); n=0
for v in sheep.data.vertices:
    if -0.22 < v.co.x < 0.16 and v.co.y < -0.47 and -0.60 < v.co.z < -0.16:
        v.co = center + (v.co - center) * 0.18; n += 1
print('BELL VERTS HIDDEN', n)

def mat(name, color, metallic=0.0, rough=0.55, tex=None):
    m = bpy.data.materials.new(name); m.use_nodes = True
    bsdf = m.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = (*color, 1)
    bsdf.inputs['Metallic'].default_value = metallic
    bsdf.inputs['Roughness'].default_value = rough
    if tex:
        t = m.node_tree.nodes.new('ShaderNodeTexImage')
        t.image = bpy.data.images.load(tex)
        m.node_tree.links.new(t.outputs['Color'], bsdf.inputs['Base Color'])
    return m

def finish(obj, material):
    obj.data.materials.append(material)
    vg = obj.vertex_groups.new(name='chest')
    vg.add(list(range(len(obj.data.vertices))), 1.0, 'REPLACE')
    mod = obj.modifiers.new('Armature', 'ARMATURE'); mod.object = rig
    return obj

RED = mat('redcord', (0.5, 0.02, 0.02), rough=0.6)
if VARIANT == 'plaque':
    bpy.ops.mesh.primitive_cube_add(location=(-0.03, -0.63, -0.35))
    p = bpy.context.object; p.name = 'Plaque'
    p.dimensions = (0.19, 0.035, 0.24)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bev = p.modifiers.new('bev', 'BEVEL'); bev.width = 0.02; bev.segments = 3
    bpy.context.view_layer.objects.active = p
    bpy.ops.object.modifier_apply(modifier='bev')
    # front face (-Y normal) gets full plaque texture, others wood edge color area
    uv = p.data.uv_layers.active or p.data.uv_layers.new(name='UVMap')
    for poly in p.data.polygons:
        front = poly.normal.y < -0.7
        xs = [p.data.vertices[i].co.x for i in poly.vertices]
        zs = [p.data.vertices[i].co.z for i in poly.vertices]
        for li in poly.loop_indices:
            v = p.data.vertices[p.data.loops[li].vertex_index].co
            if front:
                uv.data[li].uv = ((v.x-min(xs))/max(1e-6,(max(xs)-min(xs))),
                                  (v.z-min(zs))/max(1e-6,(max(zs)-min(zs))))
            else:
                uv.data[li].uv = (0.02, 0.02)
    finish(p, mat('wood', (0.77, 0.54, 0.33), rough=0.7, tex='/tmp/plaque.png'))
    bpy.ops.mesh.primitive_torus_add(location=(-0.03, -0.63, -0.17),
        major_radius=0.055, minor_radius=0.011, rotation=(math.radians(90), 0, 0))
    finish(bpy.context.object, RED)
else:
    GOLD = mat('gold', (1.0, 0.72, 0.06), metallic=0.85, rough=0.28)
    bpy.ops.mesh.primitive_uv_sphere_add(location=(-0.03, -0.66, -0.42), segments=32, ring_count=16)
    g = bpy.context.object; g.name = 'Ingot'; g.dimensions = (0.34, 0.20, 0.22)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    finish(g, GOLD)
    bpy.ops.mesh.primitive_uv_sphere_add(location=(-0.03, -0.66, -0.325), segments=24, ring_count=12)
    g2 = bpy.context.object; g2.dimensions = (0.17, 0.12, 0.10)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    finish(g2, GOLD)
    bpy.ops.mesh.primitive_torus_add(location=(-0.03, -0.63, -0.20),
        major_radius=0.07, minor_radius=0.022, rotation=(math.radians(90), 0, 0))
    finish(bpy.context.object, RED)
    for dx in (-0.05, 0.05):
        bpy.ops.mesh.primitive_cone_add(location=(-0.03+dx, -0.64, -0.56), radius1=0.035, radius2=0.012, depth=0.14)
        finish(bpy.context.object, RED)

# render front + oblique
sc.render.engine = 'CYCLES'; sc.cycles.samples = 20; sc.cycles.device = 'CPU'
sc.cycles.use_denoising = True
w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (0.80, 0.90, 0.97, 1)
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
sc.collection.objects.link(sun); sun.data.energy = 3.0
sun.rotation_euler = (math.radians(50), 0, math.radians(30))
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
sc.collection.objects.link(cam); sc.camera = cam
for name, loc in [('front', (0, -4, 0.15)), ('oblique', (2.6, -2.88, 1.68)), ('chest', (0.7, -1.9, -0.05))]:
    sc.render.resolution_x = 640; sc.render.resolution_y = 640
    cam.location = loc
    tgt = (0, -0.55, -0.25) if name == 'chest' else (0, 0, 0.03)
    cam.rotation_euler = (mathutils.Vector(tgt)-mathutils.Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = f'visual/after/pendant-{VARIANT}-{name}.jpg'
    sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 90
    bpy.ops.render.render(write_still=True); print('RENDER', name, flush=True)
bpy.ops.export_scene.gltf(filepath=f'assets/work-refine/sheep-candidate4-{VARIANT}.glb', export_format='GLB')
print('EXPORTED', VARIANT)
