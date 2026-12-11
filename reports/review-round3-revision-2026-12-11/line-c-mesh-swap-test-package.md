# 线 C：Mesh 替换测试准备包（第三轮复审，2026-12-11）

- 日期：2026-12-11
- 线别：线 C（表情网格切换路径 A 的最小可行性验证——测试准备包）
- 性质：**只准备测试包，不执行 Windows 操作，不修改任何工程与模型**。
- 执行门：本包全部内容须 ChatGPT 审核同意后，才由用户在 Windows 上执行。
本轮严禁新增公开仓库推送（撰写时状态）；本包与本章节均未推送（撰写时状态；09:33 用户令推送后已推送：章节与包内 5 个文本文件在提交 af180802，供体 GLB 在 Release mesh-swap-test-package-2026-12-11 附件）。

- **更正（2026-12-11 09:33 用户令推送后）**：本文件撰写时（2026-12-11 约 09:18–09:29）“本轮严禁新增公开仓库推送 / 本包与本章节均未推送 / 未推送任何仓库内容 / 本轮零推送”的陈述在撰写时为真。用户于 2026-12-11 09:33 明确令“推到仓库包括报告后发我链接”，该明确指令覆盖了当时的推送暂停；推送执行于 09:33–09:48。本章节与测试包 5 个文本文件（`TestMeshSwap.ts`、`export-mouth-donor.py`、`package-manifest.md`、`red-test-material-guide.md`、`windows-operation-steps.md`）已进入公开仓库提交 `af1808026c28396f607bd12ed389258ff6fcf5e6`（提交信息“第三轮复审执行报告及全部交付物（供 ChatGPT 统一审核）”），审查仓库内位置 `reports/line-c-mesh-swap-test-package.md` 与 `reports/mesh-swap-test-package-2026-12-11/`，GitHub API 核实远程 Blob SHA 与本地一致；供体 GLB `mouth-donor-v2.1.glb`（22,416 B，SHA-256 `283b40f8fccc13400f26116c45900d7e47860bbb59e8a0a05bb478658c6e89cb`）已进入公开 Release `mesh-swap-test-package-2026-12-11`（GitHub API 核实附件名与大小一致，发布页显示 SHA 与要求一致）。本文件凡“未推送 / 零推送”类陈述，一律理解为撰写时状态，不再表示最终状态。本更正不改变测试包任何内容与验证结论；测试包仍未经 Creator 实测，执行仍须 ChatGPT 审核同意后由用户在 Windows 上做，执行前仍须先过 P1b 版本门。

- **本次修订补充（协调员汇入，2026-12-11）**：本章 §3（测试脚本）、§5（验收标准）、§8（阻塞项）所涉脚本与步骤以修订版为准——TestMeshSwap.ts 修订版 370 行（SHA `1c3f1490…`）、windows-operation-steps.md 修订版 161 行（SHA `cff9e170…`），原件（272 行 / 132 行）已废止；汇总报告 §3.4/§3.6/§3.7 已按修订版重写（见修订后的汇总报告）。

- 目标工作区：`~/workspace/goals/yang-liao-ge-jiang-mini-game/`
- 测试包目录：`hidden_files/mesh-swap-test-package-2026-12-11/`
- 上轮依据：线 C 最小验证方案 `hidden_files/chatgpt-review-followup-2026-12-11/line-c-mesh-swap-verification-plan.md`
  （246 行，SHA-256 `e862056d…`）；上轮汇总报告 `review-repo/reports/level1-chatgpt-review-followup-2026-12-11.md`
  （287 行，SHA `2defb403…`）。本章节先回读上轮方案原件后动手，未凭摘要重构。

## 0. 一页摘要

本轮把上轮线 C 方案（只写方案）推进为**可直接拿去 Windows 执行的测试包**，共 6 个文件：

1. **供体 GLB `mouth-donor-v2.1.glb`**（已验证）：只含 V2.1 嘴网格 `SmileCurveV21` 的独立小 GLB，
   22,416 B，SHA-256 `283b40f8fccc13400f26116c45900d7e47860bbb59e8a0a05bb478658c6e89cb`。
   与 V2.1 源嘴逐值对照：POSITION / NORMAL 最大差值均为 **0.0**（1,188 个分量全部精确相等），
   JOINTS_0 / WEIGHTS_0 / 三角面索引 / 逆绑定矩阵全部逐值相同；含完整 9 骨骼蒙皮，396 顶点、260 tris。
