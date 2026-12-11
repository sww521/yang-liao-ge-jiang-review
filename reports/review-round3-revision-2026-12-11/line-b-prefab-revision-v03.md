# 线 B · Prefab 自动化扩展修订 v0.3.0

> 任务：《羊了个犟》第三轮复审 · 线 B（Prefab 扩展安全修订 v0.3.0）
> 日期：2026-12-11
> 基线：v0.2.0（`hidden_files/prefab-auto-v02-2026-12-11/`）
> 修订版：v0.3.0（`hidden_files/prefab-auto-v03-2026-12-11/`）
> 状态：**只经过静态检查（`node --check`）与 Mock 冒烟测试，未在 Cocos Creator 3.8.6 上验证**（见 §5）
> 边界：本轮**未推送任何公开仓库**（无 push-files、无 Release）（撰写时状态；09:33 用户令推送后已推送，提交 af180802）；未访问正式工程；未修改测试工程；未安装、未运行 Prefab 扩展；未执行任何 Windows Creator 操作。

> **更正（2026-12-11 09:33 用户令推送后）**：本文件撰写时（2026-12-11 约 09:18–09:29）“本轮未推送任何公开仓库 / 未推送仓库”的陈述在撰写时为真。用户于 2026-12-11 09:33 明确令“推到仓库包括报告后发我链接”，该明确指令覆盖了当时的推送暂停；推送执行于 09:33–09:48。本章节与 v0.3.0 扩展 5 个文本文件已进入公开仓库提交 `af1808026c28396f607bd12ed389258ff6fcf5e6`（提交信息“第三轮复审执行报告及全部交付物（供 ChatGPT 统一审核）”），审查仓库内位置 `reports/line-b-prefab-revision-v03.md` 与 `reports/prefab-auto-v03-2026-12-11/`，GitHub API 核实远程 Blob SHA 与本地一致。本文件凡“未推送”类陈述，一律理解为撰写时状态，不再表示最终状态。本更正不改变 v0.3.0 任何代码、修订内容与验证结论；v0.3.0 仍只经过静态检查与 Mock，未在 Cocos Creator 3.8.6 上验证，试跑仍须 ChatGPT 审核同意后由用户在 Windows 上做。


## 证据分级

- **[已确认]**：`node --check` 通过、SHA-256 核对、grep 核对、Mock 冒烟测试 15/15 通过（见 §2、§3）；8 个 GLB 文件头合法（见 §1 修订 5）；真实 Prefab 文件结构核对（见 §1 修订 5）。
- **[静态推断]**：代码审查得出的结论（如“锁必释放”“校验失败必停”），未经编辑器运行证实。
- **[假设/未验证]**：`.meta` 结构假设（顶层 uuid、subMetas 对象、子资产键为 `@<5位>` 形、每项含字符串 uuid）——Linux 端一个真实 `.glb.meta` 都没有，未能以真实文件核对；代码把每条假设写成结构断言，不符即返回“无法判定”并停止（见 §1 修订 5、§4 风险 2）。
- **[待验证]**：一切须在 Cocos Creator 3.8.6 上验证的事项（见 §5），须 ChatGPT 审核同意后由用户在 Windows 上试跑。
- **[待决策]**：登记路径是否仍有效、名称核对规则是否收紧、`.meta` 假设首次试跑后的修订（见 §5、§6）。

## 0. 交付物与布局说明

| 文件 | v0.2.0 | v0.3.0 |
|---|---|---|
| `ylgj-prefab-auto/main.js` | 563 行 | **916 行**（修订） |
| `ylgj-prefab-auto/scene.js` | 138 行 | 138 行（**未动**，SHA 与 v0.2.0 / v0.1.0 逐字节一致） |
| `ylgj-prefab-auto/package.json` | `version 0.2.0`，菜单 4 项 | `version 0.3.0`，菜单 **5 项**（新增菜单 ⑤） |
| `README-windows.md` | 203 行 | **244 行**（修订） |
| `checklist.md` | 112 行 | **149 行**（修订） |

布局与 v0.2.0 相同（沿用 v0.1.0 的实际布局：文档在扩展目录的上一级）：

```
hidden_files/prefab-auto-v03-2026-12-11/
├── README-windows.md            # 修订版操作说明
├── checklist.md                 # 修订版验证清单
└── ylgj-prefab-auto/            # 扩展本体（拷进工程 extensions/ 的文件夹）
    ├── package.json             # version 0.3.0，菜单 5 项
    ├── main.js                  # 修订版主进程
    └── scene.js                 # 与 v0.2.0 / v0.1.0 逐字节一致
```

边界遵守：只复制并修订了上述目录，未访问正式工程、未修改测试工程（只读读取
8 个 GLB 文件头与 1 个真实 Prefab 文件，未写测试工程任何文件）、未覆盖
v0.2.0 / v0.1.0 原件、未创建 Prefab、未运行 Creator、未执行 Windows 操作、
未推送仓库（撰写时状态；09:33 用户令推送后已推送，提交 af180802）。Mock 测试在 `/tmp` 内进行，交付目录无运行残留文件。

## 1. 逐项差异

### 修订 1 — 安全门由目录名白名单改为完整规范化绝对路径登记

- **文件**：`ylgj-prefab-auto/main.js`
- **位置**：登记常量 `main.js:58-60`；规范化函数 `normalizeProjectPathForCompare()` `main.js:126-152`；`projectGuard()` `main.js:154-188`；头注释 `main.js:8-10`、`:108-125`
- **改前**（v0.2.0）：
  - `const ALLOWED_PROJECT_DIR = 'yang-liao-ge-jiang-v2-sheep-test';`（目录名白名单常量）
  - `projectGuard()` 只比 `path.basename()` 与白名单是否精确相等；同名不同路径的工程会被放行。
