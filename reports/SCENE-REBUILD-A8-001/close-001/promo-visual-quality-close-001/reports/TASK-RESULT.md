# TASK-RESULT — YLJ-A8-PROMO-VISUAL-QUALITY-CLOSE-001

## 基线与范围

- A8 原始 Creator E3 基线：fe98be430056a28790feb2432b6340c6c4391186
- 开工时仓库最新 HEAD：d39867b8c65b066106c5b09792b905bf1daa7fea
  （A8 源资产未被其后证据提交改动）
- 本次最终 HEAD：待推送后回填（只给最终 HEAD，不给中间提交）
- 工作目录：reports/SCENE-REBUILD-A8-001/close-001/promo-visual-quality-close-001/
- 未触碰正式工程、正式资源、原 A8 已通过版本与原始证据；
  未改地图拓扑、路线、坡度、机关位置、碰撞、D1 操作、救援流程、
  正式相机、主角羊模型；未关闭任何 OPEN（晨钟—水闸因果仍 OPEN）。

## 三类缺陷修复

- P0-01 树冠发黑 / P0-02 岩石发黑：根因是 Builder.blob 面绕序
  (a,b,b+seg,a+seg) 使法线朝内（审计：trees 98.9%、bushes 99.1%、
  rocks 99.7%、far_islands 99.8% 内向），Cycles 双面着色掩盖、
  Creator 按内向法线打光发黑。改为外向绕序 + 顶点半球渐变
  （底部保留 0.66 不压黑）+ 苔藓混合。修复后审计内向面：
  trees 1.3%、bushes 1.1%、rocks 1.0%、far_islands 1.4%
  （evidence/audit-before.log / audit-after.log）。
- P0-03 悬空深色块：三类来源逐项定位——瀑布面/陡坡无支撑岩石
  （走廊与水域排除、坡度与足迹支撑检查、基座下沉，保留 135 块）、
  黑树冠团（同上法线修复）、黑草刺（交叉草叶+向上法线+渐变）。
  Gemini 第一轮复审另查出香蒲穗悬空、荷叶/苔藓盘散崖壁、
  岩石近景相机穿模，均已修根因并经第二轮复审清零。
  未用隐藏对象、全场景曝光或后期滤镜制造假通过。

## 整体视觉提升

天空/阳光/色彩统一；七层植被（绒面基底、草簇、宽叶、苔藓、
花带、灌木、树冠叶簇）；云海双层错落+远山浮岛纵深；瀑布贴面
水带+岸边泡沫+水体渐变；木/石/金属/绳索材质统一；Hy3D 道具
集市摊、花车（3.6，各扣 45 免费积分）与风车、石灯笼×2、
蘑菇簇×2（3.6-flash，用户 2026-12-31 要求用足 19 个视觉模型）；
广场灯笼串/蓝旗/花床节日密度；前中远景构图不挡路线。
宣传片仅作视觉品质参照，未照搬拓扑/布局/机关/玩法/相机/撞钟结果；
18_plaza_showcase_SHOWCASE 为 SHOWCASE 专用镜头，非正式主相机。

## 对比图与展示视频

- 同机位 before/after/compare：images/before、images/after、
  images/compare，索引见 BEFORE-AFTER-INDEX.md（八视角+三缺陷近景）。
- 离线展示视频：video/showcase-offline.mp4（1280×720，120 帧
  @12fps=10 秒，Cycles CPU 2 samples 去噪），标注
  OFFLINE SHOWCASE PREVIEW — NOT CREATOR RUNTIME EVIDENCE，
  与 Creator 运行录像分开。云端高采样版渲染包在 cloud-render/，
  待用户手动开机魔搭/腾讯云后产出，不混报。

## Creator E3 与性能

- Creator E3：**未验证**（本机 Linux 无 Creator；旧 A8 E3 不替代）。
  待用户 Windows Creator 3.8.6 按 creator/README-E3.md 实测回填
  CREATOR-E3-REPORT.md 与 PROFILER-RESULTS.md。
- 修复前 Creator 读数：FPS 55.2–60.2（均 57.9）、DrawCall 27–89、
  Triangle 39,074–71,937、GFX Texture Mem 119.48M。
- 修复后静态：opt GLB 7,525,196 字节、137,443 三角面、132 mesh、
  31 材质、14 贴图、209 节点（A8 opt 5,606,760 字节/100,657 面）。
  运行时读数未验证，不编造达标阈值。

## 验证证据

- verify_scene.py：ALL PASS（路线/坡度/桥/区域高度/海岸/GLB 完整性）
- negative_tests.py：ALL PASS（外向绕序、故障注入可检出、
  截断 GLB 被拒、opt 法线内向率 <0.05）
- Gemini 独立复审两轮：第一轮需修改（evidence/gemini-review.txt），
  整改后第二轮【可提交】（evidence/gemini-review-2.txt）。
  Gemini 只作参谋，不作审批依据；未采纳项：无（P0/P1 均已处理，
  低模与宣传片密度差距列残余，归用户裁决）。
- 残余问题见 RESIDUAL-ISSUES.md，未隐藏。

## 检察官逐条核对表

1. 逐文件逐行查：build_scene.py blob/reeds/lily/grass/cloud/props
   各段逐行核对；audit_normals/verify/negative 脚本输出逐项读。
2. 证据来源：法线审计与 GLB 数据为 E2 自动化；静帧为离线渲染；
   Creator E3/E4/E5 均未验证，不跨级宣称。
3. 失败分支追问：Eevee 缺 libEGL 失败→改 Cycles CPU 并披露；
   Blender BVH segfault 一次→重试成功，日志保留；展示视频旧版
   发现瀑布尖牙→停渲整改后重渲。
4. 失败不被覆盖：各轮 build 日志独立保留（build-all-1..8），
   Gemini 第一轮 REJECTED 原文保留，不被第二轮覆盖。
5. 失败向上传播：缺陷未清零前不送 Gemini、不提交；E3 未验证
   状态向上传播到本报告与最终交付标注。
6. 异常二次抛错：脚本无不可信异常 message 插值；断言失败即停。
7. 测试替身层级：审计直接解析交付 GLB 本体，非替身；离线渲染
   不证明 Creator 运行时，已明确区分。
8. 参数裁决依据：路线/拓扑/OPEN 沿用冻结基线未改；新增装饰
   参数为本轮视觉候选，不以生产身份启用，不进正式工程。
9. 状态完整生命周期：隔离目录施工→审计/验证→Gemini 复审→
   用户 E3→组包推送取回核哈希→同步状态/台账/工作台。
10. 生产测试共用实现：verify/negative 读取同一交付 GLB 与源码，
    无手动重写生产回调冒充组装。
机器门禁脚本退出码：见 evidence/gate-check.log（组包后回填）

## 状态标注

- E2：通过（审计/验证/故障注入 ALL PASS）
- Creator E3：未验证
- 微信 E4：未验证
- 玩家 E5：未验证
- 视觉验收：等待用户裁决
- 是否允许进入正式集成：等待单独授权


## CLOSE-003 同步（2027-01-01T01:30:18+08:00）
证据闭环补正见 ../CLOSE003-TASK-RESULT-FINAL.md；唯一最终GLB 7514468字节/136987面；E2待独立复审，E3/E4/E5 UNVERIFIED。