2. **测试脚本 `TestMeshSwap.ts`**（272 行，未验证——须 Windows Creator 编译与 T0 验证）：
   覆盖 T0 自赋值冒烟、T1 供体替换、T2 红材质 + 六剪辑自动循环；8 项 Creator API 假设逐处标注“待 T0 验证”。
   本机只做了桩声明语法层检查（tsc 5.6.3，exit 0），**不是 Creator 编译通过**。
3. **红色测试材质准备说明**（未验证）：Linux 端无法创建 Creator 材质文件，只给完整新建步骤；
   材质文件本身须 Windows 端按步骤创建（`TestRed_Mouth`，builtin-unlit，纯红 255,0,0）。
4. **Windows 完整操作步骤**（未验证）：从备份、SHA 核对、放文件、新建隔离测试场景，到 T0/T1/T2/T3 执行与收尾回退，
   一步不缺；含 24 格验收表与执行记录要求。
5. **导出脚本 `export-mouth-donor.py`**（过程复现用）与 **清单 `package-manifest.md`**（全部文件 SHA）。

**核心结论（5 行）：**

1. 供体 GLB 几何与 V2.1 源嘴逐值相同（最大差 0.0），蒙皮完整保留——T1 的“等几何对照”前提成立（已验证）。
2. 蒙皮处理方式已写清：供体保留完整 9 骨骼骨架，嘴 100% 绑 Head；换上后是否跟随 Head 是 T1 要判定的假设，不是结论（待验证）。
3. 测试脚本已写好、用户不用自己编程；但 8 项 API 假设全部待 T0 验证，本机无 Creator，无法提前证实（待验证）。
4. **阻塞项**：本地测试工程副本里只有 V2.0 羊（SHA `96e75c59…`），没有 V2.1；Windows 执行前必须先过 P1b 版本门，若测试工程里的羊仍是 V2.0 则停下（待确认）。
5. 本轮未执行任何 Windows 操作、未推送任何仓库内容（撰写时状态；09:33 用户令推送后已推送）；测试包未经 Creator 实测，一切编辑器行为结论均为未验证。

## 1. 证据分级与文件清单

### 1.1 分级

| 级别 | 含义 | 本章节中的来源 |
|---|---|---|
| 已验证 | 本轮实测（命令输出、SHA、逐值比对） | §2 供体导出与对照；V2.1 源文件导出前后 SHA 复核 |
| 静态推断 | 从已验证事实推出的合理推论，未经 Creator 实测 | §2.5 蒙皮假设；§3 API 假设清单（已逐处标“待 T0 验证”） |
| 待验证 | 只有 Windows Creator 实测能回答 | §6 清单 |
| 待决策 | 须 ChatGPT / 用户裁决 | §6 清单 |

### 1.2 测试包文件（全部 SHA-256，来源：本轮 `sha256sum` 实测）

| 文件 | 大小（字节） | 行数 | SHA-256 |
|---|---|---|---|
| `mouth-donor-v2.1.glb` | 22,416 | — | `283b40f8fccc13400f26116c45900d7e47860bbb59e8a0a05bb478658c6e89cb` |
| `TestMeshSwap.ts` | 15,317 | 272 | `8583b7c95e19d6fa6f6c6a56d16ab180e56700e1b1931b7434f70a0cfb703212` |
| `red-test-material-guide.md` | 4,711 | 57 | `24111230a33181e9ced73ae7a09d369abacadb65973023a03985a44881a01b37` |
| `windows-operation-steps.md` | 14,671 | 132 | `4cdad6c946338de2213caf3906663071df2113c4433f2b0177c6d50c071ac07c` |
| `export-mouth-donor.py` | 2,317 | 53 | `cbf01b85c7d4eedb6a36bc9774bc901ccb024888bef543a8a8615ac9a4dbb387` |
| `package-manifest.md` | 2,654 | — | `eca87fd43cda7e9fadea0427cc4532f27b5ba9d511c20aaa35a5332c52104731` |

### 1.3 源文件（不在包内，只读；导出前后各取一次 SHA，均未变）

