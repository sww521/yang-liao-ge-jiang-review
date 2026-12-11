# 测试包清单（线 C 修订版，2026-12-11，第三轮复审后修订·线 3）

- 修订目录：`hidden_files/review-round3-revision-2026-12-11/`（目标工作区内）
- 原件目录：`hidden_files/mesh-swap-test-package-2026-12-11/`（原件未覆盖、不修改）
- 生成时间：2026-12-11（UTC+8）
- 执行门：须 ChatGPT 审核同意后，才由用户在 Windows 上执行；本轮不执行任何 Windows 操作。
- 本轮严禁新增公开仓库推送；本清单所列文件均未推送。

## 修订版文件（本目录内）

| 文件 | 大小（字节） | 行数 | SHA-256 | 说明 |
|---|---|---|---|---|
| `TestMeshSwap.ts` | 21,759 | 370 | `1c3f149012bd4f4f2bab34a0e8a5311502994095c45b6cb669f3b5cc35a50dec` | 测试脚本修订版：严格失败即停止 + `restoreOriginal()` 空引用安全；A1–A8 保持“待 T0 验证” |
| `windows-operation-steps.md` | 24,344 | 161 | `cff9e1706788f9341b6593ec5c3c82aaaf6ab475839ac8be5ab0315d4fb11b69` | Windows 操作步骤修订版：P1b 四项版本门 + P1b-ISO 隔离方案 + T0/T1/T2 失败即停新行为 |
| `package-manifest.md` | （见下） | — | （见下） | 本清单 |
| `line-3-test-package-revision.md` | — | — | 见修订说明 | 一页摘要、技术说明、逐项差异对照、静态检查记录、SHA 表、已完成 / 未完成 / 待验证、风险与回退 |
| `line-c-sections-revised.md` | — | — | 见修订说明 | 线 C 章节 §3.4 / §3.6 / §3.7 修订后全文（供协调员汇入修订后的线 C 章节） |

## 未修订文件（仍在原件目录内，原件 SHA 未变，本次修订未动）

| 文件 | 大小（字节） | 行数 | SHA-256 | 说明 |
|---|---|---|---|---|
| `mouth-donor-v2.1.glb` | 22,416 | — | `283b40f8fccc13400f26116c45900d7e47860bbb59e8a0a05bb478658c6e89cb` | 供体 A：只含 V2.1 嘴网格 `SmileCurveV21` 的独立小 GLB（396 顶点、260 tris，含完整 9 骨骼蒙皮） |
| `red-test-material-guide.md` | 4,711 | 57 | `24111230a33181e9ced73ae7a09d369abacadb65973023a03985a44881a01b37` | 红色测试材质准备说明（只给步骤；材质文件须 Windows 端新建） |
| `export-mouth-donor.py` | 2,317 | 53 | `cbf01b85c7d4eedb6a36bc9774bc901ccb024888bef543a8a8615ac9a4dbb387` | 供体导出脚本（过程复现用；Blender 4.0.2 headless，源为 V2.1 `.blend` 工作副本） |

## 原件对照（修订前的值，备查）

| 文件 | 修订前行数 / 大小 | 修订前 SHA-256 |
|---|---|---|
| `TestMeshSwap.ts`（原件） | 272 行 / 15,317 B | `8583b7c95e19d6fa6f6c6a56d16ab180e56700e1b1931b7434f70a0cfb703212` |
| `windows-operation-steps.md`（原件） | 132 行 / 14,671 B | `4cdad6c946338de2213caf3906663071df2113c4433f2b0177c6d50c071ac07c` |
| `package-manifest.md`（原件） | 2,654 B | `eca87fd43cda7e9fadea0427cc4532f27b5ba9d511c20aaa35a5332c52104731` |

## 源文件（不在包内，只读，未动）

| 文件 | 大小（字节） | SHA-256 | 导出前 / 导出后复核 |
|---|---|---|---|
| V2.1 GLB `hidden_files/v21-prototype-2026-12-11/sheep-v21/fluffy-sheep-v2.1.glb` | 427,236 | `01fbb4ea8285692b08cd36f2b807d72aacb1180bddd4446e5ed759d69174738f` | 导出前一致；导出后一致，未动 |
| V2.1 `.blend` `hidden_files/v21-prototype-2026-12-11/sheep-v21/fluffy-sheep-v2.1.blend` | 1,354,000 | `e976ab396a485eb6a5ed7624918355672fcfaf642346d203645bc64c0200878a` | 导出前一致；导出后一致，未动（实际导出用的是其 `/tmp` 工作副本） |
| V2.0 GLB `~/workspace/films/yang-liao-ge-jiang/fluffy-sheep-v2/fluffy-sheep-v2.glb` | 415,784 | `96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d` | 仅作版本对照复核，未动 |

## 本清单自身

- 本清单不列自身的 SHA-256（自引用无法闭合）；本清单的 SHA-256 记录在修订说明
  `line-3-test-package-revision.md` §5 新 SHA-256 表中，以备核对。
- 本清单所列修订版两个文件的 SHA，以 `line-3-test-package-revision.md` §5 的表为准，
  两处一致（本轮 `sha256sum` 实测，协调员复核时重算）。
