from glb_common import summarize
import json,sys
r=summarize(sys.argv[1]);print(json.dumps({'sha256':r['sha256'],'skins':r['skins'],'joint_attributes':[m['attributes'] for m in r['meshes']]},ensure_ascii=False,indent=1))
