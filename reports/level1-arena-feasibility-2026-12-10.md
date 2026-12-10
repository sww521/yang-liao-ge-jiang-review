# 《羊了个犟》微信官方擂台赛技术可行性报告

- 查询日期：2026-12-10
- 结论等级：以微信官方文档为准；查不到的标记 [待验证]，不编造 API 行为
- 范围：只做技术预研，不编写正式接入代码，不修改工程，不接入擂台赛组件
- 关联文件：好友挑战计分规则见 `level1-friend-challenge-scoring-2026-12-10.md`

## 0. 结论总览（先读）

| # | 核实项 | 结论 |
|---|---|---|
| 1 | 官方擂台赛是否支持分数越低排名越高 | 不支持（未提供）。官方文档全文为“超过/最高”语义：高分胜出。时间型战绩的排序方向 [待验证] |
| 2 | RankManager 实际接口 | 6 个方法已核实（见 §2）；score 为 number 类型，取值范围未在文档中说明 [待验证]；平台自带的“得分排行榜”标注为“开发中” |
| 3 | 发射次数能否转成越高越好的分数 | 可以（原理上）。score 是普通 number，任何单调映射都可上报；但整数/非负/上限均未在文档中说明，须按 B2 方案用整数、非负、小数值上报 |
| 4 | 基础库 3.16.1 要求是否准确 | 不准确。官方指南要求 3.14.2+、微信 8.0.68+；v3.16.1 更新内容与擂台赛无关 |
| 5 | Cocos Creator 3.8.6 构建接入 | 可行。构建面板选微信小游戏、填 AppID 即可；RankManager 是主域 API，不需要开放数据域；开放数据域只用于好友关系链排行榜 |
| 6 | MP 后台配置 | 游戏玩法 ID + 擂台赛配置 + 4 个礼包 id；是否需要单独开通组件权限 [待验证] |
| 7 | 分享、挑战进入、服务通知回流限制 | 动态战况看板卡片、onShow 半屏加入、onChallengeStart 触发；擂主不可重参、分数不可改；订阅消息模板与频次 [待验证] |
| 8 | 是否需要服务端验证 | 平台不强制，也不提供擂台赛分数的服务端校验接口（已查文档未见）；如需防篡改须自建服务端；本游戏目前无服务端，首发阶段成绩只能作娱乐参考 |

**最关键的两条产品影响：**

1. **擂台赛只认“分数高者胜”，没有“分数低者胜”模式。** 我们的挑战规则是“发射次数越少越好”，必须通过分数映射把“次数少”转成“分数高”（见 B2）。这是强制要求，不是可选项。
2. **擂台赛的胜负只由一个分数决定。** 我们的三级比较规则（发射次数 → 星星 → 通关时间）无法直接用平台的单分数比较实现，必须把三级比较编码进同一个分数（见 B2 的打包分数方案），或接受平台 verdict 与产品规则不一致。

## 1. 官方擂台赛是否支持分数越低排名越高

**结论：不支持（未提供）。[官方文档]**

证据（擂台赛组件指南，2026-12-10 查询）：

- 守擂成功定义：“任意用户参与擂台赛且在擂台赛举办期间**未超过**发起者的分数，视为发起者本次守擂成功”。
- 挑战成功定义：“参与擂台赛并**超过**擂主设定的目标分数后，视为本擂台赛挑战成功”。
- 最终分数规则：“擂台赛的最终分数将取中途上报分数和最终上报分数中**最高**的一次”。
- 中途退出：“中途退出的擂台赛，本次挑战为 **0 分**”（0 分为最差成绩，进一步证明分数越高越好）。

全文没有任何“分数越低越好”“用时越短越好”或排序方向开关的说明。

**游戏玩法 ID 的战绩类型：**

- 指南写明上报结果支持“数值、时间格式、枚举格式”三种战绩类型。
- 但官方文档没有说明“时间型”是否按“越短越好”排序，也没有说明在哪里配置排序方向。
- **时间型排序方向 [待验证]**，下一步核实方法：用户在 MP 后台创建游戏玩法 ID 时查看时间型的配置项（是否有“越小越好”选项）；或咨询微信官方客服。

