# 《羊了个犟》V1.1.1 修订 — Cocos Creator 3.8 官方手册技术依据清单

- 核查日期：2026-12-11
- 核查范围：仅 Cocos Creator 3.8 官方手册（docs.cocos.com/creator/3.8/manual/），只读核查，未改任何工程/代码/资产，未构建。
- 标注规则：= 已在下表页面原文读到；= 手册未给出、口径冲突、或需真机/微信官方文档/实际构建验证，本文不作结论。
- 项目背景（任务给定，非手册结论）：微信小游戏、Cocos Creator 3.8.6、3D 毛绒羊环岛、物理自研步进器（不用引擎物理）；美术预算约 2.51MB、美术+引擎估算 3.51–4.51MB、Draw Call 估算约 107（超自定目标 60）、真机数据为零；候选地面 GLB 811,160 B、石柱 238,384 B、蓬松羊 V2.0 GLB 415,784 B。

## 1. 核查页面清单（实际打开读原文）

| # | 页面标题 | URL | 访问结果 | 日期 |
|---|---|---|---|---|
| 1 | 发布到微信小游戏 | https://docs.cocos.com/creator/3.8/manual/zh/editor/publish/publish-wechatgame.html | 成功，全文 168 行 | 2026-12-11 |
| 2 | 小游戏分包 | https://docs.cocos.com/creator/3.8/manual/zh/editor/publish/subpackage.html | 成功，全文 115 行 | 2026-12-11 |
| 3 | 缓存管理器 | https://docs.cocos.com/creator/3.8/manual/zh/asset/cache-manager.html | 成功，全文 138 行 | 2026-12-11 |
| 4 | Asset Bundle 介绍 | https://docs.cocos.com/creator/3.8/manual/zh/asset/bundle.html | 成功（由第 2 页内链进入） | 2026-12-11 |
| 5 | 微信小游戏引擎插件使用说明 | https://docs.cocos.com/creator/3.8/manual/zh/editor/publish/wechatgame-plugin.html | 成功（由第 1 页内链进入） | 2026-12-11 |
| 6 | 资源释放 | https://docs.cocos.com/creator/3.8/manual/zh/asset/release-manager.html | 成功（由第 4 页内链进入） | 2026-12-11 |
| 7 | 构建选项介绍 | https://docs.cocos.com/creator/3.8/manual/zh/editor/publish/build-options.html | 成功（由第 1 页内链进入） | 2026-12-11 |
| 8 | 压缩纹理 | https://docs.cocos.com/creator/3.8/manual/zh/asset/compress-texture.html | 成功（由第 10 页内链进入；另核对英文版同名页，结论一致） | 2026-12-11 |
| 9 | 项目设置（含功能裁剪、压缩纹理预设） | https://docs.cocos.com/creator/3.8/manual/zh/editor/project/index.html | 成功 | 2026-12-11 |
| 10 | Cocos Creator User Manual 3.8（手册首页/目录） | https://docs.cocos.com/creator/3.8/manual/en/ | 成功，用于目录定位 | 2026-12-11 |
| 11 | Advanced Topics（高级主题目录） | https://docs.cocos.com/creator/3.8/manual/en/advanced-topics/ | 成功，目录共 13 项，无 iOS 微信内存/性能专用页 | 2026-12-11 |
| 12 | Custom Loading of Wasm/Asm Files and Modules | https://docs.cocos.com/creator/3.8/manual/en/advanced-topics/wasm-asm-load.html | 成功（由第 11 页内链进入） | 2026-12-11 |
| 13 | MeshRenderer Component Reference（含静态合批/动态合批） | https://docs.cocos.com/creator/3.8/manual/en/engine/renderable/model-component.html | 成功（由第 14 页内链进入） | 2026-12-11 |
| 14 | Shadow | https://docs.cocos.com/creator/3.8/manual/en/concepts/scene/light/shadow.html | 成功 | 2026-12-11 |
| 15 | Model Assets（模型导入） | https://docs.cocos.com/creator/3.8/manual/en/asset/model/mesh.html | 成功（由第 13 页内链进入） | 2026-12-11 |
| 16 | Skeletal Animation（骨骼动画） | https://docs.cocos.com/creator/3.8/manual/en/animation/skeletal-animation.html | 成功（由第 13 页内链进入） | 2026-12-11 |
| 17 | Particle System / 3D Particle System Overview | https://docs.cocos.com/creator/3.8/manual/en/particle-system/ ；https://docs.cocos.com/creator/3.8/manual/en/particle-system/overview.html | 成功（由手册目录内链进入） | 2026-12-11 |
| 18 | Physical System / 3D Physics System | https://docs.cocos.com/creator/3.8/manual/en/physics/ ；https://docs.cocos.com/creator/3.8/manual/en/physics/physics.html | 成功（由手册目录内链进入） | 2026-12-11 |

