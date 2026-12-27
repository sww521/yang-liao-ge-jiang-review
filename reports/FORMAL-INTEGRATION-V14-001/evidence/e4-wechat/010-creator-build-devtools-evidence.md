# 010 Creator 3.8.6 真实构建 + 微信开发者工具验证证据（2026-12-27）

执行基线：5b20693adb299c359dfea4d4871a3babde162a77
唯一指定包：V14-E4-WX-v9-E4-ReleaseDiagnostic.zip，273715 字节，SHA256 3761a22491f78d36bb4d6a3af0a4b6bc9c4f1cc043df15b241d213df5c1171a8（构建前重算一致，未换包、未改生产逻辑）
执行方式：用户在 Windows 上按操作单实测并回传截图与原始日志，阿九逐项判定。Creator/开发者工具无 Linux 版，阿九未代执行构建。
边界：仅 V14 隔离工程；正式工程未改未合并；topHit:null 关闭；OPEN-14 未启用；未发布；真机未测（待 ChatGPT 复审后用户决定）。

## 逐项判定
1. Creator 版本与场景：3.8.6，E4Integration.scene 打开正常。证据截图 161057 字节 SHA256 6e67999da07ce076037dce3e1274bee449d8daed52967d654af1b92d07fbc2e1。
2. 构建配置：平台 wechatgame、横屏、「启用微信引擎插件（分离引擎）」已勾选（本次未灰）、AppID 为用户小游戏测试号。构建结果：2026-12-27 18:49:29 build success in 14s。证据截图 682220 字节 SHA256 34bf845b1d7fed42d65cd4e9cc20d7dd269cac4cae1a61d35cfb8db814360ee1。
3. 微信开发者工具导入运行：开发者工具 2.02.2609250，模拟器运行，羊/地面/摇杆/BRACE/BURST/JUMP/LOG 按钮可见，状态 ready=true mode=idle qi=30，Console 有 [READY]，无 diagnosticError。GitLens 插件提示与游戏无关。证据截图 387867 字节 SHA256 6ca7ca0a24b5a57a50ac388b9e8ce49007103d29ec2b00084ecbddb5af12dab5。
4. LOG 导出原始日志：010-devtools-log-export.txt，607 行，54567 字节，SHA256 a416bdeb57af43ba24ccc06d7d7177d20f4100ccb553b66461d4d31000e9137d。EXPORT total=606 exported=606 dropped=0 complete=true；engineVersion=3.8.6；scene=Integration；physicsWorld 为压缩名（BulletWorld 全名仍 UNVERIFIED）；BASE-CONFIG topHit:null qiInitial=30 burstCost=60；TOPHIT-DISABLED；六 Clip verified count=6；IDENTITY adapterSystem===controllerSystem=true；READY qi=30 mode=idle；摇杆 INPUT/VECTOR 与 sprint 动画记录齐全；末行 BUTTON LOG tapped ready=true；diagnosticError 出现 0 次。
5. 主包大小（未达标，如实记录）：本地代码 4104 KB；代码依赖分析：代码总体积 4.01MB、文件数 91、主包 4.01MB，超过微信主包 4MB 上限约 8-10KB。拆分：assets 2.15MB（resources 1.36MB，import 950KB，native 441KB），internal 656KB，cocos-js 1.66MB（bullet.release.wasm、spine、physics-2d-box2d.js 365KB、animation.js 171KB 等），web-adapter.js 88KB，src 33KB；无依赖代码文件 41 个共 2.65MB。证据截图：本地代码 449142 字节 SHA256 674568a9e3b39d8ba4e6b7e213354c2115c9166336c432ba872d57c879123ebb；代码依赖分析 817281 字节 SHA256 43c1195e447396099ed63b9fdf8434c3fe81c633a9ff4010667b0ade1174d7e6。
6. 分离引擎状态：构建面板选项已勾选，但 cocos-js 引擎代码 1.66MB 仍计入主包，分离引擎实际生效状态 UNVERIFIED（疑似开发者工具侧引擎插件未真正接管或构建产物仍含引擎代码）。不得宣称分离引擎已生效。

## 结论上限
Creator 3.8.6 真实构建成功、微信开发者工具导入运行与 LOG 导出成立；主包 4.01MB 超 4MB 上限、分离引擎生效 UNVERIFIED，真机未测。不代表微信 E4 通过，不自动进入真机实测。瘦身候选（须另行批准，不改生产逻辑）：Creator 功能裁剪关闭未用模块（2D 物理 box2d 365KB、spine 等）、确认分离引擎插件在开发者工具侧正确启用、resources 资源分包。执行者不自宣通过，待 ChatGPT 独立复审。
截图原件由用户回传、阿九留存，哈希如上；文本快照推送不含二进制图片，ChatGPT 审图请用户直发原图或另行批准二进制入仓。
