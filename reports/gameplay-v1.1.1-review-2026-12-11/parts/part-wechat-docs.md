# 《羊了个犟》V1.1.1 微信官方文档核查记录

- 核查日期：2026-12-11
- 核查范围：微信开放文档小游戏官方页面原文（逐页打开阅读）；未用博客、社区旧帖替代官方结论。站内搜索仅用于定位官方页面，搜索摘要不作为结论依据。
- 项目对照背景：微信小游戏，Cocos Creator 3.8.6，3D 毛绒羊环岛；原估算美术+引擎 3.51–4.51MB[估算]、Draw Call 约 107[估算]、真机数据为零；3.5MB 为项目内部余量目标，不是官方限制（本次核查未在官方页面读到 3.5MB 这一数字）。
- 标注口径：**官方明确规定**＝打开的官方页面原文明确写明；**待验证**＝本次打开的官方页面未写明、或官方页面之间互相矛盾、或需真机/后台实测才能确认。关键数字尽量引用原文表述（官方原文多用「M」，本文照录，不擅自换算为 MB/MiB）。

## 一、核查页面清单

| # | URL | 页面标题 | 访问结果 | 核查日期 |
|---|---|---|---|---|
| 1 | https://developers.weixin.qq.com/minigame/dev/guide/ | 开发指南（小游戏介绍） | 成功打开，读原文 | 2026-12-11 |
| 2 | https://developers.weixin.qq.com/minigame/dev/guide/base-ability/subPackage/useSubPackage.html | 分包加载 | 成功打开，读原文 | 2026-12-11 |
| 3 | https://developers.weixin.qq.com/minigame/dev/guide/performance/perf-high-performance.html | 高性能模式 | 成功打开，读原文 | 2026-12-11 |
| 4 | https://developers.weixin.qq.com/minigame/dev/guide/performance/perf-overview | 概述（性能优化） | 成功打开（由开发指南「性能优化概述」链接进入） | 2026-12-11 |
| 5 | https://developers.weixin.qq.com/minigame/dev/guide/performance/perf-action-memory-overview | 内存调优 | 成功打开（由运行性能概述「内存调优」链接进入，即任务所指性能优化栏目下的内存调优页） | 2026-12-11 |
| 6 | https://developers.weixin.qq.com/minigame/dev/guide/performance/perf-action-memory-dev-profile | 开发阶段内存调优 | 成功打开（由高性能模式页「优化内存」链接进入） | 2026-12-11 |
| 7 | https://developers.weixin.qq.com/minigame/dev/guide/performance/perf-high-performance-plus | 高性能+模式 | 成功打开（由高性能模式页链接进入） | 2026-12-11 |
| 8 | https://developers.weixin.qq.com/minigame/dev/api/base/subpackage/wx.preDownloadSubpackage.html | wx.preDownloadSubpackage | 成功打开（由分包加载页链接进入） | 2026-12-11 |
| 9 | https://developers.weixin.qq.com/minigame/dev/api/base/subpackage/wx.loadSubpackage.html | wx.loadSubpackage | 成功打开（由分包加载页链接进入） | 2026-12-11 |
| 10 | https://developers.weixin.qq.com/minigame/dev/guide/base-ability/independent-sub-packages.html | 独立分包 | 成功打开（站内搜索定位后打开原文） | 2026-12-11 |
| 11 | https://developers.weixin.qq.com/minigame/dev/guide/performance/perf-action-runtime-overview | 概述（运行性能） | 成功打开（由性能优化概述链接进入） | 2026-12-11 |
| 12 | https://developers.weixin.qq.com/minigame/dev/guide/performance/perf-action-start2 | 如何提升启动速度 | 成功打开（由性能优化概述链接进入） | 2026-12-11 |
| 13 | https://developers.weixin.qq.com/minigame/dev/guide/performance/perf-action-start-parallel-download | 并行下载能力 | 成功打开（由启动速度页链接进入） | 2026-12-11 |
| 14 | https://developers.weixin.qq.com/minigame/dev/guide/base-ability/file-system | 文件系统 | 成功打开（由开发指南链接进入） | 2026-12-11 |
| 15 | https://developers.weixin.qq.com/minigame/dev/guide/base-ability/storage | 本地缓存 | 成功打开（由开发指南链接进入） | 2026-12-11 |
| 16 | https://developers.weixin.qq.com/minigame/dev/guide/base-ability/network | 使用说明（网络） | 成功打开（由开发指南链接进入） | 2026-12-11 |
| 17 | https://developers.weixin.qq.com/minigame/dev/guide/performance/perf-action-memory-gc | 垃圾回收 | 成功打开（由运行性能概述链接进入） | 2026-12-11 |
| 18 | https://developers.weixin.qq.com/minigame/dev/guide/performance/perf-action-texture-compression | 资源纹理压缩 | 成功打开（由运行性能概述链接进入） | 2026-12-11 |
| 19 | https://developers.weixin.qq.com/minigame/dev/guide/performance/perf-action-device-monitor | 真机性能监控工具 | 成功打开（由性能优化概述链接进入） | 2026-12-11 |
| 20 | https://developers.weixin.qq.com/minigame/dev/guide/performance/diskspace | 空间提升 | 成功打开（由文件系统页链接进入） | 2026-12-11 |
| 21 | https://developers.weixin.qq.com/minigame/dev/guide/base-ability/game-engine-plugin | 游戏引擎插件 | 成功打开（由启动速度页链接进入） | 2026-12-11 |
| 22 | https://developers.weixin.qq.com/minigame/dev/api/base/performance/wx.triggerGC.html | wx.triggerGC | 成功打开（由垃圾回收页链接进入） | 2026-12-11 |

