# YLJ006-RUN-END-INVESTIGATION-02 根因调查报告

- 基线：B-A `7be9a753`、RUN-END 修复代码 `52a8030c`、交付复核 `d8636f1a`、最新实测 `79c29d8a`
- 工程：YLJ-006 独立灰盒 `yang-liao-ge-jiang-level1-greybox`
- 性质：只读调查。**本轮未修改任何代码、场景、Prefab、配置或 ZIP，未触碰 YLJ-001/002/003、C11、C12、D1，未要求用户操作 Creator。**
- 证据等级：源码=E1 静态确认；日志=E3 Creator 3.8.6 + Bullet 实测确认；官方文档=外部依据（注明版本范围）；机制推断逐项标注，未验证不冒充实测。

## 1. 代码证据（E1）

`assets/scripts/GreyboxMain.ts`（SHA256 `5088d007ce1fd7c84c76bb2fc9495275d6bdf032ec8cae5040664183181ab2d7`）：

- L41-42：`runId` 实例字段，构造时生成。
- L53-55：`log()` 经 `console.log` 输出 `[YLJ006][tag] runId=...`。
- L57-59：`onLoad()` 输出唯一 RUN-BEGIN。
- L51：`runEndLogged=false`；L70-74：`emitRunEnd(reason)` 先判防重标志、置 `true` 后输出同 runId 的 RUN-END 带 `reason=`。
- L75：`onDisable()` 调用 `emitRunEnd('onDisable')`。
- L76-83：`onDestroy()` 先调用 `emitRunEnd('onDestroy')`，再执行六条 `input.off` 解绑。
- 全工程无第二个 RUN-END 输出点、无定时器延迟输出。代码侧不存在“写了但被前置错误挡住”的路径：两个回调的第一件事就是输出。

## 2. 实测事实（E3）

- 修复前三轮（`7be9a753`）：RUN-BEGIN 3 条、RUN-END 0 条；第 2 轮停止瞬间有 `[PreviewInEditor] IPC message has been lost` 警告。
- 修复后一轮（`79c29d8a`，runId `YLJ006-20261215021942-1c0e`）：RUN-BEGIN 1 条、RUN-END 0 条（grep 计数 1/0）；日志尾 10:22:17 最后一条 TICK 后，10:22:19 直接 `[PreviewInEditor] 预览环境初始化完毕`，无 RUN-END、无 reason、无 error。
- 同轮 BUILD 回读 `angularFactor=(0, 0, 0)`、`rotation=visualOnly`、实心平台，313 条 euler 全 `(0.0,0.0,0.0)`：修复版确认在跑，B-A 无退化。
- 关键新增信息：把输出点从仅 onDestroy 提前到 onDisable（生命周期顺序中更早）后，仍无可见 RUN-END。说明问题不在“onDestroy 太晚”这一层，脆弱点在更外层：预览停止时，组件回调与日志通道至少有一方先于 RUN-END 送达而终止。

## 3. Cocos Creator 生命周期依据（官方文档）

- 官方生命周期文档给出的完整顺序为 `onLoad -> onEnable -> start -> update -> lateUpdate -> onDisable -> onDestroy`；`onDisable` 在组件 `enabled` 由 true 变 false 或节点 `active` 由 true 变 false 时触发；`onDestroy` 在组件或节点调用 `destroy()` 时触发、帧末回收。（docs.cocos.com 生命周期回调页；3.x 系列口径一致，本机无 3.8.6 编辑器可直接核对，3.8.6 专属行为仍属未验证。）
- 上述保证的前提是引擎正常走完场景卸载/节点销毁流程。官方文档**没有**承诺“编辑器停止 PreviewInEditor 预览”会先让运行时走完该流程再拆除预览环境——这正是本问题的空白地带。
- 官方预览文档只说明 Preview in Editor 可运行/暂停/单步/停止，未给出停止时运行时回调与日志通道的时序保证。
- 官方扩展消息系统文档说明编辑器内通信基于 IPC，扩展可监听广播消息（如 `scene:ready` 示例），并可在 Developer 的 Message List 面板查看开放消息清单；但文档未列出“预览停止”的现成广播名，不能凭空认定存在。

## 4. 已排除与尚不能确定

### 已排除（证据充分）
1. 代码没写/写错/被挡：两回调首行即输出（E1）。
2. 跑旧包：修复后 BUILD 特征与修复版源码一致（E3）。
3. Console 筛选/复制遗漏：同通道同前缀的 RUN-BEGIN/TICK/STATE 完整采集（E3）。
4. “仅 onDestroy 太晚”：提前到 onDisable 后仍缺失（E3），该解释已被实测否定为充分原因。

### 尚不能确定（现有证据无法区分）
- **情形 A：回调未执行。** 停止预览时编辑器直接重置/终止预览环境（日志尾“预览环境初始化完毕”紧随最后一条 TICK），运行时未走场景卸载，onDisable/onDestroy 均未被调用。
- **情形 B：回调执行但日志丢失。** 回调已 `console.log`，但 PreviewInEditor 的 IPC 日志通道已在拆除，消息未送达编辑器 Console；修复前第 2 轮的 `IPC message has been lost` 与此吻合，但不能证明丢失的正是 RUN-END。
- 两种情形的共同结论（可确定）：**只要结束信号依赖“停止瞬间运行时回调 + 同一条预览 IPC 通道”，就不可靠**；继续在运行时堆叠更早的生命周期回调（onDisable 已试）不能解决。可靠方案必须把信号移到通道之外或停止之前。

