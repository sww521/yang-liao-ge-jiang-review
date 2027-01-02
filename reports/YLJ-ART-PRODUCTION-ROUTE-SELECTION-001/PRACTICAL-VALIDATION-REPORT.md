# 有限实证（3工具，不付费）
## 工具1 Kolors（硅基流动，0元）
提示词见evidence/prompts.txt。结果：草簇图变成整版草簇图集（忽略single）、地形图带满树且秋色（忽略no trees/spring）、右下AI水印。判定：概念参考可用，指令遵循与风格一致性弱。
## 工具2 TokenHub hy-3d-3.6-flash（各25免费积分，约95秒/件）
任务ID：草簇1530918373067644928、地形1530918385608630272；参数generate_type=Normal、face_count=200000。原始输出：草簇199678面/8834164字节、地形199690面/9878476字节，GLB单网格单材质单贴图、无扩展（evidence/flash-audit.jsonl）。
视觉判定（Blender同机位渲染evidence/*_render.jpg）：草簇=两团断开尖刺、无根、不可直接用；地形=蛋糕式沙盘块、边缘直切，正是任务书禁止形态。**图生3D做地形/草地淘汰，单件硬物/树冠保留。**
## 工具3 Blender 4.2.0本地优化链
tree_opt（30000面/4650832字节/贴图4096）→减面8000+贴图1024→tree_budget.glb 537448字节，同机位渲染前后对照evidence/tree_before|after.jpg。判定：预算链成立，单件可压到0.54MB；此前opt件2.7-4.7MB主因是4096贴图未压。
失败记录：无额度失败；未试Meshy/Tripo（注册试用未授权）、未跑TRELLIS.2（无24GB环境）。实际成本0元，免费积分消耗50。
