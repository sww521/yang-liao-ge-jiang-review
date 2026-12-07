# 蓬松羊 V2.0 — Cocos Creator 3.8.6 接入方案

> **2026-12-07 修订版：API 写法已按 Cocos Creator 3.8.6 引擎源码与官方文档逐条核实修正
> （修正清单见接入报告 §2）。实施在独立测试工作区
> `~/workspace/cocos/yang-liao-ge-jiang-v2-sheep-test/` 完成，正式工程零改动。**
> 正式工程：`~/workspace/cocos/yang-liao-ge-jiang-v2/`（本轮零接触）。
> 模型文件：`fluffy-sheep-v2.glb`（含骨架 + 6 个动画）、`fluffy-sheep-v2.blend`（源文件）。

## 一、导入

1. 把 `fluffy-sheep-v2.glb` 拖入 Creator 资源管理器（Creator 3.x 原生支持 glTF/GLB）。
2. 导入后核对（导入面板 / 层级，已实测 GLB 文件本身）：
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

替换步骤（测试版本已实施，正式版采纳须单独审批）：

1. 模型放 `assets/resources/sheep/fluffy-sheep-v2.glb`，SheepView 在 `onLoad` 时用
   `resources.load('sheep/fluffy-sheep-v2', Prefab, cb)` 动态加载，
   `instantiate(prefab)` 后挂到 Sheep 节点下，替代 `Sheep3DBody` 球体。
   这样不需要改场景文件、不需要改 GameBootstrap、不需要编辑器里拖 Prefab 进属性框。
   （正式版也可改走编辑器拖 Prefab 进场景的做法，二选一，须提案定。）
2. `ensure3DBody()` 保留：模型加载成功后白球被摘除；加载失败（或模型上没有
   SkeletalAnimation）时保持白球并打一条 `console.warn`，不静默无羊。
   原文“整段删掉、未挂载时打 `console.error`、不要悄悄 fallback 回球体”是正式版
   的要求，测试版本不适用——测试版本必须能在无模型时照常跑（Node 测试与
   Creator 打开都不依赖模型文件已导入）。正式版去掉 fallback 须单独提案。
3. **缩放**：模型节点 scale 设为 **(60.71, 60.71, 60.71)**。
   换算：视觉身体半径约 0.56 Blender 单位，物理半径 34 → 34 / 0.56 = 60.71。
   模型总高 1.199 × 60.71 ≈ 72.8（旧球体直径 68，接近，观感可再微调）。
   实测包围盒（Blender 重量测，2026-12-07）：宽 1.2043 × 深 1.2714 × 高 1.199，
   半宽 0.6075 → 36.9（物理半径 34 的 1.09 倍），最大水平半径 0.7537 → 45.8；
   模型原点在蹄底（最低点 z=0.0），放在 Sheep 节点原点即可，不用再调高度偏移。
   瘦毛形态（`applySheep` 的 `wool === 'slim'`）沿用现有逻辑：Sheep 节点 scale 0.78，
   物理半径同步走 `radiusScale: 0.72`，两者本来就是分开的，不要动。
4. **位置**：Sheep 节点位置仍由 GameFlow 每帧 `setBasePosition(x, y)` 同步，模型节点
   相对 Sheep 节点保持 (0, 0, 0)，不要在模型节点上做 position 动画（intro 动画本身也不含
   position 关键帧）。

## 三、动画接入（SkeletalAnimation，表现层）

1. GLB 导入时引擎自动给模型 Prefab 加 `SkeletalAnimation` 组件，6 个 clip 全部挂上，
   不用手动加组件（导入后在 Inspector 里核对即可）；默认播 `idle`（循环）。
   导入的 clip 默认 wrapMode 不可靠（以编辑器导入面板为准），接入代码在运行时显式设置：
   `idle` / `sprint` 为 `WrapMode.Loop`，其余为 `WrapMode.Normal`，不依赖导入默认值。
2. 调用点（对应现有 SheepView 方法，**只改表现层，不改 GameFlow 流程**）：

   | 游戏事件 | 现有钩子 | 改法 |
   |---|---|---|
   | 关卡开始 | SheepView 模型加载完成时（`attachModel` 内） | 播 `intro` 一次；首次触摸立即打断（`applyCharge` 内切 `charge`），不等播完。**不改 GameFlow**：intro 不由 `GameFlow.start / loadLevel` 触发 |
   | 待机 | — | `idle` 循环 |
   | 按住蓄力 | `SheepView.applyCharge(fb)`（每帧调） | **停用** `applyCharge` 里的 node.angle / node.scale 直接赋值（注意：这里没有 tween，是每帧直接赋值），改按蓄力比采样 `charge`（第 1→24 帧）；`charge-shake` 特效（EffectsView）照常；风险抖动（position）保留 |
   | 松手冲刺 | `SheepView.onLaunch()` | **停用** 其中的 scale tween，改播 `sprint`（循环，直到落地/停稳） |
   | 落地 | `SheepView.onLand()` | **停用** 其中的 scale tween，改播 `landing` 一次，播完回 `sprint`（仍在冲刺中）或 `idle`（已停稳） |
   | 失败重生 | `GameFlow.respawnAfterFall` → `SheepView.onLose()` | **停用** `onLose` 的 node.angle / scale tween，改播 `respawn_sheepish` 一次，播完回 `idle` |
   | 胜利 | `SheepView.onWin()` | 根节点跳跃 tween 保留；骨骼切回 `idle`（`sprint` 是循环动作，不切走会一直循环冲刺步态） |
   | 弹簧 / 碰撞 / 羊毛蓬 / 停稳续拉 / 得意 | `onSpring / onCollide / onWoolPuff / onStopResume / onProud` | **本轮不改**：这些仍是节点级 tween（位移/整体缩放/倾斜），与骨骼动画不在同一变换上，不冲突；第二批动画落地后再统一迁移。其中 `onSpring` 在落地 clip 期间把骨骼切回 `sprint`；`onStopResume` 把骨骼切回 `idle` |

