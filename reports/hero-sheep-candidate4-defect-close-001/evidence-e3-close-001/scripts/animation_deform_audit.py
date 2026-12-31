from glb_common import summarize
import json,sys
r=summarize(sys.argv[1]);print(json.dumps({'sha256':r['sha256'],'animations':r['animations']},ensure_ascii=False,indent=1,default=dict))
