# 蓬松羊 V2.0 — Cocos Creator 3.8.6 接入方案

> **只写方案，不实施。本文件不改动正式工程任何内容。**
> 正式工程：`~/workspace/cocos/yang-liao-ge-jiang-v2/`（本轮零接触）。
> 模型文件：`fluffy-sheep-v2.glb`（含骨架 + 6 个动画）、`fluffy-sheep-v2.blend`（源文件）。

## 一、导入

1. 把 `fluffy-sheep-v2.glb` 拖入 Creator 资源管理器（Creator 3.x 原生支持 glTF/GLB）。
2. 导入后核对（导入面板 / 层级）：
   - 根节点 `FluffySheep` 在原点；子节点含 29 个网格 + `SheepArmature`；
   - 骨骼 9 根：Root / Body / Head / Ear_L / Ear_R / Leg_FL / Leg_FR / Leg_BL / Leg_BR；
   - 动画 6 个：idle / charge / sprint / landing / respawn_sheepish / intro；
   - 材质 5 个（纯底色，无贴图）。
3. **朝向**：模型面朝 glTF +Z；MainCamera 在 +Z 一侧（位置约 (480,560,560)），
   模型正面朝向相机，正常无需旋转。**若导入后发现羊屁股对着相机**，把模型节点绕 Y 轴转 180°。

## 二、替换白球（只改 SheepView，不改物理）

现状（`assets/scripts/components/SheepView.ts`）：

- `onLoad()` → `ensure3DBody()`：若无立绘，在 Sheep 节点下建一个半径 34 的奶白球体
  子节点 `Sheep3DBody`（`primitive-factory.sphereNode`，球心在节点上方一个半径处）。
- 物理半径与视觉完全分离：物理半径在 `core/sheep-data.ts`（蓬松羊 `radius: 34`），
  GameFlow 只用该数值做碰撞/发射；视觉大小不影响任何物理计算。

替换步骤（提案，须单独审批后实施）：

1. 在 Creator 里把 GLB 拖成 Prefab（或直接把模型节点拖进场景），挂到 Sheep 节点下，
   替代 `Sheep3DBody` 球体。
2. `ensure3DBody()` 整段删掉（该方法注释本身就写着“正式 3D 模型到了把这个方法整段删掉”），
   改为：若模型节点已挂载则直接用；未挂载时打一条 `console.error`（不要悄悄 fallback 回球体，
   避免灰盒球体混进正式版）。
3. **缩放**：模型节点 scale 设为 **(60.71, 60.71, 60.71)**。
   换算：视觉身体半径约 0.56 Blender 单位，物理半径 34 → 34 / 0.56 = 60.71。
   模型总高 1.199 × 60.71 ≈ 72.8（旧球体直径 68，接近，观感可再微调）。
   模型原点在蹄底（z=0），放在 Sheep 节点原点即可，不用再调高度偏移。
   瘦毛形态（`applySheep` 的 `wool === 'slim'`）沿用现有逻辑：Sheep 节点 scale 0.78，
   物理半径同步走 `radiusScale: 0.72`，两者本来就是分开的，不要动。
4. **位置**：Sheep 节点位置仍由 GameFlow 每帧 `setBasePosition(x, y)` 同步，模型节点
   相对 Sheep 节点保持 (0, 0, 0)，不要在模型节点上做 position 动画（intro 动画本身也不含
   position 关键帧）。

## 三、动画接入（SkeletalAnimation，表现层）

1. 给模型节点加 `SkeletalAnimation` 组件，6 个 clip 全部挂上；
   默认播 `idle`（循环）。
