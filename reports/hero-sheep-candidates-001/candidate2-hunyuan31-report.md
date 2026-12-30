# 混元生3D第一版主角羊隔离候选加工报告（YANG-HUNYUAN-CANDIDATE-001）

状态：隔离候选样板，非正式接入、非定稿、不选铃铛档位。最终审美判断归用户，独立复审归 ChatGPT。执行者不自宣通过。
用户批准：2026-12-30 10:12「就按第一版加工成新候选，和v21收口并排比」。
本轮未点名其他 AI，未调用 Gemini。

## 输入与授权
- 输入：`yang-hunyuan3d-trial/hunyuan-sheep.glb`（腾讯混元生3D商业版 API 3.1，参考图直出，单网格 100000 面，4096 贴图）。
- 商用授权：腾讯云混元生3D商业版 API，服务条例明确用户上传内容与生成内容知识产权归用户或依法享有权利的人；2026-12-30 试生成第一版扣 30 积分（Normal 20 + FaceCount 10），免费额度记录在案。输入参考图为项目自有设计稿。
- 铜铃五件套与 SheepRig/动画取自 v21 stage runtime blend（只读，未改原件）。

## 方法
1. 尺寸对齐：等比缩放至 v21 运行时同高（源高 1.666，v21 高 1.654，差 0.7%），正面朝 -Y 与 v21 一致，底面 z=-0.798 与 v21 对齐。包围盒对照：候选 x[-0.636,0.648] y[-0.637,0.643] z[-0.798,0.868]；v21 x[-0.748,0.746] y[-0.948,0.981] z[-0.798,0.856]。候选更圆更窄（团子体型），v21 更长（四足体型），此为造型差异如实申报。
2. 表面加工：按贴图颜色分类奶白羊毛掩码（均值 0.665，邻域平滑），沿法线膨胀 0.012 填谷压球堆；脸/角/蹄掩码≈0 不动。运行时再经体素重网格（0.034）+ 1024 漫反射烘焙，球堆进一步融合为连续卷绒。
3. 减面：源版保留 100000 面主体；运行时体素重网格主体 18200 面 + 铜铃 3996 面 = 22196 面 ≤25000。脸/眉/眼/角在正式渲染中清晰（见 hy-bell65-front.jpg）。
4. 铜铃：现有五件套三档 70/65/60 平移装配（Δ=(0,0.16,0.30)），铃身贴胸口不悬空。三档同主体，仅铃大小不同。
   修复轮（2026-12-30，与 3.6 同法）：皮带棕色长方形片直插下巴嘴边缺陷——BellStrap 顶端改短下弯藏入下巴毛绒（顶 z 0.078→-0.012、后移 0.048、收窄 0.72），三档 source/runtime 同步，铜铃本体（Bell/BellCrown/BellRing/BellClapper）形状未改；脚本 build_candidate.py 已同步该修复，fix_strap.py 为本轮执行脚本。证据 hy-bell65-front.jpg / hy-bell65-chest.jpg / compare-bell-70-65-60.jpg。
5. 绑骨：复用 SheepRig 16 骨命名/层级与 SheepRigAction 39 曲线（GLB 通道 48），骨骼位置按混元团子体型适配（v21 骨位对应四足长体型，直接套用腿骨悬空，故适配并申报）。权重按骨段距离高斯分配、每顶点≤4 影响、归一化；逐顶点检查：全零 0、负值 0、未归一 0（三档一致）。
6. 导出：source/runtime blend+glb 三档；optimized glb 用 gltf-transform 4.5.1 `optimize --compress meshopt --texture-compress webp`。

## 变体与淘汰（证据 compare-surface-variants.jpg）
- A 原始：球堆/爆米花明显。
- B Taubin 平滑 14 轮、C 强平滑 30 轮、D Laplacian 收缩：球间暗纹理被拉出，表面黑裂纹，淘汰。
- E 膨胀 0.010：干净，球堆减轻，采用（定版 0.012）。
- F 膨胀 0.020、G 膨胀+校正平滑、H 校正平滑：黑斑裂纹，淘汰。
- 运行时 Decimate collapse 减至 19000 面：贴图蛋壳裂纹，淘汰，改体素重网格+烘焙。
- 构建中发现并修复：铜铃 append 带入旧骨架致 GLB 缺铃/双动画（已清理重建）；烘焙图未打包致重开 blend 全黑（已落盘 PNG+pack 并重渲）。

## 面数与包体（实测解析 GLB）
| 文件 | 面数 | 字节 | 网格/材质/贴图 |
|---|---|---|---|
| source bell70/65/60 glb | 103996 | 6796000/6796000/6796008 | 6/4/1(2048) |
| runtime bell70/65/60 glb | 22196 | 1952824/1952824/1952832 | 6/4/1(1024烘焙) |
| runtime opt bell70/65/60 glb | 22022/22026/22026 | 317964/317652/317464 | 6/4/1(webp) |
优化对账：网格 6→6、材质 4→4、贴图 1→1、动画 SheepRigAction 48 通道保留、骨骼保留（opt 中 skin 按网格拆为 6，关节集不变）、三角面 22196→约22026（焊接去重）、体积 1.95MB→0.32MB。扩展 EXT_meshopt_compression/EXT_texture_webp/KHR_mesh_quantization，Creator 兼容性 UNVERIFIED。

