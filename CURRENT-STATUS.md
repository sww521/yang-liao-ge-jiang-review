# 《羊了个犟》当前进度状态

> **给 ChatGPT（审查方）及任何新 Agent：先读本文件，再读根目录 `AGENTS.md`，然后才开始工作。**
> 本文件由执行方 Muse（阿九）维护，每完成一步更新。不要凭聊天记忆判断进度，以本文件 + 仓库最新 Commit 为准。
> 本文件只记录状态，不构成工程实施授权，不改变任何冻结决策。

- 更新日期：2026-12-18 22:40（YLJ-MOTION-VALIDATION-MATRIX-001隔离验证准备方案已提交、未通过：现状清单/A-B-C′差异/写入权清单/时序/M1-M8方案/采集字段/验收/八风险/预计文件清单，未实施代码未进夹具，Gemini反方已调用，停等ChatGPT复审与用户授权；此前第十九轮）（YLJ-MOTION-ARCH-REVIEW-002第十九轮最小修订已提交、未通过：只修§25.2超期检查配置缺失后仍读cfg.fadeR——查询不到权威配置即落盘异常、FAIL锁定记lockedStep、落盘最终核验、立即终止不读cfg.fadeR、后续判定不覆盖、禁止清零；新增§26与反例T，保留十项验收与A-S；未调用其他AI，只改文档不实施代码，停等ChatGPT独立复审，不进夹具实施）
- 仓库：https://github.com/sww521/yang-liao-ge-jiang-review （branch `main`）
- 进度文件建立 Commit：`1196f80adb6f0038cc168f4fd7b301cb6d955b96`；YLJ-IRR-001 最小修订 `c92f92b7`（B2a E2 36/36→37/37）已经 ChatGPT 独立复审通过；基线逐字节一致性继续 UNVERIFIED
- 最新 HEAD（探针 R3 修复+120 轮 E3 报告+ZIP）：`1f2f30d280d5ec5be321c6dd0263a96a52215769`（文本段 `c6a2ad4a90c8cb8ab2ebc8074307bb984e6d4197` 为中间 Commit，勿单独转交；ZIP 浏览器同名覆盖上传后已从仓库取回核对 79794 字节、SHA256 `7678ca8c870e91fe9d820955d3051b570d87d746c29e18140bad92bc85f42d0e` 与本地一致）。本次进度刷新提交在其后，文件内无法自引用自身 SHA，最终 HEAD 以交付报告为准。探针首测阻塞报告 `7a5257dcf5cfe6ccfbd16eabcbe7826c3d137135`，E3 实测包 `1f9bda555536d35dade1864ee2d3237607cc581e`，R2.1.6 `16a312326704f62a1675d3f4802528866daca003` 保留。
- 当前停点：**用户已授权独立运动验证夹具 Creator E3 实测（YLJ-MOTION-VALIDATION-003，基线 `dac94f1dbe22971cb3da3121f5e0969833da96c6`）。E3 实测包已备好：`reports/yang-liao-ge-jiang-MOTION-E3-TEST-PACK.zip`（78399 字节，SHA256 `537abe5581cf5d79aac8cee5cc9bf082cb615df705b02b40bac9492c0c3fdbb5`，顶层文件夹内含零基础指南 md/txt + 与 R1.1 展开目录逐字节一致的 YLJ-MOTION-FIXTURE 工程 + SHA256SUMS 49/49 OK），指南另存 `reports/MOTION-E3-GUIDE.md`。打法：A/B/C 分三遍跑（每遍 58 轮约 7 分钟估计）、每遍重启预览、M 核对 runs saved=58、B 整批导出、完整日志文件回传。用户已于 2026-12-17 晚完成三遍实测并回传日志，结果 BLOCKED：174 轮位移全为 0，手动步进/刚体变换同步链未驱动节点位移，属夹具阻塞缺陷，本轮不能比较或选 A/B/C，报告 `reports/YLJ-MOTION-E3/`。探针方案 YLJ-MOTION-PROBE-001 原方案审查版本 `ffb782d8af8a4ef3eee0da51e31daae7b9d39d45`；R1 七项修订 YLJ-MOTION-PROBE-001-R1 已完成（参数映射/MANUAL 分组/F-G 独立/参数表/冲量理论/T0T1T2/十五层排查），YLJ-MOTION-VALIDATION-003 首轮 E3：BLOCKED，174 轮零位移；YLJ-MOTION-PROBE-001：R1 文档方案已完成，R1.2 最小修订已完成，探针方案 R1.2 已复审后经用户授权 YLJ-MOTION-PROBE-002 独立探针编码+E2 已完成（首轮 `d2c5b68031fbb02de4b9325b6346f7e90a1997b6`），其后 YLJ-MOTION-PROBE-002-R1 五项修订已完成但复审未通过（`980752689d9ad9001603d4ad2e4118c3ac4da06e`），YLJ-MOTION-PROBE-002-R2 六项修订已完成（`e1cf0609f40cc6e1c96d6bc312a16c06272b0b5c`），其后 YLJ-MOTION-PROBE-002-R2.1 五项修订已完成（`bd9a9551ac16c58af1e1160de0b9f3a9dcb7dff9`），YLJ-MOTION-PROBE-002-R2.1.1 六项修订已完成（`9663fae16ca1c37faded4ba4efa0a88033a778b3`），其后 YLJ-MOTION-PROBE-002-R2.1.2 五项修订已完成（`a6ad7fc8be7574f7118bf3c5824154412b2448c7`），其后 YLJ-MOTION-PROBE-002-R2.1.3 三项修订已完成但复审未通过（`3d9063f2f41d5fafe58c0301fa1e52c9ea475445`），其后 YLJ-MOTION-PROBE-002-R2.1.4 修订已完成（`93112531a27e45796dd9ea74e4c283274a844641`），其后 YLJ-MOTION-PROBE-002-R2.1.5 接线修复已完成（`5e9eb28658557b603c962a4dc73a38f0069820eb`，E2 43/43、静态32/32）但复审未通过（集成测试未真正经过 ProbeMain.finishRun），其后 YLJ-MOTION-PROBE-002-R2.1.6 补正已完成（cc mock+仅剥离 @ccclass 注册行执行真实 finishRun/nextRun/update 方法体 A–H、静态负例、README 路径修正、ZIP 独立核验，E2 51/51、静态35/35，`reports/YLJ-MOTION-PROBE/`），R2.1.6 已经 ChatGPT 复审确认结束（不再为 E2 数字反复修订），用户 2026-12-18 明确授权探针 Creator E3 实测；E3 实测包已备好：`reports/yang-liao-ge-jiang-MOTION-PROBE-E3-TEST-PACK.zip`（79443 字节，SHA256 `f26be76227304402a2c965555918d5f1bcf46a58aa8bf2118c64a33c3cfd27aa`，顶层 `YLJ-MOTION-PROBE-E3-TEST-PACK/` 内含零基础指南 md/txt + 与仓库 `reports/YLJ-MOTION-PROBE/` 逐字节一致的探针工程 + SHA256SUMS 29/29 OK），指南另存 `reports/PROBE-E3-GUIDE.md`。打法：一遍按 0 跑满 120 轮（估计 5–10 分钟）、M 核对 runs=120、B 整批导出、完整日志回传、不用录屏。用户已于 2026-12-18 17:50 亲测首测，结果 BLOCKED：0/120 轮完成，卡在第一轮 P1-AUTO-STATIC-r1，日志 SUMMARY runs:0、无 END/DONE，另有 120 条预置 onLoad 红字；最可能根因为探针订阅事件名字符串写错（代码写 AFTER_PHYSICS，引擎事件名为 director_after_physics），属强推论待修复重测证实，报告 `reports/YLJ-MOTION-PROBE-E3/01-E3首测阻塞报告.md`。其后 ChatGPT 修复任务书有条件通过，用户 2026-12-18 授权修探针先单轮冒烟；R3 修复（官方事件常量、两阶段激活+读回、3 秒超时、setup/池闸门、S 单轮模式，E1 37/37、E2 59/59）后用户亲测实际直接跑满 120 轮（日志 18:20:44 START runs=120，无 SMOKE-START，未先单轮，偏差如实记录）：END 120、onLoad 红字 0、init 全 PASS、87 raw=PASS、24 raw=UNVERIFIED（G 组 contacts=0）、9 FAIL 全为 P4-MANUAL-1 运行时创建+只 step 不 sync 零位移；completeMatrix=false（position 同步证据口径）。报告 `reports/YLJ-MOTION-PROBE-E3/02-E3修复后120轮结果报告.md`，停等 ChatGPT 复审，不选架构。微信 E4 NOT STARTED，修复属未来 VALIDATION-004。B2b E3 仍未获授权、未开始（不是唯一待执行事项）。YLJ-006 与 YLJ-001 未获本任务修改授权。历史 174 轮 BLOCKED 记录保留。**

