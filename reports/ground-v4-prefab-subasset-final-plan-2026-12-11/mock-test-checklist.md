# 完整 Mock 测试清单

> 定位：Node 环境分支逻辑测试。**Mock 通过不等于 Creator 实机通过。**
> 已执行项标注结果；未执行项在实施轮打包前全部执行，
> 任一失败先修代码或修测试并说明原因，不带病打包。
> 测试脚本与原始输出随实施交付留存。完整 `.meta` 夹具只留本地，
> 不进公开仓库；公开材料只保留统计、结果与打码 UUID。

## A. resolvePrefabSubUuid 识别用例

基线：合法子项键/id `f16a4`、importer `gltf-scene`、
imported `true`、uuid 为主 uuid + `@f16a4`、name `ground-v4.prefab`。
全部失败用例另加通用断言：返回中无 `prefabSubUuid`，
或其值不等于主 uuid（无回退路径）。

| # | 用例 | 预期 | 状态 |
|---|---|---|---|
| A1 | 真实完整 `.meta`（24 子项，唯一 gltf-scene） | `ok:true`，唯一命中 `f16a4` | **已执行通过**（2026-12-11 真实夹具） |
| A2 | 没有 gltf-scene（只有 mesh/material 等） | `ok:false`，reason 含“有 0 个”与“不回退” | 待实施轮执行 |
| A3 | 两个 gltf-scene（均自洽） | `ok:false`，reason 含“有 2 个” | 待执行 |
| A4 | 两个 gltf-scene 且其一字段损坏 | `ok:false`（唯一性先判定） | 待执行 |
| A5 | `imported === false` | `ok:false` | 待执行 |
| A6 | `imported` 为字符串 `'true'` | `ok:false`（严格等式） | 待执行 |
| A7 | `imported` 缺失 | `ok:false` | 待执行 |
| A8 | id 缺失 / 空字符串 / 非字符串（3 子例） | 全部 `ok:false` | 待执行 |
| A9 | `key !== sub.id`（其余自洽） | `ok:false`，reason 含“不一致” | 待执行 |
| A10 | 键带 `@` 前缀 / id 带 `@` 前缀（2 子例） | 全部 `ok:false`（不归一化） | 待执行 |
| A11 | 子 uuid 的 id 段不匹配 | `ok:false`，reason 含“uuid 不是” | 待执行 |
| A12 | 子 uuid 属另一资产（主 uuid 段不同） | `ok:false` | 待执行 |
| A13 | 子 uuid 为裸主 uuid | `ok:false` | 待执行 |
| A14 | name 不匹配 / name 缺失（2 子例） | 全部 `ok:false` | 待执行 |
| A15 | subMetas 为空对象 | `ok:false`，reason 含“有 0 个” | 待执行 |
| A16 | 子项为 null / 非对象 | `ok:false`，不抛错 | 待执行 |
| A17 | 无回退主 UUID 路径：A2–A16 通用断言 + 源码静态检查（识别函数与步骤 2.5/3 无把主 uuid 作加载参数或失败兜底的分支） | 无回退分支 | 待执行（静态检查部分随代码审查） |

## B. 格式门与 readAndValidateGlbMeta 用例

| # | 用例 | 预期 | 状态 |
|---|---|---|---|
| B1 | `SUB_UUID_RE` 接受真实 24 子项 uuid | 24/24 通过 | **已执行通过**（真实夹具逐项） |
| B2 | `SUB_UUID_RE` 拒绝裸主 uuid、拒绝 `@f16a4`、拒绝非 hex 后缀 | 全部拒绝 | 待执行 |
| B3 | `UUID_RE` 行为不变（接受裸主 uuid、拒绝带 `@` 后缀） | 与基线一致 | 待执行 |
| B4 | 计划版 `readAndValidateGlbMeta` + 真实完整夹具 | `ok:true, subCount=24`，subKeys 含 `f16a4` | **已执行通过** |
| B5 | 原版 `readAndValidateGlbMeta` + 真实完整夹具 | 误判无法判定（复现已知问题） | **已执行**（结果符合预期） |
| B6 | 计划版 + 主 uuid 不匹配（传入错误 glbUuid） | `ok:false` 失败关闭 | **已执行通过** |
| B7 | 计划版 + 子 uuid 改裸 UUID 的变体夹具 | `indeterminate:true` 失败关闭 | 待执行 |
| B8 | 计划版 + `.meta` 缺失 / 非 JSON / subMetas 为空（3 子例） | 全部 indeterminate 失败关闭 | 待执行 |

## C. 回归与加载用例

| # | 用例 | 预期 | 状态 |
|---|---|---|---|
| C1 | 原有 67 项 Mock 断言全量回归（v0.1.2 安全修订测试集，旧断言一字不改） | 全部通过 | 待实施轮执行 |
| C2 | Node 真实加载修改后 `main.js`，导出方法齐全（trialRun / disassembleRun / confirmTrial / resetAll） | 加载成功、4 方法齐全 | 待执行 |
| C3 | `node --check` 修改后 `main.js` | 语法通过（仅语法，不作加载证据） | 待执行 |
| C4 | `scene.js` / `layout-trial.json` 与 v0.1.2 逐字一致（SHA-256 比对） | 一致，证明零触碰 | 待执行（打包时核对） |
| C5 | ZIP 解压逐文件 SHA-256 与清单一致、恰好 4 文件、`unzip -t` 通过 | 全部一致 | 待执行（打包时核对） |

## 判定标准

- A/B/C 全部通过才允许交付 v0.1.3 进入实机验收；
  已执行项（A1、B1、B4、B5、B6）结果已记录，
  实施轮须在最终代码上复跑确认，不沿用草案结果冒充终版结果。
- 再次强调：以上全部是 Node Mock，只证明分支逻辑；
  Creator 3.8.6 实机行为以验收证据为准。
