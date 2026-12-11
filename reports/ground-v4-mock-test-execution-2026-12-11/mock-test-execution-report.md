# 任务B：完整 Mock 测试执行报告（隔离副本）

> 日期：2026-12-11
> 范围：用户批准提前在隔离副本执行全部 Mock 测试。
> 隔离目录：`hidden_files/mock-test-execution-2026-12-11/`，
> 候选代码在 `candidate/`（v0.1.2 源码副本 + 最终方案三处修改
> + 版本号 0.1.3）。**未改正式扩展源码与 v0.1.2 原包、未生成/发布
> ZIP、未操作 Creator、未执行菜单、未触碰任何工程文件、未推送。**
> 全部真实 UUID 打码；完整夹具未复制进本目录（只读引用原路径）。
> Mock 通过不等于 Creator 实机通过。

## 结果总览

| # | 测试 | 命令 | 退出码 | 通过/失败 |
|---|---|---|---|---|
| 1 | resolvePrefabSubUuid A1–A17（含子例与无回退断言） | `node test-resolve-mock.js` | 0 | **43 / 0** |
| 2 | 候选格式门 B1–B4、B6–B8（真实 24 项夹具） | `node test-format-gate-candidate.js` | 0 | **13 / 0** |
| 3 | v0.1.2 原有 67 项安全回归（候选副本，旧断言未改） | `node run-regression-candidate.js` | 1 | **54 / 13**（见根因分析） |
| 3b | 诊断对照：同上但假 .meta 更新为真实结构（断言未改） | `node run-regression-diagnostic.js` | 0 | **67 / 0** |
| 3c | 正式回归（夹具修订后，断言未改，见文末修订节） | `node run-regression-candidate.js` | 0 | **67 / 0** |
| 4a | node --check 候选 main.js / scene.js | `node --check candidate/main.js` | 0 / 0 | 通过 |
| 4b | Node 真实加载 + 导出方法齐全（无 stub） | `node test-load-check.js` | 0 | **4 / 0** |
| 5 | 静态检查无回退主 UUID 路径 | `grep -n glbUuid candidate/main.js` 等 | — | 无回退路径（清单见 §5） |

无法执行项：无。C5（ZIP 核对）不在本轮范围（禁止生成 ZIP）。

## 候选代码与原版 diff 摘要

`diff -u` 原版 main.js → candidate/main.js 恰好四处，与
final-code-diff.md 逐处一致：

1. L409 后新增 `SUB_UUID_RE` 一行；
2. L481 `UUID_RE.test` → `SUB_UUID_RE.test`；
3. `readAndValidateGlbMeta` 后新增 `resolvePrefabSubUuid`（29 行）；
4. 步骤 2.5 插入（16 行）+ 步骤 3 改传 `sub.prefabSubUuid`。

`package.json` 仅 version `0.1.2` → `0.1.3`；
`scene.js`、`layout-trial.json` 与 v0.1.2 逐字一致
（SHA-256 `1009123c…`、`0a8f326e…`）。

原源码未动证据（执行前后各核一次，一致）：

```
af9182a1246b828acc2b1beb87f4d0768d98f50efc7a0f75985ea309c5b2090c  原 main.js
1009123c922c0709227a0a595107260744f06cf72ae0dae751e0a3328ec4a1ff  原 scene.js
4ce858524df564afc2cb089b8d2e10601e8f83d09cbbdbc179ffa3d9ffbb3813  原 package.json
0a8f326e1da7c944fbb6c637f6ba807f5f2fa4be685bfa3d0d6f60f80d88b635  原 layout-trial.json
d2a5145c4b38bfaea1f8d27b189c710ba100790ec064ddbb1490d00a78fa2095  candidate/main.js
```

## 1. resolvePrefabSubUuid Mock（A1–A17）

方法：函数从候选 `candidate/main.js` 逐字提取求值
（1178 字符），不另写逻辑。A1 用真实完整 `.meta` 夹具
（只读引用）；A2 起用合成 uuid。每个失败用例另加无回退通用
断言（返回不携带主 uuid）。原始输出全文在
`raw-resolve-mock.txt`，要点：

```
已从候选 main.js 提取 resolvePrefabSubUuid（1178 字符）
PASS A1 真实完整 .meta 唯一命中 :: prefabSubUuid=e8630a52-…@f16a4
PASS A2 没有 gltf-scene 失败关闭 :: …有 0 个，须恰好 1 个…不回退 GLB 主 uuid
PASS A3 两个 gltf-scene 失败关闭 :: …有 2 个…
PASS A4 多候选其一损坏仍失败关闭（唯一性先判定）
PASS A5/A6/A7 imported false/字符串true/缺失 全部失败关闭
PASS A8a/b/c id 缺失/空/非字符串 全部失败关闭
PASS A9 key!==id 失败关闭
PASS A10a/b key或id带@前缀 全部失败关闭（不归一化）
PASS A11/A12/A13 子uuid不匹配/属另一资产/裸主uuid 全部失败关闭
PASS A14a/b name错误/缺失 全部失败关闭
PASS A15 subMetas为空失败关闭
PASS A16a/b 子项null/非对象 失败关闭不抛错
PASS A17a 步骤2.5区域无 glbUuid 加载/兜底（仅识别入参）
PASS A17b 步骤3 只传 sub.prefabSubUuid
通过 43 失败 0
```