## 二、A 包体限制

| 核查项 | 结论 | 标注 | 来源（标题 / 链接 / 日期） |
|---|---|---|---|
| 主包限制 | 原文：「主包不超过 4M」。启动性能页亦写「首包大小限制不超过 4M」。Cocos 手册的 4MB 说法与微信官方原文一致（官方单位写作「4M」）。 | 官方明确规定 | 分包加载 https://developers.weixin.qq.com/minigame/dev/guide/base-ability/subPackage/useSubPackage.html ；如何提升启动速度 https://developers.weixin.qq.com/minigame/dev/guide/performance/perf-action-start2 ；2026-12-11 |
| 所有分包总量限制 | 原文：「整个小游戏所有主包+分包大小不超过 30M」；启动性能页表述为「小游戏目前所有分包总大小限制不超过 30M」。 | 官方明确规定 | 分包加载（同上）；如何提升启动速度（同上）；2026-12-11 |
| 单个普通分包限制 | 原文：「单个普通分包不限制大小」（仍受总量 30M 约束）。 | 官方明确规定 | 分包加载（同上）；2026-12-11 |
| 单个独立分包限制 | 原文：「单个独立分包不超过 4M」。独立分包页补充：可有多个独立分包、只对冷启动有效、不能依赖主包和其他分包内容、普通分包的所有限制对独立分包有效。 | 官方明确规定 | 分包加载（同上）；独立分包 https://developers.weixin.qq.com/minigame/dev/guide/base-ability/independent-sub-packages.html ；2026-12-11 |
| 分包数量限制 | 本次打开的分包加载页、独立分包页均未写分包个数上限；仅独立分包页写「一个小游戏中可以有多个独立分包」。不得据此断言「数量不限」。 | 待验证 | 分包加载、独立分包（同上）；2026-12-11 |
| 远程资源是否计入包体 | 本次打开的官方页面未出现「远程/CDN 资源不计入包体」的明确原文。文件系统页只区分「代码包文件：项目目录中添加的文件」与「本地文件：通过调用接口本地产生，或通过网络下载下来，存储到本地的文件」，并建议「内容较大或需要动态替换的文件，不推荐添加到代码包中，推荐在小游戏启动之后再用下载接口下载到本地」。由此只能推论远程下载文件不属于代码包文件，官方是否另有总量口径未核实。 | 待验证（有官方旁证，未读到明确原文） | 文件系统 https://developers.weixin.qq.com/minigame/dev/guide/base-ability/file-system ；2026-12-11 |
| 首次下载机制 | 分包：首次启动先下载必要的「主包」，开发者可在主包内触发其它分包下载，「把首次启动的下载耗时分散到游戏运行中」。独立分包路径启动时「客户端会仅下载独立分包并启动游戏，不会下载主包」。引擎插件：首次启动若本地已有同类别引擎插件可直接复用或增量下载。 | 官方明确规定 | 分包加载、独立分包（同上）；游戏引擎插件 https://developers.weixin.qq.com/minigame/dev/guide/base-ability/game-engine-plugin ；2026-12-11 |
| 后续缓存机制 | 并行下载页：并行下载完成后再调用 wx.loadSubpackage，「会从缓存中直接加载」；未完成则复用下载任务、不重复发起网络请求。文件系统页：本地缓存文件与本地用户文件的清理时机跟代码包一样，「只有在代码包被清理的时候会被清理」；本地缓存（storage）同理。但小游戏代码包本身的缓存有效期、版本更新检查时机，本次打开的小游戏官方页面未写明（站内搜索只定位到小程序运行时页面，未拿小程序口径冒充小游戏结论）。 | 部分官方明确规定；代码包缓存/更新细则待验证 | 并行下载能力 https://developers.weixin.qq.com/minigame/dev/guide/performance/perf-action-start-parallel-download ；文件系统、本地缓存 https://developers.weixin.qq.com/minigame/dev/guide/base-ability/storage ；2026-12-11 |
| 分包预下载（API） | 分包加载指南页写：「分包预加载，基础库版本 3.4.9 及以上版本支持」，wx.preDownloadSubpackage 只下载不执行，之后需 wx.loadSubpackage 执行。但 wx.preDownloadSubpackage 的 API 页写的是「基础库 2.27.3 开始支持」、参数只有 packageType 且「目前只开放了下载 worker 分包的能力，还不支持下载普通类型的分包」。两页互相矛盾，普通分包预下载到底哪个基础库可用、参数形态如何，以哪页为准，本次无法判定。 | 待验证（官方页面互相矛盾） | 分包加载（同上）；wx.preDownloadSubpackage https://developers.weixin.qq.com/minigame/dev/api/base/subpackage/wx.preDownloadSubpackage.html ；2026-12-11 |
| 分包并行下载（配置） | game.json 配置 parallelPreloadSubpackages，平台在启动网络空闲时将配置分包与主包同时下载；仅作用于正式版；仅支持代码分包资源、不支持游戏自有资源；对首帧耗时有微小影响。官方实验称可交互耗时降低约「0.5～2s」。该页未写最低基础库/客户端版本。 | 官方明确规定；最低版本待验证 | 并行下载能力（同上）；2026-12-11 |
| 分包最低版本 | wx.loadSubpackage：「基础库 2.1.0 开始支持」；2.1.0 以下不存在该方法，需用 require 触发入口，老客户端由后台编译整包兼容代码下载整包启动；「微信 6.6.7 以下客户端开发版/体验版因历史兼容问题无法打开分包小游戏，正式发布版不受影响」。独立分包：「微信客户端 7.0.13，基础库 2.12.1 及以上版本开始支持」，低版本默认主包启动。开放数据域目录不能设为分包或置于分包下。 | 官方明确规定 | 分包加载、wx.loadSubpackage https://developers.weixin.qq.com/minigame/dev/api/base/subpackage/wx.loadSubpackage.html 、独立分包（同上）；2026-12-11 |
| 高性能模式最低版本 | 见 B 节：微信 >= 8.0.18 且 iOS >= 14；高性能+ 微信 >= 8.0.45。 | 官方明确规定 | 高性能模式、高性能+模式（见 B）；2026-12-11 |

