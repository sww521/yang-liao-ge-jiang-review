# 美术布局裁决数据方案（弹簧偏移 / 浮岛 B/C 材质分层）

- 性质：只给数据方案，不改布局文件、不改代码。两项均源自
  线 A 差异报告（`line-a/line-a-diff-report-2026-12-11.md`
  §1、§2、§8）与布局 v2 的 `visual_overrides` / 实例
  `visual_only` 标注；扩展 layout.json 的 meta.note 明示
  两项「未携带、由组装实现落实（pending）」。

## 结论先行

两项都只动视觉层，**不影响碰撞与玩法**，论证见各节末。
弹簧偏移有现成字段、只差携带与应用，纳入 v0.4.1 必修；
B/C 材质分层 C 侧可做、B 侧只能改灰盒且不解决遮挡，
列为可延期设防（阶段 3 目视时一并验收，不单独阻断）。

## 一、三弹簧 visual_offset +20

### 现状（已确认）

- 布局 v2 三个弹簧实例 `spring-1/2/3`（x=1480/2370/3480，
  logic.y=40）各有字段 `visual_offset_logic_y: 20`，
  blender z 已按 (40+20)/60.71 呈现；`logic.y` 与
  level_tables、first-level.ts 一字未动。
- 扩展 layout.json 裁剪时丢弃该字段：三实例 y=40、无偏移
  字段（脚本输出核实）。`assemblePreview` 按 y 原样摆放
  （main.js:409 起 placements y=inst.y），scene.js
  placeAssembly 原样 setPosition——**当前组装预览里弹簧
  底座埋入地面 20**，与 v2 呈现不一致。
- 运行时接线未实施，弹簧仍灰盒；接线提案同样未携带偏移。

### 落点方案

| 位置 | 字段 | 值 |
|---|---|---|
| 扩展 `layout.json` 三个 spring 实例 | 新增 `visualOffsetY` | 20 |
| 扩展 main.js `assemblePreview` placements | `y: inst.y + (inst.visualOffsetY || 0)` | 呈现 y=60 |
| 运行时接线（阶段 4）propPlacements 弹簧条目 | 同名字段 `visualOffsetY: 20`，摆放时 y+offset | 呈现 y=60 |
| 布局 v2（权威源） | `visual_offset_logic_y: 20` | 不动，已有 |

- 命名：扩展/运行时用驼峰 `visualOffsetY` 与现有字段风格
  一致（rotZ/depth）；生成 layout.json 的脚本须把 v2 的
  `visual_offset_logic_y` 映射过来，不得手改 layout.json
  数值（防与 v2 漂移；生成后脚本核对三实例偏移=20）。
- 不得把偏移直接写进 y（y 必须保持逻辑 40，与关卡数据
  可逐项对账；偏移单独成字段才可审计、可撤销）。

### 验证

- 阶段 0 Mock：placements 中三弹簧 y=60、其余实例 y 与
  layout 一致，断言进回归。
- 阶段 3 实机：预览场景目视三弹簧底座盘贴地面顶面
  （y=60 面），截图对照 7 张样板图弹簧区。
- 阶段 4 实机：运行时弹簧模型底座贴地；触发弹跳行为
  与灰盒版一致（同落点同弹道抽查）。

### 碰撞/玩法影响

无。弹簧触发以关卡数据（x、y=40、angle、power）为准，
物理代码不读模型节点位置；偏移只改模型节点呈现 y。
撤销方式：字段置 0 即回现状，不动任何逻辑数据。

## 二、浮岛 B/C 材质分层标注

### 现状（已确认）

- 几何事实：B 中心 (2840,220) 宽 160、厚 120，占
  y=100–220；C 中心 (2840,120)，占 y=0–120；同 x 全重叠，
  交叠 20，B 只 X 向移动，交叠恒定。站在 C 顶（120）的羊
  身体在 B 体积内被遮挡——视觉处理不根治，逻辑提案
  L1–L3 未批准（线 A §1）。
- v2 标注：`visual_overrides` 的 `vo-bc-layering` +
  `floater-c` 实例 `visual_only`（C 顶草边亮边，实例级
  材质覆盖）+ `floater-b-greybox` 实例 `visual_only`
  （B 底面 20 深色带，灰盒/未来 B 模型材质覆盖）。
- 扩展 layout.json 无此标注；C 实例 asset=floater-a-v4
  （与 floater-a 共用同一 Prefab），B 不在 88 实例内
  （灰盒，运行时代码生成）。

### 落点方案

| 对象 | 落点 | 做法 |
|---|---|---|
| C 顶亮边 | 运行时接线代码（阶段 4），不进 layout.json | floater-c 实例化后，对其草顶 MeshRenderer 做实例级材质覆盖（克隆材质提亮一档），只作用该实例；floater-a 不受影响。组装预览（阶段 3）可选同法，由 scene.js placeAssembly 按 id 特判——建议不做，预览只核位置，材质效果阶段 4 一并验 |
| B 底深色带 | 运行时灰盒代码（阶段 4 评估） | B 灰盒现为单色盒（LevelView syncFloaters）；深色带需灰盒改双段/双材质，属运行时代码改动，须单独提案审核；B 未来换模型时再按 v2 标注做材质覆盖 |

- 不进 layout.json 的理由：材质覆盖是呈现实现细节，
  layout 只记坐标/资产/层；把材质参数写进 layout 会让
  布局文件承担渲染职责且无法表达「克隆材质」语义。
  v2 的 `visual_only` 标注保留为需求记录，实施在代码侧
  以 id（floater-c）为键。
- 参数须定量：亮边提亮档位、B 带深度色值在阶段 4 提案
  中给出具体 RGB 并对照样板图，不得只写「提亮一档」。

### 验证

- 阶段 4 实机：羊站 C 顶时 C 顶面可辨认为落脚面；
  floater-a 外观不变（覆盖未串实例）；B/C 交叠区目视
  分层清楚。截图留证。
- 回归：材质覆盖失败（材质名对不上）时回原材质不报错
  中断，记 warn 日志。

### 碰撞/玩法影响

无。C 碰撞顶仍 120、B 移动与碰撞数据不变；材质覆盖
不改节点位置/缩放/碰撞。遮挡问题本身不因此解决，
不得把「分层看得清」写成「交叠已修复」；根治仍等
L1–L3 逻辑提案裁决。
