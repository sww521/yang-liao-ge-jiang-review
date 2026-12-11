# D 线渲染线一页摘要（2026-12-11）

## 结论

动作样板 + 尘土已合进一个文件并渲染出真实预览：`jump_sample` 播两遍的 12 秒 Workbench 预览视频、原版四段剪辑的 6 秒对照视频、6 张 Cycles 尘土静帧，全部是真实渲染，无占位图。只做样板，未接入正式工程与测试工程，未经 Cocos 真机验证——Cocos 侧粒子是另一回事，本线只证明 Blender 侧效果。

## 做了什么

- 原件：`sheep-v21-jump-sample.blend`（SHA `80ee1d2c…`）复制为 `jump-sample-final.blend`，动作线原文件未动（SHA 复核不变）。羊模型、骨骼、动作一律没碰。
- 发射器位置是实测定的，不是照配方摆的：先读 `jump_sample` 平移曲线，Body location X/Y 全程 0.0000、只有 Z 变化（−0.09～+0.16），Root 恒定——羊是原地起跳落下。所以起跳与落地两个发射器放同一地面点 (0, 0, 0.02)，按帧错开发射；配方 §3 的落地点 (0, −2.2) 是 2.2 m 前跳摆位，不适用。
- 尘土按 `dust-recipe.md` 逐项重建（未从 `dust-test.blend` 追加对象），数值与配方逐项一致；因样板播两遍、每遍两次起跳两次落地，共 16 个粒子系统（每处爆发 core/halo 两层），发射帧按动作时序 key（起跳 f38/f97、轻落地 f65、重落地 f117，第 2 遍 +144 帧），全部烘焙完成。
- 相机：新建 `FinalCam`，+X 侧纯侧面微俯（位置 (2.8, 0, 1.25)、目标 (0, 0, 0.58)、俯角约 13.4°），垂直 FOV 50° 与游戏一致；地面、太阳光、世界背景按配方新建。
- 预览 `jump-sample-preview.mp4`：640×360、24 fps、288 帧、12.0 秒，Workbench 渲染 216.4 秒。原版对照 `original-actions-preview.mp4`：同一场景/相机/分辨率，charge→sprint→landing→idle 依次播，144 帧、6.0 秒，数值逐帧核对与直接播 Action 一致。
- Cycles 静帧 6 张（f40 起跳爆发、f48 起跳扩散、f72 轻落地压扁、f122 重落地压扁、f126 重落地过冲、f266 第 2 遍重落地压扁）：尘土为柔软白云、无黑斑、无发射器圆盘；第 2 遍尘土同样触发。

## 途中修掉的三个真问题

1. Workbench 背景深灰：Workbench 取 `world.color` 而不是节点颜色，只设节点时背景深灰——补设 `world.color` 为同一浅色。
2. 原版对照第一版全片静止：只设 `strip.frame_start` 不会动 `frame_end`，strip 变成“结束早于开始”——两端都设，重渲。
3. 原版对照第二版 charge/sprint 全被 landing 盖掉：NLA strip 默认 HOLD 外推，landing 在其帧范围外仍以首帧叠加且排在后面——charge/sprint/landing 改 `NOTHING` 外推，idle 留 HOLD。修复后 f12/f36/f57/f90 与直接播 Action 的值逐值一致。

## 未解决的问题与风险

- **尘土是 Blender 侧效果、不进 GLB**：粒子系统与材质节点都在 `.blend` 里，导出 GLB 不带粒子；Cocos 侧须另做粒子系统。
- **Workbench alpha 局限**：预览视频里粒子是实心灰白小球、寿命结束时突然消失，年龄透明衰减看不到；透明度以 Cycles 静帧为准。
- **未经 Cocos 真机验证**：只在 Blender 内制作、烘焙、渲染；Cocos 导入与真机效果完全未验证。
- **尘土近看仍有颗粒感**：Cycles 静帧上云团仍能隐约辨出单个小球，未达到完全均匀的柔云（与尘土线已记录的残留差距一致）。
- **尘土拖尾出画左边缘**：多处爆发累积后尘土沿羊面朝方向扩散约 2 m，超出画面左边缘；相机已为此拉远过一次，再拉远会让羊过小。
- **环境备注**：`libEGL.so.1` 渲染前核对在位（`libegl-mesa0 25.2.8`）；dpkg 装的系统包 VM 替换后会丢，下次 Workbench 崩溃先查它。Workbench 渲染仍有 EGL 警告，不影响出图。

## 交付与 SHA-256

工作目录：`~/workspace/goals/yang-liao-ge-jiang-mini-game/hidden_files/jump-lifelikeness-sample-2026-12-11/`

| 文件 | 大小 | SHA-256（前 8 位） |
|---|---|---|
| `jump-sample-final.blend` | 6,435,824 B | `749f95aa…` |
| `jump-sample-preview.mp4` | 610,486 B | `8f2adcca…` |
| `original-actions-preview.mp4` | 76,854 B | `05388ba7…` |
| `renders/final/` Cycles 静帧 6 张 | 约 300 KB/张 | 见 `sha256-table-render.md` |
| `renders/final/workbench_frames/`（288 帧 PNG，预览源帧） | 约 74 MB | 未逐帧列哈希（源帧由 mp4 覆盖） |

完整 SHA-256 见 `sha256-table-render.md`；渲染设置、相机参数、发射器判定、耗时见 `render-record.md`；未解决问题见 `open-issues-risks-render.md`。未新增公开推送、未发布 Release。
