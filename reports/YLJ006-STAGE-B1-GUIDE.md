# YLJ-006 阶段 B1 实测指南（Creator 3.8.6，零基础）

B1 只做 idle 待机 + landing 落地骨骼动画。先经 ChatGPT 审查本包，
审查通过后再测；不要提前打开 Creator 判定通过。

## 打开
1. 解压 ZIP，用 Cocos Dashboard 导入顶层文件夹
   `yang-liao-ge-jiang-STAGE-B1`。
2. Creator 3.8.6 打开，场景选 `Level1RingIsland`
   （不要选 LifecycleProbe / StopPathProbe，那是已结案诊断场景）。
3. 开始录屏，点 ▶ 编辑器预览（不要选浏览器预览、不要选当前场景）。

## 七项依次测（全程录屏）
1. idle 生命感：站着不动看 10 秒。羊应有呼吸/耳尾微动，不僵硬，
   脚底不滑、不悬空、不穿地，没有双重起伏。
2. landing：按空格跳一次，落地只播一次落地动画，播完自动回待机；
   落地后立刻按方向键能马上走；落地动画中再按空格能马上再跳。
3. 四方向：W/A/S/D 各走一段，羊头朝移动方向，响应不迟滞，
   没有明显重复摆动（移动仍是临时起伏反馈，不是步态动画）。
4. 空中输入：跳起后在空中按方向键，羊立刻响应，落地后操作不被吞。
5. 物理回归：上 Step1、Step2、Platform 站稳；贴 Platform 四面
   慢慢绕一圈（每面中间停 3 秒），无穿墙/卡住/翻滚/异常弹起/相机丢失。
6. 总开关：按 V 关闭动画——羊应立刻回到阶段 A 静态姿态+程序化
   起伏/落地挤压，移动跳跃照常；再按 V 打开，恢复待机动画。
   开关不影响移动、跳跃、相机。
7. 日志：停预览，点 Console 里 Error 旁边按钮打开完整日志，
   保存发回。应无新增红字。

## 预期关键日志
- `[STAGE-A] MODEL-MOUNTED ... animationControl=b1-idle-landing`
- `[STAGE-B1] SNAPSHOT captured=true armature=SheepArmature bones=10 joints=9 nonBoneExcluded=30 names=... beforeAnyPlay=true`
- `[STAGE-B1] INIT found=true foundAt=root-self ...`
- `[STAGE-B1] PLAY idle loop=true reason=init`
- 跳跃：`LANDING-ARMED` → 落地 `PLAY landing once=true` →
  `LANDING-DONE returned=idle` → `PLAY idle ... reason=landing-done`
- 按 V：`MASTER-SWITCH on=false` + `POSE-RESTORE via=snapshot`；
  再按 V：`MASTER-SWITCH on=true` + `PLAY idle`
- 不应出现：`SNAPSHOT-FAIL`、`FALLBACK`、新增 error 红字。

## 失败判定（任一出现停下发日志+录屏，不自行改工程）
羊僵硬无生命感/抖动/脚底滑动穿地；landing 连播/卡住/无反馈/
锁操作/起跳不让位；朝向反转；贴墙穿透；关动画后姿态扭曲或
残留挤压；新增红字。

注：包内 DIAG07/LCPC 指南为已结案历史材料，B1 验收不要执行。