2. 调用点（对应现有 SheepView 方法，**只改表现层，不改 GameFlow 流程**）：

   | 游戏事件 | 现有钩子 | 改法 |
   |---|---|---|
   | 关卡开始 | GameFlow.start / loadLevel | 播 `intro` 一次；首次触摸立即打断（`stop()` + 切 `charge`），不等播完 |
   | 待机 | — | `idle` 循环 |
   | 按住蓄力 | `SheepView.applyCharge(fb)`（每帧调） | **停用** `applyCharge` 里的 node.scale / node.angle tween，改按蓄力比采样 `charge`（第 1→24 帧）；`charge-shake` 特效（EffectsView）照常 |
   | 松手冲刺 | `SheepView.onLaunch()` | **停用** 其中的 scale tween，改播 `sprint`（循环，直到落地/停稳） |
   | 落地 | `SheepView.onLand()` | **停用** 其中的 scale tween，改播 `landing` 一次，播完回 `idle` |
   | 失败重生 | `GameFlow.respawnAfterFall` → `SheepView.onLose()` | **停用** `onLose` 的 node.angle / scale tween，改播 `respawn_sheepish` 一次，播完回 `idle` |
   | 胜利 / 弹簧 / 碰撞 / 羊毛蓬 / 停稳续拉 / 得意 | `onWin / onSpring / onCollide / onWoolPuff / onStopResume / onProud` | **本轮不改**：这些仍是节点级 tween（位移/整体缩放/倾斜），与骨骼动画不在同一变换上，不冲突；第二批动画落地后再统一迁移 |

3. **严禁双重变换**：骨骼动画的 squash/stretch（Body 骨骼 scale）与节点级 scale tween
   是乘法叠加关系。同一时刻只能用一种：播 `charge / sprint / landing / respawn_sheepish`
   期间，对应旧 tween 必须停用（`tween.stopAllByTarget(this.node)` 后再播骨骼动画，
   或直接删掉对应方法里的 tween 只留骨骼调用——以后者为准，需提案定）。
   `node.angle`（绕 Z 的屏幕面倾斜）与骨骼 rot_x（绕 X 的前后俯仰）不在同一轴上，
   可共存，但建议接入时逐项核对，避免 `onCollide` 的 −14° 与骨骼动作叠加出怪姿态。
4. `charge` 采样：蓄力是按住持续的状态，不要每次按住都从头播一遍。
   推荐：`skeletalAnimation.sample('charge')` 或把 clip 时间设为 `chargeRatio × 1.0s`
  （用 `setCurrentTime` / `sample`，按 Creator 3.8.6 SkeletalAnimation API 实测为准）。

## 四、需要新增 / 改动的文件清单（只列清单，不动手）

| 文件 | 改动 |
|---|---|
| `assets/scripts/components/SheepView.ts` | 删 `ensure3DBody()` 建球逻辑，改为挂载 GLB 模型节点；`applyCharge / onLaunch / onLand / onLose` 改播骨骼动画并停用对应节点 tween；新增 `intro` 播放与首次触摸打断 |
| `assets/scripts/game/GameFlow.ts` | 关卡开始处触发一次 `intro`（表现层调用，不改流程/物理/检查点）；首次触摸打断逻辑挂在现有触摸入口 |
| 场景 `level1-first-stubborn.scene`（Windows 工程） | Sheep 节点下挂模型 Prefab（编辑器操作）；不改 Game / 相机 / 检查点 / 物理参数 |
| 新增资源 | `fluffy-sheep-v2.glb`（+ Creator 导入后生成的 `.meta`，由编辑器自动生成，不要手写） |
| 不动 | `core/sheep-data.ts`（物理半径 34 不变）、`core/game-state.ts`、`GameBootstrap.ts`、CameraRig、SprintStepper、全部关卡数据、全部 `.meta`（除新模型自动生成外） |

## 五、接入验收清单（Windows 端实测）

- [ ] Creator 导入：29 网格 / 9 骨骼 / 6 动画 / 5 材质，根节点在原点，朝向相机
- [ ] 第一关运行：羊以模型形象出现，蹄底贴地，大小与旧球体基本一致（视觉半径 ≈ 物理半径 34）
- [ ] `intro` 只播一次；首次触摸立即打断并正常进蓄力
- [ ] 蓄力：身体压低后仰随蓄力比加深；松手切 `sprint`，无双重拉伸
- [ ] 落地压扁回弹一次；失败重生播 `respawn_sheepish`，收尾不服气（抬头），不蔫
- [ ] 待机 `idle` 循环无跳变（第 48 帧 = 第 1 帧）
- [ ] Draw Call / 帧率 / 内存：与白球版对照记录（中端安卓 + iOS 各一台）
- [ ] 包体增量：GLB 约 0.41 MB，记录构建后包体变化
