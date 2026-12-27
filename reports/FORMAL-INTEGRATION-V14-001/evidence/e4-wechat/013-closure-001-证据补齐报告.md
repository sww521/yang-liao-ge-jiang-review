# YLJ-FORMAL-INTEGRATION-V14-013-CLOSURE-001 证据补齐报告

基线 HEAD：`e2941edc382466f4917298ff37b115c9daf6d5b8`
执行者：阿九。最终决策人：用户。独立复审：ChatGPT。本报告不自宣通过，不宣布主包目标通过，不宣布真机 E4 放行；是否放行由 ChatGPT 独立复审后用户决定。

## 结论上限

v15 真实构建产物的逐文件实测已补齐：主包 3,656,836 字节 = 3.4874 MiB，开发者工具依赖分析显示 3.49MB，两者一致（开发者工具按 1024 进制显示）。以 MiB 口径计，主包低于 3.5 MiB 目标，余量 13,180 字节；低于 4 MiB 硬上限，余量 537,468 字节。若按十进制 MB 计，主包为 3.6568 MB，高于 3.5 MB——两种口径在下文同时列出，不混用，最终口径判定交 ChatGPT。

本轮 3.49MB 结果是**关闭 audio 模块的临时测试包**结果，不代表恢复音频后的正式预期包体。音频恢复与声音分包均未实证，见 B 节。

## A. 主包体积与构建产物来源链

### A1 输入包

- 文件：`V14-E4-WX-v15-preset.zip`，254,984 字节，SHA256 `a438f642b1a60477fbd34d9332c1031685da20b9e40b7d2944270b21f8ebc27d`。
- 仓库路径：`reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/013-closure-V14-E4-WX-v15-preset.zip`，已入仓并取回核对字节数与 SHA256 一致；配置原文提取见 `013-closure-v15-preset-config.txt`（appid 已遮罩）。

### A2 构建配置核对（预置包配置原文 + 产物 settings.json 交叉核对）

- Creator 版本：3.8.6（package.json creator.version；产物 `src/settings.json` CocosEngine=3.8.6）。
- 平台：wechatgame（builder common platform；产物 settings engine.platform=wechatgame，debug=false）。
- 场景：只构建 `db://assets/E4Integration.scene`（builder/wechatgame common scenes 各一份；包内只有一个 .scene 文件；产物 settings launch.launchScene=db://assets/E4Integration.scene）。
- 关键选项：mangleProperties=true（压缩引擎内部属性）、experimentalEraseModules=true（擦除模块结构，实验性质）、mainBundleCompressionType=merge_dep、nativeCodeBundleMode=wasm、wasmSubpackage=true、separateEngine=false、orientation=landscapeRight。
- 物理：engine.json physics-ammo 启用，产物 settings physics.physicsEngine=physics-ammo。
- 功能裁剪 includeModules：2d/3d/affine-transform/animation/base/custom-pipeline/gfx-webgl/graphics/mask/physics-ammo/primitive/skeletal-animation/tween/ui。

### A3 真实构建产物

- 来源：用户 Windows 上 v15 构建输出 `project/build/wechatgame` 文件夹压缩包，用户于 2026-12-27 20:33 前后回传，未重新构建。
- 压缩包：`wechatgame.zip`（回传文件名 wechatgame_79_c2vc.zip），1,058,998 字节，SHA256 `799d53dc77edff64eb5a660539dcfb7e45f6a415e6f27abaa1365670410d9af9`。
- 产物内文件总数 76，与开发者工具依赖分析截图「文件数 76」一致。

### A4/A5 逐文件实测（脚本 013-closure-compute-packages.py，原始输出 013-closure-package-computation.txt）

计算口径：以产物 `game.json` 的 subpackages 声明为准，位于分包 root 之下的文件计入对应分包，其余全部计入主包；不重复计算，不用依赖分析估算。

| 包 | 文件数 | 字节数 | MiB | 开发者工具显示 |
| --- | --- | --- | --- | --- |
| 主包 | 73 | 3,656,836 | 3.4874 | 3.49MB |
| 分包 cocos-js/assets/（__ccWasmAssetSubpkg__） | 2 | 469,198 | 0.4475 | 459KB |
| 分包 cocos-js/chunks/（__ccWasmChunkSubpkg__） | 1 | 52,728 | 0.0503 | 52KB |
| 总量 | 76 | 4,178,762 | 3.9852 | 3.99MB |

逐文件字节数与 SHA256 全表见 `013-closure-package-computation.txt`。主包最大单文件 `cocos-js/cc.js` 1,642,585 字节。