| 文件 | 大小（字节） | SHA-256 |
|---|---|---|
| V2.1 GLB `hidden_files/v21-prototype-2026-12-11/sheep-v21/fluffy-sheep-v2.1.glb` | 427,236 | `01fbb4ea8285692b08cd36f2b807d72aacb1180bddd4446e5ed759d69174738f` |
| V2.1 `.blend` `hidden_files/v21-prototype-2026-12-11/sheep-v21/fluffy-sheep-v2.1.blend` | 1,354,000 | `e976ab396a485eb6a5ed7624918355672fcfaf642346d203645bc64c0200878a` |
| V2.0 GLB `~/workspace/films/yang-liao-ge-jiang/fluffy-sheep-v2/fluffy-sheep-v2.glb`（仅版本对照） | 415,784 | `96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d` |

### 1.4 工具版本（已验证）

- Blender 官方 4.0.2，`blender -b --version` 输出构建哈希 `9be62e85b727`（与任务书一致）。
- TypeScript 编译器 5.6.3（取自测试工程 `node_modules/typescript/bin/tsc`，只运行二进制，未修改测试工程）。

## 2. 供体 GLB 导出过程与对照结果

### 2.1 导出方式（实际采用的）

- **来源**：V2.1 `.blend` 的**工作副本**（`/tmp/mouth-donor-work.blend`），原件全程只读未动。
  未采用“导入 V2.1 GLB 再导出”的路线，因为 `.blend` 是 V2.1 的制作源，网格数据与骨架关系最完整。
- **操作**（见包内 `export-mouth-donor.py`，Blender 4.0.2 headless）：
  1. 打开工作副本，确认场景对象：29 个网格对象 + 1 个骨架 `SheepArmature` + 1 个空对象 `FluffySheep`。
  2. 只保留 `Mouth` 对象（网格 `SmileCurveV21`）与 `SheepArmature`，删除其余 28 个网格对象与空对象。
  3. 导出为 `mouth-donor-v2.1.glb`。
- **导出设置**：与 V2.1 导出一致（检查报告 §12）：`export_format='GLB'`、`export_yup=True`、`export_apply=False`、
  `export_skins=True`、`export_morph=False`、`export_cameras=False`、`export_lights=False`；
  **唯一偏差：`export_animations=False`**（V2.1 导出时为 `True`）。
  偏差理由：供体不需要动画剪辑；带 6 个动作导出会多 6 个无用动作资产，可能被误认为测试资产；
  该偏差不影响蒙皮导出（已验证：导出结果含完整 skin，见 §2.2）。
- **导出日志中的一条警告（已记录，未掩盖）**：导出器打印 `WARNING: Armature must be the parent of skinned mesh`。
  原因：`Mouth` 对象在 `.blend` 里没有把骨架设为父对象（只有 Armature 修改器指向骨架；V2.1 制作时同样结构）。
  该警告**未导致蒙皮丢失**——导出后的供体 GLB 经 JSON 解析确认含完整 skin（§2.2），
  且重导入 Blender 后 Mouth 仍带 Armature 修改器（§2.3）。警告本身记入执行记录，供 T1 失败排查时参考。

### 2.2 供体 GLB 结构（已验证：只读 JSON 解析）

- 网格：仅 1 个，`SmileCurveV21`，1 个 primitive，材质 `DarkHoof`（与源嘴一致）。
- 节点：11 个——9 根骨骼节点（Root、Body、Head、Ear_L、Ear_R、Leg_FL、Leg_FR、Leg_BL、Leg_BR）
  + 骨架节点 `SheepArmature` + 网格节点 `Mouth`（`mesh=0`，`skin=0`，无 TRS，即单位变换，与源嘴节点一致）。
- 蒙皮：1 个 skin，名 `SheepArmature`，9 个关节，关节顺序与 V2.1 源 skin **完全一致**
  （`[Root, Body, Head, Ear_L, Ear_R, Leg_FL, Leg_FR, Leg_BL, Leg_BR]`）。
- 动画：无（`animations` 为空，符合 `export_animations=False` 的预期）。
- 材质：仅 1 个，`DarkHoof`。无贴图、无扩展。

### 2.3 逐值对照结果（已验证：供体 vs V2.1 源嘴，逐值比对）

