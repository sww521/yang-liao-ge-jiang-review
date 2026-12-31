import json,struct,hashlib,sys,collections
def load(p):
 d=open(p,'rb').read(); assert d[:4]==b'glTF'
 ln=struct.unpack('<I',d[12:16])[0]; g=json.loads(d[20:20+ln]); off=20+ln
 bln=struct.unpack('<I',d[off:off+4])[0]; bin_=d[off+8:off+8+bln]
 return d,g,bin_
def acc(g,i): return g['accessors'][i]
def summarize(p):
 d,g,b=load(p); meshes=[]
 for m in g.get('meshes',[]):
  v=t=0
  for pr in m['primitives']:
   v+=acc(g,pr['attributes']['POSITION'])['count']
   t+=(acc(g,pr['indices'])['count']//3 if 'indices' in pr else acc(g,pr['attributes']['POSITION'])['count']//3)
  meshes.append({'name':m.get('name'),'vertices':v,'triangles':t,'primitives':len(m['primitives']),'materials':[pr.get('material') for pr in m['primitives']],'attributes':sorted(set(k for pr in m['primitives'] for k in pr['attributes']))})
 nodes=[{'name':n.get('name'),'mesh':n.get('mesh'),'skin':n.get('skin'),'children':n.get('children',[]),'translation':n.get('translation'),'rotation':n.get('rotation'),'scale':n.get('scale')} for n in g.get('nodes',[])]
 skins=[{'joints':[g['nodes'][j].get('name') for j in s['joints']],'skeleton':s.get('skeleton')} for s in g.get('skins',[])]
 anims=[]
 for a in g.get('animations',[]):
  anims.append({'name':a.get('name'),'channels':len(a['channels']),'samplers':len(a['samplers']),'targets':collections.Counter(c['target']['path'] for c in a['channels']),'target_nodes':sorted(set(g['nodes'][c['target']['node']].get('name') for c in a['channels']))})
 images=[]
 for im in g.get('images',[]):
  bv=g['bufferViews'][im['bufferView']]; raw=b[bv.get('byteOffset',0):bv.get('byteOffset',0)+bv['byteLength']]
  images.append({'name':im.get('name'),'mime':im.get('mimeType'),'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest()})
 return {'path':p,'bytes':len(d),'sha256':hashlib.sha256(d).hexdigest(),'asset':g.get('asset'),'scene_nodes':g['scenes'][g.get('scene',0)]['nodes'],'nodes':nodes,'meshes':meshes,'materials':[m.get('name') for m in g.get('materials',[])],'images':images,'skins':skins,'animations':anims,'accessors':len(g.get('accessors',[])),'bufferViews':len(g.get('bufferViews',[]))}
if __name__=='__main__':
 print(json.dumps([summarize(p) for p in sys.argv[1:]],ensure_ascii=False,indent=1,default=dict))
