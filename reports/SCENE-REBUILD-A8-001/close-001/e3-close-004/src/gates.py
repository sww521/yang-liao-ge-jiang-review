#!/usr/bin/env python3
import hashlib,json,os,sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def fail(msg): print("FAIL",msg); return 1
def main():
    cmd=sys.argv[1]
    if cmd=="deps":
        need=["src/route_data.json","src/textures/wood.png","src/textures/crate.png","src/textures/waterfall.png",
              "props/bell.glb","props/sluice.glb","props/goose.glb"]
        for p in need:
            if not os.path.exists(os.path.join(ROOT,p)): return fail("missing "+p)
        print("PASS deps"); return 0
    if cmd=="creator":
        need=["creator/assets/scene/scene-a8-opt.glb","creator/assets/sheep/sheep-candidate4-final.glb",
              "creator/assets/scripts/SceneTour.ts","creator/package.json"]
        for p in need:
            if not os.path.exists(os.path.join(ROOT,p)): return fail("missing "+p)
        print("PASS creator"); return 0
    if cmd=="hash":
        path,expected=sys.argv[2],sys.argv[3]
        if not os.path.exists(path): return fail("missing file")
        h=hashlib.sha256(open(path,'rb').read()).hexdigest()
        if h!=expected: return fail(f"hash mismatch {h} != {expected}")
        print("PASS hash"); return 0
    if cmd=="manifest":
        m=json.load(open(os.path.join(ROOT,"MANIFEST.json")))
        for e in m["files"]:
            if not os.path.exists(os.path.join(ROOT,e["path"])): return fail("manifest missing "+e["path"])
        print("PASS manifest"); return 0
    return fail("unknown cmd")
if __name__=="__main__": sys.exit(main())