## 一句话现状

第一关设计已收敛为唯一现行基线（产品总方案 V1.0 + 详细设计 R2），旧设计资料已清理；工程侧只有 YLJ-006 隔离灰盒的羊模型与动画基础（阶段 A 验收通过、B1/B2a 冻结部分验收、B2b 探针静态审查通过待实测），第一关玩法系统尚未实现。研发就绪审查结论：十系统 0 READY，当前无可直接开工的编码模块；当前阻塞在运动物理链路：夹具首轮 E3 BLOCKED（174 轮零位移），探针首测 BLOCKED（0/120）后 R3 修复，用户亲测跑满 120 轮（未先单轮冒烟）：AUTO 真动、红字清零，唯一系统性失败 P4-MANUAL-1 零位移，报告已推仓停等 ChatGPT 复审、不选架构；B2b 探针 E3 亦未授权未开始。

## 现行依据（只认这些）

1. 根目录 `AGENTS.md`——长期入口规则、交接机制、唯一现行入口说明。
2. 11 号纲领 `reports/design-bible-v1.1/11_爆款机制与玩家喜爱因素深度研究补充纲领.md`——长期研究依据（RESEARCH），不是冻结规则、不是授权。
3. 12 号决策记录 `reports/design-bible-v1.1/12_第一关产品设计决策记录YLJ-FL-PD-001.md`——FL-01～FL-04 用户正式冻结原件。
4. 第一关产品总方案 V1.0 `reports/FIRST-LEVEL-PRODUCT-V1/FIRST-LEVEL-PRODUCT-V1.0.md`——整合结项 `ed5f104f6f47d248fce1da1ce24c49ccc6d608af`；结项不等于全部细节冻结。
5. 第一关详细设计唯一入口 `reports/FIRST-LEVEL-DETAILED-DESIGN/00-第一关详细设计总索引.md`（R2），现行正文 01～10 与 `decisions/` 状态清单。
6. 后续关卡储备 `reports/FUTURE-LEVEL-DESIGN-RESERVE/`（FUTURE-RESERVE，非第一关规则、非制作批准）。

