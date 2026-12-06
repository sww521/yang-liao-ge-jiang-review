# 蓬松羊 V2.0 — 完成情况总结

- 工作目录：`~/workspace/films/yang-liao-ge-jiang/fluffy-sheep-v2/`
- 原始 v1 目录：`~/workspace/films/yang-liao-ge-jiang/fluffy-sheep-v1/`（**未修改**，哈希已核对一致）
- 正式游戏工程：`~/workspace/cocos/yang-liao-ge-jiang-v2/`（**零接触**，未改任何代码/场景/Prefab/Meta）
- 制作方式：Blender 4.2.0 无头模式，全部制作在 v1 `.blend` 的副本上完成

## 一、完成情况逐项

### 1. 模型修复（v2 副本上）

| 项 | 做法 | 结果 |
|---|---|---|
| 材质 6→5 | EyeSclera_L/R、EyeHighlight_L/R 改用 WoolCream；删除 EyeWhite | ✅ 5 个材质：WoolCream、FacePeach、InnerEarPink、DarkHoof、EyeBrown |
| Mouth 封口 | bmesh holes_fill 封管子两端 | ✅ 边界边 12→0（源文件直接计数与焊合验证均为 0） |
| 腿间深色斑点 | 未修 | ✅ 按任务要求未动模型（v1 已查明不是模型缺陷） |
| 结构整理 | 185 个卷毛按区域合并：140 身体卷毛 → `CurlsBody`，45 头部卷毛 → `CurlsHead` | ✅ 网格对象 212→29；三角面 5,872（与 v1 的 5,864 差 +8，全是 Mouth 封口）；包围盒与 v1 同方法实测完全一致（几何未变） |
| 腿枢轴 | 选骨骼方案：腿骨 Leg_FL/FR/BL/BR 的 head 在髋部 (x, y, 0.24)、tail 在蹄底 (x, y, 0.0)；腿/蹄网格顶点组权重 1.0 挂对应腿骨 | ✅ 腿绕髋部旋转 |

### 2. 骨架

`SheepArmature`，9 根骨骼，命名：Root / Body / Head / Ear_L / Ear_R /
Leg_FL / Leg_FR / Leg_BL / Leg_BR。层级：Root → Body → Head → Ear_L/R；
Root → 4 条腿。全部 29 个网格挂 Armature 修改器，顶点组按部件权重 1.0
分配（身体卷毛→Body、头部卷毛→Head、五官→Head、耳→对应耳骨、腿/蹄→对应腿骨）。
静置姿态下骨架对网格零变形（plain 与 evaluated 包围盒一致）。

### 3. 动画（6 个，24 fps，全部骨骼动画，根节点无 position 动画）

| 动作 | 帧范围 | 时长 | 说明 |
|---|---|---|---|
| idle | 1–48 | 2.0 s | 待机呼吸循环（第 48 帧 = 第 1 帧） |
| charge | 1–24 | 1.0 s | 蓄力压低后仰，停在末帧姿势 |
| sprint | 1–24 | 1.0 s | 冲刺一完整步态周期，可循环 |
| landing | 1–18 | 0.75 s | 落地压扁回弹 |
| respawn_sheepish | 1–36 | 1.5 s | 重生蔫一下再不服气抬头收尾（不以难过收尾） |
| intro | 1–36 | 1.5 s | 开局亮相：蜷缩弹起，仅骨骼 scale/rotation |

**未做第二批动画**（空中翻滚、四脚朝天、连续失败反应均未做）。

### 4. 预览图（10 张，1024×1024，Cycles CPU 渲染）

- 4 张静态视图（静置姿态）：正面、侧面、背面、游戏斜俯视角（按游戏相机约 −42° 俯视）
- 6 张动作关键帧：idle 第 24 帧、charge 第 24 帧、sprint 第 1 帧、landing 第 6 帧、
  respawn_sheepish 第 28 帧、intro 第 10 帧
- 渲染对照结论：（见下节）

### 5. 性能数据（实测，见 `docs/PERFORMANCE.md`）