- **改后**（v0.3.0）：
  - `const ALLOWED_PROJECT_PATHS = ['D:\\桌面文件\\yang-liao-ge-jiang-v2-sheep-test-v1.1.4\\yang-liao-ge-jiang-v2-sheep-test'];`（完整绝对路径登记，目前只登记一条）
  - 登记值来源：此前多轮记录的用户 Windows 测试工程路径；**Linux 端无法核实该路径在用户机器上是否仍有效**——代码注释（`main.js:55-57`）与 README 铁律 1 均已写清来源并标注“若用户移动 / 重命名测试工程，须更新登记值并重新审核，不得自行改了就用”。
  - 新增 `normalizeProjectPathForCompare(p)`，两侧都规范化后再比较：
    1. 非字符串 / 空串 → 返回 `null`（调用方拒绝）；
    2. 先过 `path.normalize`，再把 `/` 一律转 `\`（Windows 规范形式）；
    3. 折叠连续分隔符；开头的 UNC 前缀 `\\` 只保留恰好两个反斜杠；
    4. 去尾部斜杠（盘符根 `D:\` 与 UNC 根 `\\server\share\` 除外）；
    5. 转小写后比较（Windows 下大小写不敏感，含盘符大小写）。
    6. 形状检查：必须是 Windows 绝对路径形（盘符根 `D:\...` 或 UNC `\\server\share\...`）；相对路径、裸目录名一律返回 `null`。
  - `projectGuard()` 改为四段 fail-closed：
    1. 读 `Editor.Project.path` 抛错 → 拒绝；
    2. 路径为空 → 拒绝；
    3. 规范化返回 `null`（规范化失败 / 不是 Windows 绝对路径）→ 拒绝；
    4. 规范化后与登记值逐条比对，无一相等 → 拒绝（报错写明实际路径与“不在登记内”）。
    仅规范化后等于登记值时放行，日志为 `当前工程：<路径>（登记路径校验通过）`。
  - v0.2.0 的 `ALLOWED_PROJECT_DIR` 常量**已删除**，全目录 grep 0 处（见 §2.2；“白名单”三字只剩历史说明文字，如“v0.2.0 的目录名白名单已删除”，无可执行逻辑）。
- **调用点覆盖**：`projectGuard()` 现有四个调用点——`trialRunImpl`（`main.js:695`）、`batchRunImpl`（`main.js:730`）、新增的 `confirmTrialImpl`（`main.js:785`）、`fromSceneNodeImpl`（`main.js:823`，仍在禁用检查之后）。`resetTrial`（只删扩展目录内的标记文件，不碰工程）未加守门，沿用 v0.2.0 的处理（见 §4 风险 7）。
- **影响**：正式工程、同名其他工程、未打开工程、路径读取异常、相对路径、裸目录名一律拒绝运行；测试工程改名 / 移动 / 用 UNC 或 8.3 短文件名打开时会被误拒（见 §4 风险 1）。

### 修订 2 — 仅允许明确登记的测试工程路径，其他一律拒绝

- **文件**：`ylgj-prefab-auto/main.js`
- **位置**：`ALLOWED_PROJECT_PATHS`（`main.js:58-60`）、`projectGuard()`（`main.js:154-188`）
- **内容**：与修订 1 同一处改动，本条单独列出以对应任务要求：登记表是“允许清单”而非“禁止清单”，不在表内的任何路径（包括正式工程、其他测试工程副本、其他盘符、UNC 路径）一律拒绝，不存在“默认放行”的分支。登记表目前只有一条；新增登记路径须改代码并重新审核（代码注释与 README 已写明）。
- **影响**：见修订 1。

### 修订 3 — 路径为空、读取失败、规范化失败、路径不匹配时一律拒绝（fail-closed）

- **文件**：`ylgj-prefab-auto/main.js`
- **位置**：`projectGuard()` `main.js:154-188`；`normalizeProjectPathForCompare()` `main.js:126-152`
- **改前**（v0.2.0）：三段 fail-closed（读取失败 / 为空 / 目录名不符）。
- **改后**（v0.3.0）：四段 fail-closed，新增“规范化失败”一段：
  - `path.normalize` 抛错（如路径含非法字符）→ `normalizeProjectPathForCompare` 返回 `null` → 拒绝；
  - 非字符串 / 空串 → 返回 `null` → 拒绝；
  - 规范化后不是 Windows 绝对路径形（相对路径、裸目录名——含 v0.2.0 的白名单值本身）→ 返回 `null` → 拒绝；
  - 与登记值不匹配 → 拒绝。
  - 四段均有独立报错文案，日志可区分是哪一段拒绝的。
- **影响**：fail-closed 覆盖面扩大；代价是异常路径一律不可用，须人工确认路径无误（见 §4 风险 1）。

### 修订 4 — 路径比较的大小写、分隔符、尾部斜杠处理（逐项说明）

- **文件**：`ylgj-prefab-auto/main.js`
- **位置**：`normalizeProjectPathForCompare()` `main.js:126-152`
- **逐项处理方式**（均已在代码注释 `main.js:108-125` 中写明）：

| 维度 | 处理方式 | 证据 / 状态 |
|---|---|---|
| 大小写（含盘符大小写） | 比较前两侧一律转小写（`toLowerCase()`）；Windows 文件系统本身大小写不敏感，同一文件夹的大小写变体视为同一路径 | **[已确认]** 逻辑正确；Mock T2（小写盘符 `d:\...`）通过（见 §2.3） |
| 分隔符 `\` 与 `/` | 先过 `path.normalize`，再把 `/` 一律转 `\`；两侧同一规则处理后再比较 | **[已确认]** 逻辑正确；Mock T1（`D:/...` 斜杠形）守门通过（见 §2.3）。注意：Mock 中斜杠形路径在 Linux 下无法解析磁盘路径（见 §2.3 说明），守门本身已验证通过 |
| 尾部斜杠 | 折叠连续分隔符时去掉尾部空段；盘符根 `D:\` 与 UNC 根 `\\server\share\` 除外 | **[已确认]** 逻辑正确；Mock T2（尾部斜杠）守门通过（见 §2.3） |
| 连续分隔符 | `split('\\')` 后跳过空段再 `join`，多余分隔符被折叠 | **[静态推断]** 代码审查可证，未单独设 Mock 用例 |
| UNC 路径 | 识别 `\\` 开头并保留恰好两个反斜杠；但 UNC 路径**未登记**，故用 UNC 打开同一工程会被拒绝（fail-closed，属预期行为） | **[未验证]** UNC 实际表现未在 Windows 验证；拒绝是设计意图，见 §4 风险 1 |
| 8.3 短文件名（如 `XXXX~1`） | 不做短文件名展开；短文件名形与登记的长路径形不同，会被拒绝，须用登记的长路径打开工程 | **[未验证]** 未在 Windows 验证短文件名实际形态；拒绝是设计意图，见 §4 风险 1 |
| 大小写不敏感比较的风险 | 可能放行同名不同大小写的路径——在 Windows 上那就是同一文件夹，无安全差别 | **[已确认]** 推理成立（Windows 文件系统大小写不敏感是既定事实）；不构成放行不同工程 |
| 符号链接 / 目录联接（junction） | 不解析链接目标；经链接打开测试工程时路径字符串不同，会被拒绝 | **[未验证]** 未在 Windows 验证其实际表现，见 §4 风险 1 |
| 相对路径 / 裸目录名 | 形状检查直接返回 `null` → 拒绝 | **[已确认]** Mock T5（裸目录名 `yang-liao-ge-jiang-v2-sheep-test`）被拒绝（见 §2.3） |

### 修订 5 — Prefab 文件校验加强：GLB 文件头 + `.glb.meta` 子资产交叉核对

- **文件**：`ylgj-prefab-auto/main.js`
- **位置**：
  - `UUID_RE`：`main.js:249`
  - `checkGlbFile()`：`main.js:251-279`
  - `readAndValidateGlbMeta()`：`main.js:281-328`
  - `collectPrefabRefs()`：`main.js:330-384`
  - `verifyPrefabFile()`（重写）：`main.js:386-468`
  - `verifyPrefabFileSafe()`：`main.js:470-478`（未变，仍是唯一对外入口；业务调用点仍为 4 处：`main.js:515` 步骤 2、`main.js:587` 步骤 6、`main.js:759` 批量重验、`main.js:869` 备用路径③）
  - 磁盘路径助手 `glbDiskPath()` / `glbMetaDiskPath()`：`main.js:243-247`（新增，`prefabDiskPath()` 未变）
  - 步骤 2 / 步骤 6 的名称提示：`main.js:522`、`main.js:596`（`check.note` 为非空时记 `warn`）
- **改前**（v0.2.0）：三项校验——asset-db 能查到 uuid、文件是合法 JSON、文件文本内含 GLB uuid 子串（`text.indexOf(glbUuid)`）。子串匹配可能误判：uuid 出现在无关字段里也会通过；反之，Prefab 引用的是网格子资产 uuid 而非模型主资产 uuid 时也可能漏判。
- **改后**（v0.3.0）：六项校验，任一失败或无法判定都返回 `ok: false`（无法判定另带 `indeterminate: true`），调用方必须停止，不得留通过标记：
  1. Prefab 文件存在；
  2. 合法 JSON 且为 cc.Prefab 数组（首元素 `__type__` 为 `cc.Prefab`）；
  3. GLB 文件可解析——glTF 2.0 文件头校验（magic `'glTF'`、版本 2、头内长度 == 文件大小），不是完整解析；
  4. `.glb.meta` 可读且结构符合假设、主 uuid 与 asset-db 查到的 GLB uuid 一致；
  5. Prefab 内至少一个 `_mesh` 引用指向该 GLB（base uuid 一致），且其 `@sub` 后缀是 `.meta` subMetas 的真实子资产键（交叉核对），`__expectedType__` 含 `'Mesh'`；
  6. 名称：记录网格所属节点名并比对 GLB 名——只作“报告项”（见下文“名称核对的边界”），脚本不凭名称放行、也不凭名称否决。
- **校验依据的实际读取情况（本轮最重要的一点，必须如实写）**：
  - **`.meta` 真实结构未能读到。** 任务要求“以测试工程内真实的 8 个 GLB `.meta` 文件为准，先实际读出 `.meta` 的真实结构再写校验逻辑”。实际核查结果：测试工程 `~/workspace/cocos/yang-liao-ge-jiang-v2-sheep-test/assets/resources/level1/` 下只有 8 个 `.glb` 文件，**0 个 `.glb.meta` 文件**（`find` 计数为 0；目标工作区内同样 0 个 `.glb.meta`；测试工程 `.gitignore` 并不排除 `.meta`，缺失的原因是 Linux 端这份测试工程是未经过 Creator 导入的原始资产拷贝，`.meta` 由 Creator 在 Windows 导入时生成）。因此 **`.meta` 结构假设未经真实文件核对**，以下每条假设都标注 **[假设/未验证]**，代码把它们写成结构断言，不符即返回“无法判定”并停止：
    - 顶层 `uuid` 为字符串（且须等于 asset-db 的 GLB uuid）；
    - `subMetas` 为非空对象；
    - 子资产键为 `@<5位>` 形（代码同时接受去 `@` 前缀的键形）；
    - 每项为对象且含合法格式字符串 `uuid`（`UUID_RE` 校验）。
    - 顶层 `uuid` / `subMetas` 的存在性有二手资料佐证（Cocos Creator 资产管线文档：`.meta` 含 `ver` / `importer` / `uuid` / `subMetas` 等字段；第三方 Cocos 工程检查工具说明 `.meta` 递归索引主 uuid 与 subMetas 子资产），但 GLB 专用的 subMetas 字段细节未从权威来源核实到，仍属 **[假设/未验证]**。
  - **Prefab 结构已用真实文件核对 [已确认]。** 目标工作区真实 Prefab 文件 `files/fluffy-sheep-runtime-prefab-intro-fix-2026-12-09.prefab`（SHA-256 `dfe9b7bb365e71a61537636a97c0cef4482c61256a413d933589add19572c844`，89,768 字节，172 个数组元素）实测：
    - 顶层为 JSON 数组，首元素 `__type__` 为 `cc.Prefab`；
    - 41 处不同 `__uuid__` 引用**全部**为 `"<uuid>@<5位子键>"` 形，无一处是裸 uuid；
    - `_mesh` 字段的 `__expectedType__` 为 `cc.Mesh`（`cc.SkinnedMeshRenderer` 组件实测）；
    - 节点与组件间用 `__id__`（数组下标）互指，节点 `_components` 含组件下标。
    - `collectPrefabRefs()` 按此结构实现：先建“组件下标 → 所属节点名”映射，再递归收集引用；`_mesh` 键下的引用即网格引用，附带所属节点名。
  - **GLB 文件头已用真实文件核对 [已确认]。** Linux 端测试工程内 8 个 GLB 全部为合法 glTF 2.0 文件头（magic `'glTF'`、版本 2、头内长度 == 文件大小），SHA-256 如下：

    | GLB | SHA-256（前 8 位） | 大小（字节） | 文件头 |
    |---|---|---|---|
    | `crate-v4.glb` | `de86068f…` | 197,784 | 通过 |
    | `floater-140.glb` | `1d03e006…` | 940,964 | 通过 |
    | `floater-a-v4.glb` | `0991a487…` | 947,792 | 通过 |
    | `ground-140.glb` | `54761d08…` | 899,488 | 通过 |
    | `ground-240.glb` | `503722a2…` | 933,512 | 通过 |
    | `ground-360.glb` | `13e02b6a…` | 968,736 | 通过 |
    | `ground-thin-240.glb` | `53959f12…` | 926,268 | 通过 |
    | `ground-v4.glb` | `98c919e0…` | 981,984 | 通过 |
- **“无法判定”的三种返回情形（全部停止，不得放行）**：
  - `.meta` 文件不存在 / 读取失败 / 不是合法 JSON / 解析后不是对象 → `indeterminate: true`（含“Creator 导入 GLB 后才会生成 .meta”的提示）；
  - `.meta` 内无字符串 `uuid`、无 `subMetas` 对象、`subMetas` 为空、任一子资产项无合法字符串 `uuid` → `indeterminate: true`（结构与假设不符）；
  - Prefab 内有指向该 GLB 的 `_mesh` 引用，但 `__expectedType__` 未表明是 Mesh → `indeterminate: true`（请人工核对）。
  - 与之区分的**硬失败**（`indeterminate` 为假）：`.meta` 主 uuid 与 asset-db 不一致；Prefab 内无指向该 GLB 的 `_mesh` 引用；`@sub` 后缀不在 subMetas 里（悬空引用）；GLB 文件头不合法。
- **名称核对的边界（必须如实写）**：任务要求核对“mesh 子资产名与 GLB 名对应”。实际数据不支持把名称当作放行 / 否决依据：
  - subMetas 的键是 `@<5位>` hash 形，不是名字（有二手资料佐证；真实 `.meta` 未读到，仍属 **[假设/未验证]**）；
  - Prefab 内网格所属节点的 `_name` 是 GLB 内部节点名（如真实 Prefab 里的 `Body`、`FluffySheep`），与文件名未必相同（**[已确认]**，真实 Prefab 文件实测）。
  - 因此名称只作**报告项**：命中（网格所属节点名等于 GLB 名）记 `nameMatch: true`；未命中记 `nameMatch: false` 并写明实际节点名，同时记 `warn`（步骤 2 与步骤 6 均有，`main.js:522` / `:596`；步骤 2 的 `warn` 是 Mock 发现缺失后补上的，见 §2.3），最终由人工确认步骤核对（修订 6）。脚本不凭名称放行、也不凭名称否决。首次 Windows 试跑须记录真实 `.meta` 与网格节点名，核对后决定是否在 v0.3.1 收紧名称规则（见 §6 待决策）。
- **校验只认 `_mesh` 字段下的网格引用**：Prefab 若以其他字段挂网格，校验会报“找不到网格引用”或“无法判定”，须人工核对后修订扩展（已写入 checklist §三）。
- **调用点**：`verifyPrefabFile` 的 4 处业务调用点仍全部经 `verifyPrefabFileSafe`（`main.js:515` / `:587` / `:759` / `:869`）；直接调 `verifyPrefabFile` 的只剩 Safe 内部一处（`main.js:472`）。`verifyPrefabFileSafe` 本身未变。
- **影响**：坏 Prefab（空壳、未挂模型、悬空引用、损坏的 GLB、缺失或结构不符的 `.meta`）一律挡下；代价是 `.meta` 结构假设若与真实不符，首次 Windows 试跑可能以“无法判定”停下——这是设计的 fail-closed 行为，不是缺陷，处理见 README §5 与 §6 待决策。

### 修订 6 — 试跑标记两段式：人工确认后才可写入，脚本永不自动认定

- **文件**：`ylgj-prefab-auto/main.js`（`main.js:62-63`、`:633-677`、`:730-742`、`:783-811`、`:881-900`、`:907`）、`ylgj-prefab-auto/package.json`（新增菜单 ⑤）、`README-windows.md` §2 第 5 步、§3、§5、§7、`checklist.md`（设计保证新增项 + 待验证项拆分）
- **改前**（v0.2.0）：试跑脚本校验通过即由 `writeTrialMarker()` 自动写 `trial-passed.json`，批量只查标记存在与否。
- **改后**（v0.3.0）：
  - 新增常量 `PENDING_MARKER_FILE = 'trial-pending.json'`（`main.js:63`）；`MARKER_FILE` 注释改为“人工确认后才写”。
  - `trialRunImpl` 脚本校验通过后只写待确认记录（`writeTrialPending()`，`main.js:633-649`，记录含 `humanConfirmed: false` 与当次校验结果 `verify`），并记日志“脚本校验通过 ≠ 人工确认通过”，不再写 `trial-passed.json`。旧 `writeTrialMarker()` 函数已删除（grep 无残留）。
  - 新增菜单 ⑤“人工确认试跑通过”（`package.json`，`message: confirm-trial`）与方法 `confirmTrial` / `confirmTrialImpl`（`main.js:783-811`）：经 `withLock` 加锁、过 `projectGuard`；无待确认记录 → 拒绝；记录内无 uuid → 拒绝；试跑 Prefab 不存在或 uuid 已变化 → 拒绝；通过后由 `writeTrialMarkerFromPending()`（`main.js:661-677`）写 `trial-passed.json`（含 `humanConfirmed: true` 与 `confirmedAt`），并删除 `trial-pending.json`。
  - `batchRunImpl` 开头（`main.js:730-742`）：无标记 → 拒绝（文案指向“先跑 ① → 人工检查 → 点 ⑤”）；标记存在但 `humanConfirmed` 不为真（旧版标记或标记损坏）→ 拒绝。批量前重验四项检查（v0.2.0）未变。
  - `resetTrial`（`main.js:881-900`）：同时清除 `trial-passed.json` 与 `trial-pending.json`（两者都是试跑凭证链的一部分）。
  - `exports.methods` 新增 `confirmTrial`（`main.js:907`）。
  - 文档：README §2 第 5 步改写为**强制人工检查**（在 Creator 内打开 Prefab、确认模型正常显示、**确认引用网格正确**、截图留证——两张截图：Prefab 编辑模式画面、Console 试跑通过日志——做完才点菜单 ⑤；点 ⑤ 之前任何人、任何脚本都不得声称试跑已通过）；README §3 第 1 步改为“三段确认”（脚本校验通过 + 强制人工检查通过 + 菜单 ⑤ 已点）；checklist 试跑待验证项拆分为“脚本校验通过”与“强制人工检查 + 菜单 ⑤”两项。
- **影响**：试跑通过标记只有人工确认后才可写入，不得由脚本自动认定；批量只认人工确认后的标记；旧版（v0.2.0）标记因无 `humanConfirmed` 字段会被批量拒绝，须重走“试跑 → 人工检查 → 点 ⑤”。

### 修订 7 — 保留 v0.2.0 六项修订（不得回退）

- **文件**：`ylgj-prefab-auto/main.js`、`README-windows.md`、`checklist.md`
- **逐项核对**：
  1. 白名单 fail-closed → **已升级为完整路径登记**（修订 1），fail-closed 语义保留且覆盖面扩大；
  2. 模块级运行锁（`runningMethod` / `acquireLock` / `releaseLock` / `withLock`，`main.js:77-92`）→ **保留未变**，新增的 `confirmTrial` 同样经 `withLock` 加锁；
  3. `verifyPrefabFile` 异常兜底（`verifyPrefabFileSafe`，`main.js:470-478`；`createOnePrefab` 外层包装；`runList` 第二道网）→ **保留未变**，新校验函数同样经 Safe 包装；
  4. 批量前重验试跑 Prefab（`batchRunImpl` 开头，`main.js:744-769`）→ **保留未变**，另在重验前加了人工确认检查；
  5. 备用路径③禁用（`FROM_SCENE_NODE_DISABLED = true`，`main.js:61`；`fromSceneNodeImpl` 开头检查，`main.js:819-822`）→ **保留未变**，菜单文案未变；
  6. 文档过度承诺修正 → **保留**，并按 v0.3.0 改动继续修正（README 铁律 1、§2 预期日志、§7 审计等）。
- **影响**：无回退。

### 修订 8 — 版本号与菜单（`package.json`）

- **文件**：`ylgj-prefab-auto/package.json`
- **位置**：`version` 字段；`contributions.menu`（新增第 5 项）；`contributions.messages`（新增 `confirm-trial`）
- **改前**：`version 0.2.0`，菜单 4 项。
- **改后**：`version 0.3.0`，菜单 5 项（新增 ⑤“人工确认试跑通过（须先人工检查 Prefab，见 README §2 第 5 步）”，`message: confirm-trial`）；`messages` 新增 `"confirm-trial": {"methods": ["confirmTrial"]}`。其余字段（`name`、`main`、`editor`、`scene` 等）未变；文件仍为单行 JSON（`sort_keys`，与 v0.2.0 同格式）。
- **影响**：菜单出现 5 项；`exports.load` 日志同步改为 v0.3.0（`main.js:911`）。

## 2. 静态检查结果

### 2.1 `node --check` 与 JSON 解析（通过）

在 v0.3.0 交付目录执行（Node v24.22.1）：

```
$ cd hidden_files/prefab-auto-v03-2026-12-11/ylgj-prefab-auto
$ node --check main.js && echo "main.js: OK"
main.js: OK
$ node --check scene.js && echo "scene.js: OK"
scene.js: OK
$ node -e "const p=JSON.parse(require('fs').readFileSync('package.json','utf8')); console.log('package.json: JSON OK, version=' + p.version + ', name=' + p.name + ', menu=' + p.contributions.menu.length + ' items, messages=' + Object.keys(p.contributions.messages).join(','))"
package.json: JSON OK, version=0.3.0, name=ylgj-prefab-auto, menu=5 items, messages=batch-run,confirm-trial,from-scene-node,reset-trial,trial-run
```

### 2.2 全文件 grep 核对（通过）

```
$ grep -rn "ALLOWED_PROJECT_DIR" .
0 matches（通过）——目录名白名单常量已删除，无残留。
  （“白名单”三字只剩历史说明文字，如 main.js:10“v0.2.0 的目录名白名单
  常量已删除”，无可执行逻辑。）

