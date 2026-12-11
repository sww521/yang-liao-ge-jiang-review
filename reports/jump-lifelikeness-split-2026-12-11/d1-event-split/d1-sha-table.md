# D1 SHA 表 — 事件动画拆分交付（2026-12-11）

工作目录：`hidden_files/jump-lifelikeness-split-2026-12-11/d1-event-split/`
行数栏“—”表示二进制文件；文档行数以 `wc -l` 计。SHA-256 以本表定稿时 `sha256sum` 实测为准；本表文件自身的 SHA 在定稿后测量、见最终汇报（本表定稿后未再修改）。

## 1. 交付文件

| 文件 | 行数 | 大小（B） | SHA-256 |
| --- | --- | --- | --- |
| `sheep-v21-jump-split.blend` | — | 1,442,752 | `56ae1119c4ebd4d7ac4f42b16e31a44dd4d1972a5e6823d17b0886058f67e176` |
| `sheep-v21-jump-split.glb` | — | 519,632 | `db79a6d5cd395e45047a811f493847138e7704fde6aff858d07710a996e881ca` |
| `d1-event-split-preview.mp4` | — | 238,067 | `105aa41bdac71cf809ba754a4db310a854cae811d57b84c4f75313c759fb97e9` |
| `d1-event-split.md` | 174 | 21,970 | `c8c3a7d7c1562a359f6a88b23db01407885e0bef525b84df27f3f98c30c73fc0` |
| `d1-frame-check.md` | 46 | 5,578 | `2801de5033195ed4ef944b6946ba03de8ee4c48dd323025612f7e07b223e2919` |
| `d1-split-report.json` | 130 | 2,141 | `bd8616af43c492cab39545f2742d927b4d4e88faf540d21c685602978412eafc` |
| `d1-verify-glb-raw.txt` | 55 | 3,070 | `77231f1b77fd03adacdbd80ad43a59daf55170dcf59a1d245c3d4b5fc2af52c0` |
| `d1-blend-diff-raw.txt` | 19 | 1,177 | `a27722acfcb513fdfab91bf9b0aa5d829d5fd2bc85d8b1af31a9f565b8cbd9ba` |

### 抽帧核对静帧（`renders/`，Workbench 640×360）

| 文件 | 大小（B） | SHA-256 |
| --- | --- | --- |
| `renders/d1_idle_loop_f001.png` | 251,054 | `737ee852a6261a7dc05dc8be37caab3f55a370da30744346e3597b04d8ecd564` |
| `renders/d1_charge_hold_f022.png` | 249,743 | `031139fd8af0275bd2dff20735a2007d80978714444e9f5e96116dc26778b068` |
| `renders/d1_takeoff_f010.png` | 251,165 | `5d9615eb947cb32740be60816f6d24a14ddb78cb7c5702157ddcee8d5fd26c1a` |
| `renders/d1_air_loop_f014.png` | 250,814 | `341209d7dcc525f7e2382d74b5eda978e2b4b30dda90c350456371dea03acaf5` |
| `renders/d1_air_loop_f024_closetail.png` | 250,661 | `64e29aa36e893fb506c0eb8008b7711e560b3216c0c86c5531b1b897c63dd48e` |
| `renders/d1_land_light_f008.png` | 250,328 | `ae63c6ddec6e810f21967dfd15aad5c53519c269e95b18841d1eea7624e8e77d` |
| `renders/d1_link_jump_f014.png` | 250,414 | `f58c244e2a623a9fad49a1822567ecf7bda14290e52a6a5af80c61d26c835df6` |
| `renders/d1_land_heavy_f006.png` | 247,158 | `1b04d5a27130fe05ac488345ebc2a27ac3370ec188235006ee60d1a322bd34c4` |

## 2. 只读原件（本轮重核，未动）

| 文件 | 大小（B） | SHA-256 | 状态 |
| --- | --- | --- | --- |
| V2.1 `.blend`（`hidden_files/v21-prototype-2026-12-11/sheep-v21/fluffy-sheep-v2.1.blend`） | 1,354,000 | `e976ab396a485eb6a5ed7624918355672fcfaf642346d203645bc64c0200878a` | 未动 |
| V2.1 GLB（同目录 `fluffy-sheep-v2.1.glb`） | 427,236 | `01fbb4ea8285692b08cd36f2b807d72aacb1180bddd4446e5ed759d69174738f` | 未动 |
| V2.0 GLB（`~/workspace/films/yang-liao-ge-jiang/fluffy-sheep-v2/fluffy-sheep-v2.glb`） | 415,784 | `96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d` | 未动 |
| 样板 `.blend`（`hidden_files/jump-lifelikeness-sample-2026-12-11/sheep-v21-jump-sample.blend`） | 1,385,704 | `80ee1d2cb5e764f03dc4226c0fc0d4ec1cc865e7c6c4da5978054bf460885d67` | 未动 |
| 样板 GLB（同目录 `sheep-v21-jump-sample.glb`） | 456,364 | `946107226e1d433ee29c9e5f43f496a7efb11d0e9d82b694586e0299797518ed` | 未动 |

## 3. 原 6 剪辑＋`jump_sample` 未动的自查证据（GLB 解析，原始输出 `d1-verify-glb-raw.txt`）

| 检查项 | 结果 |
| --- | --- |
| 结构对照（新 GLB vs V2.1 GLB） | 节点 40 / 网格 29 / 顶点 6,057 / 三角面 5,932 / skin 1 / 材质 5，全部一致；动画 6→14（仅新增 7 个事件剪辑），每剪辑 27 通道 |
| 原 6 剪辑＋`jump_sample` vs 样板 GLB | 平移/缩放最大差 0.0；旋转最大差 0.039–0.055° |
| 旋转差 0.039–0.055° 是否拆分造成 | **否**：同一导出命令重导未拆分的样板原件，得出完全相同的 0.039–0.055°（对照实验）。属重导批次噪声（约 1/20 度），如实记录，不写成 0.0 |
| 新 7 剪辑 vs 源段落（GLB 逐采样） | 旋转最大差 0.036–0.093°；平移/缩放 0.0 |
| 新 7 剪辑 vs 源段落（`.blend` 逐帧求值，原始输出 `d1-blend-diff-raw.txt`） | idle 0.0000°、charge 0.0000°、takeoff 0.106°、air 0.0000°、land_light 0.0000°、link 0.083°、land_heavy 0.0000° |
| `.blend` 内原件指纹 | 7 个原件 Action 全部关键帧坐标在拆分前后逐值相同（拆分脚本内比对＋重开文件后复核，均为 UNCHANGED） |
| `air_loop` 闭合尾 | GLB 实测 \|末帧−首帧\| 最大 0.038° |

## 4. 导出与渲染

- 导出：Blender 4.0.2，`export_scene.gltf`，GLB / Y-up / apply=False / animations=ACTIONS / skins=True / morph=False / cameras/lights=False / force_sampling=True。新 GLB 519,632 B（样板 GLB 456,364 B，＋63,268 B；V2.1 GLB 427,236 B，＋92,396 B；增量为 7 个新剪辑的烘焙采样数据，几何未变）。
- 预览视频：Workbench 640×360、24 fps、162 帧、6.75 秒（12＋22＋10＋24＋16＋14＋10＋24＋18＋12）；渲染源帧 116 张在 `/tmp/d1_render/`（临时文件，不交付）。
- 抽帧：8 张静帧均已目视（见 `d1-frame-check.md`），无模型炸开、无零件脱落。
