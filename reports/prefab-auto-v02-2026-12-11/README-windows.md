# Prefab 自动化扩展 · Windows 操作说明

> 扩展：`ylgj-prefab-auto` v0.2.0（本文件夹内的 `ylgj-prefab-auto/` 子目录）
> 目标：把测试工程 `assets/resources/level1/` 下的 8 个 GLB 转成同名 Prefab，
> 供代码 `resources.load('level1/<名>', Prefab)` 加载。
> 适用：Cocos Creator **3.8.6**（`package.json` 里声明 `editor >= 3.8.0`）
> v0.2.0 改动：白名单安全门、模块级运行锁、`verifyPrefabFile` 异常兜底、
> 批量前重验试跑 Prefab、备用路径③暂时禁用（详见 §4、§7）。
> **本修订只经过静态检查（`node --check`），未在 Cocos Creator 3.8.6 上验证。**

## ⚠️ 先读：三条铁律

1. **只装测试工程，绝不装正式工程。**
   目标工程是 `yang-liao-ge-jiang-v2-sheep-test`。正式工程 `yang-liao-ge-jiang-v2`
   绝对禁止。扩展自带一道白名单安全门：只允许工程目录名恰好等于
   `yang-liao-ge-jiang-v2-sheep-test` 的测试工程；目录名不符、路径为空或
   读取失败时一律拒绝运行（fail-closed），但仍请人工确认当前打开的工程
   是测试工程。
2. **本扩展未在 Windows 实测过。**
   代码在本机只做过 `node --check` 语法检查（本机无 Creator，无法运行验证）。
   下面每一步都写了预期结果；凡是与预期不符的，停下，按“常见错误”处理，
   不要强行继续。
3. **扩展不写任何 `.prefab` / `.scene` / `.meta` 文件。**
   创建动作只调编辑器自身接口（`scene:create-prefab`），UUID 与 Prefab 文件
   内容一律由编辑器生成；扩展对 Prefab 文件只有只读校验。
   失败时扩展**不自动删除**任何资产，坏 Prefab 由人工按“回退”删除。

## 0. 前置条件

- [ ] 已打开测试工程（确认标题栏 / 工程路径是 `yang-liao-ge-jiang-v2-sheep-test`）。
- [ ] `assets/resources/level1/` 下 8 个 GLB 已导入：
      `ground-v4`、`floater-a-v4`、`crate-v4`、`floater-140`、`ground-140`、
      `ground-240`、`ground-360`、`ground-thin-240`（各对应同名 `.glb`）。
- [ ] 已备份测试工程（复制一份工程文件夹，或确认有可恢复的备份）。
      扩展本身不改玩法、不改场景、不自动保存场景，但备份是底线。
- [ ] 打开任意一个场景（例如测试工程的 Level1 场景）。
      扩展只借场景临时放一个模型节点，结束会删除；场景内容不受影响。

## 1. 安装

1. 把 `ylgj-prefab-auto/` **整个文件夹**复制到测试工程的 `extensions/` 目录下，
   即 `<测试工程>/extensions/ylgj-prefab-auto/`，里面应有 `package.json`、`main.js`、`scene.js`。
   （也可以用编辑器菜单 **扩展 → 扩展管理器 → 导入**，选择该文件夹。）
2. 重启 Cocos Creator（或在扩展管理器里刷新）。
3. 在扩展管理器 **项目**页找到 `ylgj-prefab-auto`，点**启用**。
4. 打开编辑器顶部菜单 **扩展**，应出现子菜单 **YLGJ Prefab Auto**，内含 4 项：
   ① 试跑 1 个 Prefab（ground-v4）／② 批量其余 7 个 Prefab／
   ③ 从场景节点生成 Prefab（已禁用，须另行批准——点它只会提示，不执行任何操作，见 §4）／
   ④ 清除试跑标记。

**预期结果：** 菜单出现；编辑器 Console 没有红色报错。
**若菜单没出现：** 见“常见错误 → 扩展加载失败”。

## 2. 试跑 1 个（必做，不可跳过）