余量：3.5 MiB = 3,670,016 字节，余量 13,180 字节（约 12.9 KiB，高危枯竭，恢复音频或加任何资源都可能超）；4 MiB = 4,194,304 字节，余量 537,468 字节。十进制口径：主包 3.6568 MB > 3.5 MB，< 4 MB。

## B. 正式预期音频配置

1. v15 测试包 audio 模块已关闭：engine.json `audio: {_value: false}`，includeModules 无 audio；预置包内无任何音频文件（mp3/wav/ogg/m4a 均为 0）；构建产物内无音频文件，`cocos-js/cc.js` 中 AudioSource 出现 0 次。
2. 正式预期配置中 audio 是否恢复、声音资源是否进入指定分包：**未实证**。当前没有任何恢复 audio 后的构建清单，也没有声音资源分包的实际加载证据。「声音走分包」此前只是文字说明，按任务书 B4 不判定成立。
3. 因此本轮 3.49MB（MiB 口径）明确标注为无音频临时测试包结果，不代表恢复音频后的正式预期包体。恢复 audio 模块本身会增大 cc.js，声音资源即使走分包，模块代码仍进主包；以当前 13,180 字节余量计，恢复音频后主包大概率超过 3.5 MiB 目标，须在正式集成时以真实构建重新判定。

## C. Bullet WASM 分包与冷启动

1. 产物 `game.json`（457 字节）分包声明原文：
   `subpackages: [{name: "__ccWasmAssetSubpkg__", root: "cocos-js/assets/"}, {name: "__ccWasmChunkSubpkg__", root: "cocos-js/chunks/"}]`
2. `bullet.release.wasm.wasm` 位于 `cocos-js/assets/bullet.release.wasm.wasm`，在 __ccWasmAssetSubpkg__ 分包内，469,148 字节，SHA256 `7a6055984d238df71a0461f9d2ae3b90155e8c937a1e4d52226f34d6d7760922`。同分包另一文件 `cocos-js/assets/game.js` 50 字节。chunks 分包为 `cocos-js/chunks/game.js` 52,728 字节。
3. 冷启动加载证据：用户 2026-12-27 20:31 在开发者工具「清除缓存→全部清除」后 Ctrl+R 重新编译，控制台截图（1,107,510 字节，SHA256 `743fb6077af26a67ec94601c52dd613227834808006d2eae29936b29cdf99b56`，转录见 `013-closure-coldstart-transcript.txt`）原文：
   - `[CC Subpackage] wasm assets loaded`
   - `[CC Subpackage] wasm chunks loaded`
   - `LoadScene db://assets/E4Integration.scene: 24.659912109375 ms`
   - 随后 ENV/BASE-CONFIG/CONTACT-ENTER/LAND-JUDGE/CLIPS verified count=6/READY qi=30。
   开发者工具 2.02.2609250 Stable，基础库 3.18.3。截图中两条黄色警告如实记录：HarmonyOS 平台提示；`Read json failed: cachelist.json`（清缓存后出现，之后分包加载与 READY 正常）。
4. `physicsWorld=i` 继续标记 UNVERIFIED，不改名、不推断为 BulletWorld。
5. 本节证据为 game.json 声明 + WASM 文件实际位置/字节/哈希 + 冷启动控制台分包加载行三者一致，不以 READY/qi/接触日志单独代替。

## D. 开发者工具动作证据

原始日志 `013-v15-devtools-log.txt` 保留不变：71731 字节，SHA256 `8a6229d373b5df880e321efec634c44e0b6d36814eb65902924c0fe0d2b5975d`，EXPORT total=787 exported=787 dropped=0 complete=true。更正旧数：日志文件实际 789 行（787 条记录加 EXPORT-BEGIN/EXPORT-END 两行），013 报告写的 788 行少算一行，本轮更正，日志本体未改。

动作直接证据（摘录见 `013-closure-action-excerpt.txt`，行号为日志文件行号）：

- 跳跃两跳：第 282 行 INPUT control=jump action ok mode=air，第 283 行 IMPULSE kind=jump vy=6.5 count=1，第 289 行 LAND-JUDGE support=true；第 303–304 行第二跳 vy=6.5 count=2，第 311 行 LAND-JUDGE support=true。
- 落地：LAND-JUDGE 共 6 次，support=true 3 次（初始落地与两跳落地），support=false 3 次（移动中无脚下支撑）。
- 摇杆：INPUT control=joystick 6 次，VECTOR 728 条，方向向量连续变化与操作对应。
- 碰撞：CONTACT-ENTER 6 次、CONTACT-EXIT 10 次，含 Ground 接触法线与位置原始数据。
- diagnosticError：日志中 diagnosticError 及 DIAGNOSTIC_* 错误码出现次数均为 0，ERROR 出现 0 次，原始计数见 `013-closure-diagnostic-summary.txt`。冷启动截图控制台亦无红色错误（仅上述两条黄色警告）。
- 六 Clip verified count=6、qiInitial=30、topHit:null 关闭、burstCost=60，保持原结论。