| 对照项 | 源（V2.1） | 供体 | 结果 |
|---|---|---|---|
| 顶点数 / 三角面数 | 396 / 260 | 396 / 260 | 一致 |
| POSITION（1,188 个分量） | — | — | **最大差值 0.0，全部 1,188 个分量精确相等** |
| NORMAL（1,188 个分量） | — | — | **最大差值 0.0** |
| JOINTS_0（396 顶点） | 全 `(2,0,0,0)` | 全 `(2,0,0,0)` | 逐值相同；关节序号 2 = Head |
| WEIGHTS_0（396 顶点） | 全 `(1.0,0,0,0)` | 全 `(1.0,0,0,0)` | 逐值相同；100% 绑 Head |
| 三角面索引（780 个） | — | — | 逐值相同 |
| 逆绑定矩阵 inverseBindMatrices（9×16） | — | — | 逐值相同，最大差值 0.0 |
| 节点层级（骨架父子关系） | Root→Body→Head 等 | 同源结构 | 一致 |

- **重导入复核（已验证）**：把供体 GLB 重新导入全新 Blender 场景，得到 `Mouth`（网格 `SmileCurveV21`，
  396 顶点、260 面）+ Armature 修改器（指向 `SheepArmature`）+ 9 根骨骼；文件可正常往返，无损坏。
- **源文件未动（已验证）**：导出后复核 V2.1 GLB 与 `.blend` 的 SHA，与导出前完全一致（见 §1.3）。
- **数字说明**：`.blend` 里 Mouth 网格本体是 132 顶点 / 130 面；GLB 里是 396 顶点 / 260 tris。
  差异来自 glTF 导出时的顶点拆分（法线硬边按面角拆分）与三角化，源 V2.1 GLB 同样是 396 / 260，
  两边一致，不是导出错误。

### 2.4 嘴部结构复核（已验证：本轮只读解析，与上轮结论一致）

- 嘴节点 `Mouth`（源 GLB 节点 36），网格 `SmileCurveV21`，396 顶点、260 tris，材质 `DarkHoof`，**无 TEXCOORD_0**。
- 396 个顶点 JOINTS_0 全部为 `(2,0,0,0)`、WEIGHTS_0 全部为 `(1.0,0,0,0)`——
  即 100% 绑定 skin 关节序号 2，对应骨骼节点 **Head**。
- 6 个剪辑（idle、charge、sprint、landing、respawn_sheepish、intro）只动 9 根骨骼，无通道指向脸部节点（上轮已确认事实，本轮未重复全量解析）。

### 2.5 关键难点：蒙皮 / 骨架处理（诚实说明，不含糊）

**采用的导出方式**：供体保留**完整 9 骨骼骨架**（与 V2.1 同名、同顺序、同逆绑定矩阵），只留嘴网格。
未采用“剥离骨架、只导裸网格”的方式。

**依据的假设（静态推断，待 T1 验证）**：

- H1：供体与 V2.1 同出一源，骨骼名与顺序一致，Creator 导入供体后，其 skin 的关节映射能与 V2.1 羊的骨架对上；
  换 mesh 后，供体 mesh 应继续跟随 V2.1 羊的 Head 骨骼运动。
- H2：Creator 运行时给 `SkinnedMeshRenderer.mesh` 赋值后，渲染器沿用羊自身的 skeleton，
  不要求供体 GLB 自带的那套骨架实例参与运算。

**H1/H2 可能是错的**。以下情况都属于“假设失败”，不是“试验失败后硬解释”：

- 若 Creator 导入供体时因骨架名冲突、或因供体 skin 指向供体自己的骨架实例，
  导致换上后 mesh 静止、错位或飞离——即 T1/T2 观测到的“不跟随”——
  首先按方案 §7.3 归类为“换 mesh 后蒙皮未重绑到 Head 骨骼，或供体 skin 关节映射错位”，
  先做 T3 定位，再交 ChatGPT 裁决是否修导出方式、换做法或放弃路径 A。
- **T1 如何判定该假设**：T1 只看两件事——Console 零报错，且等几何替换后外观与 T0 零差异。
  外观零差异 = H1/H2 在“静态 + idle”下未被证伪；外观有任何差异 = 假设失败，停下排查，
  不进入 T2。T2 的六剪辑跟随检查是对该假设的进一步施压，不是对它的默认确认。
