# 渲染记录 — D 线动作样板 + 尘土合成渲染（2026-12-11）

工作目录：`~/workspace/goals/yang-liao-ge-jiang-mini-game/hidden_files/jump-lifelikeness-sample-2026-12-11/`
渲染工具：Blender 4.0.2（`~/workspace/tools/blender-4.0.2/blender-4.0.2-linux-x64/blender`）
机器：4 核 AMD EPYC 9D25，内存 8 GB（渲染期间可用内存约 0.8–1.5 GB，未 OOM）

## 1. 发射器位置判定（步骤 1，实测依据）

先读 `jump_sample` 的平移曲线再摆发射器，结论：**羊是原地起跳落下**。

判定依据（bpy 对 `jump-sample-final.blend` 副本实测，15 个采样帧 f1–f144）：

| 检查项 | 实测值 |
|---|---|
| Body location X | 全部采样帧 `+0.0000` |
| Body location Y | 全部采样帧 `+0.0000` |
| Body location Z | 仅 Z 变化，−0.09（重落地压扁）～+0.16（空中顶） |
| Root location | 全程恒定 `(0, 0, 0)` |
| 骨架对象 `SheepArmature` 位置 | `(0, 0, 0)`，无旋转 |
| 羊朝向 | 鼻子 `(0, −0.714, 0.793)`、双眼 Y≈−0.77～−0.82 → 脸朝 −Y（与尘土配方一致） |
| 羊脚掌范围 | 四蹄 x ±0.27、y ±0.24，z=0.05 |

**最终位置**：起跳发射器 `DustEmitter_Takeoff` 与落地发射器 `DustEmitter_Landing` 都放在同一地面点 **(0, 0, 0.02)**，圆盘半径 0.45 m（覆盖脚掌范围），按帧错开发射。尘土配方 §3 的落地点 (0, −2.2) 是“2.2 m 前跳常规摆位”，**不适用**——动作样板实测无水平位移，已按任务步骤 1 的原地规则处理，未沿用配方摆位。

## 2. 尘土重建方式

**按 `dust-recipe.md` 逐项重建**（未从 `dust-test.blend` 追加对象）。重建后逐项与 `dust-test.blend` 实测值核对一致：

- 粒子系统 16 个（不是配方的 4 个——因为样板播两遍、每遍两次起跳两次落地，每次爆发各需独立的 core/halo 两层系统）。
- 每系统参数与配方 §4 逐项一致：数量（起跳 300/150、落地 350/180）、寿命（core 48 帧 / halo 60 帧）、寿命随机 0.35、大小（起跳 0.055/0.14、落地 0.06/0.15）、大小随机 0.55、Normal/Tangent/Brownian/Drag/重力权重与配方表相同、Emit From Face、Jittered + Even Distribution、Newtonian、Mass 1.0、Render As Object + Scale/Rotation 实例化。
- 材质节点与配方 §5 一致：Particle Info 年龄/寿命 → DIVIDE → 年龄 ColorRamp；Layer Weight Facing → 边缘 ColorRamp；两者 MULTIPLY → Mix Shader（Transparent 在上、Principled 在下）；Principled Base Color (0.97, 0.96, 0.93)、Roughness 1.0。年龄曲线色标取 `dust-test.blend` 实测精确值（Core 0.35 处 0.527、0.65 处 0.279；Halo 0.35 处 0.255、0.65 处 0.135——配方正文四舍五入为 0.53/0.28/0.25/0.14）。
- 实例小体：20 面 icosphere、Smooth Shading、`hide_render=True`，位置 (5, 5, −5)。
- 发射器 `hide_render=False`（配方教训：隐藏会连同粒子一起隐藏），挂纯透明材质 `DustEmitterMat`（Transparent BSDF，blend BLEND），画面里看不到圆盘——Cycles 静帧已验证。
- 地面：10×10 平面于 (0, 0, 0)（配方为 (0, −1.1, 0)，因配方相机目标点偏移；本线相机目标在原点，地面居中），GroundMat (0.42, 0.52, 0.30)、Roughness 1.0；Collision：damping_factor 0.2、friction_factor 0.2、不勾 Kill Particles。
- 太阳光：Energy 3.0，位置 (3, −2, 6)，旋转 (50°, 0, 25°)——与配方相同。
- 世界：Background (0.88, 0.91, 0.94)、Strength 1.0——与配方相同。**另补设 `world.color` 为同一浅色**：Workbench 渲染的背景取 `world.color` 而不是节点颜色，只设节点时背景是深灰（本线实测排障，见 §7）。

