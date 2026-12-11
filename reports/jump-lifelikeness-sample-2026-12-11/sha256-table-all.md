# SHA-256 总表 — D 线动作样板全部交付（2026-12-11）

工作目录：`~/workspace/goals/yang-liao-ge-jiang-mini-game/hidden_files/jump-lifelikeness-sample-2026-12-11/`
核对：尘土线 `sha256sum -c sha256sums.txt` 10/10 OK、渲染线 `sha256sum -c sha256sums-render.txt` 9/9 OK（本线 2026-12-11 重跑）。
行数栏“—”表示二进制文件；文档行数以 `wc -l` 计。

## 1. 动作线交付

| 文件 | 行数 | 大小（B） | SHA-256 |
| --- | --- | --- | --- |
| `sheep-v21-jump-sample.blend` | — | 1,385,704 | `80ee1d2cb5e764f03dc4226c0fc0d4ec1cc865e7c6c4da5978054bf460885d67` |
| `sheep-v21-jump-sample.glb` | — | 456,364 | `946107226e1d433ee29c9e5f43f496a7efb11d0e9d82b694586e0299797518ed` |
| `verification-record.md` | 117 | 9,500 | `55110f6ea1b18662c1a9c9a29f945eadaa009f5b04fa063a38b3ecf8415402d1` |
| `summary-one-page.md` | 37 | 4,036 | `ceefe06c66de13ee80e37234714d1fa1ff856c6130255e0380e91c8a6165a761` |
| `sha256-table.md` | 39 | 3,034 | `023ba39d349787e3cb76b7e41d3d8688e7541da2d76bb343eb3dfcaf9cd3f113` |
| `open-issues-risks.md` | 24 | 3,750 | `b0cfeac2c97b1ab3db3ae15a6c1575f14ce4bd9dc46c37942c303c9eeb68fb9e` |
| `verification-glbsample-raw.txt` | — | 4,594 | `99dc90277d4f7a805cadcbd853874e69ab04b3b763092573f1fcb9a78d0f05cc` |
| `phase-sample-raw.txt` | — | 4,305 | `e41e3923789da4e153f77b4a22f7add79e8a008fed4fabf94019d9878874a7fc` |

### 动作线渲染抽帧（`renders/`，Blender Cycles CPU，640×360，16 采样）

| 文件 | 大小（B） | SHA-256 |
| --- | --- | --- |
| `renders/f034_charge_bottom.png` | 221,036 | `46c5bc44db9d74494a7f675f38deba2c8f662dcefc00319c67a126e1a0d158f5` |
| `renders/f044_takeoff_stretch.png` | 206,568 | `4f969ebae879e0a62a3f6549b8061ed62afc916968512c1b8e78995308d5e96c` |
| `renders/f058_air_peak.png` | 213,719 | `970f93215cb88054949f3cc837f62804dbe0e4ff91f56e7734ec1bf7a70618d3` |
| `renders/f072_light_landing_squash.png` | 222,755 | `88be796170c1600fec261c21ebb6980b4ecf9f8bd9d1d895c7168be88f4ed1ac` |
| `renders/f122_heavy_landing_squash.png` | 224,796 | `80796ee6c87b3a30b797ab1447c5aab660be36389d09a03259cc4e02daed3ed9` |
| `renders/f140_idle_tail.png` | 215,480 | `9b98d715a8b7512f8cac13a45c33a9d5466f131c22861ec576597f4ec085f6d7` |
| `renders/ctrl_f001_neutral.png` | 214,856 | `6c68c4902940ac89e32d6792c9e28a328ba1ee45b781ded6ff7fb8a86a38d1f6` |
| `renders/ctrl_idle_f24.png` | 216,111 | `90d42788f253215ea7ba447fa3750fa11315edc426cb8cc6f0d82b17ba9a238f` |
| `renders/ctrl_sprint_f12.png` | 211,788 | `cd9ed8357ef1b413a11a0b8bfcafb26de484322e93ce4d056f6be105363311b1` |
| `renders/ctrl_charge_f24.png` | 220,088 | `3ac41f5e80cc4876cf801b2932fbb3a8dc26e3c6802a47e8cb9fb88ee2c9605c` |

