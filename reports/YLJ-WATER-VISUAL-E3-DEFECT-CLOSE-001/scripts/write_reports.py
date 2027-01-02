import os
ROOT=os.path.expanduser("~/workspace/yang-water-visual-prototype-001/stage/reports/YLJ-WATER-VISUAL-PROTOTYPE-001")
def w(name,text):
    open(os.path.join(ROOT,name),"w",encoding="utf-8").write(text.strip()+"\n")
    print(name,len(text))
COMMON="基线 HEAD daf638855e6f45f9fa83e4cc3e0fc2e7830de269（施工前远程核对为当前 HEAD）；隔离目录 reports/YLJ-WATER-VISUAL-PROTOTYPE-001/；正式工程/正式资源/冻结羊/玩法水位物理零修改。证据等级：Blender 离线渲染 E2、Creator 工程静态/类型检查 E2、Creator E3 待用户 Windows 实测 UNVERIFIED、微信 E4/E5 UNVERIFIED。执行者不自宣通过，用户审美裁决、ChatGPT 独立复审。"

w("CAUSTICS-PROTOTYPE-REPORT.md",f"""
# 焦散光斑样板报告
{COMMON}
## 做法
自制可平铺焦散贴图 textures/caustics.png（512，程序生成 Voronoi 边缘、周期平铺、种子固定可复现）。Blender 中双层叠加（repeat 3 与 1.7、不同滚动方向、alpha 0.15/0.11）置于池底/海床上方、水面下方；Creator 中同一贴图由自研 Effect（caustics-effect.effect）双层 UV 滚动，脚本驱动 params.xy 偏移、params.z=0.55 强度。无光线追踪、无计算着色器、无全屏后处理。
## 对照证据
renders/A_caustics_none.jpg、A_caustics_single.jpg、A_caustics_double.jpg（同机位同光照同曝光）；B_baseline/B_caustics_only/B_combo 同理。
## 判断（待用户/老登裁决）
双层比单层更能打破规则感；强度必须克制，初版 alpha 0.38 出现白色条纹感已降至 0.15/0.11。焦散改善浅水层次的前提是水面半透明且池底为浅色沙底；深水区应衰减（本样板海床整片同强度，正式采用时需按深度遮罩衰减，列为整改建议）。
## 成本
6 个覆盖节点、2768 三角面、1 张贴图（GLB 内 256 版 71826 字节）；Creator 每帧更新 6 个材质参数。透明 Overdraw 为覆盖面积一层，见 PERFORMANCE-COMPARISON.md。
## 失败案例
初版贴图 RGBA 预乘导致瀑布发黑、焦散过强呈白纹；已改为颜色常量+alpha 通道、降强度，修正前后见 VISUAL-SELF-CRITIQUE.md。
""")

w("SHORELINE-WETNESS-REPORT.md",f"""
# 水线湿润材质样板报告
{COMMON}
## 做法
自制湿润渐变贴图 textures/wet-gradient.png（alpha 沿 v 衰减、边缘噪声扰动宽窄）。岸线/池边/岩石底部用贴合地形的环带/长条网格（UV u 沿岸线、v 跨湿润带），颜色暖棕灰（0.56,0.51,0.39）alpha 上限 0.48，不改整片地面为湿润 PBR、不做镜面反光。Creator 中全部湿润带合并为 1 个节点 FXW_wet（672 面），开关即节点 active。
## 对照证据
renders/A_wet_off.jpg 与 A_wet_on.jpg；B_baseline/B_wet_only/B_combo。
## 判断（待裁决）
湿润带能消除水面与沙岸的硬切边，前提是环带半径与实际水面边缘对齐（初版 y_scale 不匹配出现 pale 轮廓偏移，已修正 A 0.58/C 0.62 与池面一致）。水位变化时湿润带必须随水位数据源同步移动——本样板为静态水位，正式接入时湿润带位置须由水位状态驱动，禁止写死（04 号文件水位 OPEN，本轮未决定）。
## 成本
1 节点、672 面、1 张贴图 18168 字节；透明一层窄带，Overdraw 小。
""")

