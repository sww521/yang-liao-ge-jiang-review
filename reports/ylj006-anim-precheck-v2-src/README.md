# YLJ-006 阶段B动画预验证 V2 探针源码（原样提交）

- 源码文件：`assets/scripts/AnimPrecheck.ts`（本目录下原样副本）
- 字节数：3016
- SHA256：`6153478695c8769f61e6844d06d7c745cf25d59d96201e9992a647d1ff8a7c96`
- 来源 ZIP：`reports/yang-liao-ge-jiang-ANIM-PRECHECK-V2.zip`（200875 字节，SHA256 `c715d94c0b814991a364f841beecb6afb91ccdbaf31bc7a18597beeab23062eb`）
- ZIP 内路径：`yang-liao-ge-jiang-ANIM-PRECHECK-V2/assets/scripts/AnimPrecheck.ts`
- 一致性：本文件由 `unzip -p` 直接从 V2 ZIP 抽取，未做任何编辑；与 ZIP 内文件逐字节一致（SHA256 与字节数如上，可复核）。
- 唯一工程基线：阶段A最终验收 `4419d1049d4bdd14a03737cbf956e40f956d9e68`；V2 包交付 HEAD `c4e38cdda81b6ca43c3335f58d80d74915b35cb9`。
- 开始前已阅读仓库根 `AGENTS.md` 与 11 号研究纲领。
- 本次只补充提交源码与说明，未修改代码、场景、Prefab、GLB、Meta 或物理参数；不代表 B1 正式实施获批。

## 实际执行顺序（`runAnimPrecheck(inst)`）

1. **根节点自身查找**：`inst.getComponent(SkeletalAnimation)` 先查 Prefab 实例根节点自身（预期挂载点 `fluffy-sheep-runtime`）。
2. **子节点回退**：仅当根节点未找到时，才 `inst.getComponentInChildren(SkeletalAnimation)` 查子节点；根节点已找到则不查子节点（日志 `childrenChecked=false`）。
3. **查找结果日志**：`[ANIM-PRECHECK] BEGIN instNode=... rootSelf=... childrenChecked=... found=... foundAt=root-self|children|not-found`；未找到立即 `FAIL reason=no-SkeletalAnimation-root-and-children STOP` 并返回，不继续。
4. **组件信息日志**：挂载节点名、完整节点路径、enabled、playOnLoad；Clip 数量与名称列表；defaultClip 名称。
5. **六 State 识别**：依次对 `idle, charge, sprint, landing, respawn_sheepish, intro` 用裸名 `anim.getState(name)`（不凭 `.animation` 后缀推断），逐个记录 exists 与 duration；异常捕获为 null。其他四个 Clip 只识别记录、不播放。
6. **失败即停**：idle 或 landing 任一 State 不存在，立即 `FAIL reason=idle-or-landing-state-missing STOP` 并返回。
7. **idle 循环播放**：设 idle wrapMode=Loop、landing wrapMode=Normal 后 `anim.play('idle')`，日志 `PLAY idle loop=true`。
8. **landing 自动触发**：**由探针自动触发，不需玩家操作、不需跳跃落地**。idle 播放 5 秒后（`setTimeout 5000`），先记录 `IDLE-CHECK isPlaying/time`，随即 `anim.play('landing')` 单次播放，日志 `PLAY landing once=true`。触发时机即预览开始、模型挂载并调用探针后约 5 秒。
9. **返回 idle**：每 200ms 轮询 `states.landing.isPlaying`；landing 播完后自动 `anim.play('idle')`，日志 `LANDING-DONE returned=idle`；1.5 秒后输出 `RESULT idlePlaying=... landingPlaying=... candidate=PASS-pending-human-visual`（候选结论，仍需人工目测与日志判定）。
10. **超时保护**：landing 触发后 15 秒仍未结束，清除轮询并日志 `LANDING-TIMEOUT check-manually`。

探针不触碰物理根、刚体、碰撞体、移动、跳跃与相机；非正式 SheepAnimController。

## 待审查

提交后等待 ChatGPT 独立审查源码；审查通过前不要求用户打开 Creator 实测。
