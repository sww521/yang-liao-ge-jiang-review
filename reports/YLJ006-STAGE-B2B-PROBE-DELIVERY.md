# YLJ-006 阶段 B2b 独立隔离探针交付报告

- 依据：B2b 方案审查通过 `aeb36efd44dbe580fa4ddbeedd256051b8df1422`；B1 冻结 `579f16cf…`、B2a 冻结 `f50d993c…` 未触碰。已读根 AGENTS.md 与 11 号纲领。
- Gemini 辅助：用户当次批准，已调用但四档模型均 503 高峰不可用，未取得意见，如实记录，不冒充已辅助。
- 本轮体验改善：无直接玩家体验改善，属工程证据整理（隔离验证冲刺/蓄力动画，为玩法裁决提供真实画面）。

## 交付物
- ZIP `reports/yang-liao-ge-jiang-STAGE-B2B-PROBE.zip`：124103 字节，SHA256 `0fd45e66f6c0795ff4d41b16d057b90fcd7a7aa14cd9f1e08b3d81be588f37a3`，顶层文件夹同名，20 条目（13 文件）。
- 独立工程：`package.json`（Creator 3.8.6）、`assets/scenes/B2bProbe.scene(+meta)`（独立相机近景+Directional Light+GroundReference 无碰撞地面+B2bProbeNode 只挂探针）、`assets/scripts/AnimProbeB2b.ts(+meta imported=false)`、README、零基础指南、evidence E2 脚本与日志、SHA256SUMS。
- 资源原样复用：GLB 415784 字节 SHA256 `96e75c59…`、GLB.meta、Prefab 89768 字节 SHA256 `dfe9b7bb…`，与阶段 A 基准一致，零改动。Prefab 自身 .meta 由 Creator 首次导入生成（与 B2a 包同口径）。
- 源码抽取 `reports/ylj006-stage-b2b-probe-src/` 与 ZIP 内逐字节一致。

## 探针行为（自动序列，无输入/物理/玩法）
idle Loop 2s → sprint Loop 计满 5 圈（time 回绕计数，8s 超时兜底）→ idle 2s → charge Normal 单次 → FINISHED 后 `state.time=duration; state.pause()` 钉末帧保持 2s（每 0.5s 采样 time/current/isPaused/Body scale+euler，区分复位/抖动/回绕/暂停失败）→ crossFade('idle',0.2) → idle 2s → RESULT。全程每秒日志世界坐标（Root Motion 复核）。单项失败（State 缺失/超时）记录后继续后续项。日志统一 `[B2B-PROBE]`。羊标定 scale=1/yaw=180、脚底 y=0 落地面顶面，不改原始标定。原地播放不验证真实移动滑步。

## E2（逻辑/静态层，非 E3）
`node evidence/test-b2b-probe.js` **17/17 PASS exit=0**：场景结构、无游戏控制器/物理、序列、Loop≥5、Normal+FINISHED+钉帧、crossFade、坐标日志、GLB/Prefab 哈希、Creator 版本、两 Clip 各 27 通道。全新解压 SHA256SUMS 12/12 OK，E2 复跑 PASS。

## 未修改 / 未验证
- 未改 GreyboxMain.ts、SheepAnimController.ts、B1/B2a、GLB/Prefab/Meta、正式场景/物理、YLJ-001；未接入 Sprint/Charge 玩法。
- Creator 3.8.6 实际播放（E3）**尚未进行**：sprint 姿态/接缝、charge 末帧保持形态、切换残留、坐标零位移均待实测，不宣称通过。等 ChatGPT 审查本包后另行授权实测。

## R1 标定修订（2026-12-16，审查 e0b124b3 后）
恢复标定 scale=1/y=-0.65/yaw=180，地面顶面下移对齐脚底 -0.65；E2 22/22（旧17+新增标定5）。修订 ZIP `reports/yang-liao-ge-jiang-STAGE-B2B-PROBE-R1.zip` 124730 字节 SHA256 `14be7bee49798acb4c666bfcfbde1dd076958b52576106df755dc27b200bf61b`，原 ZIP 保留。详见 `reports/YLJ006-STAGE-B2B-CALIBRATION-FIX.md` 与完整 Diff。E3 仍未进行。
