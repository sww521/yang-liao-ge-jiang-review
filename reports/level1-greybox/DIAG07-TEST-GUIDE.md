# DIAG07 阶段二测试指南（零基础，Windows + Cocos Creator 3.8.6）

前提：本指南只在 ChatGPT 代码审查通过、并明确批准实测后使用。
任一步对不上，立即停下截图回传，不要猜、不要继续。

## 前置检查

1. 用新 ZIP 解压到新文件夹（不要覆盖旧工程），Creator 打开
   该文件夹。确认顶部场景下拉里有 `StopPathProbe`、
   `LifecycleProbe`、`Level1RingIsland` 三个场景——有才对，
   这是独立灰盒工程，不是正式项目。
2. 顶部菜单「扩展」→「扩展管理器」，确认
   `ylj006-preview-stop-probe` 已安装且启用；不在就停下回传。
   再确认 Console 出现过 `probe:load`，并找到探针目录
   `logs/probe-log.jsonl`，确认文件存在且最近有新写入
   （看修改时间）；任一不满足立即停下，不得开始 S1。
3. 顶部场景下拉选择 `StopPathProbe`。画面基本空白是正常的
   （没有羊）。Console 不要清除（累积导出）；不要清
   localStorage；不要按 M、1、2。

## S1（正式轮 1）

4. 点顶部 ▶ 启动预览。Console 应出现 `[DIAG07] READY` 和
   三个对象的 load/enable 入口标记（armed=false）。没有就停。
5. 鼠标点一下游戏画面（聚焦），**先按键盘 `4` 做索引
   容量预检**（只读，不武装）：Console 出现
   `[DIAG07] INDEX_CAPACITY history=.. capacity=20 remaining=.. canStartS1S2Pair=..`。
   S1、S2 需要两个新索引位置，`remaining` 必须 ≥2 且
   `canStartS1S2Pair=true` 才能开始 S1；不足立即停下
   回传，不要按 `3` 试、不要清 localStorage。预检通过后
   再按键盘 `3`。Console 出现
   `[DIAG07] ARMED runId=...` 即武装成功，记下 runId 和
   现在几点几分。出现 ARM_ABORT 就停下回传，不要再按。
6. 等至少 10 秒，确认 Console 里 `[DIAG07-HB]` 三个
   witnessId 的心跳都在持续输出。记下停止前的时间，
   点顶部方块按钮正常停止，等 3 秒。打开
   `probe-log.jsonl` 末尾，确认新增一条
   `scene:preview-stop`（时间与刚才停止一致）；没有就
   立即停下回传，不得继续 S2。

## S2（正式轮 2，会话内先读回 S1）

7. 再点 ▶，点画面，先按 `4`（容量显示 + 读回 S1）。
   此时 `remaining=1` 是正常的（S1 用掉一个），S2 正好
   使用最后一个位置，不要因此停下；只有 S1 开始前
   `remaining<2` 才禁止开始。Console 出现
   READBACK-RAW 和 READBACK-JUDGE 后，再按 `3` 武装 S2，
   记下 S2 的 runId 和时间。出现 aborted 字样就停下回传。
8. 同 S1：等至少 10 秒看心跳，记时间，正常停止，等 3 秒。
   再确认 `probe-log.jsonl` 新增对应本轮停止时间的
   `scene:preview-stop`；没有就立即停下回传，不得继续 R1。

## R1（只读回 S2，不是正式轮）

9. 再点 ▶，点画面，只按 `4`，**绝不按 `3`**。等
   READBACK-JUDGE 输出完整。
10. 导出证据：Console 点保存图标导出完整日志；
    找到探针的 `probe-log.jsonl`（扩展目录 logs 文件夹内，
    上次发过的那个文件）一并回传；同时告诉我 S1/S2/R1
    每轮大概几点几分点的停止。
11. 证据导出后再点方块停止 R1。这轮的停止事件只算清理，
    不计入判定。

## 停止条件（任一出现立即停并回传）

- 场景下拉没有 StopPathProbe；扩展管理器里没有探针；
- S1 前按 4 预检 `remaining<2` 或 `canStartS1S2Pair=false`；
- 按 3 后没有 ARMED 或出现 ARM_ABORT；
- 武装后 3 秒内某个 witnessId 没有心跳；
- 按错键、选错场景、Console 被清除。
