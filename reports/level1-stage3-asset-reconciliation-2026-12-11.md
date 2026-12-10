# 第一关完整 3D 实景改造——阶段三下一步：资产对账报告

- 日期：2026-12-11
- 状态：**资产对账（Linux 侧实测）**，阶段三部分完成，不是最终验收通过；本轮未修改测试工程代码；全部 Cocos 实机项仍[待 Windows 验证]。
- 依据：阶段一方案最终修订提交 `be386c45`（440 行）；阶段二样板报告提交 `47016ad7`；阶段二补充验证报告最小修订提交 `7acc42c5`（223 行，§十三四项缺口）；阶段三实施报告提交 `271a49f2`（287 行）；三羊参考图 `1000044044_1_e4p9.png`。
- 标注：[已确认] 用户已拍板或已有实物；[验收数据] 已实测的数据；[待验证] 尚未实测、不得写成结论；[待决策] 须用户或 ChatGPT 定；[估算] 推算值、非实测；[预算] 目标上限、须实测复核。
- 对账方法：本报告全部大小与 SHA-256 均为 2026-12-11 从实际文件逐件重算，**不是抄阶段三报告的数字**；重算结果与阶段三报告逐件一致（见 §1“与阶段三比对”栏）。查找命令一律限定在具体目录内，未用裸 `find ~/workspace`。

## 性质声明（重要，先读）

1. **“文件存在、导入成功、Prefab 创建成功、游戏运行显示成功”是四件不同的事，本报告每件事单独列一栏、单独给状态，绝不混为一谈。** 具体区分见 §0.1。
2. **本轮未修改测试工程代码。** 阶段三的 12 个文件为当前变更清单，本轮逐件重算 SHA，与阶段三报告一致、无漂移（见 §5）。
3. **没有任何 Cocos Creator 截图、运行视频、FPS、内存、包体、Draw Call 数据。** 本机无 Linux 版 Cocos Creator、无 Windows 控制权；所有须 Creator 的验证一律[待 Windows 验证]，验证步骤见配套手册《level1-stage3-windows-verification-manual-2026-12-11.md》。不得把本报告的 Node 测试结果说成 Cocos 实机结论。
4. **七张阶段二样板图是工程外 AI 生成的效果示意，不是 Cocos 实机渲染、不是 GLB 渲染。** 样板图中的羊是目标外观（参考图憨笑羊），不是现有蓬松羊 V2.0 渲染；样板图中的石柱、弹簧、旗、星星、检查点、装饰是临时占位造型，不是最终模型。
5. **缺口不填补、不冒充。** N1–N15、N6、N7、N8、羊 V2.1、贴图去重与 512 全部未做，原因与现状见 §3；本报告不把任何缺口写成已解决。

## 0.1 四种状态的区分（本报告的口径，读表前先读）

| 状态 | 含义 | 怎么确认 |
|---|---|---|
| 文件存在 | Linux 侧磁盘上有这个文件，大小与 SHA-256 已重算 | `sha256sum` 实测 |
| 已拷入测试工程 | 文件已复制到测试工程 `assets/` 对应目录 | 测试工程内 `sha256sum` 与来源一致 |
| 编辑器导入成功 | Cocos Creator 打开工程时识别该 GLB、无报错、生成 `.meta`、模型能显示 | **只能在 Windows 编辑器里确认**；Linux 上没有 `.meta`，本报告一律写[待 Windows 导入验证] |
| Prefab 已创建 | 编辑器里由 GLB 建出独立 `.prefab`，名字与代码路径一致 | **只能在 Windows 编辑器里建**；Linux 上一个 `.prefab` 都没有，本报告一律写[待 Windows 创建] |
| 已在真实第一关场景中接入 | 代码已就绪且 Prefab 已建，编辑器运行真实第一关时模型替换灰盒 | 须 Prefab 建好 + 编辑器运行才生效，本报告一律写[待 Windows 验证] |
| 已实际显示 | 真实第一关运行画面中能看到该模型 | 须实机截图，本报告一律写[待 Windows 验证] |

## 一、完整资产对照表

### 1.1 五件变体模型（阶段一 §2.2，Blender 验收通过）