三角面 5,872（≤10,000 ✅）；材质 5 个（3–5 ✅）；网格对象 29 个；骨骼 9 根；
动画 6 个；GLB 415,784 字节（约 0.41 MB，≤1 MB ✅）；BLEND 1,362,296 字节；
贴图 0；包围盒 1.2043 × 1.2714 × 1.199；原点 [0,0,0]、蹄底 z=0、面朝 glTF +Z。

### 6. 接入方案

`docs/COCOS-INTEGRATION.md`：导入核对、替换 `SheepView.ensure3DBody()` 白球的步骤、
缩放换算（视觉半径 0.56 → 节点 scale 60.71，物理半径 34 不变）、SkeletalAnimation
调用点对照表（intro/charge/sprint/landing/respawn_sheepish）、严禁双重变换的说明、
需新增/改动的文件清单、Windows 端接入验收清单。**只写方案，未实施，未碰工程。**

### 7. 验证（见 `docs/VERIFICATION-REPORT.md`，原始数据 `verify_v2.json`）

GLB 干净场景重导入：29 网格 / 5,872 三角面 / 5 材质 / 9 骨骼 / 6 动画，
与 .blend 逐项一致；6 个动作逐帧采样证实骨骼确实运动；charge 蒙皮实证（Body 顶部
顶点第 1→24 帧确实移动）；焊合后边界边 0、退化面 0、游离顶点 0；包围盒、鼻子位置、
根节点与源文件一致；v1 原始文件哈希前后一致。**验证通过。**

## 二、渲染对照结论（10 张图已逐张看过，全部合格）

- **正面 vs v1 正面**：几乎一致。脸、双眼、眉毛、鼻子、微笑、双耳（粉色内耳）、全身卷毛、
  两条前腿 + 黑蹄齐全；眼白改用 WoolCream 后与 v1 纯白眼白并排对比仅略暖，单张看
  几乎分辨不出，造型达标，不用返工。
- **侧面**：身体轮廓、卷毛层次、耳朵、两条腿 + 黑蹄齐全；脸部侧面完整。
- **背面**：背部卷毛全覆盖、耳背、两条后腿 + 黑蹄齐全；腿间地面处仍有 v1 同款微小
  深色斑点（已知：对侧黑蹄透过腿间空隙 + 腹部贴地阴影，不是模型缺陷，未修）。
- **游戏斜俯视角（约 −42°）**：脸部表情、卷毛、腿蹄均可见，游戏视角下造型成立。
- **动作关键帧 6 张**：charge 第 24 帧后仰压低明显；sprint 第 1 帧前倾拉伸、前腿前探；
  landing 第 6 帧压扁（宽而矮）清晰；respawn_sheepish 第 28 帧抬头、耳竖起，
  读得出“不服气”不是蔫；idle 第 24 帧呼吸姿态正常；intro 第 10 帧弹起（scale 1.08）
  完整。6 张里模型均无零件脱落、卷毛跟随身体变形，无破面。
- 渲染说明：地平线横线是预览地面板边缘（v1 预览图同款），不是模型问题；
  本机缺 libEGL 故用 Cycles CPU 渲染（48 采样 + 降噪），EEVEE 不可用；
  完整渲染中途遇运行环境重启中断在第 10 张，intro 帧已用同参数脚本单独补渲完成，
  10 张齐全。

## 三、未解决问题清单

1. **眼白色差（已知、可接受）**：EyeWhite (1, 1, 1) 并入 WoolCream (0.97, 0.94, 0.88) 后，
   眼白与高光略暖略暗。正面预览图上肉眼可辨但很轻微；若用户觉得不可接受，需把材质
   目标放宽回 6 个或接受眼白偏暖。
2. **Creator 导入未实测**：本机无 Linux 版 Creator 编辑器，GLB 在 Creator 3.8.6 里的
   实际导入、MeshRenderer 数、实际 Draw Call、合批、内存、手机帧率均未测量，
   须按 `docs/COCOS-INTEGRATION.md` 第五节在 Windows 端实测。
3. **EEVEE 不可用**：本机缺 libEGL.so.1，EEVEE 无法启动；预览图改用 Cycles CPU 渲染
   （48 采样 + 降噪，1024×1024，每张约 100 秒）。