- **备选导出方式（未做，仅记录）**：若供体带骨架的导入方式在 Creator 里走不通，
  可改试“裸网格导出”（不带 skin、不带骨架），再看 Creator 是否允许把裸 mesh 赋给蒙皮渲染器并由其 skeleton 驱动。
  该方式本轮**没有做、没有验证**，只作为 T1 失败后的排查选项写在这里；是否采用须 ChatGPT 裁决。

## 3. 测试脚本说明与 API 假设清单

### 3.1 脚本内容（`TestMeshSwap.ts`，272 行）

- **挂载位置**：测试场景 `MeshSwapTest.scene` 中 V2.1 羊 Prefab 实例的**根节点**上（不挂 Mouth 节点）。
- **Inspector 属性**：`testMode`（T0/T1/T2 下拉）、`donorMesh`（Mesh 槽，T1/T2 用）、
  `testRedMaterial`（Material 槽，T2 用）、`clipSeconds`（默认 4 秒）、`autoPlayIdle`（默认开）。
- **T0**：把 Mouth 当前 mesh 赋给它自己，打印赋值前后 mesh 名与“同一对象”核对；丢 mesh 或变样即不通过、停下。
- **T1**：把 Mouth mesh 换成供体 A，打印换前/换后 mesh 名与“赋值生效”核对；赋值未生效即不通过、停下。
- **T2**：T1 的换 mesh + 换纯红材质；随后按 `idle → charge → sprint → landing → respawn_sheepish → intro`
  自动循环播 6 个剪辑（每剪辑 `clipSeconds` 秒），每切一个剪辑打印 `T2 剪辑 N/6：<名> 开始`；
  6 个播完打印 `T2 循环完成` 并回到 idle。播之前先核对 `SkeletalAnimation.clips` 名单，
  名单里没有的剪辑记“未测”（本测试工程 SheepView.ts:253 注释：3.8.6 里播不存在的剪辑名会**静默无操作**，
  所以不核对名单就播等于白播）。
- **通用**：onLoad 时递归找 `Mouth` 节点（不假设层级深度）；同时尝试 `SkinnedMeshRenderer` 与 `MeshRenderer`，
  打印 Mouth 实际挂的组件类型（这是上轮方案 §8 待验证事项 1 的答案，执行时务必记入执行记录）；
  记录原始 mesh 与材质；提供 `restoreOriginal()` 手动恢复方法（停止播放一般也会自动恢复，见 A7）。
- **日志**：全部关键步骤打印 `[TestMeshSwap]` 前缀日志，供执行记录直接引用；失败时打印 `T-FAIL` / `不通过` 并停下。

### 3.2 API 假设清单（全部“待 T0 验证”，不是已确认事实）

脚本文件头已逐处标注；汇总如下：

| # | 假设 | 现状 | 验证点 |
|---|---|---|---|
| A1 | Mouth 节点挂 `SkinnedMeshRenderer` 还是 `MeshRenderer` | 未知 | T0-1，Inspector 实际显示为准；脚本两者都试并打印实际类型 |
| A2 | `MeshRenderer.mesh` 可运行时赋值 | 部分有据：本测试工程 `primitive-factory.ts:80` 已有 `renderer.mesh = mesh` 用法（普通 MeshRenderer）；但对 `SkinnedMeshRenderer` 是否生效、是否触发蒙皮重绑，未验证 | T0 自赋值是否生效；T1 换供体后 `renderer.mesh === donorMesh` 是否成立 |
| A3 | `renderer.material` 可运行时赋值 | 部分有据：同文件 `:81` 有 `renderer.material = ...` 用法；对蒙皮网格是否同样生效，未验证 | T2 换红材质后当前材质名是否为 `TestRed_Mouth` |
| A4 | 供体 mesh 子资产可拖到 `@property({ type: Mesh })` 槽位并被脚本读到 | 未验证 | T1-1 拖拽后 `donorMesh` 非空 |
| A5 | `SkeletalAnimation` 可用 `getComponentInChildren` 找到、`.clips` 可列剪辑名、`.play(name)` 可逐个播放 | 部分有据：`play` / `crossFade` 用法见本测试工程 `SheepView.ts:261-262`；`clips` 名单核对逻辑见同文件 `:152`；但 `getComponentInChildren` 在模型根节点上的实际表现未验证 | T2 日志打印的实际剪辑名单与六剪辑循环是否正常推进 |
| A6 | `Enum` + `@property({ type: TestMode })` 下拉写法 | 未验证 | Inspector 是否显示 testMode 下拉；若不显示，改用数字属性（0=T0，1=T1，2=T2）同样可用 |
| A7 | 停止播放后运行时的赋值不持久化、场景恢复原状 | 未验证（Creator 常规行为） | 收尾仍须按 §7.1 四项确认逐项核对，不得省略 |
| A8 | 六个剪辑名与 V2.1 GLB 内的 `clip.name` 一致 | 有据：上轮只读 GLB 解析（已确认事实）；但 Creator 导入后 State 名是否与 `clip.name` 完全一致，未验证 | T2 日志核对实际剪辑名单 |

