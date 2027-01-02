import json,struct,os,glob,sys
def stats(p):
 d=open(p,'rb').read(); ln=struct.unpack('<I',d[12:16])[0]; g=json.loads(d[20:20+ln])
 tris=verts=0; attrs=set(); meshes=[]
 for m in g.get('meshes',[]):
  mt=mv=0
  for pr in m['primitives']:
   attrs.update(pr['attributes'].keys())
   idx=g['accessors'][pr['indices']]['count'] if 'indices' in pr else g['accessors'][pr['attributes']['POSITION']]['count']
   mt+=idx//3; mv+=g['accessors'][pr['attributes']['POSITION']]['count']
  meshes.append((m.get('name'),mt,mv)); tris+=mt; verts+=mv
 # bbox from POSITION accessor min/max (node transforms ignored, note)
 mins=[1e9]*3; maxs=[-1e9]*3
 for m in g.get('meshes',[]):
  for pr in m['primitives']:
   a=g['accessors'][pr['attributes']['POSITION']]
   for i in range(3): mins[i]=min(mins[i],a['min'][i]); maxs[i]=max(maxs[i],a['max'][i])
 return dict(file=os.path.basename(p),bytes=len(d),tris=tris,verts=verts,meshes=meshes,
   materials=len(g.get('materials',[])),textures=len(g.get('textures',[])),images=len(g.get('images',[])),
   attrs=sorted(attrs),bbox_min=[round(x,2) for x in mins],bbox_max=[round(x,2) for x in maxs],
   size=[round(maxs[i]-mins[i],2) for i in range(3)],
   extensions=g.get('extensionsUsed',[]))
if __name__=='__main__':
 for p in sorted(glob.glob(sys.argv[1])):
  s=stats(p); print(s['file'],s['bytes'],'tris',s['tris'],'verts',s['verts'],'mat',s['materials'],'img',s['images'],'size',s['size'],s['meshes'])