4. **Blender 导入器伪影**：Blender 4.2 glTF 导入器在导入带蒙皮 GLB 时会多创建一个
   名为 `Icosphere` 的单位球体对象（无材质、无父级）；已证实不在 GLB 文件里
   （JSON 解析：29 mesh / 5,872 tris），不影响 Creator 导入；验证统计已将其排除。
5. **卷毛合并后 GLB 变大**：0.13 MB → 0.41 MB（卷毛不再共享实例，几何烘焙进顶点），
   仍在 1 MB 目标内；实际 Draw Call 预期下降，须 Creator 实测确认。
6. **腿间深色斑点**：未修（已查明不是模型缺陷，对侧黑蹄透过腿间空隙 + 腹部贴地阴影）；
   若用户在游戏视角下仍觉得碍眼，需另行处理（不建议改模型）。

## 四、交付物清单

| # | 文件 | 说明 |
|---|---|---|
| 1 | `fluffy-sheep-v2.blend` | 含骨架与 6 个动画的源文件（1,362,296 字节，SHA-256 `bc2a7834…f95`） |
| 2 | `fluffy-sheep-v2.glb` | 含骨架与 6 个动画（415,784 字节，SHA-256 `96e75c59…16d`） |
| 3 | `docs/ANIMATION-LIST.md` | 动作资源清单（6 个动作的帧范围/时长/说明/游戏事件对应） |
| 4 | `previews/fluffy-sheep-v2-front.png` | 正面 1024×1024 |
| 5 | `previews/fluffy-sheep-v2-side.png` | 侧面 1024×1024 |
| 6 | `previews/fluffy-sheep-v2-back.png` | 背面 1024×1024 |
| 7 | `previews/fluffy-sheep-v2-oblique.png` | 游戏斜俯视角（约 −42°）1024×1024 |
| 8 | `previews/fluffy-sheep-v2-action-idle.png` | idle 第 24 帧 |
| 9 | `previews/fluffy-sheep-v2-action-charge.png` | charge 第 24 帧 |
| 10 | `previews/fluffy-sheep-v2-action-sprint.png` | sprint 第 1 帧 |
| 11 | `previews/fluffy-sheep-v2-action-landing.png` | landing 第 6 帧 |
| 12 | `previews/fluffy-sheep-v2-action-respawn_sheepish.png` | respawn_sheepish 第 28 帧 |
| 13 | `previews/fluffy-sheep-v2-action-intro.png` | intro 第 10 帧 |
| 14 | `docs/PERFORMANCE.md` | 模型性能数据（实测值） |
| 15 | `docs/COCOS-INTEGRATION.md` | Cocos 接入方案（只写方案，不实施） |
| 16 | `docs/VERIFICATION-REPORT.md` | 验证报告 |
| 17 | `verify_v2.json` | 验证原始数据 |
| 18 | `build_v2_stats.json` | 构建原始数据 |
| 19 | `blender/build_v2.py` | 制作主脚本（修复+合并+骨架+动画+导出） |
| 20 | `blender/render_v2.py` | 渲染脚本（4 视图 + 6 动作关键帧） |
| 21 | `blender/render_intro_only.py` | 补渲脚本（仅 intro 第 10 帧，环境重启中断后补渲用） |
| 22 | `blender/verify_v2.py` | 验证脚本 |
| 23 | 本文件 `docs/SUMMARY.md` | 完成情况与未解决问题清单 |

## 五、制作过程中的两个技术发现（已处理，记录备查）

1. **join 共享网格陷阱**：`bpy.ops.object.join()` 会把几何追加进 *active 对象*的
   mesh 数据块；卷毛共享 3 个变体网格时，第一次 join 后 active 的共享网格被撑大，
   第二次 join 里共用该网格的卷毛每只都贡献了整份大几何（CurlsHead 一度 42,600 面）。
   修复：join 前给每个卷毛 `o.data = o.data.copy()` 先做独立拷贝。
2. **NLA 污染包围盒**：6 个动作全挂 NLA 后，evaluated 包围盒会在第 1 帧叠加所有动作
   （如 intro 的 0.55 缩放），量出的尺寸是错的。修复：量包围盒前关 NLA、清动作、
   复位姿态，量完再开 NLA。