说明：部分补读页只有英文版被内链/搜索定位到（第 12–18 页），已按 3.8 手册英文原文核查并在下表注明；中文版对应页未逐一打开，不声称已核对中文措辞。

### iOS 微信小游戏内存与性能优化指南的查找过程（任务第 4 项）

在 Cocos Creator 3.8 官方手册中未找到名为「iOS 微信小游戏内存与性能优化指南」的确切页面。尝试路径：

1. 站外搜索多组关键词（「Cocos Creator 3.8 iOS 微信小游戏 内存 性能优化」「site:docs.cocos.com creator 3.8 manual iOS 内存优化 微信」「微信小游戏 iOS 内存 Cocos Creator 官方 优化指南」「Cocos Creator 手册 高级主题 性能优化 内存管理 iOS」「iOS 微信小游戏 Cocos 内存优化 双份纹理 CLEANUP_IMAGE_CACHE」、英文版同义查询）：返回结果为非官方博客/社区文章或 API 页，无 3.8 手册专用指南页；非官方数字（如 iOS 内存上限的各种说法）一律未采信、未写入结论。
2. 手册目录：打开 3.8 手册首页（第 10 页），其章节列表含 Cross-Platform Publishing、Graphics Rendering、Physics System、Particle System、Asset Manager、Advanced Topics 等，无 iOS 微信内存专用章节。
3. Advanced Topics 目录（第 11 页）逐项核对：共 13 项（引擎仓库提交、用户数据存储、Wasm/Asm 自定义加载、Emscripten 转换、引擎定制、Web 预览定制、动态图集、引擎内部属性压缩、热更新教程、AssetManager 热更新、HTTP、WebSocket），无 iOS 内存/性能指南。
4. 微信发布页（第 1 页）、小游戏分包页（第 2 页）、缓存管理器页（第 3 页）全文均无 iOS 内存上限或 iOS 专用优化清单。

结论：该指南在 3.8 手册内不存在或未被索引；D 节只能给出散见于各页的 iOS 相关条目，其余标，需以微信官方文档与真机实测为准。

## 2. A 微信发布与包体

