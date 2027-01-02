import os,json,shutil,hashlib,csv,io
WORK=os.path.expanduser("~/workspace/yang-forest-lod-water-flow-001/work")
ROOT=os.path.expanduser("~/workspace/yang-forest-lod-water-flow-001/stage/YLJ-FOREST-LOD-WATER-FLOW-PROTOTYPE-001")
os.makedirs(ROOT,exist_ok=True)
perf=json.load(open(os.path.join(WORK,"perf.json")))
HEAD="基线 HEAD：8b43141b2144c685e4fdc0a36d66010039d9121c（任务书基线；施工时远程 HEAD 已前进至 05b8c5b059ba3dc3d177448118858194f0210207，本轮只新增独立目录，不覆盖并发提交）。"
ENV="工具：Blender 4.2.0（Linux 无头，Cycles CPU，Eevee 因缺 libEGL 不可用）、Node v24.22.1、Python3+PIL/numpy。证据等级 E0 文档/E1 离线生成/E2 自动化解析与 Blender 渲染。Creator 3.8.6 实机 E3、微信 E4、玩家 E5 均为 UNVERIFIED（本机 Linux 无 Creator，隔离工程已备好待用户 Windows 实测）。"
BOUND="边界：未改正式工程/正式场景/正式资源/冻结主角羊/玩法/路线/河道水位/机关/相机/D1；样板未集成正式工程；LOD 阈值、条带数、材质参数均为候选，未冻结。"
def w(name,text):
    open(os.path.join(ROOT,name),"w",encoding="utf-8").write(text.strip()+"\n"); print(name)
# metrics csv
rows=[["species","lod","tris","verts_glb","meshes","materials","images","bytes","tris_vs_lod0_pct","height_m"]]
glb={"oak-lod0":(1057160,15295),"oak-lod1":(706148,10129),"oak-lod2":(328788,4479),"oak-lod3":(182760,12),
     "spruce-lod0":(1153332,16322),"spruce-lod1":(775372,10764),"spruce-lod2":(376876,4808),"spruce-lod3":(184452,12)}
for sp in ("oak","spruce"):
    base=perf["lod_metrics"][f"{sp}-lod0"]["tris"]
    for lod in range(4):
        m=perf["lod_metrics"][f"{sp}-lod{lod}"]; b,v=glb[f"{sp}-lod{lod}"]
        rows.append([sp,lod,m["tris"],v,m["meshes"],3 if lod==3 else 2,2,b,round(100*(1-m["tris"]/base),1),7.31 if sp=="oak" else 7.6])
