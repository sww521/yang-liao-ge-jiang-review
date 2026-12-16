# YLJ-006 阶段B第一步：动画播放预验证（待 Creator 实测）

- 唯一工程基线：阶段A最终验收 Commit `4419d1049d4bdd14a03737cbf956e40f956d9e68`；方案 Commit `5d76817e` 非工程基线。
- 已读：仓库根 `AGENTS.md`、11号纲领、阶段B最终方案。
- 状态：E1 静态核对完成；E3 Creator 3.8.6 实测**待用户执行**，未通过、未宣称通过。录屏待用户测后回传。

## 静态核对（E1）
Prefab `fluffy-sheep-runtime.prefab` SkeletalAnimation：playOnLoad=false，_clips 6 槽非空，defaultClip=@1f586(idle)；六槽 @1f586/@3d705/@74d9e/@f9b45/@a272c/@c11c5 对应 idle/charge/sprint/landing/respawn_sheepish/intro（阶段A已核）。运行时 State 名称不凭 `.animation` 后缀推断，以探针 `getState(裸名)` 实测为准。

## 测试包
`reports/yang-liao-ge-jiang-ANIM-PRECHECK.zip`：197205 字节，SHA256 `eb198228eb34cdb85f323468578f3e7f0172f4e034757a5ebdb99e88e1bfa35e`，42 文件，包内 SHA256SUMS 全 OK。
与基线工程 diff 仅：新增 `assets/scripts/AnimPrecheck.ts(+meta, imported=false)`、GreyboxMain 两行测试钩子（import + MODEL-MOUNTED 后调用）、指南、SHA256SUMS。未改物理根/刚体/碰撞体/移动/跳跃/相机/场景/Prefab/GLB/Meta；无正式 SheepAnimController；探针只读状态、只播动画，可整包删除回退阶段A。

## 探针流程
挂载后自动：日志 CLIPS 名称、六 State 存在性/时长 → idle Loop 播5秒 → landing Normal 单次 → 结束回 idle → RESULT。任一 idle/landing State 缺失立即 FAIL 停止。非B1四动画只记录识别、不播放，问题不隐瞒、不阻塞（idle/landing 通过前提下）。

## 验收/失败
通过需：六 STATE 日志齐、idle 循环可见生命感、landing 单次播完回 idle、Console 无新增 Error、录屏目测一致。失败即停发日志+录屏，不扩大修改。全部通过也仅代表预验证通过，不代表 B1 实施获准。