| 条目 | 结论 | 标注 | 来源（标题，2026-12-11） |
|---|---|---|---|
| 主包限制 | 原文：「小游戏的主包体积不能超过 4MB，包含所有代码和资源，额外的资源必须通过网络请求下载。」分包页同口径：「主包大小不能超过 4M」。即 4MB 为主包上限，含代码+资源。 | | 发布到微信小游戏 https://docs.cocos.com/creator/3.8/manual/zh/editor/publish/publish-wechatgame.html ；小游戏分包 https://docs.cocos.com/creator/3.8/manual/zh/editor/publish/subpackage.html |
| 分包总量/单包限制 | 原文：「整个微信小游戏所有分包大小不超过 30M」「单个分包不限制大小」「主包大小不能超过 4M」。手册未说明 30M 是否含主包、是否需开通虚拟支付等前置条件，只给出上述三条并指向微信官方分包文档。 | （前置条件） | 小游戏分包（同上） |
| 包内资源加载方式 | 原文要点：小游戏包内资源不是按需加载，而是一次性加载所有包内资源再启动页面。主包塞得越多，启动加载越重。 | | 发布到微信小游戏（同上） |
| 远程脚本限制 | 原文：「不可以从远程服务器下载脚本文件。」 | | 发布到微信小游戏（同上） |
| 分离引擎（引擎插件） | 构建选项「分离引擎」= 使用微信小游戏引擎插件。插件页要点：勾选后正常构建即可（仅编辑器内置引擎+非调试模式生效）；不支持自定义引擎；项目模块裁剪可保留、插件提供完整版引擎兼容裁剪设置；**关键：启用插件后引擎代码目前仍计入首包包体**（原文问答）；不可因此在功能裁剪中移除全部模块（微信 7.0.7 起才支持插件，低版本兼容）；启动速度收益原文称可提升 0.5 ~ 2s（指免下载/增量更新引擎的场景）。 | | 发布到微信小游戏；微信小游戏引擎插件使用说明 https://docs.cocos.com/creator/3.8/manual/zh/editor/publish/wechatgame-plugin.html |
| 引擎原生代码分包 | 构建/引擎设置项「引擎原生代码分包」：将引擎的 WASM/Asm.js 代码（模块）放入小游戏分包/子包，减少主包包体。手册未给分包后的体积数字。 | （体积收益） | 发布到微信小游戏（同上） |
| 原生代码打包模式 | 选项 Wasm + AsmJS（默认）/ Wasm / AsmJS，影响物理、Spine 等原生模块打包格式；原文称 Wasm 模式能在一定程度上提高性能，各平台支持程度不一致，应按运行环境官方支持数据判断。微信页另称该选项统一控制所有 wasm/asmjs 模块、默认为最优值、无特殊情况不建议更改。 | | 构建选项介绍 https://docs.cocos.com/creator/3.8/manual/zh/editor/publish/build-options.html ；发布到微信小游戏 |
| WASM Brotli 压缩 | **两页口径冲突，须注意**：微信发布页引擎设置表列有「启用 WASM Brotli 压缩」，说明为减少 WASM 模块大小、略微增加加载时解压时间、根据需要开启；但构建选项介绍页同名项原文为「目前仅抖音平台支持，启用后将会减小 wasm 包体，由于需要运行时解压，加载 wasm 的时间会略微增加」，默认关闭。手册未给压缩率/解压耗时数字。微信平台在 3.8.6 实际是否可用、收益多少，须实际构建验证。 | （手册口径冲突） | 发布到微信小游戏；构建选项介绍（同上两页） |
| Wasm 3D 物理（ammo.js） | 引擎设置项，默认开启，仅当功能裁剪中 3D 物理选 bullet（ammo.js）时生效；开启打包 wasm 模式代码，关闭用 js 模式。注意：微信引擎插件目前仅支持 js 模式；微信 WebAssembly 要求微信 v7.0.17 及以上、开发者工具调试基础库 v2.12.0 及以上。本项目物理自研、不用引擎物理，此项与项目无关（是否仍打包 WASM 模块取决于功能裁剪，见下）。 | | 发布到微信小游戏（同上） |
| 资源服务器地址 | 主包设置项「资源服务器地址」（字段 remoteServerAddress）：填远程服务器地址，构建后手动将发布包目录下 remote 文件夹上传到该地址；通用构建选项页：填写后将从对应远程服务器下载配置为远程包的 bundle。 | | 发布到微信小游戏；构建选项介绍 |
| 初始场景分包 | 主包设置项（字段 startSceneAssetBundle）：勾选后首场景及依赖构建到 assets 下内置 Bundle start-scene，提高初始场景加载速度；该 bundle 不放远程、放本地，引擎启动阶段自动从本地包内加载。 | | 发布到微信小游戏；Asset Bundle 介绍 https://docs.cocos.com/creator/3.8/manual/zh/asset/bundle.html |
| MD5 / 版本管理选项 | 通用构建选项「MD5 缓存」：为构建后所有资源文件名加 MD5 信息，解决 CDN/浏览器缓存问题；第三方资源未走 assetManager 加载时需用 getUuidFromURL/getUrlWithUuid 转换 URL。缓存管理器页：开启 md5Cache 后文件 URL 随内容改变，新版本发布后旧缓存自然失效、只能请求新资源，达到版本控制效果。 | | 构建选项介绍；缓存管理器 https://docs.cocos.com/creator/3.8/manual/zh/asset/cache-manager.html |
| 引擎裁剪（功能裁剪） | 项目设置「功能裁剪」分页：针对发布时引擎模块裁剪、减小发布版引擎包体；未选中模块在打包、预览时被裁剪；建议打包后完整测试，避免用到被裁剪模块。构建选项页另有 3.8.6 新增「压缩引擎内部属性」「内联枚举」，均称能有效减少代码体积，启用分离引擎插件时构建忽略这两项。 | （实际体积收益） | 项目设置 https://docs.cocos.com/creator/3.8/manual/zh/editor/project/index.html ；构建选项介绍 |
| 高性能模式 | 微信构建选项列有「高性能模式」，手册仅指向微信官方文档，未说明开启条件与收益。 | | 发布到微信小游戏 |
| CLEANUP_IMAGE_CACHE | 引擎设置/宏：纹理数据上传 GPU 后是否删除内存（原始图片）数据，删除后无法使用动态合图；默认不开启。 | | 发布到微信小游戏；构建选项介绍；项目设置 |
| 与本项目包体的关系 | 美术+引擎估算 3.51–4.51MB 已跨过主包 4MB 上限区间：按手册口径，主包含全部代码和资源且一次性加载，估算上界 4.51MB 若全进主包必然超限；下界 3.51MB 是否真能压进 4MB，取决于引擎裁剪/分离引擎/引擎原生代码分包/资源分包与远程包的实际构建结果，手册不给引擎体积数字。 | （须实际构建量测） | —（项目估算 + 上述手册条目） |

