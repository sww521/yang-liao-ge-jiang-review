# 格式门核验：SUB_UUID_RE 对完整 ground-v4.glb.meta 全部子资源的兼容性

> 日期：2026-12-11
> 任务来源：ChatGPT 审核实施准备方案（提交 `dbab9d44`）后要求补充的
> 格式门核验。原因：`readAndValidateGlbMeta` 对**全部** subMetas
> 子项执行 UUID 格式校验，不只检查 gltf-scene。
> 输入：用户提供的完整 `ground-v4.glb.meta` 原文，夹具文件
> `ground-v4.glb.meta.fixture.json`（内容逐值一致，仅排版压缩）。
> 测试脚本 `format-gate-test.js`（Node 只读运行）。
> **本轮未改源码、未生成 ZIP、未操作 Creator、未执行扩展菜单、
> 未触碰任何工程文件。**

## 结论

**全部兼容。** 24 个子项的 uuid 全部符合
`^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}@[0-9a-f]+$`，
不符合 0 项。计划版格式门（仅 L481 一处换 `SUB_UUID_RE`）
在真实 `.meta` 上通过；原版在真实 `.meta` 上误判“无法判定”，
与核验报告的已知问题一致。无需修订正则或方案。

## 一、逐项核验结果（按 importer 汇总）

顶层：ver `2.3.13`，importer `gltf`，imported `true`，
主 uuid `e8630a52-fdd9-49e5-8a1a-e661776d4b9f`，`files: []`，
**无 `redirect` 字段**（此前未核实项就本资产而言已确认不存在；
识别规则本来就不依赖它）。

| importer | 子项数量 | 符合 SUB_UUID_RE | 不符合 |
|---|---|---|---|
| gltf-scene | 1 | 1 | 0 |
| gltf-mesh | 6 | 6 | 0 |
| gltf-material | 11 | 11 | 0 |
| gltf-embeded-image | 3 | 3 | 0 |
| texture | 3 | 3 | 0 |
| **合计** | **24** | **24** | **0** |

全部子项的 id 均为 5 位十六进制裸 ID（如 `f16a4`、`003df`、`22270`），
uuid 均为 `主 uuid + '@' + id`。逐项附带核对（24 项全过）：

- `key === id`（裸 ID，不带前导 `@`）——全部子项成立，
  不只 gltf-scene；
- `uuid === 主 uuid + '@' + id` 严格等式——全部成立；
- `imported === true`——全部成立。

子项清单（键 / importer / name）：

- gltf-scene：`f16a4` ground-v4.prefab
- gltf-mesh：`69262` DaisiesMesh、`8638c` DirtLayerMesh、
  `003df` GrassBladesMesh、`fef21` GrassCapMesh、
  `2582b` RockLayerMesh、`6be6c` SidePebblesMesh
- gltf-material：`22270` FlowerWhite、`2d848` FlowerYellow、
  `873a8` Dirt、`42352` GrassBlade、`5cf48` GrassDark、
  `1834a` Grass、`2c910` Rock、`81e92` RockDark、
  `57424` PebbleGrey、`00ce3` PebbleBeige、`6cae6` PebbleBrown
- gltf-embeded-image：`883c1` dirt-top-1024、
  `22445` grass-top-1024、`4784f` rock-bottom-1024
- texture：`3effa` UnnamedTexture-0、`221a5` UnnamedTexture-1、
  `0089c` UnnamedTexture-2

## 二、readAndValidateGlbMeta 格式门夹具测试

方法：从 v0.1.2 `main.js` 逐字提取 `readAndValidateGlbMeta`
函数源码求值，仅以夹具路径桩替代 `glbMetaDiskPath`；
两个变体对照——原版（`UUID_RE`）与计划版（仅一处替换为
`SUB_UUID_RE`，脚本断言替换恰好一处）。不是人工构造样例，
输入是完整真实 `.meta` 夹具。

原始输出要点（全文见测试脚本运行记录，退出码 0，ALL PASS）：

```
subMetas 子项总数: 24
gltf-embeded-image: 总数 3 符合 3 不符合 0
gltf-material: 总数 11 符合 11 不符合 0
gltf-mesh: 总数 6 符合 6 不符合 0
gltf-scene: 总数 1 符合 1 不符合 0
texture: 总数 3 符合 3 不符合 0
原版（UUID_RE）结果: {"ok":false,"indeterminate":true,
  "reason":"无法判定：GLB .meta 的 subMetas[22270] 没有合法字符串 uuid（结构与假设不符）"}
计划版（SUB_UUID_RE）结果: ok=true subCount=24 subKeys 数量=24
PASS 计划版主 uuid 不一致仍失败
resolvePrefabSubUuid 真实夹具结果:
  {"ok":true,"prefabSubUuid":"e8630a52-fdd9-49e5-8a1a-e661776d4b9f@f16a4"}
ALL PASS
```

判定：

1. 原版在真实 `.meta` 上于第一个子项即误判无法判定，
   复现核验报告指出的格式门问题（步骤 6 校验同样会中招）。
2. 计划版全部 24 项通过，`subCount=24`，`subKeys` 含 `f16a4`；
   主 uuid 不一致时仍失败关闭，身份校验未被放宽。
3. `resolvePrefabSubUuid` 草案在真实夹具上唯一命中 `f16a4`
   （mock-test-plan 用例 1 的真实数据版已实际执行通过；
   其余负向用例仍按计划在实施轮执行）。

## 三、边界与残余说明

- 本核验只证明格式门与识别逻辑对**本资产真实 `.meta`** 兼容；
  其他资产的 `.meta` 子项形式若不同，识别仍按六项条件
  失败关闭，不会误放行。
- `loadAny` 子 uuid 的实机结果、`scene:create-prefab` 生效性
  仍待 Windows 验收，本核验不改变其未验证状态。
- 夹具与脚本随本报告提交，可复现：`node format-gate-test.js`
  （脚本按相对路径读取同目录夹具与 v0.1.2 `main.js` 工作副本；
  在审查仓库中单独运行时需自备 `main.js` 路径，脚本内已注明）。