| # | 资产 | 原始文件路径 | 大小 | SHA-256（2026-12-11 重算） | 对应 GLB（测试工程内） | 对应 Prefab 路径 | 文件存在 | 已拷入测试工程 | 编辑器导入 | Prefab 已创建 | 已接入真实第一关 | 已实际显示 | 与阶段三比对 | 缺失/异常 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 浮岛 140 变体 | `~/workspace/films/yang-liao-ge-jiang/level1-art/floater-a/variants/floater-140/floater-140.glb` | 940,964 B | `1d03e006d8e33028a1240db0968b80bbc1c20979ca3bcb65bb113ecaf7c02556` | `assets/resources/level1/floater-140.glb`（SHA 一致） | `level1/floater-140`（拟建） | 是 | 是 | [待 Windows 导入验证] | [待 Windows 创建] | [待 Windows 验证] | [待 Windows 验证] | 一致 | 无 |
| 2 | 地面 140 变体 | `~/workspace/films/yang-liao-ge-jiang/level1-art/ground/variants/ground-140/ground-140.glb` | 899,488 B | `54761d08f1dabc104f1ae60928ec1ad878a57aa180b57c1c17d4308a058d93e6` | `assets/resources/level1/ground-140.glb`（SHA 一致） | `level1/ground-140`（拟建） | 是 | 是 | [待 Windows 导入验证] | [待 Windows 创建] | [待 Windows 验证] | [待 Windows 验证] | 一致 | 无 |
| 3 | 地面 240 变体 | `~/workspace/films/yang-liao-ge-jiang/level1-art/ground/variants/ground-240/ground-240.glb` | 933,512 B | `503722a2f6476049d88bac6d2308a14c9e207f6e0d778d8026c605546d2e196d` | `assets/resources/level1/ground-240.glb`（SHA 一致） | `level1/ground-240`（拟建） | 是 | 是 | [待 Windows 导入验证] | [待 Windows 创建] | [待 Windows 验证] | [待 Windows 验证] | 一致 | 无 |
| 4 | 地面 360 变体 | `~/workspace/films/yang-liao-ge-jiang/level1-art/ground/variants/ground-360/ground-360.glb` | 968,736 B | `13e02b6a97cad0d35c9ccf82695cbae2778a884f3944f9136498541171e7402d` | `assets/resources/level1/ground-360.glb`（SHA 一致） | `level1/ground-360`（拟建） | 是 | 是 | [待 Windows 导入验证] | [待 Windows 创建] | [待 Windows 验证] | [待 Windows 验证] | 一致 | 无 |
| 5 | 薄板 240 变体 | `~/workspace/films/yang-liao-ge-jiang/level1-art/ground/variants/ground-thin-240/ground-thin-240.glb` | 926,268 B | `53959f12fc9b55c95facf1d8b964251c33cc71c15e9aee5fe2fe854783c03c95` | `assets/resources/level1/ground-thin-240.glb`（SHA 一致） | `level1/ground-thin-240`（拟建） | 是 | 是 | [待 Windows 导入验证] | [待 Windows 创建] | [待 Windows 验证] | [待 Windows 验证] | 一致 | 无 |

- 五件合计 4,668,968 B（与阶段一 §9.2 一致）。

### 1.2 三件 V4 模型（阶段一 §2.2，Blender 验收通过；三件 v4 已在 Windows 初步导入显示正常、双灯初步正常、预览 FPS 60）

| # | 资产 | 原始文件路径 | 大小 | SHA-256（2026-12-11 重算） | 对应 GLB（测试工程内） | 对应 Prefab 路径 | 文件存在 | 已拷入测试工程 | 编辑器导入 | Prefab 已创建 | 已接入真实第一关 | 已实际显示 | 与阶段三比对 | 缺失/异常 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 6 | 地面 v4 | `~/workspace/films/yang-liao-ge-jiang/level1-art/ground/v4/ground-v4.glb` | 981,984 B | `98c919e00cbd7d5ec3f33181f6c19783ba0dfbda7941af49b482c50730c5c725` | `assets/resources/level1/ground-v4.glb`（SHA 一致） | `level1/ground-v4`（拟建） | 是 | 是 | [待 Windows 导入验证] | [待 Windows 创建] | [待 Windows 验证] | [待 Windows 验证] | 一致 | 无 |
| 7 | 浮岛 A v4 | `~/workspace/films/yang-liao-ge-jiang/level1-art/floater-a/v4/floater-a-v4.glb` | 947,792 B | `0991a487b7b734137820cd5351d2816330ac1d4123e5068debfb44f1004a3c22` | `assets/resources/level1/floater-a-v4.glb`（SHA 一致） | `level1/floater-a-v4`（拟建） | 是 | 是 | [待 Windows 导入验证] | [待 Windows 创建] | [待 Windows 验证] | [待 Windows 验证] | 一致 | 无 |
| 8 | 木箱 v4 | `~/workspace/films/yang-liao-ge-jiang/level1-art/crate/v4/crate-v4.glb` | 197,784 B | `de86068f217fffac54f9dc14a17c2d672a565c763d4814e3c29e06598b909602` | `assets/resources/level1/crate-v4.glb`（SHA 一致） | `level1/crate-v4`（拟建） | 是 | 是 | [待 Windows 导入验证] | [待 Windows 创建] | [待 Windows 验证] | [待 Windows 验证] | 一致 | 木箱 v4 UV 问题未定（阶段一 R12：每块板显示全部 7 排木纹、像细竹帘；修法由用户定，本轮未修） |

- 三件合计 2,127,560 B（与阶段一 §9.2 一致）。
- 8 个 GLB 合计 6,796,528 B（约 6.48 MiB，源 GLB 体积口径，含重复内嵌贴图）。**这不是构建包体**：去重 + 512 后的美术预算约 2.51MB 是[预算]，实际包体增量须 M2 实测；源 GLB 体积不得直接当作构建后包体。

### 1.3 蓬松羊模型（第一关唯一真模型；另两只羊无 3D 模型）

| # | 资产 | 原始文件路径 | 大小 | SHA-256（2026-12-11 重算） | 对应 GLB（测试工程内） | 对应 Prefab 路径 | 文件存在 | 已拷入测试工程 | 编辑器导入 | Prefab 已创建 | 已接入真实第一关 | 已实际显示 | 与阶段三比对 | 缺失/异常 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 9 | 蓬松羊 V2.0 | `~/workspace/films/yang-liao-ge-jiang/fluffy-sheep-v2/fluffy-sheep-v2.glb` | 415,784 B | `96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d` | `assets/resources/sheep/fluffy-sheep-v2.glb`（SHA 一致，未动） | `sheep/fluffy-sheep-runtime`（Windows 已建） | 是 | 是（阶段三前已在工程内） | Windows 已导入显示（2026-12-08 已证实模型可见） | Windows 已创建（2026-12-08 做法：独立 Prefab，GLB 本身不动） | 是（Windows 已显示、idle 已播放；其余动画未闭环） | 是（Windows 已显示；但本轮无新实机截图） | 一致 | 脸小、无大眼睛微笑，与参考图憨笑羊不一致（用户 2026-12-10 已确认）；V2.1/全新建模路线均未批准（见 §3） |
| 10 | 犟角羊 3D 模型 | —（不存在） | — | — | — | — | 否 | 否 | — | — | — | — | — | **缺失**：只有参考图 PNG，无 3D 模型；第一关不用，但同一美术体系须预留（见 §3） |
| 11 | 酷酷羊 3D 模型 | —（不存在） | — | — | — | — | 否 | 否 | — | — | — | — | — | **缺失**：只有参考图 PNG，无 3D 模型；第一关不用，但同一美术体系须预留（见 §3） |

