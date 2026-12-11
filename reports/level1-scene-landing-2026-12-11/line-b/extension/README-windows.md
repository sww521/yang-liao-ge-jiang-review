# 第一关完整 3D 场景自动组装扩展 · Windows 操作说明

> 扩展：`ylgj-prefab-auto` v0.4.0（本文件夹内的 `ylgj-prefab-auto/` 子目录）
> 目标：① 把测试工程 `assets/resources/level1/` 下的 29 个 GLB 转成同名 Prefab，
> 供代码 `resources.load('level1/<名>', Prefab)` 加载；② 按内置 `layout.json`
> （88 个运行时实例）在专用预览场景里自动建分层父节点并摆放 Prefab 实例。
> 适用：Cocos Creator **3.8.6**（`package.json` 里声明 `editor >= 3.8.0`）
> v0.4.0 改动（相对 v0.3.0）：资产从 8 个扩到 29 个（4 批、逐批人工确认门控）；
> 新增预览组装（菜单 ⑥）与拆除回退（菜单 ⑦）；试跑升级为全流程（建 Prefab →
> 摆 6 实例 → 核对 → 回退演练）；`contributions.scene` 改为官方文档对象形；
> 备用路径③已删除；新增排除检查（FX 预览件 / 羊 V2.1 出现即拒绝运行）。
> v0.3.0 的全部安全机制原样保留：完整规范化绝对路径登记、模块级运行锁、
> 六项 Prefab 校验、试跑标记两段式、批量前重验、异常兜底、只读校验。
> **本修订只经过静态检查（`node --check`）与 Mock 冒烟测试，未在 Cocos Creator 3.8.6 上验证。**
> 样板图准绳：7 张样板图（`review-repo/reports/level1-stage2-visual-sample-2026-12-10-*.png`）
> 是最终美术目标；预览组装的目视核对须逐张对照（对照表见自动组装方案文档 §11），
> 差距逐项记入组装报告，不得写成已达到。

## ⚠️ 先读：三条铁律

1. **只装测试工程，绝不装正式工程。**
   目标工程是登记的完整路径
   `D:\桌面文件\yang-liao-ge-jiang-v2-sheep-test-v1.1.4\yang-liao-ge-jiang-v2-sheep-test`。
   正式工程绝对禁止。扩展自带一道登记路径安全门：只允许该完整绝对路径；
   路径为空、读取失败、规范化失败、路径与登记值不匹配时一律拒绝运行
   （fail-closed），但仍请人工确认当前打开的工程是测试工程。
   登记值来源是此前多轮记录的用户 Windows 测试工程路径，Linux 端无法核实
   该路径在用户机器上是否仍有效；若测试工程已移动 / 重命名，须更新登记值
   并重新审核，不得自行改了就用。
2. **本扩展未在 Windows 实测过。**
   代码在本机只做过 `node --check` 语法检查（本机无 Creator，无法运行验证）。
   下面每一步都写了预期结果；凡是与预期不符的，停下，按“常见错误”处理，
   不要强行继续。
3. **扩展不写任何 `.prefab` / `.scene` / `.meta` 文件。**
   创建动作只调编辑器自身接口（`scene:create-prefab`），UUID 与 Prefab 文件
   内容一律由编辑器生成；扩展对 Prefab 文件只有只读校验。
   失败时扩展**不自动删除**任何资产，坏 Prefab 由人工按“回退”删除。

## 0. 前置条件

- [ ] 已打开测试工程（确认标题栏 / 工程路径是登记的完整路径，见上条铁律 1）。
- [ ] 已备份测试工程（复制一份工程文件夹，或确认有可恢复的备份）。
      扩展本身不改玩法、不改场景、不自动保存场景，但备份是底线。
- [ ] `assets/resources/level1/` 下 29 个 GLB 已拷入（8 已有 + 21 新增）：
      `ground-v4`、`floater-a-v4`、`crate-v4`、`floater-140`、`ground-140`、
      `ground-240`、`ground-360`、`ground-thin-240`、`stone-pillar-n1`、
      `spring-n2`、`finish-flag-n3-v2`、`star-n4`、`checkpoint-n5`、
      `mountain-near`、`mountain-mid`、`mountain-far`、`cloud-small`、
      `cloud-medium`、`cloud-large`、`grass-tuft-a`、`grass-tuft-b`、
      `flower-daisy`、`flower-yellow`、`clover`、`mushroom-v2`、`rock-a`、
      `rock-b`、`tree-round`、`tree-pine`（各对应同名 `.glb`）。
      只拷 GLB；`.blend` 源文件不进工程；同名文件已存在即停止报告，不得覆盖。