## 2. 尘土线交付

| 文件 | 行数 | 大小（B） | SHA-256 |
| --- | --- | --- | --- |
| `dust-test.blend` | — | 2,806,132 | `53dd4bfa546469b1ece3ec05bb8ee74f9ebf6edcb8ae5351307ad26d764b9c22` |
| `dust-recipe.md` | 117 | 8,844 | `308d7e90d009bf816284ebc4092c185299a94c3ef147ce7fa74eed3d14acdd45` |
| `dust-summary.md` | 56 | 7,089 | `95212359bbfb8a384837f3d4fdbbff3139a019cbe4d379cda24b01862f43f748` |
| `renders/dust-test/cycles_f004_burst_takeoff.png` | — | 286,670 | `b27af6b6520dc761d7d10c5486e3671d68b683cafeb161cff37ff59ddc89e3ce` |
| `renders/dust-test/cycles_f016_spread_takeoff.png` | — | 298,461 | `ba415e28d61ed0e7d9e15fcddc7faace8b169c60950611f1d90bdd1037894ad9` |
| `renders/dust-test/cycles_f034_linger_takeoff.png` | — | 298,009 | `808764b1837c4747a3971cea77e674c08272a96373038373e11ec4230a7dddf0` |
| `renders/dust-test/cycles_f040_burst_landing.png` | — | 312,817 | `22e5a214b3f3f00356f6e6a7b2de8354c2840ad30ee002eee55bf09a6efdb314` |
| `renders/dust-test/cycles_f056_spread_landing.png` | — | 316,208 | `485804a646b0309798a9f070c1a95878c091a44c30a558c9db756e8a2031a47d` |
| `renders/dust-test/cycles_f084_fade_landing.png` | — | 310,161 | `ef9a57a597757e6daefc9da06b908dd5674b2bdc9d7dd61f3dd7ddc51c65a06d` |
| `renders/dust-test/dust_preview_workbench_3s.mp4` | — | 127,005 | `7212dc2b4b98ec54f32ba1b168d1b90cc98177658e3f87666d43dacb888011eb` |

`renders/dust-test/workbench_frames/`（72 帧 PNG，约 11 MB）：未逐帧列哈希，源帧由 `dust_preview_workbench_3s.mp4` 覆盖；需要时对该目录另跑 `sha256sum`。

## 3. 渲染线交付

| 文件 | 行数 | 大小（B） | SHA-256 |
| --- | --- | --- | --- |
| `jump-sample-final.blend` | — | 6,435,824 | `749f95aa724c75642e60c5945a3c77cf2adda9a47e164b696930a1b6e22f605b` |
| `jump-sample-preview.mp4` | — | 610,486 | `8f2adcca9c325ace17ae18ed4b14732a92c8164648b9d31b158cf62d7ec018ee` |
| `original-actions-preview.mp4` | — | 76,854 | `05388ba7fb4fedf472fa23f5e4e1b824fbc46068a07604af79f7e624d98a32f3` |
| `render-record.md` | 100 | 10,998 | `5f8d60fcfd2d337c2fe403e9a2bcf05b26a90a39f593556de0654a75b36380b2` |
| `render-summary-one-page.md` | 43 | 4,667 | `a853288aa15a49b2ee62d248ac6bb64890074e486bdb41780294e72e2756a5cf` |
| `open-issues-risks-render.md` | 24 | 3,929 | `6c4aea41e47cf2c49fb10f2f023b3f166db01ab36443a1b795c61e9a7a37fdef` |
| `sha256-table-render.md` | 28 | 2,166 | `9986a73b91597d4afe65f921d5d2abfa08f772255cebea7d5b24afe95cd54cdb` |
| `renders/final/cycles_f040_takeoff1_burst.png` | — | 294,377 | `b2b4656f72b1b038483937f37ae80b75b279e5652b50cc754d55d991c07cdc82` |
| `renders/final/cycles_f048_takeoff1_spread.png` | — | 298,884 | `87c8cca423b83620a55712afbfe302a67f260bdbb5d670225f89bb377219f5ae` |
| `renders/final/cycles_f072_light_landing_squash.png` | — | 303,545 | `54b4bcad891708cb0a60cca0e1020abd5e843785a21206c7a8d8ffff7a6a992c` |
| `renders/final/cycles_f122_heavy_landing_squash.png` | — | 307,752 | `c49dcd2ee6da6a1ccf8bf5a28a837ca75bf92a1f3ebd3098c2c49e6af3c91b30` |
| `renders/final/cycles_f126_heavy_landing_overshoot.png` | — | 309,264 | `1f5fa431ae5743fcc1124b94765c989b2b0d37ea06bf0c03284ffdbad5a5299f` |
| `renders/final/cycles_f266_heavy_landing_squash_play2.png` | — | 309,204 | `dbdc2166e413745dbbb0710ae1e04cc6f7b488201f9bdf55e506d21314359daa` |