**对本项目的对照**：原估算 3.51–4.51MB[估算] 若全部进主包，上限情形超过官方「主包不超过 4M」，必须分包或远程化；总量 30M 对当前估算不是瓶颈。3.5MB 只是内部余量目标，官方主包线是 4M，两者不要混写。引擎插件可让引擎部分单独缓存/增量下载，但本次未核实 Cocos Creator 3.8.6 导出默认是否启用、启用后主包体积如何计量，属待验证。

## 三、B 高性能模式

| 核查项 | 结论 | 标注 | 来源（标题 / 链接 / 日期） |
|---|---|---|---|
| 是什么 | 「iOS 高性能模式」，官方称「游戏经过简单的适配，将大幅提升性能」。高性能+页解释原理：高性能模式运行在独立进程（iOS 提供的能力）；高性能+保留独立进程、把渲染挪回微信进程。普通模式下 iOS 小游戏与微信同进程（内存调优页、运行性能概述均有此表述）。 | 官方明确规定 | 高性能模式 https://developers.weixin.qq.com/minigame/dev/guide/performance/perf-high-performance.html ；高性能+模式 https://developers.weixin.qq.com/minigame/dev/guide/performance/perf-high-performance-plus ；内存调优 https://developers.weixin.qq.com/minigame/dev/guide/performance/perf-action-memory-overview ；2026-12-11 |
| 适用条件 | 仅 iOS。微信版本须 >= 8.0.18，iOS 系统 >= 14；低版本只能进普通模式，「业务代码仍需对普通模式保持兼容」。官方称截止 2024 年 1 月满足条件的用户占比 96%。安卓无此模式（判断属性安卓下不存在，调试面板说明「仅 iOS，安卓端无变化」）。 | 官方明确规定 | 高性能模式（同上）；2026-12-11 |
| 与普通模式区别（性能） | 官方水族馆用例：iPhone 11 Pro Max 高性能模式 12000 条鱼 48～50 帧，普通模式 10～15 帧；安卓 Mi 10 为 35～39 帧。此为官方示例数据，不代表本项目帧率。 | 官方明确规定（官方示例） | 高性能模式（同上）；2026-12-11 |
| JS 引擎影响 | 运行性能概述：iOS 普通模式逻辑层用 JavaScriptCore、无 JIT，效率低于 Android。高性能模式页未明确写「开启 JIT」或更换 JS 引擎，只写必须开启 JS 严格模式、严格模式下原本不报错的调用会报错。是否 JIT 本次未在官方原文读到，不得断言。 | 普通模式 JSC 无 JIT 为官方明确规定；高性能模式 JS 引擎/JIT 待验证 | 概述（运行性能）https://developers.weixin.qq.com/minigame/dev/guide/performance/perf-action-runtime-overview ；高性能模式（同上）；2026-12-11 |
| 如何开启（申请/配置） | 两步：①登录微信公众平台 → 首页游戏能力地图 → 研发能力 →「生产提效包」→ 开通高性能模式（即需在后台开通开关）；②game.json 配置 iOSHighPerformance 为 true。去掉开关可回退普通模式。可在开通页设置高性能模式最低可用 iOS 版本。判断运行时：GameGlobal.isIOSHighPerformanceMode。 | 官方明确规定 | 高性能模式（同上）；2026-12-11 |
| 内存影响（更严格） | 同页两处数字不一致：准备工作处写「6s/7/8 等 2G RAM 机型的内存限制为 1G，7P/8P/iPhoneX/XSAMX/11 等 3G 以上内存机型的内存限制为 1.4G」；内存限制节写 2G RAM 机型 1G、3G 以上机型「1.5G（安全内存建议 1.2G~1.3G）」。官方并警告：没做好内存优化不建议开启，iOS 低端机易内存异常退出。1.4G 与 1.5G 以哪个为准待验证；保守口径应按较低的 1.4G 峰值、并参考安全建议 1.2G~1.3G 规划。 | 官方明确规定但同页数字矛盾，确切上限待验证 | 高性能模式（同上）；2026-12-11 |
| 接口限制 | iOS 高性能模式暂不支持 GameServerManager、RecorderManager（支持中）、VideoDecoder。 | 官方明确规定 | 高性能模式（同上）；2026-12-11 |
| 渲染限制与注意事项 | 压缩纹理：高性能模式不支持 ETC 和 PVRTC，只剩 ASTC 和 ETC1（与纹理压缩页 iOS 表「ASTC、PVRTC、ETC1(仅高性能模式)」对照看，PVRTC 在高性能模式不可用）。iOS 14 抗锯齿限帧问题（20～40 fps）及 iOS 14.0～15.3 共享 buffer 性能问题；已适配引擎含「Cocos Creator：2.x 版本 >= 2.4.9，3.x 版本 >= 3.4.2」，本项目 3.8.6 在已适配范围内（仍需真机验证）。WebGL2 iOS 15 起支持但低版本基本不可用，官方建议先关、如开启建议判断 >= iOS 15.5。stencil 属性与 Web 标准对齐、默认开启差异可能导致图片空白。调试模式下只能拿到 fps，DrawCall、Memory 需用引擎自带调试面板；数据助手侧内存与 DrawCall 数据在高性能模式发布后同样会不准。 | 官方明确规定 | 高性能模式（同上）；资源纹理压缩 https://developers.weixin.qq.com/minigame/dev/guide/performance/perf-action-texture-compression ；2026-12-11 |
| 高性能+模式（顺带核查） | 在高性能模式基础上升级：微信 >= 8.0.45（低版本降级为高性能模式）、iOS >= 14；game.json 同时配 iOSHighPerformance 与 iOSHighPerformance+ 为 true；官方称 GPU 使用率降低 30%、进程内存消耗降低 100～150M、WebGL2 iOS 全版本支持；iOS 14 需客户端 8.0.49 起才支持高性能+，否则回退高性能模式。对 Cocos 等引擎适配较好。 | 官方明确规定 | 高性能+模式（同上）；2026-12-11 |

