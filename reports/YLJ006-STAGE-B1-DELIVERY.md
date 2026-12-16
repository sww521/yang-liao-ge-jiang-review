# YLJ-006 阶段 B1 编码交付报告（退修版，待 ChatGPT 复审，未宣称验收通过）

## 依据与授权
- 最终方案 Commit `dca9589f7e24e460732cd9d8f67df1ee9397bd3f`，
  ChatGPT 审查通过并正式授权编码（用户 2026-12-16 19:42 转达）。
- 阶段 A 唯一工程代码/测试包基线 `b6038a671795844e23e3a78ee618b7bd655b2716`；
  回滚 ZIP `reports/yang-liao-ge-jiang-level1-greybox.zip`
  （197496 字节，SHA256 `5616c63a…`），B1 包由该 ZIP 解压构建，
  解压后与仓库镜像 `reports/level1-greybox/` diff IDENTICAL 后才改。
- 开始前已读仓库根 `AGENTS.md`、11 号纲领（§3.1/§7.2/§7.3/§10.A，
  不转冻结参数）、B1 最终方案全文。其他 AI 辅助：已按用户批准
  调用 Gemini 创意/审查提醒，不作审批依据、未据此改授权范围；
  实施严格按最终方案，趣味目标落在 idle 生命感与 landing 回应。

## 交付物
- B1 测试包 `reports/yang-liao-ge-jiang-STAGE-B1.zip`：
  208568 字节，SHA256
  `1d2b724727470bfd8d1491bd696742a94a92b85be65cf408b37cdb27ae3370de`，
  顶层文件夹 `yang-liao-ge-jiang-STAGE-B1/`，43 文件；
  包内 SHA256SUMS 覆盖 42 文件，全新解压校验全 OK。
- 零基础指南 `reports/YLJ006-STAGE-B1-GUIDE.md`（包内
  `evidence/STAGE-B1-GUIDE.md` 同内容）：七项 E3 操作、预期日志、
  失败判定；明确选 Level1RingIsland、编辑器预览、避开 DIAG 场景。
- 源码抽取 `reports/ylj006-stage-b1-src/`（控制器+GreyboxMain
  全文，与 ZIP 内逐字节一致），供 ZIP 二进制无法直读时审查。

## 相对阶段 A 基线文件差异（逐文件实算，仅 9 项）
| 文件 | 动作 |
|---|---|
| `assets/scripts/SheepAnimController.ts` | 新增 13134 字节，SHA256 `71a0365e…` |
| `assets/scripts/SheepAnimController.ts.meta` | 新增，imported=false，uuid ffab7326-2cc5-48a1-8241-33e28d4af101 |
| `assets/scripts/GreyboxMain.ts` | 最小改（见下），36459 字节，SHA256 `af6babe6…` |
| `evidence/STAGE-B1-GUIDE.md` | 新增指南 |
| `evidence/test-stage-b1.js` | 新增 B1 专用 E2 测试，8487 字节，SHA256 `16a88610…` |
| `DIAG07-TEST-GUIDE.md` / `LCPC-TEST-GUIDE.md` | 仅加【历史材料】横幅，已结案不要执行 |
| `README.md` | 追加 B1 状态段 |
| `SHA256SUMS.txt` | 更新 |
其余 34 文件逐字节未变，含场景、Prefab、GLB、GLB.meta、全部
Meta、物理参数、相机、布局。未改 YLJ-001、C11/C12。

GreyboxMain 改动逐项：① 头注释更新；② import 控制器；
③ animCtrl 字段；④ READY 日志加 V 键说明；⑤ onKeyDown 加 V
总开关边沿触发；⑥ 模型挂载成功后 addComponent+init（try/catch
隔离，失败 level=2 日志、物理照常），MODEL-MOUNTED 日志
animationControl=b1-idle-landing；⑦ LAND 记录点加 notifyLanded；
⑧ 每帧 notifyState 只读喂状态；⑨ bob/squash 应用处门控
（数值逐字未变）；⑩ 状态标签加 V 提示。移动/跳跃/grounded/
碰撞/相机代码逐字未动。

## 关键代码审查说明
- 骨骼快照：init 内先查找 SkeletalAnimation（根节点自身优先、
  子节点回退，与 V3 实测一致），随即遍历实例全部后代节点保存
  local TRS（排除实例标定节点本身），校验骨骼数>0 且 TRS 有限，
  之后才允许首播 idle。快照失败：禁用 SkeletalAnimation、
  `SNAPSHOT-FAIL fallback=stageA`、骨骼路径永久禁用，程序化全恢复。
- 状态只读：控制器只收 notifyState(state)/notifyLanded()；
  代码中无 RigidBody/Collider/速度/相机/标定写入（静态 grep：
  相关词仅出现在头注释的禁止声明中）。唯一写入是快照恢复时
  模型内部后代节点的 local TRS。Root Motion：GLB 轨道实测
  Root translation 恒 (0,0,0)，控制器不读不写动画位移，
  物理根唯一运动来源；E3 仍验站立不漂移/脚底贴地。
- Landing 单次消耗：真实 jump-up/fall 才武装；notifyLanded
  接收即消耗 armed，Clip 缺失/禁用/异常/总开关关均不重触发；
  地面抖动不武装。完成判定 update 轮询 AnimationState，
  无 setTimeout；超时保护为累计计时（duration+2s）走异常恢复。
- 打断：landing 中再起跳（state=jump-up）同帧切回 idle Loop，
  不锁操作、不补播。