- [ ] `assets/resources/level1/` 里**没有**以下严禁导入的文件：
      `blob-shadow-preview.glb`、`parabola-preview.glb`、`dust-puff-preview.glb`
      （FX 静态预览件）、羊 V2.1 相关 GLB。扩展每批开始前会扫目录名，命中
      任一即拒绝运行。
- [ ] 已新建专用预览场景 `level1-assembly-preview`（File → New Scene，
      保存在 `assets/level1-assembly-preview.scene`，空场景即可；编辑器新建
      场景自带的 Main Camera / Main Light 保留不动）。预览组装只在该场景里
      进行，游戏场景（Level1）绝不用于组装。

## 1. 安装

1. 把 `ylgj-prefab-auto/` **整个文件夹**复制到测试工程的 `extensions/` 目录下，
   即 `<测试工程>/extensions/ylgj-prefab-auto/`，里面应有 `package.json`、
   `main.js`、`scene.js`、`layout.json`。
   （也可以用编辑器菜单 **扩展 → 扩展管理器 → 导入**，选择该文件夹。）
2. 重启 Cocos Creator（或在扩展管理器里刷新）。
3. 在扩展管理器 **项目**页找到 `ylgj-prefab-auto`，点**启用**。
4. 打开编辑器顶部菜单 **扩展**，应出现子菜单 **YLGJ Prefab Auto**，内含 9 项：
   ① 试跑全流程（ground-v4）／② 批量 Prefab 第 1 批（已有其余 7 个）／
   ③ 批量 Prefab 第 2 批（机关道具 5 个）／④ 批量 Prefab 第 3 批（天空 6 个）／
   ⑤ 批量 Prefab 第 4 批（装饰 10 个）／⑥ 组装预览场景／⑦ 拆除预览组装／
   ⑧ 人工确认当前待确认批次／⑨ 清除全部试跑／批次标记。

**预期结果：** 菜单出现；编辑器 Console 没有红色报错。
**若菜单没出现：** 见“常见错误 → 扩展加载失败”。

## 2. 试跑全流程（必做，不可跳过）

1. 在编辑器里打开专用预览场景 `level1-assembly-preview`（保持打开状态，不要关闭）。
2. 打开 Console 面板（**开发者 → Console**，或 `Ctrl+Shift+I`），便于看日志。
3. 点菜单 **扩展 → YLGJ Prefab Auto → ① 试跑全流程（ground-v4）**。
4. 观察 Console 日志，预期依次出现（`[PrefabAuto]` 前缀）：

```
[PrefabAuto] 当前工程：<测试工程路径>（登记路径校验通过）
[PrefabAuto] ==== 试跑全流程开始：只做 ground-v4 一个资产 ====
[PrefabAuto] [trial] (1/1) 开始：ground-v4
[PrefabAuto] ground-v4：GLB uuid=<一串 uuid>
[PrefabAuto] ground-v4：临时场景节点已创建，uuid=<一串 uuid>（经 createNode 或 instantiate）
[PrefabAuto] ground-v4：Prefab 已生成，uuid=<一串 uuid>
[PrefabAuto] ground-v4：文件校验通过（Prefab <N> 字节，GLB <M> 字节，.meta 子资产 <K> 个，网格引用 <R> 处）。
[PrefabAuto] ground-v4：临时场景节点已删除。
[PrefabAuto] [trial] ground-v4：成功
[PrefabAuto] 试跑 Prefab 已建成，开始摆放 6 个实例并演练回退……
[PrefabAuto] 试跑组装核对通过：ground-v4 6 个实例已摆好（分层 L2_Terrain，位置见 layout.json）。
[PrefabAuto] 开始回退演练：拆除预览组装……
[PrefabAuto] 回退演练通过：预览组装已拆除，场景无残留；Prefab 仍在 Assets 里，不受影响。
[PrefabAuto] ==== 试跑全流程通过：ground-v4 Prefab 已生成并校验通过，6 实例摆放与回退演练通过 ====
[PrefabAuto] 待确认记录已写入 trial-pending.json（这不是批量凭证）。
```

   注意：试跑组装时会有一条 warn，列出其余 28 个资产的 Prefab 尚未建成、
   对应实例留空——这是预期行为（其余资产还没跑批量），不是失败。
   试跑只摆 ground-v4 的 6 个实例：G1×4（中心 x=200/600/1000/1400）、
   G5（2200）、G6（3320），底面 y=-60。

