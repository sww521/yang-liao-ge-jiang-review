import os, json, hashlib, glob
from glbstats import stats
ROOT=os.path.expanduser('~/workspace/yang-treejs-grass-002/stage/reports/YLJ-TREEJS-GRASS-VISUAL-PROTOTYPE-002')
def W(name,text):
    open(os.path.join(ROOT,name),'w').write(text.strip()+'\n'); print(name,len(text))
glbs={}
for p in sorted(glob.glob(os.path.join(ROOT,'glb','*.glb'))+glob.glob(os.path.join(ROOT,'grass','*.glb'))):
    s=stats(p); glbs[s['file']]=s
json.dump(glbs,open(os.path.join(ROOT,'ASSET-STATS.json'),'w'),indent=2,ensure_ascii=False)
def row(f):
    s=glbs.get(f)
    if not s: return f'| {f} | 缺失 | | | | |'
    return f"| {f} | {s['bytes']} | {s['tris']} | {s['verts']} | {s['materials']} | {s['images']} | {'×'.join(str(x) for x in s['size'])} |"
HDR='| 文件 | 字节 | 三角面 | 顶点 | 材质 | 贴图 | 包围盒尺寸(m,未缩放) |\n|---|---|---|---|---|---|---|'
common="""基线 HEAD：28d8d094a96bbb85926938d2ebbddb2c8c49972a（任务书基线；施工时远程 HEAD 已前进至 f6ba65e8565c67debb0837cdf7b447d8bfd40caf，本轮只新增独立目录，不覆盖并发提交）。
工具版本：@casmo/tree.js 1.1.0（npm）、three 0.187、Node v24.22.1、Blender 4.2.0（Linux 无头，Cycles CPU）。
证据等级：E0 文档 / E1 离线生成 / E2 自动化解析与 Blender 渲染。Creator 3.8.6 实机 E3、微信 E4、玩家 E5 均为 UNVERIFIED（本机 Linux 无 Creator）。
边界：未改正式工程/正式场景/主角羊/路线机关相机玩法；未购买、未付费。"""
W('TASK-RESULT-FINAL.md',f"""# YLJ-TREEJS-GRASS-VISUAL-PROTOTYPE-002 任务结果
{common}
## 三个问题结论（待用户视觉裁决 + ChatGPT 独立审核，不自宣通过）
1. tree.js 能否做出明亮童话岛树：**有条件能，但不是开箱即用。** 七画风中 painterly 最接近斜俯视童话感；stylized 是光滑球簇、low-poly 是棱面球簇、realistic 碎叶暗沉、enchanted 青色发光不合白天岛、stylized-painterly 弯曲蛇干+暗冠、whimsical 在 Node 导出失败。painterly 实时预览（编辑器，带 spray 贴图+包裹光）明亮圆润；但 Node 烘焙 GLB 丢失贴图与包裹光，直接用是暗色碎三角片，必须 Blender 补贴图、提亮顶点色后才接近。精修后橡树/冷杉剪影可辨、主枝关系合理，但树冠仍有团块分离、裸枝外露、近景碎片感，离宣传片品质有明确差距。
2. 烘焙进 Cocos + 风动：**静态资产路线可行（E2），风动数据可映射但 Creator 实机未验证。** 原始 painterly GLB 带 _PAINT/_MASS_NORMAL 自定义属性，Blender 4.2 导入直接报错，必须先剥离/映射。风动 _WIND 等已映射到 TEXCOORD_1/2 并写了独立 Effect 草案（含 shadow-caster 同位移），但未在 Creator 3.8.6 编译运行，E3 UNVERIFIED，不得宣称风动成功。
3. 手绘草地图集：**样板成立（E2），值得继续。** 一张 1024 图集含短/中/长草、小花、叶片、两种组合、 clover、fern、地面块；258 簇合并为单网格单材质（260 次候选尝试，2 次避让参照物跳过；516 四边形面=1032 三角面，2064 顶点）。是否降 DrawCall 必须 Creator Profiler 实测，本报告不把共用图集等同于 DrawCall 下降。
## 关键实测
{HDR}
{row('oak-painterly.glb')}
{row('oak-refined-l32-wind.glb')}
{row('oak-final.glb')}
{row('spruce-final.glb')}
{row('grass-meadow.glb')}
{row('meadow-combined.glb')}
## 停止条件判断
- tree.js 不建议作为主要树木生产路线直接量产；保留程序化枝干+定义/种子工作流作候选生成，正式树仍需专业/AI 资产+精修。是否继续由 ChatGPT 裁决、用户批准。
- 草地图集建议进入下一阶段 Creator 实测（DrawCall/overdraw/真机帧率），未通过前不进正式场景。
""")
W('TREEJS-SEVEN-STYLES-COMPARISON.md',f"""# 七画风对比（同橡树 oak、同 Seed 7、同 season 0.35、同机位/光照/曝光/背景，Blender Cycles）
{common}
图：images/sheet-seven-styles.png；单图 images/style-*.png。白色方块为 1.15m 羊高参照，树统一缩放到 6m 高渲染。
{HDR}
{row('oak-low-poly.glb')}
{row('oak-stylized.glb')}
{row('oak-realistic.glb')}
{row('oak-painterly.glb')}
{row('oak-enchanted.glb')}
{row('oak-stylized-painterly.glb')}
| oak-whimsical.glb | 导出失败 | - | - | - | - | - |
## 逐画风判断
- low-poly：棱面团块，球簇感明确，塑料感；面数最低（5468）但品质不合精致童话岛。
- stylized：光滑圆球簇，最像此前被判必须先改的树冠；颜色明亮但形态不合格。
- realistic：碎叶片、暗沉、写实向，与童话卡通冲突。
- painterly：叶团分层、主干主枝可读、斜俯视最有希望；但烘焙无贴图时暗色碎三角片（见 LIVE-VS-BAKED）。
- whimsical：Node exportBakedPlant 失败 ReferenceError: document is not defined（GLTFExporter processImage 需要 canvas，logs/generate.log）；替代验证 bakePlant 几何成功 wood 4537 verts / leaves 4032 / fruit 630（logs/whimsical-alt.log），贴图导出需浏览器环境。未省略，保留日志。
- enchanted：青色发光叶+深紫干，夜景幻想风，白天岛禁用。
- stylized-painterly：蛇形弯干+暗冠，剪影怪异，不合。
结论：只 painterly 进入精修；其余停止投入。
""")
W('TREE-SPECIES-SEED-TEST.md',f"""# 树种与 Seed 测试（painterly，seed 3/7/11；另 stylized seed7 对照）
{common}
图：images/sheet-species-seeds.png。定义：definitions/*-painterly-original.plant.json、*-stylized-original.plant.json（完整参数可复现）。
{HDR}
{row('oak-painterly-seed3.glb')}
{row('oak-painterly-seed7.glb')}
{row('oak-painterly-seed11.glb')}
{row('birch-painterly-seed3.glb')}
{row('birch-painterly-seed7.glb')}
{row('birch-painterly-seed11.glb')}
{row('spruce-painterly-seed3.glb')}
{row('spruce-painterly-seed7.glb')}
{row('spruce-painterly-seed11.glb')}
## 判断
- 橡树：宽冠、粗干、根盘，辨识度最高；seed11 主枝外露最明显，seed7 冠形最完整，选 seed7 精修。
- 桦树：白细干+疏冠，轻盈但冠小、游戏距离存在感弱，作远景/点缀候选，未进精修。
- 冷杉：竖向锥形剪影明确，与橡树形成家族对比，选 seed7 精修；冠色偏暗需提亮。
- 同树种不同 Seed 形态差异真实存在（冠形/枝向），种子可复现（同定义同种子同结果，oak-painterly 与 oak-painterly-seed7 字节一致）。
""")
W('TREE-EDITOR-REFINEMENT-REPORT.md',f"""# Tree Editor 精修报告
{common}
## 在线编辑器实测（真实使用，非模拟）
- 地址 https://casmo.github.io/tree.js/editor/ 跳转 mathieuderuiter.nl/tree.js/editor/，预览可渲染，未登录未付费。
- 切换 Oak + Painterly + Seed 7。
- 实际调整：Trunk length 4.7→3.9、radius 0.56→0.72；Level1 Angle 70→58、Bend 0.22→0.32；Crown height 8.2→7.0、radius 6.38→5.6；Leaf size 0.8866→1.05。
- Sculpt：Move 拖粗枝未登记；Cut 点击冠下细枝成功，sculpts=[{{action:cut,seed:7,path:0.0.2.1}}]。
- Export JSON 成功下载 oak.plant.json（8238 字节），存 definitions/oak-editor-refined.plant.json。
- 预览描述：短粗深棕干、主枝外展、冠饱满圆润团块、顶部黄绿中部中绿冠下深绿，边缘手绘喷洒纹理。
## 版本偏差（重要）
在线编辑器定义含 tree.crownOutline，npm @casmo/tree.js 1.1.0 parseDefinition 拒绝（not a known field）；且编辑器默认参数与 npm 不同（trunk 4.7 vs 4.2、branch count 11 vs 5）。剥离 crownOutline 后可烘焙（definitions/oak-editor-refined-npm110.plant.json，glb/oak-editor-refined-wind.glb 36,159 面、尺寸 14.3×11.4×14.7m），但失去冠轮廓约束且过重，不作最终候选。结论：编辑器适合调形看预览，导出定义与 npm 1.1.0 不能无损互通，工作流须锁定版本。
## 本地参数精修（两候选，定义可复现）
- 橡树 definitions/oak-refined-l32.plant.json：干长 4.2→3.4、半径 0.55→0.62、bend 0.22→0.12；一级枝 angle 60→66、length 0.85→0.95；叶 count 68→32、size 0.858→0.95（减面）；果 count→0；叶色改亮春绿；sculpt leaves coverage。
- 冷杉 definitions/spruce-refined.plant.json：干缩短加粗、bend→0.05、一级枝 angle→78、叶 count×1.25 size×0.88、果→0、叶色提亮。
- 原始定义与精修定义均在 definitions/，参数差异即上表，不只改灯光曝光掩盖形态。
""")
W('TREEJS-LIVE-VS-BAKED-COMPARISON.md',f"""# 实时 vs 烘焙 vs Blender 精修
{common}
## 四阶段
1. tree.js 实时（编辑器 WebGPU 预览）：painterly 包裹光+冠渐变+spray 贴图，明亮圆润，手绘感成立。
2. 导出 GLB（Node exportBakedPlant）：**贴图丢失**（images=0，材质无 baseColorTexture）。原因：Node 无 DOM，纹理不加载（包内 textures 类型说明明示 Outside a browser texture is created without an image）。结果叶卡成暗色碎三角片，images/sheet-seven-styles.png painterly 即此状态。官方 Guide 亦明示 Painterly 烘焙是近似：标准 glTF 带不了包裹光与随光移动的冠渐变，靠 COLOR_0 烘渐变+_PAINT/_MASS_NORMAL 自定义属性重建。
3. Blender 导入原始 GLB：**失败**。_PAINT vec4 与其它属性维度不一致，Blender 4.2 glTF 导入 ValueError（logs/blender-render.log 首轮）。剥离自定义属性后可导入（glb/stripped/）。
4. Blender 精修后：补回包内 spray/bark 贴图（提亮版 grass/bright-spray-*.png）、顶点色提亮、alpha clip、缩放定高、原点贴地，导出 oak-final/spruce-final。画面接近实时方向但仍暗于实时、冠团分离与裸枝仍在（images/oak-final-*.png）。
## 差异解释
实时好看的一半来自运行时着色（包裹光、渐变、spray alpha）；烘焙只剩几何+顶点色。Cocos 标准材质同样带不了包裹光，除非自定义 Effect 重建（见风动报告的 painted 重建说明）。不得用编辑器预览图冒充烘焙资产品质。
""")
W('BLENDER-REFINEMENT-REPORT.md',f"""# Blender 精修报告（两候选）
{common}
图：images/sheet-oak-candidate-angles.png、sheet-spruce-candidate-angles.png（精修前）；images/oak-final-{{front,side,threequarter,game,far,close}}.png、spruce-final-*.png（精修后）。源文件 blender/oak-final.blend、spruce-final.blend、grass-meadow.blend。
## 精修动作
- 剥离 _PAINT/_MASS_NORMAL/_WIND* 自定义属性，风动映射 TEXCOORD_1/2（scripts/glbtools.py）。
- 定高：橡树 5.2m、冷杉 6.0m；原点贴地、冠心对齐；1.15m 白方块作羊高参照。
- 补贴图：橡树 spray-lobed+bark-furrowed，冷杉 spray-needle+bark-fibrous；spray 提亮（gamma 0.42）存 grass/bright-*.png；叶材质 alpha clip 0.42、双面。
- 顶点色提亮（pow 0.60 ×1.38 截断），粗糙度 0.95、金属度 0。
- 叶量扫掠：橡树 leaves 24/32/40 对比（images/sheet-refined-sweep.png），选 32 平衡密度与面数。
{HDR}
{row('oak-final.glb')}
{row('spruce-final.glb')}
## 检查结论
- 干枝连接：主枝与干连接无裂缝，根盘贴地；但冠下裸细枝外露（橡树左上、冷杉下部）。
- 剪影：橡树宽冠、冷杉锥形，辨识度成立；橡树冠呈三团分离，中间有洞。
- 叶簇：补贴图后碎片感减轻，近景仍见三角卡边缘与暗面；远景/游戏镜头可读。
- 材质色彩：提亮后仍偏暗绿，暗部接近死黑，需 Cocos 侧包裹光/半兰伯特或继续提亮顶点色。
- 面数：橡树 7,948、冷杉 8,722（Blender 导出合并双面卡后），单棵可接受，多棵须实例化/合批，包体各约 1.1MB 偏大（贴图+顶点数据），正式用须压缩贴图与减顶点属性。
- GLB 完整性：2 材质、2 贴图嵌入、TEXCOORD_0/1/2+COLOR_0 齐全，独立解析通过（ASSET-STATS.json）。
""")
W('COCOS-WIND-SHADER-FEASIBILITY.md',f"""# Cocos 风动可行性
{common}
## 数据实测
exportBakedPlant windAttributes:true 后每网格带 _WIND(vec3)/_WIND_ORIGIN(vec3)/_WIND_RANDOM(float)/_WIND_PHASE(vec3)（glb/oak-refined-l32-wind.glb 解析确认）。Cocos 不会自动读取 glTF 自定义属性（官方 Guide 对 Unity/Godot/Unreal/Blender 均要求自定义导入/通道映射，Cocos 同理）。
## 映射方案（已落地到最终 GLB）
- TEXCOORD_1 = (_WIND.y 分枝摆动, _WIND.z 叶颤动)
- TEXCOORD_2 = (_WIND.x 主干摆动, _WIND_RANDOM 相位)
- _WIND_ORIGIN/_WIND_PHASE 未保留：颤动改为绕顶点小幅位移、相位改世界坐标哈希，多棵树相位不同（creator/tree-wind.effect）。
- 最终 GLB 解析确认 TEXCOORD_1/2 存在（oak-final/spruce-final）。
## Effect 草案
creator/tree-wind.effect：legacy 自定义 Effect，顶点位移=主干/分枝正弦摆+叶高频颤，alpha clip 0.42，半兰伯特式漫反射；shadow-caster pass 复用同一顶点程序，保证主渲染与阴影位移一致（Cocos 官方 Surface Shader 指南：shadow-caster phase 决定阴影图绘制 pass，无此 pass 则不投阴影）。
## 未验证（E3 UNVERIFIED）
- Effect 未在 Creator 3.8.6 编译；legacy include 路径、a_uv1/a_uv2 属性名、cc_time/cc_matWorld 宏须实机核对。
- TEXCOORD_2 在 Cocos 网格导入后是否保留未知；若只保留 uv0/uv1，降级方案：主干摆动改用高度权重（position.y/树高），uv1 只带分枝+颤动。
- 多棵相位、阴影一致性、DrawCall 与帧率均未实测。
- 静态 GLB 独立候选保留（oak-final/spruce-final 不挂风动材质即可静态用），风动失败不影响静态路线。
结论：数据通路可行、代码草案已备，成功与否以 Creator 实机为准，本轮不宣称风动成功。
""")
W('GRASS-TEXTURE-ATLAS-REPORT.md',f"""# 手绘草地图集样板
{common}
图：images/grass-atlas.png（图集）、grass-atlas-uv-zones.png（UV 分区标注）、grass-single-clumps.png（单簇）、grass-meadow-game.png（斜俯视游戏镜头）、grass-meadow-close.png（近景）。
## 图集（grass/grass-atlas.png，1024×1024，104KB）
12 区：grass_short/medium/long、grass_short2/medium2、flowers（白/黄/浅粉，无信号红）、leaves、combo_a、combo_b、clover、fern、ground_patch。手绘渐变：叶基深绿→叶尖黄绿，统一色板；UV 区表 grass/grass-atlas-zones.json，区与区留白防串色。底行 1/4 为预留区（浪费，如实记录，正式版应重排为 1024×768 或补变体）。
## 场景
- 草簇十字双卡（2 面/簇），260 次候选尝试随机散布（种子 42），2 次避让参照物跳过，实际 258 簇，合并单网格单材质：grass/grass-meadow.glb。
- 地面圆盘 UV 映射 ground_patch 区，与草簇同图集同贴图（材质不同：地面不透明、草 alpha clip）。
{HDR}
{row('grass-meadow.glb')}
{row('meadow-combined.glb')}
## 性能口径（不夸大）
共用图集只证明贴图一张、材质两种；DrawCall 取决于 Cocos 合批/实例化与材质数，overdraw 取决于透明卡覆盖面积，均须 Creator Profiler + 真机实测（E3/E4 UNVERIFIED）。十字卡在斜俯视下纸片感可控，正侧面近景仍见卡边；重复感靠 11 种区+随机旋转缩放缓解，仍有可辨重复。
## 判断
手绘渐变+共用图集方法在 Cocos 路线成立，画面柔软鲜活、与地面融合好于纯色地面；建议进入 Creator 实测阶段，未实测前不进正式场景。
""")
W('VISUAL-SELF-CRITIQUE.md',f"""# 视觉自我审查
{common}
对照：宣传片明亮通透温暖、蓝天春绿清水、植被层次；红色只给弹簧/终点（本样板无红花果）。
## 逐项
- 球簇感：stylized/low-poly 严重；painterly 精修后减轻但冠仍三团分离。
- 碎叶片感：realistic 与无贴图 painterly 严重；补 spray 后近景仍有三角卡边。
- 冠体积层次：橡树有大团块但缺中小过渡，洞口露裸枝；冷杉层次较好。
- 枝生长方向：主枝外展上扬合理，细枝方向偶有逆向外露。
- 剪影辨识：橡树宽冠/冷杉锥形/桦树白干，三者可分。
- 草地柔软鲜活：图集草簇成立，地面融合好；草叶偏直偏尖，手绘感可再柔。
- 塑料/纸片/重复：树冠暗面偏硬、草卡侧面纸片、草簇重复可辨。
- 焦点秩序：树冠暗绿不抢羊（白方块参照），草饱和克制；但树太暗会显脏，需提亮。
## 自我结论
本轮作品离宣传片品质有明确差距：形态靠程序化团块、色彩靠后期提亮、细节靠卡片。按硬性原则以作品鉴定：tree.js 精修树只能作候选/远景，正式主角区树木应走专业/AI 资产流程；草地图集是本轮最成立的产出。最终视觉由用户裁决。
""")
W('SKILL-LEARNING-APPLICATION-LEDGER.md',f"""# 技能与学习应用账本
{common}
| 技能/资料 | 实际路径 | 读了什么 | 用在哪 | 产物 |
|---|---|---|---|---|
| yang-blender-vegetation | ~/workspace/custom-skills/yang-blender-vegetation/SKILL.md | 焦点秩序、card 成本、图集合并、红色禁区 | 草图集单材质、避信号红、散布避让 | grass-atlas、meadow |
| yang-blender-qa-render-check | ~/workspace/custom-skills/yang-blender-qa-render-check/SKILL.md | 同机位对照、证据分级、游戏距离 | 七画风/树种/候选同条件渲染 | sheet-*.png |
| yang-blender-uv-texture | ~/workspace/custom-skills/yang-blender-uv-texture/SKILL.md | 图集边距、alpha、顶点色 | UV 分区、spray alpha clip | zones.json |
| yang-blender-export-cocos | ~/workspace/custom-skills/yang-blender-export-cocos/SKILL.md | GLB 解析对账、Y-up、贴图嵌入 | 最终 GLB 独立解析 | ASSET-STATS.json |
| yang-blender-asset-optimization | ~/workspace/custom-skills/yang-blender-asset-optimization/SKILL.md | 面数/材质/包体账、DrawCall 估算口径 | 叶量扫掠选 32、不夸大 DrawCall | sweep 图 |
| game-visuals | ~/workspace/custom-skills/game-visuals/SKILL.md | 先定玩家注意点、同条件验证 | 亮度/焦点判断 | 自我审查 |
| ai-visual-director | ~/workspace/custom-skills/ai-visual-director/SKILL.md | 场景一致性路由 | 只借一致性检查，未走视频链（不适用） | 本账本说明 |
| 技能与学习调用清单 | 仓库 reports/技能与学习调用清单.md | 第六节抖音植被借鉴、风场 UV 权重、接触 AO | 风动 uv 映射、草图集 | effect、atlas |
| 15 号总纲 | 仓库 reports/design-bible-v1.1/15_*.md | 3D 主体+2D 辅助、植被混合 | 树 3D+草卡混合 | 样板结构 |
| Casmo/tree.js Guide | github Casmo/tree.js docs/guide.md | Styles/Species/Definitions/Wind/Baked/Editor 全节 | 生成、烘焙、风动属性、编辑器 | 全部 GLB/定义 |
| Cocos 官方文档 | docs.cocos.com Surface Shader/Custom Effect | shadow-caster phase、第二 UV | 风动 Effect 双 pass | tree-wind.effect |
未使用：魔搭/腾讯云/Kaggle（本机足够）、19 视觉模型（本轮是工具验证非生成资产）、Gemini（用户本轮未点名，按规矩不用）。
""")
print('reports done')
