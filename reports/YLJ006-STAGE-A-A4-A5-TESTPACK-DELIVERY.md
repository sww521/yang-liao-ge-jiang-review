# YLJ-006 阶段A A4/A5 补测包交付（待 ChatGPT 独立审查）

状态：测试包与指南已准备（E1 静态校验）；A4/A5 Creator 实测 **未执行**，不得写成通过。不进入阶段B。

## 基线声明
唯一基线 Commit `b6038a671795844e23e3a78ee618b7bd655b2716`；基线 ZIP SHA256 `5616c63ac7453fca99be70e2cb90efaa430dc8d936923f0780a923b0d1987c4c`（197496 字节，本地实算一致，远端 HEAD 实查一致）。已读仓库 `AGENTS.md` 与 11 号纲领；本任务为工程验收，研究纲领不改变授权边界。本交付如实标注为工程/验收整理，不包装成产品进步。

## 交付物
1. A4正常版 `reports/yang-liao-ge-jiang-A4-NORMAL-model.zip`：197893 字节，40 文件（带顶层文件夹），SHA256 `d030dd706361e452150485d6f7d43ee2a03562159dd91c88167021a2e51933f6`。与基线工程 diff 仅新增 `A4-A5-TEST-GUIDE.md` 并更新 SHA256SUMS；GreyboxMain.ts SHA256 仍 `59155e94606fb35f922f698ee2141608906dbcaf3d5908f23c54c7104c108afe`，场景/物理/参数逐字未改。A5 物理补测直接用此包（同一 Level1RingIsland 场景），不另设 A5 包，避免版本混淆。
2. A4回退版 `reports/yang-liao-ge-jiang-A4-FALLBACK-load-fail.zip`：198411 字节，40 文件，SHA256 `86064c80ef1ee213bc7914de9669f72a6ff891966cbf78f5d9850e63c7c9399e`。与正常版 diff 仅两处：GreyboxMain.ts 第32行加载路径 `sheep/fluffy-sheep-runtime` 改为不存在的 `sheep/fluffy-sheep-runtime-MISSING-A4-TEST`（可控加载失败，触发 MODEL-LOAD-FAILED 回退分支），及其 SHA256SUMS 行。羊模型三件资源完整保留未删；场景 SHA256 仍 `1ee4f331df6ed62a28ffb92c69272975692d0d8c5353e6004885a7727046a32d`，物理根/碰撞体/移动跳跃参数未改，无动画控制器。
3. 指南 `reports/YLJ006-STAGE-A-A4-A5-TEST-GUIDE.md`（两包内同名副本一致）：零编程基础步骤、预期画面、Console 关键日志、失败判定、截图/日志要求；含 A5 Step1/Step2/Platform 顶面站立、贴墙一圈、回归确认。
4. 模板 `reports/YLJ006-STAGE-A-A4-A5-REPORT-TEMPLATE.md`。

## 校验结果（本地实算，E1）
- 两 ZIP 全新解压后 `sha256sum -c SHA256SUMS.txt` 均 39/39 OK（覆盖除 SHA256SUMS 自身外全部 39 文件，包内共 40 文件），退出码 0。
- 正常版 vs 基线工程 diff：仅新增指南 + SHA256SUMS 首行。回退版 vs 正常版 diff：仅上述一行路径 + SHA256SUMS 对应行。
- 未修改 YLJ-001、C11/C12、基线 ZIP、物理参数、场景布局；未启动阶段B；不要求用户编辑 TypeScript。

## 待实测（E3，未执行）
A4正常/回退画面与日志、A5 四项站立/贴墙，均须 Creator 3.8.6 编辑器预览实测后按模板判定；回退路径的 resources.load 错误回调行为亦待 E3 证实，若无 MODEL-LOAD-FAILED 按指南记失败并停。