状态标签：`FROZEN` 正式冻结 / `APPROVED` 已批准可实施 / `PROPOSED` 提案不得直接实施 / `OPEN` 待裁决 / `RESEARCH` / `HISTORICAL` / `FUTURE-RESERVE`。证据等级 E0 设计、E1 静态、E2 自动化、E3 Creator 3.8.6+Bullet 实测、E4 微信真机、E5 真实玩家，不跨级。

## 冻结决策（不得擅自更改）

- FL-01：猎人营地、洞穴不进第一关可玩主线，只作远景预告。
- FL-02：第一关严格 D1 操作——左虚拟摇杆移动、右跳跃、爆发按下即放、犟住按住加摇杆抵抗、普通顶撞移动接触自动触发。拖拽瞄准/牵引绳/蓄力松手发射/独立顶撞按钮在第一关 REJECTED、不入储备；后续关卡不得直接恢复，须重新论证并经正式变更与用户批准。
- FL-03：核心目标为玩家亲自开路→终点救援→带救援对象返回；晨钟是地标/环境机关，不替代救援目标；晨钟与水闸/水位因果链仍 OPEN。
- FL-04：救援对象为小羊羔，回程全程趴背，具备呼吸/观察/害怕/安心等基本生命情绪；首关不做复杂跟随 AI、伙伴编队/技能/战斗/养成。
- FL-05 既有体验基线（毛绒 3D 羊、斜俯视、完整 3D 实景、5–15 分钟目标）；FL-06 S1 美术样板生产审批门槛（非产品冻结）；FL-07 B1/B2a 历史验收执行约束（不重测、不补拍、不改冻结代码）。

## 工程真实状态

- YLJ-001 正式工程：严格保护，未经用户明确授权零访问、零修改。
- YLJ-006 第一关隔离灰盒（当前主线）：现行只有 2 个脚本、7 个静态盒体；木箱 STATIC 推不动；第一关机关/水闸/大鹅/救援/回程内容零实现；普通顶撞/爆发/犟住及 FL-02 虚拟摇杆主线零实现；移动速度覆写模型与三动词物理不兼容，接动词前须先改运动模型并重新验证。
- 阶段 A（羊模型静态接入）：正式验收通过。代码基线 `b6038a671795844e23e3a78ee618b7bd655b2716`，验收证据 `4419d1049d4bdd14a03737cbf956e40f956d9e68`，回滚 ZIP `reports/yang-liao-ge-jiang-level1-greybox.zip`（197496 字节）。
- B1（idle+landing+程序化移动反馈）：冻结，部分验收未完全闭合，用户决定不重测不补拍。冻结基线 `579f16cf9a4405359942a20998e82bfe9eabc29b`，E2 25/25。
- B2a（程序化 bob/倾身/侧倾/腾空姿态）：冻结，部分验收，用户决定不重测不补拍。代码审查通过基线 `f50d993ca5e2aeb1e4d33f0f3d7237eb3e3dabc4`，E2 37/37、B1 回归 25/25。
- B2b（Sprint/Charge 独立隔离探针 R1）：静态审查通过（`cbb0861de56785def8082aa16ff86a400f5eec89`），准许 Creator E3 但**尚未开始，须用户另行明确授权**；Sprint/Charge 视觉与 Charge 末帧保持未确认；正式接入未授权。探针包 `reports/yang-liao-ge-jiang-STAGE-B2B-PROBE-R1.zip`（124730 字节）。
- C11/C12 冻结；C01 继续 UNVERIFIED，C07 DATA-ONLY；DIAG06/DIAG07/LCPC/RUN-END 已结案不重开，RUN-END 保持 UNVERIFIED。
- 触屏正式方案、微信构建与真机：未测。

