# YLJ-SCENE-REBUILD-A8-CREATOR-E3-001 Creator E3 实测报告

- 基线 HEAD：`fe98be430056a28790feb2432b6340c6c4391186`
- 测试日期：2026-12-31 15:20–15:31（Asia/Shanghai）
- 测试人员：用户本人（Windows 电脑前操作），阿九指导记录
- 环境：Windows 10 专业版 22H2（19045.6456）、i5-13500、16GB、Intel UHD Graphics 770、Cocos Creator 3.8.6
- 证据等级：E3（Creator 真实运行）。不自宣 A8 整体通过，判定等 ChatGPT 独立复审与用户裁决。

## 1. 包恢复（15:20:47）

用户在 Windows 运行恢复脚本，七分片 part-00 至 part-06 合并，CertUtil 核验 SHA256 `478138e18596a200b0a32d3e4cfc0256dc81671173d9bdbda3e4feebed3620b9` 与 Expected 一致。原始日志 `PACKAGE-RESTORE-LOG.txt`，照片 `images/photo-restore-log.jpg`。

## 2. 工程打开与导入（约 15:22–15:26）

Creator 3.8.6 打开隔离工程 `ylj-scene-rebuild-a8-001-e3`，assets 含 scene/scripts/sheep，Console 只有正常加载信息（box2d/bullet wasm loaded、Cocos Creator v3.8.6、PHYSICS switch to bullet），无红色 ERROR。场景层级含 scene-a8-opt、sheep-candidate4-final，Main Camera 已挂 SceneTour（Duration 70）。照片 `images/photo-project-open.jpg`、`images/photo-scene-assembled.jpg`，导入日志 `CREATOR-IMPORT-LOG.txt`。

## 3. 60 秒巡游（15:28:04–15:29:13，实际 70 秒）

Console 原始日志 `CREATOR-CONSOLE-LOG.txt`：

- `15:28:04 [PreviewInEditor] [A8-E3] tour start, duration 70`
- t=2.9s 至 t=68.4s 每约 2 秒打点，fps 55.2–60.2
- `15:29:13 [PreviewInEditor] [A8-E3] tour done frames=4052 avgFps=57.9 worstFrameMs=790.5`

连续运行 70 秒，超过任务书 60 秒要求。巡游中无黑屏、无物体消失、无异常闪烁、无资源加载错误（录像与照片核对）。

## 4. 检查项 A–I 逐项

- A 场景 GLB 导入：通过。scene-a8-opt 真实显示地形、草地、树木、绳桥、瀑布、水闸、鹅与鹅巢、晨钟亭、水面、路牌、木桶。
- B 主角羊 GLB 导入：通过。sheep-candidate4-final 真实显示，角与胸前木牌可见（`images/video-frame-95s.jpg`、`images/photo-tour-6.jpg`）。
- C 场景对象真实显示：通过，见录像抽帧 `images/video-frame-*.jpg` 与巡游照片 `images/photo-tour-1.jpg` 至 `photo-tour-6.jpg`。
- D 材质纹理：基本正常，未见贴图丢失报错；异常见第 6 节如实记录。
- E 主相机：通过，巡游视角连续移动显示场景。
- F SceneTour.ts：通过，tour start/done 日志完整。
- G 60 秒无黑屏/消失/闪烁/加载错误：通过（70 秒）。
- H Console ERROR：无 ERROR。一条警告见第 6 节。
- I Profiler：真实读数见 `PROFILER-RESULTS.md`，只记录不宣称达标。

## 5. 录像

原始录像 `场景视频.mp4` 未经剪辑：166,474,966 字节，SHA256 `e8ba918d424df62638b23d5fd5cfba20803eeb05486b434cc8fa47c074f47fb2`，H.264 1920×1040，时长 105.98 秒（含巡游前后编辑器画面，巡游段连续 70 秒）。因单文件过大分 20 片入仓 `video/scene-tour.mp4.part-00` 至 `part-19`，恢复命令：Windows `copy /b scene-tour.mp4.part-00+...+scene-tour.mp4.part-19 scene-tour.mp4`，恢复后核验上述 SHA256。抽帧图 `images/video-frame-05s.jpg` 至 `video-frame-95s.jpg` 为阿九从原始录像抽取，未改录像本体。

## 6. 异常如实记录（不修模、不掩盖）

- 树冠与部分岩石发黑，有些深色块看着悬空（抽帧与巡游照片可见）。属既有视觉残余，本轮按任务书不处理。
- `worstFrameMs=790.5` 为启动首帧，后续帧率稳定 55.2–60.2。
- Console 一条警告：15:27:29 `[Scene] You are trying to destroy a object twice or more.`，发生在运行前编辑器小预览（MiniPreview）阶段，巡游期间未再出现，无 ERROR。

## 7. 验收 A–L 对照

A 七分片恢复 SHA256 一致：成立。B MANIFEST/SHA256SUMS 核验：成立（预检报告）。C Creator 3.8.6 真实打开：成立。D 资源真实导入：成立。E 主相机显示：成立。F SceneTour 真实运行：成立。G 连续 60 秒录像完整：成立（70 秒）。H Console 原始日志可复核：成立。I Profiler 真实读数可复核：成立。J 无未解释致命错误：成立（一条警告已解释）。K 证据来自真实 Creator：成立。L 冻结参数未修改：成立。

以上为执行者自查对照，不构成最终验收。E3 判定等 ChatGPT 独立复审与用户最终裁决；A8 整体验收不自行宣布。