## 3. 尘土发射帧（按 `jump_sample` 时序 key）

| 爆发 | 动作时刻 | Core 发射帧 | Halo 发射帧 |
|---|---|---|---|
| 第 1 遍起跳 1 | 蹬地 f35–44，离地约 f44 | 38–42 | 38–43 |
| 第 1 遍轻落地 | 触地 f65，压扁最低 f72 | 65–69 | 65–70 |
| 第 1 遍起跳 2 | 蹬地 f95–102，离地约 f102 | 97–101 | 97–102 |
| 第 1 遍重落地 | 触地 f117，压扁最低 f122 | 117–121 | 117–122 |
| 第 2 遍（+144 帧） | 同上 | 182–186 / 209–213 / 241–245 / 261–265 | 182–187 / 209–214 / 241–246 / 261–266 |

种子：配方原值（起跳 7/11、落地 21/33）；第 1 遍第二次起跳/落地用 41/43、47/53；第 2 遍全部 +100（107/111、121/133、141/143、147/153），避免两遍尘土形态完全相同。16 个系统全部烘焙完成（`is_baked=True`，逐个核对）。

## 4. 相机（侧面微俯视角）

| 参数 | 数值 |
|---|---|
| 相机 | `FinalCam`，新建（样板原文件无相机） |
| 位置 | (2.8, 0, 1.25)——+X 侧纯侧面，羊脸朝 −Y，画面里羊头朝左 |
| 目标点 | (0, 0, 0.58)，Track To 方式对准（无约束对象，旋转由方向向量算出） |
| 俯角 | 约 13.4°（微俯） |
| 垂直 FOV | 50°（与游戏一致；`sensor_fit=VERTICAL`，`angle=50°`，对应 lens 25.73 mm） |
| 水平 FOV | 约 79.5°（640×360、16:9 下由垂直 FOV 导出） |
| 帧内高度 | 距离 2.8 m 处可见高度约 2.61 m；羊最高约 1.66 m（空中顶 + 伸展），占画面约 64%；尘土最大扩散半径约 1.05 m，地面在画面底边约 1.22 m 内可见 |

定稿前调过一次：初版相机 (2.4, 0, 1.15) 下尘土在画面底边被切掉，拉远到 2.8 m 后留出边距。

## 5. 渲染设置与耗时

| 渲染段 | 引擎 | 分辨率 | 帧数 | 用时 | 内存 |
|---|---|---|---|---|---|
| 场景搭建 + 16 系统烘焙 | — | — | 1–288 | 约 2 秒（搭建 1.6 s；烘焙 0.4 s） | 8 GB 机器，渲染期间可用约 0.8–1.5 GB |
| 预览动画 `jump-sample-preview.mp4` | Workbench（STUDIO 光 / MATERIAL 颜色） | 640×360 | 288（1–288） | 216.4 s（约 0.75 s/帧） | 同上 |
| Cycles 静帧 6 张 | Cycles CPU，24 采样，Denoise Off，Max Bounces 64，Transparent Max Bounces 64 | 640×360 | f40 / f48 / f72 / f122 / f126 / f266 | 共 233.4 s；单张 17.1 / 23.3 / 35.8 / 47.2 / 64.6 / 45.4 s | 同上 |
| 原版对照动画 `original-actions-preview.mp4` | Workbench（同上） | 640×360 | 144（1–144） | 50.6 s（最终版；另有两次废版各约 144 s / 54 s，见 §7） | 同上 |

视频合成：ffmpeg 8.1.2，`libx264 / yuv420p / 24 fps / faststart`。

- `jump-sample-preview.mp4`：640×360、24 fps、288 帧、12.0 秒、610,486 B。`jump_sample` 播两遍（NLA strip `repeat=2`，覆盖 f1–287；f288 羊姿态与 f287 相同、均为动作末帧中性姿态，数值核对 Body rotX/scaleZ/locZ 三帧一致，画面差异仅为尘土仍在漂移）。
- `original-actions-preview.mp4`：640×360、24 fps、144 帧、6.0 秒、76,854 B。同一场景、同一相机、同一分辨率；原版剪辑按 NLA 依次播 charge(1–24) → sprint(25–48) → landing(49–66) → idle(67–114)，末尾 30 帧保持 idle 末帧。尘土已从对照场景中去掉（临时副本制作，不动正式文件）。

## 6. 交付文件核对

