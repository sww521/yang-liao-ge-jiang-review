# YLJ-006 阶段B动画预验证 V2 探针源码（LANDING-TIMEOUT 定时器修正版）

- 源码文件：`assets/scripts/AnimPrecheck.ts`（本目录下原样副本）
- 字节数：3115
- SHA256：`7dca7c09ed9d6bc3a2a4ce98a87ec3ce1dc70856368458852124a9306d30d382`
- 修正前 SHA256：`6153478695c8769f61e6844d06d7c745cf25d59d96201e9992a647d1ff8a7c96`（3016 字节）
- 来源 ZIP：`reports/yang-liao-ge-jiang-ANIM-PRECHECK-V2.zip`（200875 字节，SHA256 `c715d94c0b814991a364f841beecb6afb91ccdbaf31bc7a18597beeab23062eb`）
- ZIP 内路径：`yang-liao-ge-jiang-ANIM-PRECHECK-V2/assets/scripts/AnimPrecheck.ts`
- 一致性：修正前本文件由 `unzip -p` 直接从 V2 ZIP 抽取且与 ZIP 内逐字节一致；本次按 ChatGPT 审查只修正 LANDING-TIMEOUT 定时器清除一处后，**本源码已与现有 V2 ZIP 内旧文件不同**。后续测试包必须原样嵌入本修正版文件，入包后须以 SHA256 `7dca7c09…` 核对逐字节一致；本次未重打测试包、未改 ZIP。
- 唯一工程基线：阶段A最终验收 `4419d1049d4bdd14a03737cbf956e40f956d9e68`；V2 包交付 HEAD `c4e38cdda81b6ca43c3335f58d80d74915b35cb9`。
- 开始前已阅读仓库根 `AGENTS.md` 与 11 号研究纲领。
- 本次只修正探针源码一处并更新本说明，未修改场景、Prefab、GLB、Meta、物理、移动、跳跃、相机或其他工程内容；未新增 SheepAnimController，未进入 B1，不代表 B1 正式实施获批。

## 实际执行顺序（`runAnimPrecheck(inst)`）

1. **根节点自身查找**：`inst.getComponent(SkeletalAnimation)` 先查 Prefab 实例根节点自身（预期挂载点 `fluffy-sheep-runtime`）。
2. **子节点回退**：仅当根节点未找到时，才 `inst.getComponentInChildren(SkeletalAnimation)` 查子节点；根节点已找到则不查子节点（日志 `childrenChecked=false`）。
3. **查找结果日志**：`[ANIM-PRECHECK] BEGIN instNode=... rootSelf=... childrenChecked=... found=... foundAt=root-self|children|not-found`；未找到立即 `FAIL reason=no-SkeletalAnimation-root-and-children STOP` 并返回，不继续。
4. **组件信息日志**：挂载节点名、完整节点路径、enabled、playOnLoad；Clip 数量与名称列表；defaultClip 名称。
5. **六 State 识别**：依次对 `idle, charge, sprint, landing, respawn_sheepish, intro` 用裸名 `anim.getState(name)`（不凭 `.animation` 后缀推断），逐个记录 exists 与 duration；异常捕获为 null。其他四个 Clip 只识别记录、不播放。
6. **失败即停**：idle 或 landing 任一 State 不存在，立即 `FAIL reason=idle-or-landing-state-missing STOP` 并返回。
7. **idle 循环播放**：设 idle wrapMode=Loop、landing wrapMode=Normal 后 `anim.play('idle')`，日志 `PLAY idle loop=true`。
8. **landing 自动触发**：**由探针自动触发，不需玩家操作、不需跳跃落地**。idle 播放 5 秒后（`setTimeout 5000`），先记录 `IDLE-CHECK isPlaying/time`，随即 `anim.play('landing')` 单次播放，日志 `PLAY landing once=true`。触发时机即预览开始、模型挂载并调用探针后约 5 秒。
9. **返回 idle**：每 200ms 轮询 `states.landing.isPlaying`；landing 播完后同时清除轮询 interval 与 15 秒超时定时器，再自动 `anim.play('idle')`，日志 `LANDING-DONE returned=idle`；1.5 秒后输出 `RESULT idlePlaying=... landingPlaying=... candidate=PASS-pending-human-visual`（候选结论，仍需人工目测与日志判定）。正常完成路径不会再输出 `LANDING-TIMEOUT`。
10. **超时保护**：15 秒超时定时器句柄保存在 `landingTimeout`；仅当 landing 触发后 15 秒仍未结束、超时真正发生时，才清除轮询 interval 并日志 `LANDING-TIMEOUT check-manually`。

## 本次修正说明（只改一处）

- 保存句柄：`let landingTimeout: ReturnType<typeof setTimeout>;`，随后 `landingTimeout=setTimeout(...,15000)`。
- 正常结束：轮询发现 landing 播完时 `clearInterval(iv);clearTimeout(landingTimeout);`，再回 idle 与输出 RESULT，消除正常完成后 15 秒误报。
- 真超时：超时回调仍清除 interval 并输出 `LANDING-TIMEOUT check-manually`。
- 其余逻辑不变：根节点优先查找、子节点回退、六个裸名 State 识别、idle 循环、landing 单次播放、结束返回 idle。
- 与现有 V2 ZIP 内旧源码的 diff 仅上述定时器句柄/清除三行；后续测试包内文件必须与本修正版逐字节一致（SHA256 如上）。
- 本地逻辑验证（E2，非 Creator 实测）：假定时器双路径断言 5/5 PASS——正常路径有 LANDING-DONE 与 RESULT 且推进 20 秒无 LANDING-TIMEOUT；真超时路径恰输出一次 LANDING-TIMEOUT 且无 LANDING-DONE。

探针不触碰物理根、刚体、碰撞体、移动、跳跃与相机；非正式 SheepAnimController。

## 待审查

提交后等待 ChatGPT 复审修正版源码；复审通过前不要求用户打开 Creator 实测。