**对本游戏的影响：**

- 不能直接把“发射次数”当作分数上报（次数越少越好，与平台“越高越好”相反）。
- 必须做分数映射（见 B2）。映射后，擂台赛的胜负判定与产品规则一致。

来源：

- 擂台赛组件指南 https://developers.weixin.qq.com/minigame/dev/guide/open-ability/tournament
- RankManager.update https://developers.weixin.qq.com/minigame/dev/api/open-api/game-component/RankManager.update.html

## 2. RankManager 实际接口的分数范围、排序规则和限制

**结论：6 个方法已核实；score 取值范围未在文档中说明 [待验证]。[官方文档]**

### 2.1 入口

- `wx.getRankManager()`：初始化并返回擂台赛管理器实例，全局单例。
- 基础库 **3.14.2** 开始支持，低版本需做兼容处理。
- 功能描述原文：“用于管理游戏得分存取、得分排行榜（开发中）以及擂台赛功能”。
- **注意：“得分排行榜（开发中）”——平台自带的得分排行榜尚未开放。** 当前可用的排名机制就是擂台赛本身；如需展示好友排行榜，须另走开放数据域路线（见 §5），与擂台赛无关。

来源：https://developers.weixin.qq.com/minigame/dev/api/open-api/game-component/wx.getRankManager.html

### 2.2 方法清单

| 方法 | 基础库 | 作用 | 关键规则 |
|---|---|---|---|
| `update(Object)` | 3.14.2+ | 上报用户分数 | 发起前上报 = 擂主基准分；擂台赛中上报 = 挑战者分数，并结束擂台赛、弹出结果页；一次 update 只能创建一个擂台赛；针对同一次上报多次调用 createChallenge 将返回已创建的擂台赛 |
| `middleUpdate(Object)` | 3.10.1+ | 游戏中途更新分数 | 不触发结算页；触发分数超越播报和排行榜更新；最终分数取中途与最终上报中最高的一次 |
| `abort(Object)` | 3.14.2+ | 中途退出擂台赛 | 若进行中则关闭所有相关组件；中途退出的挑战计 0 分 |
| `getScore(Object)` | 3.14.2+ | 查询当前用户得分数据 | 见 §2.3 |
| `createChallenge(Object)` | 3.14.2+ | 创建擂台赛，唤起擂台赛起始页 | 须先 update 上报擂主分数 |
| `onChallengeStart(callback)` / `offChallengeStart(callback)` | 3.14.2+ | 监听/取消监听擂台赛开始事件 | 由擂台赛卡片进入后，用户点击擂台赛页上的“立即挑战”时触发 |

来源：https://developers.weixin.qq.com/minigame/dev/api/open-api/game-component/RankManager.html

### 2.3 update / middleUpdate 参数

- `scoreKey`（string，必填）：玩法唯一标识，在 MP 后台“运营功能管理-基础配置-游戏玩法 ID”中配置。
- `score`（number，必填）：分值。**文档只写 number，未给取值范围。**
- `subScoreKey`（number，选填）：可选子 key，**正整数，取值范围 1–1000**，用于游戏同一玩法的关卡区分；基础库 3.12.1 开始支持。
- 回调：`success` / `fail` / `complete`，不支持 Promise 风格调用。

**分数范围 [待验证]：**

- 官方文档未说明 score 是否允许负数、小数，也未说明最大值。
- 本游戏方案按最保守口径执行：上报整数、非负、数值控制在 1 亿以内（见 B2）。
- 下一步核实方法：MP 后台创建玩法 ID 后，用测试号上报边界值（0、负数、小数、超大值）观察 success/fail，或咨询官方客服。

来源：https://developers.weixin.qq.com/minigame/dev/api/open-api/game-component/RankManager.update.html 、https://developers.weixin.qq.com/minigame/dev/api/open-api/game-component/RankManager.middleUpdate.html

### 2.4 getScore 参数与返回值

