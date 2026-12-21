# 报告115 C′ Creator E3 五测复审归档与阶段停点

- 任务：YLJ-CPRIME-E3-CLOSEOUT-001（文档归档、状态同步、补测方案整合；不授权改算法/参数/测试包/Creator 补测）
- 日期：2026-12-21
- 基线核对：开始前已重读根 `CURRENT-STATUS.md`、`AGENTS.md`、11 号纲领、架构审查报告、报告98、报告99、报告109—114 及原始证据；GitHub API `list_commits` 核对仓库最新 HEAD 为 `cbe8368823ed956a7bfc74169b85dc5d3ce1ee0b`，与任务书基线一致，未使用旧基线。
- 结论：**FIX-002 两项修正复审通过，H6 真实 applyForce 逐步调用证据缺口闭合，A/B/C 三组 Creator/Bullet 证据成立。本归档不等于 C′ 整体 E3 通过，不裁决 C′ 胜 B。**

## 一、复审结论归档

- FIX-002（报告113）两项修正已通过独立复审：
  1. 真实 `Rigidbody.applyForce` 运行时逐歩计数接入唯一控制写入点；
  2. `CURRENT-STATUS.md` 顶部与底部状态同步一致。
- 报告114 五测（用户亲测 FIX-002 新包）为本阶段最新证据，复审结论正式归档于本报告。
- 本轮（报告115—117）无新代码修改、无新测试包、未启动 Creator；核心三模块（ActionManager.ts、MotionCPrime.ts、SupportContactAdapter.ts）未被修改。

## 二、证据文件与关键数值

- 报告114：`reports/YLJ-MOTION-L1/114-CreatorE3五测日志分析报告.md`
- 原始日志：`reports/YLJ-MOTION-L1/raw/114-CPRIME-E3-PREP-001-log.txt`，1,535,773 字节，SHA256 `992704b3a04aa60d03fced515406a850f0b21d709f2ea9e0a2b2acbf730f9560`（本轮本地重算一致）；payload 独立重算 SHA256 与日志内 EXPORT-SHA256 一致。
- 被测 ZIP：49,368 字节，SHA256 `20f690011a208ac00a5e4928267ffb2c2635ffb47bcf21d026ad67a711bedc28`。
- Bullet 后端截图：`reports/YLJ-MOTION-L1/raw/112-bullet-backend-settings.jpg`（项目设置功能裁剪 3D 物理系统=基于 Bullet，H1 闭合；日志内 bulletBackend 字段本身仍为 UNVERIFIED 标记，以截图为环境证据）。
- 基线 Commit：`cbe8368823ed956a7bfc74169b85dc5d3ce1ee0b`；本归档随报告115—117 与状态同步一并推送，最终 HEAD 以推送后 GitHub API 核对为准。

| 组 | 物理步 | APPLY-FORCE 条数 | 重复 | 漏调用 | RUN-END applyForceSummary |
|---|---|---|---|---|---|
| A-m5 | 140 | 140 | 0 | 0 | ok=true |
| B-m6 | 220 | 220 | 0 | 0 | ok=true |
| C-support | 300 | 300 | 0 | 0 | ok=true |
| 合计 | 660 | 660 | 0 | 0 | 三组均 ok=true |

- 660 条 APPLY-FORCE 独立复算成立：seq=physicsStep 全等，逐步账本与汇总一致；A 组 force.x/output.x 恒 5.0，无第二写入点迹象。
- CONTACT 564 条全 ok、orphan 0；三组 ledger/contact/supportReplay validate 全 complete。

## 三、已通过范围（不得无理由重复测试）

1. Bullet 后端确认（截图 H1 闭合）。
2. A 组 Burst 正向触发（step30 锁定 (1,0)）与反向输入期间锁向不变。
3. A 组 Burst 超步数（5 步）进入 Recover，并经超时出口（step45）返回 Move。
4. B 组 Guard 生命周期（创建/持续/淡出/terminal、账本 complete）。
5. B 组 pending-create@92 与 pending-activate@95 严格 T+1。
6. C 组真实平台支撑（supportValid 299/300）与平台速度传递（supportVel 约 (1,0)）。
7. 660 步真实 applyForce 调用记录，重复 0、漏调用 0。
8. 原有 PREP E2 17/17、PREP STATIC 33/33 及历史回归（19/37/62/77/272/45/510/78/14/58）结果保留。

除非出现新的反证、代码变化或明确测试目标变化，不得重做以上内容。

## 四、未验证范围（不跨级、不销账）

- Recover 收敛出口、空中 Burst 门控独立 Creator 证据、冷却门控分支独立 Creator 证据、真实 650ms 计时：UNVERIFIED。
- M6 外部冲量下真实物理抵抗、正式 D1（按住犟住+摇杆抵抗）效果、M6c 离群重复性：UNVERIFIED；历史 M6 不利数据保留。
- M7-cont manual/auto 轨迹差异：未裁决（M7-platform 正式六轮已通过，不重跑替代）。
- M9a 变渲染帧率、M9b 墙钟注入：未测，夹具能力未确认。
- 平台自然接触解除（exit）后清零：UNVERIFIED（C 组结束仍在接触）。
- 真实持久化独立重启读回：UNVERIFIED（同进程 Blob 读回 ≠ 独立读回）。
- UUID 跨运行稳定性：UNVERIFIED。
- 整体 E3 未验证、C′ 胜 B 未裁决（无预登记 Δmin，不得事后造阈值）；120/120 与 M10 CLOSED 保留不重跑；微信 E4、玩家 E5 未开展；正式工程未获准接入；玩家可玩内容无新增（地基验证层）。

## 五、阶段停点与授权边界

- 剩余缺口总表见报告116，分批补测执行计划见报告117。
- 本阶段完成后停等 ChatGPT 独立复审；复审通过后由用户决定是否授权第一批补测。
- 未经用户另行授权：不改算法/参数/判据、不制作新测试包、不启动任何补测队列（含 111 轮+2 全量）、不接入正式工程、不启动 E4/E5。