$ grep -rEn "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}" ylgj-prefab-auto/
0 matches（通过）——无硬编码 UUID；全部 uuid 均来自运行时 asset-db / .meta 文件 /
  场景脚本返回值。UUID_RE 是格式正则，不是具体 UUID 值。

$ grep -n "basename" ylgj-prefab-auto/main.js
0 matches（通过）——目录名比较逻辑已删除，无残留。

$ grep -n "writeFileSync\|unlinkSync" ylgj-prefab-auto/main.js
625: fs.writeFileSync(path.join(__dirname, REPORT_FILE), ...)        # 只写 last-run.json
643: fs.writeFileSync(path.join(__dirname, PENDING_MARKER_FILE), ...) # 只写 trial-pending.json
671: fs.writeFileSync(path.join(__dirname, MARKER_FILE), ...)         # 只写 trial-passed.json（人工确认后）
805: fs.unlinkSync(path.join(__dirname, PENDING_MARKER_FILE));        # 确认后删待确认记录
887: fs.unlinkSync(file);                                             # resetTrial 删标记文件
——无手写 .prefab / .meta：写文件调用只写扩展目录内的运行报告、待确认记录与
   试跑标记，不往 assets/ 写任何文件；.prefab / .meta 内容一律由编辑器生成，
   扩展只读校验。