- 蓬松羊 V2.0 配套文件（来源目录 `fluffy-sheep-v2/`，均为 V2.0 的制作与验证资料，不进游戏）：`fluffy-sheep-v2.blend`（1,362,296 B）、`fluffy-sheep-v2.blend1`（备份）、`build_v2_stats.json`、`verify_v2.json`、`docs/`、`blender/`、`previews/`。V2.0 参数：5,872 tris、29 网格、5 材质、9 骨骼、6 动画、贴图 0、缩放 60.71。

### 1.4 贴图集（阶段一 §8.1，去重口径的实测底数）

| 贴图 | 路径 | 大小 | SHA-256（2026-12-11 重算） | 用途 | 状态 |
|---|---|---|---|---|---|
| 草皮 1024 | `~/workspace/films/yang-liao-ge-jiang/level1-art/textures/grass-top-1024.jpg` | 501,794 B | `15402dc66ff6de40d5ddf1cdf4407a96808f46c29078e0e8eb940485aa9bf936` | 地面/浮岛草皮（三件 v4 + 五变体共用） | 存在；去重未实施（各 GLB 仍内嵌重复份） |
| 泥土 1024 | `~/workspace/films/yang-liao-ge-jiang/level1-art/textures/dirt-top-1024.jpg` | 170,717 B | `76c9cef453d2dd7af6397e6cbf60a5a3611460687373f9f18de7ee86c3cc25d9` | 地面/浮岛泥土侧（三件 v4 + 五变体共用） | 存在；去重未实施 |
| 岩石 1024 | `~/workspace/films/yang-liao-ge-jiang/level1-art/textures/rock-bottom-1024.jpg` | 160,880 B | `08d78f7ceaaadc022fab67462d928e79fb3e199130d02f04c862682b8ec7ecd6` | 地面/浮岛岩石底部（三件 v4 + 五变体共用） | 存在；去重未实施 |
| 木箱 1024 | `~/workspace/films/yang-liao-ge-jiang/level1-art/textures/wood-plank-1024.jpg` | 148,744 B | `abefcd762ae589ed0d6bd434ce999f4311d8c4f0532119b454c3137f40a4c569` | 木箱木纹 | 存在；去重未实施 |
| **三张地形贴图合计** | — | **833,391 B**（501,794 + 170,717 + 160,880，实测） | — | — | 与阶段一 §9.2 一致 |
| **四张去重后贴图合计** | — | **982,135 B**（833,391 + 148,744，实测） | — | — | 阶段一写 982,391 B 为[估算]，本次实测为 982,135 B，相差 256 B，以本次实测为准 |

- 四张贴图的 SHA-256 本次已逐件重算；去重与 512 均未实施，贴图现状不影响本次对账结论（去重是后续制作项，见 §3）。
- 贴图来源另有 AI 生成原图（`media-generation-*.png`，约 2.2–6.7 MB/张）与 JSON 记录，均为制作过程文件，不进游戏。

### 1.5 七张视觉参考图（阶段二已验收；工程外 AI 生成的效果示意，不得打包进游戏，不计入包体预算）

| # | 图 | 文件 | 分辨率 | 大小（2026-12-11 重算） | SHA-256（2026-12-11 重算，两副本一致） | 存放位置 | 状态 |
|---|---|---|---|---|---|---|---|
| 1 | 整体关卡效果图 | `level1-stage2-visual-sample-2026-12-10-overview.png` | 2096×1184 | 2,646,979 B | `7fef5482542e14178b51805cd7f563ce693ee933aa9237bf17fe5fb2b844fedb` | hidden_files/ 与 review-repo/reports/ | 已验收；与阶段二交付一致，未修改 |
| 2 | 羊与场景比例图 | `level1-stage2-visual-sample-2026-12-10-sheep-scale.png` | 2048×1152 | 1,808,904 B | `7549746533039d06f99a7163394f11ae69e14f7888a3209003ec9efadfe9e1f0` | 同上 | 已验收；与阶段二交付一致，未修改 |
| 3 | 浮岛 B/C 细节图 | `level1-stage2-visual-sample-2026-12-10-floater-bc.png` | 2048×1152 | 1,675,930 B | `6f23913f1b0427b8317b4444d2a088526cb3ba95078ddd3b7809c8003d32a2ed` | 同上 | 已验收；与阶段二交付一致，未修改 |
| 4 | 薄高台与星星细节图 | `level1-stage2-visual-sample-2026-12-10-thin-platform-star.png` | 2048×1152 | 2,287,870 B | `4f41f756c6afe24a1a56b2f85156f1e50f4500bd180e40051eb58dd326d1a6a3` | 同上 | 已验收；与阶段二交付一致，未修改 |
| 5 | 终点旗与终点区域细节图 | `level1-stage2-visual-sample-2026-12-10-finish.png` | 2048×1152 | 2,707,408 B | `37bbcd1864abf430b46c50fc10394ef159de2d7924bf6e6f7ab55f430ab95b55` | 同上 | 已验收；与阶段二交付一致，未修改 |
| 6 | 真实游戏相机单帧构图验证图 | `level1-stage2-visual-sample-2026-12-10-camera-frame.png` | 2048×1152 | 3,358,131 B | `f26df2f772704bf5d5494dde885fceeb9967b62e7ed7f4e126461e4af5934157` | 同上 | 已验收；与阶段二交付一致，未修改；图中羊约为真实的 2.2 倍（缺口 4） |
| 7 | 羊近、中、远距离可读性验证图 | `level1-stage2-visual-sample-2026-12-10-sheep-distance.png` | 2736×912 | 2,652,032 B | `f0cb58f515a86213fffc61d622529f9596d4e7839ebab0b2b5365a7cedec9300` | 同上 | 已验收；与阶段二交付一致，未修改；中档约为真实的 2.7 倍，真实距离可读性未证明（缺口 2） |

