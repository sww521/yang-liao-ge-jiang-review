from glb_common import summarize
import json,sys
print(json.dumps([summarize(p) for p in sys.argv[1:]],ensure_ascii=False,indent=1,default=dict))
