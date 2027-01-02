import subprocess, json, os, hashlib
base=os.path.expanduser("~/workspace/yang-forest-lod-water-flow-001/preflight")
docs=["CURRENT-STATUS.md","AGENTS.md","reports/review-discipline/审查整改纪律V1.0.md","reports/技能与学习调用清单.md","reports/design-bible-v1.1/15_3D主体与2D辅助融合美术技术总纲.md","reports/forest-sea-video-20270102/README.md","reports/YLJ-TREEJS-GRASS-VISUAL-PROTOTYPE-002/TASK-RESULT-FINAL.md","reports/YLJ-TREEJS-GRASS-VISUAL-PROTOTYPE-002/TREEJS-SEVEN-STYLES-COMPARISON.md","reports/YLJ-TREEJS-GRASS-VISUAL-PROTOTYPE-002/TREEJS-LIVE-VS-BAKED-COMPARISON.md","reports/YLJ-TREEJS-GRASS-VISUAL-PROTOTYPE-002/TREE-SPECIES-SEED-TEST.md","reports/YLJ-TREEJS-GRASS-VISUAL-PROTOTYPE-002/VISUAL-SELF-CRITIQUE.md","reports/YLJ-TREEJS-GRASS-VISUAL-PROTOTYPE-002/SKILL-LEARNING-APPLICATION-LEDGER.md"]
ref="8b43141b2144c685e4fdc0a36d66010039d9121c"
out=[]
for p in docs:
    args=json.dumps({"owner":"sww521","repo":"yang-liao-ge-jiang-review","path":p,"ref":ref},ensure_ascii=False)
    r=subprocess.run(["/opt/hatch/bin/github","call-read-tool","--name","get_file_contents","--arguments-json",args],capture_output=True,text=True,timeout=120)
    try:
        d=json.loads(r.stdout); txt=d["result"]["content"][1]["resource"]["text"]; sha=d["result"]["content"][0]["text"]
    except Exception:
        print("FAIL",p,r.stdout[:400]); out.append({"path":p,"ok":False}); continue
    fn=p.replace("/","__")
    open(os.path.join(base,fn),"w",encoding="utf-8").write(txt)
    out.append({"path":p,"ok":True,"bytes":len(txt.encode()),"lines":txt.count("\n")+1,"blob":sha,"sha256":hashlib.sha256(txt.encode()).hexdigest()})
    print("OK",p,len(txt.encode()),txt.count("\n")+1)
json.dump({"ref":ref,"docs":out},open(os.path.join(base,"MANIFEST.json"),"w"),ensure_ascii=False,indent=1)
