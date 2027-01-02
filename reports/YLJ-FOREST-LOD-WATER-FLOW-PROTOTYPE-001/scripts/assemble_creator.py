import os,json,shutil,uuid,hashlib
WORK=os.path.expanduser("~/workspace/yang-forest-lod-water-flow-001/work")
ROOT=os.path.expanduser("~/workspace/yang-forest-lod-water-flow-001/stage/YLJ-FOREST-LOD-WATER-FLOW-PROTOTYPE-001")
P=os.path.join(ROOT,"creator-project","forest-lod-water-flow")
for d in ["assets/scripts","assets/scenes","assets/resources","settings/v2/packages"]:
    os.makedirs(os.path.join(P,d),exist_ok=True)
def w(path,text):
    os.makedirs(os.path.dirname(path),exist_ok=True); open(path,"w",encoding="utf-8").write(text)
def meta(path,importer,ver="1.0.0",uid=None):
    w(path+".meta",json.dumps({"ver":ver,"importer":importer,"imported":False,"uuid":uid or str(uuid.uuid4()),"files":[],"subMetas":{},"userData":{}},indent=2))
w(os.path.join(P,"package.json"),json.dumps({"name":"forest-lod-water-flow","version":"1.0.0","creator":{"version":"3.8.6"},"uuid":str(uuid.uuid4())},indent=2))
w(os.path.join(P,"tsconfig.json"),json.dumps({"extends":"./temp/tsconfig.cocos.json","compilerOptions":{"strict":False}},indent=2))
w(os.path.join(P,"settings/v2/packages/project.json"),json.dumps({"general":{"designResolution":{"width":1280,"height":720}}},indent=2))
shutil.copy(os.path.join(WORK,"creator/ForestLodWaterFlow.ts"),os.path.join(P,"assets/scripts/ForestLodWaterFlow.ts"))
meta(os.path.join(P,"assets/scripts/ForestLodWaterFlow.ts"),"typescript","4.0.24","745ebc46-5f64-4137-b4a7-eb9869664883")
# scene from verified template (same as water prototype), renamed; script component type uuid reused
tpl=os.path.expanduser("~/workspace/yang-a8-visual-rebuild-001/stage/reports/YLJ-A8-VISUAL-SYSTEM-REBUILD-001/creator-project/visual-sample-creator/assets/scenes/ScenePromo.scene")
scene=json.load(open(tpl)); scene[0]["_name"]="ForestLodWaterFlow"
scene[5]["_lpos"]={"__type__":"cc.Vec3","x":-16,"y":10.5,"z":6}
w(os.path.join(P,"assets/scenes/ForestLodWaterFlow.scene"),json.dumps(scene,indent=2))
meta(os.path.join(P,"assets/scenes/ForestLodWaterFlow.scene"),"scene")
res=os.path.join(P,"assets/resources")
shutil.copy(os.path.join(WORK,"creator/scene-base.glb"),os.path.join(res,"scene-base.glb")); meta(os.path.join(res,"scene-base.glb"),"gltf","2.3.13")
for sp in ("oak","spruce"):
    for lod in range(4):
        fn=f"{sp}-lod{lod}.glb"
        shutil.copy(os.path.join(WORK,"lod",fn),os.path.join(res,fn)); meta(os.path.join(res,fn),"gltf","2.3.13")
for t in ["creek-streak.png","creek-flowmap.png","creek-foam-mask.png","waterfall-curtain.png","waterfall-stripe.png","foam.png"]:
    shutil.copy(os.path.join(WORK,"tex",t),os.path.join(res,t)); meta(os.path.join(res,t),"image","1.0.27")
for e in ["flowmap-creek","waterfall-stripe"]:
    shutil.copy(os.path.join(WORK,"creator",e+".effect"),os.path.join(res,e+"-effect.effect"))
    meta(os.path.join(res,e+"-effect.effect"),"effect","1.0.0")
for d in ["assets","assets/scripts","assets/scenes","assets/resources"]:
    meta(os.path.join(P,d),"directory","1.2.0")
w(os.path.join(P,"README-操作说明.md"),"""# 森林LOD/瀑布条带/FlowMap Creator 隔离工程（3.8.6）
打开方式：Creator 打开本文件夹 -> 双击 assets/scenes/ForestLodWaterFlow.scene -> 点顶部运行按钮。设置已预置 1280x720，不用改。
重要：creek-flowmap.png 导入后在 Inspector 把 Texture Type 保持默认、取消 sRGB（线性数据），否则流向会偏。脚本日志也会提醒。
按键：1=森林LOD 2=瀑布 3=小溪 4=全景；5/6/7/8=瀑布条带 0/8/12/16；Q/W/E=小溪 普通UV/FlowMap/FlowMap+噪声+泡沫；T=自动推镜看LOD切换（再按T停）；B=下载日志。
看什么：森林推镜时树木切换是否跳变/闪烁；瀑布条带哪档最自然、有无黑缝和透明排序错误；小溪弯道和绕石方向是否正确、泡沫是否漂移消散。左上角 Profiler 看 FPS 与 DrawCall，记下三组数字回传。
说明：隔离样板，不含玩法/水体物理；微信真机未验证。
""")
total=0
for root,dirs,files in os.walk(P):
    for f in files:
        fp=os.path.join(root,f); total+=os.path.getsize(fp); print(os.path.relpath(fp,P),os.path.getsize(fp))
print("TOTAL",total)