- 7 张合计 17,137,254 B（约 16.34 MiB）；两副本（hidden_files/ 与 review-repo/reports/）逐件 SHA 一致；raw 直链前缀 `https://raw.githubusercontent.com/sww521/yang-liao-ge-jiang-review/main/reports/`（提交 `a0d1836d`，GitHub API 已核对）。
- 用途：全关美术语言总览参照（图 1）、羊与物件比例参照（图 2）、浮岛 B/C 分层参照（图 3）、薄高台与星星空间关系参照（图 4）、终点区构图参照（图 5）、真实单帧构图参照（图 6）、三档距离可读性参照（图 7）。详见阶段三报告 §6。

### 1.6 已接入的 8 个 GLB 与 17 个模型实例（测试工程内，代码已就绪；显示须 Prefab 建好 + 编辑器运行）

| GLB（测试工程内） | 实例数 | 对应关卡元素（摆放，中心 x，底面 y） | 实例命名（代码） | 状态 |
|---|---|---|---|---|
| `level1/ground-v4` | 6 | G1 四块平铺 (200,-60) (600,-60) (1000,-60) (1400,-60)；G5 (2200,-60)；G6 (3320,-60) | `terrain-model-0-0` … `terrain-model-0-3`、G5/G6 各 1 个 | 文件已拷入；Prefab[待 Windows 创建]；显示[待 Windows 验证] |
| `level1/floater-a-v4` | 2 | 浮岛 A (2540,0)；浮岛 C (2840,0) | `floater-0`、`floater-2`（沿用灰盒名） | 文件已拷入；Prefab[待 Windows 创建]；显示[待 Windows 验证] |
| `level1/crate-v4` | 4 | 木箱 (450,60) (950,60) (1930,220) (3380,60) | `mechanism-crate`（沿用灰盒名） | 文件已拷入；Prefab[待 Windows 创建]；显示[待 Windows 验证] |
| `level1/floater-140` | 1 | 浮岛 D (3050,40) | `floater-3`（沿用灰盒名） | 文件已拷入；Prefab[待 Windows 创建]；显示[待 Windows 验证] |
| `level1/ground-140` | 1 | G2 (1670,-20) | `terrain-model-1-0` | 文件已拷入；Prefab[待 Windows 创建]；显示[待 Windows 验证] |
| `level1/ground-240` | 1 | G4 (1860,-60) | `terrain-model-3-0` | 文件已拷入；Prefab[待 Windows 创建]；显示[待 Windows 验证] |
| `level1/ground-360` | 1 | G7 旗丘 (3780,120) | `terrain-model-6-0` | 文件已拷入；Prefab[待 Windows 创建]；显示[待 Windows 验证] |
| `level1/ground-thin-240` | 1 | G3 薄高台 (1860,180) | `terrain-model-2-0` | 文件已拷入；Prefab[待 Windows 创建]；显示[待 Windows 验证] |
| **合计** | **17** | 地形 10 + 静态浮岛 3 + 木箱 4 | — | 本轮重跑 `sweep-v2-scene3d.mjs`：A1 地形 10、A2 浮岛 3（B 排除）、A3 全关 17、B1 成功替换 17、D4 重建后再次 17，全部通过（Linux 侧 Node 测试，不是 Cocos 实机结论） |

- **浮岛 B 不换模型**：移动浮岛（amp 80）保持灰盒，等 Bug1 结论；`syncFloaters` 继续驱动灰盒节点。B/C 上下叠放的视觉分层（上亮下暗）待 N1–N5/N6 资产到位后再做，不改物理。
- **仍为灰盒的部分**：石柱 1、弹簧底座+线圈 6、星星 1、旗杆+旗面 2、浮岛 B 1（见 §3）。
- **节点总数**：改动前 25；Prefab 建好并加载成功后 28（G1 由 1 个灰盒变 4 个模型，+3）；Prefab 未建/加载失败时仍为 25（灰盒回退，预期行为）。

### 1.7 历史版本（存在，但未批准复用，不计入本次资产）