### 3.3 静态检查（已做，但局限须写清）

- **检查方式**：本机无 Creator 类型定义（测试工程 `node_modules` 里只有 `typescript`，无 `cc` 类型；
  其 `tsconfig.json` 的 `include` 只覆盖 `assets/scripts/**/*.ts`，`cc` 类型由 Creator 编辑器提供）。
  因此用 `/tmp/mesh-swap-tsc/cc-stub.d.ts`（手写桩声明，仅供语法检查，不进测试包）+
  测试工程自带的 TypeScript 5.6.3 做 `--noEmit --strict` 检查。
- **结果**：`TSC_EXIT=0`，272 行通过。
- **局限（不得冒充）**：桩声明里的 API 形状是我按 Creator 3.8 常规写法与本测试工程已有代码
  （`SheepView.ts`、`primitive-factory.ts`）手写的，不是 Creator 官方 `creator.d.ts`；
  该检查只证明“TypeScript 语法通得过”，**不能证明“Creator 编译通过”，更不能证明 API 真实存在**。
  真正的编译验证只能在 Windows Creator 3.8.6 编辑器里做（T0 执行时附带验证；若编辑器报编译错，
  按 §7 失败分类“T0 自赋值即报错”处理，交 ChatGPT 裁决）。

## 4. 材质与操作步骤说明

### 4.1 红色测试材质（`red-test-material-guide.md`，57 行）

- Linux 端无法创建 Creator 材质文件（`.mtl` 须在编辑器里新建），本文件只给完整操作步骤；
  材质文件本身须用户在 Windows 端按步骤创建，**不在本包内**。
- 步骤要点：Assets 面板右键 → 新建 → 材质 → 重命名 `TestRed_Mouth` → Inspector 里 Effect 下拉选
  `builtin-unlit` → `mainColor` 填 R=255、G=0、B=0、A=255（十六进制 `FF0000`）→ Ctrl+S 保存。
  选 `builtin-unlit` 的理由：嘴无 TEXCOORD_0、无贴图，unlit + mainColor 不依赖 UV、不依赖光照，颜色最稳定；
  不要用默认的 `builtin-standard`（受光照影响，暗处发暗，判别力下降）。
- 备选：若 Effect 下拉里没有 `builtin-unlit`，本测试工程已有代码创建材质的现成写法
  （`primitive-factory.ts:48-72`），但本试验优先手动新建；手动新建走不通时记下现象报回、等裁决，
  不要自行在 Windows 端现写现跑。
- 回收：T2 结束后删除 `TestRed_Mouth`（连同 `assets/mesh-swap-test/` 整个文件夹一起删）。

### 4.2 Windows 操作步骤（`windows-operation-steps.md`，132 行）

- 从 P0 备份、P1a/P1b SHA 核对、P2 新建隔离测试场景、P3 放置供体 GLB 与脚本、新建红材质，
  到 T0/T1/T2 执行、T3（仅失败时）定位、收尾回退与四项确认，一步不缺。
- 测试场景必须与正式第一关场景隔离：新建 `MeshSwapTest.scene`，只放 1 个 V2.1 羊 Prefab 实例 + 1 台相机 + 1 盏灯；
  不新建 Prefab、不改 Prefab 文件；不碰任何玩法、物理、碰撞、Bug1/2/3 相关文件。