w("SHEEP-WATER-ENTRY-FX-REPORT.md",f"""
# 羊入水反馈样板报告
{COMMON}
## 边界
视觉事件测试，不是游泳玩法。未决定落水判定/游泳/漂浮/控制权/复位/检查点/水系状态；Creator 中为隔离测试动画触发，正式玩法逻辑零修改。羊为 V10 定稿只读模型（SHA256 9c5ee0ca…e13，前后一致）。
## 做法
接触点扩散涟漪（ripple.png 不规则双环 alpha，3 环错峰扩散）+ 少量水花面片（splash.png 软水滴，数量随速度 6–22、重力回收）+ 运动方向尾迹（foam.png 拉伸面片，2.2 秒消退）。Creator 对象池有硬上限：涟漪 12、水花 48、尾迹 8，超限不再生成，结束销毁回收；连续触发不堆积（脚本计数与日志 peak 可查，E3 实测待用户）。
## 四种状态
低速（2.0）/高速（5.2）/斜向（3.4，方向向量决定尾迹朝向）/静止后再次入水（岸边停 35% 时长后入水）。Creator 按键 N 循环、R 重播。Blender 静帧 C_contact/C_expand/C_trail/C_fade 展示接触→扩散→尾迹→消失。
## 判断（待裁决）
涟漪从接触点产生、尾迹方向与运动一致、水花不遮羊主体（面片小且在羊脚周围）。残余：水花面片近景仍有纸片感，正式采用建议缩小并提高透明度或换序列帧；涟漪环在斜俯视下可读。
## 成本
单次峰值约 26 个面片节点（3+22+1），每片 2 面；贴图 ripple 19844 + splash 2216 + foam 167414 字节（foam 512 偏大，正式应压 256）。
""")

w("WATERFALL-SAMPLE-REPORT.md",f"""
# 样板 A 瀑布水体报告
{COMMON}
## 构成
三股 3D 瀑布主体（主 1.75m/侧 0.62/0.55m 宽，曲线带状网格+Solidify 厚度 0.30m，非单层贴片，侧面图 A_side.jpg 证明体积）、内芯亮层、落水泡沫（扁平不规则泡沫盘+泡沫环+少量扁球，非白球堆）、池面/池底焦散双层、池边与岩石湿润带、岩石崖壁（多岩堆叠）。
## 证据
renders/A_front.jpg、A_side.jpg、A_oblique.jpg、A_close.jpg、焦散三档与湿润开关对照、videos/A-waterfall.mp4（焦散/水纹滚动动态）。
## 自查
无机械平行条纹（水纹贴图不规则竖纹+滚动，初版黑白条纹已修）；无黑色条纹；水体连续有厚度。残余：瀑布造型仍偏直、崖岩为低模团块、顶部泡沫盖略显圆盘——本样板验证的是焦散/湿润技术，不是正式瀑布美术定稿，正式资产须另行授权制作。
""")

w("SEA-SHORE-SAMPLE-REPORT.md",f"""
# 样板 B 海面与岸边报告
{COMMON}
## 构成
深浅水两层色阶（浅水青绿半透明/深水蓝）、海床焦散双层、岸线湿润长带（宽窄噪声变化）、岸线泡沫带、3 块半浸岩石（底部湿润环+泡沫环）、沙滩与草岛过渡。
## 证据
renders/B_front.jpg、B_oblique.jpg、B_close.jpg、B_baseline.jpg、B_caustics_only.jpg、B_wet_only.jpg、B_combo.jpg、videos/B-sea-shore.mp4。
## 自查
海面不发白（深水层压住亮度）；岸边非硬切（湿润+泡沫双带）；无矩形贴花边（长带边缘噪声扰动）。残余：海面仍偏平面感（无顶点波浪动画，Creator 中靠焦散滚动补动态）、深水区焦散应衰减未做深度遮罩。
""")

w("COCOS-EFFECT-COMPATIBILITY.md",f"""
# Creator Effect 与渲染后端兼容性
{COMMON}
## 自研 Effect
creator-project/water-visual-prototype/assets/resources/caustics-effect.effect：按 Cocos 官方 Effect 语法（CCEffect YAML + CCProgram GLSL），顶点用内置 general-vs:vert，片元自研双层焦散采样；透明混合、depthWrite false、cull none。无 WebGPU、无计算着色器、无全屏后处理，目标为 Creator 3.8.6 标准渲染管线（WebGL2/微信小游戏同管线）。
## 回退
脚本加载 Effect 失败时自动回退 builtin-unlit 透明材质并写日志，不黑屏不崩溃；回退时焦散静态不滚动。
## 未验证
本机无 Linux 版 Creator，Effect 编译与运行结果 UNVERIFIED，须用户 Windows Creator 3.8.6 实测（打开场景点运行，按键 5 看焦散滚动、B 下载日志）。桌面效果不等于微信真机效果，E4 UNVERIFIED。不同渲染后端差异待 E3/E4 分别记录。
## 脚本检查
WaterPrototype.ts 经 TypeScript 5.6 类型检查（cc 桩）exit 0；这只证明语法/类型层，不证明 Creator 编译通过。
""")