| 文件 | 位置 | 状态 |
|---|---|---|
| 地面 v1/v2/v3、浮岛 A v1/v2/v3、木箱 v1、蓬松羊 V1.0 | `~/workspace/films/yang-liao-ge-jiang/level1-art/*/v*/`、`fluffy-sheep-v1/` | 旧版制作过程文件，已被 v4/变体/V2.0 取代；阶段一批准复用的是 v4 与五变体，**不得把旧版当作可用资产复用**；木箱 v4 另有 UV 修复备份（`crate/v4/backup-uv-fix-2026-12-09/`，GLB + .blend 各 1） |
| 三羊参考图 PNG 与角色透明底 PNG | `~/workspace/user/files/1000044044_1_e4p9.png`（SHA `c07892b9…`，146,237 B）；`~/workspace/films/yang-liao-ge-jiang/characters/yang-1-smile-transparent.png`、`yang-2-stubborn-transparent.png`、`yang-3-cool-transparent.png` | 2D 参考图，不是 3D 模型；三羊参考图为羊美术标准，角色 PNG 为定稿图 |

## 二、缺失资产清单（逐项：缺什么、有无可复用资源、为什么做不出来）

| # | 缺失项（阶段一编号） | 缺什么 | 有无可复用已批准资源 | 为什么做不出来 / 现状 | 当前用什么代替（不得冒充） |
|---|---|---|---|---|---|
| M1 | N1 石柱模型（60×120×60，苔藓石柱，P0） | 石柱 GLB 1 个 | 无。films 目录穷举全部 `.glb`/`.blend`，无石柱文件；测试工程 assets 内无石柱相关文件 | 须 Blender 新建；本机无 Blender；Meshy 密钥未取到，做不出来 | 灰盒（灰色盒子 60×120×60，(620,60)），明确为占位 |
| M2 | N2 弹簧模型（底座 r45 + 线圈 r30，高约 56，金属底座 + 红色线圈 + 顶部垫片，实例化 3 次，P0） | 弹簧 GLB 1 个 | 无。同上，无弹簧文件 | 同上 | 灰盒（灰底座 + 红圆柱，(1480,40) (2370,40) (3480,40)），明确为占位 |
| M3 | N3 终点旗模型（杆高 120 + 旗面 60×40，木杆 + 红旗，P0） | 终点旗 GLB 1 个 | 无。同上，无旗文件 | 同上 | 灰盒（木杆 + 红布，(3760,240)），明确为占位；终点旗纯红旗口径不变 |
| M4 | N4 星星模型（五角星，视觉半径 30，金黄带微光，P0） | 星星 GLB 1 个 | 无。同上，无星星文件 | 同上 | 灰盒（金色球，(1670,180)），明确为占位；星星须大、亮、带光晕才够醒目（图 4 参照） |
| M5 | N5 检查点标记（小旗/地面光圈，直径约 60，淡色，实例化 3 次，P0） | 检查点标记 GLB 1 个 | 无。同上，无检查点文件 | 同上 | 无视觉（检查点本来就没有视觉模型）；飘字“✓ 检查点”仍由 EffectsView 世界飘字实现 |
| M6 | N6 天空与远景 2D 视差图层（淡蓝天、淡绿远山、白云、远处小浮岛，P0） | 视差图层资产 1 套 | 无。films 目录无 sky/parallax/backdrop/cloud/mountain 相关文件；测试工程 assets 内无 | 须美术制作 2D 图层；本机无制作工具链；阶段一已定“2D 视差图层为主，不建模”，不得拿 3D 灰盒几何体假冒远山云朵 | 天空暂用 CameraRig 已有的浅天蓝 Clear Color（SKY_BLUE 135,206,235，运行时的真实底色）；规格已定死在 `scene3d-layout.ts` 的 `BACKDROP_SPEC` |
| M7 | N7 落点阴影贴图（径向渐变椭圆，256×256，半透明黑，P0） | 贴图 1 张 + 程序逻辑 | 无 | 贴图与程序逻辑另行实施（美术做贴图、程序做逻辑）；本轮不做 | 无落点阴影；本轮不画假阴影 |
| M8 | N8 抛物线预览贴图（虚线圆点 + 落点圈，P1） | 贴图 1 套 + 程序逻辑 | 无 | 同上，另行实施；本轮不做 | 无抛物线预览；本轮不画假抛物线 |
| M9 | N9 草丛装饰（高约 20–30，10–15 个，P1） | 草丛 GLB 1 个 | 无 | 须 Blender/Meshy；本机无 Blender；Meshy 密钥未取到、免费版仅个人/评估用、商用授权上线前须处理 | 无；规格在 `BACKDROP_SPEC` |
| M10 | N10 小花装饰（白/黄，高约 15，8–12 个，P1） | 小花 GLB 1 个 | 无 | 同上 | 无；规格在 `BACKDROP_SPEC` |
| M11 | N11 蘑菇装饰（红帽，高约 25，3–5 个，P1） | 蘑菇 GLB 1 个 | 无 | 同上 | 无；规格在 `BACKDROP_SPEC` |
| M12 | N12 小石块装饰（直径约 20–30，6–10 个，P1） | 石块 GLB 1 个 | 无 | 同上 | 无；规格在 `BACKDROP_SPEC` |
| M13 | N13 远景树（高约 150–200，低饱和，3–5 个，P1） | 树 GLB 1 个 | 无 | 同上 | 无；规格在 `BACKDROP_SPEC`（L1 远景层） |
| M14 | N14 云朵（白色蓬松，4–6 个，缓慢漂移，P1） | 云 GLB 1 个 | 无 | 同上 | 无；规格在 `BACKDROP_SPEC`（L1 远景层） |
| M15 | N15 终点旗丘装饰（旗丘两侧小花/草，P2） | 装饰 1 套 | 无 | 同上 | 无；规格在 `BACKDROP_SPEC` |
| M16 | 憨笑羊目标外观（V2.1 手术式修订或全新建模） | 修订后羊 GLB 1 个 | 无。films 目录无任何 `*v2.1*`/`*v21*` 文件；V2.0 仍是唯一羊模型 | 两条路线均未批准（须 ChatGPT 审核 + 用户明确批准）；**不得擅自启动 V2.1**；本机无 Blender 也做不了修订 | 蓬松羊 V2.0 继续用（脸小、无大眼睛微笑，与样板图不同；实机截图里的羊将是 V2.0，这是已知差距，不是验收失败） |
| M17 | 贴图去重（五件变体 + 两件 v4 共 7 个 GLB 内嵌同一套贴图，只留 1 份） | 重导出 GLB（去重版） | 去重方式（外部共享贴图、改走 Cocos 材质引用）须另行批准 | 须重导出 GLB 与画质验收，另行批准；本轮未做；拷入工程的是原样 GLB（含重复内嵌贴图） | 原样 GLB；源体积 6,796,528 B 不得当作包体 |
| M18 | 512 贴图版本（单张贴图 1024→512，约 1/4 字节） | 512 版贴图 4 张 + 重导出 GLB | 无 512 版贴图文件 | 须制作 512 版并查画质（用户看对比图确认可接受后采用）；1024 原图保留回退；本轮未做 | 1024 原图；去重与 512 是两项不同措施，不得混为一项 |