- Windows 测试工程的具体路径不编造，执行时以用户实际路径为准并记入执行记录；
  若找不到与正式工程分离的测试工程，停下，不在正式工程里做。
- 执行记录要求：实际测试工程路径、P1a/P1b 的 SHA 核对结果、T0 记录的 Mouth 组件实际类型、
  T0–T2 逐项判定表（24 格）、Console 截图、每剪辑 2 张截图、失败（如有）的现象与分类、回退四项确认结果。
  结论只写三种之一：**通过 / 不通过 / 未完成**，不写“基本通过”“大致可行”。

## 5. 保留的验收标准（与上轮方案一致，未改）

- **T0 通过**：自赋值不报错、不丢 mesh、不变样；否则停下，不进入 T1。
- **T1 通过**：等几何替换后外观零差异 + Console 零报错；外观有任何差异即不通过。
- **T2 通过**：6 剪辑 × 4 检查点（C1 无报错、C2 跟随头部、C3 无穿模/飞离、C4 切换无跳变）= **24 格全部通过**；
  任一格不通过，T2 即不通过；不得以“其他 5 个都过了”来宣布通过。
  某剪辑无法单独播放时记“未测”，不记为通过，也不记为失败，单列并说明原因。
- **观察方法**：主观察距离为近景（脸盘占画面高度 1/3 以上）；远景（羊占屏高约 9%）只做一次记录性观察，
  嘴在该距离下只有约 1 px，**远景看不清不算失败**。
- **回退四项确认**（每次试验后都做，全部通过才算已恢复）：
  R1 V2.1 原文件 SHA 仍为 `01fbb4ea…38f`、427,236 B；
  R2 测试物已清（Assets 搜索 `MeshSwapTest`、`TestMeshSwap`、`mouth-donor`、`TestRed` 零命中）；
  R3 播 idle 目视正常（原深色弧线、在原位、无红残留、无缺失）；
  R4 Console 无报错。
- **不验证什么**（上轮 §9，原样保留）：表情美观度、变体建模质量、性能实测（Draw Call / 包体 / 帧率）、
  正式工程接入、其他脸部零件、动画本身的质量。

## 6. 已完成 / 未完成 / 待验证 / 待决策事项

### 6.1 已完成（本轮）

- [x] 供体 GLB 导出并逐值对照通过（§2；POSITION/NORMAL 最大差值 0.0，蒙皮完整）（已验证）
- [x] V2.1 源文件导出前后 SHA 复核一致，未动（已验证）
- [x] 测试脚本 `TestMeshSwap.ts` 写好，覆盖 T0/T1/T2，8 项 API 假设逐处标注（脚本已写；假设待验证）
- [x] 脚本桩声明语法层静态检查通过（tsc 5.6.3，exit 0；局限见 §3.3）
- [x] 红材质准备说明、Windows 完整操作步骤、清单写好（文档已写；内容待 Windows 实测验证）
- [x] 本轮零推送（撰写时状态；09:33 用户令推送后已推送，提交 af180802 / Release mesh-swap-test-package-2026-12-11）

### 6.2 未完成（本轮不做，须后续步骤）

- [ ] 供体 A 导入 Creator 后的实际表现（T0–T2 全部未执行）
- [ ] 红材质 `TestRed_Mouth` 文件本身（须 Windows 端按步骤新建）
- [ ] 测试场景 `MeshSwapTest.scene` 的新建与搭建（须 Windows 端执行）
- [ ] 执行记录（须 Windows 端执行人另写）
- [ ] 供体 B（纯红判别）与供体 C（红色小球定位）——B 是 T2 的材质组合（脚本已覆盖），C 只在 T2 失败时启用（步骤已写，物件未建）

### 6.3 待验证事项清单（执行前全部是未知数）

1. Creator 3.8.6 里 `Mouth` 节点实际挂的组件类型（`SkinnedMeshRenderer` 还是 `MeshRenderer`），及该组件的 `mesh` 属性是否可运行时赋值（A1/A2）。
2. 供体 A（独立小 GLB）的导入产物能否被 `TestMeshSwap.ts` 正确引用；供体 skin 的关节映射是否与 V2.1 原生 mesh 一致（A4、H1/H2）。
3. 六剪辑在测试场景里能否逐个单独播放；若不能，替代验证办法是什么。
4. `TestMeshSwap.ts` 在 Creator 3.8.6 编辑器里能否编译通过（桩检查不能代替）。
5. Windows 测试工程的实际路径与其中羊模型的版本（见 §6.4 阻塞项）。
6. 换 mesh 后 Draw Call / 包体是否有变化——**不在本试验测量范围**，如需数据须另立项。