3. **严禁双重变换**：骨骼动画的 squash/stretch（Body 骨骼 scale）与节点级 scale tween
   是乘法叠加关系。同一时刻只能用一种：播 `charge / sprint / landing / respawn_sheepish`
   期间，对应旧 tween 必须停用（直接删掉对应方法里的 tween 只留骨骼调用——以此为准，
   测试版本已按此实施；如需统一停掉在跑的 tween，正确写法是 `Tween.stopAllByTarget(this.node)`，
   见下条）。
   `node.angle`（绕 Z 的屏幕面倾斜）与骨骼 rot_x（绕 X 的前后俯仰）不在同一轴上，
   可共存，但建议接入时逐项核对，避免 `onCollide` 的 −14° 与骨骼动作叠加出怪姿态。
   **API 订正**：`tween.stopAllByTarget(this.node)` 是错误写法——`tween()` 只是工具函数，
   没有静态方法，真机报 `TypeError: tween.stopAllByTarget is not a function`。
   正确写法是 `Tween.stopAllByTarget(this.node)`，并 `import { Tween } from 'cc'`。
4. `charge` 采样：蓄力是按住持续的状态，不要每次按住都从头播一遍。
   正确写法（状态级 API，3.x）：
   ```ts
   const st = skeletalAnimation.getState('charge'); // 无则返回 null
   skeletalAnimation.play('charge');
   st.pause(); // 冻住，不让它自己往前走
   st.setTime(power * st.duration); // 蓄力比 → clip 时间
   st.sample(); // 按当前 time 摆出姿势
   ```
   **API 订正**：`skeletalAnimation.sample('charge')` 是错误写法——`sample()` 是
   `AnimationState` 的方法，不带参数，组件上没有；`setCurrentTime` 是 2.x 旧 API，
   3.x 不存在，别写。`getState` / `setTime` / `sample` 均已按 3.8.6 引擎源码核实。

## 四、需要新增 / 改动的文件清单（测试版本实际改动）

| 文件 | 改动 |
|---|---|
| `assets/scripts/components/SheepView.ts` | 模型动态加载（`resources.load` + `instantiate`）与挂载、白球摘除/回退；`applyCharge / onLaunch / onLand / onLose` 改播骨骼动画并停用对应节点 tween；`onWin` 胜利后切 `idle`、`onSpring` 落地期间切回 `sprint`、`onStopResume` 切 `idle`；新增 `intro` 播放与首次触摸打断（静态标志，关卡会话级） |
| `tools/verify/cc-mock.cjs`（测试桩） | 新增 `Prefab` / `instantiate` / `SkeletalAnimation` / `AnimationState` / `WrapMode` / `Tween` 静态方法桩、`resources._registerPrefab`；`Node.setScale` 改为真实写 scale |
| `tools/typecheck/cc.d.ts`（类型垫片） | 新增同上 API 的类型声明 |
| `tools/verify/sweep-v2-sheep.mjs`（新增） | 48 项扫测：模型加载与替换、intro、蓄力采样、冲刺/落地/重生、白球回退、API 形态守卫、GameFlow 联动 |
| 新增资源 | `assets/resources/sheep/fluffy-sheep-v2.glb`（+ Creator 导入后生成的 `.meta`，由编辑器自动生成，不要手写；本轮测试工作区内无 `.meta`，见接入报告 §7） |
| 不动 | `core/sheep-data.ts`（物理半径 34 不变）、`core/game-state.ts`、`GameFlow.ts`（**不改**：intro 由 SheepView 在模型加载完成时触发，打断在 `SheepView.applyCharge` 内处理）、`GameBootstrap.ts`、CameraRig、SprintStepper、全部关卡数据、全部 `.meta`（除新模型自动生成外） |

## 五、接入验收清单（Windows 端实测）

- [ ] Creator 导入：29 网格 / 9 骨骼 / 6 动画 / 5 材质，根节点在原点，朝向相机
- [ ] 第一关运行：羊以模型形象出现，蹄底贴地，大小与旧球体基本一致（视觉半径 ≈ 物理半径 34）
- [ ] `intro` 只播一次；首次触摸立即打断并正常进蓄力
- [ ] 蓄力：身体压低后仰随蓄力比加深；松手切 `sprint`，无双重拉伸
- [ ] 落地压扁回弹一次；失败重生播 `respawn_sheepish`，收尾不服气（抬头），不蔫
- [ ] 待机 `idle` 循环无跳变（第 48 帧 = 第 1 帧）
- [ ] Draw Call / 帧率 / 内存：与白球版对照记录（中端安卓 + iOS 各一台）
- [ ] 包体增量：GLB 约 0.41 MB，记录构建后包体变化