- `scoreKeys`（string 数组，必填）：玩法唯一标识数组。
- `subScoreKeys`（number 数组，选填）：基础库 3.12.1 开始支持。
- `periodType`（number，必填）：查询周期——1 自然日最高分；2 自然周最高分；3 自然月最高分；4 历史最高分；5 最新得分。
- 返回：`res.scores`，格式 `{ 'score_key': { score: 100, timestamp: 1234567890 } }`。

来源：https://developers.weixin.qq.com/minigame/dev/api/open-api/game-component/RankManager.getScore.html 、得分存档服务 https://developers.weixin.qq.com/minigame/dev/guide/open-ability/storage-server/storage-score

### 2.5 排序规则（平台侧）

- 平台只比较 score 一个数字：高者胜出；相等时挑战者“未超过”擂主，视为守擂成功（挑战者失败）。
- **平局时挑战者失败**，这一点对本游戏很重要：B2 的打包分数必须保证“产品规则下的胜者”在数值上严格大于另一方，否则会出现“按产品规则应赢、按平台判定却输”的情况。
- 平台不提供多字段排序（没有“先比 A 再比 B”的接口）。

### 2.6 其他限制

- 擂主发起后不可再次参与，分数不可更改。
- 参与玩家在赛事有效期内可多次尝试。
- 每个擂台赛的有效时间可开发者自定义（上限未在文档中说明，[待验证]）。
- 擂台赛发起入口、条件由开发者自定义并控制；开发者可在 MP 后台配置最低擂台赛发起门槛。
- 固定入口发起：通过 MP 后台获得每个擂台赛的 openlink，用 `wx.createPageManager()` 实现（该接口的版本要求 [待验证]）。
- 查询擂台赛用户参与数据（`getGamePkShareData`）：灰度测试中，仅统计通过小程序卡片发起的邀请；须通过小游戏官方插件调用（`GameGlobal.miniGameCommon.getGamePkShareData`），返回 `shareCount` / `shareChatCount`（0–5 的意愿/扩散强度分）。

## 3. 是否可以将发射次数转换成越高越好的分数

**结论：可以（原理上）。[官方文档 + 推理]**

- score 是普通 number，平台只做数值比较，不校验分数的业务含义。
- 任何严格单调递减映射（发射次数越少 → 分数越高）都能让平台的胜负判定与产品规则一致。
- 约束只有三条（见 §2.3）：整数、非负、数值别超出平台未公开的上限——三条均未在文档中写明，按保守口径执行，见 B2。
- 具体映射公式、 worked 示例与回退方案见 `level1-friend-challenge-scoring-2026-12-10.md`。

## 4. 微信基础库 3.16.1 的要求是否准确

**结论：不准确。官方指南要求 3.14.2+、微信 8.0.68+；v3.16.1 的更新内容与擂台赛无关。[官方文档]**

### 4.1 擂台赛的官方版本要求

- 擂台赛组件指南 §4：“版本要求：从基础库 **3.14.2** 开始支持；支持平台：Android 微信 **8.0.68** 及以上版本、iOS 微信 **8.0.68** 及以上版本”。
- 各 API 页一致：`wx.getRankManager` / `update` / `getScore` / `createChallenge` 均为 3.14.2 开始支持。

### 4.2 v3.16.1 实际更新内容（官方基础库更新日志，2026-12-10 查询）

v3.16.1（2026-04-15）：

1. 游戏新增语音房；
2. official-account-publish path 和 recommend-link 参数调整下线；
3. shareToOfficialAccount path 和 recommendLink 参数调整下线；
4. 小游戏福利分组礼包领取后展开礼包重复问题修复。

**四条均与擂台赛无关。** 所谓“基础库 3.16.1 要求”在官方文档中没有依据，应予纠正。

### 4.3 与擂台赛相关的其他版本记录（同一更新日志）