with open(os.path.join(ROOT,"FOREST-LOD-ASSET-METRICS.csv"),"w",newline="") as f: csv.writer(f).writerows(rows)
print("csv")
w("TASK-RESULT-FINAL.md",f"""
# YLJ-FOREST-LOD-WATER-FLOW-PROTOTYPE-001 任务结果
{HEAD}
{ENV}
{BOUND}
## 三项独立结论（待用户视觉裁决 + ChatGPT 独立审核，不自宣通过）
A 森林 LOD：**技术成立，视觉有条件可用（E2），E3 未验证。** 橡树 7948→4553（-42.7%）→1929（-75.7%）→6 面；冷杉 8722→5016（-42.5%）→2134（-75.5%）→6 面，均超内部目标（LOD1≥30%、LOD2≥70%）。分层抽稀+保留卡片放大保住了宽冠/锥形轮廓，LOD1/2 与 LOD0 并排差异小；LOD3 十字 Impostor 正面可辨但十字接缝、顶卡边缘、亮度偏高，只建议 52m 外远景或不用。森林样板 24 棵按距离分配后 129,286 面，全 LOD0 估算约 20 万面，省约 35%[估算]；但 48 个网格 DrawCall 估算 48，量产必须实例化或按 LOD+树种合并，否则面数省了、DrawCall 没省。
B 瀑布条带：**12 条为推荐候选，8 条层次不足，16 条收益不抵成本（E2），E3 未验证。** 3D 水幕主体保留，条带只做表面分层；8/12/16 条三角面 448/672/896，网格数即 DrawCall 增量 8/12/16。静帧差异克制（条带与水幕同色系），主要收益在流动节奏分层，须 Creator 实机看运动与透明排序。残余：水幕左右边缘偏直、顶部唇口偏平、落水池面偏平、涟漪偏图形化，离宣传片品质有明确差距。
C 小溪 Flow Map（P0）：**三项中最成立（E2），E3 未验证。** 普通 UV 是直条纹；Flow Map 后纹路随 S 弯道转向、绕石分流，数值测试 16 项全过（编码往返、弯道方向符号、绕石泡沫下游、侧速>尾流速、中心>边缘、不逆流 99.96%）。FlowMap+噪声+撞石泡沫组泡沫在石后下游漂移，静帧可辨。成本：小溪本体 2 面、1 材质、3 贴图（512），泡沫池 24 个面片。
## 交付物
报告 13 份、对比图 4 张+单图 15 张、视频 2 段（瀑布 12 条/小溪 FlowMap+泡沫，512x288 24 帧）、LOD GLB 8 件、场景 GLB、贴图 11 张、Effect 2 份、Creator 隔离工程、脚本与日志、SHA256 清单。
## 停止条件判断
不进正式集成。下一步：用户 Windows Creator 实测 E3（操作说明在 creator-project 内），ChatGPT 复审后决定保留/整改/放弃；本轮允许的一次针对性整改尚未使用。
""")
w("DECISION-AND-RECOMMENDATION.md",f"""
# 最终技术采用建议
{HEAD}
{ENV}
{BOUND}
| 技术 | 建议 | 理由 | 前提 |
|---|---|---|---|
| 森林 LOD0/1/2 | 保留，进入正式制作方案候选 | 降面 43%/76% 且轮廓保住，切换逻辑滞回测试全过 | Creator E3 实测切换跳变；量产做实例化/合并降 DrawCall |
| LOD3 Impostor | 仅 52m 外远景候选，或不用 | 十字接缝与亮度差在中景可辨 | E3 斜俯视实测；不用也不影响 LOD0-2 |
| 瀑布 12 条 | 推荐候选 | 层次与成本平衡，16 条多 4 DrawCall 静帧无可见收益 | E3 看运动节奏、透明排序、过绘制 |
| 瀑布 8/16 条 | 不推荐 | 8 条分层弱；16 条成本涨、收益不明显 | - |
| Flow Map | 保留，P0 优先进入正式方案候选 | 弯道/绕石方向数值与画面双成立，成本低 | E3 验证 Effect 编译、flowmap 线性导入、真机帧率 |
| FlowMap+噪声+泡沫 | 保留 | 泡沫下游漂移可辨，池化 24 面片成本低 | E3 看泡沫消散是否突兀 |
阈值 18/34/52m、滞回 3m、条带 12、Flow 强度 0.16 均为样板候选值，未冻结，正式参数须结合第一关相机距离与真机数据再裁决。
""")
w("PERFORMANCE-COMPARISON.md",f"""
# 性能对照
{HEAD}
{ENV}
{BOUND}
## 森林（实测解析 GLB/Blender 网格）
橡树 LOD0/1/2/3：7948/4553/1929/6 面，文件 1057160/706148/328788/182760 字节，网格 2/2/2/3，材质 2/2/2/3，贴图各 2。
冷杉：8722/5016/2134/6 面，1153332/775372/376876/184452 字节。
森林样板（24 棵，含 4 棵环境树）：LOD0 7 棵 57958 面、LOD1 14 棵 65131 面、LOD2 3 棵 6197 面，合计 129286 面；全 LOD0 估算约 20 万面[估算，按树种均值]，省约 35%。DrawCall 估算 = 网格数 48[估算]，未实例化；这是本样板最大性能短板，量产须实例化或合并。帧率：无 Creator/真机数据，UNVERIFIED，不编造。
## 瀑布
水幕主体 720 面 1 网格；条带 8/12/16 = 448/672/896 面、8/12/16 网格。12 条方案透明网格共 39（含水雾 7、泡沫 14、涟漪 5、水幕与条带 13），透明排序与过绘制须 E3 Profiler 实测，UNVERIFIED。
## 小溪
三组共用同一几何：小溪 2 面 1 网格 1 材质；贴图 streak/flowmap/foam-mask 各 512x512。普通 UV：1 次采样；FlowMap：2 次采样+双相位混合；组合组再加噪声与泡沫采样、泡沫池 24 面片。Shader 复杂度为 unlit 无光照，移动端成本低[估算]，真机帧率 UNVERIFIED。
## 场景总量
scene-base.glb 2493716 字节、19350 面、171 网格、13 材质、8 贴图（含全部条带组，运行时只显示一组）。Creator 工程总量约 7.7MB（含 8 件 LOD GLB 与贴图），样板包非正式包体口径。
""")
w("FOREST-LOD-IMPLEMENTATION.md",f"""
# 森林 LOD 实现说明
{HEAD}
{ENV}
{BOUND}
## 资产来源
复用 YLJ-TREEJS-GRASS-VISUAL-PROTOTYPE-002 的 oak-final/spruce-final（painterly 精修版），未重做七画风。橡树高约 7.31m、冠宽约 10.57m；冷杉高约 7.6m。
## LOD 制作（scripts/build_lod.py，Blender 4.2）
LOD0 原模型。LOD1/2：叶卡按高度五分位 x 方位八分层抽稀（保留 55%/22%，种子固定），保留卡片绕自身中心放大 1.16/1.42 倍填缝；树干 Decimate Collapse 0.65/0.32。分层抽稀避免局部空洞，放大避免冠体塌陷，代价是 LOD2 包围盒略涨（橡树宽 8.25→8.76m，GLB 口径）。
LOD3：LOD0 正面+顶面正交烘焙精灵（256px），2 张十字竖卡+1 张水平冠顶卡，共 6 面。首版精灵因冠宽>树高被裁切、顶卡过宽横线穿帮，已修正（scripts/fix_impostor.py）。
## 切换逻辑（Creator 脚本 pickLod）
阈值 18/34/52m，滞回 ±3m：远离越过阈值+3 才降级，靠近低于阈值-3 才升级。Node 镜像测试 6 项全过：接近/远离单调、临界抖动零切换、跨带只切一次、传送多级跳变（logs/lod-logic-test.log）。Creator 中 T 键自动推镜演示，日志输出各 LOD 数量变化。
## 已知缺陷
树冠团块分离、暗面偏黑为源资产继承问题（上一轮结论：只能作候选/远景，正式主角区树走专业/AI 资产）；LOD3 接缝与亮度差；未实例化 DrawCall 高；切换跳变程度须 E3 实机看，离线连续截图（sheet-lod-switch.png）只证明轮廓连续，不证明运动中无跳变。
""")
w("FOREST-LOD-COMPARISON.md",f"""
# 森林 LOD 对照
{HEAD}
{ENV}
对照图：images/sheet-forest-lod.png（橡树排/冷杉排/森林全景/近景）、images/sheet-lod-switch.png（34m LOD3→27m LOD2→20m LOD1→13m LOD0 同机位方向连续截图）。
| 树种 | LOD0 | LOD1 | LOD2 | LOD3 |
|---|---|---|---|---|
| 橡树面数 | 7948 | 4553 (-42.7%) | 1929 (-75.7%) | 6 |
| 冷杉面数 | 8722 | 5016 (-42.5%) | 2134 (-75.5%) | 6 |
| 轮廓 | 基准 | 与 LOD0 几乎无差 | 宽冠/锥形仍辨，叶卡变大 | 正面可辨，侧面十字接缝 |
| 推荐距离[候选] | <18m | 18-34m | 34-52m | >52m 或不用 |
远景森林全景中 LOD 混合不跳戏，疏密层次成立；重复感存在（同两种树复制），量产需多种子变体。近景叶卡碎片感明显，不适合主角区近景特写。
""")
w("WATERFALL-STRIPES-IMPLEMENTATION.md",f"""
# 瀑布分层条带实现说明
{HEAD}
{ENV}
{BOUND}
## 结构
3D 水幕主体：弯曲片网格（20x18 段，720 面），顶部唇口、腹部外 bulge、底部入池，UV 竖向条纹贴图滚动。条带：8/12/16 条窄带贴合水幕表面外偏 0.07-0.18m，宽窄随机（种子固定）、三档速度/透明度材质、各自 UV 相位偏移，避免机械平行。落水区：水雾 7 张软边面片、泡沫 14 片、涟漪 5 环、飞溅 26 小体、池面与沙 rim、池边岩石。
首版中央岩石挡住水幕、水幕过曝，已整改：悬崖改两侧+后墙布局，水幕/条带贴图颜色压深，水雾降亮，相机拉远。
## Creator 实现
waterfall-stripe.effect（unlit 透明）：双层条纹采样不同速度滚动，顶/底 alpha 淡入淡出防硬切；脚本按条带给不同速度参数，5/6/7/8 键切换 0/8/12/16 组。透明排序：depthWrite 关、depthTest 开，排序错误须 E3 实测。
## 已知缺陷
水幕左右边缘偏直、顶部唇口偏平、池面偏平且颜色偏艳、涟漪偏图形同心圆、岩石低模棱面。条带静帧收益克制，主要价值在运动分层，视频 video/waterfall-stripes12.mp4 可看节奏（离线渲染，非 Creator 证据）。
""")
w("WATERFALL-STRIPES-COMPARISON.md",f"""
# 瀑布条带对照（同机位同光照）
{HEAD}
{ENV}
对照图 images/sheet-waterfall-stripes.png。
| 方案 | 条带面数 | 网格/DrawCall 增量 | 视觉 |
|---|---|---|---|
| 基线（仅水幕） | 0 | 0 | 条纹均匀，缺局部节奏 |
| 8 条 | 448 | +8 | 分层初现，宽带感仍在 |
| 12 条 | 672 | +12 | 宽窄/速度层次最均衡，推荐 |
| 16 条 | 896 | +16 | 与 12 条静帧几乎无差，成本更高 |
无黑缝（条带软边 alpha+同色系），无白色塑料布感（颜色压深后），过曝已消除。透明过绘制与排序 UNVERIFIED 待 E3。
""")
w("FLOW-MAP-IMPLEMENTATION.md",f"""
# 小溪 Flow Map 实现说明
{HEAD}
{ENV}
{BOUND}
## 数据规范
creek-flowmap.png 512x512：R/G 编码 UV 空间单位流向 dir*0.5+0.5，B=流速 0..1，A=河道遮罩。导入必须线性/Non-Color、关 sRGB，否则方向被伽马扭曲。零向量编码 (128,128) 解码约 0，零速区无异常（数值测试覆盖）。
生成（scripts/make_flowmap.py，程序生成，参数在 textures/creek-flowmap.json）：河道中心线 cx(v)=0.5+0.20*sin(2π*1.15v+0.4)，半宽 0.16 UV（世界 10x28m 平面）；流向=中心线切线+向中心线回拉；石头 3 块用势流式偏转（消径向内分量、侧速提升、尾流减速+泡沫遮罩）；流速中心快、边缘慢。
## 材质（Blender 节点与 Cocos Effect 同算法）
双相位 FlowMap：phase=fract(t*(0.25+speed*0.55))，两相位错开 0.5 分别偏移条纹贴图采样，按 |phase-0.5|*2 混合，消除脉动跳变。组合组加噪声扰动 UV 与撞石泡沫（泡沫遮罩 x 噪声阈值），另有 24 片泡沫池沿中心线漂移、放大、消散后在石后重生（Creator 脚本；Blender 视频同逻辑）。
## 数值验证（scripts/test_flowmap.py，16 项全过）
编码往返误差 ≤1/255；弯道四处流向横向符号与中心线斜率一致；三块石头泡沫下游>上游、侧速>尾流速；中心速>边缘速；河道每行连续；不逆流占比 99.96%，强下游（wz>0.55）97.68%，其余为绕石/近岸侧向流。
## 边界
只做视觉水流：无河道物理、水位、推力、机关状态、玩家移动影响。
""")
w("FLOW-MAP-COMPARISON.md",f"""
# 小溪三组对照（同机位同光照）
{HEAD}
{ENV}
对照图 images/sheet-creek-modes.png，视频 video/creek-flow-foam.mp4。
| 方案 | 弯道 | 绕石 | 泡沫 | 成本 |
|---|---|---|---|---|
| 普通 UV 滚动 | 直条纹穿弯道，方向错误 | 条纹直穿石头 | 无 | 1 采样 |
| Flow Map | 纹路随弯转向 | 石边纹路弯曲分流 | 无 | 2 采样+混合 |
| FlowMap+噪声+泡沫 | 同上+自然扰动 | 同上 | 石后下游漂移消散 | +噪声/泡沫采样+24 面片池 |
结论：Flow Map 是本任务 P0 且成立；普通 UV 只作基线对照，不建议正式使用。残余：泡沫片偏实偏平、河道边缘沙 rim 在 Blender 版不明显（Creator Effect 有 rim）、水色偏艳，须结合正式场景色调再调。
""")
w("TEST-MATRIX.md",f"""
# 测试矩阵
{HEAD}
{ENV}
| # | 对象 | 方法 | 结果 | 证据 |
|---|---|---|---|---|
| A1 | 橡树 LOD1/2 降面 | GLB 解析 | -42.7%/-75.7% 达标 | FOREST-LOD-ASSET-METRICS.csv |
| A2 | 冷杉 LOD1/2 降面 | GLB 解析 | -42.5%/-75.5% 达标 | 同上 |
| A3 | LOD 轮廓 | 同排并排渲染 | LOD1/2 保轮廓，LOD3 接缝 | sheet-forest-lod.png |
| A4 | LOD 切换逻辑 | Node 镜像测试 6 项 | 全过（滞回防抖） | logs/lod-logic-test.log |
| A5 | LOD 连续距离 | 34/27/20/13m 连续截图 | 轮廓连续 | sheet-lod-switch.png |
| A6 | 森林混合 | 全景/近景渲染 | 疏密成立，重复感存在 | forest-wide/near.png |
| B1 | 瀑布基线/8/12/16 | 同机位渲染 | 12 条推荐 | sheet-waterfall-stripes.png |
| B2 | 落水区 | 近景渲染 | 水雾/泡沫/涟漪/飞溅齐，池面偏平 | falls-close.png |
| B3 | 条带成本 | 网格统计 | 448/672/896 面 | PERFORMANCE-COMPARISON.md |
| C1 | FlowMap 编码 | 数值测试 | 往返误差≤1/255 | logs/flowmap-test.log |
| C2 | 弯道/绕石/流速 | 数值测试 16 项 | 全过 | 同上 |
| C3 | 三组对照 | 同机位渲染 | FlowMap 方向成立 | sheet-creek-modes.png |
| C4 | 泡沫漂移 | 视频 24 帧 | 下游漂移放大 | creek-flow-foam.mp4 |
| D1 | 组合场景 | 全景渲染 | 三样板同场无冲突（离线） | combined-wide.png |
| D2 | Creator E3 | 隔离工程备好 | UNVERIFIED 待用户 Windows 实测 | creator-project/ |
| D3 | 微信/真机 E4/E5 | - | UNVERIFIED | - |
失败记录：首版森林机位被树堵、Impostor 精灵裁切、顶卡横线、瀑布中央岩石遮挡+过曝，均已整改并保留在 VISUAL-SELF-CRITIQUE.md，未删除。
""")
w("VISUAL-SELF-CRITIQUE.md",f"""
# 视觉自评（阿九独立自评，最终审美归用户）
{HEAD}
{ENV}
对照宣传片方向：明亮通透温暖、蓝天春绿清水、植被层次、童话冒险感。
## 森林
成立：LOD1/2 轮廓保持超出预期，森林全景疏密与远近层次可读，斜俯视下不像绿色球体阵列。
不成立：树冠团块分离、暗面偏黑、叶卡碎片感是源资产硬伤，近景不精致；草地艳绿偏荧光，与树冠暗绿对比过硬；同两种树重复感明显。离宣传片品质有明确差距，LOD 技术成立不等于树木美术成立。
## 瀑布
成立：水幕体积与落点衔接可读，无黑缝、无塑料布白，12 条分层克制。
不成立：水幕边缘直、唇口平，像挂帘多于自然跌水；池面平、涟漪图形化；岩石低模棱面、颜色偏灰白。整体是合格技术样板，不是宣传级瀑布。
## 小溪
成立：S 弯道、绕石、泡沫下游三件事一眼可辨，是三项里画面说服力最强的。
不成立：水色偏艳、泡沫片偏实、岸边缺草石过渡细节，地面平坦无高差。
## 过程自查
本轮三次机位/资产翻车（森林堵机位、Impostor 裁切、瀑布遮挡过曝）都是我先渲后查发现并整改的，说明交付前逐图亲验仍是必需，不能靠数据门禁。技能实际使用见账本；未调用其他 AI 审图（用户未点名），不冒充外部复审。
""")
w("SKILL-LEARNING-APPLICATION-LEDGER.md",f"""
# 技能与学习应用账本
{HEAD}
{ENV}
施工前已读：CURRENT-STATUS.md、AGENTS.md、审查整改纪律、技能与学习调用清单、15 号美术总纲、forest-sea-video 记录、tree002 六份报告（按基线取回，清单 preflight/MANIFEST.json 随全包）。
| 技能 | 路径 | 实际使用 | 产出 |
|---|---|---|---|
| superpowers-using-superpowers | ~/workspace/custom-skills/superpowers-using-superpowers/SKILL.md | 入口查表选技能 | 本账本 |
| cocos-creator | ~/workspace/custom-skills/cocos-creator/SKILL.md | 3.8.6 工程结构、Effect 语法口径 | creator-project、2 份 Effect |
| cocos-creator-mobile-game | ~/workspace/custom-skills/cocos-creator-mobile-game/SKILL.md | 窄改动、不手写场景序列化（复用已验证模板） | 运行时脚本组装 |
| yang-wechat-performance | ~/workspace/custom-skills/yang-wechat-performance/SKILL.md | 预算先行、估算标注、DrawCall 优先 | PERFORMANCE-COMPARISON.md |
| game-visuals | ~/workspace/custom-skills/game-visuals/SKILL.md | 同机位对照、玩家可见差异判断 | 三组对照图 |
| ai-visual-director | ~/workspace/custom-skills/ai-visual-director/SKILL.md | 已打开核查：为视频/故事板路由，与本任务不匹配，未强行使用 | 如实记录 |
| yang-blender-asset-optimization | ~/workspace/custom-skills/yang-blender-asset-optimization/SKILL.md | LOD 预算、审计、隔离候选 | LOD 资产与指标 |
| yang-blender-export-cocos | ~/workspace/custom-skills/yang-blender-export-cocos/SKILL.md | GLB 导出参数、解析对账 | 8 件 LOD GLB+scene-base |
| shader-gen | ~/workspace/custom-skills/shader-gen/SKILL.md | 已打开核查：为 WebGL 视频特效生成器，非 Cocos 技能，未冒充使用；Effect 按 Cocos 官方 unlit 结构手写 | 2 份 Effect |
| code-quality-gate | ~/workspace/custom-skills/code-quality-gate/SKILL.md | 验收先行、红绿测试（FlowMap/LOD 逻辑） | 两份测试日志 |
| superpowers-verification-before-completion | ~/workspace/custom-skills/superpowers-verification-before-completion/SKILL.md | 宣称前跑门禁与取回核对 | gate 日志 |
学习应用：宅男下凡森林配方+距离 LOD（本轮 A）、瀑布分条带（B，16 条经对照降为 12 条推荐，未机械照搬）、小溪 Flow Map（C）；tree002 结论（painterly 候选/远景、烘焙丢包裹光）直接约束本轮结论口径。外部 AI：未调用（用户未点名）。
""")
print("reports done")
