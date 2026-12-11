# 《羊了个犟》V1.1.2 勘误——官方文档核查线

- 核查日期：2026-12-12
- 核查范围：只读核查官方资料；不改任何工程、代码与资产。
- 对照对象：V1.1.1 主文档《yang-liao-ge-jiang-gameplay-v1.1.1.md》（下称「V1.1.1」），行号为该文件当前行号。
- 来源类型标注口径：官方明确规定／Cocos 官方手册说明／项目实测／项目估算／待验证。本文件无项目实测与项目估算新增结论；凡官方页面未写明或互相冲突者，一律标「待验证」。
- 引用方式：链接＋页面标题＋核查日期；原文要点以转述为主。

---

## 任务一：iOS 微信小游戏内存与性能优化指南（V1.1.1「未找到」表述勘误）

### 1. 核实结果

该指南在 Cocos Creator 3.8 官方手册中确实存在，V1.1.1「未找到／不存在或未被索引」的结论错误，须勘误。本次实际打开原文并读完全文。

- 来源：[IOS 微信小游戏内存与性能优化指南 | Cocos Creator](https://docs.cocos.com/creator/3.8/manual/zh/editor/publish/wechat-ios-optimize.html)，核查日期 2026-12-12。[Cocos 官方手册说明]
- 页面自述结构：高性能模式、运行时内存结构、内存问题诊断、内存优化技巧四部分；因内存问题在 Android 端表现良好、iOS 端反馈较多，本文只讲 iOS 端内存优化。[Cocos 官方手册说明]
- 页面文末注明由 Cocos 引擎官方技术支持团队提供。[Cocos 官方手册说明]

### 2. 原文要点（转述）

#### 2.1 高性能模式与普通模式差异

- 普通模式下，微信小游戏架构基于 C++ 渲染层模拟 Canvas 渲染，iOS 端性能表现较差。[Cocos 官方手册说明]
- 高性能模式改走微信内部 WebKit 运行游戏，即在浏览器内核环境中运行；兼容性、内存消耗、稳定性等方面须单独测试，不能复用普通模式的测试结果。[Cocos 官方手册说明]
- 高性能模式渲染性能与表现更好，但对内存要求更严格（见 2.3）。[Cocos 官方手册说明]
- 开通方式：先在微信公众平台开通高性能模式，再在 `game.json` 配置 `iOSHighPerformance` 为 `true` 进入高性能模式；去掉该开关可回退普通模式，便于两种模式对比。手册同时指向微信官方《高性能模式》文档看详细介绍与使用方法。[Cocos 官方手册说明]
- 进程名区别（诊断时用）：高性能模式进程名含 `WebContent`，普通模式含 `WeChat`。[Cocos 官方手册说明]

#### 2.2 JIT 相关说明

- 手册明确把 iOS 普通模式与 Android 的性能差距同 JIT 挂钩：同样的程序版本，与有 JIT 加速的 Android 相比，iOS 端相差甚远。[Cocos 官方手册说明]
- 高性能模式通过转用微信内部 WebKit 运行游戏，使 iOS 上的小游戏也能拥有 JIT 能力，从而大幅提升运行性能。[Cocos 官方手册说明]
- 手册转引微信小游戏官方文档的水族馆测试作例：同一场景在 iPhone 11 Pro Max 上，高性能模式约 49 FPS、普通模式约 13 FPS。此为手册转引的官方示例数据，不是本项目数据，不得写成本项目帧率结论。[Cocos 官方手册说明；本项目帧率待验证]
- 勘误含义：V1.1.1 第 6 章「高性能模式 JS 引擎是否开启 JIT：官方原文未明确写，不得对外断言」的口径，在 Cocos 3.8 手册层面已被本页明确写出（高性能模式拥有 JIT 能力）；但微信官方页面本身是否同口径，本次未在任务范围内复核微信页原文，引用时须注明出处是 Cocos 手册，不得冒充微信官方原文。[Cocos 官方手册说明；微信官方口径待验证]

#### 2.3 iOS 高性能模式内存限制及注意事项

- 内存上限（高性能模式语境下给出）：iPhone 6s/7/8 等 2G RAM 机型内存限制为 1G；iPhone 7P/8P/iPhone X/XR/XS Max（原文写作「XSAMX」，疑为排版问题，引用时保留存疑）/11 等 3G RAM 机型内存限制为 1.4G；应用内存占用一旦超过该阈值会被系统杀进程，开发者须保证内存峰值不超过该数值。[Cocos 官方手册说明]
- 注意事项一：高性能模式内存要求更严格；没做好内存优化不建议开启，否则 iOS 低端机容易内存异常退出；有内存问题先按本文技巧充分优化内存。[Cocos 官方手册说明]
- 注意事项二：高性能模式运行于浏览器内核环境，兼容性、内存消耗、稳定性须单独测试，不能复用普通模式测试结果。[Cocos 官方手册说明]
- 运行时内存结构（手册配图＋文字）：JavaScript Heap、WASM 资源、基础库和 Canvas、音频文件、GPU 资源等部分；基础库实际测试占用约 70M；主 Canvas 内存与宽高成正比；JavaScript Heap 通常看不出具体物理内存使用。[Cocos 官方手册说明]
- 内存优化技巧要点（以 iOS 高性能模式为例）：基础库约 70M 常驻、不可优化；引擎与主 Canvas 内存可通过渲染分辨率倍数、项目设置功能裁剪减少；脚本内存含引擎与业务代码及配置表数据，须开发者自优化；单个双通道音频实例可能约 20M，播完释放或精简为单通道；中文字体加载后至少大于 10M，尽量用系统字或 Bitmap/SDF 字体；图片在 iOS 端建议用 ASTC 压缩纹理并禁用动态合批以释放 image 资源内存，压缩纹理内存比 PNG 小超过 50% 但文件更大、增加包体，建议图片放小游戏分包或远程分包减小首包；TTF 文本渲染的 Canvas 缓存池引擎无回收机制，必要时改引擎释放或用 Bitmap 字体替代；JSON 等 JS 对象按引擎能力按需释放。[Cocos 官方手册说明]
- 边界：以上 1G/1.4G 是 Cocos 手册在高性能模式注意事项中给出的口径；普通模式 OOM 阈值、更高 RAM 机型的限制数值，本页未给出，仍为待验证，不得用 1G/1.4G 推及全部机型与两种模式。[待验证]

#### 2.4 Xcode Instruments／PerfDog／微信开发者工具内存分析方式

- 手册列出的常用 iOS 内存诊断工具共三个：Xcode 自带 Instruments、PerfDog、微信开发者工具；并提醒两种模式进程名不同（见 2.1）。[Cocos 官方手册说明]
- Xcode Instruments：Xcode 自带的应用运行时分析工具，同样适用于微信小游戏进程；用 Activity Monitor 选择对应设备的全部进程，进程列表刷新后输入 `webkit` 过滤，即可看各进程 CPU 与内存情况。[Cocos 官方手册说明]
- PerfDog：跨 iOS/Android/PC/主机平台的性能测试与分析工具（手册给出其官网链接）；选择对应的设置与进程名即可看相关性能数据；手册另指向微信官方《开发阶段内存调优》一文作参考。[Cocos 官方手册说明]
- 微信开发者工具：主要用其调试器跟踪内存。流程为进入调试界面、勾选 Memory 后刷新游戏、点录制按钮开始录制、结束录制后看结果；重点看 Main 波形图（逻辑帧调用栈）与 JS Heap 峰值曲线（内存增长变化），某时刻 JS Heap 增加时结合调用栈确认数据来源。[Cocos 官方手册说明]
- 微信开发者工具实时内存诊断（泄漏检测）：录制时柱状图出现表示内存块创建、消失表示释放；垃圾桶按钮可主动触发 JS 引擎 GC 加快回收；结束录制后选中区域可看未释放对象，在 Retainers 界面看对象引用关系，再结合代码逻辑判断是否泄漏。[Cocos 官方手册说明]
- 补充方式：高性能模式下 JavaScript Heap 含游戏逻辑代码内存，通常可打包 web-mobile 端、用 Mac 上 Safari 调试工具远程调试手机 Safari 的内存情况；但 JS Heap 通常无法看出具体物理内存使用。[Cocos 官方手册说明]

### 3. 来源标注汇总

| 结论 | 来源类型 | 出处（核查日期 2026-12-12） |
|---|---|---|
| 指南页存在，含高性能模式、内存结构、诊断、优化技巧四部分 | Cocos 官方手册说明 | 《IOS 微信小游戏内存与性能优化指南》https://docs.cocos.com/creator/3.8/manual/zh/editor/publish/wechat-ios-optimize.html |
| 高性能模式走 WebKit、拥有 JIT、须单独测试、进程名含 WebContent | Cocos 官方手册说明 | 同上 |
| 2G RAM 机型限制 1G、3G RAM 机型限制 1.4G、超阈值被系统杀进程 | Cocos 官方手册说明 | 同上 |
| Instruments／PerfDog／微信开发者工具三种诊断方式及操作要点 | Cocos 官方手册说明 | 同上 |
| 普通模式 OOM 阈值、更高 RAM 机型限制、本项目内存峰值与帧率 | 待验证 | 本页未给出／无项目数据 |

### 4. V1.1.1 原表述位置（grep 定位）

- 第 7 章「1. 核查页面清单」下「#### iOS 微信小游戏内存与性能优化指南的查找过程（任务第 4 项）」：第 658 行称在 3.8 手册中未找到该确切页面；第 660–663 行记录站外搜索、手册目录、Advanced Topics 目录、微信发布/分包/缓存三页均无此页的查找过程；第 665 行结论称该指南在 3.8 手册内不存在或未被索引。
- 第 7 章「5. D iOS 内存与性能指南要点」：第 730 行前提称 3.8 手册无 iOS 微信专用内存/性能指南页；第 734 行称已核查页面未给出 iOS 微信小游戏内存上限数字、来源标「未找到」；第 735 行称手册无 iOS 专用优化清单；第 736 行称内存上限、JIT、帧率等差异手册未给。
- 第 7 章「6. 无法访问页面清单」第 741 行：称该指南不是访问失败而是未找到确切页面。
- 第 7 章「7. 尚未核实问题清单」第 746 行第 1 项：称 iOS 内存上限、专用优化清单、与 Android 差异量化口径 3.8 手册无。
- 关联但不属本条错误：第 588 行「未找到官方阈值」指 Draw Call 阈值；第 721、725 行「未找到」分别指 Draw Call 官方阈值与 3D 物理刚体数量建议，与 iOS 指南无关，不随本条勘误改动。
- 关联待复核：第 7 章「2. A 微信发布与包体」第 684 行称微信构建选项列有「高性能模式」、手册仅指向微信官方文档未说明开启条件与收益——该行就《发布到微信小游戏》单页而言成立，但全手册已有本指南说明开启方式与注意事项，V1.1.2 引用时须补上本指南出处，避免读者误以为手册全无说明。

### 5. 修正后表述建议

> Cocos Creator 3.8 官方手册有专用页《IOS 微信小游戏内存与性能优化指南》（https://docs.cocos.com/creator/3.8/manual/zh/editor/publish/wechat-ios-optimize.html，核查日期 2026-12-12）[Cocos 官方手册说明]。V1.1.1「未找到该指南／手册无 iOS 专用清单／内存上限与 JIT 手册未给」的表述作废。按该页：普通模式基于 C++ 渲染层模拟 Canvas、iOS 性能差；高性能模式转用微信内部 WebKit 运行、拥有 JIT 能力、性能大幅提升，但内存要求更严格且须单独测试；高性能模式下 2G RAM 机型（iPhone 6s/7/8 等）内存限制 1G、3G RAM 机型（iPhone 7P/8P/X/XR/11 等）限制 1.4G，超阈值被系统杀进程，须保证内存峰值不超限；没做好内存优化不建议开启高性能模式。内存诊断可用 Xcode Instruments（Activity Monitor 过滤 webkit 进程，高性能模式进程名含 WebContent、普通模式含 WeChat）、PerfDog（选进程名看性能数据）、微信开发者工具（Memory 录制看 Main 调用栈与 JS Heap 峰值曲线，实时内存诊断看未释放对象与 Retainers 引用关系）。普通模式 OOM 阈值与更高 RAM 机型限制该页未给出[待验证]；本项目内存峰值与帧率无真机数据[待验证]，手册转引的水族馆测试帧率（iPhone 11 Pro Max 高性能约 49 FPS、普通约 13 FPS）不是本项目结论。

---

## 任务二：分包预下载冲突（wx.preDownloadSubpackage 版本与支持能力）

### 1. 核实结果

微信官方两页对 `wx.preDownloadSubpackage` 的说法互相冲突，本次复核冲突仍在（两页均成功打开读原文）。冲突未解前，该 API 对普通分包的预下载能力只能标「待验证」，首版普通分包加载以 `wx.loadSubpackage` 为基础方案。代码包并行下载的官方口径只指代码分包资源，不包括游戏自有（美术等）资源。

### 2. 原文要点（转述）

#### 2.1 分包加载指南页的说法

- 来源：[分包加载 - 微信开放文档](https://developers.weixin.qq.com/minigame/dev/guide/base-ability/subPackage/useSubPackage.html)，核查日期 2026-12-12。[官方明确规定]
- 「分包预加载」一节标注：基础库版本 3.4.9 及以上版本支持。[官方明确规定]
- 该节称 `wx.preDownloadSubpackage` 触发分包预下载，示例以普通分包名 `stage1` 为参数（`name` 字段），带 success/fail 回调与 `onProgressUpdate` 进度监听；预加载完成后需要使用 `wx.loadSubpackage` 执行分包代码。[官方明确规定]
- 该节明确区分两者：`wx.preDownloadSubpackage` 只下载代码包、不自动执行代码；`wx.loadSubpackage` 下载完代码包后会自动执行代码。[官方明确规定]
- 注：该节首句另有「触发分包的下载与加载、在加载完成后通知」的措辞，与紧随其后的「只下载不执行」区分句并存，引用时以区分句为准并注明首句措辞含混。[官方明确规定；措辞含混处待验证]

#### 2.2 wx.preDownloadSubpackage API 页的说法

- 来源：[wx.preDownloadSubpackage - 微信开放文档](https://developers.weixin.qq.com/minigame/dev/api/base/subpackage/wx.preDownloadSubpackage.html)（由分包加载指南页站内链接进入），核查日期 2026-12-12。[官方明确规定]
- 页首标注：基础库 2.27.3 开始支持，低版本需做兼容处理。[官方明确规定]
- 参数表只有 `packageType`（必填）与 success/fail/complete 回调，没有 `name` 参数；`packageType` 说明为目前仅支持填 `"workers"`，表示 workers 分包。[官方明确规定]
- 注意事项原文要点：目前只开放了下载 worker 分包的能力，还不支持下载普通类型的分包。[官方明确规定]
- 示例为先在 `game.json` 配置 workers 分包，再以 `packageType: "workers"` 预下载，下载成功后才能创建 worker；返回预下载任务实例，可监听进度。[官方明确规定]

#### 2.3 冲突点（逐项对照）

| 冲突项 | 分包加载指南页 | wx.preDownloadSubpackage API 页 | 标注 |
|---|---|---|---|
| 最低基础库版本 | 3.4.9 及以上支持（分包预加载） | 2.27.3 开始支持 | 待验证（官方页面互相矛盾） |
| 支持的分包类型 | 示例为普通分包（stage1），语境为普通分包预加载 | 只开放 worker 分包，还不支持普通类型分包 | 待验证（官方页面互相矛盾） |
| 参数形态 | `name`（分包名）＋回调＋进度 | `packageType`（仅 `"workers"`）＋回调，无 `name` | 待验证（官方页面互相矛盾） |
| 下载后是否执行 | 只下载代码包、不自动执行，之后用 `wx.loadSubpackage` 执行 | 未写执行语义（示例为下载后创建 worker） | 指南页口径为官方明确规定；普通分包场景是否成立待验证 |

- 两页同属微信开放文档小游戏部分，指南页内链直达该 API 页，冲突不能以「一页是小程序口径」解释；本次无法判定以哪页为准，须真机/开发者工具实测或官方答疑确认。[待验证]

#### 2.4 wx.loadSubpackage 的确切语义

- 来源：[wx.loadSubpackage - 微信开放文档](https://developers.weixin.qq.com/minigame/dev/api/base/subpackage/wx.loadSubpackage.html)（由分包加载指南页站内链接进入）及上引《分包加载》指南页，核查日期 2026-12-12。[官方明确规定]
- 基础库 2.1.0 开始支持，低版本需做兼容处理；功能为触发分包加载。[官方明确规定]
- 参数 `name` 必填，可填分包的 name 或 root；独立分包内填 `__GAME__` 表示加载主包；success/fail/complete 回调在参数表中均标必填。[官方明确规定]
- 返回 `LoadSubpackageTask`，可通过其 `onProgressUpdate` 获取下载进度（progress、已下载数据长度、预期总长度）。[官方明确规定]
- 语义：调用后触发分包的下载与加载，加载完成后 success 回调通知；下载完代码包后会自动执行代码（与 preDownload 只下载不执行相对）。[官方明确规定]
- 老版本兼容：基础库 2.1.0 以下不存在该方法，开发者改用 `require` 触发分包入口文件加载，老客户端由后台编译整包兼容代码下载整包启动；微信 6.6.7 以下客户端开发版/体验版无法打开分包小游戏，正式发布版不受影响。[官方明确规定]

#### 2.5 代码包并行下载的原文口径

- 来源：[并行下载能力 - 微信开放文档](https://developers.weixin.qq.com/minigame/dev/guide/performance/perf-action-start-parallel-download)，核查日期 2026-12-12。[官方明确规定]
- 能力定位：代码分包的并行下载能力，前提是游戏使用了代码分包；启动流程中平台在网络空闲时，把开发者在 `game.json` 的 `parallelPreloadSubpackages` 中配置好的代码分包提前到与主包同时下载。[官方明确规定]
- 后续加载：业务再调用 `wx.loadSubpackage` 加载该分包时，并行下载已完成则从缓存直接加载，未完成则复用下载任务、不重复发起网络请求。[官方明确规定]
- 范围限定原文要点：并行下载仅支持代码分包资源，不支持其他游戏自有资源的下载。即可并行预下载的对象只限代码包（代码分包），远程美术资源、游戏自有资源不在此能力范围内。[官方明确规定]
- 其他限定：仅作用于正式版小游戏；启动阶段额外网络请求对首帧耗时有微小影响、对可交互耗时有正向作用；官方实验称可交互耗时降低约 0.5～2s（官方实验口径，非本项目数据）。[官方明确规定]
- 该页未写最低基础库/客户端版本。[待验证]

### 3. 来源标注汇总

| 结论 | 来源类型 | 出处（核查日期 2026-12-12） |
|---|---|---|
| 分包预加载基础库 3.4.9+、`name` 参数、只下载不执行 | 官方明确规定（与 API 页冲突，整体待验证） | 《分包加载》https://developers.weixin.qq.com/minigame/dev/guide/base-ability/subPackage/useSubPackage.html |
| preDownload 基础库 2.27.3+、仅 `packageType: "workers"`、不支持普通分包 | 官方明确规定（与指南页冲突，整体待验证） | 《wx.preDownloadSubpackage》https://developers.weixin.qq.com/minigame/dev/api/base/subpackage/wx.preDownloadSubpackage.html |
| loadSubpackage 基础库 2.1.0+、触发下载与加载、下载后自动执行、可监听进度 | 官方明确规定 | 《wx.loadSubpackage》https://developers.weixin.qq.com/minigame/dev/api/base/subpackage/wx.loadSubpackage.html ；《分包加载》同上 |
| 并行下载仅支持代码分包资源、不支持游戏自有资源、仅正式版 | 官方明确规定 | 《并行下载能力》https://developers.weixin.qq.com/minigame/dev/guide/performance/perf-action-start-parallel-download |
| 普通分包预下载到底哪个版本可用、参数形态如何 | 待验证 | 两页冲突，须实测或官方答疑 |
| 并行下载最低基础库/客户端版本 | 待验证 | 并行下载页未写 |

### 4. V1.1.1 原表述位置（grep 定位）

- 已正确标待验证、无需勘误结论但 V1.1.2 应保留： 第 6 章「二、A 包体限制」第 552 行（分包预下载 API 两页矛盾、标待验证）；第 553 行（并行下载仅代码分包、不支持自有资源、最低版本待验证）；第 554 行（loadSubpackage 基础库 2.1.0 等）；第 6 章「七、尚未核实问题清单」第 613–614 行；第 12 章第 989–990 行同项复述。第 524–525、529 行仅为核查页面清单中的 URL 记录，无结论问题。
- 写成确定结论、须勘误：第 8 章「0. 已核实的官方口径」第 772 行称 `wx.preDownloadSubpackage`（基础库 3.4.9+）只预下载不执行并标「官方明确规定」——未提 API 页冲突，须降为待验证；第 9 章（架构十问）第 846 行称「基础库 3.4.9+ 可用 `wx.preDownloadSubpackage` 预下载[官方明确规定]」——同须降为待验证并给出 loadSubpackage 基础方案；第 10 章真机测试计划第 910 行版本兼容行称「该 API 需 3.4.9+」并标官方明确规定——须改为验证冲突口径的降级测试表述。
- 泛称「预下载」须逐处限定对象：第 8 章预算表第 800 行远程资源「非阻塞时机预下载」、第 801 行本地分包资源「主菜单/进岛前预下载，进区前加载」、第 10 章第 920 行「主菜单预下载首岛分包」——远程资源预下载是项目自有下载设计、不能借并行下载/预下载 API 的官方口径背书；本地分包「预下载」若指普通分包，同样受本冲突约束，须注明实现路径为 loadSubpackage 提前触发或待验证的 preDownload，不得默认必然支持。

### 5. 修正后表述建议

> 普通分包加载首版基础方案为 `wx.loadSubpackage`[官方明确规定]：基础库 2.1.0 开始支持，参数 `name` 可填分包 name 或 root，调用触发分包下载与加载、下载完代码包后自动执行代码，返回任务实例可监听进度（《wx.loadSubpackage》《分包加载》，核查日期 2026-12-12）。`wx.preDownloadSubpackage` 对普通分包的预下载为待验证能力[待验证]：微信《分包加载》指南页称分包预加载需基础库 3.4.9 及以上、以 `name` 传普通分包名、只下载不执行；但其 API 页称基础库 2.27.3 开始支持、参数只有 `packageType` 且仅支持 `"workers"`、还不支持下载普通类型的分包。两页冲突未解前，不得写成普通分包必然支持预下载，不得把 3.4.9 写成已确认的可用门槛；如需采用，须先真机/开发者工具实测或取得官方答疑，并保留 loadSubpackage 降级路径。代码包并行下载（`game.json` 配置 `parallelPreloadSubpackages`）官方口径仅支持代码分包资源、不支持其他游戏自有资源下载、仅作用于正式版[官方明确规定]（《并行下载能力》，核查日期 2026-12-12）；不得把代码包并行下载误写成所有美术资源都能并行预下载，远程美术资源的提前下载属项目自有下载与缓存设计，须另行设计与验证[待验证]。

---

## 任务三：Asset Bundle 脚本（「全部 TS 逻辑留主包」须加构建核查条件）

### 1. 核实结果

三点全部核实成立：Asset Bundle 可以包含脚本；加载 Bundle 时加载其包含脚本；微信等不允许远程下载脚本的平台，Creator 将 Bundle 代码拷贝到 `src/bundle-scripts` 目录。原方案「全部 TS 逻辑留主包、Bundle 只放 Prefab 和资源」只能作为目标设计，须加构建核查条件后才能成立。

### 2. 原文要点（转述）

#### 2.1 Asset Bundle 可以包含脚本

- 来源：[Asset Bundle 介绍 | Cocos Creator](https://docs.cocos.com/creator/3.8/manual/zh/asset/bundle.html)（由《小游戏分包》页站内链接进入，3.8 版），核查日期 2026-12-12。[Cocos 官方手册说明]
- 手册开篇即称 Asset Bundle 允许把贴图、脚本、场景等资源划分在多个 Bundle 中按需加载；可放在远程服务器、本地或小游戏平台分包中。[Cocos 官方手册说明]
- 构建处理：配置为 Bundle 的文件夹中资源（含场景、代码和其他资源）及文件夹外相关依赖资源合并到同一 Bundle 文件夹；其中代码处理为文件夹内所有代码按发布平台合并成一个 `index.js` 或 `game.js` 入口脚本文件，资源进 `import`/`native` 目录，资源配置合并为 `config.json`。[Cocos 官方手册说明]
- 「Asset Bundle 中的脚本」一节：Asset Bundle 支持脚本分包；Bundle 中包含脚本文件时，所有脚本会被合并为一个 js 文件。[Cocos 官方手册说明]
- 旁证：[小游戏分包 | Cocos Creator](https://docs.cocos.com/creator/3.8/manual/zh/editor/publish/subpackage.html) 开篇称部分小游戏平台分包可对资源、脚本和场景进行划分，开发者把需分包内容划成多个 Asset Bundle 构建成小游戏分包，启动只下载主包、游戏中手动加载分包。[Cocos 官方手册说明]（核查日期 2026-12-12）

#### 2.2 加载 Bundle 时加载其包含脚本

- 同上《Asset Bundle 介绍》：「Asset Bundle 中的脚本」一节称在加载 Asset Bundle 时就会去加载合并出的那个 js 文件。[Cocos 官方手册说明]
- 「加载 Asset Bundle」一节进一步限定：通过 API 加载 Bundle 时，引擎并不加载 Bundle 中所有资源，而是加载资源清单以及包含的所有脚本；加载完成回调返回 Bundle 实例，再用其 `load`/`loadDir`/`loadScene` 按需加载具体资源。[Cocos 官方手册说明]
- 预加载区别：`preload`/`preloadDir` 只下载必要资源、不做反序列化与初始化，性能消耗更小；此为资源预加载口径，不等于脚本不随 Bundle 加载。[Cocos 官方手册说明]
- 引用限制：不同 Asset Bundle 中的脚本建议不要互相引用，否则运行时可能找不到对应脚本；需共享的类或变量可暴露在自有全局命名空间中。[Cocos 官方手册说明]

#### 2.3 微信平台将不能远程下载的 Bundle 脚本复制到 src/bundle-scripts

- 同上《Asset Bundle 介绍》「Asset Bundle 中的脚本」注意项：有些平台不允许加载远程脚本文件，例如微信小游戏；在这些平台上 Creator 会将 Asset Bundle 的代码拷贝到 `src/bundle-scripts` 目录下，从而保证正常加载。[Cocos 官方手册说明]
- 旁证：[发布到微信小游戏 | Cocos Creator](https://docs.cocos.com/creator/3.8/manual/zh/editor/publish/publish-wechatgame.html) 资源管理一节明确：不可以从远程服务器下载脚本文件；主包体积不能超过 4MB 且包含所有代码和资源，包内资源一次性加载后启动。[Cocos 官方手册说明]（核查日期 2026-12-12）
- 含义：Bundle 即使配为远程包，其脚本在微信平台也不走远程下载，而是被拷贝进发布包内 `src/bundle-scripts` 随包走；脚本体积与归属因此必须在构建产物中实际核查，不能凭「Bundle 只放资源」的设计意图断言主包/首包不受影响。[Cocos 官方手册说明；本项目实际产物待验证]

#### 2.4 与待验证项相关的手册口径（共享与释放）

- 共享资源与优先级：同资源被不同优先级 Bundle 引用时存于高优先级 Bundle，低优先级只存记录并依赖高优先级，加载低优先级前须先加载高优先级；同优先级则每处复制一份、无依赖；手册建议共享资源（Texture、SpriteFrame、Audio 等）所在 Bundle 优先级更高以最小化包体。内置 Bundle 优先级 internal 21、start-scene 20、resources 8、main 7，建议自定义不高于内置。[Cocos 官方手册说明]（《Asset Bundle 介绍》，核查日期 2026-12-12）
- 释放口径：资源加载后临时缓存于 assetManager 会占用内存；可用 `assetManager.releaseAsset`、`bundle.release`、`bundle.releaseAll` 释放，依赖资源由引擎自动处理；`removeBundle` 只移除 Bundle 缓存、不释放已加载资源，须先 release/releaseAll。手册未给出释放后内存回落的量化保证。[Cocos 官方手册说明；内存变化待验证]

### 3. 来源标注汇总

| 结论 | 来源类型 | 出处（核查日期 2026-12-12） |
|---|---|---|
| Bundle 可包含贴图、脚本、场景；代码合并为一个入口 js | Cocos 官方手册说明 | 《Asset Bundle 介绍》https://docs.cocos.com/creator/3.8/manual/zh/asset/bundle.html |
| 加载 Bundle 时加载清单与全部脚本、不加载全部资源 | Cocos 官方手册说明 | 同上 |
| 微信等平台 Bundle 代码拷贝到 `src/bundle-scripts` | Cocos 官方手册说明 | 同上 |
| 微信不可以从远程服务器下载脚本文件 | Cocos 官方手册说明 | 《发布到微信小游戏》https://docs.cocos.com/creator/3.8/manual/zh/editor/publish/publish-wechatgame.html |
| 小游戏分包可划分资源、脚本、场景，手动加载分包 | Cocos 官方手册说明 | 《小游戏分包》https://docs.cocos.com/creator/3.8/manual/zh/editor/publish/subpackage.html |
| 本项目 Bundle 脚本实际归属等五项（见下） | 待验证 | 须构建产物核查＋真机量测 |

### 4. V1.1.1 原表述位置（grep 定位）

- 已正确记录三点、无需改结论：第 7 章「3. B 资源管理」第 696 行（loadBundle 只加载清单和全部脚本）；第 705 行（Bundle 支持脚本分包、脚本合并为一个 js、加载 Bundle 时加载、微信等平台拷贝到 `src/bundle-scripts`、不同 Bundle 脚本不要互相引用）；第 692–695、697 行（Bundle 配置、优先级共享、微信分包构建映射、远程与本地区别）与本次 3.8 原文一致。
- 依据版本须更新：第 8 章「0. 已核实的官方口径」第 771 行 Asset Bundle 口径注「本次打开的是 4.0 版页面、3.8.6 逐项行为待验证」——本次已实际打开 3.8 版《Asset Bundle 介绍》核实三点，V1.1.2 应改引 3.8 页；但 3.8.6 构建产物实际行为仍待验证，不得因手册页核实而取消构建核查。
- 目标设计表述须加条件：第 9 章架构十问第 839 行称「全部 TS 逻辑留在主包代码内，Bundle 只带资源与 Prefab，避免脚本分包跨包引用问题」，同行虽已注 3.8.6 实际产物待验证、须构建后核对，但正文仍以确定语气陈述归属，须改标目标设计＋构建核查条件（见第 5 节五条）；第 8 章预算表第 793 行主包行「全部 TS 逻辑」计入主包的预算前提同理，属目标设计前提，脚本实际归属未核查前预算口径须注明条件。
- 关联：第 7 章第 1020 行附近未核实清单中 Bundle 优先级、共享去重、分包映射、preload/releaseAll/removeBundle 实际行为待验证一项，与本节五条合并表述，避免重复。

### 5. 修正后表述建议

> 「全部 TS 逻辑留主包、Bundle 只放 Prefab 和资源」为目标设计，不是已成立的构建事实[待验证]。依据：Cocos 3.8 手册明确 Asset Bundle 可以包含脚本（贴图、脚本、场景均可划分入 Bundle，Bundle 内代码合并为一个入口 js）、加载 Bundle 时加载资源清单与全部脚本（不加载全部资源）、微信等不允许远程下载脚本的平台会把 Bundle 代码拷贝到发布包 `src/bundle-scripts` 目录随包走[Cocos 官方手册说明]（《Asset Bundle 介绍》《发布到微信小游戏》，核查日期 2026-12-12）。因此 Prefab 引用的组件脚本、共享脚本的实际归属不能凭文件夹划分意图断言，须在首次构建后逐项核查以下五条，核查通过前不得把该设计写成既成事实、不得据此断言主包体积与内存结论：
>
> 1. Bundle 脚本实际归属：各 Bundle 文件夹内及被 Prefab/场景依赖引用的脚本，构建后实际进入主包、对应 Bundle 的合并 js，还是 `src/bundle-scripts`。[待验证]
> 2. 是否脚本重复打包：同一脚本是否同时出现在主包与 Bundle（或多个 Bundle）中重复打包、重复执行。[待验证]
> 3. 共享资源是否跨 Bundle 重复：共享贴图/材质/Prefab 等在不同优先级与同优先级 Bundle 间是只存高优先级一份，还是每处复制一份，实际产物与优先级配置是否一致。[待验证]
> 4. 构建后 `src/bundle-scripts` 实际内容：该目录是否存在、含哪些 Bundle 的脚本、体积多少、是否计入主包/首包及 `game.json` 分包配置如何生成。[待验证]
> 5. Bundle 加载释放后内存变化：`loadBundle` 加载清单与脚本、资源按需加载、`release/releaseAll`＋`removeBundle` 后，JS Heap 与物理内存实际回落多少，脚本代码本身是否随释放卸载。[待验证]

---

## 汇总：仍未核实的技术问题

以下均为本次官方文档核查后仍不能下结论的事项，V1.1.2 须继续标「待验证」，不得写成确定结论：

1. iOS 普通模式 OOM 阈值、3G RAM 以上机型在高性能模式下的内存限制数值：Cocos 指南只给 2G→1G、3G→1.4G 两档。[待验证]
2. 微信官方页面对高性能模式 JIT 的原文口径：Cocos 手册已明确写高性能模式拥有 JIT 能力，微信页本次未复核，引用须注明出处为 Cocos 手册。[待验证]
3. 本项目 iOS 真机内存峰值、帧率、两种模式实际差异：无真机数据，手册转引的水族馆测试数据不能替代。[待验证]
4. `wx.preDownloadSubpackage` 普通分包预下载：指南页（基础库 3.4.9+、`name` 参数、普通分包示例）与 API 页（基础库 2.27.3+、仅 `packageType: "workers"`、不支持普通分包）冲突，哪个版本可用、参数形态如何，须实测或官方答疑。[待验证]
5. 代码包并行下载（`parallelPreloadSubpackages`）最低基础库/客户端版本：官方并行下载页未写。[待验证]
6. 远程美术等游戏自有资源的提前下载与缓存：不在代码包并行下载与分包预下载的官方能力范围内，属项目自有设计，下载并发、域名、缓存失效策略待设计与验证。[待验证]
7. Asset Bundle 五条构建核查：Bundle 脚本实际归属、是否脚本重复打包、共享资源是否跨 Bundle 重复、构建后 `src/bundle-scripts` 实际内容、Bundle 加载释放后内存变化。[待验证]
8. Cocos Creator 3.8.6 实际构建产物与手册口径的一致性（Bundle 优先级、共享去重、小游戏分包映射、`game.json` 生成、preload/releaseAll/removeBundle 行为）：手册页已核实不等于产物已核实，须首次构建后核对。[待验证]

### 本次打开页面清单（全部成功，无打不开的页面）

| # | 页面标题 | 链接 | 核查日期 |
|---|---|---|---|
| 1 | IOS 微信小游戏内存与性能优化指南 \| Cocos Creator | https://docs.cocos.com/creator/3.8/manual/zh/editor/publish/wechat-ios-optimize.html | 2026-12-12 |
| 2 | 分包加载 - 微信开放文档 | https://developers.weixin.qq.com/minigame/dev/guide/base-ability/subPackage/useSubPackage.html | 2026-12-12 |
| 3 | wx.preDownloadSubpackage - 微信开放文档 | https://developers.weixin.qq.com/minigame/dev/api/base/subpackage/wx.preDownloadSubpackage.html | 2026-12-12 |
| 4 | wx.loadSubpackage - 微信开放文档 | https://developers.weixin.qq.com/minigame/dev/api/base/subpackage/wx.loadSubpackage.html | 2026-12-12 |
| 5 | 并行下载能力 - 微信开放文档 | https://developers.weixin.qq.com/minigame/dev/guide/performance/perf-action-start-parallel-download | 2026-12-12 |
| 6 | 小游戏分包 \| Cocos Creator | https://docs.cocos.com/creator/3.8/manual/zh/editor/publish/subpackage.html | 2026-12-12 |
| 7 | Asset Bundle 介绍 \| Cocos Creator | https://docs.cocos.com/creator/3.8/manual/zh/asset/bundle.html | 2026-12-12 |
| 8 | 发布到微信小游戏 \| Cocos Creator | https://docs.cocos.com/creator/3.8/manual/zh/editor/publish/publish-wechatgame.html | 2026-12-12 |
