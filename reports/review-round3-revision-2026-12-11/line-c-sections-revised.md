# 线 C 章节 §3.4 / §3.6 / §3.7 修订后全文（第三轮复审后修订·线 3，2026-12-11）

- 位置说明：本文件是汇总报告 `hidden_files/level1-review-round3-2026-12-11.md` §3（线 C）
  中 §3.4、§3.6、§3.7 三节的**修订后全文**，供协调员汇入修订后的线 C 章节。
  其余各节（§3.1、§3.2、§3.3、§3.5）本次修订未动，不在本文件内。
- 修订版文件位置：`hidden_files/review-round3-revision-2026-12-11/`。
  修订版脚本 `TestMeshSwap.ts` 370 行，SHA-256 `1c3f149012bd4f4f2bab34a0e8a5311502994095c45b6cb669f3b5cc35a50dec`；
  修订版操作步骤 `windows-operation-steps.md` 161 行，SHA-256 `cff9e1706788f9341b6593ec5c3c82aaaf6ab475839ac8be5ab0315d4fb11b69`。
  原件（272 行 / 132 行）未覆盖、不修改，已废止，不用。
- 标注约定沿用第三轮报告：已验证 / 未验证 / [估算] / [推算] / [静态计算] / [静态推断] / 方案待验证。

---

### 3.4 测试脚本说明与 API 假设清单（修订版）

- 脚本内容（`TestMeshSwap.ts`，修订版 370 行，原件 272 行）：挂载位置为测试场景 `MeshSwapTest.scene` 中 V2.1 羊 Prefab 实例的**根节点**上（不挂 Mouth 节点）；Inspector 属性 `testMode`（T0/T1/T2 下拉）、`donorMesh`（Mesh 槽，T1/T2 用）、`testRedMaterial`（Material 槽，T2 用）、`clipSeconds`（默认 4 秒）、`autoPlayIdle`（默认开）；T0 把 Mouth 当前 mesh 赋给它自己，打印赋值前后 mesh 名与“同一对象”核对；T1 把 Mouth mesh 换成供体 A，打印换前/换后 mesh 名与“赋值生效”核对；T2 在 T1 的换 mesh + 换纯红材质后，按 `idle → charge → sprint → landing → respawn_sheepish → intro` 自动循环播 6 个剪辑（每剪辑 `clipSeconds` 秒），每切一个剪辑打印日志，6 个播完打印 `T2 循环完成` 并回到 idle；播之前先核对 `SkeletalAnimation.clips` 名单，名单里没有的剪辑记“未测”（3.8.6 里播不存在的剪辑名会**静默无操作**，所以不核对名单就播等于白播）；通用：onLoad 时递归找 `Mouth` 节点（不假设层级深度），同时尝试 `SkinnedMeshRenderer` 与 `MeshRenderer`，打印 Mouth 实际挂的组件类型（这是上轮方案待验证事项 1 的答案，执行时务必记入执行记录）；记录原始 mesh 与材质；提供 `restoreOriginal()` 手动恢复方法；日志全部关键步骤打印 `[TestMeshSwap]` 前缀，失败时打印 `T-FAIL` / `不通过` 并停下。
- **本次修订：严格失败即停止（新增，见修订说明 §3 R1–R4）。** 新增 `fail()` 与 `failed` / `verdict` 状态：T0 自赋值失败（自赋值后 mesh 丢失或变了，或原始 mesh 为空）立即停止，不再自动播 idle、不进入 T1；T1/T2 供体赋值失败（`donorMesh` 槽为空，或赋值后当前 mesh 不是供体）立即停止，不换材质、不播动画、不进入后续步骤；T2 红材质缺失或赋值失败（`testRedMaterial` 槽为空，或赋值后当前材质不是 `TestRed_Mouth`）立即停止，不启动动画循环；T2 无 `SkeletalAnimation` 时立即停止，6 剪辑全部记“未测”。所有失败都输出失败点、失败原因与“已停止”说明，结论只能是“不通过”或“未测”，不允许误记通过；成功路径的日志与结论措辞不变。`restoreOriginal()` 空引用安全：原始 mesh/材质为空时不抛错、不赋值、不把空引用当成有效恢复结果，逐项明确日志，恢复不完整时返回 `false`，须人工核对，不得记为“已恢复”。新增守卫：试验开始时原始 mesh 为空即全模式停止（无嘴可换时 T1“外观零差异”判据没有对照物，继续测只会产出假结论）。
- API 假设清单（8 项，全部“待 T0 验证”，不是已确认事实；**本次修订未改写为已验证**，协调员已读修订版脚本文件头核实：A1–A8 逐条列在脚本文件头，统一标注“待 T0 验证”）：A1 Mouth 节点挂 `SkinnedMeshRenderer` 还是 `MeshRenderer`（未知，T0-1 以 Inspector 实际显示为准；脚本两者都试并打印实际类型）；A2 `MeshRenderer.mesh` 可运行时赋值（部分有据：本测试工程 `primitive-factory.ts:80` 已有 `renderer.mesh = mesh` 用法；但对 `SkinnedMeshRenderer` 是否生效、是否触发蒙皮重绑，未验证）；A3 `renderer.material` 可运行时赋值（部分有据：同文件 `:81` 有用法；对蒙皮网格是否同样生效，未验证）；A4 供体 mesh 子资产可拖到 `@property({ type: Mesh })` 槽位并被脚本读到（未验证）；A5 `SkeletalAnimation` 可用 `getComponentInChildren` 找到、`.clips` 可列剪辑名、`.play(name)` 可逐个播放（部分有据：`play` / `crossFade` 用法见 `SheepView.ts:261-262`；但 `getComponentInChildren` 在模型根节点上的实际表现未验证）；A6 `Enum` + `@property({ type: TestMode })` 下拉写法（未验证；若 Inspector 不显示下拉，改用数字属性同样可用）；A7 停止播放后运行时的赋值不持久化、场景恢复原状（未验证，Creator 常规行为；收尾仍须按四项确认逐项核对）；A8 六个剪辑名与 V2.1 GLB 内的 `clip.name` 一致（有据：上轮只读 GLB 解析；但 Creator 导入后 State 名是否与 `clip.name` 完全一致，未验证）。
- 静态检查（已做，但局限须写清）：本机无 Creator 类型定义（测试工程 `node_modules` 里只有 `typescript`，无 `cc` 类型），因此用手写桩声明（`/tmp/mesh-swap-tsc/cc-stub.d.ts`，仅供语法检查，不进测试包；本次修订沿用同一桩文件，未改动）+ 测试工程自带的 TypeScript 5.6.3 做 `--noEmit --strict` 检查。命令：`tsc --noEmit --strict --target ES2020 --module CommonJS --moduleResolution node --experimentalDecorators --lib ES2020,DOM --skipLibCheck cc-stub.d.ts TestMeshSwap.ts`，结果 `TSC_EXIT=0`，修订版 370 行通过；同一命令对原件 272 行复核亦为 `TSC_EXIT=0`（检查方法与上轮一致）。**局限（不得冒充）**：桩声明里的 API 形状是按 Creator 3.8 常规写法与本测试工程已有代码手写的，不是 Creator 官方 `creator.d.ts`；该检查只证明“TypeScript 语法通得过”，**不能证明“Creator 编译通过”，更不能证明 API 真实存在**。真正的编译验证只能在 Windows Creator 3.8.6 编辑器里做。