| 版本 | 日期 | 与擂台赛相关的内容 |
|---|---|---|
| v3.18.2 | 2026-11-20 | 小游戏 openlink 统一 onclose 回调（与固定入口发起相关） |
| v3.17.3 | 2026-08-20 | 小游戏擂台赛组件领奖 bug 修复 |
| v3.16.2 | 2026-05-15 | 小游戏支持游戏互动关系链 |
| v3.16.0 | 2026-04-03 | 小游戏擂台赛体验优化（优化，非准入门槛） |
| v3.15.1 | 2026-03-13 | 小游戏擂台赛现网问题修复 |
| v3.11.0 | 2025-10-14 | 小游戏擂台赛（组件上线） |

### 4.4 其他组件或接口的版本限制

| 接口/能力 | 版本要求 | 来源 |
|---|---|---|
| `wx.getRankManager` 及主要方法 | 基础库 3.14.2+ | RankManager 各 API 页 |
| `subScoreKey` 参数 | 基础库 3.12.1+ | update / getScore / middleUpdate 页 |
| `middleUpdate` | 基础库 3.10.1+ | middleUpdate 页 |
| 微信客户端 | Android / iOS 微信 8.0.68+ | 擂台赛指南 §4 |
| `wx.createPageManager`（固定入口发起） | [待验证] | 指南未写版本号，下一步在该接口文档页核实 |
| `getGamePkShareData`（参与数据查询） | 灰度测试 + 小游戏官方插件 | 擂台赛指南 §4.6 |

**建议：以 3.14.2 为最低兼容线。** 低版本用户：进入游戏时检测 `wx.getRankManager` 是否存在，不存在则隐藏擂台赛入口（降级为普通通关页），不要让接口缺失导致报错。是否把最低基础库提高到 3.16.0 以上以获得“擂台赛体验优化”，属于发布策略问题，待真机验证后决定，不作为本轮结论。

来源：基础库更新日志 https://developers.weixin.qq.com/miniprogram/dev/framework/release/ ；擂台赛指南 https://developers.weixin.qq.com/minigame/dev/guide/open-ability/tournament

## 5. Cocos Creator 3.8.6 微信小游戏构建如何接入

**结论：可行；擂台赛是主域 API，不需要开放数据域。[官方文档]**

### 5.1 构建流程（Cocos 官方文档，2026-12-10 查询）

1. 在微信官方文档下载微信开发者工具。
2. 在编辑器主菜单“偏好设置 → 外部程序”中设置微信开发者工具路径。
3. 登录微信公众平台，找到 AppID。
4. 菜单栏“项目 → 构建发布”，发布平台选择“微信小游戏”。
5. 构建选项设置完成后点“构建”；构建完成后点“构建任务”左下角文件夹图标，发布包在项目 `build` 目录下生成 `wechatgame` 文件夹（以构建任务名为准），内含微信环境的配置文件 `game.json` 和 `project.config.json`。
6. 点构建任务右下角“运行”按钮，打开微信开发者工具。

来源：Cocos Creator 官方文档《发布到微信小游戏》https://docs.cocos.com/creator/4.0/manual/zh/editor/publish/publish-wechatgame.html（该页微信小游戏章节描述 3.8 构建流程；3.8.6 编辑器实际字段以 Windows 端实测为准，见 [待验证]）

### 5.2 与擂台赛相关的构建选项

| 选项 | 字段名 | 与擂台赛的关系 |
|---|---|---|
| 设备方向 | `orientation` | 本游戏横屏，选 Landscape，写入 `game.json` |
| AppID | `appid` | 必填；面板默认 `wx6ac3f5090a6b99c5` 仅供测试，正式包必须换真实 AppID，写入 `project.config.json` |
| 生成开放数据域工程模板 | `buildOpenDataContextTemplate` | 做排行榜才勾；**擂台赛不需要勾**（见 §5.3） |
| 分离引擎（引擎插件） | — | 引擎代码不打包进游戏包，由微信平台提供，减小包体；仅支持 js 模式；对擂台赛无影响 |
| 初始场景分包 | `startSceneAssetBundle` | 首场景依赖资源构建到内置 Asset Bundle，提高加载速度；与擂台赛无关 |

### 5.3 关键区分：擂台赛 ≠ 开放数据域排行榜