w("PERFORMANCE-COMPARISON.md",f"""
# 性能与资源对照
{COMMON}
## 口径
节点/面数/材质/贴图字节为 GLB 静态统计（E2）；DrawCall 为活跃网格节点数估算（未计阴影 Pass 与视锥剔除，实际以 Creator Profiler 为准）；帧率/内存真机数据无，UNVERIFIED，不用编辑器帧率推断真机。DrawCall 80 为本轮内部观察目标，非正式冻结标准（09 号文件项目目标 ≤60、帧率内存阈值 OPEN）。
## 静态数据
Creator 场景 GLB：29 节点/29 网格/20 材质/7 图/65266 三角面/1968396 字节（三样板合计，单样板约 1/3）。羊 GLB 1024344 字节约 24044 面。自制贴图 9 张合计约 554KB（源文件），GLB 内嵌 256 版约 285KB。
## 五组对照（估算 DrawCall = 活跃节点+羊+入水池峰值）
| 对照 | 活跃节点 | 三角面增量 | 透明层 | 说明 |
|---|---|---|---|---|
| 原始基线 | 22+羊 | 0 | 水面/泡沫 | 关焦散/湿润/入水 |
| 仅焦散 | 28+羊 | +2768 | +焦散覆盖一层 | 6 节点，材质参数每帧更新 |
| 仅湿润 | 23+羊 | +672 | +窄带一层 | 合并为 1 节点 |
| 仅入水 | 22+羊+池峰值26 | +约52 | 面片小面积 | 池上限 12/48/8 硬封顶 |
| 三项组合 | 29+羊+池峰值26=56 | +3492 | 叠加 | 低于观察目标 80 |
## 成本判断
焦散主要成本是透明 Overdraw（覆盖面积），不是面数；湿润成本最低；入水成本在节点数峰值，对象池封顶后可控。降档方案：低端关第二层焦散（FXC2）、入水水花减半、湿润保留。包体：样板 GLB 1.97MB 偏大源于未压缩几何，正式接入须减面与贴图压缩（meshopt 版 Creator 导入曾失败，禁用该路线，见技能清单）。
## 长时间/连续触发
脚本池上限与回收逻辑已写，连续触发堆积与内存须 E3 实测日志验证（B 键日志含 poolPeak/poolNow），本轮未实测，UNVERIFIED。
""")

w("WATER-VISUAL-TECH-DECISION.md",f"""
# 三项技术路线与取舍建议
{COMMON}
## 回答任务书五问（建议，待用户/老登裁决）
1. 焦散能否改善层次而非杂乱？能，前提双层低强度（alpha≤0.15）+深水衰减；单层高强度会呈规则白纹，应舍弃高强度单层。
2. 湿润水线能否消除生硬切割？能，成本最低，建议优先采用；须与水位数据源绑定。
3. 羊入水反馈能否自然表达？涟漪+尾迹成立，水花面片近景纸片感残余，建议采用涟漪/尾迹、水花降档或换序列帧。
4. Creator 3.8.6 能否正确运行？工程已备、类型检查过，E3 UNVERIFIED 待用户实测后才能回答。
5. 成本是否值得？组合估算 DrawCall 56<80、面数增量 3492、贴图增量约 110KB（256 版），值得进入 E3 验证；真机帧率未测不下结论。
## 四组视频技术取舍
浅水波计算着色器：不做完整模拟，只用 UV 滚动/扰动（已验证路线）。正向折射焦散：贴图+轻量 Shader 模拟，不做光线追踪。菲涅尔/视深折射：本轮未做完整实现，仅深浅色阶低成本对照，暂缓。水线湿润：已完成样板。未引入 WebGPU 系统，未认定其微信可用/不可用，以 Creator 与真机结果为准。
## 停止/降档条件执行
未出现须改正式玩法/水位/物理才能继续的情况；未保留明显破坏童话风格的效果（高强度焦散已降档）。
""")

w("VISUAL-SELF-CRITIQUE.md",f"""
# 视觉自评与缺陷修改记录
{COMMON}
## 初版缺陷（自查发现并已修）
1. 瀑布贴图 RGBA 预乘发黑呈黑白条纹 → 改颜色常量+alpha 通道。
2. 池面矩形、湿润环 y_scale 与池面不一致露 pale 轮廓 → 池改不规则圆盘、环带比例对齐。
3. 焦散 alpha 0.38 白纹过强 → 降至 0.15/0.11 双层。
4. 崖壁 Subsurf 成圆团 → 改多岩堆叠；顶部水面露边 → 改泡沫盖。
5. 泡沫环 UV 拉伸呈同心白纹 → 独立 foamring 材质 repeat(10,1)。
6. B/C 岛面盖住池面/海面 → 岛心后移、沙滩圆盘过渡；样板间距拉开防串镜。
## 残余缺陷（如实申报）
瀑布造型偏直、崖岩低模团块、树为锥形 stylized、海面平面感、水花面片纸片感、深水焦散未衰减、羊入水无骨骼动作（代码位移）。本样板是技术验证，不是正式美术品质证明；以作品鉴定，是否值得继续由用户看图裁决。
## Gemini 参谋
见 evidence/gemini/ 原始意见与处理对照（参谋意见，不替代 ChatGPT 复审与用户裁决）。
""")