**对本项目的对照**：Draw Call 约 107[估算]、真机数据为零，现阶段不能凭官方示例推断本项目在高性能模式下的帧率；开启前置条件是内存峰值先摸清并压到官方限制以内，且普通模式兼容不能丢。Cocos 3.8.6 已在官方已适配列表内，但 iOS 14/15 真机表现仍待实测。

## 四、C 内存调优

| 核查项 | 结论 | 标注 | 来源（标题 / 链接 / 日期） |
|---|---|---|---|
| 内存上限口径（iOS 普通模式） | 内存调优页只给机制不给数字：iOS 小游戏与微信同进程，两者总内存达到 OOM 阈值易被系统 KILL；阈值以配图呈现，正文无具体数值。运行性能概述：iOS 与微信同进程、「对于内存 OOM 限制则更为苛刻」。 | 机制为官方明确规定；具体数值待验证 | 内存调优、概述（运行性能）（同上）；2026-12-11 |
| 内存上限口径（iOS 高性能模式） | 有数字但同页矛盾：2G RAM 机型 1G；3G 以上机型一处 1.4G、一处 1.5G（安全建议 1.2G~1.3G）。见 B 节。 | 待验证（官方同页矛盾） | 高性能模式（同上）；2026-12-11 |
| 内存上限口径（Android） | 本次打开的官方页面未给出 Android 内存上限数字。运行性能概述仅写 Android 使用独立进程；内存调优页称 Android 基本极少低内存（<1G）设备、iOS 低档机型约占 10%–15%。 | 待验证 | 概述（运行性能）、内存调优（同上）；2026-12-11 |
| 内存警告机制 | 系统内存紧张时产生 wx.onMemoryWarning 回调；「连续多次收到系统内存告警时会主动进行小程序的销毁」（内存调优页原文用词为「小程序」）。运行性能概述建议在 wx.onMemoryWarning 告警时采取更积极的释放策略。wx.onMemoryWarning 的小游戏 API 页（参数 level、最低基础库等）本次未打开到小游戏版原文，细节待验证，不引用小程序版页面冒充。 | 机制为官方明确规定；API 细节待验证 | 内存调优、概述（运行性能）（同上）；2026-12-11 |
| 回收机制 | Canvas/Image 的客户端纹理储存在 JS 对象被回收前不回收；wx.triggerGC() 可加快触发 JavaScriptCore GC，但「并不能保证调用后马上触发回收」，官方建议每局开始或结束触发。对象池减少临时创建、注意 GC 造成的卡顿。 | 官方明确规定 | 垃圾回收 https://developers.weixin.qq.com/minigame/dev/guide/performance/perf-action-memory-gc ；wx.triggerGC https://developers.weixin.qq.com/minigame/dev/api/base/performance/wx.triggerGC.html ；概述（运行性能）；2026-12-11 |
| 官方建议的优化手段 | 提前规划美术资源（尺寸/像素精度/音效采样率）；按设备能力适配（wx.getSystemInfoSync 的 model/benchmarkLevel）；资源尽快释放、告警时积极释放；纹理压缩（移动设备推荐 ASTC；官方实验称图形内存约降低 70%，为官方示例）；图集合并、渲染合批降低 DrawCall；降低模型复杂度、LOD；对象池；worker 分担异步任务；计算转 GPU；控制计算复杂度与频率、wx.setPreferredFramesPerSecond 限帧防发烫。 | 官方明确规定（建议性） | 概述（运行性能）、资源纹理压缩（同上）；2026-12-11 |
| 如何查看内存（工具） | ①微信开发者工具 Performance 与 Memory（JS Heap、GPU Memory、堆快照；建议引擎导出时选调试模式；堆快照为 GC 后干净内存，Performance 记录不一定经 GC）；②Android 真机性能工具：微信 Android 7.0.7 及以上，开发版/体验版经胶囊按钮打开性能监控面板、Heap Snapshot、V8-CPU-Profile，可 Request Force GC 对比真实增长；③PerfDog（iOS 看微信进程 Memory Usage，Android 选小游戏进程）；④小游戏数据助手「数据-性能分析」看内存均值/分布/Crash 率，框架以 1 分钟间隔采样上报；⑤云测试服务检测内存。iOS 真机面板口径本次页面未单列，高性能模式下数据助手内存/DrawCall 不准（见 B）。 | 官方明确规定 | 开发阶段内存调优 https://developers.weixin.qq.com/minigame/dev/guide/performance/perf-action-memory-dev-profile ；真机性能监控工具 https://developers.weixin.qq.com/minigame/dev/guide/performance/perf-action-device-monitor ；内存调优、概述（性能优化）https://developers.weixin.qq.com/minigame/dev/guide/performance/perf-overview ；2026-12-11 |
| 如何查看内存（接口） | 本次打开的官方页面未读到可直接读取当前内存占用数值的 wx 接口；只有 wx.onMemoryWarning（告警）与 wx.triggerGC（促回收）。是否存在内存数值接口待验证。 | 待验证 | 内存调优、垃圾回收（同上）；2026-12-11 |