这是最容易混淆的一点，明确写清：

- **擂台赛（RankManager）是主域 API。** 在 Cocos 的 TS 代码中通过 `window['wx'].getRankManager()` 调用（须先判断 `typeof wx !== 'undefined'`，以便在编辑器预览、浏览器等非微信环境下降级）。不需要建开放数据域工程，不需要 `SubContextView`，不需要 `sharedCanvas`。
- **开放数据域只用于好友关系链排行榜。** 只有在开放数据域里才能调用 `wx.getFriendCloudStorage` 读取好友托管分数，再画到 `sharedCanvas` 上由主域的 `SubContextView` 显示。构建面板的“生成开放数据域工程模板”就是为这个准备的，产物在 `build/wechatgame/openDataContext`。
- 本游戏如后续要做“好友排行榜”展示，才需要开放数据域；只做擂台赛挑战，不需要。

### 5.4 包体与分包

- 微信官方口径（2026-12-09 已核对）：主包 ≤4MB，主包 + 分包 ≤30MB，单个普通分包不限大小，单个独立分包 ≤4MB。
- 擂台赛接入代码本身只有几次 `wx` API 调用，对包体无实质影响；不改变已有包体结论。
- 开放数据域目录不得放在分包里（如后续启用，须注意）。

### 5.5 待验证

- [待验证] 3.8.6 编辑器构建面板的实际字段名与上述文档是否一致，须在 Windows 端实测确认（本机无 Creator，不编造面板细节）。
- [待验证] `wx.getRankManager` 在 Cocos 3.8.6 构建产物中的实际可用性（真机验证：开发版进入通关页后调用 `wx.getRankManager` 是否返回实例）。

## 6. 微信 MP 后台需要哪些配置、权限和游戏玩法 ID

**结论：三处配置已核实；是否需要单独开通组件权限 [待验证]。[官方文档]**

### 6.1 游戏玩法 ID

- 位置：MP → 运营功能管理 → 基础配置 → 游戏玩法 ID 设置。
- 用途：上报用户当局游戏结果的唯一标识（即 `scoreKey`）。
- 战绩类型：数值型、时间型、枚举型（见 §1，时间型排序方向 [待验证]）。
- **生效后，除枚举值新增/修改名称外，不支持更改。** 因此 scoreKey 与战绩类型必须一次定对；建议本游戏用数值型（配合 B2 的分数映射），不要用时间型。
- 本游戏建议：一个玩法 ID（如 `ylgj_level_clear`，最终命名以 MP 后台实际创建为准）+ `subScoreKey` = 关卡号（第 1 关为 1），覆盖全部关卡；不要每关建一个玩法 ID。

### 6.2 擂台赛配置

- 位置：MP → 能力地图 → 擂台赛组件 → 关联擂台赛的奖励、ID。
- 最低擂台赛发起门槛：MP 后台可配置（例如通关分数门槛）。
- 有效时间：开发者自定义（上限未在文档中说明，[待验证]）。
- 按自然日结算：2026-01 更新新增，适用于游戏每日关卡的场景（可选配置，本游戏首发挑战为单关挑战，不强制使用）。

### 6.3 奖励礼包（4 个，必须配齐）

- 礼包类型：擂台赛礼包（另有礼包接入文档，见指南 §2 的链接）。
- 需要提供 4 个礼包 id：
  - 礼包 1：擂主守擂成功保底奖励；
  - 礼包 2：擂主守擂成功稀有奖励；
  - 礼包 3：参与者挑战成功保底奖励；
  - 礼包 4：参与者挑战成功稀有奖励。
- 建议每个礼包内只包含一个道具；多个道具时采用首个道具的 icon 与名称为 C 端展示；建议上传透明底 icon 图。
- 建议擂主与挑战者在相同场景（保底、抽奖）奖励相同。
- 稀有奖励支持配置微信礼物作为奖励，支持针对新用户配置不同的奖励和概率。
- 2026-04 更新：新增支持按不同类型用户配置不同的奖励规则；新增“社交玩法激励包”奖励（微信礼物/优惠券）。
- 奖励领取事件：通过 `wx.onOfficialComponentsInfoChange` 监听 `challengeRewardsComponentInfo.receiveDetail`，`awardResult` 1 全部领取成功、2 部分领取成功、3 领取失败；`receivedRareReward` 标识是否领到稀有奖励。