1. 在编辑器里打开任意一个场景（保持打开状态，不要关闭）。
2. 打开 Console 面板（**开发者 → Console**，或 `Ctrl+Shift+I`），便于看日志。
3. 点菜单 **扩展 → YLGJ Prefab Auto → ① 试跑 1 个 Prefab（ground-v4）**。
4. 观察 Console 日志，预期依次出现（`[PrefabAuto]` 前缀）：

```
[PrefabAuto] 当前工程：<测试工程路径>（白名单校验通过）
[PrefabAuto] ==== 试跑开始：只做 ground-v4 一个 ====
[PrefabAuto] [trial] (1/1) 开始：ground-v4
[PrefabAuto] ground-v4：GLB uuid=<一串 uuid>
[PrefabAuto] ground-v4：临时场景节点已创建，uuid=<一串 uuid>（经 createNode 或 instantiate）
[PrefabAuto] ground-v4：Prefab 已生成，uuid=<一串 uuid>
[PrefabAuto] ground-v4：文件校验通过（<N> 字节，含模型引用）。
[PrefabAuto] ground-v4：临时场景节点已删除。
[PrefabAuto] [trial] ground-v4：成功
[PrefabAuto] ==== 试跑通过：ground-v4 Prefab 已生成并校验通过 ====
[PrefabAuto] 试跑标记已写入 trial-passed.json。
[PrefabAuto] 请先人工复核：双击 db://assets/resources/level1/ground-v4.prefab……
```

5. **人工复核（必须做完再跑批量）：**
   - Assets 面板出现 `assets/resources/level1/ground-v4.prefab`。
   - 双击它进入 Prefab 编辑模式：模型完整显示（地面块形状、贴图正常），
     没有缺失引用的红色报错。
   - 回到场景：Hierarchy 里没有残留名为 `ground-v4` 的临时节点。
   - 退出 Prefab 编辑模式，场景未被要求保存（扩展不自动保存场景；
     如编辑器提示场景有未保存改动，先检查改动是不是扩展留下的临时节点，
     确认无残留后再自行决定是否保存）。

**试跑通过的标准：** 上述日志齐全 + 人工复核通过。
扩展同时把试跑标记写进 `extensions/ylgj-prefab-auto/trial-passed.json`，
运行报告写进同目录的 `last-run.json`。这两份文件是批量放行的凭证，
不要手动改。

## 3. 批量其余 7 个

1. 确认试跑已通过且人工复核通过。
2. 点菜单 **扩展 → YLGJ Prefab Auto → ② 批量其余 7 个 Prefab**。
   批量开始前扩展会先重新验证试跑 Prefab：`asset-db` 里必须存在，且
   uuid 与 `trial-passed.json` 标记内记录的一致，再用文件校验复核一次；
   任一不符都拒绝批量并提示重跑试跑（见 §5）。
3. 预期日志：依次处理 `floater-a-v4`、`crate-v4`、`floater-140`、`ground-140`、
   `ground-240`、`ground-360`、`ground-thin-240`，每个都是
   “GLB uuid → 临时节点已创建 → Prefab 已生成 → 文件校验通过 → 临时节点已删除”，
   最后出现 `==== 批量全部通过：7 个 Prefab 已生成并逐个校验 ====`。
4. 逐个双击 7 个新 Prefab 人工复核（同试跑第 5 步）。
5. 按 `checklist.md` 做最后一项：**关闭重开工程**后，确认 8 个 Prefab 仍可用
   （Assets 面板里都在、双击能打开；有条件时跑一次 `resources.load` 验证）。

**批量中途失败时：** 扩展会在第一个失败处停下，不继续往下做。
已完成的几个不受影响；修好问题后重新点批量，已存在且校验通过的会自动跳过。
不要点 ④ 清除试跑标记（那只用于“想重跑试跑”的情况）。

## 4. 备用路径③：本版本已暂时禁用

菜单 ③“从场景节点生成 Prefab”在本版本（v0.2.0）**已禁用**：点它只会在
Console 提示“已禁用，须另行批准后才可启用”，不执行任何操作。