## 3. B 资源管理

| 条目 | 结论 | 标注 | 来源（标题，2026-12-11） |
|---|---|---|---|
| Asset Bundle 配置方式 | 以文件夹为单位：资源管理器选中文件夹，属性检查器勾选「配置为 Bundle」；自 v3.8 起 Bundle 配置方案转移到项目设置 -> Bundle 配置分页，也可从检查器编辑按钮进入。配置项含 Bundle 名称、优先级（20 个，构建按从大到小）、目标平台、压缩类型、配置为远程包、资源过滤。建议 Bundle 文件夹只放 Scene/Prefab 等入口或动态加载资源，构建时按依赖导出引用资源，以减少不必要导出。 | | Asset Bundle 介绍（同上）；小游戏分包 |
| 内置 Bundle | main（参与构建场景及依赖）、resources（resources 目录及依赖）、start-scene（勾选初始场景分包时首场景构建于此，不可配置）、internal（引擎默认资源，不可配置）。优先级：internal 21、start-scene 20、resources 8、main 7；建议自定义 Bundle 优先级不要高于内置。 | | Asset Bundle 介绍 |
| 共享资源与优先级 | 同资源被不同优先级 Bundle 引用时存于高优先级 Bundle，低优先级只存记录并依赖高优先级，加载低优先级前须先加载高优先级；同优先级则每处复制一份、无依赖。手册建议共享资源（Texture、SpriteFrame、Audio 等）所在 Bundle 优先级更高以最小化包体。 | | Asset Bundle 介绍 |
| 微信分包构建方式（Bundle 映射） | 目标平台设为微信小游戏、压缩类型设为「小游戏分包」；构建时构建发布面板「主包压缩类型」也设为小游戏分包。构建后该 Bundle 进入发布包 subpackages 文件夹（每个子文件夹一个 Bundle），并按规则自动生成到 game.json。启动时只下载必要主包、不加载分包，由开发者在游戏过程中手动加载分包，从而降低启动时间。 | | 小游戏分包；Asset Bundle 介绍 |
| 本地分包加载时机 | 手册口径：分包不在启动时自动加载，开发者手动加载（assetManager.loadBundle 传 Bundle 名称或 url）。loadBundle 只加载资源清单和全部脚本，不加载 Bundle 内所有资源；资源再用 bundle.load / loadDir / loadScene 按需加载。预加载 preload 只下载不反序列化/初始化，性能消耗更小。 | | 小游戏分包；Asset Bundle 介绍 |
| 远程 Bundle 与本地分包区别 | 远程包：勾选「配置为远程包」，构建进 remote 文件夹，须上传到资源服务器地址填写的服务器，运行时网络下载并经缓存管理器缓存；主包也可配置为远程包（构建选项勾选，与资源服务器地址配合，main 进 remote）。本地小游戏分包：只能放本地、不能配置为远程包（该项锁住不可勾选），进 subpackages，随包分发、手动加载。压缩类型共 5 种：合并依赖（默认）、无压缩、合并所有 JSON、小游戏分包、Zip（Zip 须与远程包搭配）。 | | Asset Bundle 介绍；小游戏分包；构建选项介绍；缓存管理器 |
| start-scene 初始场景分包 | 见 A 节：本地 assets/start-scene，启动阶段自动本地加载，加快首场景；优先级 20。 | | 发布到微信小游戏；Asset Bundle 介绍 |
| 远程资源缓存机制（Cache Manager） | 有文件系统的平台（含微信小游戏）由引擎缓存管理器管理远程资源，assetManager.cacheManager 访问。下载逻辑 6 步：包内有则直接用 → 本地缓存有则用 → 临时目录有则用 → 远程下载到临时目录使用 → 后台缓慢保存到本地缓存 → 缓存占满保存失败时用 LRU 删除久远资源。缓存占满后下载资源只能用临时目录，退出小游戏临时目录被清理、下次重新下载。开发者工具不限缓存大小，测缓存须真机微信环境。参数：cacheDir、cacheInterval（默认 500ms 缓存一次）、cacheEnabled（默认缓存，可单资源覆盖）。查询：getCache、getTemp。 | | 缓存管理器 |
| 缓存清理 | removeCache（单个，传原路径）、clearCache（清全部，慎用）、clearLRU（清久远资源；小游戏缓存满后自动调用）。升级引擎后旧缓存不自动清空，可能导致加载/渲染错误；解法：构建勾选 MD5 Cache，或手动 clearCache（真机）/开发者工具清缓存。 | | 缓存管理器 |
| 版本比对/更新 | md5Cache 使 URL 随内容变、旧缓存自然失效（见 A）。Bundle 更新延续 MD5 方案：勾选 MD5 Cache 后 config.json 文件名带 Hash，loadBundle 不需额外传 Hash（引擎在 settings.json 查询）；也可手动传 version Hash 绕过旧缓存、重新下载最新 Bundle，可用于服务器动态下发版本信息做热更新。 | | 缓存管理器；Asset Bundle 介绍 |
| 上传远程服务器步骤 | Bundle 配远程包（或主包配远程包）→ 构建面板勾 MD5 Cache、填资源服务器地址 → 构建 → remote 文件夹完整上传 → 删除本地 remote。本地服务器测试需在开发者工具勾选不校验安全域名等。 | | 缓存管理器 |
| 资源释放与内存回收（引用计数） | 资源加载后临时缓存于 assetManager 复用，会造成内存和显存持续增长；释放销毁内部属性（含渲染层数据）并移出缓存，释放内存和显存（纹理）。自动释放：场景勾选「自动释放资源」后切换场景自动释放其依赖，手册建议场景尽量勾选（高频主场景除外）；Asset.addRef/decRef 维护引用计数，归零后经释放检查自动释放。引擎只自动统计静态引用，动态引用须开发者 addRef/decRef 控制（JS 垃圾回收与无赋值重载所致）。 | | 资源释放 https://docs.cocos.com/creator/3.8/manual/zh/asset/release-manager.html |
| 手动 release 方式 | assetManager.releaseAsset（仅单个、只能传资源本身）；bundle.release（按路径+类型释放单个）；bundle.releaseAll / assetManager.releaseAll（释放该 bundle 全部资源含外部依赖，慎用）。release 系列不做释放检查、确保资源本身被释放，依赖资源走释放检查；引擎自动处理依赖。removeBundle 只移除 bundle 缓存、不释放已加载资源，须先 release/releaseAll。 | | 资源释放；Asset Bundle 介绍 |
| 远程脚本限制（Bundle 脚本） | Bundle 支持脚本分包：脚本合并为一个 js，加载 Bundle 时加载该 js。微信等不允许远程脚本的平台，Creator 将 Bundle 代码拷贝到 src/bundle-scripts 目录保证正常加载（即脚本仍随包走，不进远程）。不同 Bundle 脚本建议不要互相引用。 | | Asset Bundle 介绍；发布到微信小游戏 |
| 引擎 WASM/Asm.js 分包方式 | 「引擎原生代码分包」将引擎 WASM/Asm.js 代码模块放入小游戏分包减少主包；「原生代码打包模式」统一控制物理、Spine 等 wasm/asmjs 模块（默认 Wasm + AsmJS）。自定义 Wasm/Asm 加载页：引擎提供 Spine、Box2D 等模块手动加载接口，自定义模块须自实现加载；微信小游戏走 CCWebAssembly.instantiate；该页示例注释称引擎目前不支持在 iOS 平台加载 wasm 文件、示例以 sys.hasFeature(sys.Feature.WASM) 与 sys.os 判断后回退 asm——此为自定义加载示例口径，与微信发布页「微信 WebAssembly 要求微信 v7.0.17+」并存，iOS 微信内引擎 WASM 模块实际走 wasm 还是 asm 须真机验证。 | （iOS 微信实际路径） | 发布到微信小游戏；构建选项介绍；Custom Loading of Wasm/Asm Files and Modules https://docs.cocos.com/creator/3.8/manual/en/advanced-topics/wasm-asm-load.html |
| WASM Brotli 收益与启动代价 | 手册仅定性：减小 wasm 包体、运行时解压使加载时间略微增加；无压缩率与耗时数字；且微信页与构建选项页对支持平台口径冲突（见 A 节）。 | | 发布到微信小游戏；构建选项介绍 |
| 分区加载卸载的官方机制 | 官方机制即 Asset Bundle：按文件夹分区配置，本地分包/远程包按需 loadBundle + bundle.load，卸载靠 bundle.release/releaseAll + removeBundle，场景靠自动释放。手册未提供「关卡分区流式加载」的现成系统或距离触发机制。 | （机制存在；项目分区策略） | Asset Bundle 介绍；资源释放；小游戏分包 |

