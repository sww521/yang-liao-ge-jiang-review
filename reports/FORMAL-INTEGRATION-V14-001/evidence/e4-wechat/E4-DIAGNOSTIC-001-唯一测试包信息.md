任务: YLJ-V14-E4-DIAGNOSTIC-001 主角羊 resources 分包真机首屏诊断 V1.0
任务基线 HEAD: 162e4c94a58924e215691a1d30ec093c87b4a21e（list_commits现场核对为仓库当前HEAD）
014施工基线: e7495b7fc94a9d675190473f21f96ce117804645
014构建/报告提交: 8d61f9fd301d771c684917143534970156e8d5a6
审查仓库: sww521/yang-liao-ge-jiang-review
冻结边界: FL-01~FL-04冻结; qiInitial=30; topHit:null关闭; OPEN-14未启用; 正式工程零修改零合并零发布; 六Clip不删不降级; 不引入音频资源/不裁决音频格式。
证据等级: 本文件为准备阶段材料。开发者工具证据 != 真机E4证据; 真机未执行前全部标UNVERIFIED, 不自宣通过。

# E4-DIAGNOSTIC-001 唯一测试包信息

## 唯一指定包（只测这一个, 禁止混测）
- 文件名: 014-wechatgame-build.zip
- 仓库路径: reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/014-wechatgame-build.zip
- 字节: 1041355
- SHA256: fd1777f595d9bc75e7f66d490b5bb6fc101a1d45ee19ec5d5c3051bd10a5b4d9
- 构建来源: Creator 3.8.6 微信小游戏构建产物（014轮, 用户Windows构建）, 单场景E4Integration, Bullet WASM分包, nativeCodeBundleMode=wasm, audio模块开
- 包内顶层: wechatgame/（75个文件, 解压总字节4117103, 另目录条目不计字节）
- 导入方式: 解压后在微信开发者工具导入 wechatgame 文件夹本身（不是导入zip, 不是导入Creator工程）, 编译后用预览二维码扫码真机。禁止上传体验版/提交审核/发布（本任务未授权）。

## 为什么不能用预置工程重构（关键防混测）
- V14-E4-WX-v16.1-preset.zip（176472字节, SHA256 6c7a8072c4f37bfb7c93842c49943c33838fb98f09472c1db1caeb30587a2d71）只是014构建输入, 不是本轮测试包。
- 现场核查: 预置包内 project/assets/resources.meta 的 userData.bundleConfigID="default", builder.json bundleConfigs=[]。即 resources 改小游戏分包是014时在Creator Bundle配置界面单独设置的, 该设置不随预置包完整复现。
- 若拿预置包重新构建, resources可能回到主包, 测的就不是014方案。故本轮禁止重构, 只用014构建产物原样导入。重新构建须另立任务并重新核算全清单/SHA。

## 分包账（现场从zip逐文件重算, 见分包与资源清单.txt）
- 主包: 23文件 2183250字节
- subpackages/resources/: 49文件 1411927字节（主角羊模型+六Clip所在分包）
- cocos-js/assets/: 2文件 469198字节, 其中 bullet.release.wasm.wasm 469148字节 SHA256 7a6055984d238df71a0461f9d2ae3b90155e8c937a1e4d52226f34d6d7760922（与014记录一致）
- cocos-js/chunks/: 1文件 52728字节
- 合计: 75文件 4117103字节

## game.json分包声明（包内原文, 与目录一致）
subpackages: resources->subpackages/resources/ ; __ccWasmAssetSubpkg__->cocos-js/assets/ ; __ccWasmChunkSubpkg__->cocos-js/chunks/
deviceOrientation=landscapeRight; networkTimeout.downloadFile=500000（包内原值, 本轮不改）。

## 诊断身份与日志能力（014已验证, 本轮不改生产逻辑）
- 开发者工具LOG（014-devtools-log.txt）: EXPORT 861/861 dropped=0 complete=true; CLIPS verified=idle/charge/sprint/landing/respawn_sheepish/intro count=6; READY qi=30; BASE-CONFIG topHit:null qiInitial=30 burstCost=60; diagnosticError出现0次。
- 画面标签: 加载成功后显示READY; 模型失败显示 MODEL-FAIL formal sheep not loaded; 动画失败显示 ANIM-FAIL ...; 失败时ready保持关闭（源码ProductionAssembly.loadSheep/initAnimationThenReady现场核查）, 不是静默失败。无重试按钮, 恢复路径=退出重进/清缓存后重进（见操作说明异常恢复）。
- LOG按钮: 点LOG导出到剪贴板（真机粘贴回传）。每轮必须导出, 并注明轮次编号。
- 计时口径（防误读）: LOG内 t= 是场景启动后累计毫秒（nowMs逐帧累加）, ENV/MODEL loading为t=0附近, MODEL loaded与READY的t差=场景内羊加载段耗时, 含resources分包在场景启动后的加载等待; 它不含扫码后主包下载/引擎启动段。故每轮同时记录: (1)录屏外部计时 扫码/点开->羊完整出现, 扫码/点开->READY可操作; (2)LOG内 MODEL loaded t 与 READY t。两口径分开写, 不得互相替代。

## 已知限制（先说清, 不等老登挑）
1. 预览二维码真机 != 正式发布版首次安装。预览包经开发者工具上传后由手机下载, 与正式版分包下载/缓存路径可能不同; 本轮结论上限=预览真机环境下分包首屏诊断, 正式版首次安装仍UNVERIFIED。
2. physicsWorld在压缩构建下为压缩名（014 LOG physicsWorld=i）, BulletWorld全名继续UNVERIFIED, 不以接触日志冒充顶撞收益/冲量/木箱结算。
3. 六Clip为加载核验verified count=6; respawn_sheepish未接播放触发（既有停点）, 不宣称六Clip全部实际播放。
4. 音频: 无批准音效清单/资源, 本轮不测音效触发, UNVERIFIED。
