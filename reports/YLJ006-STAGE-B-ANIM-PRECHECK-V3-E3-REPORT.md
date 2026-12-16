# YLJ-006 阶段B动画播放预验证 V3 E3 实测报告

- 结论：**候选通过（PASS-pending-human-visual），等待 ChatGPT 独立审查。** 执行者不自宣最终通过；本报告只证明动画播放预验证，不代表 B1 正式实施获批。
- 唯一工程基线：阶段A最终验收 Commit `4419d1049d4bdd14a03737cbf956e40f956d9e68`；V3 预验证包 Commit `063a8d5d3492aa6790a94ef1ac69a13e4d0e0e88`，解压审查补充 Commit `3e720215f4decfc18b4e38d100d196d49a9bfdf2`。
- 证据等级：E3（用户 Creator 3.8.6 编辑器预览实测，2026-12-16 19:18，场景 Level1RingIsland，全程未按方向键）。
- 完整日志：`reports/YLJ006-STAGE-B-ANIM-PRECHECK-V3-LOG-2026-12-16.txt`，194381 字节，SHA256 `6ca4756db26d6a5d18356e554b93d317ddd3a19d9b5b85baeef0426bea7b9138`。
- 录屏：原录屏 34532975 字节、1920×1080、18.95 秒，SHA256 `8736787904a6aeee2b9b69cce1378ebd6909969bad292da925ced34d6db0f31a`，超 GitHub 网页上传 25MB 上限；入仓为转码压缩版 `reports/YLJ006-STAGE-B-ANIM-PRECHECK-V3-2026-12-16.mp4`，1259686 字节、854×480/30fps、18.97 秒，SHA256 `cbcd2c4239782fa4ae93ed1847f99d12dbc980272895bf1464ced2425e6e687e`，内容未裁剪。

## 实测关键日志

```text
2026-12-16 19:18:09 - log: [PreviewInEditor] [STAGE-A] MODEL-MOUNTED hierarchy=Sheep>sheep-visual>fluffy-sheep-runtime>FluffySheep fluffyFound=true scale=1 y=-0.6499999999999999 yaw=180 boxPlaceholderHidden=true animationControl=precheck-test-only
2026-12-16 19:18:09 - log: [PreviewInEditor] [ANIM-PRECHECK] BEGIN instNode=fluffy-sheep-runtime rootSelf=true childrenChecked=false found=true foundAt=root-self
2026-12-16 19:18:09 - log: [PreviewInEditor] [ANIM-PRECHECK] COMPONENT node=fluffy-sheep-runtime path=Level1RingIsland>GreyboxRoot>Sheep>sheep-visual>fluffy-sheep-runtime enabled=true playOnLoad=false
2026-12-16 19:18:09 - log: [PreviewInEditor] [ANIM-PRECHECK] CLIPS count=6 names=idle,charge,sprint,landing,respawn_sheepish,intro
2026-12-16 19:18:09 - log: [PreviewInEditor] [ANIM-PRECHECK] DEFAULT-CLIP name=idle
2026-12-16 19:18:09 - log: [PreviewInEditor] [ANIM-PRECHECK] STATE name=idle exists=true duration=2
2026-12-16 19:18:09 - log: [PreviewInEditor] [ANIM-PRECHECK] STATE name=charge exists=true duration=1
2026-12-16 19:18:09 - log: [PreviewInEditor] [ANIM-PRECHECK] STATE name=sprint exists=true duration=1
2026-12-16 19:18:09 - log: [PreviewInEditor] [ANIM-PRECHECK] STATE name=landing exists=true duration=0.7666666666666667
2026-12-16 19:18:09 - log: [PreviewInEditor] [ANIM-PRECHECK] STATE name=respawn_sheepish exists=true duration=1.5
2026-12-16 19:18:09 - log: [PreviewInEditor] [ANIM-PRECHECK] STATE name=intro exists=true duration=1.5
2026-12-16 19:18:09 - log: [PreviewInEditor] [ANIM-PRECHECK] PLAY idle loop=true expect=breathing-alive-sheep
2026-12-16 19:18:14 - log: [PreviewInEditor] [ANIM-PRECHECK] IDLE-CHECK isPlaying=true time=4.998799999997019
2026-12-16 19:18:14 - log: [PreviewInEditor] [ANIM-PRECHECK] PLAY landing once=true expect=landing-squash-then-stop
2026-12-16 19:18:15 - log: [PreviewInEditor] [ANIM-PRECHECK] LANDING-DONE returned=idle
2026-12-16 19:18:16 - log: [PreviewInEditor] [ANIM-PRECHECK] RESULT idlePlaying=true landingPlaying=false candidate=PASS-pending-human-visual
```

## 判定（E3，逐项）

1. 组件查找：通过。`found=true foundAt=root-self`，证实 V1 FAIL 为探针漏查根节点自身；组件挂 `fluffy-sheep-runtime`、enabled=true、playOnLoad=false。
2. 六 State 运行时识别：全部 exists=true（裸名识别，未凭 `.animation` 后缀推断）；idle 时长 2s、charge 1s、sprint 1s、landing 约 0.767s、respawn_sheepish 1.5s、intro 1.5s。非 B1 四动画只记录识别、未播放，符合裁决。
3. idle 循环：通过（日志层）。PLAY idle loop=true，5 秒后 IDLE-CHECK isPlaying=true、time≈4.999。
4. landing 单次与返回：通过（日志层）。探针自动触发 PLAY landing once=true，约 1 秒后 LANDING-DONE returned=idle，RESULT idlePlaying=true、landingPlaying=false；全日志 LANDING-TIMEOUT 0 条，定时器修正生效，无误报。
5. 物理与站立：runId `YLJ006-20261216111809-cdbd`，state=idle、grounded=true、euler 全 `(0.0,0.0,0.0)`、pos=(-0.00,0.65,4.00) 静止，vel=0；未按方向键，位置未漂移，无翻滚。
6. Console：error 级别 0 条；仅 3 条既有 importer version Warning（Level1RingIsland/LifecycleProbe/StopPathProbe 场景导入版本提示），无新增错误。
7. 录屏目测：羊在 Level1RingIsland 预览中站立显示正常、相机静止跟随、无穿墙/卡住/翻滚/异常弹起。idle 呼吸微动作与 landing 挤压的视觉幅度在手机拍屏录屏中较细微，最终视觉判定交 ChatGPT 结合录屏独立审查，不以日志冒充视觉结论。

## 边界

- 未改代码、场景、Prefab、GLB、Meta、物理参数；未写正式 SheepAnimController；未进入 B1；未调用其他 AI。
- 本次仅代表动画播放预验证取得有效 E3 证据；B1 正式实施须 ChatGPT 独立审查通过后另行授权。