## 最近完成（2026-12-16 晚～12-17）

| 事项 | 最终 Commit |
|---|---|
| 12 号决策记录归档 | `28096492469b06f46cf4f3a0e412ea87ed78f2ab` |
| 产品总方案 V1.0 整合结项（R2） | `ed5f104f6f47d248fce1da1ce24c49ccc6d608af` |
| 设计—研发交接机制 V1.0 | `d7eaab51c59b0698ed49926e89d63c5bc7bda90c` |
| 详细设计 01—10 整合 / R1 / R2 | `1a50bf44…` / `1153fe55…` / `eba2b667b07f958f0d6ed2535e9dd9aa4a83057a` |
| 设计资料盘点（198 份三分类） | `aa4cb03d84a3d9f764f90b850a022695fa961c28` |
| 清理第二轮核对 / R3 / R4 | `03f0a4b9…` / `761a19e8…` / `8a069d7cabe046d79fad63ce7cea97e6a50b9b0d` |
| 第五阶段内容整合 / R1 | `cab0bcb4…` / `742aece81a84b40a4049ed91972f9e90e2531d73` |
| 第六阶段删除 40 份过时资料 | `26a41b3e86bc3a372fa8e6414bf0e5d58747bfe5` |
| 研发就绪审查 YLJ-IRR-001（6 份报告） | `6a9eae029fe69f769fe90f6035c950a877da0057` |
| IRR 最小修订（B2a E2 37/37，复审通过） | `c92f92b74fc047f4335330c7226cc5d3a727de90` |
| CURRENT-STATUS 进度文件建立 | `1196f80adb6f0038cc168f4fd7b301cb6d955b96` |
| 运动模型只读调查 YLJ-MOTION-RESEARCH-001 | `92f1b664bea3e241815282661e4434352d532df4` |
| 运动报告 R1 两处修订（顶撞箱体三段区分、候选比较证据等级校准） | `105facf1e57249eae6cf8b75c5967cd98fbef284` |
| 隔离运动验证夹具方案 YLJ-MOTION-VALIDATION-PLAN-001（A/B/C 对照、十组测试、量化指标、防调参偏差；只方案未编码未实测） | `d066550d5f9fd6077ad9a73c97c10cf7bc95d0e3` |
| 隔离运动验证夹具方案 R1 修订 YLJ-MOTION-VALIDATION-PLAN-001-R1（六项精确化；只改方案文档，未编码未实测，授权状态不变） | `58f8c021c338bc2e7106da681315a4de5c35a798` |
| 隔离运动验证夹具方案 R1.1 最小修订 YLJ-MOTION-VALIDATION-PLAN-001-R1.1（A 冲量计量口径纠正、进度完整 SHA；只改方案文档，未编码未实测，授权状态不变） | `72468c73f1708a6d2f90a3b7c0789c081747bfd7` |
| 独立运动验证夹具编码 YLJ-MOTION-VALIDATION-002（A/B/C+T1–T10+Recorder，E2 36/36、静态 12/12；未启动 Creator/B2b E3，物理 UNVERIFIED） | `870a30efef890171fbf8d53bd020508d564dc8a5` |
| 夹具 R1 六项修复 YLJ-MOTION-VALIDATION-002-R1（启动门/wall45/竖直平台与 vy/C 转换日志/T10 FPS 统计/整批保存与指标，E2 53/53、静态 15/15；未启动 Creator/B2b E3） | `5547e999a04ef45abefc6a965e2b12f697bd4880` |
| 夹具 R1 审查材料补交 YLJ-MOTION-VALIDATION-002-R1-DELIVERY（ZIP 原样展开 47 文件 IDENTICAL、六项对应表、ZIP SHA 独立记录；未重新编码未重跑测试，Creator E3 未授权未执行） | `b23dee5b0d4b8abc5a23fef1cd730d6cc11dc5e8` |
| 夹具 R1.1 最小修订 YLJ-MOTION-VALIDATION-002-R1.1（只修 R1-05 fpsStats 时间桶：完整秒按覆盖时长、尾秒 partial 单独记、空秒 0、边界吸附；新增 9 项测试，E2 62/62、静态 15/15；ZIP 65578 字节 SHA256 `230a08bd…`；未启动 Creator/B2b E3） | `c0de4cb6eaca22f01f3c158ccdf07f53fe184b63`（最终 HEAD，含 ZIP 上传；文本段 `ead9d867…` 为中间 Commit） |
| 夹具 E3 实测包与零基础指南（YLJ-MOTION-VALIDATION-003，用户已授权 E3；包 78399 字节 SHA256 `537abe55…`，工程与 R1.1 一致，Gemini 复核指南；等用户实测回传，B2b 未授权） | `c3608b319856b0a72c3fddbdba521d6d6c67728c` |