- 缺失资产合计：新建模型 N1–N15 共 15 项（N1–N5 为 P0 必须有，N6 为 P0，N7–N8 为程序+贴图，N9–N15 为 P1/P2 装饰），另加羊 V2.1、贴图去重、512 三项。**没有任何一项缺失资产在本轮被补齐，也没有任何一项被灰盒或 AI 图冒充。**
- 可复用的已批准资源已全部用上：8 个 GLB（地面 v4、浮岛 A v4、木箱 v4、五变体）覆盖全部地面、浮岛、木箱，共 17 个实例；其余关卡元素无已批准资源可复用。

## 三、已完成与未完成事项

### 3.1 已完成（Linux 侧实测，[验收数据]）

1. 8 个 GLB 拷入测试工程 `assets/resources/level1/`，拷后 SHA 与来源逐件一致（本轮重算，见 §1.1–1.2）。
2. 4 个代码/测试文件就绪：`scene3d-layout.ts`（196 行）、`primitive-factory.ts`（168 行）、`LevelView.ts`（268 行）、`sweep-v2-scene3d.mjs`（208 行）；本轮重算 SHA 与阶段三报告一致，无漂移。
3. 本轮重跑 `sweep-v2-scene3d.mjs`：地形 10、浮岛 3（B 排除）、全关 17、木箱 4、成功替换 17、重建后再次 17，全部通过（Linux 侧 Node 测试，不是 Cocos 实机结论）。
4. 7 张视觉参考图两副本逐件 SHA 一致，与阶段二交付一致，未修改；raw 直链可用（提交 `a0d1836d`）。
5. 回退备份 2 份在位，SHA 与阶段三报告一致（`LevelView.ts.before-stage3` 的 SHA 与 V0 证据 SHA 逐字一致）。
6. 同步 ZIP 已制作并逐件核对（见 §5.2）：12 个文件，6,253,804 B，SHA-256 `67129b738a2e3aef845834effc6b22cd630c5b10fbd1d0a86b38028d3ff3bb5d`。
7. 贴图集实测底数已核对：三张地形贴图合计 833,391 B；四张去重后贴图合计 982,135 B（实测，阶段一的 982,391 B 为[估算]，相差 256 B，以本次实测为准）。

### 3.2 未完成（全部[待 Windows 验证]或[待决策]，不得写成通过）

1. 8 个 Prefab 未创建（[待 Windows 创建]）。
2. 8 个 GLB 的 Windows 编辑器导入未验证（无 `.meta`、无导入报错核对、材质/贴图显示未核对）。
3. 17 个模型实例在真实第一关场景中的显示未验证（无实机截图）。
4. 真实第一关场景运行画面、试玩视频未产生。
5. FPS、内存、Draw Call、包体、加载、稳定性全部未测（无实测数据，不得编造）。
6. N1–N15、羊 V2.1、贴图去重、512 全部未做（见 §2）。
7. 阶段二四项缺口原样保留：①整体场景视觉验收核心缺口（无单张图同时满足“真实单帧 + 全关入画”）；②真实游戏距离下羊脸可读性未证明；③终点区与浮岛区真实单帧构图未验证；④图 6 羊的真实单帧比例未验证。
8. 阶段一待决策事项原样保留（方案整体、背景风格、木箱 UV、RockDark/泥土色、512 画质、Draw Call 方向与 60 目标、羊路线、接入技术路线、Meshy 备选），除阶段二开工已批准外均未动。
9. 木箱 v4 UV 问题未定（R12）、RockDark 补丁与泥土偏橙未定（R13）、G1 平铺接缝未验证（R3）、浮岛 B/C 视觉分层未做（R6）。

## 四、测试工程变更文件清单（本轮未修改测试工程代码）

### 4.1 本轮声明

**本轮未修改测试工程代码。** 本轮只做对账、检查与文档制作，未改任何测试工程文件。下表为阶段三的 12 个文件（当前变更清单），本轮逐件重算 SHA，与阶段三报告一致、无漂移。

### 4.2 当前变更清单（12 个文件，2026-12-11 重算）

