# 04 录屏与 Console 证据关联标准（PREFLIGHT-003 同步版）

## runId 与证据目录

- runId 格式 `E3-YYYYMMDD-HHMMSS`，在 03 号手册步骤 8 按生成时刻的真实时间生成，全轮唯一。
- 证据目录 `evidence/<run-id>/`，截图在 `evidence/<run-id>/screenshots/`，文件名不加 runId 前缀，关联靠目录名与 `run-id.txt`。
- 步骤 1—7 的准备截图先存隔离根目录 `pending/`，步骤 8 移入 `screenshots/` 并在 `run-id.txt` 的 setupScreenshots 字段列明；准备阶段不冒充录屏覆盖。

## 录屏覆盖范围（连续不剪辑）

录屏从步骤 9 开始，到步骤 14 停止，必须连续覆盖：

1. runId 文件夹名与 Windows 任务栏时钟（停留 5 秒）；
2. 清空 Creator Console 的动作和清空后的空控制台；
3. 偏好设置两项调试开关、预览平台选模拟器、点击预览按钮；
4. 调试面板打开、暂停、放行动作；
5. Simulator 地面画面、箱体下落、接触（或无法辨认的如实画面）、接触后 10 秒静止观察；
6. V8 Console 标签页与两行目标日志的查看过程。

录屏中断按 05 号 A-33 记 BLOCKED；剪辑拼接、不同运行拼接、旧录像冒充本轮均禁止。录屏原件保存为证据目录内 `video.mp4`，必须是录屏工具输出的 MP4 原件。

## 两个 Console 的区分（不得混为一谈）

- **Creator Console**：Creator 编辑器底部控制台面板。步骤 9 清空它证明顺序起点；步骤 14 全文保存为 `console-creator-full.txt`。它可能不含 `[STAGE1]` 两行，这本身不判 FAIL，判定看 V8 Console 与 05 号表。
- **V8 Console**：调试面板窗口的 Console 标签页。两行目标日志以这里为准；查看时确认 Default levels、过滤框为空；不清空、不输入任何命令；步骤 14 全文保存为 `console-v8-full.txt`，截图 `screenshots/11-v8-console.png`。
- `project.log` 与两个 Console 是不同通道，如一并保存只能作补充，不能替代任一 Console 全文。

## 顺序关联（E3-06）

顺序说明写进 `notes.md`，引用录屏秒数：清空 Creator Console → 启动 Simulator → 调试器连接并放行 → 箱体下落接触 → V8 Console 出现回调行。回调行在接触前已存在按 A-30 处理，本次运行作废。

## 禁止事项

- 不同运行的录屏、截图、日志拼成同次证据；
- 剪辑片段代替完整录屏；
- 历史 V8 截图或旧日志冒充本轮；
- 只截日志半行或隐去同屏红色报错；
- 在任一 Console 里手动输入打印命令制造日志行。
