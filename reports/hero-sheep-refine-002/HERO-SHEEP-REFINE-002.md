# YLJ-HERO-SHEEP-REFINE-002 主角羊整体毛绒品质与角色生命力升级候选报告

状态：PROPOSED 候选，等待 ChatGPT 独立复审与用户最终视觉判断和铜铃选档。执行者不自宣定稿、不自宣通过。
唯一基线 HEAD：84f44c410857d6af7b758c348811f0907825e5dd（reports/hero-sheep-refine-001/ v20 + BELL-CAVITY-ABSOLUTE-CLOSE-001 三档）。
隔离目录制作，未修改正式工程、未覆盖 v20、未进 Creator/微信。只新建候选毛绒壳体 FurV21 + FurMatV21 材质/贴图，替换三档源/运行时 blend 中的 FurV20。

## 一、任务书第十一节 14 问逐项回答

1. **v20 最明显的视觉问题**：卷绒尺度太小太密（lobe freq 6.2）、tanh 锐化使卷绒呈独立团块，crease freq18/34 窄深沟把表面切成石块/爆米花；谷色 (0.80,0.66,0.52) 偏脏；底层直接继承 TripoSG 面片起伏；贴图 noise36/voronoi46/bump0.55 颗粒粗、远看发脏。头顶有团块帽感，腹部/腿根过渡生硬。
2. **新候选具体改变**：全新 FurV21 三层毛绒（见第 4 问）；卷绒做大（freq 3.4）、软饱和、宽浅沟、奶油谷色、平滑底面、区域化蓬松；新烘焙 1024 颜色+法线贴图；材质 roughness 1.0、Sheen 0.6/0.5、Specular 0.15 去塑料高光。脸/眼/眉/鼻/嘴/角/耳/比例/四肢蹄子/骨骼/动画/铜铃/ChestPatch 全部未动。
3. **为什么比 v18/v19/v20 微调更有效**：v18 freq4.4→v19 5.6→v20 6.2 一路把卷绒改小改密，方向与「大卷绒、连续柔软」相反；本轮反向做大做软，并新增平滑底面层消除底层面片起伏、区域掩码处理腹/腿根/头顶/胸口过渡、贴图尺度与谷色整体重做，是结构性改法而非参数微调。且真做了 A/B/C 三个变体渲染看图选优（见失败方案）。
4. **三层结构实现**：第一层整体蓬松体积——geometry_0 羊毛区图拉普拉斯/Taubin 平滑（28 轮，边界 dist≤1 钉住，taper=dist/7 平滑混合）得到平滑底面与平滑法线，整体外扩 +0.013 起、背/肩/臀/腹/腿根 smoothstep 区域掩码差异化外扩；第二层中尺度卷绒——大卷绒 freq3.4 域扭曲 warp0.11、softstep(0.27,0.73) 软饱和、幅值 0.075；中尺度 freq7.4 各向异性（z 向拉伸 0.62）幅值 0.018 + 卷曲脊线 ridge 0.014；沟宽 0.105、深 ≤0.004 宽浅沟；第三层细纤维——新烘焙颜色+法线贴图 1024（noise14/voronoi16、边缘压暗减弱、bump0.5/0.012、法线强度 0.85），顶点色谷 (0.815,0.675,0.515)→峰 (1.0,0.965,0.885) 奶油系，微对比降低。
5. **区域差异**：头顶卷绒幅值 -8%、外扩 -25%（略细略低、不遮眉眼，额头脸颊 taper 拉长 dist/7 自然收口）；腹部幅值 +10%、外扩 +35%（不扁平）；腿根幅值 +14%、外扩 +25%（自然包裹不埋蹄）；背部 +6%/+15%；胸口幅值 -10%、外扩 -15%，脖颈 -8%（与 ChestPatch 衔接渐变、避免护胸甲与硬边界）。全部 smoothstep 过渡，无硬 where 跳变。
6. **头顶团块感**：自查明显减轻——大卷绒连续、轮廓蓬松柔和，不再是小石块帽子；残余：头顶近景仍偏光滑、卷绒层次弱于参考图（见残余）。终审归用户/ChatGPT。
7. **腹部和腿根**：自查腹部保持连续蓬松体积、不扁平；腿根过渡较 v20 自然、蹄子清楚；残余：胸口/腹部近景仍见冻结 geometry_0 边界锯齿与 ChestPatch 软簇碎片（诊断图证明，v20 同样存在），壳体边界已羽化平滑。
8. **新补丁/塑料/碎石感**：自查未见白色护胸垫片与塑料高光；碎石感较 v20 大幅减轻；A 变体曾出现蜡感与贴图黑三角斑点，已否决并修复（黑洞填充、减 Sheen、加卷曲脊线）。
9. **动态稳定性**：运行时 FurV21 decimate 至约 19,706 tri（动态 ratio 对齐基线），权重从基线运行时 FurV20 最近邻转移（未 ARMATURE_AUTO 重算）；小跑关键帧 1/7/13/19、头部转动、身体转向渲染自查无明显撕裂/穿插/胸口分离。Creator/微信真机动态 UNVERIFIED。
10. **冻结对象**：独立核验脚本 142 项全 PASS、fails=0、exit 0：三档源+运行时 geometry_0/ChestPatch 全组件/铜铃五件逐顶点哈希+拓扑+UV+顶点色+材质不变；16 骨名称/父级/head/tail 不变；39 条动画曲线路径/索引/关键帧数/数值不变。胡须坑为 geometry_0 真实边界环洞口，未补面、未遮盖冒充消除，如实申报。
11. **三档铜铃同步**：70/65/60 同一套 FurV21，顶点哈希三档一致（cabe84e46acc8018af0895c95026f72c38141be36810c7dfda9552a2322f30c4），只保留原铃铛尺寸差异；未选档。
12. **资源成本**：源总 115,795 tri（基线 115,311，+484 为胸口覆盖扩展壳面）；运行时总 60,137 tri（与基线相同）；运行时 GLB 4,073,616B（65 档）；优化 GLB 830,392B（基线约 1,004K，更小）；材质 6、网格对象 8、Draw Call 估算 8（口径：一网格×一材质槽≈一次绘制，估算非实测）；贴图 2 张新 1024（颜色/法线）打包进 blend 并单独导出 PNG。成本可接受，无新增面数负担。
13. **未解决**：头顶近景卷绒层次仍弱于参考图；身体下侧边缘少量碎片感；胡须坑洞口残余（冻结边界内无法解决，须裁决是否允许最小补面）；脸部造型与参考图仍有差距（本轮冻结未改，如需改脸须另行授权，见下）；旧 FurTex/FurNormal 未用贴图 datablock 仍留在 blend 内（未被材质引用、GLB 只导出 3 张图，不影响运行时）。
14. **需 Creator/微信/玩家验证**：Creator 3.8.6 导入观感与材质表现、微信开发者工具与真机帧率/包体/分包、游戏实际镜头下可读性与好玩程度，全部 UNVERIFIED。

