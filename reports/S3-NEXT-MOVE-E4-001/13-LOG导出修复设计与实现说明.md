# 13-LOG 导出修复设计与实现说明（R6）

日期：2026-12-23。任务 YLJ-S3-NEXT-MOVE-E4-001-R6，用户已授权。基线 R5 HEAD `5a8b139e5c398e16cd3e1408a8b0442ec2e11bc6`（远端 list_commits 核对一致）。本轮施工待亲测，执行者不自宣通过。

## 原始故障（不猜根因）
R5 `exportLog()` 全量日志一次性 `wx.setClipboardData`，失败回调只 console.log、弹窗只有笼统 Copy failed、无 errMsg/字节数，日志 stranded 在 storage。真机失败根因未证实（长度仅嫌疑），R6 不写死根因，改为可诊断可重试的分段导出。
## 设计
- 新纯逻辑模块 `LogExportCore.ts`（无 cc 依赖，Node 可测）：splitRanges、LogExportSession、verifyParts、applyCapacityGuard、纯 TS SHA256（E2 与 Node crypto 对照）。
- 先存 storage（全文+meta）再复制；每段头含 runId、PART n/N、LOG 起止序号、CHARS、总行/总字；保守 6000 字/段。
- 失败不跳段：当前段保持，面板显示 step/errMsg/段号/段字符/storage 状态；COPY NEXT 重试本段，SMALLER 把剩余全部按减半预算重分段再复制，RESTART 从第1段，CLOSE 关闭。复制进行中重复点击 busy 拒绝，不双结算。
- 面板显示 runId、总条数、总字符、storage 状态、已复制/总段、sha256 前16位、全部完成提示。面板打开时触摸不穿透到摇杆；摇杆占用时按钮不抢（沿用 tapButton 守卫，T08 不回归）。
- 容量保护：超 300 万字只丢最旧非关键行，JOY/CONTACT/RESET/LIFECYCLE/SUMMARY 等关键标签永不丢，丢弃数记录。
- 非微信环境（编辑器）仍下载全文 txt。
## 边界
只改导出层+少量 UI；MoveCore/FoundationCore/FoundationGroup/FoundationInput 哈希与 R5 基线一致（见 18 号）；未改参数/Bullet/D1/场景/Prefab/GLB/Meta/正式工程。
