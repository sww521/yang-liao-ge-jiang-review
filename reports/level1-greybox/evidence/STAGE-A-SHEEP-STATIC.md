# 阶段A 羊模型静态接入——实施说明与 Creator 实测指南

状态（2026-12-16 更新）：已实施并完成 Creator 3.8.6 编辑器预览
E3 实测——A3 静态显示通过、A4 盒体回退未演练（不宣称通过）、
A5 物理回归部分通过（移动/跳跃/落地/相机正常；台阶/平台站立、
贴墙一圈未测）、A6 Console 通过（Error 0、无 MODEL-LOAD-FAILED）。
本阶段只接静态模型：无动画控制代码，Prefab 内 SkeletalAnimation
保持 playOnLoad=false，不播放任何动画。RUN-END 继续 UNVERIFIED。
浏览器预览（localhost:7456）灰屏未深究，判定以编辑器预览为准。
下方实测步骤为 2026-12-16 实测所依据的指南原文，保留备查。

## 实施内容

- 三件资源原样迁入 `assets/resources/sheep/`（SHA256 与验收基准一致）：
  - `fluffy-sheep-v2.glb`（415784 字节）
    `96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d`
  - `fluffy-sheep-v2.glb.meta`（21748 字节，原始配对，主 UUID
    `c80d0a86-e394-4b33-8186-497ce73575ae`）
    `535f3d43facfee03f51e4c19c1030531672852f65b139f46ed96f847da6cd35e`
  - `fluffy-sheep-runtime.prefab`（89768 字节，内容未改）
    `dfe9b7bb365e71a61537636a97c0cef4482c61256a413d933589add19572c844`
  - Prefab 六槽引用非空（idle/charge/sprint/landing/
    respawn_sheepish/intro），_defaultClip=idle，playOnLoad=false。
  - Prefab 自身 .meta 在交付包内缺失（已知，未手写伪造）；
    2026-12-16 Creator 首次导入已自动生成，UUID
    `4dc9bf7e-6559-400c-a008-222e7ddae0ac`（228 字节）；
    该生成文件不在交付 ZIP/镜像内。
- GreyboxMain 最小修改：运行时 `resources.load('sheep/fluffy-sheep-runtime')`
  实例化到 `Sheep → sheep-visual → fluffy-sheep-runtime → FluffySheep`；
  模型原生尺寸约 1.20×1.20×1.27m、脚底在本地 y=0、头朝 +Z，
  故 scale=1、y=-0.65（脚底对齐胶囊底）、yaw=180（头转到 -Z 朝向约定）。
  历史缩放 60.71 未照抄，以实测画面标定。
- 盒体占位整组保留在 `box-placeholder` 节点：模型加载成功才隐藏；
  加载失败自动保持盒体显示，不阻断移动/物理。
- 未改：物理根、胶囊（r=0.35/cylH=0.6/总高1.3/mass=5）、
  angularFactor=(0,0,0)、移动/跳跃/grounded/相机、平台、场景文件、
  DIAG06/DIAG07 证据。无 SheepAnimController、无动画播放调用。

## 回滚 / 盒体回退

- 演练回退：把 GreyboxMain.ts 里 `USE_SHEEP_MODEL` 改为 `false`
  后重新预览，应只显示盒体占位、移动跳跃照常；改回 `true` 恢复。
  （此演练需改一行代码，用户不想改可跳过并在报告中标记未演练，
  由助理在下一包中预置回退版对照。）
- 完整回滚：删除 `assets/resources/sheep/` 三件资源并还原
  GreyboxMain.ts 到上一版（SHA256 a8e24592…），物理与场景不动。

## Creator 实测步骤（零基础，逐项）

1. 解压新包到新文件夹（不要覆盖旧工程），Creator 3.8.6 打开，
   等右下角导入完成。导入有红字：截图发回，立即停止，不要自己改。
2. 在资源管理器展开 `assets/resources/sheep`，确认三件资源都在；
   双击 `fluffy-sheep-runtime` 打开 Prefab，点根节点看
   SkeletalAnimation：Clips 六项都不空、第 1 项是 idle、
   Play On Load 未勾选。截图发回。
3. 回到场景 `Level1RingIsland`，清 Console，点 ▶ 预览。
4. 看 Console 有无 `[STAGE-A] MODEL-MOUNTED`；若是
   MODEL-LOAD-FAILED，把 Console 全文导出发回，停止。
5. 截图：羊正面、侧面（WASD 转向后）、游戏视角各一张；
   录一段视频：站立 3 秒、WASD 四个方向移动、空格跳跃落地、
   走上台阶/平台站立、贴墙走一圈。
6. 检查：羊毛绒外观正常（不是白球/白盒）、头朝移动方向、
   蹄子贴地不穿地不悬空、大小与原来盒体大致相当、
   不躺倒、不钻平台底、相机跟随正常、Console 无新增红字。
7. 停止预览，把 Console 日志 txt、截图、视频发回；另外在
   Windows 资源管理器打开工程 `assets/resources/sheep` 文件夹，
   把新生成的 `fluffy-sheep-runtime.prefab.meta` 文件一并发回
   （记录 Creator 生成的 UUID）。

停止条件：导入报错、六槽有空、模型不显示/白模、朝向反了、
明显穿地悬空、物理退化——任一出现立即停止发回，不自行修复。
