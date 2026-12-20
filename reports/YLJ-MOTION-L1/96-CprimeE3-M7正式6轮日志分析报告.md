# 报告96 C′ E3 M7正式6轮日志分析（YLJ-CPRIME-E3-M7-FINAL6）

- 日期：2026-12-20
- 基线：报告95最终 HEAD `418a0ecae146bf80e7a9454894a40ec3f9c56728`（包141192字节，SHA256 `80802d662d8229f4f95593d58655599f0c1ec265315b70f44d1e8caf0f605d22`）
- 性质：用户亲测 M7-platform 正式6轮（B×3 + CPrime×3，每轮360步）自动下载日志分析；停等 ChatGPT 独立复审
- 原始日志：`raw/96-E3-m7-final6.part1.txt`（1820146字节，SHA256 `4eea0e3efa90494e51134b1ae8876538a19e77d9ce48962c51bfa5bd7e3e4d87`）+ `raw/96-E3-m7-final6.part2.txt`（1820145字节，SHA256 `99848551b71010a7e48ff94642bbe6625b6cfb36a7d4fd528dae81b8ad9f72c0`）；按序拼接重构 3640291 字节，SHA256 `9ebfa22facc743fb4962e2080999910bef152871860a71d5a758dc5dc69d2307`，与用户回传文件逐字节一致

## 结论（先行，申请复审裁决，不自宣）

**6轮逐轮有效性判据全部成立，申请 ChatGPT 复审裁决有效轮次 114+6=120/120 与 M10 是否闭合。** 执行方不自宣 M10 已闭合、不宣称 C′ 胜 B、不宣称 E3 整体通过；玩家可玩内容无新增。真实持久化独立读回仍 UNVERIFIED，接触解除清零本批未观测（见未验证项），两项均不冒充实测，是否影响 M10 裁决由复审方判定。

## 完整性

- E3-BEGIN jobs=6、baseline=`3a17f7a0843e018300f8486b76e3ecbfc8df4330`、fix=`YLJ-CPRIME-E3-M7-FINAL6-report95`；6 RUN-BEGIN / 6 RUN-END（runId 唯一递增 e3-auto-1…6）、2160 STEP（每轮 step 0–359 连续无缺失重复）、2147 CONTACT-EVENT、CONTACT-STRUCT-DIAG 1、E3-DONE。
- payload 3639951 字节 SHA256 独立重算 `0cf7b8b3c95e4527437992e03175b5676bef40f23c7a3484dc1718e987b113da` 与 EXPORT-SHA256 一致；EXPORT-BLOB-READBACK sameProcess=true ok=true。Blob 同进程读回只证明导出内容一致，真实持久化独立读回仍 UNVERIFIED。
- 六轮物理配置读回一致：平台 rbType4/group4/mask7、角色 rbType1/mass5/useGravity=true/group2/mask5/friction0.5；StepBlock active=false 全程2160步，假支撑无复发；platVel 全程 [1,0,0]。

## 逐轮结果（platTravel 全轮 5.983m）

| 轮次 | 接触步（contactPlat=supportedReal） | 法线 | supportVel | charTravel | slip | validPlatform | 账本 |
|---|---|---|---|---|---|---|---|
| B r1 | 349（step11–359） | 349步 y∈[0.99999994,1] | 接触前11步[0,0]，接触期349步[1,0] | 5.894m | 0.089m | true，reasons=[] | — |
| B r2 | 351（step9–359） | 351步 y≈1 | 接触前9步[0,0]，接触期351步[1,0] | 5.882m | 0.101m | true，reasons=[] | — |
| B r3 | 350（step10–359） | 350步 y≈1 | 接触前10步[0,0]，接触期350步[1,0] | 5.933m | 0.050m | true，reasons=[] | — |
| CPrime r1 | 350（step10–359） | 350步 y≈1 | 接触前10步[0,0]，接触期350步[1,0] | 5.932m | 0.052m | true，reasons=[] | complete=true |
| CPrime r2 | 350（step10–359） | 350步 y≈1 | 同上 | 5.948m | 0.036m | true，reasons=[] | complete=true |
| CPrime r3 | 350（step10–359） | 350步 y≈1 | 同上 | 5.948m | 0.035m | true，reasons=[] | complete=true |

- 每轮接触步连续至 step359、endContactPlat=true、endOverlap=true、lastContactStep=359，RUN-END 与逐步记录一致；接触期角色 y≈1.047–1.050（平台顶0.4+胶囊半高0.65），vel.x 均值0.988–0.997m/s（平台1m/s），真实随行成立。
- CPrime 三轮 ledger complete=true、reasons=[]、sealState=running，无跨轮串用证据。
- slip 描述性统计：B 均值约0.080m、CPrime 约0.041m。无预登记 Δ 阈值，仅记录现象，不作胜负判定。

## 异常与未验证（如实保留）

1. **跨轮残留 exit 事件**：B r2/r3、CPrime r1/r2/r3 共5轮在 step0 各有一条上一轮接触的 exit 事件（normal=null）。该步 contactPlat=false、supportVel=[0,0]，未触发注入，未污染本轮接触统计；但证明跨轮事件清理不彻底，记为夹具隔离缺陷，交复审判断是否影响有效性。后续轮次 step0 位置已带一帧下落量（y=1.1973，vel.y=-0.163），接触起始步因此为9–10步（首轮11步），属同一残留时序现象。
2. **B r2 接触初期 out 峰值**：step9 首次接触 out.x=8.81（其余轮峰值约1.73–1.82），随后数步衰减（6.26、4.54…），角色位移/随行未见异常，validPlatform 仍 true。记为接触初期瞬态峰值异常，不剔除、不抹平，交复审判断。
3. **接触解除清零未观测**：6轮结束时仍在接触，本批无本轮 exit，该项 UNVERIFIED，由报告90/93 E2 正反例覆盖，不冒充实测。
4. **真实持久化独立读回 UNVERIFIED**：仅 Blob 同进程读回 ok；下载文件已由执行方独立重算 SHA 一致，但这不等同真实持久化独立读回通过。
5. M5 逆向爆发异常、M6 犟住不利、M6c B 离群、M7-cont 轨迹差异等历史问题继续独立保留，不因本批关闭。

## Gemini 参谋

带完整背景实际调用，3.8不可用降级 gemini-3.6-flash。采纳：残留 exit 与 B r2 峰值必须如实标注、slip 均值不得宣称胜出、不得自宣120/120与M10闭合、Blob 读回不得夸大为持久化通过。未采纳其「持久化未验证即 M10 闭合条件缺失」的定性——持久化与 M10 矩阵闭合此前一直分开登记（报告81–95），是否构成裁决阻断交 ChatGPT 复审判定，执行方不预判。

## 停点

停等 ChatGPT 独立复审：裁决6轮有效性、120/120 与 M10 是否闭合、残留 exit/B r2 峰值的影响。复审前不进入下一阶段、不正式合并、不接入 Charge/Sprint、不启动 E4/E5。
