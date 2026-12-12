# 六段动画Creator播放验收方案
State真实名称：GLB内为 idle/charge/sprint/landing/respawn_sheepish/intro；Creator导入后State名以运行时 getState() 枚举为准，测试入口启动时打印全部State名核对。
调用：SkeletalAnimation.play(name) / crossFade(name,0.2)；循环 idle/sprint/charge设Loop，landing/respawn/intro单次。
测试入口（待授权新增 AnimTest.ts 独立场景，不改Sandbox/core）：数字键1-6选动画，空格播放/停止，L切换循环，屏幕显示当前State名/播放中/时长，失败console.error明确日志。逐项单播。
预计改动：新增 AnimTest.ts+meta、测试场景、GLB拷入沙盒assets（原件不动）。判断成功：State找到+画面动作+无瞬移卡顿+结束姿态正常。