## 5. 候选方案比较

| 方案 | 触发时机/信号来源 | 依赖预览 IPC | 漏报风险 | 重复风险 | 修改范围/风险 |
|---|---|---|---|---|---|
| **A. 编辑器侧判读规则（推荐）**：以日志中 `[PreviewInEditor] 预览环境初始化完毕`（或下一轮 RUN-BEGIN）作为上一轮结束标记，RUN-END 缺失不再视为失败 | 编辑器自身输出，停止后必然出现（四轮日志均有，E3） | 否（编辑器侧） | 无（标记由编辑器产生） | 无 | 零代码修改；仅改验收判读口径。代价：结束标记不带 runId，靠时序配对（单轮日志内无歧义） |
| B. 运行时持久化探针：`emitRunEnd` 内同步写 `sys.localStorage`（runId+reason），下一轮 `onLoad` 读出并打印上一轮结束记录 | 回调执行时落盘，下一轮经正常通道报出 | 否（绕开停止瞬间通道） | 情形 A（回调未执行）仍漏，但能**区分 A/B**：有记录=B 已证实，无记录=A | 防重标志已有；读后清除防重复报 | 仅 GreyboxMain.ts 日志段小改；localStorage 在预览环境可用性须实测；不碰物理/玩法 |
| C. 心跳落盘：每条 TICK 同步写 localStorage（runId+时间），下一轮报上一轮最后心跳 | 运行期周期写入，停止前已落盘 | 否 | 结束时刻只能定位到最后心跳（约 2 秒粒度），不能证明回调执行 | 读后清除 | 同 B；写频率低（2 秒一次）；适合只要“本轮确实结束过”的证据时 |
| D. 编辑器扩展监听预览停止广播 | 编辑器侧事件（若存在） | 否 | 广播名是否存在未证实，须先在 Message List 面板核查；不存在则方案不成立 | 扩展侧防重 | 新增扩展工程，范围最大；为一条日志引入扩展不划算，仅当未来需要编辑器自动化时考虑 |
| E. 运行时更早事件探针：`game.on(Game.EVENT_HIDE)`、页面 `beforeunload` 等 | 停止/隐藏瞬间 | **是**（仍走同一通道） | 与现状同病：通道先拆则照样丢；EVENT_HIDE 官方注明 Web 平台不保证触发 | 防重标志可控 | 小改但不可靠，不推荐作为解决手段，仅可作 B 的辅助探针 |
| F. 改用浏览器预览验收日志 | 浏览器 Console 不随停止拆除 | 否 | 浏览器预览与编辑器预览环境不同，结论不能直接替代 PreviewInEditor 行为 | 无 | 零代码；可作对照实验区分 A/B 的旁证，但改变验收环境 |

## 6. 推荐方案与最小实施范围

**推荐 A（立即生效，零代码）+ 视需要 B（一次探针，定性 A/B）：**

1. 验收判读改为：每轮以 RUN-BEGIN 为始、以其后第一条 `[PreviewInEditor] 预览环境初始化完毕` 或下一轮 RUN-BEGIN 为终；RUN-END 若出现则为加分证据，缺失不判失败。理由：四轮实测该编辑器标记从未缺失（E3），且不依赖运行时回调与 IPC 时序，正是任务要求的“编辑器侧更可靠的停止信号”的现成形态。
2. 若审查方仍要求区分情形 A/B，再单独授权方案 B 的最小探针：只改 GreyboxMain.ts 日志段（`emitRunEnd` 内同步写 localStorage、`onLoad` 读上一轮记录并清除），不改 RUN-BEGIN/runId 生成、不改 B-A 物理与任何玩法；跑一轮即可定性：下一轮打印出上一轮 reason ⇒ 回调执行过、日志丢在通道（B）；无记录 ⇒ 回调未执行（A）。定性后探针可保留（作为跨轮结束证据）或移除，由审查决定。
3. 不推荐 E（同通道堆回调，已被 onDisable 实测证明无效方向）；D 仅在未来做编辑器自动化时再评估，且须先核查 Message List 是否真有预览停止广播，不得预设存在。

## 7. 后续实测验收标准（任一方案获授权后）

- 方案 A：无需新实测；用现有四轮日志回放判读，每轮 BEGIN 与结束标记一一配对即闭合 RUN-END 项，标记为“以编辑器侧信号验收”。
- 方案 B：用户跑 2 轮（第 2 轮用于读出第 1 轮记录）：第 2 轮日志出现上一轮 runId 的结束记录（含 reason）或明确无记录，二者任一都完成 A/B 定性；同时确认 RUN-BEGIN 每轮恰好 1 条、无重复结束记录、B-A 表现无退化（euler 全 0、移动/跳跃正常）。
- 无论哪种，RUN-END 在未获新证据前继续标记 UNVERIFIED，不宣称 Creator 实测全部通过。

## 8. 边界声明

本轮只新增本调查报告；未修改 GreyboxMain.ts（SHA256 复算 `5088d007…` 未变）、场景、Prefab、配置、物理参数与 ZIP（SHA256 `416a247b…` 未变）；未制作新测试包；未要求用户操作 Creator；未触碰 YLJ-001/002/003、C11、C12、D1；未将 YLJ-006 内容迁移到正式工程。任何实施须另行授权。
