from glb_common import summarize
import json,sys
r=summarize(sys.argv[1]);print(json.dumps({'sha256':r['sha256'],'meshes':r['meshes'],'nodes':[n['name'] for n in r['nodes']]},ensure_ascii=False,indent=1))
