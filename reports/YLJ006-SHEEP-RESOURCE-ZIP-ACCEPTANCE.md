# YLJ-006 羊模型资源 ZIP 验收报告

- 验收对象：`reports/ylj006-sheep-resources.zip`
- 验收基线 Commit：`365d01a2671ecb813572dd4f251450e51171c6f2`
- 仓库：`sww521/yang-liao-ge-jiang-review`
- 验收性质：只读核验。未修改 ZIP 内任何资源，未修改 YLJ-006 工程，未启动 Creator，未开展阶段A。
- 证据等级：E1（静态/文件核验）。本报告不证明 Creator 导入与动画播放（E3 未执行）。

## 1. ZIP 实际大小及 SHA256

| 项目 | 实测值 |
|---|---|
| 文件大小 | 114074 字节 |
| SHA256 | `60a4c53dd5eabaa14b0c331e834a39a552a7259659f5458cce00d041c6ef27b2` |

远端核验：从 GitHub 按基线 Commit `365d01a2671ecb813572dd4f251450e51171c6f2` 取回 `reports/ylj006-sheep-resources.zip`，大小 114074 字节、SHA256 同上，与本地 Review 副本 `cmp` 逐字节相同（REMOTE CMP IDENTICAL）。

## 2. ZIP 内完整文件清单

`unzip -l` 输出，共 7 条目（含 2 个目录条目），未压缩合计 530234 字节：

| 条目 | 大小（字节） |
|---|---|
| `ylj006-sheep-resources/` | 0（目录） |
| `ylj006-sheep-resources/SHA256SUMS.txt` | 289 |
| `ylj006-sheep-resources/README-交付说明.md` | 2645 |
| `ylj006-sheep-resources/sheep/` | 0（目录） |
| `ylj006-sheep-resources/sheep/fluffy-sheep-runtime.prefab` | 89768 |
| `ylj006-sheep-resources/sheep/fluffy-sheep-v2.glb.meta` | 21748 |
| `ylj006-sheep-resources/sheep/fluffy-sheep-v2.glb` | 415784 |

带顶层文件夹 `ylj006-sheep-resources/`，三件资源齐全，无多余文件。

## 3. 三件资源解压后 SHA256 与授权基准比对

全新解压后逐一实算：

| 资源 | 大小（字节） | 解压后实测 SHA256 | 授权基准 | 结果 |
|---|---|---|---|---|
| `sheep/fluffy-sheep-v2.glb` | 415784 | `96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d` | `96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d` | 一致 |
| `sheep/fluffy-sheep-v2.glb.meta` | 21748 | `535f3d43facfee03f51e4c19c1030531672852f65b139f46ed96f847da6cd35e` | `535f3d43facfee03f51e4c19c1030531672852f65b139f46ed96f847da6cd35e` | 一致 |
| `sheep/fluffy-sheep-runtime.prefab` | 89768 | `dfe9b7bb365e71a61537636a97c0cef4482c61256a413d933589add19572c844` | `dfe9b7bb365e71a61537636a97c0cef4482c61256a413d933589add19572c844` | 一致 |

三项全部与授权基准完全一致，无不一致项。

## 4. 仓库原有 Prefab 副本与入包 Prefab 一致性

- 仓库原有副本：`reports/fluffy-sheep-runtime-prefab-intro-fix-2026-12-09.prefab`，89768 字节，SHA256 `dfe9b7bb365e71a61537636a97c0cef4482c61256a413d933589add19572c844`。
- 入包 Prefab：`sheep/fluffy-sheep-runtime.prefab`，89768 字节，SHA256 同上。
- `cmp` 结果：逐字节相同（CMP IDENTICAL）。入包时仅改文件名，内容未改。

## 5. 解压测试及 SHA256SUMS 校验

- 全新目录解压：`unzip` 退出码 0，目录结构正确，三件资源齐全。
- 包内 `SHA256SUMS.txt` 内容：

```text
96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d  sheep/fluffy-sheep-v2.glb
535f3d43facfee03f51e4c19c1030531672852f65b139f46ed96f847da6cd35e  sheep/fluffy-sheep-v2.glb.meta
dfe9b7bb365e71a61537636a97c0cef4482c61256a413d933589add19572c844  sheep/fluffy-sheep-runtime.prefab
```

- `sha256sum -c SHA256SUMS.txt` 输出三项全 `OK`，退出码 0。

## 6. 六个动画槽引用关系及 GLB 主 UUID

- GLB `.meta` 主 UUID：`c80d0a86-e394-4b33-8186-497ce73575ae`，共 42 个 subMetas。
- Prefab 中 `cc.SkeletalAnimation` 位于索引 [169]，`playOnLoad=false`，`_clips` 六槽齐全，`_defaultClip` 为 idle 引用。
- 六槽实读如下，全部指向 GLB 主 UUID 的子资源，且与 `.meta` 中对应 `gltf-animation` 子资源逐一吻合：

| 槽位 | 动画 | 引用 UUID | .meta 子资源名 |
|---|---|---|---|
| 0 | idle | `c80d0a86-e394-4b33-8186-497ce73575ae@1f586` | `idle.animation` |
| 1 | charge | `c80d0a86-e394-4b33-8186-497ce73575ae@3d705` | `charge.animation` |
| 2 | sprint | `c80d0a86-e394-4b33-8186-497ce73575ae@74d9e` | `sprint.animation` |
| 3 | landing | `c80d0a86-e394-4b33-8186-497ce73575ae@f9b45` | `landing.animation` |
| 4 | respawn_sheepish | `c80d0a86-e394-4b33-8186-497ce73575ae@a272c` | `respawn_sheepish.animation` |
| 5 | intro | `c80d0a86-e394-4b33-8186-497ce73575ae@c11c5` | `intro.animation` |

六个引用无空槽、无错位；intro 槽（索引 5）引用完整。未重新生成 GLB `.meta`，未改变六个引用。

## 7. 资源内容是否被修改

**没有任何资源内容被修改。** 三件资源解压后 SHA256 与授权基准逐一一致；入包 Prefab 与仓库原有副本逐字节相同（仅文件名由 `fluffy-sheep-runtime-prefab-intro-fix-2026-12-09.prefab` 改为 `fluffy-sheep-runtime.prefab`）；GLB `.meta` 恢复配对文件名 `fluffy-sheep-v2.glb.meta`，内容未改。Prefab 自身 `.meta` 仍缺失（已知情况，Creator 3.8.6 首次导入时自动生成，处理方式见包内 README）。

## 8. 验收结论

- ZIP 大小、SHA256、内部清单、三件资源哈希、Prefab 副本一致性、解压与 SHA256SUMS 校验、六动画引用：全部通过（E1）。
- 未验证：Creator 3.8.6 导入、模型显示、六动画实际播放与状态切换（E3），须阶段A授权后实测。
- 本轮只新增本验收报告，未修改 ZIP、工程、场景、Prefab、GLB、meta 及历史证据，未开展阶段A。完成后暂停，等待 ChatGPT 审查。