## 验收标准逐项（执行者自查，不自宣通过）

1. 主包字节数有原始构建产物支持：3,656,836 字节逐文件实测。MiB 口径 ≤3.5 MiB（余量 13,180 字节）、≤4 MiB；十进制口径 3.6568 MB >3.5 MB、<4 MB。口径判定交 ChatGPT。
2. 音频：本轮结果明确标注仅代表无音频临时测试包，不与正式预期混用。正式音频配置未实证。
3. Bullet WASM 文件、分包声明、实际位置、字节数、冷启动加载证据一致。
4. 跳跃、落地、摇杆、碰撞均有日志行号级直接证据。
5. 六 Clip、787/787、qiInitial=30、topHit:null 关闭保持原结论；日志行数更正为 789。
6. physicsWorld=i 继续 UNVERIFIED。
7. 新增证据归档：本报告、package-computation、preset-config、action-excerpt、diagnostic-summary、coldstart-transcript、compute-packages 脚本、任务书原文、Gemini 复审原文、变更文件 SHA256 清单。构建产物 zip 与冷启动截图本体已入仓并取回核对一致（见 A3/C3）。
8. CURRENT-STATUS.md 同步更新，不提前宣布主包目标通过或真机 E4 放行。

## 禁止范围遵守

未修改正式工程，未合并 V14 隔离工程，未修改生产逻辑/物理参数/玩法规则/角色资源/场景，未开启 topHit:null，未启用 OPEN-14，未改变冻结配置，未换 Bullet 后端。未用依赖分析估算、Gemini 意见或执行者自述冒充构建证据；Gemini 复审仅作参谋。

## 检察官十条逐项核对

1. 逐文件逐行查（含适配器内部）：产物 76 文件逐个字节+SHA256；配置查到 builder/wechatgame/engine 三处原文与产物 settings.json。结论：已查。
2. 证据来源真不真：主包数来自用户回传真实构建产物逐文件求和，并与依赖分析截图（76 文件/3.49/459/52/3.99）交叉一致；不以估算冒充实测。结论：来源真实。
3. 每个失败分支追问后续执行：本轮无生产代码变更；计算脚本对缺 game.json、WASM 缺失、WASM 不在分包三种失败均 exit 非 0（合成夹具故障注入验证：正常夹具 exit=0，分包声明为空夹具 exit=3）。结论：已注入验证。
4. 失败不被后续成功覆盖：cachelist 警告、audio 未实证、十进制口径超 3.5 MB、余量枯竭均保留在报告内，未被 READY 成功覆盖。结论：保留。
5. 失败向上传播进安全状态：不适用生产状态；证据缺口（正式音频）已上升为结论上限的一部分，不放行真机。结论：已传播到结论。
6. 异常处理不二次抛错：计算脚本只读 zip，不写产物；异常以 exit 码报告。结论：已查。
7. 测试替身打在正确层级：合成夹具只验证计算脚本本身，不冒充真实构建证据；真实数值只来自真实产物。结论：层级正确。
8. 参数有裁决依据：3.5/4 阈值来自任务书；MiB 与十进制两种口径同时列出，不擅自选有利口径宣布通过。结论：待 ChatGPT 裁决口径。
9. 状态完整生命周期：topHit:null、qiInitial=30、physicsWorld=i UNVERIFIED 状态与基线一致，未被本轮改动。结论：一致。
10. 测试不手动重写生产回调：本轮零生产代码、零测试替身冒充组装。结论：不适用，已声明。

机器门禁：gate-check.sh 输出与退出码见 `013-closure-gate.log`。

## 未验证与风险

- 真机 E4 未测；本任务通过也不自动授权真机。
- 恢复 audio 后的正式包体未实证，余量仅 13,180 字节（MiB 口径），高危。
- 擦除模块结构（experimentalEraseModules）为实验选项，长期兼容性未验证。
- physicsWorld 全名 UNVERIFIED。
- v15 输入 zip、构建产物 zip 与冷启动截图本体均已入仓（013-closure-V14-E4-WX-v15-preset.zip / 013-closure-wechatgame-build.zip / 013-closure-coldstart-console.jpg），取回核对字节数与 SHA256 与本地一致。
