# 运动验证夹具 R1 审查材料展开说明（YLJ-MOTION-VALIDATION-002-R1-DELIVERY）

## 基线与展开核对

- 唯一交付基线：R1 ZIP 提交 `5547e999a04ef45abefc6a965e2b12f697bd4880`，文件 `reports/yang-liao-ge-jiang-MOTION-FIXTURE.zip`。
- ZIP 独立校验记录：61413 字节，SHA256 `e5152d0fb2e2ba2456d1001733cde12303a094787ab4ca7073963b94ba8840ec`，62 条目（顶层文件夹 `YLJ-MOTION-FIXTURE/`，含目录条目），文件 47 个。
- 展开位置：`reports/YLJ-MOTION-FIXTURE/`。本轮将 ZIP 全新解压到临时目录后与展开目录逐文件 `diff -r`，结果 IDENTICAL（47/47 文件逐字节一致）。本说明文件位于展开目录之外，不属于 ZIP 内容，不破坏上述一致性。
- 展开内容：完整 Creator 3.8.6 独立工程；TypeScript 源码 16 个及对应 `.meta` 16 个（imported=false）；场景 `assets/scenes/MotionFixture.scene` + `.meta`；`package.json`；`tests/` 全部 4 个自动化脚本（test-fixture.mjs、static-check.mjs、ts-resolve-hook.mjs、register-hook.mjs）；`reports/E2-LOG.txt`、`reports/STATIC-CHECK-LOG.txt` 及 01—04 说明；`SHA256SUMS.txt`（46 行，覆盖除其自身外全部文件）；`README.md`。ZIP 内无 tsconfig.json/project.json，此为原包原样，未虚构补造。

## 证据等级声明

- E2 53/53、静态检查 15/15 为 Muse 报告结果（原始日志见展开目录 `reports/E2-LOG.txt`、`reports/STATIC-CHECK-LOG.txt`），不宣称 ChatGPT 已独立运行。
- Creator E3 尚未授权、尚未执行；B2b E3 未启动；全部物理行为 UNVERIFIED。Node 纯逻辑测试通过不等于 Creator 物理适配层通过。

## 六项 R1 修复对应关系

