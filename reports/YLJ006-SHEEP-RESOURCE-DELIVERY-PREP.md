# YLJ-006 羊模型资源交付准备报告（只读核验）

- 基线 Commit：`a2eda62630acf98e9b1e2d160fbcc3dead96758e`
- 性质：只读核验与交付方案编制。**未修改 YLJ-006 工程，未迁移资源，未启动 Creator，未生成/修改任何 GLB、Prefab、Meta，未实施阶段A。**
- 目的：解决三件资源从 Muse 工作环境交付到用户 Windows 电脑的可执行性；交付目录使用仓库相对路径，Linux 绝对路径仅作出处记录、不是用户操作路径。

## 1. 三件资源核验结果（2026-12-15 实算，E1）

| 资源 | 出处（Muse 环境，仅记录） | 大小(字节) | SHA256 | 可读 |
|---|---|---|---|---|
| `fluffy-sheep-v2.glb` | `workspace/films/yang-liao-ge-jiang/fluffy-sheep-v2/fluffy-sheep-v2.glb` | 415784 | `96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d` | 是 |
| GLB 原始 `.meta` | `workspace/user/files/fluffy-sheep-v2.glb_3_kuh1.meta` | 21748 | `535f3d43facfee03f51e4c19c1030531672852f65b139f46ed96f847da6cd35e` | 是 |
| `fluffy-sheep-runtime-prefab-intro-fix-2026-12-09.prefab` | `workspace/goals/yang-liao-ge-jiang-mini-game/files/fluffy-sheep-runtime-prefab-intro-fix-2026-12-09.prefab` | 89768 | `dfe9b7bb365e71a61537636a97c0cef4482c61256a413d933589add19572c844` | 是 |

- 三件均存在、可读取，大小与 SHA256 与接入方案报告记录一致。
- Prefab 在 Review 仓库已有副本：`reports/fluffy-sheep-runtime-prefab-intro-fix-2026-12-09.prefab`（89768 字节，与出处同大小）；GLB 与其 `.meta` 目前不在 Review 仓库内——这正是交付缺口。

## 2. 完整引用关系（实读）

- GLB `.meta` 主 UUID：`c80d0a86-e394-4b33-8186-497ce73575ae`，42 个 subMetas。
- Prefab 共 172 对象，对象 [169] 为 `cc.SkeletalAnimation`，`_clips` 六槽与 `_defaultClip` 实读如下（`__expectedType__=cc.AnimationClip`）：

| 槽 | State 裸名 | 引用标识 |
|---|---|---|
| _clips[0] / _defaultClip | idle | `c80d0a86-e394-4b33-8186-497ce73575ae@1f586` |
| _clips[1] | charge | `c80d0a86-e394-4b33-8186-497ce73575ae@3d705` |
| _clips[2] | sprint | `c80d0a86-e394-4b33-8186-497ce73575ae@74d9e` |
| _clips[3] | landing | `c80d0a86-e394-4b33-8186-497ce73575ae@f9b45` |
| _clips[4] | respawn_sheepish | `c80d0a86-e394-4b33-8186-497ce73575ae@a272c` |
| _clips[5] | intro | `c80d0a86-e394-4b33-8186-497ce73575ae@c11c5` |

- 六槽全部指向 GLB `.meta` 主 UUID 的子资源：**GLB 与其 `.meta` 必须成对原样交付**，任一缺失或 `.meta` 被 Creator 重新生成（新 UUID），六引用全部失效。Prefab 内容不得修改（改名不算改内容，见下）。

## 3. 交付方案（推荐：独立资源包 ZIP 入 Review 仓库）

三件合计约 527KB，远低于 GitHub 网页上传 25MB 上限，适合入仓。推荐打包为一个独立 ZIP（待授权后制作，本轮未制作）：

- 仓库路径：`reports/ylj006-sheep-resources.zip`
- ZIP 内结构（带顶层文件夹，解压不散文件）：

```text
ylj006-sheep-resources/
├─ README-交付说明.md        （来源、SHA256、放置步骤、停止条件）
├─ SHA256SUMS.txt            （三件资源校验值）
└─ sheep/
   ├─ fluffy-sheep-v2.glb
   ├─ fluffy-sheep-v2.glb.meta      （原始 .meta 原样，仅文件名恢复为与 GLB 配对的标准名）
   └─ fluffy-sheep-runtime.prefab   （intro 修复版原样，仅改文件名与历史加载路径 sheep/fluffy-sheep-runtime 对齐）
```

- 改名只动文件名、不动内容：打包后三件 SHA256 必须与第 1 节逐项一致，验收时实算比对。
- 备选方案：不入仓、由聊天直接发 ZIP 给用户下载。缺点是无仓库留档、后续审查无法复核包内容；故推荐入仓，聊天同时发同一 ZIP 供用户下载，两处 SHA256 必须一致。
- 不推荐把三件散文件直接放进 `reports/`：`.meta` 与 GLB 的配对关系容易在下载/复制时丢失，且与工程目标目录结构不对齐。

## 4. 用户 Windows 侧放置步骤（阶段A授权后执行，本轮不执行）

目标位置（YLJ-006 工程内相对路径）：`assets/resources/sheep/`。

1. 下载 `ylj006-sheep-resources.zip`，解压得到顶层文件夹。
2. 把其中的 `sheep` 文件夹整个复制到 YLJ-006 工程的 `assets/resources/` 下（没有 `resources` 文件夹就先新建），得到 `assets/resources/sheep/fluffy-sheep-v2.glb`、`fluffy-sheep-v2.glb.meta`、`fluffy-sheep-runtime.prefab`。
3. 打开 Creator 3.8.6 打开该工程，等导入完成；不要在导入前改名、不要删 `.meta`。
4. 按阶段A验收清单核对六槽引用、脚底对齐等（见接入方案报告阶段A八项）。

停止条件：导入报错、六槽任一为空、模型不显示——立即停，截图/日志发回，不自行修复、不删 `.meta` 重导。

## 5. Prefab `.meta` 缺失的影响与首次导入处理

- 现状：Prefab 本体有、其 `.meta` 本地无源文件（已检索，未找到），不猜测、不手写伪造。
- 影响：Creator 3.8.6 首次导入时会自动为 Prefab 生成新的 `.prefab.meta` 并分配新 UUID。Prefab 内部对 GLB 子资源的引用（六 Clip、网格、骨骼）指向 GLB 的 UUID，不受 Prefab 自身 UUID 变化影响；YLJ-006 内目前没有任何文件引用该 Prefab 的旧 UUID，故新 UUID 无破坏面。
- 处理：导入后把生成的 `fluffy-sheep-runtime.prefab.meta` 及其 UUID 记录进阶段A验收报告；此后该 `.meta` 与 Prefab 成对保管，不得删除重导（删除会再换 UUID）。`assets/resources.meta`、`assets/resources/sheep.meta` 同理由 Creator 生成并记录。
- 前提：GLB 与其原始 `.meta` 必须在 Prefab 导入前或同时就位；若 GLB 先被单独导入且无原始 `.meta`，Creator 会生成新 UUID，六引用失效——这是本交付包把三件绑在一起的根本原因。

## 6. 边界与未验证

- 本轮未制作 ZIP、未入仓、未迁移、未改工程；ZIP 制作与推送须另行授权。
- 资源在 YLJ-006 中的导入结果、六槽运行时状态、缩放/脚底适配均为 UNVERIFIED，须阶段A Creator 3.8.6 实测（E3）。
- RUN-END 继续 UNVERIFIED，与本任务无关、未改判。
