# 单资产试验包 · Windows 试跑步骤

> 试验扩展：`ylgj-scene-trial` v0.1.0（本文件夹内的 `ylgj-scene-trial/` 子目录）
> 目标：**只做 ground-v4 一个资产**，从导入、建 Prefab、摆 6 个实例、核对、
> 回退演练全流程可跑。试验包通过是跑正式扩展批量与完整组装的前提，不是可选项。
> 适用：Cocos Creator **3.8.6**（`package.json` 里声明 `editor >= 3.8.0`）
> 来源：由正式扩展 `ylgj-prefab-auto` v0.4.0 裁剪而来（同一份创建 / 校验 /
> 安全门 / 运行锁 / 组装代码，只删批量与分批确认部分）；包名不同，可与正式
> 扩展同时装在 `extensions/` 里，但同一时间只跑一个。
> **本试验包只经过静态检查（`node --check`），未在 Cocos Creator 3.8.6 上验证。**
> 样板图准绳：7 张样板图是最终美术目标；试验包只摆地面，对照的是图 1/图 2
> 的地面三层结构与草顶配色（对照表见 `expected-results-trial.md` §3），
> 不对照羊、弹簧、抛物线、旗——试验包不含这些资产，不得写成已对照。

## ⚠️ 先读：三条铁律

1. **只装测试工程，绝不装正式工程。**
   目标工程是登记的完整路径
   `D:\桌面文件\yang-liao-ge-jiang-v2-sheep-test-v1.1.4\yang-liao-ge-jiang-v2-sheep-test`。
   正式工程绝对禁止。扩展自带一道登记路径安全门：只允许该完整绝对路径；
   路径为空、读取失败、规范化失败、路径与登记值不匹配时一律拒绝运行
   （fail-closed），但仍请人工确认当前打开的工程是测试工程。
2. **本试验包未在 Windows 实测过。**
   代码在本机只做过 `node --check` 语法检查（本机无 Creator，无法运行验证）。
   下面每一步都写了预期结果；凡是与预期不符的，停下，按“常见错误”处理，
   不要强行继续。
3. **试验包不写任何 `.prefab` / `.scene` / `.meta` 文件。**
   创建动作只调编辑器自身接口（`scene:create-prefab`），UUID 与 Prefab 文件
   内容一律由编辑器生成；试验包对 Prefab 文件只有只读校验。
   失败时试验包**不自动删除**任何资产，坏 Prefab 由人工按“回退”删除。

## 0. 前置条件

- [ ] 已打开测试工程（确认标题栏 / 工程路径是登记的完整路径，见上条铁律 1）。
- [ ] 已备份测试工程（复制一份工程文件夹，或确认有可恢复的备份）。
- [ ] `assets/resources/level1/ground-v4.glb` 已导入（试验包只用这一个 GLB；
      其余 28 个 GLB 不用提前拷入，试验包的资产表里没有它们）。
- [ ] `assets/resources/level1/` 里**没有**以下严禁导入的文件：
      `blob-shadow-preview.glb`、`parabola-preview.glb`、`dust-puff-preview.glb`、
      羊 V2.1 相关 GLB。试验包开始前会扫目录名，命中任一即拒绝运行。
- [ ] 已新建专用预览场景 `level1-assembly-preview`（File → New Scene，
      保存在 `assets/level1-assembly-preview.scene`，空场景即可；编辑器新建
      场景自带的 Main Camera / Main Light 保留不动）。试跑只在该场景里摆实例，
      游戏场景（Level1）绝不用于试跑。

## 1. 安装

1. 把 `ylgj-scene-trial/` **整个文件夹**复制到测试工程的 `extensions/` 目录下，
   即 `<测试工程>/extensions/ylgj-scene-trial/`，里面应有 `package.json`、
   `main.js`、`scene.js`、`layout-trial.json`。
2. 重启 Cocos Creator（或在扩展管理器里刷新）。
3. 在扩展管理器 **项目**页找到 `ylgj-scene-trial`，点**启用**。
4. 打开编辑器顶部菜单 **扩展**，应出现子菜单 **YLGJ Scene Trial**，内含 4 项：
   ① 试跑全流程（ground-v4）／② 拆除预览组装／③ 人工确认试跑通过／
   ④ 清除试跑标记。

**预期结果：** 菜单出现；编辑器 Console 没有红色报错。
**若菜单没出现：** 见“常见错误”。

## 2. 试跑全流程

1. 在编辑器里打开专用预览场景 `level1-assembly-preview`（保持打开状态，不要关闭）。
2. 打开 Console 面板（**开发者 → Console**，或 `Ctrl+Shift+I`），便于看日志。
3. 点菜单 **扩展 → YLGJ Scene Trial → ① 试跑全流程（ground-v4）**。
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

   试跑摆的 6 个实例：G1×4（中心 x=200/600/1000/1400）、G5（2200）、
   G6（3320），底面 y=-60，分层 `L2_Terrain`。试跑组装时**不会**出现
   其余资产缺 Prefab 的 warn（试验包的布局表里只有 ground-v4）。
   试跑中途（核对通过后、回退演练前）请在预览场景里目视核对 6 个地面块：
   位置与尺寸与 layout-trial.json 一致、四块 G1 平铺无重叠无大缝、
   对照样板图 1/图 2 的地面三层结构（亮绿草顶 + 橙棕土层 + 灰岩底）。

