# 报告68：M1冻结阈值接入Judge与C′收益判定预登记（YLJ-M1-CJUDGE-CBENEFIT-001）

- 基线：YLJ-L2-ENTRY-001方案（最终HEAD `b94c01ffe43ccb86f0d11abc464b59e28665e2a5`）。
- Gemini：带完整背景实际调用，3.8不可用降级gemini-3.6-flash。采纳串用/非有限/字符串负例意识、裁决优先级（结构→正确性→充分性→收益）；未采纳其收益公式（穿透深度等需Bullet内部量、公开接口不可得，按可测口径改写）、3σ直接冻结（只作预实验候选方法不预冻数值）。
- 边界：未实施C′、未启动Creator、未改冻结值/历史日志/正式工程；M1历史结论不倒改，本报告为新Judge离线复算证据待独立裁决。

## A. M1冻结值接入

- 常量：`M1_STOP_MAX_A=0.01`、`M1_STOP_MAX_B=0.20`（L1Core.ts，报告53冻结）。
- 调用链：原始JSONL→`tools/l1-judge.mjs judgeJSONL`（header.l1.releaseStep）→`judgeCell(samples,frames,collisions,'L1-M1-001',arch,frameMaps,{releaseStep})`→M1分支`computeStoppingDistance`（releaseStep样本→末样本水平距离；pos非有限返回null）→arch选阈值（A 0.01/B 0.20/其他arch UNVERIFIED防串用）→`distance>frozenMax`记FAIL、等于不FAIL、缺失/非有限UNVERIFIED→最终verdict。
- E2（R68，含JSONL完整路径）：A 0.009/0.010 PASS、0.010001 FAIL；B 0.199/0.200 PASS、0.200001 FAIL；0.15 A FAIL/B PASS防串用；缺releaseStep、NaN pos、未知arch UNVERIFIED；常量断言；Recorder JSONL→judgeJSONL PASS且reasons含frozenMax。旧两条“阈值未冻结UNVERIFIED”预期随接入更新（1.19m>frozen FAIL、0m PASS），如实记录非掩盖。
- 全回归：test-l1 510/510、test-fixture 78/78、static 58/58、guard-isolation 14/14，exit均0，原始输出`raw/68-E2-raw.txt`。

### 报告49离线复算

- 重构：`cat raw/49-Q24-log.gz.b64.part* | base64 -d | gunzip`，21,302,482字节，SHA256 `ec3e458ba64bcc2fb77f76e2b909c8958803167334930c4455fd8d0ae57241bf`与清单一致；未改历史日志。
- Judge复算exit 0，输出261,214字节SHA256 `2ad1fd6e3405ee346f192d26c710fc5ee915bdbc2d9934ad9852871c24213578`，摘录`raw/68-M1-judge-rerun-extract.txt`。
- M1 A 6轮（frame11×3+timeline×3）：急停距离显示0.000000m（报告67精确max 2.127e-07m）≤0.01，**6/6 PASS**。
- M1 B 6轮：0.131409m≤0.20，**6/6 PASS**。
- 与报告49/67差异唯一来源：Judge已接入冻结值；数值、样本、公式未改。M1 A/B具备正式PASS裁决条件，待ChatGPT独立复审确认后登记（本报告不自行追认历史报告结论）。

## B. C′相对B收益预登记

### 正确性底线（不算收益）
不穿墙/不弹射/无重复注入/注销无残留/Burst后速度连续/Brace松开恢复/每步唯一输出/账本逐源闭合/哈希链完整。任一不过=C′ FAIL，收益不能抵消。B与C′共同满足底线不构成C′优势；账本完整是门槛非体验收益。

### 收益表（主指标唯一，观察不参与胜负）
| 编号 | 方向/模块 | 玩家价值 | 主指标公式（可测口径） | 改善 | 数据来源 |
|---|---|---|---|---|---|
| BEN-1 | 碰撞反馈 M3 | 撞墙不粘不弹、恢复自然 | 碰撞后30步内速度方向恢复误差均值：mean(|v̂_k−v̂_target|)，v̂为步末s2单位向量，target为输入方向；仅脚本步s2，不称Bullet求解量 | 越小越好 | S2步末速度+输入 |
| BEN-2 | 多源处理 M4 | 多股外力下仍听指挥 | 多源作用窗内轨迹偏差RMS：sqrt(mean(|pos_k−pos_ref,k|²))，ref为预登记合成目标轨迹（同输入B/C′各算） | 越小越好 | pos逐物理步 |
| BEN-3 | Burst/Brace连续性 M5/M6 | 爆发犟住衔接不顿挫 | 状态切换步速度跳变：max|v_{k}−v_{k-1}−a_input·dt|（切换前后各1步，a_input为登记输入加速度口径） | 越小越好 | s2+状态账本 |
| BEN-4 | 稳定性 M8 | 不同帧率手感一致 | 同物理步输入下30/60/120fps终点位置极差max−min（m） | 越小越好 | pos终点 |

- 每格样本：正式比较每架构每格≥6轮（3轮1:1+3轮Timeline，与第一层口径一致）；扩轮仅当有效轮<6且原因非FAIL时经批准扩至多12轮，FAIL轮封存不重跑掩盖；新runId。
- 统计：逐格中位数为主、极差为辅；方向（顺/逆/侧）分开不合并；缺字段/非有限/身份错=该轮UNVERIFIED，格内UNVERIFIED>1/3整格UNVERIFIED。
- 最小收益幅度：**尚无可靠数值，不编造不冻结**。预实验（runId前缀`PRE-CBENEFIT-`，与正式数据完全隔离、不决定胜负）测B基线重复性噪声σ与测量分辨率，候选方法Δmin=max(3σ, 分辨率×2)仅为候选，正式比较前经复审+用户批准冻结并Commit锁定；看过正式结果不得改指标/幅度，变更走正式流程且相关格作废。
- 六混杂保留：采样相位/注入机制/vy写入/持续力/A无死区/grounded不对称；不可比格降观察或UNVERIFIED，不改A/B/C′行为凑公平。eventSeq非Bullet求解步，依赖子步的量UNVERIFIED。

### 裁决矩阵（优先级：结构完整→正确性→样本充分→收益）
| 情形 | 裁决 |
|---|---|
| 缺字段/非有限/链损坏 | UNVERIFIED |
| C′正确性任一不过 | C′ FAIL |
| 样本不足/测量不可靠 | UNVERIFIED |
| 正确性过+至少一项收益达冻结Δmin且无其他收益显著恶化（超Δmin反向） | 进综合架构评估（非直接胜出） |
| 正确性过+无收益达标 | 退回更简单的B |
| 收益冲突 | 按BEN-1>BEN-2>BEN-3>BEN-4预登记优先级，不事后挑指标 |

### 数据字典补充
releaseStep（历史日志header.l1.releaseStep=120真实存在）、急停距离m、runId/configVersion/architectureId/physicsStep/renderFrame、S0–S3标识、writerId、输入幅值、velReal、控制器写入前后速度、Bullet step前后速度（公开接口可得范围，子步归属UNVERIFIED）、sourceId及注册注销步、质量来源标记、物理参数快照、Recorder完整性状态、Judge判定及原因——类型/单位/来源/时点/必填/缺失处理沿用L2方案05数据字典，本报告BEN字段按上表来源登记。

## 未验证与下一步
C′未实现、收益未实测、Δmin未冻结；正式M7 PASS不变，174 BLOCKED、P5子步/Recorder单轮UNVERIFIED不变。停等ChatGPT复审：确认M1正式登记与收益预登记后，再议C′独立实现授权。