### 6.4 待决策事项

- 本包须 ChatGPT 审核同意后，才由用户在 Windows 上执行（执行门，未决）。
- 若 P1b 版本门触发（测试工程里的羊是 V2.0），V2.1 如何置入测试工程——不属于本包，须另行安排并经审核与用户批准（不得自行覆盖）。
- 若 T2 失败，是否继续修、换做法或放弃路径 A——由 T3 定位结果 + ChatGPT 裁决，本轮不预设。

## 7. 风险与回退方案

| 风险 | 影响 | 回退 / 应对 |
|---|---|---|
| 供体带骨架的导入方式在 Creator 里走不通（H1/H2 假设失败） | T1/T2 观测到不跟随、错位或飞离 | 按上轮 §7.3 分类：先 T3 定位，再交 ChatGPT 裁决；备选“裸网格导出”方式未做、须裁决后才试 |
| 脚本 API 假设错误（A1–A8 任一） | T0 即报错 / 丢 mesh / 播不了剪辑 | 停下；Inspector 截图 + Console 报错原文记入执行记录，交 ChatGPT 裁决，不自行改 API 用法 |
| 测试工程里的羊是 V2.0（P1b-FAIL） | 版本错配，T1“外观零差异”判据失效 | **停下**，报回；V2.1 置入另行安排，不自行覆盖 |
| 找不到与正式工程分离的测试工程 | 执行场地不满足前提 | **停下，不在正式工程里做**；报回，等用户确认测试工程路径 |
| 导出警告 `Armature must be the parent of skinned mesh` | 已验证未导致蒙皮丢失；但若 Creator 导入时对骨架父子关系有额外要求，可能成为 T1 失败的排查线索 | 记入执行记录；T1 失败时先查供体 JSON（皮肤、关节、单位），再考虑改导出方式 |
| 误操作污染 V2.1 原文件或正式工程 | 不可逆损坏 | 全程只读源文件（导出前后 SHA 已复核）；试验只在隔离测试场景里做；收尾按 §5 回退四项确认逐项核对 |

回退步骤（任何一步失败后都执行，见 `windows-operation-steps.md` §9）：
恢复原始 mesh 引用与 DarkHoof 材质 → 删除测试场景、脚本、供体导入产物、红材质、小球（删整个 `assets/mesh-swap-test/` 文件夹）
→ 不动 V2.1 原文件 → 四项确认（R1–R4）全部通过才算已恢复。

## 8. 阻塞与未完成项（报回）

1. **阻塞（待确认）**：本地测试工程副本（`~/workspace/cocos/yang-liao-ge-jiang-v2-sheep-test/`，只读查看）
   里只有 V2.0 羊 GLB（`assets/resources/sheep/fluffy-sheep-v2.glb`，SHA `96e75c59…`，415,784 B），
   没有 V2.1 文件，也没有 V2.1 相关引用。Windows 测试工程是否已同步 V2.1 未知——
   执行前必须先过 P1b 版本门；若仍是 V2.0 则停下，不得用 V2.1 供体测 V2.0 羊。
   （本地副本可能滞后于 Windows 端，本项写为“待确认”而非“Windows 端一定是 V2.0”。）
2. **未验证**：本包全部 Creator 侧行为（脚本编译、mesh 赋值、蒙皮跟随、六剪辑播放）均未验证；
   本机无 Creator，一切编辑器行为结论均为未验证，不得声称测试包已经在 Cocos Creator 3.8.6 上实测。
3. **未推送（撰写时状态）**：本轮撰写时未向公开仓库推送任何内容；章节文件不随汇总报告推送（撰写时状态）。2026-12-11 09:33 用户令推送后已推送，见文首更正。
4. **未制作**：不制作新表情，不修改羊模型；不修改 Bug1、Bug2、Bug3 及任何玩法、物理、碰撞代码；未执行任何 Windows 操作。