5. **强制人工检查（必须做完，再点菜单 ③；不做完不得跑正式扩展的批量）：**
   - Assets 面板出现 `assets/resources/level1/ground-v4.prefab`。
   - 双击它进入 Prefab 编辑模式：模型完整显示（地面块形状、贴图正常），
     没有缺失引用的红色报错；对照样板图 1/图 2 的地面三层结构确认配色与
     结构一致（对照表见 `expected-results-trial.md` §3）。
   - 确认引用网格正确：Prefab 内挂的网格就是 `ground-v4` 这个 GLB 的网格
     （对照 Console 日志与 `last-run.json` 里记录的网格所属节点名；
     若日志提示“网格所属节点名与 GLB 名不一致”，须逐项核对，确认无误才继续）。
   - 回到预览场景：Hierarchy 里没有残留名为 `ground-v4` 的临时节点，也没有
     残留的 `Level1_Assembly_Preview` 根节点（回退演练已拆除）。
   - 退出 Prefab 编辑模式，场景未被要求保存（试验包不自动保存场景；
     如编辑器提示场景有未保存改动，先检查改动是不是试验包留下的临时节点，
     确认无残留后再自行决定是否保存）。
   - **截图留证**：保存两张截图（Prefab 编辑模式下模型正常显示的画面；
     Console 里“试跑全流程通过”的日志），存在工程以外的位置。
   - 做完以上全部后，点菜单 **③ 人工确认试跑通过**：Console 出现
     “人工确认已记录”，试验包把试跑标记写进
     `extensions/ylgj-scene-trial/trial-passed.json`，同时删除
     `trial-pending.json`。**在点 ③ 之前，任何人、任何脚本都不得声称
     试跑已通过。**

**试跑通过的标准：** 上述日志齐全 + 6 实例核对通过 + 回退演练通过 +
强制人工检查通过 + 菜单 ③ 已点。试验包同时把运行报告写进同目录的
`last-run.json`，把待确认记录写进 `trial-pending.json`。
`trial-passed.json` 只有人工确认后才写，不要手动改这三个文件。

**试跑通过后：** 试验包的任务即完成。请改用正式扩展 `ylgj-prefab-auto`
v0.4.0 跑批量（第 1–4 批）与完整组装；不要用试验包跑其余资产
（试验包的资产表里只有 ground-v4）。正式扩展的试跑（菜单 ①）与试验包
同一流程，重跑一次作为正式扩展的试跑门控（试验包的标记不通用）。

## 3. 拆除预览组装（菜单 ②）

- 试跑已自动拆除；菜单 ② 用于“试跑中途停下、场景里残留组装根节点”时
  手动拆除：点菜单 ②，Console 出现“预览组装已拆除”，Hierarchy 里
  `Level1_Assembly_Preview` 已消失；Prefab 与 GLB 不受影响。

## 4. 常见错误

