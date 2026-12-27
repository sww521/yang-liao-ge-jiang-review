# 004 v4/v5/v6/v7 追溯（2026-12-27）
|包|大小|SHA256|DEBUG|分离引擎|用途/已验证|未验证|
|---|---|---|---|---|---|---|
|V14-E4-WX-v4.zip|268899|fdb1ecf52b9d0ba7d62d2f028076dfb7ad6c83e022259ee3609b179b66d4044e|true|否|003唯一指定包；用户构建后开发者工具报 game.json workers="" 编译失败（模板 build-templates/wechatgame/game.json 写 "workers":"" 且 portrait）|真机|
|V14-E4-WX-v5.zip|269398|16d0966bd45e5d018659a761708cc03da715a123ac288b1e29d5a37b96924dd8|true|否(调试模式灰掉)|仅改模板 game.json（删workers、landscape）；开发者工具轮完成：基础库3.18.3、六Clip后READY、qi=30、topHit:null、摇杆两段、跳跃3次、LOG导出783行complete=true、BulletWorld全名|真机预览主包7167KB超4096KB，裁剪两轮后6083KB，cc.js单文件4106KB|
|V14-E4-WX-v6.zip|269448|a6d53d5f780de4007cbea85c4e6c682e0b0e65103cd607f744a6dbf4d104d759|false(拟)|拟启用|仅改ProductionAssembly一行 resolveBuildGate(true) 强制诊断；未构建未实测，老登选C以004正式解耦替代，v6不作实测包|全部|
|V14-E4-WX-v7-E4-ReleaseDiagnostic.zip|270319|d5fc84af1b6e17feea0d002b0233623300dbd785af70125ca9d622fedaeed02f|false|构建时启用|004唯一指定E4-ReleaseDiagnostic测试包：BuildGate解耦+DiagnosticSwitch(E4,true)；门禁12/12、LOG12/12、E2 57/57|Creator构建/分离引擎生效/主包大小/开发者工具导入/真机，待用户构建回传证据|
Creator版本均为3.8.6。v5开发者工具结论不扩大到v6/v7；E2不冒充微信实测。