**对本项目的对照**：真机数据为零时，内存峰值与官方 1G/1.4G（或 1.5G）限制的距离完全未知；毛绒质感若靠大贴图，图形内存是官方点名的消耗大户，ASTC 纹理压缩与资源释放策略应在真机基线里一并量。Draw Call 约 107[估算] 是否超标，本次未找到官方阈值（评测标准页 404，见下），不能下结论。

## 五、D 其他相关官方限制（只写读到的）

| 核查项 | 结论 | 标注 | 来源（标题 / 链接 / 日期） |
|---|---|---|---|
| 网络并发 | wx.request、wx.uploadFile、wx.downloadFile 最大并发限制 10 个；wx.connectSocket 最大并发 5 个；默认超时 60s；进后台 5s 内未结束的请求回调 fail interrupted。远程资源下载需预先配置服务器域名（https/wss、ICP 备案等）。 | 官方明确规定 | 使用说明（网络）https://developers.weixin.qq.com/minigame/dev/guide/base-ability/network ；2026-12-11 |
| 本地缓存（storage）上限 | 同一微信用户、同一小游戏 storage 上限 10MB，用户维度隔离；清理时机跟代码包一致。 | 官方明确规定 | 本地缓存（同上）；2026-12-11 |
| 文件系统配额 | 本地缓存文件与本地用户文件共计最多 200MB；满足条件可申请提升至 1G（空间提升页：上传通用素材封面为开通条件，后台「生产提效包-空间提升」开通；设备空间告警时系统会按游戏粒度清理缓存）。本地临时文件不限制存储大小，但仅当前生命周期有效。 | 官方明确规定 | 文件系统、空间提升 https://developers.weixin.qq.com/minigame/dev/guide/performance/diskspace ；2026-12-11 |
| 启动性能参考值 | 官方称首屏打开留存率约 75%；代码包加载缩短到 4 秒内可减少约 40% 流失；内存问题退出占比约 2%、重度游戏 5%~8%。均为官方大盘数据，非硬性限制。 | 官方明确规定（统计口径） | 概述（性能优化）（同上）；2026-12-11 |
| 引擎插件版本要求 | 微信 7.0.7 及以上可体验插件分离；开发者工具 RC >= 1.02.1911181 或 Nightly >= 1.02.1911202、基础库 >= 2.9.0；支持整包及分包主包使用插件。 | 官方明确规定 | 游戏引擎插件（同上）；2026-12-11 |

