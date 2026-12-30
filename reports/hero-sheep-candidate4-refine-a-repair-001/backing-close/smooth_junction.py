import bpy,bmesh,math
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='output/sheep-candidate4-a-repair.glb')
sheep=bpy.data.objects['HunyuanTrioSheep']
# backing surface behind spikes
verts=[];faces=[];NX,NZ=17,13
for iz in range(NZ):
    for ix in range(NX):
        x=-0.26+0.48*ix/(NX-1); z=-0.40+0.24*iz/(NZ-1)
        y=-0.42-0.05*math.sin(math.pi*ix/(NX-1))*math.sin(math.pi*iz/(NZ-1))
        verts.append((x,y,z))
for iz in range(NZ-1):
    for ix in range(NX-1):
        a=iz*NX+ix;faces.append((a,a+1,a+NX+1,a+NX))
me=bpy.data.meshes.new('backing');me.from_pydata(verts,[],faces);me.update()
back=bpy.data.objects.new('Backing',me);bpy.context.collection.objects.link(back)
back.data.materials.append(sheep.data.materials[0])
uvl=back.data.uv_layers.new(name='UVMap')
for poly in back.data.polygons:
    poly.use_smooth=True
    for li in poly.loop_indices:
        co=back.data.vertices[back.data.loops[li].vertex_index].co
        uvl.data[li].uv=(0.125+co.x*0.18,0.50+(co.z+0.38)*0.18)
vg=back.vertex_groups.new(name='chest');vg.add(list(range(len(verts))),1.0,'REPLACE')
bpy.context.view_layer.objects.active=sheep
for o in bpy.data.objects: o.select_set(False)
sheep.select_set(True);back.select_set(True)
bpy.ops.object.join()
bm=bmesh.new();bm.from_mesh(sheep.data)
res=bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=0.015)
print('WELDED done')
deg=[f for f in bm.faces if f.calc_area()<1e-10]
if deg: bmesh.ops.delete(bm,geom=deg,context='FACES')
bm.to_mesh(sheep.data);bm.free()
bpy.ops.export_scene.gltf(filepath='output/sheep-visual-close.glb',export_format='GLB')
print('EXPORTED')