| # | 文件（测试工程内相对路径） | 状态 | SHA-256（2026-12-11 重算） | 说明 |
|---|---|---|---|---|
| 1 | `assets/resources/level1/ground-v4.glb` | 阶段三新增 | `98c919e00cbd7d5ec3f33181f6c19783ba0dfbda7941af49b482c50730c5c725` | 地面 v4，981,984 B |
| 2 | `assets/resources/level1/floater-a-v4.glb` | 阶段三新增 | `0991a487b7b734137820cd5351d2816330ac1d4123e5068debfb44f1004a3c22` | 浮岛 A v4，947,792 B |
| 3 | `assets/resources/level1/crate-v4.glb` | 阶段三新增 | `de86068f217fffac54f9dc14a17c2d672a565c763d4814e3c29e06598b909602` | 木箱 v4，197,784 B |
| 4 | `assets/resources/level1/floater-140.glb` | 阶段三新增 | `1d03e006d8e33028a1240db0968b80bbc1c20979ca3bcb65bb113ecaf7c02556` | 浮岛 140 变体，940,964 B |
| 5 | `assets/resources/level1/ground-140.glb` | 阶段三新增 | `54761d08f1dabc104f1ae60928ec1ad878a57aa180b57c1c17d4308a058d93e6` | 地面 140 变体，899,488 B |
| 6 | `assets/resources/level1/ground-240.glb` | 阶段三新增 | `503722a2f6476049d88bac6d2308a14c9e207f6e0d778d8026c605546d2e196d` | 地面 240 变体，933,512 B |
| 7 | `assets/resources/level1/ground-360.glb` | 阶段三新增 | `13e02b6a97cad0d35c9ccf82695cbae2778a884f3944f9136498541171e7402d` | 地面 360 变体，968,736 B |
| 8 | `assets/resources/level1/ground-thin-240.glb` | 阶段三新增 | `53959f12fc9b55c95facf1d8b964251c33cc71c15e9aee5fe2fe854783c03c95` | 薄板 240 变体，926,268 B |
| 9 | `assets/scripts/core/scene3d-layout.ts` | 阶段三新增 | `c9d174cd483c2762c92956fb8b8febcd310f587708e3525ecb99f416e338c491` | 摆放表 + 背景/装饰规格，196 行 |
| 10 | `assets/scripts/components/primitive-factory.ts` | 阶段三修改 | `ead024655ec6bf086c0fa68d0c5588ef5fa52a727a99f9cc10713687ba53d17a` | 加 `loadModelNode`，168 行 |
| 11 | `assets/scripts/components/LevelView.ts` | 阶段三修改 | `c2faa125e0b33e402536554dcba4617e0b3f1127b9e50bdc5d653b260d9038c3` | 加模型替换分支，268 行 |
| 12 | `tools/verify/sweep-v2-scene3d.mjs` | 阶段三新增 | `9dc3990ce90a6eb7b09d3d97b1213e4710b079363f5bf3cd41557609fe1b38a8` | 阶段三扫测，208 行 |

- 未改动：`first-level.ts`、`GameFlow.ts`、`SheepView.ts`、`CameraRig.ts`、全部关卡数据、物理、碰撞、Bug1/Bug2/Bug3 相关代码；未新建、未修改任何 `.scene`/`.meta`；蓬松羊 V2.0 GLB 未动；测试工程内无 `.prefab` 文件（Prefab 只在 Windows）。
- 测试工程不是 git 仓库（无 `.git`），无法做 git 提交；回退靠 §6 的备份文件 + 删 `assets/resources/level1/`。

## 五、同步 ZIP 与回退方案

### 5.1 同步 ZIP（本轮制作，供用户解压到 Windows 测试工程根目录）

| 项 | 内容 |
|---|---|
| 文件名 | `yang-liao-ge-jiang-v2-sheep-test-stage3-sync-2026-12-11.zip` |
| 存放位置 | `~/workspace/goals/yang-liao-ge-jiang-mini-game/hidden_files/`（由主代理发给用户） |
| 大小 | 6,253,804 B（约 5.96 MiB） |
| SHA-256 | `67129b738a2e3aef845834effc6b22cd630c5b10fbd1d0a86b38028d3ff3bb5d` |
| 内容 | 上述 12 个文件，相对路径保持不变（`assets/resources/level1/…`、`assets/scripts/…`、`tools/verify/…`），解压到 Windows 测试工程根目录即覆盖到正确位置 |
| 核对 | ZIP 解压后逐件重算 SHA，与 §4.2 清单逐件一致（已验证，见自查记录） |
| 使用方法 | 先备份 Windows 端同名文件（见手册第 0 步），再解压覆盖；不要解压到正式工程 |

### 5.2 回退方案（沿用阶段三报告 §11，本轮未变）

| 场景 | 回滚方法 | 影响 |
|---|---|---|
| 某个模型有问题 | 删掉 Windows 测试工程 `assets/resources/level1/` 下对应 GLB 与 Prefab，该位置自动回灰盒（加载失败即回退） | 局部回退，游戏逻辑零影响 |
| 全部新美术有问题 | 删掉 `assets/resources/level1/` 下所有 GLB 与 Prefab，场景自动回退到全灰盒 | 视觉回退，游戏逻辑零影响 |
| 阶段三代码有问题 | 用备份文件覆盖回 `LevelView.ts` 与 `primitive-factory.ts`（见下表），删 `scene3d-layout.ts` 与 `sweep-v2-scene3d.mjs`，重跑 tsc + `npm test` | 代码回退，场景文件没动过，无需恢复 |
| 羊 V2.0 不受影响 | 本阶段未动羊模型与羊代码 | — |

