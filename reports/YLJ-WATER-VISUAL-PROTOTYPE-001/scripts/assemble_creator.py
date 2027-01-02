import os, json, shutil, uuid, hashlib
ROOT=os.path.expanduser("~/workspace/yang-water-visual-prototype-001/stage/reports/YLJ-WATER-VISUAL-PROTOTYPE-001")
P=os.path.join(ROOT,"creator-project","water-visual-prototype")
os.makedirs(os.path.join(P,"assets","scripts"),exist_ok=True)
os.makedirs(os.path.join(P,"assets","scenes"),exist_ok=True)
os.makedirs(os.path.join(P,"assets","resources"),exist_ok=True)
os.makedirs(os.path.join(P,"settings","v2","packages"),exist_ok=True)
def w(path,text):
    os.makedirs(os.path.dirname(path),exist_ok=True); open(path,"w",encoding="utf-8").write(text)
def meta(path,importer,ver="1.0.0",uid=None):
    w(path+".meta",json.dumps({"ver":ver,"importer":importer,"imported":False,"uuid":uid or str(uuid.uuid4()),"files":[],"subMetas":{},"userData":{}},indent=2))
w(os.path.join(P,"package.json"),json.dumps({"name":"water-visual-prototype","version":"1.0.0","creator":{"version":"3.8.6"},"uuid":str(uuid.uuid4())},indent=2))
w(os.path.join(P,"tsconfig.json"),json.dumps({"extends":"./temp/tsconfig.cocos.json","compilerOptions":{"strict":False}},indent=2))
w(os.path.join(P,"settings","v2","packages","project.json"),json.dumps({"general":{"designResolution":{"width":1280,"height":720}}},indent=2))
# script (reuse SceneTour uuid/type pair from verified sample project structure)
shutil.copy(os.path.expanduser("~/workspace/yang-water-visual-prototype-001/work/creator/WaterPrototype.ts"),os.path.join(P,"assets","scripts","WaterPrototype.ts"))
meta(os.path.join(P,"assets","scripts","WaterPrototype.ts"),"typescript","4.0.24","745ebc46-5f64-4137-b4a7-eb9869664883")
# scene from verified template, renamed
tpl=os.path.expanduser("~/workspace/yang-a8-visual-rebuild-001/stage/reports/YLJ-A8-VISUAL-SYSTEM-REBUILD-001/creator-project/visual-sample-creator/assets/scenes/ScenePromo.scene")
scene=json.load(open(tpl)); scene[0]["_name"]="WaterPrototype"
# camera node id5 position
scene[5]["_lpos"]={"__type__":"cc.Vec3","x":-18,"y":5.5,"z":15}
w(os.path.join(P,"assets","scenes","WaterPrototype.scene"),json.dumps(scene,indent=2))
meta(os.path.join(P,"assets","scenes","WaterPrototype.scene"),"scene")
# resources: glb meta, sheep copy, textures, effect
meta(os.path.join(P,"assets","resources","water-scene.glb"),"gltf","2.3.13")
shutil.copy(os.path.expanduser("~/workspace/yang-v10-action-final-001/frozen-v10/sheep_hunyuan_v10_game.glb"),os.path.join(P,"assets","resources","sheep-v10.glb"))
meta(os.path.join(P,"assets","resources","sheep-v10.glb"),"gltf","2.3.13")
for t in ["caustics.png","ripple.png","splash.png","foam.png"]:
    shutil.copy(os.path.join(ROOT,"textures",t),os.path.join(P,"assets","resources",t))
    meta(os.path.join(P,"assets","resources",t),"image","1.0.27")
shutil.copy(os.path.expanduser("~/workspace/yang-water-visual-prototype-001/work/creator/caustics.effect"),os.path.join(P,"assets","resources","caustics-effect.effect"))
meta(os.path.join(P,"assets","resources","caustics-effect.effect"),"effect","1.0.0")
for d in ["assets","assets/scripts","assets/scenes","assets/resources"]:
    meta(os.path.join(P,d),"directory","1.2.0")
w(os.path.join(P,"README-操作说明.md"),"""# 水体样板 Creator 隔离工程（3.8.6）
打开方式：Creator 打开本文件夹 → 双击 assets/scenes/WaterPrototype.scene → 点顶部运行按钮。设置已预置（1280x720），不用改。
按键：1=瀑布样板 2=海面岸边 3=羊入水；4=无效果基线 5=仅焦散 6=仅湿润水线 7=仅入水反馈 8=三项组合；R=重播入水 N=下一种入水状态（低速/高速/斜向/静止再入水） B=下载日志。
看什么：焦散光斑是否柔和流动、岸边湿润带是否消除硬切、羊入水涟漪水花尾迹是否跟接触点一致。左上角 Profiler 看 FPS 与 DrawCall。
说明：羊为 V10 定稿只读模型；入水是视觉测试事件，不含游泳/落水判定/物理。微信真机效果未验证。
""")
# sheep hash verify
h=hashlib.sha256(open(os.path.join(P,"assets","resources","sheep-v10.glb"),'rb').read()).hexdigest()
print("sheep glb sha256",h)
for root,dirs,files in os.walk(P):
    for f in files:
        fp=os.path.join(root,f); print(os.path.relpath(fp,P),os.path.getsize(fp))