（每项另有“无回退断言”PASS 行，见 raw 文件。）
注：首跑发现测试脚本自身 `noFallback` 少传参数致断言空转，
已修正脚本并重跑，上为修正后结果；候选代码未动。

## 2. 候选格式门（真实 24 项夹具）

方法：`UUID_RE`/`SUB_UUID_RE`/`readAndValidateGlbMeta`
从候选 main.js 逐字提取，仅 `glbMetaDiskPath` 以路径桩替代；
真实夹具只读引用，变体用合成数据。原始输出全文
`raw-format-gate.txt`：

```
已从候选 main.js 提取 UUID_RE / SUB_UUID_RE / readAndValidateGlbMeta
候选函数含 SUB_UUID_RE 校验行: true
按 importer: gltf-embeded-image 3/3, gltf-material 11/11, gltf-mesh 6/6, gltf-scene 1/1, texture 3/3
PASS B1 SUB_UUID_RE 接受真实 24 子项 :: 24/24
PASS B2a 拒绝裸主 uuid / B2b 拒绝 @f16a4 / B2c 拒绝非 hex 后缀 / B2d 拒绝空后缀
PASS B3a UUID_RE 接受裸主 uuid / B3b UUID_RE 拒绝带 @ 后缀
PASS B4 候选格式门真实夹具通过 :: ok=true subCount=24
PASS B6 主 uuid 不匹配失败关闭
PASS B7 子 uuid 裸 UUID 变体 indeterminate 失败关闭
PASS B8a .meta 缺失 / B8b 非 JSON / B8c subMetas 为空 全部 indeterminate
通过 13 失败 0
```

B5（原版误判对照）上一轮已执行，本次测候选代码不重复。

## 3. v0.1.2 原有 67 项安全回归（候选副本）

脚本：`/tmp/v012-sec-tests/run-tests-v012-sec.js` 复制为
`run-regression-candidate.js`，隔离适配仅 4 行
（MAIN_JS/SCENE_JS/LAYOUT_JSON 指向 candidate/、TESTROOT
指向隔离目录），`diff` 已核对，**旧断言一字未改**。

结果：**PASS 54 / FAIL 13，退出码 1**。原始输出全文
`raw-regression.txt`。13 项失败全部同根因：

```
FAIL: T4-1 … error:"Prefab 子资源识别失败：无法判定：GLB .meta 的
  subMetas[@abc12] 没有合法字符串 uuid（结构与假设不符）"
FAIL: T4-2/T4-4/T4-5/T4-6（同上，流程在步骤2.5 失败关闭，未达清理门）
FAIL: T5a-1/T5a-4/T5b-1/T5b-3/T5c-1/T5d-1/T5d-2/T5d-3
  （同上，未达组装/回退/写标记阶段）
```

根因：回归脚本的假 `.meta` 是旧假设结构
`subMetas: {'@abc12': {uuid: 裸 MESH_UUID}}`——子 uuid 裸形式、
无 gltf-scene 子项、无 id/imported/name。候选代码按设计在
步骤 2.5 失败关闭，T4/T5 断言的后续阶段根本未到达。
这不是未触碰逻辑的回归：T2/T3/T7/T8（含菜单②安全门 20 项）
全部通过。

诊断对照（3b，非正式回归结果）：复制脚本仅把假 `.meta`
更新为真实结构（gltf-mesh 子项 `@abc12` 形式 +
gltf-scene 子项，断言一字未改），候选代码
**PASS 67 / FAIL 0，退出码 0**（`raw-regression-diagnostic.txt`）。
证明 13 项失败 solely 来自假夹具过时假设。

结论与建议：正式回归结果如实记 54/13；实施轮须把回归假
`.meta` 更新为真实结构（夹具修订，断言不变）后复跑，
预期 67/67；该夹具修订应随实施方案一并报 ChatGPT 审核，
不在本轮擅自改正式测试集。

## 4. node --check 与真实加载

```
$ node --check candidate/main.js   → 退出码 0（无输出）
$ node --check candidate/scene.js  → 退出码 0（无输出）
$ node test-load-check.js          → 退出码 0
PASS exports.methods.trialRun 是函数
PASS exports.methods.disassembleRun 是函数
PASS exports.methods.confirmTrial 是函数
PASS exports.methods.resetAll 是函数
exports 键: methods,load,unload
methods 键: trialRun,disassembleRun,confirmTrial,resetAll
通过 4 失败 0
```

main.js 顶层只 require fs/path，Editor 仅函数体内引用，
**未 stub 任何全局**，真实 require 成功。

## 5. 静态检查：无回退主 UUID 路径

`grep -n glbUuid candidate/main.js` 全部 19 处，逐处判定：

