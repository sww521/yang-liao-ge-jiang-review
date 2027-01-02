# Creator 3.8.6 隔离验证工程（YLJ-TREEJS-GRASS-VISUAL-PROTOTYPE-002）

本机 Linux 无 Creator，E3 必须在用户 Windows 实测；未实测前一律 UNVERIFIED。

1. Cocos Dashboard 打开本目录（creator/project/），版本选 3.8.6，等导入完成看 Console 有无报红。
2. 打开 assets/scenes/ScenePromo.scene，点运行预览。场景资源 assets/resources/scene-promo-opt.glb 已替换为草地+橡树+冷杉组合样板（meadow-combined.glb 同内容）。
3. 看：树冠是否发黑、草卡透明边缘、地面颜色、材质/贴图/法线是否正常；Profiler 记录 FPS/DrawCall/Triangle。
4. 风动（可选第二步）：assets/trees/oak-final.glb 拖入场景，新建材质选 assets/effects/tree-wind.effect，mainTexture 设橡树叶贴图，挂到 leaves 网格；看 Effect 是否编译报红、树冠是否摆动、阴影是否跟随。报红就截图 Console 发回，不要硬改正式工程。
5. 截图全景+近景，Console 日志复制发回阿九。