- `jump-sample-final.blend`（6,435,824 B，含烘焙缓存）：动作 + 尘土合成样板；原文件 `sheep-v21-jump-sample.blend` 未动（SHA 复核 `80ee1d2c…` 不变）。
- `jump-sample-preview.mp4`、 `original-actions-preview.mp4`：见 §5。
- Cycles 静帧 6 张（`renders/final/`）：f40 起跳爆发、f48 起跳扩散、f72 轻落地压扁、f122 重落地压扁、f126 重落地过冲、f266 第 2 遍重落地压扁（证明第 2 遍尘土同样触发）。
- Workbench 预览源帧 288 张（`renders/final/workbench_frames/`，约 74 MB）。
- 目视核对：6 张 Cycles 静帧逐张看过——起跳/落地两处尘土均为柔软白云、无黑斑（Transparent Max Bounces 64 起效）、无发射器圆盘、无模型炸开；Workbench 帧抽查 f40/f72/f122/f266——羊姿态与 F-Curve 时序一致（f44 起跳伸展、f72 轻压扁、f122 重压扁）、第 2 遍尘土正常触发。

## 7. 途中修掉的三个真问题

1. **Workbench 背景深灰**：只设世界节点颜色时，Workbench 渲染背景是深灰——Workbench 取 `world.color`，不是节点颜色。修复：`world.color` 也设为 (0.88, 0.91, 0.94)。（`dust-test.blend` 的世界自带该值，所以尘土线没遇到。）
2. **原版对照第一版全片静止**：只设 `strip.frame_start` 不会动 `frame_end`（Blender 4.0 里两者独立），sprint/idle/landing 的 strip 变成“结束早于开始”，NLA 不播。修复：两端都设。已废弃重渲。
3. **原版对照第二版 charge/sprint 全被 landing 盖掉**：数值核对发现 f1–f49 全是 landing f1 的姿态——NLA strip 默认 HOLD 外推，landing strip 在其帧范围外仍以首帧参与叠加，且它排在 charge/sprint 后面（REPLACE 后来者胜）。修复：charge/sprint/landing 的 `extrapolation` 改为 `NOTHING`（只在自身范围内生效），idle 留 HOLD（末尾 30 帧保持 idle 末帧；idle 是第 0 条轨道，它的前向 HOLD 会被后面轨道盖掉）。修复后逐帧数值核对：f12=charge f12、f36=sprint f12、f57=landing f9、f90=idle f24，全部与直接播 Action 的值逐值一致。

## 8. 已知局限（照实记录）

- **Workbench 下粒子年龄透明衰减看不到**：粒子显示为实心灰白小球，寿命结束时突然消失。预览视频只能证明运动轨迹连贯、扩散贴地；透明度衰减以 Cycles 静帧为准。
- **尘土是 Blender 侧效果，不进 GLB**：粒子系统、材质节点、烘焙缓存都在 `.blend` 里；导出 GLB 不带粒子。Cocos 侧须另做粒子系统，本线只证明 Blender 侧效果与配方。
- **样板未经 Cocos 真机验证**：只在 Blender 内制作、烘焙、渲染；Cocos Creator 导入表现与真机效果完全未验证。
- **尘土近看仍有颗粒感**：Cycles 静帧上云团仍能隐约辨出单个小球，未达到完全均匀的柔云（与尘土线已记录的残留差距一致）。更进一步的路线是更多、更小的 puff 或体积着色，本线未做。
- **尘土拖尾会出画左边缘**：多处爆发累积后，尘土沿羊面朝方向（−Y，画面左侧）扩散约 2 m，超出画面左边缘。这是粒子按配方速度自然扩散的结果，不是错误；相机已为此拉远过一次，再拉远会让羊过小。
- **libEGL**：渲染前核对 `libEGL.so.1` 在位（`libegl-mesa0 25.2.8-0ubuntu0.24.04.5` + `libegl1 1.7.0`，dpkg 记录仍在）。Workbench 渲染仍有 EGL 警告（`EGL_NOT_INITIALIZED` / `EGL_BAD_MATCH`），不影响出图，与尘土线记录一致。注意：dpkg 装的系统包 VM 替换后会丢，下次 Workbench 崩溃先查它在不在。
- **NLA strip `influence` 读数异常**：bpy 读出全部 7 条 strip 的 `influence` 均为 0.00，但渲染证明 strip 实际全程生效（jump_sample 姿态、原版四段数值核对均正确）。读数不可信，以渲染与逐帧数值为准，未深究。