禁用原因（上轮审查发现的缺口，本版本未补齐、不承诺）：
- 无试跑门控：不检查 `trial-passed.json`，可绕过“先试跑 1 个”直接跑；
- 无失败即停：单个失败只记日志继续下一个，可能连错；
- 已存在 Prefab 跳过时不校验：只查 asset-db 有无 uuid，不读文件复核，
  坏 Prefab 会被当成通过；
- 无运行报告：不写 `last-run.json`，失败无据可查。

代码实现与本文档说明均保留，未删除。待另行批准、补齐上述四项后，
才能重新启用；启用前不要手动改代码绕过禁用。

全自动（①②）失败时，本版本改走“回退：全手动创建”（§6），不要等备用路径③。

## 5. 常见错误

| 现象（Console 日志 / 编辑器表现） | 原因 | 处理 |
|---|---|---|
| 扩展管理器里找不到扩展，或菜单没出现 | 文件夹放错位置 / `package.json` 有误 / 未启用 | 确认路径是 `<测试工程>/extensions/ylgj-prefab-auto/` 且内含 3 个文件；扩展管理器点启用；重启编辑器。仍不行：把 Console 报错原文记下来反馈，不要改代码硬试。 |
| `场景脚本无响应` | ① 没打开场景；② `scene.js` 未注册成功（`package.json` 的 `contributions.scene` 未被识别）；③ 版本差异 | 先打开一个场景重跑；仍失败则检查编辑器版本是否为 3.8.6，确认 `scene.js` 在扩展目录内。 |
| `没有打开的场景` | 试跑时没有打开任何场景 | 打开任意场景再跑。 |
| `场景脚本创建模型节点失败：该资源既无 createNode 方法、instantiate 也失败` | GLB 主资源类型不在扩展预期的两支内，或 `loadAny` 失败 | 备用路径③本版本已禁用，改走全手动回退（§6）。并把 GLB 在 Inspector 里的资源类型记下来反馈。 |
| `场景里已存在同名节点` | 上次试跑残留了临时节点，或场景里本来就有同名节点 | 在 Hierarchy 删除名为该 GLB 的节点后重跑。 |
| `超时：编辑器未生成 …prefab`（等了 15 秒） | `scene:create-prefab` 在 3.8.x 上被报告为 brittle（不可靠），本次未生效 | 先看 Assets 面板：Prefab 是否其实已生成只是查询滞后——若已生成且双击能打开，属查询时序问题，直接重跑试跑即可（注意：超时失败时试跑标记根本还没写入，不存在“删除试跑标记重跑”的操作，不要删标记）；若确实没生成，改走全手动回退（§6）。备用路径③本版本已禁用。 |
| `Prefab 已存在但文件校验失败`（如“文件内找不到模型 uuid 引用”） | 上次生成了一个坏 Prefab（空壳或没挂模型） | 按“回退”删掉该 Prefab 后重跑。扩展不会自动删它，也不会把坏的当成通过。 |
| `找不到 GLB：db://assets/resources/level1/xxx.glb` | GLB 未导入或路径不对 | 确认 8 个 GLB 在 `assets/resources/level1/` 下，名字与清单一致（区分大小写），等导入完成再跑。 |
| `批量被拒绝：没有试跑通过标记` | 未跑试跑，或标记被删 | 先跑 ① 试跑并通过。不要手动伪造 `trial-passed.json`。 |
| `批量被拒绝：asset-db 里找不到试跑 Prefab` / `uuid 已变化` / `文件复核失败` | 试跑 Prefab 被删、被重新生成替换，或文件损坏（批量开始前的重新验证发现与标记不一致） | 重跑 ① 试跑并通过（会重写标记），再跑批量。不要手动改 `trial-passed.json` 里的 uuid。 |
| `正在运行，请等待本次结束` | 上一次菜单操作还在运行中，又点了一次菜单 | 等本次运行结束（看 Console 日志出现成功/失败结论）再点。不要重复点击。 |
| `备用路径③已禁用，须另行批准后才可启用` | 点了菜单 ③（本版本已禁用） | 正常提示，不是故障。走主路径①②，或走全手动回退（§6）。 |
| 试跑通过但 `写试跑标记失败` | 扩展目录不可写 | 检查 `extensions/ylgj-prefab-auto/` 是否可写（是否以只读方式挂载/同步盘锁定），修好后重跑试跑。 |

