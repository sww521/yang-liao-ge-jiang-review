# 蓬松羊 V2.0 — 动作资源清单

- 模型：`fluffy-sheep-v2.glb` / `fluffy-sheep-v2.blend`
- 骨架：`SheepArmature`，9 根骨骼（Root / Body / Head / Ear_L / Ear_R / Leg_FL / Leg_FR / Leg_BL / Leg_BR）
- 帧率：24 fps；全部动作为骨骼动画（pose bone rotation_euler + scale），**根节点无 position 动画**
- 动作总数：6 个（第一批 5 个 + 开局亮相 1 个）。**未做第二批动作**（空中翻滚、四脚朝天、连续失败反应均未做）

| # | 动作名（GLB 内动画名） | 帧范围 | 时长 | 循环 | 内容 |
|---|---|---|---|---|---|
| 1 | `idle`（待机） | 1–48 | 2.0 s | 是 | 呼吸：Body scale z 1.00→1.035→1.00；头微抬（rot_x −0.03）；双耳轻摆（rot_z ±0.05→±0.12）。第 48 帧 = 第 1 帧，可无缝循环 |
| 2 | `charge`（蓄力） | 1–24 | 1.0 s | 否（停在末帧姿势） | 身体压低后仰：Body rot_x −0.28、scale (1.06, 1.06, 0.86)；头抬起（rot_x −0.15）；前腿后撑 rot_x +0.35、后腿前撑 −0.35；耳后贴 |
| 3 | `sprint`（冲刺） | 1–24 | 1.0 s | 是（一完整步态周期） | 身体前倾拉伸：Body rot_x +0.16、scale (0.94, 1.10, 0.94)；前后腿交替摆动 ±0.55（第 1 帧与第 12 帧互换，第 24 帧 = 第 1 帧） |
| 4 | `landing`（落地） | 1–18 | 0.75 s | 否 | 拉伸下落（第 1 帧）→ 第 6 帧压扁：Body scale (1.12, 1.12, 0.74) → 第 12 帧回弹过冲 scale z 1.06 → 第 18 帧回正 |
| 5 | `respawn_sheepish`（重生狼狈） | 1–36 | 1.5 s | 否 | 第 8 帧蔫：头低下（Head rot_x +0.30）、耳耷拉、身体微缩 → 第 18 帧开始恢复 → 第 28 帧不服气抬头（Head rot_x −0.18、耳竖起、身体微挺）→ 第 36 帧站正、微抬下巴收尾。**收尾是不服气，不是难过** |
| 6 | `intro`（开局亮相） | 1–36 | 1.5 s | 否（只播一次） | 第 1 帧蜷缩（Body scale 0.55）→ 第 10 帧弹起（scale 1.08）→ 第 18 帧回落微颤、耳摆动 → 第 36 帧站正。**只有骨骼 scale/rotation，无根节点 position 动画** |

## 与游戏事件的对应（供接入时参考，不实施）

| 游戏事件 | 现有 SheepView 钩子 | 应播动作 |
|---|---|---|
| 关卡开始 | GameFlow.start / loadLevel | `intro`（一次）；首次触摸立即打断 → 直接进 `charge` 采样 |
| 待机（无输入） | — | `idle`（循环） |
| 按住蓄力 | `SheepView.applyCharge`（每帧） | `charge` 按蓄力比例采样时间（0→1 对应第 1→24 帧），或播一次停在末帧 |
| 松手冲刺 | `SheepView.onLaunch` | `sprint`（循环，冲刺中持续） |
| 落地 | `SheepView.onLand` | `landing`（一次） |
| 失败重生 | `GameFlow.respawnAfterFall` → `SheepView.onLose` | `respawn_sheepish`（一次） |

## 注意事项

- `charge` 是“蓄力程度”驱动的姿势：接入时不要每次按住都从头播一遍，应按蓄力比采样；松手瞬间切 `sprint`。
- `intro` 的打断规则（已批准方案）：首次触摸立即打断，不等播完；打断后直接进蓄力，不要补播剩余帧。
- 骨骼动画与现有节点级 tween（`applyCharge` 的 node.scale、`onLaunch/onLand` 的 scale tween、`onCollide/onLose` 的 node.angle）作用于同一视觉形象：接入时同一时刻只能用一种，否则压扁/拉伸会叠加翻倍。见 `COCOS-INTEGRATION.md`。
- 旋转方向约定（Blender 坐标，模型面朝 −Y）：rot_x 为正 = 低头/前倾（鼻子向下）；rot_x 为负 = 抬头/后仰。