- 回退备份（`~/workspace/goals/yang-liao-ge-jiang-mini-game/hidden_files/stage3-rollback/`，逐字核对，本轮重算一致）：
  - `LevelView.ts.before-stage3`，SHA-256 `24eafe86afca3ec8f5e28ca263b8f2e5e0822ac32807537790cdb084e115a3ae`——与 V0 证据的 LevelView.ts SHA 逐字一致。
  - `primitive-factory.ts.before-stage3`，SHA-256 `c8b21bb8f4bebe36a730f1d9bd382d236aaee3e6cc939f8f0c0495d4cfab9ac7`——与改动后文件的 diff 只有 import 行与文末追加的 `loadModelNode` 一节。
- 回退验证：覆盖备份文件后重跑 `npm run typecheck`（0 错误）与 `npm test`（sweep 103、sweep-level1 46、bootstrap-check 35，全部 0 失败）即回退完成；再跑 `node tools/verify/sweep-v2-levelview.mjs`（31 通过、0 失败）即表现层回到改动前。
- 本轮新增回退物：同步 ZIP 本身即当前 12 个文件的完整备份（SHA 已核对）；Windows 端解压前备份的同名文件另行保留在用户电脑上。

## 六、工程访问声明

- **正式工程：未访问**（包括只读访问）。未列目录、未扫描、未哈希、未复制正式工程的任何文件。
- **查找范围声明**：本轮全部查找命令均限定在具体目录内（`~/workspace/films/yang-liao-ge-jiang`、`~/workspace/cocos/yang-liao-ge-jiang-v2-sheep-test/assets`、`~/workspace/goals/yang-liao-ge-jiang-mini-game/hidden_files`、`~/workspace/goals/yang-liao-ge-jiang-mini-game/review-repo/reports`）；未使用裸 `find ~/workspace`（上一轮的教训，本轮已遵守）。
- **测试工程：本轮未修改**。只读核对 + 重跑扫测，未改任何测试工程文件；未修改场景、关卡数据、模型、材质、贴图或 `.meta`；未进行 Cocos 导入；未接入正式第一关；未改变关卡坐标、碰撞、物理、输入状态机、发射、重生、星星、检查点和终点逻辑；未覆盖现有 V2.0 模型；未擅自确定羊模型路线；未擅自启动 V2.1；未擅自启动下一阶段。
- **未推送**：本报告与手册只写在本地文件，未推送到 GitHub；推送由主代理统一做。

## 七、变更卡

| 项 | 内容 |
|---|---|
| 风险等级 | **低**：本轮只做对账、检查与文档，未改任何测试工程文件；零工程风险。唯一风险是状态被误读（把“文件存在”当作“导入成功”或“显示成功”），已在 §0.1 与各表状态栏中逐项区分 |
| 修改文件 | 新增：本报告（资产对账报告）、配套手册（Windows 验证操作手册）、同步 ZIP（12 个阶段三文件打包）。修改：无。测试工程文件：无修改 |
| 自动测试 | 本轮重跑 `sweep-v2-scene3d.mjs`：地形 10、浮岛 3、木箱 4、全关 17、成功替换 17、重建后再次 17，全部通过（Linux 侧 Node 测试，不是 Cocos 实机结论）。其余测试未重跑（本轮未改代码，阶段三结果仍有效：tsc 0 错误；sweep 103/0；sweep-level1 46/0；bootstrap-check 35/0；sweep-v2-levelview 31/0） |
| 回退方式 | 本轮无工程修改，无需回退；阶段三回退见 §5.2；同步 ZIP 本身即 12 个文件的完整备份 |
| 未验证事项 | 全部 Cocos 实机项（8 个 Prefab 创建、8 个 GLB 的 Windows 导入、17 个实例显示、截图/视频、FPS/内存/Draw Call/包体）；N1–N15；羊 V2.1/全新建模路线；贴图去重与 512；阶段二四项缺口；微信 4MB 规则发布前复核 |

## 八、自查记录

- 全部大小与 SHA-256 均为 2026-12-11 从实际文件逐件重算，与阶段三报告逐件一致，无漂移；七张图两副本逐件一致；贴图集三张合计 833,391 B 与阶段一一致，四张合计 982,135 B（实测）与阶段一的 982,391 B[估算]相差 256 B，以本次实测为准。
- 缺口检查方法：films 目录穷举全部 `.glb`/`.blend`（共 36 个文件，18 个 .glb + 18 个 .blend，均为地面/浮岛/木箱 v1–v4 与变体、蓬松羊 v1/v2），无 N1–N15 相关文件；按名称搜索石柱/弹簧/星星/旗/检查点/天空/云/装饰亦无模型文件；测试工程 assets 内无 N1–N15 相关文件；无任何 `*v2.1*`/`*v21*` 文件；无 Meshy 相关文件。（订正：初稿写 33 个为误记，实为 36 个，主代理复核时逐件重数并修正；结论不变——无 N1–N15 相关文件。）
- 同步 ZIP 解压后逐件重算 SHA，与 §4.2 清单逐件一致。
- 本轮重跑 `sweep-v2-scene3d.mjs` 全部通过；“prefab 为空、保持灰盒占位”的警告为 mock 的预期回退行为（mock 未注册 Prefab），不是故障。
- 本报告两份副本（工作副本与审查仓库副本）须逐字节一致，由主代理推送时核对。
- 完成后停止，等待 ChatGPT 审核与 Windows 验证。未通过不得进入下一阶段，不得自行宣布最终验收通过。
