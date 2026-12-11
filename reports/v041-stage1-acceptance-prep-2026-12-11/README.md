# v0.4.1 阶段 1 Windows 实机安全验收准备（只准备，不执行）

- 阶段 0 最终提交：`b49c80f82703016c424202fed3a90aa850e8a4a0`（代码审查已通过）
- 最终 ZIP：deliveries/v041-stage0-2026-12-11/ylgj-prefab-auto-v041-2026-12-11.zip
  33,760 B，SHA-256 `fb9a50759ca67f1018dc31a345cc27ee9f7cccae5b01d4e4e641ab0103f165ab`
- 本目录只做验收准备：不安装扩展、不操作 Creator、不导入 GLB、
  不创建或删除 Prefab、不进入阶段 2–5。Mock 测试不是实机测试；
  阶段 1 是否通过须实机证据 + ChatGPT 审核 + 用户授权，本文件不认定通过。

## 文件
1. `stage1-acceptance-steps.md` 验收步骤（目的/操作位置/预期/停止条件）
2. `windows-user-guide.md` 零编程用户操作说明（逐项鼠标点击位置与按钮名）
3. `evidence-checklist.md` 实机证据清单（截图/日志/文件记录）
4. `rollback-plan.md` 回退方案（卸载扩展、恢复验收前状态、异常保护）
5. `verdict-table.md` 验收判定表（通过/失败/未验证分开记录）

## 先行阻断问题（须 ChatGPT/用户裁决，本轮只记录不擅自处理）
**安全门登记路径与隔离副本冲突**：扩展 projectGuard 只认登记路径
`D:\桌面文件\yang-liao-ge-jiang-v2-sheep-test-v1.1.4\yang-liao-ge-jiang-v2-sheep-test`
（现有测试工程）。本轮要求只用独立验收副本、不碰现有测试工程；
验收副本若放在其他路径，安全门会按设计拒绝一切菜单（fail-closed），
验收无法进行。安装授权前必须先裁决其一：
- 方案 A：为验收副本单独构建登记新路径的扩展包（改代码，须重新审查）；
- 方案 B：验收期间把验收副本放到登记路径、现有测试工程先改名封存
  （动现有测试工程位置，与「不访问或修改现有测试工程」冲突，须用户明确改令）；
- 方案 C：安全门支持多登记路径（改代码，须重新审查）。
未裁决前不得安装、不得为了跑通而绕过安全门。

## 其他依赖（记录，不扩大范围）
- 试跑依赖验收副本内已有 ground-v4.glb 且已导入、预览场景
  `level1-assembly-preview` 已存在；副本来源与完整性须在安装前核对。
- refresh-asset 返回 false/undefined/抛错无法由用户在 Creator 里
  人为触发，只能观察真实日志；未触发的分支记「未验证」，不得写通过。
- `.prefab.meta` 真实结构只能在试跑生成 Prefab 后只读查看核对，
  不得编辑。