| 夹具 E3 首轮实测 YLJ-MOTION-VALIDATION-003（用户 Creator 3.8.6 三遍各 58 轮全部 END，但 174 轮位移全 0，判定 BLOCKED 夹具阻塞缺陷；不能选架构，报告 `reports/YLJ-MOTION-E3/`，Gemini 复核） | `8a05bb1d5919a9fa7519388b94f006a4a267ef44` |
| 物理诊断探针方案 YLJ-MOTION-PROBE-001（P1–P4 四格、3.8.6 源码核查；只方案未编码未实测） | `ffb782d8af8a4ef3eee0da51e31daae7b9d39d45` |
| 探针方案 R1 七项修订 YLJ-MOTION-PROBE-001-R1（只改方案文档与进度，未编码未实测，B2b 未授权） | `a872636f05ec18f12f50b50b4d882310a0af6ef3` |
| 探针方案 R1.2 三项最小修订 YLJ-MOTION-PROBE-001-R1.2（进度同步/第十层 A-B-C-D 证据标准/内部句柄权限边界；只改 03、05、README、CURRENT-STATUS，未编码未实测） | `3cf68d9876151c7f78608dad01e6be920a1997b6` |
| CURRENT-STATUS 进度刷新（登记 R1.2 最终 HEAD） | `f56e37c2bf9fc2a5cb5a2f254b00e00beae71067` |
| 独立物理诊断探针编码 YLJ-MOTION-PROBE-002（P1–P4/AUTO-MANUAL-1/2/3/F-G/A-B-C-D，E2 12/12、静态12/12；未启动 Creator/B2b E3，物理 UNVERIFIED） | `d2c5b68031fbb02de4b9325b6346f7e90a1997b6` |
| 探针 R1 五项修订 YLJ-MOTION-PROBE-002-R1（AUTO 按 AFTER_PHYSICS 推进/judgeRunV2 方向判定/参数快照/单格 local-only/API 异常 A 不成立，E2 24/24、静态16/16；未启动 Creator/B2b E3，物理 UNVERIFIED） | `980752689d9ad9001603d4ad2e4118c3ac4da06e` |
| 探针 R2 六项修订 YLJ-MOTION-PROBE-002-R2（AUTO 步数 UNVERIFIED/矩阵严格校验/参数全键/G 接触证据分开/删恒真断言，E2 24/24、静态20/20；未启动 Creator/B2b E3） | `e1cf0609f40cc6e1c96d6bc312a16c06272b0b5c` |
| 探针 R2.1 五项修订 YLJ-MOTION-PROBE-002-R2.1（运行时初始化顺序/paramKey 补全/G 证据边界/AUTO 子步真区分，E2 27/27、静态24/24；未启动 Creator/B2b E3） | `bd9a9551ac16c58af1e1160de0b9f3a9dcb7dff9` |
| 探针 R2.1.1 六项修订 YLJ-MOTION-PROBE-002-R2.1.1（真实初始化事件/计划与实际世界位置分开/G 样本序号阶段严格校验，E2 32/32、静态27/27；Creator E3 NOT STARTED） | `9663fae16ca1c37faded4ba4efa0a88033a778b3` |
| CURRENT-STATUS 进度刷新（登记 R2.1.1 最终 HEAD） | `c2a99f814c75f144aec4bbede5a5812e6d321c21` |
| 探针 R2.1.2 五项修订 YLJ-MOTION-PROBE-002-R2.1.2（有效性门槛/位置证据/init 严格校验，E2 36/36、静态30/30；Creator E3 NOT STARTED） | `a6ad7fc8be7574f7118bf3c5824154412b2448c7` |
| 探针 R2.1.3 三项修订 YLJ-MOTION-PROBE-002-R2.1.3（坐标空间/世界矩阵 sync 证据/交付完整性，E2 38/38、静态31/31；复审未通过） | `3d9063f2f41d5fafe58c0301fa1e52c9ea475445` |
| 探针 R2.1.4 修订 YLJ-MOTION-PROBE-002-R2.1.4 | `93112531a27e45796dd9ea74e4c283274a844641` |
| 探针 R2.1.5 接线修复 YLJ-MOTION-PROBE-002-R2.1.5（worldPrePhysics 入最终判定，E2 43/43、静态32/32；复审未通过） | `5e9eb28658557b603c962a4dc73a38f0069820eb` |
| 探针 R2.1.6 补正 YLJ-MOTION-PROBE-002-R2.1.6（真实 ProbeMain.finishRun/nextRun/update 路径 A–H、静态负例、README 路径修正、ZIP 70196 字节 SHA256 `2b308741…` 独立解压核验；E2 51/51、静态35/35；Creator E3 NOT STARTED、微信 E4 NOT STARTED、B2b E3 未获授权） | `16a312326704f62a1675d3f4802528866daca003` |
| 探针 E3 实测包与零基础指南（YLJ-MOTION-PROBE-002 Creator E3，用户已授权；包 79443 字节 SHA256 `f26be762…`，工程与 R2.1.6 仓库目录逐字节一致，SHA256SUMS 29/29；一遍按 0 跑满 120 轮，M 核 runs=120、B 导出、完整日志回传；等用户亲测，B2b 未授权） | `1f9bda555536d35dade1864ee2d3237607cc581e` |
| 探针 E3 首测阻塞报告（用户 2026-12-18 17:50 亲测 0/120，卡 P1-AUTO-STATIC-r1，120 条 onLoad 红字；事件名错误为强推论根因；只报告未修代码，停等 ChatGPT 复审） | `7a5257dcf5cfe6ccfbd16eabcbe7826c3d137135` |
| 探针 R3 修复后 E3 120 轮（用户亲测直接跑满、未先单轮冒烟偏差如实记录；END 120、红字 0、87 raw=PASS、24 G 组 UNVERIFIED、9 FAIL 全 P4-MANUAL-1 零位移；报告 `reports/YLJ-MOTION-PROBE-E3/02-E3修复后120轮结果报告.md`，停等复审不选架构） | `1f2f30d280d5ec5be321c6dd0263a96a52215769` |
| CURRENT-STATUS 进度刷新（2026-12-18 18:32 登记探针首测阻塞 `7a5257dc`、R3 修复后 120 轮最终 HEAD `1f2f30d2`，停等 ChatGPT 复审、不选架构；微信 E4 NOT STARTED、B2b E3 未获授权） | `3d618dc9f09c4e9de65bde2d13aa4589e76652e9` |
| YLJ-MOTION-PROBE-003 P4/G 组最小因果验证方案（只方案不改代码不实测；A 组 7 格隔离 sync/emit/写速度/顺序/跨帧，B 组 8 格隔离地面顺序/sync/过滤/阶段/记录；Gemini 3.6-flash 实际调用并记采纳/不采纳；停等 ChatGPT 复审+用户授权） | `1f6707c70963ee42ac0123d5eb9146759daefd94` |
| YLJ-MOTION-PROBE-003 方案修订（ChatGPT 复审三处：B3 拆 B3a 地面侧/B3b 身体侧/B3 组合对照标注组合变量、B4 预置生命周期路径结论边界、第二阶段每分叉格分别补足 3 轮与公式 `17+2×分叉+6×胜出`；第一阶段 17 轮；Gemini 3.8-flash 实际调用未降级并记采纳/不采纳；只改方案与进度，实验未实施，停等最终复审+用户授权） | `ef78993a3d663f7e746e891b061df49b265edee6` |
| YLJ-MOTION-PROBE-003 最后一处一致性修订（§2 单变量原则限定适用于机制验证格，B4 组合对照/B6 纯记录格不套用单变量因果结论；§13 同步，§15 差异说明；未调用 Gemini；只改方案与进度，实验未实施，停等 ChatGPT 最终核对+用户授权） | `272bc65863bee2fe803c6cb07efe2af54cfb266a` |
| YLJ-MOTION-PROBE-003 因果 E2 实施（用户授权先 E2、和 Gemini 一起，gemini-3.8-flash 未降级；17 格 C 筛选/V 第二阶段、冻结阈值、B3a→B3b→B3、B4 路径/B6 记录边界、filterMath 实际读回、基线非 FAIL 停批；E2 66/66、静态 39/39，反方审查整改；E3 未启动，停等 ChatGPT 复审） | `ba5f68d35f2d7b5122faf94baf2823a55faa6be6` |
| YLJ-MOTION-PROBE-003 E2 复审补正（第二阶段覆盖 A+B 胜出、B3/B4/B6 边界、AUTO 名义时长与 confirmedFixedSteps=UNVERIFIED 分开；E2 70/70、静态 40/40；Gemini 实际调用重试 3.5-flash-lite；已通过 ChatGPT 复审，用户 2026-12-18 授权正式启动 E3） | `94019fb077dd7358c7143488f4cb9b70bba619d4` |
| YLJ-MOTION-PROBE-003 E3 停批门控与入口修正（ChatGPT 裁决 c454577e：B0 运动学 FAIL 独立、mutual 只 gate 机制/stage2 资格、B3/B4/B6 边界、setup 四拆、Enter/0/S 禁用+C 一次锁；E2 77/77、静态 41/41；待复审后全 17 格干净重跑） | 本次提交 |
| YLJ-MOTION-PROBE-003 E3 启动备包（最终 ZIP 工程 97469 字节 SHA256 `280b663c…` 核对一致，实测包 106919 字节 SHA256 `69690ce8…`，顶层文件夹+零基础指南 md/txt+SHA256SUMS 31/31、全新解压工程 diff IDENTICAL；Gemini 3.8-flash 未降级核对指南采纳 6 处；待用户亲测按 C 跑 17 格，不按 V，第二阶段等日志判定） | 本次提交 |