- 职责防重复：骨骼 idle 播放时程序化 idle bob 关闭；move bob
  保留为临时反馈、landing 期间暂停；骨骼 landing 可用时程序化
  squash 关闭。charge/sprint/respawn_sheepish/intro 代码中零引用、
  不播放；无 walk/trot。
- 总开关：默认开，V 键切换。关：同帧 stop+快照写回+程序化
  恢复；开：仅有效快照且未二级禁用才恢复 idle。开关不写物理。
- 三级回退：一级单 Clip（idle 失败停骨骼+快照+程序化 bob；
  landing 失败按 §16.2 停异常→快照恢复→回 idle→回调恢复
  程序化 squash，严禁中间帧叠加）；二级快照失败/无组件/
  初始化异常（禁用骨骼、阶段 A 静态+程序化）；三级模型加载
  失败沿用既有盒体回退，控制器不创建。每级有 FALLBACK 日志，
  失败 Clip 本次运行不重试。

## E2 自动化/静态检查（非 Creator 实测，不冒充 E3）
- B1 专用脚本 `evidence/test-stage-b1.js`（包内+仓库
  `reports/ylj006-stage-b1-src/evidence/`，与 ZIP 内逐字节一致）：
  加载包内真实 SheepAnimController.ts（Node stripTypeScriptTypes
  去类型 + cc 桩），新鲜解压后实跑
  `node evidence/test-stage-b1.js`（node v24.22.1），
  **25/25 PASS、exit=0**，完整原始日志
  `reports/YLJ006-STAGE-B1-E2-TEST-LOG.txt`。覆盖：快照先于首播、
  骨骼 10/关节 9/非骨骼排除 30、idle 循环、总开关关快照恢复+
  标定未动+再开、未武装 skip/武装单次/消耗不重播/播完回 idle、
  起跳打断、landing 异常四步顺序+清理/恢复双回调+squash 不叠加+
  重试禁用、快照失败七种（无骨架/缺关节/NaN/Infinity/零缩放/微缩放/坏四元数）、
  landing/idle Clip 缺失一级回退、无组件二级回退。
  未用 DIAG07 旧测试替代。
- 静态 grep：控制器无物理/相机写入代码；四非 B1 动画名零引用。
- 包校验：全新解压 SHA256SUMS 42/42 OK；与基线 diff 仅上表 9 项。

## 体验目标（对照 11 号与授权要求）
羊站着时呼吸活着、落地身体有清楚回应、移动跳跃仍听玩家指挥
（动画不锁操作、起跳即让位）、出问题完整退回阶段 A、不破坏
已通过物理稳定性。视觉幅度最终以 Creator 录屏判定，不以日志冒充。

## 下一步
交 ChatGPT 独立审查代码差异、快照恢复、动画物理解耦与包基线；
审查通过后再由用户 Creator 3.8.6 七项 E3 实测。不自宣 B1 通过。

## 退修三项落实（初审 ee539ba3 退修，2026-12-16）
开始前已重读仓库根 AGENTS.md 与 11 号纲领。Gemini 已按用户要求
辅助独立审查（意见不作审批依据）。未开 DIAG06/07/LCPC/RUN-END
新诊断，未改 GLB/Prefab/场景/物理，未扩 B1 范围。
1. 快照有效性：只读核实 Prefab/GLB 实际骨架——FluffySheep 下
   29 个 SkinnedMeshRenderer 网格节点 + SheepArmature>Root>
   (Body>Head>Ear_L/Ear_R, Leg_FL/FR/BL/BR)，GLB skin joints 9 个。
   captureSnapshot 改为按名定位 SheepArmature 子树（10 节点），
   校验 9 预期关节各恰 1 个、逐节点 TRS 有限、scale 非零、
   四元数模长 0.99–1.01、scale 分量绝对值 >1e-4；网格/非骨骼 30 节点排除，实例标定节点
   不入快照。任一失败抛错→SNAPSHOT-FAIL 退阶段 A。日志：
   `SNAPSHOT captured=true armature=SheepArmature bones=10 joints=9
   nonBoneExcluded=30 names=... beforeAnyPlay=true`。
2. §16.2 异常顺序：landingFailure 四步日志 step=1..4——停异常+
   landingOk=false 禁用本次重试→onLandingFailureCleanup 回调
   （GreyboxMain: landSquash=0、visual.setScale(1,1,1) 清残留缩放，
   不写物理根/碰撞体/标定）→写回骨骼快照并切回 idle→
   onLandingFailedResumeSquash 回调才 landSquash=1 恢复程序化
   squash。清理/恢复两阶段明确分离。
3. E2 证据：见上，脚本+真实日志齐备，25/25、exit=0。
历史材料：DIAG07/LCPC 指南已加横幅，README/指南已标注已结案
不要执行，避免与 B1 七项 E3 混淆。

技能与反方审查（code-quality-gate / code-review-and-quality /
cocos-creator-mobile-game / game-visuals / physics-tuning）：
验收逐项映射三项退修→对应断言；状态生命周期查 armed/mode/
masterOn/landingOk 设置与清理路径；未手改 scene/prefab/meta；
物理参数零改动（physics-tuning 只核对不调参）；视觉只验
idle 生命感/landing 回应不叠加，幅度留 E3 录屏判定。
Gemini（gemini-3.8-flash）反方意见处置：采纳数值边界收紧
（scale epsilon、四元数模长）并补三断言；stop 后写回快照/
切 idle 接管现有代码已满足；Tween 一项不适用（全工程无 tween，
squash 为标量 landSquash，grep 实证）；SheepArmature 为容器
非关节已在日志 joints=9 与 bones=10 分开标注，快照含其 TRS
只为完整恢复骨架子树，不冒充关节数。
