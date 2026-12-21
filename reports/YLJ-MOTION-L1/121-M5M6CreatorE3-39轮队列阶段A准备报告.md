# 121 M5/M6 Creator E3 39轮队列阶段A准备报告

任务：YLJ-CPRIME-M5M6-CREATOR-E3-039 阶段A（完整测试队列与证据系统准备）。阶段B未授权，正式Creator轮次0，未按F/G，未启动Creator。
基线：afc6e96d4d1aba14e959590469f24491d28951d7（任务书编制基线d9dce6a5后仅CURRENT-STATUS历史措辞清理）。

## 完成内容
1. 99-A2用户批准纳入正式矩阵：step30跳跃（dv=5.6真实冲量口）、step45空中请求Burst、240步；A2_PROPOSAL状态改APPROVED记录。step45是否空中以真实接触证据判定，日志groundedEvidence+burstResult拒绝原因air-burst-forbidden；若不在空中该轮INVALID/UNVERIFIED（阶段B判定口径，本轮未运行）。
2. 39轮唯一队列 `buildFormalQueue()/FORMAL_QUEUE`（PrepSceneInput纯逻辑，Creator与E2共用）：M5=18（99-A1/A2/A3各B3+CPrime3）、M6=21（M6b B3C'3、M6c B6含extra离群3独立编号+C'3、M6d B3C'3），每轮240步、queueIndex连续、runId唯一。
3. Creator适配器F键队列改39轮（原10组单次预检升级）；RUN-BEGIN含trial/kind/queueIndex/queueTotal/initialState/config，RUN-END含stepsExecuted，RUN-FAILED含scenario/architecture/trial/kind；正式轮严格240步不drain超步；每轮resetContacts独立复位、新PrepDriver实例。G键旧准备场景保留区分。
4. E2/静态新增断言：队列39/M5 18/M6 21/runId唯一/分布/M6c-extra独立/A2输入定义/B-C'同输入函数。

## 39轮runId清单
| # | runId | 步数 |
|---|---|---|
| 1 | M5M6-99-A1-B-01 | 240 |
| 2 | M5M6-99-A1-B-02 | 240 |
| 3 | M5M6-99-A1-B-03 | 240 |
| 4 | M5M6-99-A1-CPrime-01 | 240 |
| 5 | M5M6-99-A1-CPrime-02 | 240 |
| 6 | M5M6-99-A1-CPrime-03 | 240 |
| 7 | M5M6-99-A2-B-01 | 240 |
| 8 | M5M6-99-A2-B-02 | 240 |
| 9 | M5M6-99-A2-B-03 | 240 |
| 10 | M5M6-99-A2-CPrime-01 | 240 |
| 11 | M5M6-99-A2-CPrime-02 | 240 |
| 12 | M5M6-99-A2-CPrime-03 | 240 |
| 13 | M5M6-99-A3-B-01 | 240 |
| 14 | M5M6-99-A3-B-02 | 240 |
| 15 | M5M6-99-A3-B-03 | 240 |
| 16 | M5M6-99-A3-CPrime-01 | 240 |
| 17 | M5M6-99-A3-CPrime-02 | 240 |
| 18 | M5M6-99-A3-CPrime-03 | 240 |
| 19 | M5M6-M6b-B-01 | 240 |
| 20 | M5M6-M6b-B-02 | 240 |
| 21 | M5M6-M6b-B-03 | 240 |
| 22 | M5M6-M6b-CPrime-01 | 240 |
| 23 | M5M6-M6b-CPrime-02 | 240 |
| 24 | M5M6-M6b-CPrime-03 | 240 |
| 25 | M5M6-M6c-B-01 | 240 |
| 26 | M5M6-M6c-B-02 | 240 |
| 27 | M5M6-M6c-B-03 | 240 |
| 28 | M5M6-M6c-B-extra-01 | 240 |
| 29 | M5M6-M6c-B-extra-02 | 240 |
| 30 | M5M6-M6c-B-extra-03 | 240 |
| 31 | M5M6-M6c-CPrime-01 | 240 |
| 32 | M5M6-M6c-CPrime-02 | 240 |
| 33 | M5M6-M6c-CPrime-03 | 240 |
| 34 | M5M6-M6d-B-01 | 240 |
| 35 | M5M6-M6d-B-02 | 240 |
| 36 | M5M6-M6d-B-03 | 240 |
| 37 | M5M6-M6d-CPrime-01 | 240 |
| 38 | M5M6-M6d-CPrime-02 | 240 |
| 39 | M5M6-M6d-CPrime-03 | 240 |