### 6.4 权限 [待验证]

- 官方指南正文未写明擂台赛组件是否需要单独申请权限、是否所有小游戏类目可用。
- 小游戏功能服务更新日志提到 2026-01“权限管理系统上线”、2026-07“功能权限新增资金管理”，但未明确擂台赛组件的权限归属。
- 下一步核实方法：用户在 MP 后台打开“能力地图 → 擂台赛组件”，查看是否显示“申请开通/已开通”状态；如需申请，记录申请入口与审核条件。

来源：擂台赛指南 https://developers.weixin.qq.com/minigame/dev/guide/open-ability/tournament ；小游戏功能服务更新日志 https://developers.weixin.qq.com/minigame/introduction/release

## 7. 分享、挑战进入游戏和服务通知回流的具体限制

**结论：主流程已核实；订阅消息模板与频次、有效期上限 [待验证]。[官方文档]**

### 7.1 分享：动态战况看板，不是静态卡片

- 接入组件后，分享不再是一张静态卡片，而是一个动态的“战况看板”。
- 群聊场景以聊天工具卡片形式分享：卡片可实时展示挑战成功人数；在用户参与/挑战成功/擂台赛结束时，通过群内消息形式下发全局通知。
- 官方指南功能说明原文：“游戏外，以「服务通知」和「聊天工具」的社交形式增加回流触达”。

### 7.2 挑战进入游戏：onShow 半屏 + onChallengeStart

流程（官方指南 §4.3）：

1. 用户从他人分享的擂台赛卡片进入小游戏；
2. 小游戏在 `onShow` 时弹起加入擂台赛半屏；
3. 用户点击半屏上的“立即挑战”按钮，擂台赛挑战开始；
4. 游戏通过 `rankManager.onChallengeStart(callback)` 监听事件，在回调中处理挑战开始逻辑（须按 `challengeInfo.scoreKey` / `subScoreKey` 定位到对应关卡，开始该关的挑战对局）。

限制：

- 擂主发起后不可再次参与，分数不可更改。
- 参与玩家在赛事有效期内可多次尝试（多次尝试的成绩取最高者作为最终成绩，见 §2.5）。
- 每个擂台赛的有效时间可开发者自定义（上限 [待验证]）。
- 聊天工具的分享功能要求小游戏具备有效的登录态：为确保用户分享擂台赛时游戏已建立登录态，需要在擂台赛开始前调用 `wx.login` 完成登录流程。
- 固定入口发起：通过 MP 后台获得每个擂台赛的 openlink，用 `wx.createPageManager()` 实现（版本要求 [待验证]）。

### 7.3 服务通知回流：被超越提醒

- 2026-02 上线公告口径（微信公开课，经新浪/IT之家等转载）：“组件支持订阅消息通知，擂主可在游戏内订阅‘被超越提醒’”。
- 官方指南正文只写“以「服务通知」和「聊天工具」的社交形式增加回流触达”，未展开订阅消息的模板、授权流程与频次限制。
- **[待验证]：** 订阅消息的模板 ID、用户授权方式（游戏内订阅入口形态）、每次授权可推送几次、被超越提醒的触发条件与文案，均须在 MP 后台订阅消息模板与擂台赛组件配置页核实。
- 注意：订阅消息一般遵循“用户主动订阅、一次授权一次推送”的平台规则，具体以 MP 后台实际配置为准，不要在接入前向用户承诺推送频次。

### 7.4 其他限制

- 一次 `update` 上报的分数只能创建一个擂台赛；针对同一次上报多次调用 `createChallenge` 将返回已创建的擂台赛（不要重复创建）。
- 查询擂台赛用户参与数据（`getGamePkShareData`）为灰度测试，仅统计通过小程序卡片发起的邀请，须通过小游戏官方插件调用；返回的是 0–5 的意愿/扩散强度分，不是精确的邀请人数。