| 编号 | 修复内容 | 源码文件与关键位置 | 对应测试 | 状态 |
|---|---|---|---|---|
| R1-01 | 场景默认待机、Enter 明确启动、Space 暂停/恢复、X 中止标 ABORTED 不伪装 END、HUD 显示架构与待运行 | `assets/scripts/fixture/FixtureMain.ts` 第13—16行注释、第55行 phase、第76—80行 onLoad 待机、第175—177行 standbyText、第187—202行 start/abortQueue、第229—232行暂停恢复中止按键、第314—320行 update 待机/暂停分支；`assets/scripts/recorder/Recorder.ts` abort 终端行 | `tests/test-fixture.mjs` 第204—210行 start gate 静态断言、第185行 ABORTED 非 END；`tests/static-check.mjs` 第48行 | E2/静态已覆盖；Creator 运行 UNVERIFIED |
| R1-02 | T4 真 45° 旋转墙（直墙保留）、墙节点变换与几何平面共用 yawDeg、法线点到平面穿透、相邻步中心连线隧道检测，运行时与测试共用同一 Geometry 函数 | `assets/scripts/fixture/TestDefinitions.ts` 第61行直墙、第136—137行 wall45 变体 yawDeg=45；`assets/scripts/fixture/FixtureMain.ts` 第261—266行墙变换与 wallPlaneFromYaw、第417—419行 penetrationDepth/segmentCrossesWall；`assets/scripts/core/Geometry.ts` 第5行 penetrationDepth、第15行 segmentCrossesWall、第29—30行 wallPlaneFromYaw | `tests/test-fixture.mjs` 第148—161行 wall45 法线/平面/穿透/相交/变体、第211行运行时共用 Geometry；`tests/static-check.mjs` 第52行 | E2 已覆盖；Creator 物理穿透 UNVERIFIED |
| R1-03 | T7 竖直升降 Kinematic 平台变体、竖直外力事件（冲量 vy=3、持续 vy 加速 6）、MotionB/MotionC 明确处理 vy、A/B/C 同事件、STEP 记录 vy/平台高度速度/相对位移 | `assets/scripts/fixture/TestDefinitions.ts` 第28—31行 impVy/contVy、第141—145行 platformY-vertical 变体；`assets/scripts/motion/MotionB.ts` 第35行冲量 vy、第44—51行持续 vy 与 stepVy；`assets/scripts/motion/MotionC.ts` 第23、34行 pendingVy、第110—117行 stepVy 一次消费 | `tests/test-fixture.mjs` 第162—176行竖直变体、B/C vy 处理 | E2 已覆盖；Kinematic 承载 UNVERIFIED |
| R1-04 | MotionC 每次状态转换写入 Recorder，含 physicsStep、renderFrame、from、to、reason，原始 transitions 数组保留 | `assets/scripts/motion/MotionC.ts` 第16行 transitions、第29行 push 完整字段；`assets/scripts/fixture/FixtureMain.ts` 第215行逐歩 drain；`assets/scripts/recorder/Recorder.ts` 第28、39—40行 TRANSITION 行、第53行 JSONL 导出 | `tests/test-fixture.mjs` 第177—186行转换全字段与 Recorder TRANSITION | E2 已覆盖；Creator 运行 UNVERIFIED |
| R1-05 | T10 每秒实际 FPS 均值、全组最低 FPS、实际物理步频、每 renderFrame 的 physicsStep 列表与子步数 N、目标-实际差；EMA 仅 HUD；game.frameRate UNVERIFIED | `assets/scripts/core/Metrics.ts` 第4行 FrameSample、第11—37行 fpsStats；`assets/scripts/fixture/FixtureMain.ts` 第276行 frameRate 尝试（probe）、第344行 FRAME 记录 substeps/targetFps/steps | `tests/test-fixture.mjs` 第187—194行 fps 每秒均值/最低/子步直方图 | E2 已覆盖；实际帧率行为 UNVERIFIED |
| R1-06 | 每轮独立保存、整批导出、localStorage 容量失败显式告警保留内存不静默丢、BEGIN/EVENT/FRAME/TRANSITION/STEP/END\|ABORTED 完整、异常中止轮保留、指标汇总不可靠标 UNVERIFIED | `assets/scripts/core/Metrics.ts` 第46—76行 summarizeRun、第82—97行 RunStore 容量处理与 exportBatch；`assets/scripts/fixture/FixtureMain.ts` 第57行 RunStore、第210行指标汇总、第238行整批导出；`assets/scripts/recorder/Recorder.ts` 完整行导出 | `tests/test-fixture.mjs` 第195—203行容量显式/内存保留/整批含两轮、指标 UNVERIFIED | E2 已覆盖；Creator 内 localStorage 实际容量 UNVERIFIED |

## 边界

本轮只整理已交付 R1 的真实源码与已有证据：未重新编码、未重新运行测试、未修改 YLJ-001/YLJ-006/B1/B2a、未启动 Creator 或 B2b E3、未决定 A/B/C 最终架构、未修改正式玩法规则。完成后停止，等待 ChatGPT 独立复审。

## Gemini 协作记录

用户当次点名，实际调用 Gemini（gemini-3.8-flash 不可用降级 gemini-3.6-flash）复核展开材料完整性；采纳其核对点：.meta 全量对齐、ZIP SHA 独立记录、原始日志与 E3 UNVERIFIED 声明、映射表六列（编号/内容/源码路径/关键位置/对应测试/状态）。其提及的 tsconfig.json/project.json 在原 ZIP 中不存在，已如实注明未补造。意见只作辅助，不作批准依据。