w("SKILL-LEARNING-APPLICATION-LEDGER.md",f"""
# 技能与学习应用账本
{COMMON}
| 技能 | 真实位置 | 实际读取 | 具体使用 | 成果证据 |
|---|---|---|---|---|
| cocos-creator | ~/workspace/custom-skills/cocos-creator/SKILL.md | 入口与路由、版本确认、.meta 约束 | Creator 3.8.6 工程结构、resources 双层路径、脚本组件 | creator-project/ |
| cocos-creator-mobile-game | ~/workspace/custom-skills/cocos-creator-mobile-game/SKILL.md | 全文（492B） | 移动端窄改动、验证口径 | 本报告证据分级 |
| yang-wechat-performance | ~/workspace/custom-skills/yang-wechat-performance/SKILL.md | 硬约束/DrawCall/Overdraw 章节 | 五组对照、池封顶、降档方案 | PERFORMANCE-COMPARISON.md |
| game-visuals | ~/workspace/custom-skills/game-visuals/SKILL.md | 章节目录与 Gotchas | 亮点克制、焦散降强度 | 对照图 |
| ai-visual-director | ~/workspace/custom-skills/ai-visual-director/SKILL.md | 路由与禁止事项 | 技术/美术路线协调（借鉴不照搬） | TECH-DECISION |
| yang-blender-qa-render-check | ~/workspace/custom-skills/yang-blender-qa-render-check/SKILL.md | 同机位对照/光照章节 | 同机位同光照对照渲染、命名可追溯 | renders/ |
| yang-blender-uv-texture | ~/workspace/custom-skills/yang-blender-uv-texture/SKILL.md | UV/贴图/包体章节 | 环带 UV、贴图尺寸账、256 降档 | textures/ 性能表 |
| shader-gen | ~/workspace/custom-skills/shader-gen/SKILL.md | 目录与适用范围 | 明确不适用 Cocos，未硬套，仅对照思路 | 本行记录 |
| code-quality-gate | ~/workspace/custom-skills/code-quality-gate/SKILL.md | AC/生命周期章节 | 施工前 AC 冻结、池生命周期、门禁 | scripts/gate.py |
学习应用：水五层（主体/级联/白水/泡沫/水雾思路用于瀑布分层）、水面深度渐变+边缘泡沫、接触过渡治硬切、克制后期、设备分档 DrawCall<80、透明 Overdraw 控制。LYGIA 为 Prosperity 非商业许可，本轮未使用其代码，仅知悉思路；焦散/湿润/涟漪均为自研实现。Cocos Effect 语法查官方文档（docs.cocos.com Effect Syntax Guide）核实 general-vs 与 unlit 结构。
未使用：魔搭/腾讯云/Kaggle（本机足够）、19 视觉模型（本轮为技术样板非资产生成）、Postprocessing（克制后期）。
""")

w("TEST-MATRIX.md",f"""
# 测试矩阵
{COMMON}
| # | 项目 | 步骤 | 结果 | 证据等级 |
|---|---|---|---|---|
| 1 | 基线核对 | list_commits 查远程 HEAD | daf63885 与任务书一致 | E2 |
| 2 | 必读 13 文件 | 按基线取回核字节/SHA | 齐全，纪律文件 309B 原文如此 | E2 |
| 3 | 焦散三档 | 同机位渲染 none/single/double | 图齐，强度已降档 | E2 |
| 4 | 湿润开关 | 同机位 wet off/on | 图齐 | E2 |
| 5 | 海面四对照 | baseline/caustics/wet/combo | 图齐 | E2 |
| 6 | 入水四状态 | Creator 脚本状态机+Blender 四帧 | 脚本逻辑在，E3 待测 | E2/E3 UNVERIFIED |
| 7 | 对象池封顶 | 代码审查 12/48/8 上限 | 硬封顶在代码中 | E2 |
| 8 | TS 类型检查 | tsc 5.6 + cc 桩 | exit 0 | E2 |
| 9 | 羊冻结哈希 | 前后 SHA256 | 9c5ee0ca…e13 一致 | E2 |
| 10 | 门禁脚本 | scripts/gate.py | 见 logs/gate.log | E2 |
| 11 | 故障注入 | 删一渲染图副本跑门禁 | 应 exit 非 0，见 logs/ | E2 |
| 12 | Creator E3 | 用户 Windows 打开运行按键 | UNVERIFIED 待实测 | E3 未验 |
| 13 | 微信真机 | 开发者工具/真机 | UNVERIFIED | E4 未验 |
| 14 | 连续触发长跑 | E3 日志 poolPeak | UNVERIFIED | E3 未验 |
""")
print("reports done")
