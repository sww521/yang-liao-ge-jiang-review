# YLJ006 DIAG06 M0–M4 汇总报告（2026-12-15）

基线 Commit `b90847a`，Creator 3.8.6 PreviewInEditor，YLJ-006 独立灰盒诊断工程。RUN-END 继续 UNVERIFIED。本汇总不修改代码、不宣布诊断成功，交 ChatGPT 独立审查裁决下一步。

## 逐轮结果

| 编号 | 测试 | 次数 | runId | MANUAL | DISABLE | DESTROY |
|---|---|---|---|---|---|---|
| M0 | 普通运行手动记录（按 M） | 2 | `…113749-a8a8`、`…113956-94df` | write_ok_readback_ok（2/2） | no_attempt_evidence | no_attempt_evidence |
| M1 | 正常停止预览 | 2 | `…114400-6261`、`…114410-178d` | 未按 M（符合预期） | no_attempt_evidence | no_attempt_evidence |
| M2 | 暂停后停止预览 | 2 | `…114838-073d`、`…114855-eb6e` | 未按 M（符合预期） | no_attempt_evidence | no_attempt_evidence |
| M3 | 预览中直接关闭 Creator | 1 | `…115250-bda6` | 未按 M（符合预期） | no_attempt_evidence | no_attempt_evidence |
| M4 | 停止后关闭工程重开 | 1 | `…115707-df16` | 未按 M（符合预期） | no_attempt_evidence | no_attempt_evidence |

各轮 START 均成功写入并在下一轮/重开后原样读回（startStatus=present），双槽索引状态均为 ok、checksum 通过，无索引损坏、读回异常或记录缺项。全部轮次 Console 无 RUN-END、无 CALLBACK_ENTER。M0 另有 3 个未按 M 的中间轮次不计入。

分轮报告与日志：`reports/YLJ006-DIAG06-M0-TEST-2026-12-15.md`（Commit `5245504b`）、M1（`8d757a42`）、M2（`b3737c0a`）、M3（`355d2807`）、M4 报告与日志待随本汇总一并推送。

## 三条证据链状态

- **链 G（游戏侧存储）**：完整。M0 证明普通运行状态下记录函数及存储读写链路正常（write_ok_readback_ok，下一轮读回一致）；M4 证明已写入记录（START、索引）跨 Creator 关闭/重开完整保留与读回。四种结束方式（正常停止、暂停后停止、预览中关 Creator、停止后关工程）下，DISABLE/DESTROY 的 ATTEMPT 与 RESULT 记录全部缺失，结果一致。
- **链 C（Console）**：完整。全部轮次无 RUN-END、无 CALLBACK_ENTER，与链 G 一致。
- **链 E（编辑器侧探针05）**：**M0–M4 期间缺失。** 用户提供的 `probe-log.jsonl` 最后一条为 2026-12-15 18:39:04 CST（`scene:close`，session `probe-20261215103746-05ea`），即下午 T1–T7 验证时段的日志；M0–M4 实测时段（19:35–19:57 CST）无任何探针记录。原因是诊断工程为新解压工程，用户在该工程「已安装扩展」中未找到探针05（列表为空），探针未在 M0–M4 期间运行。因此本轮无法用编辑器侧 `scene:preview-stop` 时间戳与游戏侧记录做逐轮时间关联；链 E 的既有结论（本机 Creator 3.8.6 中 `scene:preview-stop` 可被独立扩展监听，见探针05报告 Commit `69d65136`）不受影响，但不能替代 M0–M4 期间的逐轮取证。

## 判定边界（不夸大）

- `no_attempt_evidence` 只说明没有观察到回调尝试证据，**不能证明 onDisable/onDestroy 没有执行**：回调未执行、ATTEMPT 写入失败、环境已拆除三者仍不可区分（A 类不可分性）。
- M0 只证明普通运行状态下记录链正常，不证明停止时生命周期回调可执行。
- 同轮即时读回成功不等于跨运行环境持久化；但 M4 已证明 START/索引跨 Creator 重启保留，缺失只发生在生命周期回调记录本身。
- Console 无 RUN-END 不能单独归因于 IPC 丢失，也不能排除游戏侧日志调用链未正常完成。
- 链 E 缺失使「停止事件到达时游戏环境状态」这一环在本轮无逐轮证据，不得用下午 T 测试的时间关系冒充 M0–M4 的关联证据。

## 结论与待裁决

已证实：记录与存储链本身正常（M0、M4）；四种结束方式下生命周期回调均未留下任何可观测记录（链 G + 链 C 一致）。未查明：回调究竟未执行、执行但写入失败，还是环境先拆除（A 类不可分）；停止事件与回调的先后关系本轮无链 E 逐轮证据。

下一步方向请 ChatGPT 裁决（不在此自行实施）：例如在诊断工程内重新安装探针05补链 E 后重跑关键轮次做时间关联，或接受现有证据边界、转入 RUN-END 验收口径裁决。RUN-END 继续 UNVERIFIED。

游戏 ZIP 未变：39748 字节，SHA256 `636d86f98f81c483c11f401a977ca59a49cea6e60f7c9959fec7d89fcdb1b18e`。未改正式工程、探针05、场景/Prefab/模型/材质/物理参数；未清理 localStorage。