5. **强制人工检查（必须做完，再点菜单 ⑧；不做完不得跑批量）：**
   - Assets 面板出现 `assets/resources/level1/ground-v4.prefab`。
   - 双击它进入 Prefab 编辑模式：模型完整显示（地面块形状、贴图正常），
     没有缺失引用的红色报错；对照样板图 1/图 2 的地面三层结构（亮绿草顶 +
     橙棕土层 + 灰岩底），确认配色与结构一致。
   - 确认引用网格正确：Prefab 内挂的网格就是 `ground-v4` 这个 GLB 的网格
     （对照 Console 日志与 `last-run.json` 里记录的网格所属节点名；
     若日志提示“网格所属节点名与 GLB 名不一致”，须逐项核对，确认无误才继续）。
   - 回到预览场景：Hierarchy 里没有残留名为 `ground-v4` 的临时节点，也没有
     残留的 `Level1_Assembly_Preview` 根节点（回退演练已拆除）。
   - 退出 Prefab 编辑模式，场景未被要求保存（扩展不自动保存场景；
     如编辑器提示场景有未保存改动，先检查改动是不是扩展留下的临时节点，
     确认无残留后再自行决定是否保存）。
   - **截图留证**：保存两张截图（Prefab 编辑模式下模型正常显示的画面；
     Console 里“试跑全流程通过”的日志），存在工程以外的位置。
   - 做完以上全部后，点菜单 **⑧ 人工确认当前待确认批次**：Console 出现
     “人工确认已记录”，扩展把试跑标记写进
     `extensions/ylgj-prefab-auto/trial-passed.json`，同时删除
     `trial-pending.json`。**在点 ⑧ 之前，任何人、任何脚本都不得声称
     试跑已通过；批量只认 ⑧ 写出的标记。**

**试跑通过的标准：** 上述日志齐全 + 强制人工检查通过 + 菜单 ⑧ 已点。
扩展同时把运行报告写进同目录的 `last-run.json`，把待确认记录写进
`trial-pending.json`（试跑脚本校验通过时写，不是批量凭证）。
`trial-passed.json` 只有人工确认后才写，是批量放行的唯一凭证，
不要手动改这三个文件。

## 3. 分批批量（第 1–4 批，逐批门控）

| 批次 | 菜单 | 资产 | 实例数 | 判定标准 |
|---|---|---|---|---|
| 第 1 批 | ② | floater-a-v4、crate-v4、floater-140、ground-140、ground-240、ground-360、ground-thin-240 | 11 | 每个走完“GLB uuid → 临时节点 → Prefab 已生成 → 六项校验通过 → 临时节点已删除”；逐个双击复核；点菜单 ⑧ 确认 |
| 第 2 批 | ③ | stone-pillar-n1、spring-n2、finish-flag-n3-v2、star-n4、checkpoint-n5 | 9 | 同上；另核对星星 Prefab 原点在中心（双击 Prefab 看原点位置）；弹簧、终点旗对照样板图 1/图 4/图 5 |
| 第 3 批 | ④ | mountain-near、mountain-mid、mountain-far、cloud-small、cloud-medium、cloud-large | 17 | 同上；远山对照样板图 1/图 2/图 3 的刻面淡绿远山 + 白云 |
| 第 4 批 | ⑤ | grass-tuft-a、grass-tuft-b、flower-daisy、flower-yellow、clover、mushroom-v2、rock-a、rock-b、tree-round、tree-pine | 45 | 同上；装饰对照样板图各图的草丛/花/三叶草/蘑菇/石块/树 |