## 4. C 3D 性能（结合本项目）

| 条目 | 结论 | 标注 | 来源（标题，2026-12-11） |
|---|---|---|---|
| GLB/glTF 导入 | 支持 FBX（2020 及更早）与 glTF（2.0 及更早）模型文件。导入后拆为.material/.mesh/.texture/.animation/.skeleton/.prefab 等子资产；Mesh 文件含顶点、索引、UV 数据，检查器显示顶点数/三角面数。导入选项含法线/切线处理、Mesh Optimize（顶点缓存/取数/Overdraw 重排，高顶点数建议开启）、Mesh Simplify（目标比建议 0.5，减面可能丢 UV 布局）、Mesh Compress（Encode/Compress zlib/Quantize 减小文件体积）、自动 LOD、Allow Data Access（不勾选则网格数据提交后自动释放，原文表述为提交到 CPU 后释放，细节以原文为准）。手册未给 GLB 文件大小与运行时内存的换算口径。 | （内存换算） | Model Assets https://docs.cocos.com/creator/3.8/manual/en/asset/model/mesh.html |
| 模型文件大小 ≠ 运行内存 | 手册相关提醒（间接）：png/jpg/webp 压缩图片质量不能减少解码时间与游戏内存；GPU 压缩纹理可直接在 GPU 内存使用、无需运行时解压，显著减少内存占用。资源缓存会造成内存和显存持续增长，须释放。由此只能得出「文件大小不能直接当运行内存」的定性依据；地面 811,160 B、石柱 238,384 B、羊 415,784 B 三个 GLB 的实际运行内存（顶点/索引/纹理展开、实例数、合批副本）手册无公式，须真机量测。 | （定性）；具体数值 | 压缩纹理 https://docs.cocos.com/creator/3.8/manual/zh/asset/compress-texture.html ；资源释放 |
| SkinnedMeshRenderer 与骨骼动画成本口径 | 两套系统，开关 useBakedAnimation：预烘焙（导入 Prefab 默认，手册称最佳性能）将动画按帧率预采样烘焙到全局复用骨骼动画贴图合集（RGBA32F 或 RGBA8 回退），SkinnedMeshRenderer 持 BakedSkinningModel、GPU 取贴图蒙皮；实时计算每帧插值、导出骨骼节点树、每帧上传完整骨骼变换 UBO，支持 blendshape、任意混合/遮罩、IK、程序化控制。手册建议仅在预烘焙表现力明显不达标时才用实时计算；运行时切换涉及底层渲染数据重构、不要高频切换。蒙皮算法 LBS（默认，3x4 矩阵）与 DQS 性能相近。手册未给骨骼数/角色数与帧耗的量化口径。 | （量化成本） | Skeletal Animation https://docs.cocos.com/creator/3.8/manual/en/animation/skeletal-animation.html |
| 蒙皮合批 | 动态 instancing 仅预烘焙系统支持；同 Draw Call 内各模型必须用同一张骨骼贴图，分配在骨骼贴图布局面板配置；SkinnedMeshBatchRenderer 可合并同一骨骼动画组件控制的全部子蒙皮模型（需自定义 effect），仅预烘焙能保证正确，实时系统下合并骨骼超 30（Uniform 数组上限）会出渲染问题。 | | Skeletal Animation（同上） |
| 材质数量与子网格 | Materials 数组一个材质对应 mesh 一个 sub-mesh，MeshRenderer 按 materials 数组取对应材质渲染子网格。即子网格/材质越多，绘制单元越多（Draw Call 的直接来源之一，手册未给公式）。 | | MeshRenderer Component Reference https://docs.cocos.com/creator/3.8/manual/en/engine/renderable/model-component.html |
| 静态合批 | 运行时静态合批 BatchingUtility.batchStaticModel：将节点下全部 MeshRenderer 的 Mesh 合并为一个挂到另一节点；合批后原 MeshRenderer 的 transform 不可改、根节点可改。条件：子节点只能含 MeshRenderer、Mesh 顶点数据结构一致、材质相同。最佳实践优先级：静态合批 > instancing。完全静态模型用静态合批。 | | MeshRenderer Component Reference（同上） |
| 动态合批/实例化（3.8 口径） | 3.8 动态合批只有 instancing 一套：材质勾 USE_INSTANCING，按材质+顶点数据分组、组织 instanced attributes 一次绘制，适合大量顶点数据完全相同的动态模型。限制：同批透明模型不排序、混合可能不正确；不传逆转置世界矩阵、非均一缩放法线不准；只支持普通 3D 模型与预烘焙蒙皮模型，实时骨骼动画、2D、UI、粒子不支持动态合批。合并 VB 合批因每帧合并顶点 CPU 开销大（JS 尤甚），已在 3.6.2 移除，手册明确提醒滥用合批不经严格测试可致性能退化、最优性能是 CPU/GPU 负载平衡、须多做测试定位瓶颈再针对性优化。 | | MeshRenderer Component Reference（同上） |
| Draw Call 口径 | 手册 3.8 已核查页面未给出 Draw Call 目标数值或「多少算多」的官方阈值；仅有合批条件、材质对应子网格、粒子不支持动态合批等定性口径，以及「合批须实测、CPU/GPU 平衡」的提醒。本项目估算约 107、目标 60 均为项目自定/估算，不能凭估算判断真机性能，须真机量测实际 Draw Call、帧时与瓶颈在 CPU 还是 GPU。 | （官方阈值未找到） | MeshRenderer Component Reference；Skeletal Animation |
| 纹理内存与压缩纹理（微信） | 微信小游戏支持的压缩格式：ASTC / ETC1 / ETC2 / PVR（平台详情表）。分设备：PVR 支持 iOS 设备、ETC1 支持 Android 设备、ETC2 小游戏不支持（详情表列微信含 ETC2 与格式表「不支持」并存，实际以构建/真机为准）、ASTC 微信等平台支持但开发者工具不支持、须真机调试。手册推荐 ASTC：压缩率高、质量好、支持 HDR、移动端接近 100% 支持；画质高：2D/UI 用 ASTC 5x5、模型纹理 6x6；画质低：6x6 / 8x8。未配置压缩纹理时构建输出原图；配置后只生成对应格式，须额外选 PNG/JPG 通用格式作默认图防不支持设备显示异常。引擎按 macro.SUPPORT_TEXTURE_FORMATS 优先级选格式加载。 | （ETC2 口径冲突处） | 压缩纹理（同上） |
| 阴影成本与替代 | 两种阴影：Planar（平面阴影，一般用于较简单场景，只投射到平面、不投到物体，ReceiveShadow 无效）与 ShadowMap（以光源为视点渲染场景，适合更真实复杂光影；光源不动可复用已生成 ShadowMap、光源移动须重算）。ShadowMapSize 四档 Low_256x256 / Medium_512x512 / High_1024x1024 / Ultra_2048x2048；MaxReceived 默认 4；PCF 采样 HARD/4x/9x/16x。方向光与聚光灯支持 ShadowMap，球形光不支持。材质开 instancing 时平面阴影自动 instancing 绘制。手册未给阴影帧耗数字；替代路线（Planar、烘焙 Lightmap——MeshRenderer 有 LightmapSettings 指向烘焙文档，本次未打开该页）成本对比。 | （成本量化） | Shadow https://docs.cocos.com/creator/3.8/manual/en/concepts/scene/light/shadow.html ；MeshRenderer Component Reference |
| 粒子特效 | 3D 粒子每帧生成/删除/更新/渲染全部有效粒子；粒子不支持动态合批（见上）。本次打开的粒子总览页未给粒子数量、Overdraw 或帧耗口径；CPU/GPU 渲染器细节页未在 3.8 目录内链中打开核实，不作结论。 | （不支持动态合批）；数量口径 | 3D Particle System Overview https://docs.cocos.com/creator/3.8/manual/en/particle-system/overview.html ；MeshRenderer Component Reference |
| 3D 物理刚体数量建议 | 手册物理页只介绍引擎选型（Bullet 默认 asm.js/wasm、builtin 仅碰撞检测、cannon.js、PhysX）与工作流，未给刚体数量建议。本项目物理自研步进器、不用引擎物理：功能裁剪中应可裁掉物理模块减小包体（裁剪机制见 A 节），但裁剪后是否仍打包 WASM/Asm 模块须实际构建验证。 | （官方数量建议未找到） | 3D Physics System https://docs.cocos.com/creator/3.8/manual/en/physics/physics.html ；项目设置 |
| 分区加载卸载 | 见 B 节末行：官方机制为 Asset Bundle 分包/远程包 + release/removeBundle + 场景自动释放，无现成分区流式系统。 | | Asset Bundle 介绍；资源释放 |