## 6. 回退

**删已生成的坏 Prefab：**
在 Assets 面板右键点击该 `.prefab` → 删除；确认磁盘上
`assets/resources/level1/<名>.prefab` 已消失。扩展不自动删资产，
这一步必须人工做。

**清临时节点：**
Hierarchy 面板删除名为对应 GLB 的节点（如有残留）。

**清试跑标记（想重跑试跑时）：**
点菜单 ④ 清除试跑标记，或手动删除
`extensions/ylgj-prefab-auto/trial-passed.json`。

**全手动创建（扩展彻底不可用时）：**
1. 把 GLB 从 Assets 面板拖进场景；
2. 把场景里的模型根节点拖回 `assets/resources/level1/`；
3. 在弹出的命名框里改成与 GLB 同名（不要带 `.prefab` 后缀，编辑器会自动加）；
4. 双击生成的 Prefab，确认模型完整；
5. 删除场景里的临时节点；
6. 8 个逐个重复。做完后同样按 `checklist.md` 做“关闭重开工程”验证。

## 7. 扩展到底做了什么（审计用，一句话版）

- 查：`asset-db` 查询 GLB / Prefab 是否存在（只读）。
- 建：场景脚本把 GLB 实例化成临时场景节点 → 主进程调官方
  `scene:create-prefab` 生成 Prefab → 删除临时节点。
- 验：每个 Prefab 查三项——asset-db 能查到 uuid、文件是合法 JSON、
  文件内含模型 uuid 引用；缺一项都算失败，失败即停。
- 锁：试跑 1 个通过并写标记后才放行批量；批量失败即停；已存在且
  校验通过的跳过，已存在但校验失败的拒绝并提示人工删除。
  批量开始前重新验证试跑 Prefab：`asset-db` 里必须存在、uuid 与标记
  一致、文件复核通过，任一不符都拒绝批量并提示重跑试跑。
- 运行锁：同一时间只允许一个菜单方法运行；运行中再次点击直接提示
  “正在运行，请等待本次结束”，运行结束（成功/失败/抛错）必释放锁。
- 失败处理：校验失败与未预期异常都返回结构化失败对象并写进
  `last-run.json` 运行报告；`createOnePrefab` 抛错时先尽力清理临时
  场景节点再返回失败，不出现无报告的静默失败。
- 备用路径③本版本已禁用：点菜单 ③ 只提示、不执行；代码保留待批准启用。
- 安全门：白名单——只允许工程目录名恰好等于
  `yang-liao-ge-jiang-v2-sheep-test` 的测试工程；目录名不符、路径为空
  或读取失败时一律拒绝运行（fail-closed）。
- 不做的事：不写 `.prefab` / `.scene` / `.meta` 文件、不写 UUID、
  不自动删除资产、不自动保存场景、不在白名单外工程运行。

## 附：文件清单

```
prefab-auto/
├── README-windows.md            # 本文件（Windows 操作说明）
├── checklist.md                 # 验证清单
└── ylgj-prefab-auto/            # 扩展本体（把这个文件夹拷进工程 extensions/）
    ├── package.json             # 扩展清单：菜单、消息、场景脚本注册
    ├── main.js                  # 主进程：试跑 / 批量 / 备用 / 标记门控 / 校验
    └── scene.js                 # 场景脚本：实例化模型节点 / 删节点 / 按名查找
```

扩展运行后还会在 `ylgj-prefab-auto/` 目录内生成：
`last-run.json`（最近一次运行报告）、`trial-passed.json`（试跑通过标记，
批量放行凭证）。这两个文件在扩展目录内，不进工程 `assets/`。