## 二、验收表自查判决（任务书第九节；视觉项为执行者自查，终审归用户/ChatGPT）

| 项目 | 判决 | 证据 |
|---|---|---|
| 整体轮廓 | NEEDS-REVIEW | v21-bell65-front/oblique/gameview.jpg 自查圆润蓬松无尖刺 |
| 大卷绒 | NEEDS-REVIEW | compare-v20-v21-front/oblique.jpg 连续柔和、无石块堆积自查 |
| 中尺度卷曲 | NEEDS-REVIEW | headtop/back-detail 特写，大小方向有变化 |
| 细纤维 | NEEDS-REVIEW | detail/forehead-cheek 特写，远看不脏自查 |
| 头顶 | NEEDS-REVIEW | v21-bell65-headtop.jpg 团块帽感减轻、残余偏光滑 |
| 头脸连接 | NEEDS-REVIEW | forehead-cheek.jpg 自然收口不遮眉眼自查 |
| 头身连接 | NEEDS-REVIEW | neck/backhead.jpg 无硬边界自查 |
| 胸口 | NEEDS-REVIEW | chest/connection.jpg 无护胸垫片自查 |
| 腹部 | NEEDS-REVIEW | belly.jpg 蓬松不扁自查 |
| 腿根 | NEEDS-REVIEW | legroot-front/back.jpg 自然包裹自查 |
| 蹄子 | NEEDS-REVIEW | hooves.jpg 四蹄清楚 |
| 铜铃 | NEEDS-REVIEW | bell-front/oblique/bottom/connection + clay 诊断 |
| 动态 | NEEDS-REVIEW | trot-f1/7/13/19、head-turn、body-turn 无明显撕裂自查 |
| 三档一致 | PASS | FurV21 顶点哈希三档一致，核验脚本断言 |
| 运行时 | PASS | stats-v21-bell{70,65,60}.json 真实统计 |
| 冻结核验 | PASS | verify_frozen.py 142 项 fails=0 exit0 |