## 5. D iOS 内存与性能指南要点

前提：3.8 手册无 iOS 微信专用内存/性能指南页（查找过程见第 1 节末）。以下为散见条目，其余全部。

| 条目 | 结论 | 标注 | 来源（标题，2026-12-11） |
|---|---|---|---|
| iOS 微信内存上限口径 | 3.8 手册已核查页面未给出 iOS 微信小游戏内存上限数字。站外搜索出现的各种数字均为非官方来源，未采信。须以微信官方文档 + iOS 真机实测为准。 | | —（未找到） |
| 官方优化清单（iOS 专用） | 手册无 iOS 专用清单。可拼凑的通用官方条目：压缩纹理 ASTC（iOS 9.0+/iPhone6+ 支持，微信平台支持、须真机调试）、PVR 支持 iOS 设备；CLEANUP_IMAGE_CACHE 上传 GPU 后删原始图片缓存（代价：不能动态合图）；资源释放/引用计数与场景自动释放；Bundle 分包/远程包按需加载；静态合批 > instancing、合批须实测；预烘焙骨骼动画默认最佳性能。以上均为跨平台通用条目，不是 iOS 专用结论。 | （通用条目）；iOS 专用清单 | 压缩纹理；发布到微信小游戏；资源释放；Asset Bundle 介绍；MeshRenderer Component Reference；Skeletal Animation |
| 与 Android 差异（手册有据部分） | 纹理格式：ETC1 支持 Android 设备、不支持 iOS；PVR 支持 iOS、不支持 Android；ASTC 两边均支持（Android 5.0+、iOS 9.0+/iPhone6+）；ETC2 部分 Android 硬件支持、iOS 不支持、小游戏口径冲突（见 C 节）。WASM：自定义加载页示例称引擎目前不支持在 iOS 平台加载 wasm 文件、回退 asm；微信发布页称微信 WebAssembly 要求微信 v7.0.17+——iOS 微信内实际路径冲突待真机验证。缓存：开发者工具不限缓存、须真机测（双平台通用提醒）。内存上限、JIT、帧率等差异手册未给。 | （纹理/WASM 条目）；其余差异 | 压缩纹理；Custom Loading of Wasm/Asm Files and Modules；发布到微信小游戏；缓存管理器 |

