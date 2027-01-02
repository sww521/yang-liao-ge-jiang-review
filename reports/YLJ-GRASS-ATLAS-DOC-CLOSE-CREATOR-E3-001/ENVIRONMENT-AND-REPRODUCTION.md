# 环境与复现
Creator 3.8.6（package.json）；用户 Windows 10 专业版 22H2、i5-13500、16GB、UHD 770（既有记录）；分辨率/图形后端以实测记录为准。
复现：Dashboard 打开 creator/project，打开 ScenePromo，GrassABTest.ts 拖到 Main Camera，运行预览，按 A/B/1/2/3。
转换：B 组由 data/grass-merged-258.glb 按每簇 8 顶点/12 索引拆分生成 grass-baseline-258.glb，脚本 split_baseline.py 入仓，几何总量一致已解析核验。
