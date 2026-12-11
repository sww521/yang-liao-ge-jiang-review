# v0.4.1 阶段 1 专用验收包构建报告（方案 A 实施）

- 参数（用户确认）：专用验收目录
  `D:\桌面文件\yang-liao-ge-jiang-v041-stage1-acceptance`；
  副本来源备份 `yang-liao-ge-jiang-v2-sheep-test-BACKUP-2026-12-11`
  （备份完整性无法由 Muse 确认，未复制、未检查用户本机文件；
  不得改从现有测试工程复制）；专用包版本 `0.4.1-stage1-acceptance`。
- 基线：阶段 0 最终提交 `b49c80f82703016c424202fed3a90aa850e8a4a0`，
  原始 ZIP 33,760 B SHA `fb9a5075…` 未修改（构建后复核一致）。
- 本次授权不含 Windows 安装与 Creator 实机验收；未安装、未操作
  Creator、未碰正式/现有测试工程、未发 Release、未进阶段 2–5。

## 代码差异（严格限于两处，diff 已核对）
1. `ylgj-prefab-auto/main.js` L119：`ALLOWED_PROJECT_PATHS` 替换为
   仅一条专用验收路径，不保留现有测试工程路径。
2. `ylgj-prefab-auto/package.json`：`version` 0.4.1 →
   `0.4.1-stage1-acceptance`（另文件末尾补换行，格式性）。
`scene.js`、`layout.json` 与阶段 0 最终版逐字一致（cmp 核对）。
其余安全限制、一致性门、运行锁、删除清单全部不变。

## 文件清单与 SHA-256
- main.js 89,100 B `f8f1a97a…`
- scene.js 11,759 B `c1851b2c…`
- layout.json 16,528 B `b624ad16…`
- package.json 4,255 B `a6d2873f…`
- ZIP `ylgj-prefab-auto-v041-stage1-acceptance-2026-12-11.zip`
  33,785 B，SHA-256 `ba8d9c403b1ffe82d8b2049d65a3527235e8e61aaf217200b377617097fab8cd`，
  顶层 `ylgj-prefab-auto/` 恰好 4 文件。

## 测试（对专用验收包副本执行，Mock≠实机）
- 新增 projectGuard 路径测试 12/0（tests/test-project-guard.js，
  原始输出 tests/raw-project-guard.txt）：登记表仅一条、验收路径
  放行、尾斜杠/大小写变体放行、现有测试工程拒绝、正式工程形
  路径拒绝、相对路径/UNC/空路径/其他盘同名/子目录拒绝。
  拒绝行为用自动化测试验证，未在其他工程安装扩展。
- 阶段 0 全部回归对专用包重跑：assetdb-strict 23/0、真实校验
  28/0、revision1 14/0、B6 8/0、Mock 30/0、识别 43/0、
  格式门 13/0；node --check 通过。
  说明：Mock 套件夹具中的登记路径同步改为专用验收路径
  （仅测试夹具，扩展代码未因此改动）；改前 5 项失败正是安全门
  按设计拒绝旧路径，属预期行为证据。
- 旧回归 67/0、旧加载 4/0 为阶段 0 基线结果，本轮代码差异仅
  登记路径与版本号，不重复执行无关套件。

## 未验证与边界
- Windows 实机全部未验：扩展加载、菜单、AssetDB 真实返回、
  refresh-asset 真实返回值、.prefab.meta 结构、试跑。
- 备份完整性、验收副本复制与 ground-v4/预览场景核对须用户在
  Windows 亲手完成并截图回报，Muse 无法操作 Windows。
- 完成后等待 ChatGPT 审核；安装与实机验收须另行明确授权。