---

### 3.6 保留的验收标准与回退（修订版；验收标准本身未改，只补失败即停与恢复两条）

- **T0 通过**：自赋值不报错、不丢 mesh、不变样；否则停下，不进入 T1。修订版脚本在自赋值失败时立即停止（`T-FAIL [T0 自赋值]`，结论“不通过”），不再自动播 idle。
- **T1 通过**：等几何替换后外观零差异 + Console 零报错；外观有任何差异即不通过。修订版脚本在供体赋值失败时立即停止（`T-FAIL [T1 换 mesh]`，结论“不通过”），不进入 T2。
- **T2 通过**：6 剪辑 × 4 检查点（C1 无报错、C2 跟随头部、C3 无穿模/飞离、C4 切换无跳变）= **24 格全部通过**；任一格不通过，T2 即不通过；不得以“其他 5 个都过了”来宣布通过。某剪辑无法单独播放时记“未测”，不记为通过，也不记为失败，单列并说明原因。**修订版补充**：脚本侧提前失败（供体赋值失败、红材质缺失或赋值失败、无 `SkeletalAnimation`）时不进入 24 格判定，结论直接记“不通过”或“未测”，并写明失败点；不得以“换 mesh 那步过了”来宣布 T2 通过。
- **观察方法**：主观察距离为近景（脸盘占画面高度 1/3 以上）；远景（羊占屏高约 9%）只做一次记录性观察，嘴在该距离下只有约 1 px，**远景看不清不算失败**。
- **回退四项确认**（每次试验后都做，全部通过才算已恢复）：R1 V2.1 原文件 SHA 仍为 `01fbb4ea…38f`、427,236 B；R2 测试物已清（Assets 搜索 `MeshSwapTest`、`TestMeshSwap`、`mouth-donor`、`TestRed` 零命中）；R3 播 idle 目视正常（原深色弧线、在原位、无红残留、无缺失）；R4 Console 无报错。**修订版补充**：若 T0 日志记录的原始 mesh/材质为空，`restoreOriginal()` 会明确报“恢复未完成”并返回 `false`，不得记为“已恢复”；此时须人工在 Inspector 里把 Mouth 的 mesh 指回 V2.1 原生 `SmileCurveV21`、材质指回 DarkHoof，再逐项核对。
- **不验证什么**（上轮原样保留）：表情美观度、变体建模质量、性能实测（Draw Call / 包体 / 帧率）、正式工程接入、其他脸部零件、动画本身的质量。
- 风险与回退：供体带骨架的导入方式在 Creator 里走不通（H1/H2 假设失败）→ 按失败分类先 T3 定位，再交 ChatGPT 裁决；脚本 API 假设错误（A1–A8 任一）→ 停下，Inspector 截图 + Console 报错原文记入执行记录，交 ChatGPT 裁决，不自行改 API 用法；P1b 四项版本门任一不通过（见 §3.7）→ **停下**，报回，V2.1 置入走 P1b-ISO 隔离方案（须另行审核与用户批准），不自行覆盖；测试工程里的羊是 V2.0（P1b-FAIL）→ **停下**，报回，V2.1 置入走 P1b-ISO，不自行覆盖；找不到与正式工程分离的测试工程 → **停下，不在正式工程里做**；导出警告 `Armature must be the parent of skinned mesh` 已验证未导致蒙皮丢失，但若 Creator 导入时对骨架父子关系有额外要求，可能成为 T1 失败的排查线索；误操作污染 V2.1 原文件或正式工程 → 全程只读源文件，试验只在隔离测试场景里做，收尾按四项确认逐项核对。

