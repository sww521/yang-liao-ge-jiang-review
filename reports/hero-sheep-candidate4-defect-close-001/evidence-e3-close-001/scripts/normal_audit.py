from glb_common import summarize
import json,sys
r=summarize(sys.argv[1]);print(json.dumps({'sha256':r['sha256'],'normal_attributes':[('NORMAL' in m['attributes']) for m in r['meshes']],'materials':r['materials']},ensure_ascii=False,indent=1))
