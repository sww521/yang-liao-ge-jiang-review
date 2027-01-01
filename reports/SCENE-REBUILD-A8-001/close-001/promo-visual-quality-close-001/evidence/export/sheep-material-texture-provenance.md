# 羊参照材质/贴图内容级溯源（CLOSE-005 问题1）

脚本 `src/audit_sheep_provenance.py`；原始日志 `sheep-provenance-audit.log`；机器结果 `sheep-material-texture-provenance.json`。

- 羊源 GLB `creator-test/project/assets/sheep/sheep-candidate4-final.glb` 5419324 字节 SHA256 `e5e0dff156cddac11aac29ebb656ee8bfb7ff0d1dc38c2011d346fa2c1fea38a`
- 最终 GLB `assets/final/scene-promo-opt.glb` 6231684 字节 SHA256 `7067bb3cbda3b2826da40382bc887688ac5b602d98a1020801bd7a17fe043608`（未重导、未改字节）

## 方法（不依赖名称）

图片三重比对：原始字节 SHA256、解码 RGB 像素 SHA256、128×128 缩略图平均绝对差 mad128（阈值 12）。必须用内容距离的原因：优化流水线 resize/re-encode 后原始哈希必然变化——before GLB 中羊图原始哈希与源不同，但 mad128 仅 0.127/0.521/0.146，阳性对照证明该距离能检出缩放副本。材质按参数指纹比对：去掉名称、纹理引用替换为所指图片原始哈希后规范化 JSON 的 SHA256。

## 羊源引用链（材质→纹理→图片→使用节点）

- `HunyuanTrioBaked`：normalTexture→texture0→image0 `f7093b2f3e09c501…`; baseColorTexture→texture1→image1 `b859738ba25cc037…`；节点 ['HunyuanTrioSheep']
- `wood`：baseColorTexture→texture2→image2 `df7e89df7c299737…`；节点 ['Plaque']
- `redcord.001`：无纹理（纯色参数）；节点 ['RedCord']

## 羊专属图片在最终 GLB 的存在结论

- 羊图0 `trio-baked-normal-1024` raw `f7093b2f3e09c5016c1e7e1d416b713976f3821f9f15e69aaf97668753e74fc5`：**不存在**。最终 GLB 中最接近的是图0 `waterfall`，mad128=51.191（阈值12，阳性对照0.1–0.5），原始/像素哈希均不等。
- 羊图1 `trio-baked-2048` raw `b859738ba25cc037876c9d3a3348d0293337d286e079bfd33ca720b8e5c597f5`：**不存在**。最终 GLB 中最接近的是图5 `Image_0`，mad128=77.581（阈值12，阳性对照0.1–0.5），原始/像素哈希均不等。
- 羊图2 `plaque` raw `df7e89df7c299737b622492f038eba204f960da07ec5db0a8bd2ebb983a99f3a`：**不存在**。最终 GLB 中最接近的是图1 `wood`，mad128=18.089（阈值12，阳性对照0.1–0.5），原始/像素哈希均不等。

## 最终 GLB 图片分类（通用命名逐张内容判定）

| 图 | 名称 | 尺寸 | 字节 | 最近羊图 mad128 | 分类 |
|---|---|---|---|---|---|
| 0 | waterfall | 256×512 | 8731 | 51.191（trio-baked-normal-1024） | scene (no sheep content match) |
| 1 | wood | 512×256 | 5664 | 18.089（plaque） | scene (no sheep content match) |
| 2 | crate | 512×512 | 8253 | 22.834（plaque） | scene (no sheep content match) |
| 3 | Image_0 | 512×512 | 64781 | 44.878（plaque） | scene (no sheep content match) |
| 4 | Image_0 | 512×512 | 66406 | 38.419（plaque） | scene (no sheep content match) |
| 5 | Image_0 | 512×512 | 23320 | 77.581（trio-baked-2048） | scene (no sheep content match) |
| 6 | Image_0 | 512×512 | 71723 | 35.783（plaque） | scene (no sheep content match) |
| 7 | Image_0 | 512×512 | 78430 | 40.884（plaque） | scene (no sheep content match) |
| 8 | Image_0 | 512×512 | 47603 | 69.859（plaque） | scene (no sheep content match) |
| 9 | Image_0 | 512×512 | 32296 | 60.335（plaque） | scene (no sheep content match) |
| 10 | Image_0 | 512×512 | 37317 | 73.258（plaque） | scene (no sheep content match) |

通用命名 `Material_0*`/`Image_0` 共 8 组，为 props 材质（使用节点 Mesh_0*），其图片最近羊图 mad128 为 35.8–77.6，内容上与羊贴图无关，分类为场景正常资源。无共享资源、无来源无法确定项。

## 材质指纹结论

最终 GLB 28 个材质参数指纹与羊源 3 个材质（HunyuanTrioBaked/wood/redcord.001）无一相同。阳性对照：同一脚本对 before GLB 检出 3 张羊图 + redcord.001 指纹命中，exit 1；对最终 GLB exit 0 `NO_SHEEP_CONTENT`。门禁新增 `sheep_provenance_final_clean` 与 `sheep_provenance_before_detected` 两项真实检查。

结论：最终 GLB 不存在羊参照专属材质、贴图及其引用关系；保留现有最终 GLB 与 Creator ZIP 不变。