## 动态离线验证（非 Creator 通过）
- 小跑（动画第 6/12 帧）、转头、转身关键帧渲染：hy-bell65-trot.jpg / trot2 / head-turn / body-turn。离线姿势无明显撕裂脱节；腿部因团子体型腿短，小跑幅度读感弱于 v21，如实申报。
- 权重日志：zero=0 neg=0 unnorm=0 maxinf=4；修复轮三档运行时全网格 11168 顶点重验 zero=0 neg=0 unnorm=0，动态图（trot/trot2/head-turn/body-turn）重渲无明显撕裂。

## 渲染证据（720px/64采样，Cycles CPU，同机位同光照）
三档正面/斜侧/游戏机位（1280×720）；65 档侧面/背面/头顶/胸口铃连接/小跑/转头/转身；并排对比 compare-v21-hunyuan-front/oblique.jpg（左 v21 收口版 close-bell65 图，右混元候选）、compare-bell-70-65-60.jpg、compare-surface-variants.jpg。中文标签代码排版（Noto Sans CJK 简体 index=2）。

## 残余缺陷
- 卷毛仍有团块感，弱于参考图细腻卷绒；眼睛偏大偏凶，可爱度不及参考图与 v21 收口版的幼态脸。
- 团子体型与 v21 四足体型差异大：腿短、无明显尾巴/后腿区分，绑骨动画读感弱；若选此线，步态与生命感需另行设计。
- 无法线贴图，近景毛绒层次靠几何+烘焙色，头顶近景层次有限。
- blend 文件偏大（source 23.1MB/runtime 16.6MB，含打包贴图），仅作源文件不进包。
- 60% 档铃身右侧部分埋入胸口毛绒（小铃贴胸更深），70/65 档完整可见；如实申报，选档时注意。
- 原正式渲染图主体全黑为贴图未打包时产物，修复轮已按打包后 blend 全套重渲（720px/64采样，贴图正常），黑图已被覆盖。

## UNVERIFIED
Creator 3.8.6 导入、微信开发者工具、真机性能/包体、玩家感受、meshopt/webp 在 Cocos 的兼容性，全部 UNVERIFIED。离线渲染不冒充上述任何一项。

## 验收表
| 项 | 状态 | 证据 |
|---|---|---|
| 表面球堆压制 A/B | PASS(执行者自检) | compare-surface-variants.jpg |
| 运行时面数≤25000 | PASS | 22196，gate 解析 |
| 铜铃三档同主体自然连接 | NEEDS-REVIEW | hy-bell65-chest.jpg，审美归用户 |
| 权重无全零/负/未归一 | PASS | 构建日志 zero/neg/unnorm=0 |
| 动态无明显撕裂 | NEEDS-REVIEW | trot/head-turn/body-turn 图 |
| 优化结构对账 | PASS | 上表，gate 解析 |
| 与 v21 收口并排对比 | PASS | compare-v21-hunyuan-*.jpg |
| Creator/微信/真机 | UNVERIFIED | 未测 |

## 实际使用技能表
| 技能 | 实际帮了什么 |
|---|---|
| yang-blender-asset-optimization | 先定面数预算≤25000、减面每档渲染对照、Decimate 裂纹后退回换重网格路线 |
| yang-blender-rigging-animation | 权重≤4影响/归一化清理口径、极端姿势离线验证、骨骼命名不改 |
| yang-blender-export-cocos | GLB 解析对账（面数/材质/贴图/骨骼/动画）、export_yup 显式、优化扩展申报 |
| yang-blender-qa-render-check | 同机位同光照对照、左原件右候选、证据分级不跨级 |

## 检察官十条核对表
1. 逐文件逐行查：build_candidate.py/render_evidence.py/gate.py 全文自查；GLB 逐个解析对账。结果：发现并修复缺铃、双动画、烘焙图未打包三处。
2. 证据来源：面数/包体为 GLB 二进制解析实测；视觉为 Blender 离线渲染；Creator/真机无证据标 UNVERIFIED，不跨级。
3. 失败分支追问：Decimate 裂纹→换重网格；平滑裂纹→换膨胀；缺铃→查 append 引用清理；全黑→查图片打包。每个失败都追到根因再改。
4. 失败不被覆盖：失败变体图保留在 compare-surface-variants.jpg 与 out/ 日志，淘汰理由写入报告。
5. 失败向上传播：任一构建失败即停该轮导出重建，不交付半成品；门禁失败退出码非零。
6. 异常二次抛错：脚本异常直接暴露 traceback 并停，不吞异常假成功（build4.log 为证）。
7. 测试替身层级：门禁解析真实 GLB 文件而非内存对象；渲染打开落盘 blend 而非构建会话，证明文件本身可用。
8. 参数裁决依据：面数上限 25000 为任务书给定；膨胀 0.012/体素 0.034 由变体渲染对照选定；铃位移由胸口特写迭代；骨位适配为体型差异申报项。
9. 状态完整生命周期：候选仅在隔离目录；未进正式工程、未提交仓库、未同步工作台；铃档未选。
10. 生产测试共用实现：门禁与构建共用同一 stage 文件集；渲染脚本独立打开 blend 验证。
机器门禁脚本退出码：修复轮 gate.py 实跑见 gate.log（exit 0），故障注入篡改 asset-sha256.txt 变红 exit 1、恢复 exit 0，见 fault-injection.log。