1. 确认上一批已人工确认通过（试跑或上一批的 `*-passed.json` 存在且内含
   `humanConfirmed: true`）；否则菜单直接拒绝，不靠人工自觉。
2. 点对应批次菜单。批量开始前扩展会先重新验证上一批的 Prefab：`asset-db`
   里必须存在，且 uuid 与标记内记录的一致；任一不符都拒绝批量并提示重跑
   上一批（见 §5）。
3. 预期日志：依次处理本批每个资产，每个都是
   “GLB uuid → 临时节点已创建 → Prefab 已生成 → 文件校验通过 → 临时节点已删除”，
   最后出现 `==== 第 N 批脚本校验全部通过 ====`
   与“待确认记录已写入 `batchN-pending.json`”。
4. 逐个双击本批新 Prefab 人工复核（同试跑第 5 步的检查项，含确认引用网格正确；
   第 2 批另核对星星原点在中心），截图留证，然后点菜单 **⑧ 人工确认当前
   待确认批次**（一次只确认一批，不得跳批）。
5. 全部 4 批跑完并确认后，再跑菜单 ⑥ 组装预览场景（见 §5）。

**批量中途失败时：** 扩展会在第一个失败处停下，不继续往下做。
已完成的几个不受影响；修好问题后重新点本批菜单，已存在且校验通过的会自动跳过。
不要点 ⑨ 清除标记（那只用于“想重跑试跑 / 某一批”的情况）。

## 4. 备用路径③：本版本已删除

v0.3.0 的菜单 ③“从场景节点生成 Prefab”在本版本（v0.4.0）**已删除**
（v0.3.0 仅禁用，本版连代码一并删除）。全自动（①②③④⑤）失败时，
改走“回退：全手动创建”（§6），不要等备用路径。

## 5. 组装预览场景（菜单 ⑥）与拆除（菜单 ⑦）

1. 确认 4 批全部人工确认通过（`batch1-passed.json` ~ `batch4-passed.json`
   都在）；缺批时组装只摆已建 Prefab 的实例、缺的留空并记入报告，
   只算“部分组装”，不是失败，但不得声称完整组装。
2. 打开专用预览场景 `level1-assembly-preview`，点菜单 **⑥ 组装预览场景**。
3. 预期日志：`==== 预览组装开始 ====`，最后出现
   `==== 预览组装完整通过：88 个实例全部到位 ====`（或部分完成的 warn）。
   组装报告写进同目录的 `assemble-last-run.json`（placed / expected /
   total / missingPrefabs / layerCounts）。
4. **逐层目视核对（必须做完，截图留证）：**
   - Hierarchy 里出现根节点 `Level1_Assembly_Preview`，下有 6 个分层父节点
     `L0_Sky` / `L1_FarView` / `L2_Terrain` / `L3_Floaters` / `L4_Props` /
     `L6_Decor`；分层计数 L0=13、L1=9、L2=10、L3=3、L4=13、L6=40。
   - 逐区核对位置与尺寸：地形 7 段、浮岛 A/C/D、木箱 4、石柱、弹簧 3、
     终点旗、星星、检查点 3、远山 11、云 6、远景树 5、装饰 40。
   - 逐张对照 7 张样板图（对照表见自动组装方案文档 §11）：图 1 总览、
     图 2 羊比例（只对照地面与弹簧，不对照羊大小）、图 3 浮岛 B/C、
     图 4 薄高台 + 星星、图 5 终点、图 6 游戏相机单帧、图 7（不在本线
     考核范围，不得把组装通过写成羊脸可读已证明）。
   - 如实记录差距，不得修图掩盖：浮岛 B/C 交叠 20（B 是灰盒，站在 C 顶的羊
     会被 B 盖住）、弹簧底座埋入地面 20（只露红线圈）、终点旗已由线 A 修正为 v2 三角旗（待 ChatGPT 审核）、画面下方约 45% 空天、远山帧顶被切、G1 四块平铺接缝、
     终点旗丘方正（图 5 是圆润草丘）、星星无光晕。
   - 截图留证：总览 1 张 + 四区各 1 张 + 分层计数（Hierarchy 展开）1 张，
     存在工程以外的位置。