| 行 | 用途 | 判定 |
|---|---|---|
| 442/469/470 | readAndValidateGlbMeta 主 uuid 身份核对 | 保留（身份校验） |
| 491/511/512 | resolvePrefabSubUuid 严格等式锚点 | 保留（识别条件⑤） |
| 576/612/618/627/633/660/662 | verifyPrefabFile 六项校验/mesh base 核对 | 保留（校验） |
| 705/706/707 | 取 glbUuid、记录 steps、日志 | 保留（身份锚点） |
| 712/808 | verifyPrefabFileSafe 调用 | 保留（校验） |
| 728/734 | 步骤2.5 识别入参 | 保留（识别，非加载） |

加载路径：`callScene('createModelNode', …)` 全文件仅一处
（L747），参数为 `sub.prefabSubUuid`；`loadAny` 仅在
scene.js L42 以传入 uuid 加载（候选未改 scene.js）。
失败分支（步骤2.5 两处 return、识别 fail()）均直接返回错误，
不存在以主 uuid 重试或兜底的分支。**无回退路径，确认。**

## 边界遵守声明

只在隔离目录工作；原源码 SHA 执行前后一致；未生成 ZIP；
未操作 Creator/菜单；未触碰正式工程与任何工程文件；
报告与原始输出无完整真实 UUID（已全目录扫描确认）；
完整夹具未复制进本目录。测试脚本与原始输出留在本目录：
`test-resolve-mock.js`、`test-format-gate-candidate.js`、
`test-load-check.js`、`run-regression-candidate.js`、
`run-regression-diagnostic.js`、`raw-*.txt`。

## 修订节（2026-12-11）：回归夹具正式修订与正式回归重跑

按用户指令，只修改隔离目录 `run-regression-candidate.js` 的测试
夹具一行（L45 假 `.meta` 构造），不改候选 `main.js`/`scene.js`，
67 项断言一字未改（diff 证明：与修订前脚本仅 L45 一行不同）。

夹具变化：旧假 `.meta` 为
`{ uuid: GLB_UUID, subMetas: { '@abc12': { uuid: MESH_UUID } } }`
（键带 `@`、子 uuid 裸形式、无 importer/id/name/imported）；
更新为真实 Creator 导入结构：`gltf-mesh` 子项（键/id `abc12`、
uuid 为主 uuid + `@abc12`、name `Mesh.mesh`、imported true）+
`gltf-scene` 子项（键/id `f16a4`、uuid 为主 uuid + `@f16a4`、
name `ground-v4.prefab`、imported true）。合成 UUID 不变，
不含真实 UUID。

三组结果明确区分：

| 组别 | 脚本/夹具 | 命令 | 退出码 | 结果 | 原始输出 |
|---|---|---|---|---|---|
| 原始失败结果 | 修订前脚本 + 旧假夹具 | `node run-regression-candidate.js` | 1 | PASS 54 / FAIL 13 | `raw-regression.txt`（保留未覆盖，SHA-256 `cb43e581…`） |
| 诊断对照结果 | 诊断脚本 + 真实结构假夹具 | `node run-regression-diagnostic.js` | 0 | PASS 67 / FAIL 0 | `raw-regression-diagnostic.txt` |
| 修正夹具后正式回归 | 修订后正式脚本 + 真实结构假夹具 | `node run-regression-candidate.js` | 0 | **PASS 67 / FAIL 0** | `raw-regression-fixed.txt`（SHA-256 `0311ac25…`） |

13 项原失败确实进入各自预期后续阶段（非跳过/放宽/屏蔽）：
原 FAIL 为 T4-1、T4-2、T4-4、T4-5、T4-6（临时节点清理
成功/失败两路）、T5a-1、T5a-4（组装抛错统一回退）、
T5b-1、T5b-3（实例数不符回退）、T5c-1（回退失败可能残留）、
T5d-1、T5d-2、T5d-3（全流程成功写 trial-pending.json、
输出“试跑全流程通过”、removeAssembly 恰好 1 次）；
正式回归中 13 项逐项 PASS，断言内容与阶段专属证据
（cleanup.ok、removeAssembly 调用、日志文案、标记文件）
均实际命中，证明流程越过步骤 2.5 进入清理/组装/回退/
全流程阶段。原失败错误原文为步骤 2.5 识别失败
（旧假夹具子项无合法字符串 uuid），与根因分析一致。

候选实现未改证据：候选 `main.js` SHA-256 修订前后均为
`d2a5145c4b38bfaea1f8d27b189c710ba100790ec064ddbb1490d00a78fa2095`，
`scene.js` 为 `1009123c…`（与 v0.1.2 逐字一致）；
正式源码 `main.js` 仍为 `af9182a1…`。
修订后脚本 SHA-256 `256f47c2…`（修订前 `c896386e…`）。

边界：只改隔离目录测试夹具；未改扩展正式源码或候选实现；
未生成/发布 ZIP；未操作 Creator/菜单；未重新导入 GLB；
未修改 `.meta`/Library/Prefab/场景；未触碰正式工程；
未执行公开 UUID 清理、未删远端文件、未重写历史、未强推。
Mock 通过不等于 Creator 实机成功。
