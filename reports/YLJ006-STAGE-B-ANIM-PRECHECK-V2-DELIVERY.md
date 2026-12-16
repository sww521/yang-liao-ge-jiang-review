# YLJ-006 阶段B动画播放预验证 V2 交付（探针根节点查找修正）

- 状态：**先交包等 ChatGPT 审查包体及差异，审查通过后再由用户 Creator 实测。** 本报告不宣称预验证通过，不代表 B1 获批。
- 唯一工程基线：阶段A最终验收 Commit `4419d1049d4bdd14a03737cbf956e40f956d9e68`（方案 Commit 不是工程基线）。
- 授权依据：ChatGPT 审查 FAIL 报告 Commit `148050a2f5a3cbfa1fd057b7253d5effbb5aedab` 后正式批准探针查找修正与复测。
- 开始前已阅读：仓库根 `AGENTS.md`、11 号研究纲领 `reports/design-bible-v1.1/11_爆款机制与玩家喜爱因素深度研究补充纲领.md`。11 号为研究纲领，未转为冻结参数或实施授权。
- 未调用其他 AI。

## V1 FAIL 回顾

E3 实测（2026-12-16 18:51）：`MODEL-MOUNTED fluffyFound=true` 后 `[ANIM-PRECHECK] BEGIN found=false`、`FAIL reason=no-SkeletalAnimation`。静态核对 Prefab：`cc.SkeletalAnimation` 挂在根节点 `fluffy-sheep-runtime`（node __id__=1），_clips 六槽非空，defaultClip 指向 idle 子资源 `@1f586`。V1 探针仅 `inst.getComponentInChildren(SkeletalAnimation)`，漏查根节点自身。

## V2 修正（仅探针）

`assets/scripts/AnimPrecheck.ts`：先 `inst.getComponent(SkeletalAnimation)` 查根节点自身，未找到再 `getComponentInChildren` 查子节点。新增日志记录：实例节点名、rootSelf、childrenChecked、found、foundAt（root-self/children/not-found）、组件实际挂载节点名与完整路径、enabled、playOnLoad、Clip 数量与名称、defaultClip 名称；六 State 识别（裸名 getState，不凭 .animation 后缀推断）、idle Loop 5 秒、landing 单次、播完回 idle、RESULT 流程不变。idle/landing State 缺失立即 FAIL 停；其他四 Clip 只记录识别、不播放。

## 包体

- `reports/yang-liao-ge-jiang-ANIM-PRECHECK-V2.zip`，200875 字节，SHA256 `c715d94c0b814991a364f841beecb6afb91ccdbaf31bc7a18597beeab23062eb`，带顶层文件夹 `yang-liao-ge-jiang-ANIM-PRECHECK-V2/`，42 文件。
- 包内 `SHA256SUMS.txt` 覆盖 41 文件；全新解压 `sha256sum -c` 41/41 OK，退出码 0。
- 零基础指南：包内 `ANIM-PRECHECK-GUIDE.md`，仓库副本 `reports/YLJ006-STAGE-B-ANIM-PRECHECK-V2-GUIDE.md`。

## 与 V1 包差异（diff -rq 实算）

仅 3 文件不同：`assets/scripts/AnimPrecheck.ts`（新 SHA256 `6153478695c8769f61e6844d06d7c745cf25d59d96201e9992a647d1ff8a7c96`）、`ANIM-PRECHECK-GUIDE.md`、`SHA256SUMS.txt`。其余逐字节相同，包括 GreyboxMain.ts `0cb63728…`、Prefab `dfe9b7bb…`、GLB `96e75c59…`、场景、Meta、物理参数。

## 边界

未写正式 SheepAnimController，未进入 B1；未改 Prefab/GLB/Meta/物理/移动/跳跃/相机/阶段A已验收内容；未迁移 YLJ-001；未重开 DIAG06/DIAG07。整包删除即回阶段A。

## 待实测（审查通过后）

用户 Creator 3.8.6：导入 V2 包 → Level1RingIsland 编辑器预览 → 录屏点 ▶ 站着看 idle 循环约5秒 → 自动 landing 一次 → 回 idle → 停预览发完整日志+录屏。预期关键日志：`BEGIN found=true foundAt=root-self`、`COMPONENT node=fluffy-sheep-runtime`、STATE×6、PLAY idle/landing、LANDING-DONE、RESULT。任一 FAIL 立即停止报告，不扩大修改。