5. 点菜单 **⑦ 拆除预览组装**：Console 出现“预览组装已拆除”，Hierarchy 里
   `Level1_Assembly_Preview` 已消失；Prefab 与 GLB 不受影响。
   拆除后如需重摆，再点菜单 ⑥（重跑先删旧根节点再重摆，不叠加）。
6. 按 `checklist.md` 做最后一项：**关闭重开工程**后，确认 29 个 Prefab 仍可用
   （Assets 面板里都在、双击能打开；有条件时跑一次 `resources.load` 验证）。

## 6. 常见错误

| 现象（Console 日志 / 编辑器表现） | 原因 | 处理 |
|---|---|---|
| 扩展管理器里找不到扩展，或菜单没出现 | 文件夹放错位置 / `package.json` 有误 / 未启用 | 确认路径是 `<测试工程>/extensions/ylgj-prefab-auto/` 且内含 4 个文件；扩展管理器点启用；重启编辑器。仍不行：把 Console 报错原文记下来反馈，不要改代码硬试。 |
| `场景脚本无响应` | ① 没打开场景；② `scene.js` 未注册成功（`package.json` 的 `contributions.scene` 未被识别）；③ 版本差异 | 先打开一个场景重跑；仍失败则检查编辑器版本是否为 3.8.6，确认 `scene.js` 在扩展目录内。 |
| `没有打开的场景` | 试跑/组装时没有打开任何场景 | 打开专用预览场景再跑。 |
| `当前场景是“……”不是专用预览场景` | 打开的不是 `level1-assembly-preview` | 组装与试跑只在预览场景里进行；打开预览场景后再跑，不要在游戏场景里跑。 |
| `场景脚本创建模型节点失败：该资源既无 createNode 方法、instantiate 也失败` | GLB 主资源类型不在扩展预期的两支内，或 `loadAny` 失败 | 改走全手动回退（§7）。并把 GLB 在 Inspector 里的资源类型记下来反馈。 |
| `场景里已存在同名节点` | 上次试跑残留了临时节点，或场景里本来就有同名节点 | 在 Hierarchy 删除名为该 GLB 的节点后重跑。 |
| `超时：编辑器未生成 …prefab`（等了 15 秒） | `scene:create-prefab` 在 3.8.x 上被报告为 brittle（不可靠），本次未生效 | 先看 Assets 面板：Prefab 是否其实已生成只是查询滞后——若已生成且双击能打开，属查询时序问题，直接重跑试跑即可（注意：超时失败时试跑标记根本还没写入，不存在“删除试跑标记重跑”的操作，不要删标记）；若确实没生成，改走全手动回退（§7）。 |
| `Prefab 已存在但文件校验失败`（如“文件内找不到模型 uuid 引用”） | 上次生成了一个坏 Prefab（空壳或没挂模型） | 按“回退”删掉该 Prefab 后重跑。扩展不会自动删它，也不会把坏的当成通过。 |
| `找不到 GLB：db://assets/resources/level1/xxx.glb` | GLB 未导入或路径不对 | 确认 29 个 GLB 在 `assets/resources/level1/` 下，名字与清单一致（区分大小写），等导入完成再跑。 |
| `已拒绝：assets/resources/level1/ 里发现严禁导入的文件` | level1/ 里有 FX 预览件或羊 V2.1 的 GLB | 人工把该文件移出 `level1/` 目录后再跑。不要改扩展代码绕过排除检查。 |
| `第 N 批被拒绝：没有上一批的人工确认标记` | 未跑上一批，或未做人工检查、未点菜单 ⑧，或标记被删 | 先跑上一批，脚本校验通过后按 §2 第 5 步人工检查，再点菜单 ⑧ 写入标记，然后再跑本批。不要手动伪造 `batchN-passed.json`。 |
| `人工确认被拒绝：没有待确认的试跑或批次记录` | 未跑试跑 ① 或对应批次，或待确认记录被删 | 先跑试跑 ① 或对应批次并通过，再点 ⑧。 |
| `人工确认被拒绝：……Prefab 已不存在或 uuid 已变化` | 确认前 Prefab 被删 / 重建 | 重跑对应批次并通过后再确认。 |
| `当前工程路径“……”不在登记的测试工程路径内` | 打开的工程不是登记路径的测试工程 | 确认打开的是登记路径的测试工程；若工程已移动 / 重命名，须更新登记值并重新审核（不得自行改了就用）。 |
| `当前工程路径无法规范化或不是 Windows 绝对路径` | 路径含异常字符 / 相对路径 / 裸目录名 | 用登记的长路径打开工程；不要用 UNC 路径、8.3 短文件名路径打开（会被拒绝，见章节说明）。 |
| `无法判定：GLB .meta 文件不存在` | GLB 未导入完成或 `.meta` 缺失 | 在 Creator 内确认该 GLB 已正常导入（`.meta` 由导入生成）；不要手动伪造 `.meta`。 |
| `无法判定：……（结构与假设不符）` | 真实 `.meta` 结构与扩展假设不符 | 停止，把该 GLB 的 `.meta` 文件内容留证反馈，待修订扩展后再试；不要改代码硬试。 |
| `GLB 文件头校验失败`（如 magic / 版本 / 长度不一致） | GLB 文件损坏或不是 glTF 2.0 | 重新导入该 GLB；仍失败则把文件留证反馈。 |
| `Prefab 内的网格引用 @sub 后缀在 GLB .meta 的 subMetas 中不存在（悬空引用）` | Prefab 引用了不存在的子资产 | 按“回退”删掉该 Prefab 后重跑。 |
| `网格所属节点名与 GLB 名不一致`（warn 提示，不是失败） | GLB 内部节点名与文件名不同 | 仅提示：按 §2 第 5 步人工核对引用网格是否正确，确认无误才点 ⑧。 |
| `批量被拒绝：……uuid 已变化` / `文件复核失败` | 上一批 Prefab 被删、被重新生成替换，或文件损坏（批量开始前的重新验证发现与标记不一致） | 重跑上一批并通过（会重写标记），再跑本批。不要手动改 `batchN-passed.json` 里的 uuid。 |
| `正在运行，请等待本次结束` | 上一次菜单操作还在运行中，又点了一次菜单 | 等本次运行结束（看 Console 日志出现成功/失败结论）再点。不要重复点击。 |
| 试跑脚本校验通过但 `写试跑待确认记录失败` | 扩展目录不可写 | 检查 `extensions/ylgj-prefab-auto/` 是否可写（是否以只读方式挂载/同步盘锁定），修好后重跑试跑。 |
| 人工确认本身已通过，但 `写试跑标记失败` | 扩展目录不可写 | 检查扩展目录是否可写，修好后重新点菜单 ⑧（待确认记录还在，无需重跑试跑）。 |