| 现象（Console 日志 / 编辑器表现） | 原因 | 处理 |
|---|---|---|
| 扩展管理器里找不到扩展，或菜单没出现 | 文件夹放错位置 / `package.json` 有误 / 未启用 | 确认路径是 `<测试工程>/extensions/ylgj-scene-trial/` 且内含 4 个文件；扩展管理器点启用；重启编辑器。仍不行：把 Console 报错原文记下来反馈，不要改代码硬试。 |
| `场景脚本无响应` | ① 没打开场景；② `scene.js` 未注册成功；③ 版本差异 | 先打开预览场景重跑；仍失败则检查编辑器版本是否为 3.8.6，确认 `scene.js` 在扩展目录内。 |
| `当前场景是“……”不是专用预览场景` | 打开的不是 `level1-assembly-preview` | 试跑只在预览场景里摆实例；打开预览场景后再跑，不要在游戏场景里跑。 |
| `场景脚本创建模型节点失败：该资源既无 createNode 方法、instantiate 也失败` | GLB 主资源类型不在试验包预期的两支内，或 `loadAny` 失败 | 改走全手动回退（见 §5）。并把 GLB 在 Inspector 里的资源类型记下来反馈。 |
| `场景里已存在同名节点` | 上次试跑残留了临时节点，或场景里本来就有同名节点 | 在 Hierarchy 删除名为 `ground-v4` 的节点后重跑。 |
| `超时：编辑器未生成 …prefab`（等了 15 秒） | `scene:create-prefab` 在 3.8.x 上被报告为 brittle，本次未生效 | 先看 Assets 面板：Prefab 是否其实已生成只是查询滞后——若已生成且双击能打开，直接重跑试跑即可（超时失败时试跑标记根本还没写入，不要删标记）；若确实没生成，改走全手动回退（§5）。 |
| `Prefab 已存在但文件校验失败` | 上次生成了一个坏 Prefab（空壳或没挂模型） | 按“回退”删掉该 Prefab 后重跑。试验包不会自动删它，也不会把坏的当成通过。 |
| `找不到 GLB：db://assets/resources/level1/ground-v4.glb` | GLB 未导入或路径不对 | 确认 `ground-v4.glb` 在 `assets/resources/level1/` 下，等导入完成再跑。 |
| `已拒绝：assets/resources/level1/ 里发现严禁导入的文件` | level1/ 里有 FX 预览件或羊 V2.1 的 GLB | 人工把该文件移出 `level1/` 目录后再跑。不要改试验包代码绕过排除检查。 |
| `试跑失败：ground-v4 实例应摆 6 个，实际摆了 N 个` | 组装步骤异常（某实例加载/实例化失败） | 检查 Console 与 `last-run.json` 里的 errors；拆除预览组装后重跑试跑。 |
| `试跑失败：回退演练未确认拆除` | 组装根节点删除后仍能查到 | 在 Hierarchy 面板人工检查名为 `Level1_Assembly_Preview` 的节点是否残留，手动删除后再重跑试跑。 |
| `人工确认被拒绝：没有待确认的试跑记录` | 未跑试跑 ①，或待确认记录被删 | 先跑 ① 试跑并通过，再点 ③。 |
| `人工确认被拒绝：试跑 Prefab 已不存在或 uuid 已变化` | 确认前 Prefab 被删 / 重建 | 重跑 ① 试跑并通过后再确认。 |
| `当前工程路径“……”不在登记的测试工程路径内` | 打开的工程不是登记路径的测试工程 | 确认打开的是登记路径的测试工程；若工程已移动 / 重命名，须更新登记值并重新审核（不得自行改了就用）。 |
| `无法判定：GLB .meta 文件不存在` | GLB 未导入完成或 `.meta` 缺失 | 在 Creator 内确认该 GLB 已正常导入（`.meta` 由导入生成）；不要手动伪造 `.meta`。 |
| `无法判定：……（结构与假设不符）` | 真实 `.meta` 结构与试验包假设不符 | 停止，把该 GLB 的 `.meta` 文件内容留证反馈，待修订后再试；不要改代码硬试。 |
| `GLB 文件头校验失败` | GLB 文件损坏或不是 glTF 2.0 | 重新导入该 GLB；仍失败则把文件留证反馈。 |
| `正在运行，请等待本次结束` | 上一次菜单操作还在运行中，又点了一次菜单 | 等本次运行结束再点。不要重复点击。 |

## 5. 回退

**删已生成的坏 Prefab：**
在 Assets 面板右键点击 `ground-v4.prefab` → 删除；确认磁盘上
`assets/resources/level1/ground-v4.prefab` 已消失。试验包不自动删资产，
这一步必须人工做。

**清临时节点：**
Hierarchy 面板删除名为 `ground-v4` 的节点（如有残留）。

**拆除预览组装：**
点菜单 ② 拆除预览组装；或在 Hierarchy 面板删除
`Level1_Assembly_Preview` 根节点。

**清试跑标记（想重跑试跑时）：**
点菜单 ④ 清除试跑标记，或手动删除
`extensions/ylgj-scene-trial/trial-passed.json` 与
`extensions/ylgj-scene-trial/trial-pending.json`。

**全手动创建（试验包彻底不可用时）：**
1. 把 `ground-v4.glb` 从 Assets 面板拖进场景；
2. 把场景里的模型根节点拖回 `assets/resources/level1/`；
3. 在弹出的命名框里改成 `ground-v4`（不要带 `.prefab` 后缀，编辑器会自动加）；
4. 双击生成的 Prefab，确认模型完整；
5. 删除场景里的临时节点。
   做完后同样按 `checklist-trial.md` 做“关闭重开工程”验证。

## 附：文件清单

```
trial/
├── README-windows-trial.md      # 本文件（Windows 试跑步骤）
├── expected-results-trial.md    # 预期结果与判定标准（成功/失败各什么样）
├── checklist-trial.md           # 检查清单
└── ylgj-scene-trial/            # 试验扩展本体（把这个文件夹拷进工程 extensions/）
    ├── package.json             # 扩展清单：菜单、消息、场景脚本注册
    ├── main.js                  # 主进程：试跑全流程 / 拆除 / 确认 / 校验
    ├── scene.js                 # 场景脚本：实例化模型节点 / 删节点 / 组装 / 拆除 / 核对
    └── layout-trial.json        # 内置布局数据：6 个 ground-v4 实例
```

试验包运行后还会在 `ylgj-scene-trial/` 目录内生成：
`last-run.json`（最近一次运行报告）、`trial-pending.json`（试跑待确认记录）、
`trial-passed.json`（试跑通过标记，人工确认后才写）。这些文件在扩展目录内，
不进工程 `assets/`。
