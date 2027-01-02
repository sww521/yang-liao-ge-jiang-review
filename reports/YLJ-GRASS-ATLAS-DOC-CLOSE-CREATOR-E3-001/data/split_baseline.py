import struct,json,os,copy
SRC=os.path.expanduser('~/workspace/yang-treejs-grass-002/stage/reports/YLJ-TREEJS-GRASS-VISUAL-PROTOTYPE-002/grass/grass-meadow.glb')
OUT=os.path.expanduser('~/workspace/yang-grass-e3-001/stage/reports/YLJ-GRASS-ATLAS-DOC-CLOSE-CREATOR-E3-001/data/grass-baseline-258.glb')
d=open(SRC,'rb').read(); ln=struct.unpack('<I',d[12:16])[0]; g=json.loads(d[20:20+ln])
off=20+ln; bln=struct.unpack('<I',d[off:off+4])[0]; buf=d[off+8:off+8+bln]
prim=g['meshes'][0]['primitives'][0]
def acc(i):
 a=g['accessors'][i]; bv=g['bufferViews'][a['bufferView']]
 return a,bv,buf[bv.get('byteOffset',0)+a.get('byteOffset',0):]
# assume non-indexed? check
print('indices' in prim, {k:g['accessors'][v]['count'] for k,v in prim['attributes'].items()})
attrs=prim['attributes']
# build per-clump: 8 verts each sequential
newbuf=bytearray(); views=[]; accs=[]; meshes=[]; nodes=[]
def add_view(data,target=None):
 views.append({'buffer':0,'byteOffset':len(newbuf),'byteLength':len(data),**({'target':target} if target else {})})
 newbuf.extend(data); 
 while len(newbuf)%4: newbuf.append(0)
 return len(views)-1
comp={5126:('f',4),5123:('H',2),5125:('I',4)}
for c in range(258):
 na={}
 for name,ai in attrs.items():
  a,bv,raw=acc(ai); ncomp={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
  stride=bv.get('byteStride',comp[a['componentType']][1]*ncomp)
  chunk=b''.join(raw[(c*8+i)*stride:(c*8+i)*stride+comp[a['componentType']][1]*ncomp] for i in range(8))
  vi=add_view(chunk,34962)
  na[name]=len(accs); accs.append({'bufferView':vi,'componentType':a['componentType'],'count':8,'type':a['type'],
    **({'min':a['min'],'max':a['max']} if name=='POSITION' else {})})
 ia=g['accessors'][prim['indices']]; ibv=g['bufferViews'][ia['bufferView']]
 iraw=buf[ibv.get('byteOffset',0)+ia.get('byteOffset',0):]
 fmt='H' if ia['componentType']==5123 else 'I'; sz=2 if fmt=='H' else 4
 idx=[struct.unpack_from('<'+fmt,iraw,(c*12+i)*sz)[0]-c*8 for i in range(12)]
 idata=b''.join(struct.pack('<H',x) for x in idx); ivi=add_view(idata,34963)
 accs.append({'bufferView':ivi,'componentType':5123,'count':12,'type':'SCALAR'}); ii=len(accs)-1
 meshes.append({'name':f'clump-{c:03d}','primitives':[{'attributes':na,'indices':ii,'material':prim.get('material',0),'mode':4}]})
 nodes.append({'name':f'clump-{c:03d}','mesh':c})
# copy images/materials/samplers/textures buffers: append original image bufferViews
img_views={}
for im in g.get('images',[]):
 bv=g['bufferViews'][im['bufferView']]; data=buf[bv.get('byteOffset',0):bv.get('byteOffset',0)+bv['byteLength']]
 img_views[im['bufferView']]=add_view(data)
ng={'asset':{'version':'2.0','generator':'grass-e3 split baseline'},'scene':0,'scenes':[{'nodes':list(range(258))}],
 'nodes':nodes,'meshes':meshes,'accessors':accs,'bufferViews':views,'buffers':[{'byteLength':len(newbuf)}],
 'materials':g.get('materials',[]),'textures':g.get('textures',[]),'samplers':g.get('samplers',[]),
 'images':[{**im,'bufferView':img_views[im['bufferView']]} for im in g.get('images',[])]}
js=json.dumps(ng).encode(); js+=b' '*(4-len(js)%4)
out=b'glTF'+struct.pack('<II',2,12+8+len(js)+8+len(newbuf))+struct.pack('<I',len(js))+b'JSON'+js+struct.pack('<I',len(newbuf))+b'BIN\x00'+bytes(newbuf)
open(OUT,'wb').write(out); print(OUT,len(out),'meshes',len(meshes))