## 证据（E2层，非Creator实测）
- PREP E2 41/41、静态50/50、回归19/37/62/77/272/45全绿exit=0，原始输出 `reports/YLJ-CPRIME-E3-PREP-001/raw/121-stageA-e2-raw.txt`（114行）。
- 核心三模块SHA256与基线逐字节一致（raw内对照）。
- 新包57230字节，SHA256 `9e595bafb814b8d52a581710cd0c8d67b3020ce1e1dcf754d2252e0da4ae6b86`，29条目，已入仓核对：文本段 `4cdd385addd18f05d7aea3752aedcf983c6e8c49`、ZIP入仓 `b1a58b077c9b7c2a5e06782cbda0af41d62db1ba`，远端blob `047cf01b95855d82521950295afaab8b8535ee9d`与本地git hash-object一致，取回57230字节、SHA256一致、逐字节一致；最终HEAD以状态同步提交为准。

## Gemini参谋
带完整背景实际调用（首试远端断连后重试成功，降级gemini-3.5-flash-lite）：采纳M6c-extra独立编号防统计混入、A2 step45物理计算仍空中（v≈+3.15m/s）但判定强依赖真实接触证据、drain不超240正式步、每轮独立复位防污染；与本轮实施一致。

## 未验证/边界
Creator/Bullet实际运行未验证、正式轮次0、阶段B须ChatGPT复审通过+用户另行授权；真实650ms/uuid跨运行/持久化独立读回/GAP-M5-01专项/胜B裁决/E4/E5仍UNVERIFIED；120/120与M10 CLOSED保留；未改核心三模块/冻结语义/TEST-ONLY参数/39轮矩阵，未触正式工程，玩家可玩内容无新增。不自宣通过。

## 阶段A复审两项定点修正（基线 `9b9b08c33948424bfd6f2c309b66e660addb357d`）
ChatGPT复审：阶段A主体通过核查、两项必须修正暂不通过。本轮只修两项：
1. **FIX-001 正式运行授权保护**：`PrepSceneInput.ts` 新增 `FORMAL_RUN_AUTHORIZED=false`（默认未授权）与纯逻辑 `formalStartDecision(authorized,started)`；`CocosBulletCPrimeAdapter.onKey` 按F先过授权门，未授权只 `emit FORMAL-BLOCKED`，不设置 `started=true`、不调用 `runAll(true)`；已启动忽略；授权后才置 started 并启动。39轮队列/冻结参数不变，阶段B仍未授权、未运行Creator。开启授权须阶段B授权任务改此开关。
2. **FIX-002 无效E2断言**：删除 `stageA-input-identical-b-cprime` 同一表达式自比恒真断言，改为遍历 `FORMAL_QUEUE` 按 scenario+trial+kind 配对 B/CPrime（formal 各18轮、18对），核 steps=240 且经统一 `formalInput` 的240步序列逐歩全等；M6c-B-extra 3轮独立 kind 无 CPrime 同 kind 对应轮，另核与同 trial CPrime 输入全等。
证据：PREP E2 **44/44**（+extra对照/授权门负例3项）、静态 **54/54**（+授权门/无恒真4项）、回归 19/37/62/77/272/45 全绿 exit=0，原始输出 `reports/YLJ-CPRIME-E3-PREP-001/raw/121-fix001-fix002-e2-raw.txt`（380行，含核心三模块SHA256对照与基线逐字节一致）。
新包57665字节，SHA256 `df6017d335fea970393f9bcf380d2d07c7460afe852f5133882ce33346a299af`，29条目，已入仓核对（文本段 `dd6f7ff10c4beec12f9b186461ebdf503efec4c6`、ZIP入仓 `f4503aa00661ac030c3e03d39aac1581c8ebfede`，远端blob `6f9c8d66eae207ee4d1d486eab16db42634bbc0c`与本地git hash-object一致、57665字节SHA256一致逐字节一致，最终HEAD以本次状态同步提交为准）。未改核心三模块/冻结语义/TEST-ONLY参数/39轮矩阵，未触正式工程，未按F/G、未启动Creator、正式轮次0；整体E3未验证、胜B未裁决，玩家可玩内容无新增。不自宣通过，停等ChatGPT复审。
