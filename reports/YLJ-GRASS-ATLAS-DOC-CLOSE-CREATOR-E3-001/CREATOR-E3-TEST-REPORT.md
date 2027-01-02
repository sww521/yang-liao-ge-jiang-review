# Creator E3 测试报告
状态：UNVERIFIED。本机 Linux 无 Cocos Creator 3.8.6，E3 须用户 Windows 实测。
工程：creator/project/（package.json 3.8.6）。场景 ScenePromo，脚本 assets/scripts/GrassABTest.ts 挂 Main Camera。
操作：运行预览后按 A=合并方案，B=独立网格方案，1=近景 2=斜俯视游戏镜头 3=侧面；左上角 Profiler 显示 FPS/DrawCall/Triangle，Console 每 2 秒打 [GRASS-E3] fps。
待采集：两组 DrawCall/Triangle/FPS 稳定值与波动、Console 日志、近景/斜俯视/侧面截图、移动录像。离线图不代替 E3。
