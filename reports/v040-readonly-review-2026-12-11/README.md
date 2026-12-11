# 正式扩展 v0.4.0 只读审查与实施准备（总览）

- 日期：2026-12-11；性质：**只读调查 + 文档**。未访问正式工程，未修改任何
工程/场景/Prefab/GLB/meta/Library，未安装扩展，未执行组装，未建包发布。
- 前提：v0.1.3 单资产试跑已验收完成（ground-v4 Prefab 生成、6 实例摆放、
6 个 MeshRenderer 引用人工核对、回退演练无残留、菜单③写入
trial-passed.json、测试工程路径校验通过）。
- **边界声明：ground-v4 单资产试跑通过 ≠ 正式第一关场景组装通过 ≠
碰撞和玩法验收通过。** 本报告全部结论为静态代码分析与文档核对，
不是 Creator 3.8.6 实机验证；凡标「待实机验证」者不得写成已通过。

## 结论先行

**v0.4.0 现在不能直接安装跑批量。** 代码骨架完整（29 资产分 4 批、
88 实例分层组装、门控标记、失败即停、回退拆除都有真实代码），但有
三处与已验收的 v0.1.3 脱节的硬伤，任一都会让批量重演失败：

1. **缺子 UUID 修复（阻断）**：v0.4.0 `main.js` 步骤 3 仍把 GLB 主 UUID
传给 `createModelNode`（L814 附近 `callScene('createModelNode',
[glbUuid, name])`），没有 v0.1.3 的 `SUB_UUID_RE` /
`resolvePrefabSubUuid` / 步骤 2.5。v0.1.2 实机已证明主 UUID
`loadAny` 必失败（`download failed: import://…json status:0`）。
批量第 1 批第一个资产就会卡在这里。
2. **格式门未修（阻断）**：v0.4.0 只有裸 UUID 正则 `UUID_RE`（L529），
`readAndValidateGlbMeta`（L561 起）用它校验全部子资源 UUID；
真实 `.meta` 子 UUID 带 `@<子 id>` 后缀，必然误判「无法判定」。
即使 Prefab 已存在（如 ground-v4），步骤 2 的存在校验也会因此
失败并报错停下——v0.4.0 连已建好的 ground-v4 都过不了自己的校验。
3. **安全修订未回灌（阻断）**：试验包 v0.1.2 的两处安全修订——
scene.js `removeAssembly` 独立场景名检查、`removeNode` 删除后
复查——v0.4.0 的 scene.js 都没有；主进程 `disassembleRun`
（L1145 起）也无 ping 场景名检查。在游戏场景误点菜单⑦，
会直接尝试删除同名组装根节点，无场景门拦截。

另有实施前置缺口：21 件新 GLB 尚未拷入测试工程（工程内只有已有
8 件），批量第 2–4 批会因找不到 GLB 停下；线 D 回退契约 B1–B10
未实现；运行时接线（71 个新实例）未实施；M1/M2/M3 性能实测未做。

**建议路径**：先把 v0.1.3 的三处修复（子 UUID 识别、格式门、
scene 安全门）回灌 v0.4.0 出 v0.4.1 隔离构建 + Mock 回归，
经 ChatGPT 审核、用户单独授权后再分阶段实机：单批验证 → 四批
Prefab → 预览组装 88 实例 → 运行时接线 → 性能实测。详见
`implementation-plan.md`。本轮不实施任何一步。

## 文档清单

| 文件 | 内容 |
|---|---|
| `README.md` | 本总览：结论、阻断项、检查范围 |
| `v040-code-review.md` | v0.4.0 现状、仓库存在情况、与 v0.1.3 差异、七项功能逐项代码核对 |
| `level1-dependency-analysis.md` | 第一关场景依赖、ground-v4 空间关系、碰撞/相机/灯光、Bug1/2/3 风险 |
| `implementation-plan.md` | 资产清单、节点结构、布局依据、风险、分阶段步骤/回退/验收、实机验证、性能计划 |

## 本轮检查过的材料（只读）

- 正式扩展：`hidden_files/level1-scene-landing-2026-12-11/line-b/extension/ylgj-prefab-auto/`
（main.js 1272 行、scene.js 256 行、package.json、layout.json 88 实例）
及同目录 README-windows.md、checklist.md；设计文档
`line-b/auto-assembly-design-2026-12-11.md`、未验证清单
`line-b/unverified-list-2026-12-11.md`、运行时接线提案
`line-b/runtime-wiring/`。
- 试验包 v0.1.3 构建副本：`hidden_files/v013-build-2026-12-11/ylgj-scene-trial/`
（main.js 1153 行、scene.js 261 行、package.json、layout-trial.json）。
- 布局 v2：`line-a/scene/level1-layout-v2-corrected.json`（95 实例）；
资产映射 `line-c/line-c-asset-prefab-mapping.md`；
回退契约 `line-d/level1-scene-rollback-plan-2026-12-11.md`（B1–B10）；
Windows 说明 `line-e/`。
- 审查仓库本地副本 `review-repo/reports/level1-scene-landing-2026-12-11/`
（与原件逐文件比对，扩展 main.js 一致）。
- Linux 测试工程源码只读：`first-level.ts`、`LevelView.ts`、
`primitive-factory.ts`、`scene3d-layout.ts`、`CameraRig.ts`、
`GameBootstrap.ts`、`GameFlow.ts`（行数核对）；
`assets/resources/level1/` 目录名清单（8 个 GLB）。
- 未读：正式工程（零访问）、旧版 v1 工程、Windows 本地工程、
任何 `.meta`/`.scene`/`.prefab` 文件内容。

## 事实分级口径

- 代码原文/文件清单直接证明，或 v0.1.3 实机验收已证明。
- 由代码逻辑推导，未在 Creator 实机跑过。
- 必须 Windows Creator 3.8.6 实测才能定论。
