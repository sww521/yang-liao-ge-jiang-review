# 红色测试材质准备说明（线 C，2026-12-11）

## 0. 一句话

Linux 端**无法创建 Creator 材质文件**（`.mtl` 是 Creator 编辑器资产，须在 Windows Creator 3.8.6 里新建）。
本文件只给**完整操作步骤**；材质文件本身须用户在 Windows 端按步骤创建。
材质名：`TestRed_Mouth`。用途：只在 T2 做“换上去了”的判别标记，试验结束后删除。

## 1. 材质要求（为什么这样选）

| 要求 | 取值 | 依据 |
|---|---|---|
| 颜色 | 纯红 RGB (255, 0, 0)，不透明（A=255） | 与浅色脸盘（FacePeach）和深色原嘴（DarkHoof）都形成强对比；红弧线一旦出现即无法抵赖 |
| Effect | `builtin-unlit`（内置无光照） | 嘴无 TEXCOORD_0、无贴图；unlit + mainColor 不依赖 UV、不依赖光照，颜色最稳定 |
| 贴图 | 无（不挂任何贴图） | 嘴无 UV，挂贴图无意义；且 5 个 V2.1 材质全纯色、0 贴图（已确认事实） |
| 作用范围 | 只给测试场景里 Mouth 节点的材质槽（运行时赋值，不改 V2.1 的 5 个材质） | 不碰 V2.1 任何文件 |

## 2. 新建步骤（Windows Creator 3.8.6 编辑器内）

> 菜单与字段名按 Creator 3.8 中文界面写；若用户编辑器是英文界面，括号内为英文对照。
> 若某一步的菜单/字段与实际显示不符，停下并记入执行记录，不要猜着点。

| 步 | 操作 | 预期 |
|---|---|---|
| M1 | 在 **Assets（资源管理器）** 面板中，进入测试文件夹 `assets/mesh-swap-test/`（按 windows-operation-steps.md P3 建好；若该文件夹不存在，先建文件夹再继续） | 看到该文件夹内已有 `mouth-donor-v2.1.glb` 与 `TestMeshSwap.ts` |
| M2 | 在 `assets/mesh-swap-test/` 文件夹空白处**右键 → 新建 → 材质**（右键 → Create → Material） | 文件夹内出现一个新材质资产，默认名如 `material` 或 `材质` |
| M3 | 把新材质重命名为 **`TestRed_Mouth`**（单击选中后按 F2，或右键 → 重命名） | 资产名显示为 `TestRed_Mouth` |
| M4 | 单击选中 `TestRed_Mouth`，看 **Inspector（属性检查器）**：顶部 **Effect** 下拉框，当前值一般是 `builtin-standard`；点开下拉，选择 **`builtin-unlit`** | Inspector 下方出现 unlit 的属性区（含 `mainColor` 一项）；若下拉里没有 `builtin-unlit`，见 §4 备选 |
| M5 | 在属性区找到 **`mainColor`**（主颜色），点击颜色块打开取色器；把 **R=255、G=0、B=0、A=255**（或十六进制填 `FF0000`），确认 | 颜色块显示纯红；预览球（如有）显示纯红 |
| M6 | 按 **Ctrl+S** 保存场景与资产；确认 Assets 面板里 `TestRed_Mouth` 仍在且无报错 | Console 无报错 |
| M7 | 在测试场景里**不要**把该材质直接拖到羊的 Mouth 节点上。材质只由 `TestMeshSwap.ts` 的 `testRedMaterial` 槽在 T2 运行时赋值（见 windows-operation-steps.md T2） | Mouth 节点在编辑模式下仍挂 DarkHoof |

## 3. 核对清单（创建后、T2 前）

- [ ] 资产名确为 `TestRed_Mouth`，位置在 `assets/mesh-swap-test/` 内（不在 V2.1 羊的资源目录里）。
- [ ] Effect = `builtin-unlit`（不是 `builtin-standard`——standard 受光照影响，红嘴在暗处会发暗，判别力下降）。
- [ ] mainColor = (255, 0, 0, 255)，无贴图。
- [ ] V2.1 的 5 个材质（WoolCream、FacePeach、InnerEarPink、DarkHoof、EyeBrown）一个都没动过。
- [ ] Console 无报错。

## 4. 备选：若手动新建失败（仅在 M4/M5 走不通时用）

本测试工程已有**代码创建材质**的现成写法（`assets/scripts/components/primitive-factory.ts:48-72`，
`new Material()` + `initialize({ effectName: 'builtin-unlit' })` + `setProperty('mainColor', new Color(255, 0, 0, 255))`），
该写法在本工程里已使用且通过审查。但**本试验优先用手动新建**，原因：

1. 手动新建的材质是可见资产，T2 失败时能直接在 Inspector 里核对“材质本身有没有问题”，少一个变量；
2. 代码创建会把材质创建逻辑混进测试脚本，T2 的失败分类会多一层。

若手动新建确实走不通（例如 Effect 下拉里没有 `builtin-unlit`），记下实际现象，
按 primitive-factory.ts 的写法在脚本里补一个 `createRedMaterial()`（不改本包已交付的脚本，
须先报回、等裁决），不要自行在 Windows 端现写现跑。

## 5. 回收（T2 结束后）

按 windows-operation-steps.md §收尾：删除 `TestRed_Mouth` 材质资产（连同 `assets/mesh-swap-test/` 整个文件夹一起删），
并按 §7.1 四项确认核对（R2 要求 Assets 面板搜索 `TestRed` 零命中）。