## 6. 无法访问页面清单

- 本次实际打开的 18 个官方手册页面（第 1 节清单）全部成功，无打不开的页面。
- 「Cocos Creator 3.8 官方 iOS 微信小游戏内存与性能优化指南」：不是访问失败，而是未找到确切页面——站外多组搜索无官方结果、手册首页目录无此章节、Advanced Topics 目录 13 项逐项核对无此页、微信发布/分包/缓存三页全文无此内容。不得假装已核实，D 节相关项已标。
- 搜索过程中出现的旧版本手册页（2.x/3.1–3.7/4.0）与非官方文章均未采信、未写入结论，仅用于定位 3.8 页面。

## 7. 尚未核实问题清单

1. iOS 微信小游戏内存上限、iOS 专用优化清单、iOS 与 Android 的内存/性能差异量化口径——3.8 手册无，须微信官方文档 + 真机实测。
2. 分包总量 30M 的前置条件（是否含主包、是否需虚拟支付等）——手册只给数字，须查微信官方分包文档。
3. WASM Brotli 在微信平台 3.8.6 是否真正可用——微信发布页与构建选项页口径冲突（后者称目前仅抖音支持），须实际构建验证；压缩率与解压耗时手册无数字。
4. 分离引擎/引擎原生代码分包/功能裁剪/压缩引擎内部属性/内联枚举对本项目的实际包体收益——手册只给定性，美术+引擎估算 3.51–4.51MB 能否压进主包 4MB 须实际构建量测；注意分离引擎后引擎代码仍计入首包（手册问答）。
5. iOS 微信内引擎 WASM 模块实际走 wasm 还是 asm——自定义加载页与微信发布页口径并存，须真机验证。
6. Draw Call 官方阈值——3.8 已核查页面未给；本项目估算 107 与目标 60 均非官方口径，须真机量测实际 Draw Call、帧时及 CPU/GPU 瓶颈。
7. 三个候选 GLB（地面 811,160 B、石柱 238,384 B、羊 415,784 B）的运行时内存与帧耗——文件大小不能换算，须导入后按顶点/三角面/纹理/实例数与真机量测判断。
8. SkinnedMeshRenderer 骨骼数/同屏角色数与帧耗的量化口径、阴影（Planar vs ShadowMap 各档）帧耗、粒子数量口径、3D 物理刚体数量建议——手册均未给量化数字。
9. ETC2 在微信小游戏的支持口径——压缩纹理页格式表与平台详情表不一致，须构建/真机验证。
10. 高性能模式的开启条件与收益——手册仅指向微信官方文档。
11. Lightmap 烘焙页、粒子 CPU/GPU 渲染器细节页本次未打开，相关成本结论未核实。
12. 真机数据为零这一现状下，包体、启动、内存、帧率四项均无实测依据，以上所有项在真机量测前不得写成已确认结论。