`renders/final/workbench_frames/`（288 帧 PNG，约 74 MB）：未逐帧列哈希，源帧由 `jump-sample-preview.mp4` 覆盖；需要时对该目录另跑 `sha256sum`。

## 4. 对照说明线交付（本线，2026-12-11）

| 文件 | 行数 | 大小（B） | SHA-256 |
| --- | --- | --- | --- |
| `jump-sample-comparison.md` | 37 | 7,383 | `f0a69b38a0bdbd6b79e5bb75c36462966b0758b6297c05b43d587f326460714d` |
| `sha256-table-all.md` | 100 | 8,237 | （本文件；自身 SHA 无法列入，行数与大小见文件属性） |
| `open-issues-risks-all.md` | 60 | 8,904 | `5867c81f4f17356ac81333cb30a4dc2911feee942cfff85c71aa3bf3047a99f8` |
| `video-frame-check.md` | 42 | 3,830 | `13ac7068356da919aa92e4e1261f8c78bcca061ae18cc689534d335275dfe4fd` |
| `summary-comparison-line-one-page.md` | 17 | 2,387 | `9a36bf5516cfcf92c3195e5b74141b47f3d9d64fda71dd96ad4ee19d4830ff43` |

## 5. 核对清单文件

| 文件 | 行数 | 大小（B） | SHA-256 |
| --- | --- | --- | --- |
| `sha256sums.txt`（尘土线 10 个文件） | — | 1,045 | `6479e9b8908121e63857cf1ab12aff535dbf61e3fc2b242b6a3c736cc8c5b091` |
| `sha256sums-render.txt`（渲染线 9 个文件） | — | 975 | `d8e9f33893643817c55a8233e6766df26c61380df29736676a522537bb09314f` |

## 6. 原件未动对照

| 文件 | 大小（B） | SHA-256 | 状态 |
| --- | --- | --- | --- |
| V2.1 `.blend` 原件 `hidden_files/v21-prototype-2026-12-11/sheep-v21/fluffy-sheep-v2.1.blend` | 1,354,000 | `e976ab396a485eb6a5ed7624918355672fcfaf642346d203645bc64c0200878a` | 未动 |
| V2.1 GLB 原件 `hidden_files/v21-prototype-2026-12-11/sheep-v21/fluffy-sheep-v2.1.glb` | 427,236 | `01fbb4ea8285692b08cd36f2b807d72aacb1180bddd4446e5ed759d69174738f` | 未动 |
| V2.0 GLB 对照 `~/workspace/films/yang-liao-ge-jiang/fluffy-sheep-v2/fluffy-sheep-v2.glb` | 415,784 | `96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d` | 未动（只读对照） |

## 7. 非交付物（不列入上表核对）

- 同目录 `*.blend1`（`sheep-v21-jump-sample.blend1`、`dust-test.blend1`、`jump-sample-final.blend1`）：Blender 自动备份文件，非交付物。
- 抽帧临时文件 `/tmp/framecheck/`（11 张 PNG）：本线目视核对用，不属交付物。
