# 布局数量实统计（layout.json 为唯一数据依据）

- 数据源：扩展内 `line-b/extension/ylgj-prefab-auto/layout.json`
  （13,971 B，SHA-256 `55a75641…`，88 实例）。
- 对照源：线 A `line-a/scene/level1-layout-v2-corrected.json`
  （81,637 B，SHA-256 `31a543c9…`，95 实例）；扩展 layout 的
  meta.source_sha256 与之相符。
- 方法：脚本 `layout-stats.py` 直接解析 JSON 计数，原始输出
  `layout-stats-output.txt`。以下数字全部来自脚本输出，
  无文字估算。批次划分取 main.js `BATCHES` 表（:83 起）
  + 试跑 ground-v4 为第 0 批。

## 结论先行

- **88 总数成立**：试跑 6 + 第 1 批 11 + 第 2 批 9 +
  第 3 批 17 + 第 4 批 45 = 88，与 layout.json 实例数一致；
  分层合计 L0 13 + L1 9 + L2 10 + L3 3 + L4 13 + L6 40 = 88。
- **第一轮三处数字错误，本轮更正**：第 2 批写 13（实 9）、
  第 3 批写 22（实 17）、第 4 批写「40 中 36」（实 45）。
- **40/36 差异解释**：「40」是 L6 地面装饰实例数（第 4 批
  10 种资产中 8 种在 L6，合计 40）；第 4 批另有远景树
  tree-round 3 + tree-pine 2 = 5 个实例在 **L1**，故第 4 批
  总实例 = 40 + 5 = **45**。「36」在 layout.json 中不存在
  任何对应口径（无 36 的资产/层/批计数），系第一轮为凑
  88 总数倒推的估算错误（6+11+13+22+36=88），作废。
  同理第 3 批 22 = 17 + 5（把远景树 5 误计入天空批）、
  第 2 批 13 比实数多 4（无对应口径），一并作废。
  线 B 设计文档的口径是对的：第 4 批 45 = 远景树 5 +
  地面装饰 40（auto-assembly-design §批次表）。

## 29 种资产逐项实例数

| 批 | 资产 | 实例 | 层 |
|---|---|---|---|
| 0 试跑 | ground-v4 | 6 | L2 |
| 1 | floater-a-v4 | 2 | L3 |
| 1 | crate-v4 | 4 | L4 |
| 1 | floater-140 | 1 | L3 |
| 1 | ground-140 | 1 | L2 |
| 1 | ground-240 | 1 | L2 |
| 1 | ground-360 | 1 | L2 |
| 1 | ground-thin-240 | 1 | L2 |
| 2 | stone-pillar-n1 | 1 | L4 |
| 2 | spring-n2 | 3 | L4 |
| 2 | finish-flag-n3-v2 | 1 | L4 |
| 2 | star-n4 | 1 | L4 |
| 2 | checkpoint-n5 | 3 | L4 |
| 3 | mountain-near | 4 | L1 |
| 3 | mountain-mid | 3 | L0 |
| 3 | mountain-far | 4 | L0 |
| 3 | cloud-small | 2 | L0 |
| 3 | cloud-medium | 2 | L0 |
| 3 | cloud-large | 2 | L0 |
| 4 | grass-tuft-a | 6 | L6 |
| 4 | grass-tuft-b | 6 | L6 |
| 4 | flower-daisy | 5 | L6 |
| 4 | flower-yellow | 5 | L6 |
| 4 | clover | 6 | L6 |
| 4 | mushroom-v2 | 4 | L6 |
| 4 | rock-a | 4 | L6 |
| 4 | rock-b | 4 | L6 |
| 4 | tree-round | 3 | L1 |
| 4 | tree-pine | 2 | L1 |

注：L0 13 = mountain-mid 3 + mountain-far 4 + 云 6；
L1 9 = mountain-near 4 + 远景树 5。每种资产的实例都在
同一层（脚本逐资产核对，无跨层资产）。

## 批 × 层交叉表（脚本输出）

| 批 | 资产数 | 实例 | 分层构成 |
|---|---|---|---|
| 0 试跑 | 1 | 6 | L2 6 |
| 1 | 7 | 11 | L2 4、L3 3、L4 4 |
| 2 | 5 | 9 | L4 9 |
| 3 | 6 | 17 | L0 13、L1 4 |
| 4 | 10 | 45 | L1 5、L6 40 |
| 合计 | 29 | **88** | L0 13、L1 9、L2 10、L3 3、L4 13、L6 40 |

layout 内资产集合与 29 表完全一致（无多无缺，脚本核对）；
实例 id 无重复。

## 与布局 v2（95）的关系

v2 95 实例减 7 = 扩展 88。排除的 7 个：`floater-b-greybox`
（浮岛 B 灰盒，asset 为 null）、`sheep-spawn`（羊 V2.1
替身，L5）、FX 预览 5 个实例（blob-shadow 1、parabola 1、
dust 3，L7）。其余 88 个 id 与 v2 一一对应，脚本逐项核对
x/y/depth/asset/layer **0 处不一致**——扩展 layout 是 v2 的
忠实子集（字段裁剪为 id/asset/layer/x/y/depth/rotZ/scale），
坐标无漂移。注意：弹簧 `visual_offset_logic_y` 与 B/C
`visual_only` 标注在裁剪中被丢弃（layout meta.note 明示），
见 art-layout-decisions.md。
