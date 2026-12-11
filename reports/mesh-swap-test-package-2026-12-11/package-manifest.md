# 测试包清单（线 C，2026-12-11）

- 测试包目录：`hidden_files/mesh-swap-test-package-2026-12-11/`（目标工作区内）
- 生成时间：2026-12-11（UTC+8）
- 执行门：须 ChatGPT 审核同意后，才由用户在 Windows 上执行；本轮不执行任何 Windows 操作。
- 本轮严禁新增公开仓库推送；本清单所列文件均未推送。

## 包内文件

| 文件 | 大小（字节） | 行数 | SHA-256 | 说明 |
|---|---|---|---|---|
| `mouth-donor-v2.1.glb` | 22,416 | — | `283b40f8fccc13400f26116c45900d7e47860bbb59e8a0a05bb478658c6e89cb` | 供体 A：只含 V2.1 嘴网格 `SmileCurveV21` 的独立小 GLB（396 顶点、260 tris，含完整 9 骨骼蒙皮） |
| `TestMeshSwap.ts` | 15,317 | 272 | `8583b7c95e19d6fa6f6c6a56d16ab180e56700e1b1931b7434f70a0cfb703212` | 测试脚本：覆盖 T0/T1/T2，挂到测试场景羊实例根节点上 |
| `red-test-material-guide.md` | 4,711 | 57 | `24111230a33181e9ced73ae7a09d369abacadb65973023a03985a44881a01b37` | 红色测试材质准备说明（只给步骤；材质文件须 Windows 端新建） |
| `windows-operation-steps.md` | 14,671 | 132 | `4cdad6c946338de2213caf3906663071df2113c4433f2b0177c6d50c071ac07c` | Windows 测试工程完整操作步骤（P0–P3、T0/T1/T2/T3、24 格验收表、回退四项确认） |
| `export-mouth-donor.py` | 2,317 | 53 | `cbf01b85c7d4eedb6a36bc9774bc901ccb024888bef543a8a8615ac9a4dbb387` | 供体导出脚本（过程复现用；Blender 4.0.2 headless，源为 V2.1 `.blend` 工作副本） |
| `package-manifest.md` | （见下） | — | （见下） | 本清单 |

## 源文件（不在包内，只读，未动）

| 文件 | 大小（字节） | SHA-256 | 导出前 / 导出后复核 |
|---|---|---|---|
| V2.1 GLB `hidden_files/v21-prototype-2026-12-11/sheep-v21/fluffy-sheep-v2.1.glb` | 427,236 | `01fbb4ea8285692b08cd36f2b807d72aacb1180bddd4446e5ed759d69174738f` | 导出前一致；导出后一致，未动 |
| V2.1 `.blend` `hidden_files/v21-prototype-2026-12-11/sheep-v21/fluffy-sheep-v2.1.blend` | 1,354,000 | `e976ab396a485eb6a5ed7624918355672fcfaf642346d203645bc64c0200878a` | 导出前一致；导出后一致，未动（实际导出用的是其 `/tmp` 工作副本） |
| V2.0 GLB `~/workspace/films/yang-liao-ge-jiang/fluffy-sheep-v2/fluffy-sheep-v2.glb` | 415,784 | `96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d` | 仅作版本对照复核，未动 |

## 本清单自身

- 本清单不列自身的 SHA-256（自引用无法闭合）；本清单的 SHA-256 记录在章节文件
  `hidden_files/review-round3-2026-12-11/line-c-mesh-swap-test-package.md` §1 中，
  以备核对。
