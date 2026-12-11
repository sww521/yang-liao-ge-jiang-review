# ground-v4 Prefab 子资源最小修复 · 实施准备方案

> 日期：2026-12-11
> 依据：最终核验报告提交 `18758aacc736d0901a2c54c1ce3d9e784103ab10`
> （`reports/ground-v4-prefab-subasset-verification-2026-12-11.md`），
> ChatGPT 最终审核通过；总体修复方向已通过，**实施尚未授权**。
> 本目录是实施准备材料：方案、代码差异、测试设计、风险与回退、
> 实机验收清单。**本轮没有修改任何源码，没有生成或发布 ZIP，
> 没有操作 Creator，没有执行扩展菜单，没有触碰任何工程文件。**

## 结论先说

- 修复只改试验扩展 `ylgj-scene-trial` 的 `main.js` 三处
  （新增 `SUB_UUID_RE`、子 uuid 校验改用新正则、
  新增 `resolvePrefabSubUuid()` 并在步骤 2.5 调用、步骤 3 改传子 uuid），
  `scene.js` 零改动，`layout-trial.json` 零改动，
  `package.json` 只升版本号。
- 独立新版本 **v0.1.3**，独立 ZIP
  `ylgj-trial-run-ground-v4-2026-12-11-v013.zip`，
  不覆盖、不修改 v0.1.2 原包（安全修订版 ZIP 与 Release 原样保留）。
- 识别六项条件全部满足才放行；不存在、字段缺失、条件不符、
  多个候选，一律失败关闭；**任何路径都不回退 GLB 主 uuid**。
- Mock 测试只验识别分支逻辑；`loadAny` 子 uuid 在用户
  Creator 3.8.6 环境能否成功，必须 Windows 实机验收，
  Mock 通过不等于实机通过。

## 依据事实（已核实，不再重议）

- `.meta` 完整原文已由用户提供、ChatGPT 核对：
  `subMetas` 键 `f16a4`、`sub.id` `f16a4`（均为裸 ID，不带前导 `@`），
  `sub.uuid` = 主 UUID + `@f16a4`，importer `gltf-scene`，
  名称 `ground-v4.prefab`，imported `true`，Prefab 子资源唯一。
- 必须 `key === sub.id` 字面严格比较，不做归一化；
  `sub.uuid` 必须严格等于 `glbUuid + '@' + sub.id`。
- v0.1.2 试跑失败点：`main.js` L701 把 GLB 主 uuid 传给
  `createModelNode`，`scene.js` L42 `loadAny({uuid: 主 uuid})`
  请求不存在的主导入 JSON 而失败；步骤 4 从未到达。
- `readAndValidateGlbMeta` 的 `UUID_RE`（L409）不接受
  `@<子 id>` 后缀，真实 `.meta` 下通用校验会误判“无法判定”，
  必须与加载修复一并改（格式门，见 code-diff-review.md）。

## 本目录文件

| 文件 | 内容 |
|---|---|
| `README.md` | 总体方案、边界和结论（本文件） |
| `code-diff-review.md` | 逐处代码修改方案与完整代码差异、安全逐项检查 |
| `mock-test-plan.md` | `resolvePrefabSubUuid()` Mock 测试用例与预期结果 |
| `risk-and-rollback.md` | 独立修复包设计、风险、隔离与回退、失败不污染保证 |
| `acceptance-checklist.md` | Windows Creator 3.8.6 实机验收清单 |
| `format-gate-verification.md` | 格式门核验：SUB_UUID_RE 对完整 `.meta` 全部 24 子项兼容（2026-12-11 补充） |
| `ground-v4.glb.meta.fixture.json` | 完整 `.meta` 原文夹具（内容逐值一致） |
| `format-gate-test.js` | 格式门夹具测试脚本（Node 只读运行，ALL PASS） |

## 边界（本轮与实施轮通用）

- 不修改 GLB、`.meta`、Library、Prefab、场景；不重新导入 GLB；
  不触碰正式工程（含只读）；不修改路径白名单。
- 不覆盖 v0.1.2 原包；新包独立版本、独立文件名、独立 SHA-256。
- 实施（改源码、建 ZIP、发布、安装试跑）须 ChatGPT 审核本方案通过
  加用户明确批准后才可进行；本方案本身不构成实施授权。
- 验收标准不变：只有 Creator 3.8.6 真实环境完成 Prefab 创建、
  场景显示、保存、关闭重开验证，才能报告试跑通过。

## 实施顺序（获批后执行，本轮不执行）

1. 按 code-diff-review.md 修改 `main.js`（三处）与
   `package.json` 版本号；`scene.js`、`layout-trial.json` 不动。
2. Node 加载验证（真实加载、导出方法齐全）+ Mock 测试
   （mock-test-plan.md 全部用例 + 原有 67 项断言回归）。
3. 打包 v0.1.3 ZIP，逐文件 SHA-256 清单，解压复核。
4. 交付 ZIP 与操作说明；用户 Windows 安装（保留 v0.1.2 备份）、
   按 acceptance-checklist.md 验收并回传证据。
5. ChatGPT 审核实机证据后，再决定批量组装等后续阶段。
