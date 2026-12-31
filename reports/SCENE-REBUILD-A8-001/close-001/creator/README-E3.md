# Creator 3.8.6 隔离验证工程（YLJ-SCENE-REBUILD-A8-001）

本机 Linux 无 Creator，E3 必须在用户 Windows 实测；未实测前一律 UNVERIFIED。

1. Cocos Dashboard 打开本目录（creator/），版本选 3.8.6。
2. assets/scene/scene-a8-opt.glb 拖入新建 3D 场景原点；assets/sheep/ 羊 GLB 拖到起点附近做比例对照（不改羊模型）。
3. 主相机挂 assets/scripts/SceneTour.ts，运行预览：自动 70 秒巡游并在 Console 每 2 秒打 FPS、最差帧时；左上角 Profiler 显示 FPS/DrawCall。
4. 全程录屏至少 60 秒（覆盖木箱、桥、水闸瀑布、鹅领地、晨钟广场、回程）。
5. 截图：全景、瀑布、广场、桥、鹅领地各一张；Console 日志全选复制存 evidence/console.log。
6. 记录：加载耗时、平均/最低 FPS、DrawCall、内存（任务管理器看 Creator 进程）、有无穿模/闪烁/透明异常/植被缺失/材质变色。
7. 把录像、截图、日志发回阿九，填入报告 E3 一节；不修改正式工程。