来源：擂台赛指南 https://developers.weixin.qq.com/minigame/dev/guide/open-ability/tournament ；2026-02 上线公告转载 https://finance.sina.cn/2026-02-11/detail-inhmnaif4651443.d.html（二级来源，仅用于订阅消息存在性的佐证，细节以官方指南与 MP 后台为准）

## 8. 是否需要服务端验证，以及如何降低客户端篡改成绩的风险

**结论：平台不强制，也不提供擂台赛分数的服务端校验接口（已查文档未见）；如需防篡改须自建服务端；本游戏目前无服务端。[官方文档 + 分析]**

### 8.1 平台是否提供服务端验证

- RankManager 的 6 个方法（update / middleUpdate / abort / getScore / createChallenge / onChallengeStart）均为客户端接口；`getScore` 也是客户端查询。
- 得分存档服务同样是“客户端上报 + 客户端查询”，没有服务端接口。
- 多轮检索官方文档，未找到 RankManager 分数的服务端查询/校验接口（access_token / 云调用均未见）。
- **平台未提供擂台赛分数服务端校验接口（以 2026-12-10 已查官方文档为准）。[待验证]** 下一步核实方法：MP 后台确认，或咨询微信官方客服；如官方后续开放服务端接口，本报告须修订。

### 8.2 唯一相关的官方机制：开放数据签名校验（不适用于擂台赛分数）

- 官方《开放数据校验与解密》文档提供的方法针对 `wx.getUserInfo` 等开放数据：接口返回 `rawData` 与 `signature`（`signature = sha1(rawData + session_key)`），开发者把两者发到自己的服务端，用用户对应的 `session_key` 重新计算签名并比对，验证数据完整性；敏感数据用 AES-128-CBC 解密。
- 该机制校验的是“微信返回给客户端的用户数据是否被篡改”，**不是**“客户端上报的游戏分数是否真实”。RankManager.update 上报的分数不经过这套签名流程，不能直接复用。
- 来源：https://developers.weixin.qq.com/minigame/dev/guide/open-ability/signature.html

### 8.3 是否需要服务端验证

- 平台不强制：没有服务端也能接入擂台赛（纯客户端上报即可）。
- 但纯客户端上报的分数完全由客户端决定，技术上可被篡改（改包、改内存、重放请求）。擂台赛奖励如有价值，必然有人刷分。
- 本游戏现状：**目前没有任何服务端/云开发。** 因此首发阶段如接入擂台赛，成绩只能作娱乐参考，奖励必须以低价值道具为主（例如少量游戏内货币、装扮碎片），不得发放高价值或可变现奖励。

### 8.4 降低篡改风险的设计（提案，须有服务端后才能实施）

以下为设计建议，不是已验证方案；每一项都依赖自建服务端或云开发，首发前不可用：

1. **对局日志重算校验（核心手段）。** 客户端每局上传完整对局日志（每发的发射角度/力度/落点、星星收集、时间戳、随机种子、对局 token）；服务端用同一套确定性物理逐发重算，验证上报的发射次数、星星数、通关时间是否真实可达；重算不一致则拒绝该成绩。本游戏物理为手写确定性 2D 物理（固定步长 1/60），具备服务端重算的可行性，但重算服务本身须另行开发与验证。
2. **异常规则拦截。** 发射次数低于关卡理论最小值、通关时间短于物理最短时间、同一用户短时间内多次上报异常分数、分数跳变过大时，标记或拒绝。
3. **对局会话绑定。** 每次对局开始前由服务端下发一次性对局 token，成绩上报须携带该 token；token 一次有效、过期作废，防止重放旧成绩。
4. **奖励分级。** 通过服务端校验的成绩发正常奖励；未校验（纯客户端上报）的成绩只发参与奖；高价值奖励只发给已校验成绩。
5. **客户端加固（辅助，不能替代服务端校验）。** 代码混淆、关键常量不以明文暴露、异常行为上报。加固只能提高篡改成本，不能杜绝篡改。

