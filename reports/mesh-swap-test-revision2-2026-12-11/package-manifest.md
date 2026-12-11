# 测试包清单（线 C 修订版 2，2026-12-11，ChatGPT 审核提交 2cb1316c 后的第二次修订）

- 修订目录：`hidden_files/mesh-swap-test-revision2-2026-12-11/`（目标工作区内，本轮全部交付物）
- 上一版目录：`hidden_files/review-round3-revision-2026-12-11/`（上一版未覆盖、不修改）
- 原件目录：`hidden_files/mesh-swap-test-package-2026-12-11/`（原件未覆盖、不修改）
- 生成时间：2026-12-11（UTC+8）
- 执行门：须 ChatGPT 审核同意后，才由用户在 Windows 上执行；本轮不执行任何 Windows 操作，不执行 T0、T1、T2。
- 版本门（继续严格）：测试工程当前只有 V2.0 羊，V2.1 羊实例尚未准备好；P1b-ISO 仍然只是候选隔离方案，不得写成已经完成；不得覆盖 V2.0，不得手写 Prefab，不得触碰正式工程；V2.1 隔离置入方案须单独等待 ChatGPT 审核和用户批准。
- 推送状态（撰写时状态，2026-12-11）：本修订版 2 只写本地，未新增公开推送、不发布 Release；是否推送待用户指令。
- 更正（关于上一版清单的状态陈述）：上一版清单（修订版，`hidden_files/review-round3-revision-2026-12-11/package-manifest.md`）中“本清单所列文件均未推送”为撰写时状态；该清单所列修订版文件已于 2026-12-11 随提交 `2cb1316c8b59d09237cb3e1ab42f1daf83bbedbb` 推送（13 个文件，远程 Blob SHA 已核对一致）。本清单不再重复无时间限定的“未推送”陈述。

## 修订版 2 文件（本目录内）

| 文件 | 大小（字节） | 行数 | SHA-256 | 说明 |
|---|---|---|---|---|
| `TestMeshSwap.ts` | 32,667 | 515 | `f75ff9da06e8cc72e6bc35f3dc235e6f21e736a24bcde540dab432bb9d60ebfd` | 测试脚本修订版 2：restoreOriginal() null 恢复 + 读回核对、T0/T1 两层验收、T2 前置剪辑检查、24 格三态；A1–A8 + 新增 A9 全部保持“待 T0 验证” |
| `windows-operation-steps.md` | （见下） | （见下） | （见下） | Windows 操作步骤修订版 2：T2-0 前置剪辑检查 + T0/T1 两层验收 + §7 三态规则 + §9 R1 新恢复确认 |
| `package-manifest.md` | （见下） | — | （见下） | 本清单 |
| `line-c-sections-revision2-note.md` | — | — | 见修订说明 | 线 C §3.4 / §3.6 / §3.7 修订说明（改了哪几句、为什么；不重写章节全文） |
| `revision2-summary.md` | — | — | 见修订说明 | 一页摘要、技术说明、逐项 diff、静态检查记录、SHA 表、已完成 / 未完成 / 待验证、风险与回退 |

## 未修订文件（仍在原件目录内，原件 SHA 未变，本次修订未动）

| 文件 | 大小（字节） | 行数 | SHA-256 | 说明 |
|---|---|---|---|---|
| `mouth-donor-v2.1.glb` | 22,416 | — | `283b40f8fccc13400f26116c45900d7e47860bbb59e8a0a05bb478658c6e89cb` | 供体 A：只含 V2.1 嘴网格 `SmileCurveV21` 的独立小 GLB（396 顶点、260 tris，含完整 9 骨骼蒙皮） |
| `red-test-material-guide.md` | 4,711 | 57 | `24111230a33181e9ced73ae7a09d369abacadb65973023a03985a44881a01b37` | 红色测试材质准备说明（只给步骤；材质文件须 Windows 端新建） |
| `export-mouth-donor.py` | 2,317 | 53 | `cbf01b85c7d4eedb6a36bc9774bc901ccb024888bef543a8a8615ac9a4dbb387` | 供体导出脚本（过程复现用；Blender 4.0.2 headless，源为 V2.1 `.blend` 工作副本） |

## 原件与上一版对照（备查）

| 文件 | 修订前行数 / 大小 | 修订前 SHA-256 |
|---|---|---|
| `TestMeshSwap.ts`（原件） | 272 行 / 15,317 B | `8583b7c95e19d6fa6f6c6a56d16ab180e56700e1b1931b7434f70a0cfb703212` |
| `TestMeshSwap.ts`（上一版，修订版） | 370 行 / 21,759 B | `1c3f149012bd4f4f2bab34a0e8a5311502994095c45b6cb669f3b5cc35a50dec` |
| `windows-operation-steps.md`（原件） | 132 行 / 14,671 B | `4cdad6c946338de2213caf3906663071df2113c4433f2b0177c6d50c071ac07c` |
| `windows-operation-steps.md`（上一版，修订版） | 161 行 / 24,344 B | `cff9e1706788f9341b6593ec5c3c82aaaf6ab475839ac8be5ab0315d4fb11b69` |
| `package-manifest.md`（上一版，修订版） | 4,056 B | `1b1f6e2bd8ad8c67887da6747038a6b8f2ecb19a55ceff89a5913be5fb46085a` |

## 源文件（不在包内，只读，未动）

| 文件 | 大小（字节） | SHA-256 | 导出前 / 导出后复核 |
|---|---|---|---|
| V2.1 GLB `hidden_files/v21-prototype-2026-12-11/sheep-v21/fluffy-sheep-v2.1.glb` | 427,236 | `01fbb4ea8285692b08cd36f2b807d72aacb1180bddd4446e5ed759d69174738f` | 导出前一致；导出后一致，未动 |
| V2.1 `.blend` `hidden_files/v21-prototype-2026-12-11/sheep-v21/fluffy-sheep-v2.1.blend` | 1,354,000 | `e976ab396a485eb6a5ed7624918355672fcfaf642346d203645bc64c0200878a` | 导出前一致；导出后一致，未动（实际导出用的是其 `/tmp` 工作副本） |
| V2.0 GLB `~/workspace/films/yang-liao-ge-jiang/fluffy-sheep-v2/fluffy-sheep-v2.glb` | 415,784 | `96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d` | 仅作版本对照复核，未动 |

## 本清单自身

- 本清单不列自身的 SHA-256（自引用无法闭合）；本清单的 SHA-256 记录在修订说明
  `revision2-summary.md` §5 新 SHA-256 表中，以备核对。
- 本清单所列修订版 2 两个文件的 SHA，以 `revision2-summary.md` §5 的表为准，
  两处一致（本轮 `sha256sum` 实测）。