| YLJ-MOTION-PROBE-003 E3干净预览复跑57轮报告（STANDBY干净、START runs=120为0、判定与上一批逐格一致） | `cbb4d4d655050b2ead6f1ca400d20e6170c575d9` |
| ChatGPT复审通过E3干净复跑，进入运动架构评估（不代表架构定案/正式工程授权） | `92a83c084e19e9d0f08b1b48334415ef9a626bf0` |
| YLJ-MOTION-ARCH-REVIEW-002 C′架构审查报告（八问/MotionC风险R1-R10/B对照/矩阵M1-M10，Gemini反方） | `bdfd1df5a8d659e9651e8747e375c1c204d2b879` |
| ARCH-REVIEW-002第一轮补充四项（External/Burst/M10扩M1-M7/M9三层，Gemini） | `368b132e28bdeefaccff6c65c48e2ed67070539f` |
| ARCH-REVIEW-002第二轮修订四项（超时保护/正交维度/Burst连续性/M10扩M1-M8，Gemini） | `5b56b6b4d1b095b9ea8d6e7f9edf873a766d8880` |
| ARCH-REVIEW-002第三轮定点修订（交接转移表T1-T7/多源登记/M6四子场景，Gemini反方） | `7e55f51cd3895fe798688762c803bb36f34a85e5` |
| ARCH-REVIEW-002第四轮定点修订（双计时器+顺延预算/张量合成伪代码/guard组合表/M6流程统一，Gemini反方） | `3daa6a708a101ab19957f16fd47b741ac8f46ef2` |
| ARCH-REVIEW-002第五轮定点修订（guard保护登记/target统一组合表/W单一调制删guard cap/T5交接+保护纪元/顺延整数查表，Gemini反方） | `d09fafa498a23b4f5515678a793697c9e11fb389` |
| ARCH-REVIEW-002第六轮最小补充（extUsed/groupExtGranted双变量/稳定事件键排序，Gemini反方） | `ff8d6770c1eafc284fe210d57d6b70696ed781cb` |
| ARCH-REVIEW-002第七轮定点修订（extUsed纪元生命周期统一+时间序列例子/sourceLocalSeq确定性，未调用其他AI） | `c06ae7f050ae50a54f666755adb0aaddff5aa188` |
| ARCH-REVIEW-002第八轮定点修订（quietSteps计数边界/groupClosedThisStep/最小时间序列，未调用其他AI） | `5d1c1e0ce5065d71bd47ba1d51a529c8b8c5119d` |
| ARCH-REVIEW-002第九轮定点补充（Guard清除/伪源淡出不算安静步/纪元清零计时起点按最后保护来源消失步/五场景时间序列，未调用其他AI） | `ef3e1425ac49fe1cecd222c4a150f344c52ed670` |
| ARCH-REVIEW-002第十轮定点修订（冲量源淡出结束纳入lastProtectionEndStep五事件最大值/步50-55时间序列/多源不同步，未调用其他AI） | `deabb25879b1980bf87030b2d302fe2d2ec5ac00` |
| ARCH-REVIEW-002第十一轮定点修订（多源异步注销/淡出过程与最终状态判定三分/A50-54 B60-64时间序列，未调用其他AI） | `fb61248ccc9d92c5724c3462aceb624ca5607e86` |
| ARCH-REVIEW-002第十二轮定点修订（impulseFadeCreatedCount历史字段/最终核验改历史字段判定/A-B-C-D四反例，未调用其他AI；已提交未通过，停等第十三轮复审） | `b84d3248e29595f887eb3b62bdb525453cf35ab7` |
| ARCH-REVIEW-002第十三轮定点修订（逐源注销对账进伪代码/废止全局比较逐源关联核验/多源零权重注销序列，未调用其他AI；已提交未通过，停等第十四轮复审） | `523554a9663a121cf6b191bccea33fa98114cbb9` |
| ARCH-REVIEW-002第十四轮定点修订（注销事件账本完整性/源登记账本逐源终态/not-applicable五条件/整行丢失反例例E/交前自检，未调用其他AI；已提交未通过，停等第十五轮复审） | `b61b1238c3c6d45cbcc42e8c802f0f0f5eddb09e` |
| ARCH-REVIEW-002第十五轮定点修订（对账行七字段完整性/ledgerComplete字段级核验进伪代码/反例F-G-H均FAIL禁清零/交前自检，未调用其他AI；已提交未通过，停等第十六轮复审） | `18d2a3f39372a70bf7fb739e771497cfb111b4a1` |
| ARCH-REVIEW-002第十六轮复审（未单独成节，其要求以第十七轮任务书十项验收为准整合，不虚构章节结论） | — |
| ARCH-REVIEW-002第十七轮终审准备整合（十项验收统一体系/独立配置与采样证据链/统一伪代码/多源六场景/案例A-P/Gemini反方采纳不采纳/交前自检；已提交未通过，停等ChatGPT完整终审） | `efb4d52f6eb6ec2e0962a91899346054330c35f8` |
| ARCH-REVIEW-002第十八轮终审补正（状态三区分pending可转移最终态锁定/PENDING超期正式伪代码删延长预留/配置登记簿全局版本不重置/案例Q-R-S/交前自检，未调用其他AI；已提交未通过，停等ChatGPT独立复审） | `6b7edee517d03c4495efec263094b48efc9a6e72` |
| ARCH-REVIEW-002第十九轮最小修订（§25.2超期检查配置缺失立即FAIL锁定终止不读cfg.fadeR/§25.1调用方锁定即返回/反例T迟到结束不覆盖/交前自检，未调用其他AI；已提交未通过，停等ChatGPT独立复审） | 本次提交 |