### 8.5 结论

- 擂台赛可以“先上娱乐版、后补校验版”：P1 预研通过后，首发可只做纯客户端上报 + 低价值奖励；服务端校验作为后续专项，待服务端立项后再实施。
- 不得在无服务端校验的情况下，向用户承诺“擂台赛成绩绝对公平”或发放高价值奖励。

## 9. 接入前检查清单（给下一阶段）

1. MP 后台创建游戏玩法 ID（数值型），记录 scoreKey；核实时间型排序方向（如坚持用时间型）。
2. MP 后台“能力地图 → 擂台赛组件”核实开通状态与权限要求。
3. 配置 4 个礼包 id；确认奖励内容与概率。
4. 确认擂台赛有效期上限、最低发起门槛、按自然日结算是否启用。
5. 核实 score 取值范围（整数/负数/小数/最大值），用测试号上报边界值验证。
6. 核实订阅消息模板与“被超越提醒”的授权与频次。
7. 真机验证：低版本（基础库 < 3.14.2、微信 < 8.0.68）下降级表现；`wx.getRankManager` 可用性；onShow 半屏加入流程；onChallengeStart 回调。
8. 服务端校验立项评估（是否做、做到什么程度、奖励分级方案）。

## 10. 参考资料（全部为官方文档，查询日期 2026-12-10）

| 资料 | 链接 |
|---|---|
| 擂台赛组件指南 | https://developers.weixin.qq.com/minigame/dev/guide/open-ability/tournament |
| RankManager | https://developers.weixin.qq.com/minigame/dev/api/open-api/game-component/RankManager.html |
| wx.getRankManager | https://developers.weixin.qq.com/minigame/dev/api/open-api/game-component/wx.getRankManager.html |
| RankManager.createChallenge | https://developers.weixin.qq.com/minigame/dev/api/open-api/game-component/RankManager.createChallenge.html |
| RankManager.update | https://developers.weixin.qq.com/minigame/dev/api/open-api/game-component/RankManager.update.html |
| RankManager.getScore | https://developers.weixin.qq.com/minigame/dev/api/open-api/game-component/RankManager.getScore.html |
| RankManager.middleUpdate | https://developers.weixin.qq.com/minigame/dev/api/open-api/game-component/RankManager.middleUpdate.html |
| 得分存档服务 | https://developers.weixin.qq.com/minigame/dev/guide/open-ability/storage-server/storage-score |
| 社交能力接入指南 | https://developers.weixin.qq.com/minigame/introduction/commercialization/social-contact/ |
| 小游戏功能服务更新日志 | https://developers.weixin.qq.com/minigame/introduction/release |
| 基础库更新日志 | https://developers.weixin.qq.com/miniprogram/dev/framework/release/ |
| 开放数据校验与解密 | https://developers.weixin.qq.com/minigame/dev/guide/open-ability/signature.html |
| 转发指南（分享卡片 5:4） | https://developers.weixin.qq.com/minigame/dev/guide/open-ability/share/share.html |
| wx.shareAppMessage | https://developers.weixin.qq.com/minigame/en/dev/api/share/wx.shareAppMessage.html |
| Cocos Creator 发布到微信小游戏 | https://docs.cocos.com/creator/4.0/manual/zh/editor/publish/publish-wechatgame.html |

## 11. 未做事项（明确列出，不冒充已做）

- 未编写正式接入代码；未修改任何工程；未在 MP 后台做任何配置。
- 未在真机或开发者工具上验证任何接口行为；本报告全部结论来自官方文档阅读。
- 未核实：score 取值范围、时间型排序方向、擂台赛有效期上限、组件开通权限、订阅消息模板与频次、wx.createPageManager 版本要求、3.8.6 编辑器构建面板实测。以上均已标记 [待验证] 并给出下一步核实方法。
- “基础库 3.16.1 要求”的说法已按官方文档纠正为 3.14.2+；如 Claude 补充材料中有其他版本断言，以本报告为准。
