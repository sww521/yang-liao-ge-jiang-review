#!/usr/bin/env python3
"""逐文件核算微信小游戏构建包体（YLJ-V14-E4-WECHAT-001-R2 修正版，Bullet验文件头）。
用法: python3 compute-packages.py <构建目录或zip> [--csv 输出.csv] [--md 输出.md]
默认在当前目录生成 package-files.csv 与 package-summary.md。
判定: 任一硬项失败或主包未达3,500,000项目目标 -> 整体FAIL, 退出码1。
"""
import sys, os, json, zipfile, pathlib, csv
LIMIT_TARGET=3500000; LIMIT_HARD=4194304; LIMIT_TOTAL=31457280
REQUIRED_ROOTS=["subpackages/resources","cocos-js/assets","cocos-js/chunks"]

def collect(path):
    if os.path.isdir(path):
        base=pathlib.Path(path)
        cands=sorted(base.rglob("game.json"), key=lambda p: len(p.parts))
        if not cands: return {},None,"目录内无game.json",{}
        root=cands[0].parent
        files={}; heads={}
        for p in root.rglob("*"):
            if p.is_file():
                rel=str(p.relative_to(root)).replace(os.sep,"/")
                files[rel]=p.stat().st_size
                if "bullet" in rel.lower() and rel.endswith(".wasm"):
                    try:
                        with open(p,"rb") as fh: heads[rel]=fh.read(4)
                    except Exception: heads[rel]=None
        try: game=json.loads(cands[0].read_text(encoding="utf-8"))
        except Exception: game=None
        return files,game,f"构建根={root}",heads
    z=zipfile.ZipFile(path); names=[n for n in z.namelist() if not n.endswith("/")]
    gjs=[n for n in names if n=="game.json" or n.endswith("/game.json")]
    if not gjs: return {},None,"ZIP内无game.json",{}
    gjs.sort(key=lambda n: n.count("/"))
    prefix=gjs[0][:-len("game.json")]
    files={n[len(prefix):]:z.getinfo(n).file_size for n in names if n.startswith(prefix)}
    heads={}
    for rel in files:
        if "bullet" in rel.lower() and rel.endswith(".wasm"):
            try:
                with z.open(prefix+rel) as fh: heads[rel]=fh.read(4)
            except Exception: heads[rel]=None
    try: game=json.loads(z.read(gjs[0]))
    except Exception: game=None
    return files,game,f"ZIP构建根前缀={prefix or '(根目录)'}",heads

