#!/usr/bin/env python3
"""逐文件核算微信小游戏构建包体。用法: compute-packages.py <目录或zip> [--csv out.csv]"""
import sys, os, json, zipfile, pathlib, csv, io
LIMIT_TARGET=3500000; LIMIT_HARD=4194304; LIMIT_TOTAL=31457280
def collect(path):
    files={}
    if os.path.isdir(path):
        base=pathlib.Path(path)
        # 若目录下只有一个wechatgame子目录则下钻
        if not (base/"game.json").exists() and (base/"wechatgame"/"game.json").exists(): base=base/"wechatgame"
        for p in base.rglob("*"):
            if p.is_file(): files[str(p.relative_to(base)).replace(os.sep,"/")]=p.stat().st_size
        gj=base/"game.json"
        game=json.loads(gj.read_text(encoding="utf-8")) if gj.exists() else {}
    else:
        z=zipfile.ZipFile(path); names=[n for n in z.namelist() if not n.endswith("/")]
        prefix=""
        for n in names:
            if n.endswith("game.json") and n.count("/")<=1: prefix=n[:-len("game.json")]; break
        for n in names:
            if n.startswith(prefix): files[n[len(prefix):]]=z.getinfo(n).file_size
        game=json.loads(z.read(prefix+"game.json")) if prefix+"game.json" in names else {}
    return files,game
def main():
    if len(sys.argv)<2: print("用法: compute-packages.py <构建目录或zip>"); return 2
    files,game=collect(sys.argv[1])
    subs=[]
    for s in game.get("subpackages",[]) or []:
        root=(s.get("root") or "").strip("/")
        if root: subs.append((s.get("name") or root,root))
    def bucket(p):
        for name,root in subs:
            if p==root or p.startswith(root+"/"): return name+" ("+root+")"
        return "主包"
    agg={}
    for p,size in sorted(files.items()):
        b=bucket(p); a=agg.setdefault(b,[0,0]); a[0]+=1; a[1]+=size
    total=sum(files.values()); main=agg.get("主包",[0,0])
    print(f"game.json deviceOrientation={game.get('deviceOrientation')} plugins={'有' if game.get('plugins') else '无'} subpackages={[s[0] for s in subs]}")
    for b in sorted(agg): print(f"{b}: {agg[b][0]}文件 {agg[b][1]}字节")
    print(f"总量: {len(files)}文件 {total}字节 (上限{LIMIT_TOTAL} {'PASS' if total<=LIMIT_TOTAL else 'FAIL'})")
    print(f"主包: {main[1]}字节 目标<={LIMIT_TARGET} {'PASS' if main[1]<=LIMIT_TARGET else 'FAIL'} 硬上限<={LIMIT_HARD} {'PASS' if main[1]<=LIMIT_HARD else 'FAIL'}")
    # 专项统计（与04模板1:1对齐，不依赖game.json声明命名）
    for label,prefix in [("resources分包","subpackages/resources/"),("cocos-js/assets","cocos-js/assets/"),("cocos-js/chunks","cocos-js/chunks/")]:
        sel={k:v for k,v in files.items() if k.startswith(prefix)}
        print(f"专项 {label}: {len(sel)}文件 {sum(sel.values())}字节")
    bullet=[p for p in files if "bullet" in p.lower() and p.endswith(".wasm")]
    print("Bullet WASM:",bullet if bullet else "未找到 FAIL")
    for p in bullet: print(f"  {p} {files[p]}字节 归属={bucket(p)}")
    asm=[p for p in files if p.endswith(".asm.js")]; wasm=[p for p in files if p.endswith(".wasm")]
    print(f"WASM文件{len(wasm)}个 AsmJS文件{len(asm)}个", "重复打包嫌疑 FAIL" if asm and wasm else "无双份 PASS")
    for name,root in subs:
        print(f"分包声明 {name} root={root} 目录实际{'存在' if any(p.startswith(root+'/') for p in files) else '不存在 FAIL'}")
    if "--csv" in sys.argv:
        out=sys.argv[sys.argv.index("--csv")+1]
        with open(out,"w",newline="",encoding="utf-8") as f:
            wr=csv.writer(f); wr.writerow(["path","bytes","bucket"])
            for p in sorted(files): wr.writerow([p,files[p],bucket(p)])
        print("CSV已写",out)
    ok = main[1]<=LIMIT_HARD and total<=LIMIT_TOTAL and bullet and not (asm and wasm)
    print("总判定(硬上限口径):","PASS" if ok else "FAIL","| 3.5MB目标:","PASS" if main[1]<=LIMIT_TARGET else "FAIL")
    return 0 if ok else 1
if __name__=="__main__": sys.exit(main())
