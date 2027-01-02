# 森林LOD/瀑布条带/FlowMap Creator 隔离工程（3.8.6）
打开方式：Creator 打开本文件夹 -> 双击 assets/scenes/ForestLodWaterFlow.scene -> 点顶部运行按钮。设置已预置 1280x720，不用改。
FlowMap 说明：creek-flowmap.png 是数据纹理（RG=流向、B=速度、A=河道掩码），导入设置已预置，用户不需要在 Inspector 做任何手动修改（3.8.6 纹理面板无 sRGB 勾选项，旧版说明此条作废）。
按键：1=森林LOD 2=瀑布 3=小溪 4=全景；5/6/7/8=瀑布条带 0/8/12/16；Q/W/E=小溪 普通UV/FlowMap/FlowMap+噪声+泡沫；T=自动推镜看LOD切换（再按T停）；B=下载日志。
看什么：森林推镜时树木切换是否跳变/闪烁；瀑布条带哪档最自然、有无黑缝和透明排序错误；小溪弯道和绕石方向是否正确、泡沫是否漂移消散。左上角 Profiler 看 FPS 与 DrawCall，记下三组数字回传。
说明：隔离样板，不含玩法/水体物理；微信真机未验证。