$ grep -n "yang-liao-ge-jiang-v2" ylgj-prefab-auto/main.js
59: 'D:\\桌面文件\\yang-liao-ge-jiang-v2-sheep-test-v1.1.4\\yang-liao-ge-jiang-v2-sheep-test',
——裸串仅出现在登记路径常量这一处（完整路径的一部分），不是可执行的黑名单逻辑。

$ grep -n "verifyPrefabFile(" ylgj-prefab-auto/main.js
386: function verifyPrefabFile(name, glbUuid) {   # 定义
472: return verifyPrefabFile(name, glbUuid);      # 仅在 verifyPrefabFileSafe 内部调用
——全部四个业务调用点（515 / 587 / 759 / 869）均已改用 Safe 版。

$ grep -n "projectGuard()" ylgj-prefab-auto/main.js
695: trialRunImpl / 730: batchRunImpl / 785: confirmTrialImpl / 823: fromSceneNodeImpl
——四个菜单入口全部覆盖登记路径守门（定义见 154 行）。

$ grep -n "writeTrialMarker(" ylgj-prefab-auto/main.js
0 matches（通过）——旧的自动写标记函数已删除，只剩 writeTrialMarkerFromPending
（人工确认路径，main.js:661）。

$ grep -n "replaceAll\|\.at(\|node:" ylgj-prefab-auto/main.js ylgj-prefab-auto/scene.js
main.js:32-33: 注释（声明“不用 node: 前缀、不用 replaceAll / Array.at”）
scene.js:47,55: `resolve({ node: node, via: 'createNode' })` 中的对象键 `node:`
——两处均为假阳性：无 `node:` 模块前缀、无 `replaceAll`、无 `Array.at` 调用。
   兼容编辑器内置 Node 14～20 的约束未破。
```

### 2.3 Mock 冒烟测试（补充证据，非 Creator 验证）

为验证新增分支的逻辑，在 `/tmp/prefab-v03-mock/`（v0.3.0 扩展目录的副本，
交付目录未动）上用桩 `Editor` 跑了 15 项冒烟测试，**15/15 通过**
（脚本 `/tmp/mock-v03.js`；桩 asset-db / 桩 scene；Mock 工程路径为
`D:\桌面文件\yang-liao-ge-jiang-v2-sheep-test-v1.1.4\yang-liao-ge-jiang-v2-sheep-test`）：

| 编号 | 场景 | 结果 |
|---|---|---|
| T1 | 斜杠形登记路径（`D:/...`）守门通过 | 通过 |
| T2 | 尾部斜杠 + 小写盘符（`d:\...\`）守门通过 | 通过 |
| T3 | 错误路径拒绝 | 通过 |
| T4 | 空路径拒绝 | 通过 |
| T5 | 裸目录名（v0.2.0 白名单值）拒绝（不是绝对路径） | 通过 |
| T6 | `.meta` 缺失 → “无法判定”，不写待确认记录 | 通过 |
| T7 | `.meta` 主 uuid 与 asset-db 不一致 → 失败 | 通过 |
| T8 | 网格引用 `@sub` 不在 subMetas 里 → 悬空引用失败 | 通过 |
| T9 | Prefab 无 `_mesh` 引用 → 失败 | 通过 |
| T10 | 网格节点名与 GLB 名不一致 → 仍通过，记 `nameMatch: false` + warn 提示，待确认记录内可查 | 通过 |
| T11 | 无标记时批量拒绝 | 通过 |
| T12 | 确认流程全链路：无待确认记录时 ⑤ 拒绝 → 试跑 → 点 ⑤ 写标记（`humanConfirmed: true`，待确认记录已删）→ 批量全部通过 | 通过 |
| T13 | 旧版式标记（无 `humanConfirmed`）批量拒绝 | 通过 |
| T14 | 备用路径③禁用：只提示，零 `Editor.Message.send` 调用 | 通过 |
| T15 | `resetTrial` 同时清除标记与待确认记录 | 通过 |

说明与限定：
- Mock 用的 `.prefab` / `.glb.meta` / `.glb` 夹具是**人工合成的最小结构**（仅够走通分支），**不能证明**真实 Creator `.meta` 的字段结构——这正是代码设“无法判定”分支的原因。
- T1/T2 在 Linux Mock 下只能验证守门通过：斜杠形 / 尾部斜杠形路径在 Linux 上无法解析磁盘路径（Mock 产物），故这两例不断言试跑全程；完整试跑链路用反斜杠形登记路径验证（T10/T12）。
- Mock 过程中发现并修复了**两处真实缺陷**（均已修复并重跑通过，见 §7）：
  1. 登记路径字面量转义错误：初版 `main.js:59` 的 JS 字符串用了单反斜杠（`'D:\桌面文件\...'`），JS 会把 `\桌` 等转义丢弃，运行时登记值缺失全部反斜杠，导致守门连登记路径本身都拒绝。已改为双反斜杠字面量（`'D:\\桌面文件\\...'`），并用 `od -c` 核对文件字节。教训：Windows 路径字面量必须逐字节核对转义。
  2. 步骤 2（Prefab 已存在且校验通过）未输出名称提示：`check.note` 只在步骤 6 记 `warn`，已存在跳过路径下人工看不到名称不一致提示。已在 `main.js:522` 补 `warn`。
  - 另有两处 Mock 脚本自身缺陷（夹具子资产 uuid 少一位、斜杠形路径磁盘解析），与交付代码无关，已修正。
- Mock 只能证明新增分支的控制流按预期走，**不能证明** `scene:create-prefab` 在 3.8.6 上生效、`execute-scene-script` 能 await 异步方法、Windows 路径下的守门表现、真实 `.meta` 结构等——这些仍属待验证（§5）。Mock 副本与交付目录的 `diff -r` 仅差 Mock 运行自身生成的 `last-run.json` / `trial-passed.json` / `trial-pending.json`（在 `/tmp` 副本内），交付目录干净、无运行残留文件。

## 3. SHA-256 对照表

复制前记录的 v0.2.0 SHA，修订完成后重新计算核对：**五份 v0.2.0 原件 SHA 与复制前记录逐字节一致，v0.2.0 未变**（另用 `diff -r` 核对 v0.2.0 与 v0.3.0 目录，仅上述 4 个文件不同；`scene.js` 逐字节一致；v0.1.0 五份 SHA 同样与上轮记录一致，未变）。

| 文件 | v0.2.0 SHA-256 | v0.3.0 SHA-256 | 是否变化 |
|---|---|---|---|
| `README-windows.md` | `3615e9bc…d8db` | `0939af25…ea9` | 变化（修订） |
| `checklist.md` | `28a9df1c…5c8c9` | `e895ead9…dfe` | 变化（修订） |
| `ylgj-prefab-auto/main.js` | `9a420068…71f1` | `60e2b81e…446` | 变化（修订，563 → 916 行） |
| `ylgj-prefab-auto/scene.js` | `85587b1f…3f5a1b` | `85587b1f…3f5a1b` | **未变** |
| `ylgj-prefab-auto/package.json` | `1a4fb5ac…6c9` | `cef2b455…0ee` | 变化（版本 0.3.0 + 菜单 ⑤） |

完整 SHA-256：

```
v0.2.0（hidden_files/prefab-auto-v02-2026-12-11/，修订前后一致，未变）
3615e9bc4eef135e028d7726518aefe5a568e0c2a1fac9d536f623bd3270d8db  README-windows.md
28a9df1c66af2458f99d8aa24decba3807664a799cc15b6f3cab40be6675c8c9  checklist.md
9a420068da7d02f19979f572b3559bdd042e524beaa29968aa268a8f33b371f1  ylgj-prefab-auto/main.js
85587b1f1e238444f29bae50ac6ed7ace0c8561d60c24f1015324e9d1c3f5a1b  ylgj-prefab-auto/scene.js
1a4fb5ac2f6589dd7c6784466ebca27ab240f120093bd79cfba39db88617fcb9  ylgj-prefab-auto/package.json

v0.3.0（hidden_files/prefab-auto-v03-2026-12-11/）
0939af25f79ffedf70feca59d9690d18067d79ee8f267472b3244dfb7ea66ea9  README-windows.md
e895ead954010caae2d3a0451367bfd6dec0a9939527675e5214a1e5645b6dfe  checklist.md
60e2b81e6fb2c542b0891ad0f9a520360b422cc82597aa84e8cace27b9cd6446  ylgj-prefab-auto/main.js
85587b1f1e238444f29bae50ac6ed7ace0c8561d60c24f1015324e9d1c3f5a1b  ylgj-prefab-auto/scene.js
cef2b4558dfec2c6c679f7c7887942f9577b2bc4ed16c792a0ad0d9276d640ee  ylgj-prefab-auto/package.json

v0.1.0（hidden_files/v21-prototype-2026-12-11/prefab-auto/，未变）
a3ec67046dae6916701090d99be7be903b851f0e02a403e1595ef96c02b9b138  README-windows.md
31b9f938d59a8bed4023a847092e44955c7d9094f357528fc177d4ce0fbecb13  checklist.md
96565a9367745240a246331da063f987faaf1d1b345f4d432914a584999b3fb0  ylgj-prefab-auto/main.js
85587b1f1e238444f29bae50ac6ed7ace0c8561d60c24f1015324e9d1c3f5a1b  ylgj-prefab-auto/scene.js
d6dd295a6086327ede1b7ffbfd393b4bc339dc908d6f9ef4155521a54cce5afe  ylgj-prefab-auto/package.json
```

核对命令：`sha256sum`（复制前、修订后各一次）+ `diff -r`（v0.2.0 与 v0.3.0 目录，仅上述 4 个文件不同）+ `cmp` 含义上的 SHA 比对（`scene.js` 三版逐字节一致）。

## 4. 风险说明（修订本身引入的新风险）

1. **登记路径变更致误拒。** 测试工程一旦移动 / 重命名、或在另一台机器上路径不同，扩展会拒绝运行并报“不在登记的测试工程路径内”。处理：更新 `ALLOWED_PROJECT_PATHS` 登记值——**改登记值须重新审核**，不得自行改了就用。另：登记值本身的真实性未经核实（来源是此前多轮记录，Linux 端无法核实该路径在用户机器上是否仍有效）；若首次 Windows 试跑即报“不在登记内”，首先核对用户机器上测试工程的实际完整路径，把实测路径留证后再决定是否修订登记值。**[未验证]**
2. **`.meta` 结构漂移致校验误判（本轮最大的未验证假设）。** `.meta` 结构假设（顶层 uuid、subMetas 对象、子资产键 `@<5位>` 形、每项含字符串 uuid）未经真实文件核对。若真实结构不符，校验会返回“无法判定”并停止试跑 / 批量——这是设计的 fail-closed 行为，但会让首次 Windows 试跑看起来“失败”。处理：按 README §5 把真实 `.meta` 内容留证反馈，修订扩展后再试；不要改代码硬试、不要手动伪造 `.meta`。**[假设/未验证]**
3. **规范化在异常路径下的行为。** UNC 路径未登记（用 UNC 打开同一工程会被拒绝）；8.3 短文件名与登记的长路径形不同（会被拒绝）；符号链接 / 目录联接指向测试工程时路径字符串不同（会被拒绝）。三者均为 fail-closed 的预期拒绝，但用户初次遇到时可能困惑——须用登记的长路径打开工程。大小写不敏感比较可能放行同名不同大小写的路径，在 Windows 上那就是同一文件夹，无安全差别。**[未验证：UNC / 短文件名 / 链接的实际表现；已确认：拒绝是设计意图]**
4. **名称核对只作报告项，存在漏判窗口。** 脚本不凭名称放行、也不凭名称否决；若 Prefab 挂错了同 GLB 的另一个网格（uuid 交叉核对仍通过，因为同属一个 GLB 的子资产），脚本无法发现，只能靠人工确认步骤核对“引用网格正确”。若人工跳过检查直接点 ⑤，错网格可能流入批量。缓解：README §2 第 5 步把“确认引用网格正确”列为强制项并要求截图留证；但执行依赖人工，无法由代码强制。**[待验证：人工步骤的实际执行情况]**
5. **校验只认 `_mesh` 字段。** Prefab 若以其他字段挂网格，校验会报“找不到网格引用”或“无法判定”而停下——fail-closed，无漏放行风险，但可能误拒真实可用的 Prefab。处理：人工核对后修订扩展。**[未验证]**
6. **两段式标记的操作成本与绕过风险。** 试跑通过后须人工检查 + 点 ⑤ 才能批量，多一步操作；若用户图省事跳过检查直接点 ⑤，人工确认即失效（与风险 4 同源）。另：`trial-pending.json` 与 `trial-passed.json` 均在扩展目录内明文存放，人工可手动伪造——与 v0.2.0 相同（标记从来不是防篡改凭证，README 已写“不要手动改”）；批量前的 asset-db 重验与文件复核仍会挡下“标记在、Prefab 已变”的情况。**[静态推断]**
7. **沿用 v0.2.0 的残留风险（未变）**：运行锁是内存态（编辑器重启即清零）；`resetTrial` 未加白名单守门与运行锁（只删扩展目录内标记文件，不碰工程）；禁用检查在守门之前（点 ③ 先报“已禁用”）；异常兜底的残留边界（`ctx.nodeUuid` 登记制、兜底清理失败时临时节点可能残留、`last-run.json` 写失败时只记 `warn`）。详见 v0.2.0 章节 §4。**[静态推断 / 未验证]**

## 5. 未验证事项（必须标注）

**本修订只经过静态检查（`node --check`、grep 核对）与 Mock 冒烟测试，
未在 Cocos Creator 3.8.6 上验证。** 以下事项须 ChatGPT 审核同意后，
由用户在 Windows 上按 `checklist.md` 逐项试跑验证，通过前不得声称“已验证可用”：

- 登记路径守门在 Windows 真实工程路径下的表现（大小写、分隔符、尾部斜杠、UNC、8.3 短文件名、符号链接）；
- 登记值本身是否与用户机器上测试工程的实际完整路径一致；
- 真实 `.glb.meta` 的结构（顶层 uuid、subMetas 键形与字段）与本轮假设是否一致；结构不符时的“无法判定”是否如设计触发；
- 六项 Prefab 校验在真实 `asset-db` 与真实 Prefab 文件下的表现；
- 名称报告项的实际表现（网格所属节点名与 GLB 名是否一致、`nameMatch` 是否如实记录）；
- 两段式标记的实际表现（试跑只写待确认记录、菜单 ⑤ 写标记、批量认人工确认标记、旧版标记被拒绝）；
- 运行锁、异常兜底、批量前重验、菜单 ③ 禁用提示的实际表现；
- 以及 v0.1.0 / v0.2.0 遗留的全部待验证项（`scene:create-prefab` 在 3.8.6 上是否生效、`execute-scene-script` 是否 await 异步方法、GLB 走 `createNode` 还是 `instantiate` 分支等，见 `checklist.md` §二、§三）。

## 6. 回退方案（回到 v0.2.0）

v0.2.0 原件未动，回退不需要修复，只需弃用 v0.3.0 目录：

1. 删除 v0.3.0 目录：
   `rm -rf hidden_files/prefab-auto-v03-2026-12-11/`
   （如已把 v0.3.0 拷进工程 `extensions/`，一并删除
   `<测试工程>/extensions/ylgj-prefab-auto/` 内的 v0.3.0 副本；注意不要误删
   已生成的 Prefab——Prefab 在 `assets/resources/level1/` 下，与扩展目录无关。）
2. 用 v0.2.0 目录恢复（如需继续用 v0.2.0）：
   `cp -a hidden_files/prefab-auto-v02-2026-12-11/ylgj-prefab-auto/ <测试工程>/extensions/ylgj-prefab-auto/`
   并把 `hidden_files/prefab-auto-v02-2026-12-11/README-windows.md` /
   `checklist.md` 作为配套文档使用。
3. SHA 核对（确认恢复的是原件）：
   ```
   sha256sum <测试工程>/extensions/ylgj-prefab-auto/main.js
   # 应为 9a420068da7d02f19979f572b3559bdd042e524beaa29968aa268a8f33b371f1
   sha256sum <测试工程>/extensions/ylgj-prefab-auto/package.json
   # 应为 1a4fb5ac2f6589dd7c6784466ebca27ab240f120093bd79cfba39db88617fcb9
   # 且 package.json 内 version 应为 0.2.0
   ```
   任一 SHA 不符即停止，不要使用该副本。
4. 已生成的 Prefab 不受回退影响：回退只换扩展代码，不删 `assets/` 内的 Prefab；
   但 v0.3.0 的试跑标记 / 待确认记录 / 运行报告（`trial-passed.json` /
   `trial-pending.json` / `last-run.json`）在 v0.3.0 扩展目录内，随目录删除而消失——
   回退后如需批量，须用 v0.2.0 重跑试跑重建标记（v0.2.0 无两段式确认，试跑脚本校验
   通过即自动写标记；v0.2.0 的标记无 `humanConfirmed` 字段）。

## 7. 阻塞 / 未完成项

- 无阻塞。本轮任务的 8 项修订全部完成（见 §1 修订 1–8），静态检查与 Mock 冒烟测试通过，v0.2.0 与 v0.1.0 未变。
- Mock 过程中发现并修复的两处真实缺陷（已修复、已重跑通过）：
  1. 登记路径字面量转义错误（`main.js:59` 单反斜杠导致运行时登记值丢失反斜杠，守门连登记路径本身都拒绝）——已改为双反斜杠并用 `od -c` 核对字节；
  2. 步骤 2（Prefab 已存在且校验通过）未输出名称提示——已在 `main.js:522` 补 `warn`。
- 未完成（按任务边界，不在本轮做）：Windows Creator 实测（须 ChatGPT 审核同意后由用户试跑）；备用路径③四项缺口的补齐与重新启用（须另行批准）。
- 待决策（须用户 / ChatGPT 定）：
  1. 登记路径是否与用户机器上测试工程的实际完整路径一致（首次 Windows 试跑核对）；
  2. 首次 Windows 试跑后，以真实 `.meta` 内容核对本轮结构假设，决定是否修订校验逻辑；
  3. 名称核对是否收紧（例如以实测的网格节点名清单作为比对表），或维持“报告项 + 人工确认”的现状。