def main():
    args=[a for a in sys.argv[1:] if not a.startswith("--")]
    if not args: print("用法: compute-packages.py <构建目录或zip> [--csv 输出.csv] [--md 输出.md]"); return 2
    csv_out="package-files.csv"; md_out="package-summary.md"
    if "--csv" in sys.argv: csv_out=sys.argv[sys.argv.index("--csv")+1]
    if "--md" in sys.argv: md_out=sys.argv[sys.argv.index("--md")+1]
    files,game,root_note,heads=collect(args[0])
    fails=[]; lines=[]
    def out(s): lines.append(s); print(s)
    out(root_note)
    if game is None:
        out("FAIL game.json缺失或无法解析，不得继续判定PASS")
        fails.append("game.json缺失"); game={}
    subs=[]
    for s in game.get("subpackages",[]) or []:
        root=(s.get("root") or "").strip("/")
        if root: subs.append((s.get("name") or root,root))
    if not subs:
        out("FAIL subpackages声明缺失"); fails.append("subpackages声明缺失")
    declared_roots=[r for _,r in subs]
    for req in REQUIRED_ROOTS:
        if req not in declared_roots:
            out(f"FAIL 必要分包未声明: {req}"); fails.append(f"未声明{req}")
    orient=game.get("deviceOrientation")
    if orient not in ("landscape","landscapeRight","landscapeLeft"):
        out(f"FAIL deviceOrientation非横屏: {orient}"); fails.append("非横屏")
    else: out(f"deviceOrientation={orient} 横屏PASS")
    if game.get("plugins"):
        out("FAIL game.json含plugins分离引擎段，与B方案冲突"); fails.append("分离引擎插件")
    def bucket(p):
        for name,root in subs:
            if p==root or p.startswith(root+"/"): return name+" ("+root+")"
        return "主包"
    agg={}
    for p,size in sorted(files.items()):
        b=bucket(p); a=agg.setdefault(b,[0,0]); a[0]+=1; a[1]+=size
    for b in sorted(agg): out(f"{b}: {agg[b][0]}文件 {agg[b][1]}字节")
    for label,prefix in [("resources分包","subpackages/resources/"),("cocos-js/assets","cocos-js/assets/"),("cocos-js/chunks","cocos-js/chunks/")]:
        sel={k:v for k,v in files.items() if k.startswith(prefix)}
        out(f"专项 {label}: {len(sel)}文件 {sum(sel.values())}字节")
        if not sel: out(f"FAIL 专项目录不存在或为空: {prefix}"); fails.append(f"目录缺失{prefix}")
    for name,root in subs:
        exists=any(p.startswith(root+"/") for p in files)
        out(f"分包声明 {name} root={root} 目录实际{'存在' if exists else '不存在 FAIL'}")
        if not exists: fails.append(f"声明目录不存在{root}")
    total=sum(files.values()); main_bytes=agg.get("主包",[0,0])[1]
    out(f"总量: {len(files)}文件 {total}字节 上限{LIMIT_TOTAL} {'PASS' if total<=LIMIT_TOTAL else 'FAIL'}")
    if total>LIMIT_TOTAL: fails.append("总量超限")
    out(f"主包项目目标: {main_bytes}字节 <= {LIMIT_TARGET} {'PASS' if main_bytes<=LIMIT_TARGET else 'FAIL 未达项目目标'}")
    out(f"主包平台硬上限: {main_bytes}字节 <= {LIMIT_HARD} {'PASS' if main_bytes<=LIMIT_HARD else 'FAIL 超平台硬上限'}")
    if main_bytes>LIMIT_TARGET:
        fails.append("主包未达项目目标")
        if main_bytes<=LIMIT_HARD: out("说明: 未达项目目标但未超过平台硬上限，项目验收仍FAIL")
    bullet=[p for p in files if "bullet" in p.lower() and p.endswith(".wasm")]
    if not bullet:
        out("FAIL Bullet WASM未找到"); fails.append("Bullet缺失")
    for p in bullet:
        b=bucket(p); ok=p.startswith("cocos-js/assets/") and "cocos-js/assets" in declared_roots
        out(f"Bullet WASM: {p} {files[p]}字节 归属={b} {'PASS' if ok else 'FAIL 不在预期分包cocos-js/assets'}")
        if not ok: fails.append("Bullet位置错误")
        head=heads.get(p)
        head_hex=head.hex(" ") if isinstance(head,bytes) else "读取失败"
        if files[p]<=0:
            out(f"FAIL Bullet WASM为空文件: {p} 0字节 文件头={head_hex}"); fails.append("Bullet空文件")
        elif head!=b"\x00asm":
            out(f"FAIL Bullet WASM文件头无效: {p} {files[p]}字节 文件头={head_hex} 期望=00 61 73 6d"); fails.append("Bullet文件头无效")
        else:
            out(f"Bullet WASM文件头校验PASS: {p} {files[p]}字节 文件头={head_hex}")
    asm=[p for p in files if p.endswith(".asm.js")]; wasm=[p for p in files if p.endswith(".wasm")]
    out(f"WASM文件{len(wasm)}个 AsmJS文件{len(asm)}个 {'重复打包 FAIL' if asm and wasm else '无双份 PASS'}")
    if asm and wasm: fails.append("Wasm/AsmJS重复")
    with open(csv_out,"w",newline="",encoding="utf-8") as f:
        wr=csv.writer(f); wr.writerow(["path","bytes","bucket"])
        for p in sorted(files): wr.writerow([p,files[p],bucket(p)])
    out(f"逐文件CSV已生成: {csv_out} ({len(files)}行)")
    verdict="PASS" if not fails else "FAIL"
    out(f"整体项目验收: {verdict}" + ("" if not fails else " 失败项: "+"; ".join(fails)))
    with open(md_out,"w",encoding="utf-8") as f:
        f.write("# 包体核算汇总\n\n```\n"+"\n".join(lines)+"\n```\n")
    print(f"汇总Markdown已生成: {md_out}")
    return 0 if not fails else 1
if __name__=="__main__": sys.exit(main())
