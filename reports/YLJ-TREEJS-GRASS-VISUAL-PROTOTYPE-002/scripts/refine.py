import bpy, os, math, random, json
from mathutils import Vector
ROOT=os.path.expanduser('~/workspace/yang-treejs-grass-002/stage/reports/YLJ-TREEJS-GRASS-VISUAL-PROTOTYPE-002')
TEX=os.path.expanduser('~/workspace/tools/treejs-test/node_modules/@casmo/tree.js/dist/textures/painterly')
def clear():
    bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()
def setup(res=(768,768),cam=(8.5,-10,5.6),target=(0,0,2.9)):
    scene=bpy.context.scene; scene.render.engine='CYCLES'; scene.cycles.samples=8; scene.cycles.use_denoising=True; scene.cycles.device='CPU'
    scene.render.resolution_x,scene.render.resolution_y=res; scene.render.resolution_percentage=100
    scene.view_settings.view_transform='Standard'; scene.view_settings.exposure=0.1
    world=bpy.data.worlds['World']; world.use_nodes=True
    bg=world.node_tree.nodes['Background']; bg.inputs[0].default_value=(0.60,0.81,0.96,1); bg.inputs[1].default_value=0.9
    for name,energy,color,rot in [('Sun',3.4,(1,0.92,0.78),(52,12,35)),('Fill',0.75,(0.75,0.85,1),(70,0,-120))]:
        ld=bpy.data.lights.new(name,'SUN'); ld.energy=energy; ld.color=color; ld.angle=0.7
        lo=bpy.data.objects.new(name,ld); scene.collection.objects.link(lo); lo.rotation_euler=tuple(math.radians(a) for a in rot)
    cd=bpy.data.cameras.new('Cam'); cd.lens=42; co=bpy.data.objects.new('Cam',cd); scene.collection.objects.link(co); scene.camera=co
    co.location=cam; co.rotation_euler=(Vector(target)-Vector(cam)).to_track_quat('-Z','Y').to_euler()
    return scene,co
def ground(radius=8,color=(0.34,0.60,0.27)):
    bpy.ops.mesh.primitive_circle_add(vertices=64,radius=radius,fill_type='NGON',location=(0,0,0))
    g=bpy.context.object; g.name='Ground'
    m=bpy.data.materials.new('GroundMat'); m.use_nodes=True
    m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=color+(1,)
    m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=1
    g.data.materials.append(m); return g
def refbox(x=3.4):
    bpy.ops.mesh.primitive_cube_add(size=1,location=(x,0,0.575)); b=bpy.context.object; b.dimensions=(0.8,0.8,1.15)
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    m=bpy.data.materials.new('RefMat'); m.use_nodes=True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(0.96,0.94,0.89,1)
    b.data.materials.append(m)