一票否决自查：未恢复小球/石块堆积；头身无明显拼接；腹/腿根无大面积平滑补丁；未为遮胡须坑改冻结主体；完整视角齐全非只正面；未用渲染掩盖运行时（运行时面数/GLB 如实）；未把离线渲染写成 Creator/微信通过。

## 三、失败方案与否决原因（保留证据图）

- 变体 A（freq3.0/amp0.056/expand0.026）：太光滑像融化棉花糖、卷绒读不出来、头顶蜡感，贴图烘焙黑洞造成黑三角斑点。否决。图：varA-front/oblique/headtop.jpg。
- 变体 B（freq3.9/amp0.049）：卷绒仍偏弱、表面偏蜡。否决。图：varB-front/oblique/headtop.jpg。
- 变体 C（freq3.4/amp0.075/expand0.013+卷曲脊线+谷色加深+贴图尺度放大+减 Sheen）：卷绒可读，但正式特写自查发现胸口下缘/腹部侧边壳体边界锯齿碎片，淘汰。图：varCfail-belly/chest/front.jpg。
- 变体 D（C+边界羽化：taper dist/10、边界内收 -0.016→-0.006、高度 T^1.35 渐变、边界带 16 轮切向平滑）：壳体边缘变柔，但胸口近景仍有尖齿。诊断渲染（diag-FurV21/ChestPatch/geometry_0）证明尖齿主体是冻结 geometry_0 下巴边界环锯齿与 ChestPatch 48 软簇碎片，FurV21 壳体本身边界已平滑；v20 同机位同样存在，非本轮引入。
- 变体 E（D+胸口过渡带覆盖扩展：y<-0.28、z -0.62~0.12、|x|<0.50 区域补壳面 484 tri、taper 斜坡抬升）：选为正式候选三档同步。残余尖齿为冻结主体/ChestPatch，冻结边界内无法消除，须 ChatGPT/用户裁决是否允许最小补面或 ChestPatch 调整；不遮盖冒充消除。

## 四、技能实际使用表

| 技能 | 实际使用 |
|---|---|
| SOUL.md 人设说明书 | 开工重读，按约束施工：不自宣通过、证据分级、检察官十条、机器门禁 |
| myths-verification-before-completion | 施工前冻结 AC（AC.md）、预检基线、门禁验证、结构化判决表 |
| blender-hair-grooming | 毛绒分层思路：轮廓体积先行、区域密度差异、变形检查；本轮用连续壳体而非发卡/曲线（游戏包体与冻结拓扑约束） |
| yang-blender-qa-render-check | 同机位同光同曝光对照、游戏镜头图、左 v20 右 v21、中文标注代码排版 SC index=2 |
| yang-blender-export-cocos | GLB 导出参数显式、导出后解析 GLB 对账面数/材质/贴图/动画 |
| yang-blender-asset-optimization | 面数/材质/Draw Call 估算口径、优化 GLB 体积账、减面保轮廓与权重转移 |

