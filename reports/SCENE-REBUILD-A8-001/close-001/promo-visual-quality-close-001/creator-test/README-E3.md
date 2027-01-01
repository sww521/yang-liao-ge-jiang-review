# Creator 3.8.6 独立测试工程（CLOSE-004）

E3 状态：UNVERIFIED。阿九本机 Linux 无 Creator，不得宣称 E3 通过；须用户 Windows 实测。
唯一最终 GLB：assets/final/scene-promo-opt.glb，6231684 字节，SHA256 7067bb3cbda3b2826da40382bc887688ac5b602d98a1020801bd7a17fe043608（CLOSE-004：羊参照整子树已排除、非流形边已修复为 0）。
工程内 project/assets/scene/scene-promo-opt.glb 与 project/assets/resources/scene-promo-opt.glb 均为同一最终版（哈希见 ASSET-REFERENCE-CHECK.log），不引用旧版 scene-a8-opt.glb，不依赖本机绝对路径。

## 操作（零编程基础版）
1. 解压 A8-CREATOR-E3-TEST-PACKAGE.zip，得到 project 文件夹。
2. 打开 Cocos Dashboard，点「导入」，选 project 文件夹，版本选 3.8.6，打开。
3. 等右下角导入进度跑完。打开 assets/scenes/ScenePromo.scene（若场景为空，把 assets/scene/scene-promo-opt.glb 拖到层级根节点原点，主相机挂 assets/scripts/SceneTour.ts）。
4. 点上方运行预览，自动巡游 70 秒；全程录屏至少 70 秒，覆盖起点、木箱、桥、水闸瀑布、鹅领地、晨钟广场、回程。
5. 看 Console：有无红色报错；每 2 秒 FPS 日志；左上角 Profiler 记录 FPS/DrawCall/Triangle。
6. 重点看：树冠/岩石/灌木是否还发黑、有无悬空深色块、瀑布/水面是否正常、羊比例是否正常。
7. 截图全景/瀑布/广场/桥/鹅领地各一张，Console 全选复制存档，录像+截图+日志发回阿九。
8. 不修改正式工程；本工程只是隔离测试包。