## 7. 回退

**删已生成的坏 Prefab：**
在 Assets 面板右键点击该 `.prefab` → 删除；确认磁盘上
`assets/resources/level1/<名>.prefab` 已消失。扩展不自动删资产，
这一步必须人工做。

**清临时节点：**
Hierarchy 面板删除名为对应 GLB 的节点（如有残留）。

**拆除预览组装：**
点菜单 ⑦ 拆除预览组装；或在 Hierarchy 面板删除
`Level1_Assembly_Preview` 根节点（整个组装都在它下面）。

**清试跑 / 批次标记（想重跑试跑或某一批时）：**
点菜单 ⑨ 清除全部试跑／批次标记，或手动删除
`extensions/ylgj-prefab-auto/trial-passed.json`、
`trial-pending.json`、`batchN-pending.json`、`batchN-passed.json`。

**全手动创建（扩展彻底不可用时）：**
1. 把 GLB 从 Assets 面板拖进场景；
2. 把场景里的模型根节点拖回 `assets/resources/level1/`；
3. 在弹出的命名框里改成与 GLB 同名（不要带 `.prefab` 后缀，编辑器会自动加）；
4. 双击生成的 Prefab，确认模型完整；
5. 删除场景里的临时节点；
6. 29 个逐个重复。做完后同样按 `checklist.md` 做“关闭重开工程”验证。

## 8. 扩展到底做了什么（审计用，一句话版）

- 查：`asset-db` 查询 GLB / Prefab 是否存在（只读）；每批开始前扫目录名做排除检查（只读）。
- 建：场景脚本把 GLB 实例化成临时场景节点 → 主进程调官方
  `scene:create-prefab` 生成 Prefab → 删除临时节点。
