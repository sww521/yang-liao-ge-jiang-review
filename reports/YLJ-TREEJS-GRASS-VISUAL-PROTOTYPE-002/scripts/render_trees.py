import bpy, os, sys, math
from mathutils import Vector
ROOT=os.path.expanduser('~/workspace/yang-treejs-grass-002/stage/reports/YLJ-TREEJS-GRASS-VISUAL-PROTOTYPE-002')
GLB=os.path.join(ROOT,'glb','stripped'); IMG=os.path.join(ROOT,'images')
os.makedirs(IMG,exist_ok=True)
def clear():
    bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()
    for d in (bpy.data.meshes,bpy.data.materials,bpy.data.cameras,bpy.data.lights):
        pass
def setup(cam_loc, target, ortho=None):
    scene=bpy.context.scene
    scene.render.engine='CYCLES'
    scene.cycles.samples=12; scene.cycles.use_denoising=False; scene.cycles.device='CPU'
    scene.render.resolution_x=512; scene.render.resolution_y=512
    scene.render.resolution_percentage=100
    scene.view_settings.view_transform='Standard'; scene.view_settings.look='None'; scene.view_settings.exposure=0.15; scene.view_settings.gamma=1.0
    world=bpy.data.worlds['World']; world.use_nodes=True
    bg=world.node_tree.nodes['Background']; bg.inputs[0].default_value=(0.62,0.82,0.96,1); bg.inputs[1].default_value=0.85
    # sun
    ld=bpy.data.lights.new('Sun','SUN'); ld.energy=3.2; ld.color=(1,0.92,0.78); ld.angle=0.6
    lo=bpy.data.objects.new('Sun',ld); scene.collection.objects.link(lo); lo.rotation_euler=(math.radians(52),math.radians(12),math.radians(35))
    # fill
    ld2=bpy.data.lights.new('Fill','SUN'); ld2.energy=0.7; ld2.color=(0.75,0.85,1)
    lo2=bpy.data.objects.new('Fill',ld2); scene.collection.objects.link(lo2); lo2.rotation_euler=(math.radians(70),0,math.radians(-120))
    # ground disc
    bpy.ops.mesh.primitive_circle_add(vertices=48,radius=7,fill_type='NGON',location=(0,0,0))
    g=bpy.context.object; g.name='Ground'
    m=bpy.data.materials.new('GroundMat'); m.use_nodes=True
    bs=m.node_tree.nodes['Principled BSDF']; bs.inputs['Base Color'].default_value=(0.32,0.58,0.26,1); bs.inputs['Roughness'].default_value=1
    g.data.materials.append(m)
    # sheep scale reference 1.15m box
    bpy.ops.mesh.primitive_cube_add(size=1,location=(3.2,0,0.575))
    b=bpy.context.object; b.dimensions=(0.8,0.8,1.15); bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    m2=bpy.data.materials.new('RefMat'); m2.use_nodes=True
    m2.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(0.95,0.93,0.88,1)
    b.data.materials.append(m2)
    cd=bpy.data.cameras.new('Cam'); cd.lens=42
    if ortho: cd.type='ORTHO'; cd.ortho_scale=ortho
    co=bpy.data.objects.new('Cam',cd); scene.collection.objects.link(co); scene.camera=co
    co.location=cam_loc
    d=Vector(target)-Vector(cam_loc); co.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
    return scene
def import_glb(name, scale_to=None, loc=(0,0,0)):
    before=set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(GLB,name+'.glb'))
    objs=[o for o in bpy.data.objects if o not in before]
    # bbox
    mins=[1e9]*3; maxs=[-1e9]*3
    for o in objs:
        if o.type=='MESH':
            for c in o.bound_box:
                w=o.matrix_world @ Vector(c)
                for i in range(3): mins[i]=min(mins[i],w[i]); maxs[i]=max(maxs[i],w[i])
    h=maxs[2]-mins[2]
    print('IMPORT',name,'bbox',mins,maxs,'h',h)
    if scale_to and h>0:
        s=scale_to/h
        for o in objs:
            if o.parent is None:
                o.scale=(o.scale[0]*s,o.scale[1]*s,o.scale[2]*s)
                o.location=(loc[0]+o.location[0]*s, loc[1]+o.location[1]*s, loc[2]-mins[2]*s+o.location[2]*s)
    return objs, (mins,maxs)
def render(name, glb, cam=(8.5,-10,5.6), target=(0,0,2.9), scale_to=6.0):
    clear(); scene=setup(cam,target)
    import_glb(glb,scale_to=scale_to)
    scene.render.filepath=os.path.join(IMG,name+'.png')
    bpy.ops.render.render(write_still=True)
    print('RENDERED',name)
jobs=[
 ('style-low-poly','oak-low-poly'),('style-stylized','oak-stylized'),('style-realistic','oak-realistic'),
 ('style-painterly','oak-painterly'),('style-enchanted','oak-enchanted'),('style-stylized-painterly','oak-stylized-painterly'),
]
for n,g in jobs: render(n,g)
for sp in ['oak','birch','spruce']:
    for seed in [3,7,11]: render(f'{sp}-painterly-seed{seed}',f'{sp}-painterly-seed{seed}')
    render(f'{sp}-stylized-seed7',f'{sp}-stylized-seed7')
for n,g in [('oak-refined-l24','oak-refined-l24-wind'),('oak-refined-l32','oak-refined-l32-wind'),('oak-refined-l40','oak-refined-l40-wind'),('spruce-refined','spruce-refined-wind')]:
    render(n,g)
# candidate multi-angle (game oblique = cam high)
for label,glb in [('oak-candidate','oak-refined-l32-wind'),('spruce-candidate','spruce-refined-wind')]:
    render(label+'-front',glb,cam=(0,-16,3.4),target=(0,0,3.0))
    render(label+'-side',glb,cam=(16,0,3.4),target=(0,0,3.0))
    render(label+'-threequarter',glb,cam=(8.5,-10,5.6),target=(0,0,2.9))
    render(label+'-game',glb,cam=(9,-11,11),target=(0,0,2.2))
    render(label+'-far',glb,cam=(16,-20,13),target=(0,0,2.0))
    render(label+'-close',glb,cam=(4.5,-6,4.6),target=(0,0,3.6))
print('ALL DONE')
