import json, re, sys, time, urllib.request, pathlib
sys.path.insert(0, "/home/hatch/workspace/custom-connectors/custom.tokenhub/bin")
from tokenhub import call
ROOT = pathlib.Path.home()/"workspace/yang-a8-promo-visual-close-001/props"
JOBS = {"lantern":"1530148530580168704","windmill":"1530148551580860416","mushroom":"1530148571336032256"}
for name, job in JOBS.items():
    for i in range(60):
        st, resp = call("/v1/api/3d/query", {"model":"hy-3d-3.6-flash","id":job})
        s = json.dumps(resp)
        print(name, i, st, s[:600], flush=True)
        if '"completed"' in s:
            urls = re.findall(r'https?://[^"\\ ]+', s)
            glb = [u for u in urls if '.glb' in u] or urls
            print(name, "URLS", glb, flush=True)
            data = urllib.request.urlopen(glb[0], timeout=120).read()
            (ROOT/f"{name}-raw.glb").write_bytes(data)
            print(name, "SAVED", len(data), flush=True)
            break
        if '"failed"' in s:
            print(name, "FAILED", flush=True); break
        time.sleep(20)
