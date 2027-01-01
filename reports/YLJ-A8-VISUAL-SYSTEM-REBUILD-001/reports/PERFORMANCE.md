# 性能记录 — 第一阶段样板（静态实测 + 运行时 UNVERIFIED）

## 静态指标（GLB 独立解析实测，logs/audit-{a,b}.txt）
| 指标 | A 候选 | B 候选 |
|---|---|---|
| 三角面 | 81,519 | 99,136 |
| GLB 字节 | 4,463,464 | 6,013,340 |
| 节点/网格/图元 | 12/12/12 | 12/12/12 |
| 材质数 | 12 | 12 |
| 贴图数（内嵌） | 5 | 5 |
| 贴图分辨率 | sky 64x512 / wood 512x512 / falls 256x512 / mist 256x256 / sea 256x256 | 同 A |
| 透明材质 | falls_tex、mist_tex（BLEND 双面）2 类 | 同 A |
| 透明三角/占比 | 712 / 0.87% | 726 / 0.73% |
| 植被实例 | 合并网格无独立实例；veg 组为单图元（叶簇/草簇/花全合并） | 同 A，密度 +45% |
| DrawCall 预估 | 约 12（每图元一材质）+ 阴影遍，量级远低于目标 60 | 同 A |
| Creator 包 ZIP | visual-sample-creator.zip 3,184,464 字节（A+B 双 GLB） | — |

## 运行时指标（UNVERIFIED，待用户 Windows Creator 3.8.6 实测）
FPS、DrawCall 真值、GFX Texture Memory、帧时间：本机 Linux 无 Creator，未测，不冒充。用户按 creator-project 内 README 运行后，左上角 Profiler 与 B 键日志（avgFps/worstFrameMs）即为真值来源。A8 旧场景 E3 实测 58-61 FPS 仅作背景，不代表本样板。

## 分档建议（第二阶段全岛）
- 高端：B 密度全开 + 水雾飞溅 + 云海。
- 中端：A 密度，透明层保留 falls/mist。
- 低端：关 mist 飞溅、草簇减半、云海减簇；DrawCall 目标 <80、透明材质 ≤3 类、主包 ≤4M（样板 GLB 需分包/压缩，第二阶段处理）。
- 未靠删视觉细节刷性能：B 比 A 多 17,617 面仍在 10 万内，Gemini 终审确认性能溢价可接受（参谋意见，非实测）。