---

### 3.7 阻塞与未完成项（线 C，报回；修订版）

- **阻塞（待确认）**：本地测试工程副本（`~/workspace/cocos/yang-liao-ge-jiang-v2-sheep-test/`，只读查看）里只有 V2.0 羊 GLB（`assets/resources/sheep/fluffy-sheep-v2.glb`，SHA `96e75c59…`，415,784 B），没有 V2.1 文件，也没有 V2.1 相关引用。Windows 测试工程是否已同步 V2.1 未知——执行前必须先过 P1b 版本门；若仍是 V2.0 则停下，不得用 V2.1 供体测 V2.0 羊。（本地副本可能滞后于 Windows 端，本项写为“待确认”而非“Windows 端一定是 V2.0”。）协调员独立复核：本地测试工程 `assets/resources/` 下确有 `sheep/fluffy-sheep-v2.glb`，未见 V2.1 文件。**本次修订：P1b 版本门已加强为四项核对**（P1b-1 羊实例来源、P1b-2 Mouth 原始网格、P1b-3 运行时无 V2.0 引用、P1b-4 UUID 与源资产关系证据），不能只凭测试工程里存在 V2.1 GLB 文件就放行；每项的核对方法（看什么字段、取什么 UUID、与哪个源值比对、不一致时停下）见修订版 `windows-operation-steps.md` §1 P1b；若测试工程里只有 V2.0 Prefab，隔离测试准备方案 P1b-ISO 已写好步骤与核对方法（V2.1 导入独立隔离目录 `assets/v21-isolated/`、新建隔离测试场景、V2.0 文件原地不动、不手写 Prefab 文件），**只写方案，不执行**，执行须另行审核与用户批准。
- 未验证：本包全部 Creator 侧行为（脚本编译、mesh 赋值、蒙皮跟随、六剪辑播放）均未验证；本机无 Creator，一切编辑器行为结论均为未验证，不得声称测试包已经在 Cocos Creator 3.8.6 上实测。修订版脚本只经过桩声明语法层静态检查（`TSC_EXIT=0`，见 §3.4），同样不是 Creator 编译通过。
- 未做：红材质 `TestRed_Mouth` 文件本身（须 Windows 端按步骤新建）；测试场景 `MeshSwapTest.scene` 的新建与搭建（须 Windows 端执行）；执行记录（须 Windows 端执行人另写）；供体 B（纯红判别）与供体 C（红色小球定位）——B 是 T2 的材质组合（脚本已覆盖），C 只在 T2 失败时启用（步骤已写，物件未建）。
- 待决策：本包须 ChatGPT 审核同意后，才由用户在 Windows 上执行（执行门，未决）；若 P1b 版本门触发（测试工程里的羊是 V2.0，或四项核对任一不通过），V2.1 如何置入测试工程——P1b-ISO 隔离方案已写好步骤与核对方法，执行须另行审核与用户批准（不得自行覆盖）；若 T2 失败，是否继续修、换做法或放弃路径 A——由 T3 定位结果 + ChatGPT 裁决，本轮不预设。