## 五、检察官十条逐项核对表

1. 逐文件逐行查：build_fur_v21.py、build_runtime_v21.py、render_evidence.py、verify_frozen.py、stats_v21.py、compose_images.py、gate.sh 全文自查；冻结对象逐档逐项哈希核验 142 项。
2. 证据来源：视觉=Blender Cycles 离线渲染（E2 以下）；面数/字节=脚本解析实测；Creator/微信/真机/玩家=UNVERIFIED，不跨级。
3. 失败分支追问：A/B 变体失败保留图与否决原因；烘焙黑洞修复后复渲；核验断言失败即停（脚本 sys.exit(1)）。
4. 失败不被覆盖：各变体/各档日志独立保存（final-src/run、render-*.log），门禁与核验退出码单独记录。
5. 失败向上传播：冻结哈希变化在生成脚本内 assert 中止，不产出半成品候选；门禁失败 exit≠0 阻断交付。
6. 异常二次抛错：脚本不读不可信异常 message 做判断；贴图 reload 失败仅 pass 且后续烘焙/渲染会暴露。
7. 测试替身层级：核验直接打开候选 blend 与基线 blend 逐顶点比对，证明冻结未变；不证明 Creator/真机表现。
8. 参数裁决依据：卷绒尺度/谷色/贴图参数为候选值，经 A/B/C 渲染对比选优，未以生产身份启用，待用户/ChatGPT 裁决。
9. 状态生命周期：FurV20 删除、FurV21 新建、权重转移、Armature 修改器与 parent 设置均在脚本内闭环；姿态渲染只临时摆骨不保存、不改动画数据。
10. 生产测试共用实现：三档共用同一生成脚本与参数（variant E），核验脚本独立于生成脚本。

机器门禁脚本退出码：0（GATE checks=41 fails=0，见 gate.log）；故障注入 exit=1（见 fault-injection.log）。
故障注入：篡改 asset-sha256.txt 一行后门禁变红 exit≠0，日志 fault-injection.log。

## 六、残余缺陷与 UNVERIFIED

残余：头顶近景卷绒层次弱于参考图；身体下侧边缘少量碎片感；胡须坑 geometry_0 真实洞口未消除（冻结边界）；脸部与参考图差距未处理（冻结）；旧未用贴图 datablock 留在 blend。
UNVERIFIED：Cocos Creator 3.8.6 导入与实机观感、微信开发者工具、微信真机帧率/发热/包体分包、玩家好玩程度、铜铃最终档位（用户选）。
如需改脸/比例/骨骼：当前问题为脸部亲和力与参考图仍有差距；预期收益为更接近参考图可爱感；影响为需重做脸部贴图/几何并重新核验冻结与动画；不修改的限制为本轮候选上限即当前脸；独立候选方案须另行任务授权，本轮未实施。

## 七、文件清单

三档各：sheep-refine-v21-bell{70,65,60}.blend（源）、sheep-source-v21-bell*.glb、sheep-runtime-v21-bell*.blend、sheep-runtime-v21-bell*.glb、sheep-runtime-v21-bell*-opt.glb、stats-v21-bell*.json。
贴图：fur-v21-color.png、fur-v21-normal.png。脚本：build_fur_v21.py、build_runtime_v21.py、render_evidence.py、verify_frozen.py、stats_v21.py、compose_images.py、gate.sh、run_final.sh、run_renders.sh。日志：verify.log、gate.log、fault-injection.log、stats.log。图片：v21-bell65 完整集+特写+铜铃+动态、v21-bell70/60 五视角、compare-v20-v21 八组、compare-v21-bell-70-65-60、varA/varB 失败变体图。asset-sha256.txt 全清单哈希。