设计清理口径：全仓设计类 198 份，保留 55、可删 63、暂留 80；经逐份核对后实际删除精确 40 份（D1-A 10、D1-B 3、D1-C 4、D4 23），D2 17 份原件保留待补承接或裁决，D3 6 份与 80 份暂留未误删，`graybox-v031` 整目录保留。Git 历史不删。

## 待裁决与下一步

- OPEN 共 24 项原样保留（见 `reports/FIRST-LEVEL-DETAILED-DESIGN/decisions/OPEN-待裁决事项.md`），含晨钟—水闸连接、W1→W2、P1 计时、Reset/犟气经济、检查点、相机、包体、Charge/Sprint 接入等；不得擅自关闭或升级。
- 下一步（当前最重要待办）：运动架构评估（ChatGPT制定候选方案比较稳定性/可维护性/性能/风险并推荐，Muse按批准方案执行）；架构评估完成并经用户明确授权前不改正式工程、不接入Charge/Sprint、不把探针代码搬入正式工程。未验证项保留：AUTO回调≠已确认子步、mask写2读1内部原因、A5机制、微信E4。B2b E3 仍未获授权、未开始。
- 未经授权禁止：改 YLJ-001、C11/C12、B1/B2a 冻结代码；正式接入 Charge/Sprint；批量制作/替换正式美术；制作完整第一关正式场景；把灰盒迁入正式工程；要求用户重测 B1/B2a。

| VALIDATION-MATRIX-001 隔离验证准备（M1-M8方案/写入权/时序/八风险/Gemini反方；只方案未实施，停等复审授权） | 本次提交 |

## 维护规则

- 每完成一步（设计、审查、工程、实测），执行方更新本文件：更新日期、最新 Commit、停点、最近完成表、待裁决与下一步，并随该步成果一并推送；只给最终 HEAD，不给中间 Commit。
- 本文件与具体报告冲突时，以具体报告和最新 Commit 为准，并立即修正本文件。
