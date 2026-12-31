# Creator 3.8.6 隔离复验工程（YLJ-A8-PROMO-VISUAL-QUALITY-CLOSE-001）

本机 Linux 无 Creator，E3 必须在用户 Windows 实测；未实测前一律 UNVERIFIED。旧 A8 E3 记录不得冒充本轮通过。

1. Cocos Dashboard 打开本目录（creator/），版本选 3.8.6。
2. 新建 3D 场景，assets/scene/scene-promo-opt.glb 拖入场景原点；assets/sheep/ 羊 GLB 拖到起点附近做比例对照（不改羊模型）。
3. 主相机挂 assets/scripts/SceneTour.ts（启动时自动设置半球环境光、暖色方向光与阴影，云/远景/海面不投射阴影），运行预览：自动 70 秒巡游，Console 每 2 秒打 FPS，左上角 Profiler 显示 FPS/DrawCall/Triangle。
4. 全程录屏至少 60 秒（覆盖木箱、桥、水闸瀑布、鹅领地、晨钟广场、回程），重点看树冠/岩石是否还发黑、有无悬空深色块。
5. 截图：全景、瀑布、广场、桥、鹅领地各一张；Console 日志全选复制存 evidence/console.log。
6. 记录 Profiler：FPS 范围、DrawCall、Triangle、GFX Texture Mem；有无穿模/闪烁/透明异常/材质变色。
7. 把录像、截图、日志发回阿九填入 CREATOR-E3-REPORT.md；不修改正式工程。