def import_candidate(glb,scale_to,loc=(0,0,0),leaf_tex='bright-spray-lobed.png',bark_tex='bark-furrowed.png',brighten=1.38):
    before=set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT,'glb','stripped',glb))
    objs=[o for o in bpy.data.objects if o not in before]
    mins=[1e9]*3; maxs=[-1e9]*3
    for o in objs:
        if o.type=='MESH':
            for c in o.bound_box:
                w=o.matrix_world@Vector(c)
                for i in range(3): mins[i]=min(mins[i],w[i]); maxs[i]=max(maxs[i],w[i])
    h=maxs[2]-mins[2]; s=scale_to/h; cx=(mins[0]+maxs[0])/2; cy=(mins[1]+maxs[1])/2
    print('CAND',glb,'h',h,'scale',s,'center',cx,cy,'uvlayers',[ (o.name,[u.name for u in o.data.uv_layers]) for o in objs if o.type=='MESH'])
    for o in objs:
        if o.parent is None:
            o.scale=(o.scale[0]*s,o.scale[1]*s,o.scale[2]*s)
            o.location=(loc[0]-cx*s+o.location[0]*s, loc[1]-cy*s+o.location[1]*s, loc[2]-mins[2]*s+o.location[2]*s)
    # materials: attach painterly textures (lost in Node export), brighten vertex colors
    for o in objs:
        if o.type!='MESH': continue
        is_leaf='leaves' in o.name.lower()
        # lift vertex colors
        if o.data.color_attributes:
            ca=o.data.color_attributes.active_color
            if ca:
                for item in ca.data:
                    c=item.color; item.color=(min(1,(c[0]**0.60)*brighten),min(1,(c[1]**0.60)*brighten),min(1,(c[2]**0.60)*brighten),c[3])
        for slot in o.material_slots:
            mat=slot.material
            if not mat: continue
            mat.use_nodes=True; nt=mat.node_tree; bs=nt.nodes.get('Principled BSDF')
            if not bs: continue
            bs.inputs['Roughness'].default_value=0.95; bs.inputs['Metallic'].default_value=0
            # find vertex color node or create
            vc=None
            for n in nt.nodes:
                if n.type=='VERTEX_COLOR': vc=n
            texpath=os.path.join(ROOT,'grass',leaf_tex) if (is_leaf and leaf_tex.startswith('bright-')) else os.path.join(TEX, leaf_tex if is_leaf else bark_tex)
            img=bpy.data.images.load(texpath)
            tex=nt.nodes.new('ShaderNodeTexImage'); tex.image=img; tex.interpolation='Linear'
            if is_leaf:
                # base = spray brightness * vertex color, alpha clip
                mix=nt.nodes.new('ShaderNodeMixRGB'); mix.blend_type='MULTIPLY'; mix.inputs['Fac'].default_value=1
                nt.links.new(tex.outputs['Color'],mix.inputs['Color1'])
                if vc: nt.links.new(vc.outputs['Color'],mix.inputs['Color2'])
                else: mix.inputs['Color2'].default_value=(0.35,0.62,0.28,1)
                nt.links.new(mix.outputs['Color'],bs.inputs['Base Color'])
                nt.links.new(tex.outputs['Alpha'],bs.inputs['Alpha'])
                mat.surface_render_method='DITHERED' if hasattr(mat,'surface_render_method') else mat.surface_render_method
                try: mat.blend_method='CLIP'
                except Exception: pass
                try: mat.alpha_threshold=0.42
                except Exception: pass
                mat.use_transparency_overlap=False
            else:
                mix=nt.nodes.new('ShaderNodeMixRGB'); mix.blend_type='MULTIPLY'; mix.inputs['Fac'].default_value=0.85
                nt.links.new(tex.outputs['Color'],mix.inputs['Color1'])
                mix.inputs['Color2'].default_value=(0.72,0.55,0.40,1)
                nt.links.new(mix.outputs['Color'],bs.inputs['Base Color'])
    return objs
def render_to(scene,name):
    scene.render.filepath=os.path.join(ROOT,'images',name+'.png'); bpy.ops.render.render(write_still=True); print('RENDERED',name)

# --- candidate finals: export + blend + angles ---
for label,glb,height,leaf,bark in [
    ('oak-final','oak-refined-l32-wind.glb',5.2,'bright-spray-lobed.png','bark-furrowed.png'),
    ('spruce-final','spruce-refined-wind.glb',6.0,'bright-spray-needle.png','bark-fibrous.png')]:
    clear(); scene,co=setup(); ground(); refbox()
    objs=import_candidate(glb,height,leaf_tex=leaf,bark_tex=bark)
    # export only tree objs (hide ground/ref by selection)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0] if objs else None
    bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT,'glb',label+'.glb'),export_format='GLB',use_selection=True,export_yup=True,export_apply=True,export_animations=False)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'blender',label+'.blend'))
    for view,cam,target in [('front',(0,-13,3.2),(0,0,2.7)),('side',(13,0,3.2),(0,0,2.7)),('threequarter',(8.5,-10,5.6),(0,0,2.9)),('game',(8,-9.5,9.5),(0,0,2.0)),('far',(14,-17,11),(0,0,1.8)),('close',(4,-5.5,4.4),(0,0,3.4))]:
        co.location=cam; co.rotation_euler=(Vector(target)-Vector(cam)).to_track_quat('-Z','Y').to_euler()
        render_to(scene,f'{label}-{view}')
print('REFINE DONE')
