# YLJ-006 阶段 B1 七项 E3 实测报告

- 日期：2026-12-16 20:06（Asia/Shanghai），用户 Creator 3.8.6 编辑器预览亲测，场景 Level1RingIsland。
- 测试包：B1 退修版（Commit `579f16cf9a4405359942a20998e82bfe9eabc29b` 对应 ZIP）。
- 证据：完整 Console 日志 `YLJ006-STAGE-B1-E3-LOG-2026-12-16.txt`；录屏原文件用户电脑「羊测试/视频1.mp4」22446092 字节、SHA256 `1252920827aa1918a1ba81c16acaa0d9f185f229e018394d307fd286f6ec9cec`、1280×720/30fps/94.77 秒，经 MuseLink 分片取回；入仓压缩版 `YLJ006-STAGE-B1-E3-2026-12-16.mp4` 854×480、内容未裁剪（字节/SHA256 见交付说明）。
- 结论口径：日志层候选通过，执行者不自宣 B1 最终验收通过；画面生命感交 ChatGPT 结合录屏独立审查。日志播放成功不等于画面成功。

## 七项逐项

1. idle 待机生命感：日志 `SNAPSHOT bones=10 joints=9 beforeAnyPlay=true`、`INIT foundAt=root-self snapshotValid=true`、`PLAY idle loop=true reason=init`；20:06:22–20:06:36 站立约 14 秒 pos 静止 (0,0.65,4)、grounded=true。录屏抽帧羊站立正常、无滑移/悬空/穿地；但手机拍屏、羊在画面中较小，呼吸/耳尾微动在抽帧中不明显，视觉幅度如实标注待审查方看录屏判定，不以日志冒充。
2. landing：`LANDING-ARMED` 17 次、`PLAY landing` 17 次、`LANDING-DONE returned=idle` 11 次、`LANDING-INTERRUPTED by=jump` 6 次，每次打断后 `PLAY idle reason=landing-interrupted`。单次武装/消耗、播完回 idle、落地中再跳立即让位均有日志证据；无连播记录。
3. 四方向移动：TICK 轨迹 x -5.18→14.11、z -7.44→6.08，move 状态多段，euler 60 条 TICK 全 (0.0,0.0,0.0) 无翻滚；录屏中羊多方向移动、相机跟随。朝向细节以录屏为准。
4. 空中输入：jump-up/fall 状态 16/17 次，空中位置连续变化（如 20:06:58 jump-up x 3.23→5.11），落地后立即 move/idle 切换，操作未被吞。
5. 物理回归（部分证据，如实标注）：TICK y 最高 2.61、站立 y=1.15（Step 顶面）多段 grounded=true；轨迹绕行至 Platform 南/东侧（x 8.15 z 6.08、x 14.11）。但日志未见 y=2.15 的 Platform 顶面站立记录，贴墙四面每面停留的完整轨迹证据不足（TICK 约 2 秒一条）。无穿墙/卡住/翻滚/异常弹起记录，相机全程跟随。审查方如要求严格按指南，可只补测 Platform 顶面+贴墙一圈。
6. 总开关 V：20:07:54 `MASTER-SWITCH on=false` + `POSE-RESTORE via=snapshot bones=10`，20:07:57 `on=true` + `PLAY idle reason=master-on`。开关切换与快照恢复有日志；但关闭期间用户未移动/跳跃（pos 静止），关后移动跳跃照常一项证据不足，如实标注。
7. Console：error 级别 0 条；仅 3 条既有 importer Warning；`MODEL-MOUNTED animationControl=b1-idle-landing` 1 条，`MODEL-LOAD-FAILED` 0 条，无 SNAPSHOT-FAIL/FALLBACK。

## 异常与限制

- idle 呼吸与 landing 挤压视觉幅度细微，抽帧难辨，交录屏审查。
- 第 5 项 Platform 顶面与贴墙四面、第 6 项关动画后移动跳跃，证据不完整，已如实标注，不写成通过。
- 未改代码/场景/Prefab/GLB/Meta/物理；未打开 LifecycleProbe/StopPathProbe。