- 验：每个 Prefab 查六项——asset-db 能查到 uuid、文件是合法 JSON 且为
  cc.Prefab 数组、GLB 文件头合法（glTF 2.0）、`.meta` 可读且主 uuid 与
  asset-db 一致、Prefab 内 `_mesh` 引用指向该 GLB 且 `@sub` 后缀是 `.meta`
  subMetas 的真实子资产、`__expectedType__` 含 Mesh；缺一项都算失败，
  结构不符算“无法判定”同样失败即停。网格所属节点名只作报告项，最终由
  人工确认步骤核对。
- 锁：试跑全流程通过、人工确认并写标记后才放行第 1 批；每批只认上一批的
  人工确认标记；批量失败即停；已存在且校验通过的跳过，已存在但校验失败的
  拒绝并提示人工删除。批量开始前重新验证上一批 Prefab：`asset-db` 里必须
  存在、uuid 与标记一致，任一不符都拒绝批量并提示重跑上一批。
  试跑与每批的标记都是两段式：脚本校验通过只写 `*-pending.json`（待确认
  记录，不是放行凭证）；人工在 Creator 内打开 Prefab 检查通过并截图留证后，
  点菜单 ⑧ 才写入 `*-passed.json`；下一批只认含 `humanConfirmed: true`
  的标记。
- 组装：按内置 `layout.json`（88 实例，源自 `level1-layout-v2-corrected.json`）在专用
  预览场景里建根节点 + 6 个分层父节点、摆放 Prefab 实例；缺 Prefab 的实例
  留空并记入 `assemble-last-run.json`，只算部分组装；重跑先删旧根节点再重摆。
- 运行锁：同一时间只允许一个菜单方法运行；运行中再次点击直接提示
  “正在运行，请等待本次结束”，运行结束（成功/失败/抛错）必释放锁。
- 失败处理：校验失败与未预期异常都返回结构化失败对象并写进
  `last-run.json` 运行报告；`createOnePrefab` 抛错时先尽力清理临时
  场景节点再返回失败，不出现无报告的静默失败。
- 安全门：登记路径——只允许完整绝对路径
  `D:\桌面文件\yang-liao-ge-jiang-v2-sheep-test-v1.1.4\yang-liao-ge-jiang-v2-sheep-test`；
  路径为空、读取失败、规范化失败、与登记值不匹配时一律拒绝运行
  （fail-closed）。排除检查——`level1/` 里出现 FX 预览件 / 羊 V2.1 即拒绝运行。
- 不做的事：不写 `.prefab` / `.scene` / `.meta` 文件、不写 UUID、
  不自动删除资产、不自动保存场景、不在登记路径外工程运行、不自动写
  试跑通过标记、不在游戏场景里组装、不改 LevelView / first-level.ts /
  GameFlow.ts、不碰羊模型。

## 附：文件清单

```
extension/
├── README-windows.md            # 本文件（Windows 操作说明）
├── checklist.md                 # 验证清单
└── ylgj-prefab-auto/            # 扩展本体（把这个文件夹拷进工程 extensions/）
    ├── package.json             # 扩展清单：菜单、消息、场景脚本注册
    ├── main.js                  # 主进程：试跑 / 分批 / 组装 / 标记门控 / 校验
    ├── scene.js                 # 场景脚本：实例化模型节点 / 删节点 / 组装 / 拆除 / 核对
    └── layout.json              # 内置布局数据：88 个运行时实例（源自 level1-layout-v2-corrected.json）
```

扩展运行后还会在 `ylgj-prefab-auto/` 目录内生成：
`last-run.json`（最近一次运行报告）、`trial-pending.json`（试跑待确认记录，
脚本校验通过时写，不是批量凭证）、`trial-passed.json`（试跑通过标记，
人工确认后才写，第 1 批放行凭证）、`batchN-pending.json`（第 N 批待确认记录）、
`batchN-passed.json`（第 N 批人工确认标记，下一批放行凭证）、
`assemble-last-run.json`（最近一次组装报告）。这些文件在扩展目录内，不进工程 `assets/`。
