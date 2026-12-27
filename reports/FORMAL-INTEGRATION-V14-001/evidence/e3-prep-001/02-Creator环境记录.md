# 02 Creator版本及环境记录
- 阿九本机：Linux 7.0.0-58-generic，Cocos Creator官方无Linux版，本机无法执行Creator 3.8.6构建/E3运行。
- 目标环境（用户Windows）：Creator必须3.8.6，版本不符停止、不得记通过。
- 唯一场景：assets/Integration.scene；生产入口ProductionAssembly；工程UUID以用户Creator打开后Project Settings记录为准（UNVERIFIED）。
- 物理引擎：须在功能裁剪确认Bullet（历史教训初开为builtin），实际值UNVERIFIED。
- 微信模板game.json：{"deviceOrientation": "landscape", "showStatusBar": false, "workers": ""}（landscape静态确认；构建产物game.json UNVERIFIED）。
- 横屏1280x720：LayoutCore/ProductionAssembly静态确认，产物未覆盖UNVERIFIED。
- 结论：E3准备材料完成，Creator实际构建/E3运行未验证。
