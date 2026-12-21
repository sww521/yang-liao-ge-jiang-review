# 120 M5/M6 五项夹具修正报告（YLJ-CPRIME-M5M6-FIXTURE-001）

- 基线：`62a87d54fedc7316a509e6e8074440822ecb7e12`（报告119步号修正FIX-002，复审已通过）
- 性质：隔离 PREP 工程夹具能力补齐 + E2 验证。**正式 Creator M5/M6 轮次仍为 0**，未启动 Creator，未触正式工程，未改核心三模块/冻结语义/TEST-ONLY 参数（5/10/0.1/3/4）。
- Gemini：带完整背景实际调用（auto 链降级 gemini-3.5-flash）。采纳：冲量在输出计算前注入使 step120 本步可见、质量实读记录防漂移、A2 提案显式标记。未采纳：grounded 法线阈值 normal.y>0.7（冻结判据为 normal.y>0，不擅自改线）。

## 五项阻断逐项

1. **B/C′ 对照**：历史 B 原始实现 `reports/YLJ-MOTION-FIXTURE/assets/scripts/motion/MotionB.ts`（SHA256 `60cd1408…`）迁入 PREP `adapter/MotionB.ts`，仅 import 扩展名两行差异（`types`→`types.ts`，Node E2 需要），静态检查逐字核对除此全等；`core/types.ts` 逐字节一致（`94bf9940…`）。PrepDriver 新增 `architecture:'B'|'CPrime'`，B 走 MotionB.stepForce 原始阻尼力，日志逐歩带 architecture。B 的 Burst delta-v 经真实冲量口注入，不用 setLinearVelocity。注：外部冲量对 B/C′ 同 dv=3 真实注入，B 历史 onImpulse 的 impulseMask=0.85 折减未在此路径应用（同条件优先，差异如实记录待复审裁决）。
2. **冷却门控**：删除 `cooldownReady:true` 硬编码，改 StepInput 输入驱动（缺省 true 兼容旧 A/B/C 场景）。99-A3 E2：step30 false→拒绝 `cooldown`，step60 true→放行，B/C′ 一致。仅布尔门控，真实 650ms 仍 UNVERIFIED。
3. **真实冲量注入**：PhysicsPort 新增 `applyImpulse`，Creator 侧 `charRb.applyImpulse(J)`，J=m·dv，m 实读 `charRb.mass`（mass=5、dv=3→J=15），API 成功后记 `APPLY-IMPULSE`（seq/physicsStep/kind/dir/dvTarget/mass/J/前后速度），RUN-END 输出 impulseTotal。跳跃（kind=jump，dv=5.6 竖直）与 B-Burst 同口。E2 证明调度/次数/参数链：M6b/c/d×B/C′ step120 恰一次、实测 Δv=3。Bullet 真实效果待 Creator E3，未验证。
4. **统一输入**：PrepSceneInput 新增 `formalInput(scenario,s)`，E2 与 Creator 共用同一函数：99-A1（240步，30触发锁向、31反向、35进Recover）、99-A3、M6b/c/d（犟住30—209、210松开、120冲量dv=3、抵抗方向与冲量反向）。E2 逐歩核 B/C′ 输入 JSON 全等。**99-A2**：报告99只写「跳跃升空后step定点请求Burst」未给步数，按任务书不擅自写正式序列，只登记 `A2_PROPOSAL`（PROPOSED：jump30/burst45，待 ChatGPT+用户批准）。
5. **grounded 真实接触证据**：删除 `lastSupportValid` 裸布尔代理，改 `groundedEvidence`（上一 pre-step SupportSnapshot：supportValid、contactState、normalY、platformId、snapshotStep、reason），grounded=supportValid&&normal.y>0，逐歩入 STEP 日志。E2：enter 后 grounded 且证据字段齐全，exit 后空中 Burst 拒绝 `air-burst-forbidden`。真实 Creator 接触仍待 E3。

## 证据

- 原始输出：`reports/YLJ-CPRIME-E3-PREP-001/raw/120-fixture001-e2-raw.txt`（347行），SHA 清单 `raw/120-SHA256SUMS.txt`（核心三模块与基线一致）。
- PREP E2 **31/31**（原17+五项14），静态 **41/41**（原33+五项8），回归 FIX004 19/19、FIX003 37/37、FIX002 62/62、M5M6 77/77、CPrime 272/272、CPrimeE2 45/45，全 exit=0。
- 新包：`yang-liao-ge-jiang-CPRIME-E3-PREP-001.zip` 55636 字节，SHA256 `24a1b45c37245191fbb3ec215bc255a499084de7b844d61536f64fde5122c096`，29 条目，已入仓核对：文本段 `005e41a43ff0ef775f3bd06e04ea78ae8e2d435a`、ZIP入仓 `6c5b80e0af990c3fe228157b0d42154eacc8a6d2`，远端blob `f78a3262ce7d7cc30a9c3f1659849881b99c072a`与本地git hash-object一致、逐字节一致，最终HEAD以状态同步提交为准。

## 未验证（不跨级）

Creator/Bullet 真实冲量效果、真实接触 grounded、A2 正式步数（待批准）、真实 650ms、uuid 跨运行、持久化独立读回、Recover 收敛出口、B 物理抵抗、C 接触解除清零、整体 E3、胜 B、E4/E5。120/120 与 M10 CLOSED 保留，玩家可玩内容无新增。不自宣通过，停等 ChatGPT 独立复审；复审通过后由用户决定是否授权正式 Creator 轮次（M5 18轮+M6 21轮）。
