from glb_common import summarize
import json,sys
r=summarize(sys.argv[1]);exp='9f1c38728481a142c911f256b931640208fb9bad28618300244d1821816d6eb8';ok=r['sha256']==exp and r['bytes']==5152652 and len(r['skins'][0]['joints'])==16 and r['animations'][0]['channels']==48
print(json.dumps({'gate':'PASS' if ok else 'FAIL','sha256':r['sha256'],'bytes':r['bytes'],'joints':len(r['skins'][0]['joints']),'channels':r['animations'][0]['channels']},indent=1));sys.exit(0 if ok else 1)
