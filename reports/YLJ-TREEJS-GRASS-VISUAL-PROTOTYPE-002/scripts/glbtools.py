import json,struct,os,glob
def read_glb(p):
 d=open(p,'rb').read(); ln=struct.unpack('<I',d[12:16])[0]
 g=json.loads(d[20:20+ln]); rest=d[20+ln:]
 # binary chunk
 bln,btype=struct.unpack('<I4s',rest[:8]); bin_data=rest[8:8+bln]
 return g,bin_data
def write_glb(p,g,bin_data):
 js=json.dumps(g,separators=(',',':')).encode(); js+=b' '*((4-len(js)%4)%4)
 bd=bin_data+b'\x00'*((4-len(bin_data)%4)%4)
 total=12+8+len(js)+8+len(bd)
 with open(p,'wb') as f:
  f.write(struct.pack('<III',0x46546C67,2,total))
  f.write(struct.pack('<I4s',len(js),b'JSON')); f.write(js)
  f.write(struct.pack('<I4s',len(bd),b'BIN\x00')); f.write(bd)
def accessor_data(g,bin_data,idx):
 a=g['accessors'][idx]; bv=g['bufferViews'][a['bufferView']]
 off=bv.get('byteOffset',0)+a.get('byteOffset',0)
 comp={5126:('f',4),5123:('H',2),5125:('I',4),5121:('B',1)}[a['componentType']]
 ncomp={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
 stride=bv.get('byteStride',comp[1]*ncomp)
 out=[]
 for i in range(a['count']):
  vals=struct.unpack_from('<'+comp[0]*ncomp,bin_data,off+i*stride)
  out.append(vals)
 return out
def strip_custom(src,dst,wind_to_uv1=False):
 g,bin_data=read_glb(src)
 # optionally build TEXCOORD_1 from _WIND (y,z) + append buffer
 new_bin=bytearray(bin_data)
 for m in g.get('meshes',[]):
  for pr in m['primitives']:
   attrs=pr['attributes']
   if wind_to_uv1 and '_WIND' in attrs:
    wind=accessor_data(g,bin_data,attrs['_WIND'])
    rnd=accessor_data(g,bin_data,attrs['_WIND_RANDOM']) if '_WIND_RANDOM' in attrs else [(0.5,)]*len(wind)
    # pack uv1=(branch,flutter) uv2=(trunk,random) as two vec2 accessors
    for key,vals in [('TEXCOORD_1',[(w[1],w[2]) for w in wind]),('TEXCOORD_2',[(w[0],r[0]) for w,r in zip(wind,rnd)])]:
     raw=b''.join(struct.pack('<ff',*v) for v in vals)
     while len(new_bin)%4: new_bin.append(0)
     off=len(new_bin); new_bin+=raw
     g['bufferViews'].append({'buffer':0,'byteOffset':off,'byteLength':len(raw)})
     g['accessors'].append({'bufferView':len(g['bufferViews'])-1,'componentType':5126,'count':len(vals),'type':'VEC2',
       'min':[min(v[0] for v in vals),min(v[1] for v in vals)],'max':[max(v[0] for v in vals),max(v[1] for v in vals)]})
     attrs[key]=len(g['accessors'])-1
   for k in list(attrs.keys()):
    if k.startswith('_'): del attrs[k]
 if g.get('buffers'): g['buffers'][0]['byteLength']=len(new_bin)
 write_glb(dst,g,bytes(new_bin))
 return dst
if __name__=='__main__':
 import sys
 root=os.path.expanduser('~/workspace/yang-treejs-grass-002/stage/reports/YLJ-TREEJS-GRASS-VISUAL-PROTOTYPE-002/glb')
 os.makedirs(os.path.join(root,'stripped'),exist_ok=True)
 for p in sorted(glob.glob(os.path.join(root,'*.glb'))):
  name=os.path.basename(p)
  strip_custom(p,os.path.join(root,'stripped',name),wind_to_uv1=('wind' in name))
  print('stripped',name)