## 六、无法访问页面清单

| 页面 | 入口 | 失败情况 | 日期 |
|---|---|---|---|
| 评测标准（运行性能概述页「评测标准」链接指向 perf-mersure.md） | 概述（运行性能）页内链接 | 打开失败，HTTP 404，页面不存在（链接疑似官方拼写错误 mersure）。因此官方性能评测阈值（DrawCall/内存/帧率标准线）本次未核实到原文，未用社区旧帖替代。 | 2026-12-11 |

除上表外，本次尝试打开的官方页面均成功。

## 七、尚未核实问题清单

1. 分包数量上限：官方分包页未写，待查官方其他页面或后台校验实测。
2. 远程/CDN 资源是否计入包体总量：未读到明确原文，只有文件系统页的分类旁证；若本项目走远程资源，需再核官方口径及域名/下载并发（10 个）对首屏的影响。
3. 代码包缓存有效期与版本更新检查时机（小游戏口径）：本次只核实到并行下载走缓存、本地文件随代码包清理；同步/异步更新细则未在小游戏官方页读到。
4. wx.preDownloadSubpackage 普通分包预下载：指南页（基础库 3.4.9、name 参数）与 API 页（基础库 2.27.3、仅 workers）矛盾，需真机/开发者工具实测或官方答疑确认后再决定是否采用。
5. 并行下载（parallelPreloadSubpackages）最低基础库/客户端版本：页面未写。
6. 高性能模式 3G 以上机型内存限制 1.4G 与 1.5G 哪个为准；Android 内存上限数字；iOS 普通模式 OOM 阈值数字（正文只有配图）。
7. 高性能模式 JS 引擎是否开启 JIT：官方原文未明确写，不得对外断言。
8. wx.onMemoryWarning 小游戏 API 细节（参数、最低基础库）及是否存在可读内存数值的接口：本次未打开到小游戏版原文。
9. 官方性能评测标准阈值（DrawCall 约 107[估算] 是否超标）：评测标准页 404，未核实。
10. Cocos Creator 3.8.6 导出微信小游戏时引擎插件、分包、纹理压缩的默认配置与体积计量方式：属引擎侧行为，不在本次微信官方文档核查内，需构建实测（本次未构建、未改工程）。
11. 本项目真机内存峰值、帧率、DrawCall 实测：真机数据为零，官方限制只能作对照线，不能替代实测。
