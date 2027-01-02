import bpy, os, math, random, json
from mathutils import Vector
exec(open(os.path.expanduser('~/workspace/yang-treejs-grass-002/refine.py')).read().split("# --- candidate finals")[0])
# grass clump cards from atlas, merged one mesh, one material
zones=json.load(open(os.path.join(ROOT,'grass','grass-atlas-zones.json')))
def card_mesh(name,placements):
    # placements: (zone,x,y,scale,rot)
    verts=[]; faces=[]; uvs=[]
    for zone,x,y,s,rot in placements:
        z=zones[zone]; u0,v0,u1,v1=z['u0'],z['v0'],z['u1'],z['v1']
        # image v top-down -> blender uv bottom-up
        bu0,bv1=u0,1-v0; bu1,bv0=u1,1-v1
        w=0.85*s; h=0.85*s
        for ang in (rot,rot+math.pi/2):
            dx,dy=math.cos(ang)*w/2,math.sin(ang)*w/2
            base=len(verts)
            verts += [(x-dx,y-dy,0),(x+dx,y+dy,0),(x+dx,y+dy,h),(x-dx,y-dy,h)]
            faces.append((base,base+1,base+2,base+3))
            uvs += [(bu0,bv0),(bu1,bv0),(bu1,bv1),(bu0,bv1)]
    me=bpy.data.meshes.new(name); me.from_pydata(verts,[],faces); me.update()
    uv=me.uv_layers.new(name='UVMap')
    for loop in me.loops: uv.data[loop.index].uv=uvs[loop.vertex_index]
    ob=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(ob)
    mat=bpy.data.materials.new('GrassAtlasMat'); mat.use_nodes=True
    nt=mat.node_tree; bs=nt.nodes['Principled BSDF']; bs.inputs['Roughness'].default_value=1
    img=bpy.data.images.load(os.path.join(ROOT,'grass','grass-atlas.png'))
    tex=nt.nodes.new('ShaderNodeTexImage'); tex.image=img
    nt.links.new(tex.outputs['Color'],bs.inputs['Base Color']); nt.links.new(tex.outputs['Alpha'],bs.inputs['Alpha'])
    try: mat.blend_method='CLIP'; mat.alpha_threshold=0.45
    except Exception: pass
    me.materials.append(mat)
    return ob
def ground_textured(radius=9):
    bpy.ops.mesh.primitive_circle_add(vertices=64,radius=radius,fill_type='NGON',location=(0,0,0))
    g=bpy.context.object; g.name='Ground'
    # uv map disc to ground_patch zone
    z=zones['ground_patch']; me=g.data; uv=me.uv_layers.active or me.uv_layers.new(name='UVMap')
    for loop in me.loops:
        v=me.vertices[loop.vertex_index].co
        uv.data[loop.index].uv=(z['u0']+(v.x/radius*0.5+0.5)*(z['u1']-z['u0']), (1-z['v1'])+(v.y/radius*0.5+0.5)*(z['v1']-z['v0']))
    mat=bpy.data.materials.new('GroundAtlasMat'); mat.use_nodes=True; nt=mat.node_tree; bs=nt.nodes['Principled BSDF']
    img=bpy.data.images.load(os.path.join(ROOT,'grass','grass-atlas.png')); tex=nt.nodes.new('ShaderNodeTexImage'); tex.image=img
    nt.links.new(tex.outputs['Color'],bs.inputs['Base Color']); bs.inputs['Roughness'].default_value=1
    me.materials.append(mat); return g

rng=random.Random(42)
# single clump showcase
clear(); scene,co=setup(res=(768,512),cam=(0,-4.2,1.6),target=(0,0,0.45)); ground_textured(3)
placements=[]
for i,zone in enumerate(['grass_short','grass_medium','grass_long','flowers','leaves','combo_a','combo_b','clover','fern']):
    placements.append((zone,-2.4+i*0.6,0,1.0,0.3))
card_mesh('GrassShowcase',placements); render_to(scene,'grass-single-clumps')
# combined meadow + trees game view
clear(); scene,co=setup(res=(1024,576),cam=(10,-12,10),target=(0,0,1.6)); ground_textured(10)
import_candidate('oak-refined-l32-wind.glb',5.2,loc=(-2.6,1.2,0),leaf_tex='bright-spray-lobed.png',bark_tex='bark-furrowed.png')
import_candidate('spruce-refined-wind.glb',6.0,loc=(3.4,2.0,0),leaf_tex='bright-spray-needle.png',bark_tex='bark-fibrous.png')
refbox(0.6)
zone_names=['grass_short','grass_medium','grass_long','grass_short2','grass_medium2','combo_a','combo_b','flowers','clover','fern','leaves']
placements=[]
for i in range(260):
    a=rng.uniform(0,math.tau); r=9.2*math.sqrt(rng.random()); x,y=math.cos(a)*r,math.sin(a)*r
    if abs(x-0.6)<0.9 and abs(y)<0.9: continue
    zone=rng.choices(zone_names,weights=[16,16,8,14,14,9,7,5,5,3,3])[0]
    placements.append((zone,x,y,rng.uniform(0.55,1.25),rng.uniform(0,math.pi)))
grass=card_mesh('GrassMeadow',placements)
print('GRASS placements',len(placements),'verts',len(grass.data.vertices),'faces',len(grass.data.polygons))
render_to(scene,'grass-meadow-game')
co.location=(4.5,-6,3.2); co.rotation_euler=(Vector((0,0,0.7))-Vector((4.5,-6,3.2))).to_track_quat('-Z','Y').to_euler()
render_to(scene,'grass-meadow-close')
# export combined meadow+trees+ground for Creator isolation pack
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT,'grass','meadow-combined.glb'),export_format='GLB',use_selection=True,export_yup=True,export_apply=True,export_animations=False)
# export grass meadow GLB (merged, one material, atlas embedded)
bpy.ops.object.select_all(action='DESELECT'); grass.select_set(True); bpy.context.view_layer.objects.active=grass
bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT,'grass','grass-meadow.glb'),export_format='GLB',use_selection=True,export_yup=True,export_apply=True,export_animations=False)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'blender','grass-meadow.blend'))
print('GRASS DONE')
