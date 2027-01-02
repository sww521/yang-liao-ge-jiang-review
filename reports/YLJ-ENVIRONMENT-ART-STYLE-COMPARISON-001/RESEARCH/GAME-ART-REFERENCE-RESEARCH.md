# YLJ-ENVIRONMENT-ART-STYLE-COMPARISON-001 第一轮A：游戏作品调研（草稿）

> 范围：只读调研。已实际打开原文：Alba 官方环境美术文、Kena 80.lv 访谈、Tiny Glade 80.lv 访谈、TapTap《万物生长》开发者日志#3、A Short Hike 官方 presskit。其余作品以官方商店页/官方站链接登记，方法判断标注证据等级，不把搜索摘要冒充原文精读。未付费、未下载付费/盗版素材。
> 本项目约束锚点：微信小游戏、Cocos Creator 3.8.6、主包 4MB、冻结毛绒羊 V10、斜俯视、第一关起点草原（连续地形/土路/草花/≥2 种树/灌木岩石/天空远山/木箱/弹簧）。

## 三条红线（贯穿全部条目）
1. **程序化树木不能当美术师**：生成器只给可控枝干/树冠参数与 LOD 骨架；树种轮廓、枝叶组织、材质、场景组合仍须人工（GPT-6 定向+用户裁决）决定。Tiny Glade 作者原话佐证：程序化是"亲手写每条规则"，不是按按钮出图。
2. **草地不能全透明卡**：透明卡堆密度会带来纸片感、排序错误、Overdraw；Cocos 官方文档明确同批透明模型不排序。须比较实体草簇+少量面片+地表贴花/顶点色+远景纹理的混合。
3. **不能只看静帧**：Blender 渲染好看 ≠ Creator 里成立；材质/阴影/DrawCall/贴图内存/ASTC 须在 Creator 3.8.6 隔离工程实测，E3/E4/E5 不跨级。

---

## 1. Alba: A Wildlife Adventure
- 开发商：ustwo games
- 平台：Apple Arcade、Steam、PlayStation、Nintendo Switch、Xbox（官方文列明）
- 官方页面：https://ustwogames.co.uk/news/the-environment-art-of-alba-a-wildlife-adventure/
- 截图/视频：官方文内含 trailer 链接与多张环境图（如 https://a.storyblok.com/f/269070/3692x1858/115c242329/screenshot-2024-03-05-at-13-24-24.png/ ）
- 美术方法（原文精读）：地中海童年+观鸟为支柱（Care for Nature / Sense of Spain / Freedom of Childhood / Human Impact）；色板源于实地照片与 Joaquín Sorolla 绘画；简单几何+纯色起步，靠**渐变色板拉伸 UV**给阴影区定义；大表面用**贴花 decal**而非平铺纹理，且刻意**避免透明**做优化；布尔切口（chipping）破直边；**clumping** 在长直边旁堆装饰网格破轮廓；**法线转移**（把平滑临时网格法线转到相交网格）不用法线贴图省贴图空间；移动端竖屏大 FOV 导致建筑上层压比例；地形自研工具：Ridge/Valley/Level 三种高度模式+曲线噪声→高度图，**仅 4 个 splat（RGBA：Dirt/Clay/Grass/Sand）按高度/坡度规则混合**+detail map+terrain stamp 投影修正；松树因高频可见给 4 级 LOD，其余按可见性取舍 LOD/剔除。
- 可迁移：①4-splat 地表（土/草/路/沙或岩）按高度坡度规则+印章修正，正合起点草原"土路自然融合"且省贴图；②渐变 UV+法线转移做柔和体积、省法线贴图（主包 4MB 友好）；③clumping 破直边、贴花破重复；④按可见性分配 LOD 预算。
- 不适合：竖屏大 FOV 的比例压扁（本项目横屏斜俯视）；纯色低模若照搬会重蹈"平涂塑料"——Alba 靠渐变/decal/clumping 救活，缺一不可；其写实地中海建筑语汇不迁移。
- 对《羊了个犟》价值：**最高优先级参考之一**。证明"移动端开放世界+小团队+极少贴图"可达温暖明亮；地表 splat 与法线转移是可直接试验的低成本路线。

## 2. Kena: Bridge of Spirits
- 开发商：Ember Lab
- 平台：PS4/PS5、PC（Epic/Steam 等）；访谈涉及 Switch 2 移植
- 官方/开发者页面：https://80.lv/articles/visual-identity-development-of-kena-bridge-of-spirits （Ember Lab COO Josh Grier 访谈，原文精读）
- 截图/视频：访谈内嵌视频 https://www.youtube.com/embed/nnaBuR0Q0ps
- 美术方法：动画工作室出身，灵感 Miyazaki+经典 Zelda+日本旅行记忆；概念图→3D 建模同场对齐→贴图→绑定→关卡美术的完整管线；**crafted lighting** 利用线性关卡在洞穴/建筑过渡处藏光照与氛围切换；Deadzone Regrowth：渲染目标写 mask，腐化区枯萎、茂盛植被动态再生，全部植被受风系统影响；弱硬件移植靠 **HLOD 合并远景网格成代理降 DrawCall、增加 billboard 远景、收紧贴图内存预算、调 LOD 阈值**，取舍标准是"情感冲击而非像素级一致"。
- 可迁移：①概念先行、模型对概念负责（对应本轮 GPT-6 定向→阿九组装）；②HLOD/billboard/贴图预算纪律；③风对植被的统一影响（少量顶点风即可）；④光照为情绪服务、暗部保留。
- 不适合：UE4/UE5 电影级管线、发丝模拟、动态再生系统远超微信小游戏预算；其森林密度与贴图量不可照搬；线性藏光技巧在环岛斜俯视下作用有限。
- 价值：定"高品质风格化自然主义"的上限参照与取舍哲学（保感觉、弃像素一致）；证明品质来自概念+光照+纪律，不是堆面数。

## 3. Tiny Glade
- 开发商：Pounce Light（Anastasia Opara、Tomasz Stachowiak）
- 平台：PC（Steam）
- 官方页面：https://store.steampowered.com/app/2198150?curator_clanid=33526 ；开发者访谈：https://80.lv/articles/exclusive-tiny-glade-developers-discuss-bevy-proceduralism-publishers-cozy-games （原文精读）
- 截图/视频：访谈内嵌 https://www.youtube.com/embed/QAUSBxxgIbQ ；Steam 页截图
- 美术方法：无网格建造"化学反应"，程序化细节自动 adorn 草地；作者强调**每条规则亲手编写、手工策展体验**，与生成式 AI 按按钮出图本质不同；不是单一算法，而是**每种元素一套生成器管线**（创建/组装/变形）；自研渲染（Bevy ECS+改 Vulkan、GPU 程序化、compute shader）；先定目标体验再设计管线，而非迁就工具限制。
- 可迁移：①程序化=规则策展：草簇/花/石/路缘的散布规则须逐条设计（密度梯度、避路、避视线、簇群节奏），生成器只是执行者；②小场景微缩模型（diorama）式构图与柔和光照，贴合起点草原样板；③"先体验后管线"。
- 不适合：GPU 实时生成+自研 Vulkan 渲染不可移植到 Cocos/微信；无目标沙盒的密度与细节量不适用于有路线/机关可读性要求的关卡；建筑生成与本项目无关。
- 价值：**程序化路线的思想校准器**——直接支撑红线1：ez-tree/Geometry Nodes 只是工具，品质在规则与组合。

## 4. Ori and the Blind Forest
- 开发商：Moon Studios；发行 Microsoft Studios
- 平台：Windows、Xbox One、Nintendo Switch
- 官方页面：https://store.steampowered.com/app/387290?curator_clanid=34341576 （Steam 官方商店页；未找到可打开的开发者环境拆解原文，方法判断为商店页"hand-painted artwork"定性+画面观察，证据等级低于 Alba/Kena/Tiny Glade）
- 截图/视频：Steam 页截图/预告；https://www.gematsu.com/2014/08/ori-blind-forest-gamescom-gameplay-screenshots
- 美术方法（观察）：手绘分层视差背景，远层更亮更蓝（大气透视）、近层更暗更锐；前景剪影框景；单一发光主体聚焦；腐化区去饱和、恢复区高饱和的色彩叙事。
- 可迁移：①近/中/远明度与色温分层（但本项目须明亮版：远景提亮降饱和而非压暗）；②主体与背景明度分离保羊 V10 可读；③灰阶检查明度层次。
- 不适合：2D 横版手绘层不可直接转 3D 斜俯视；夜森林暗调与"温暖明亮"目标相反；发光主体靠黑暗衬托的手法不可用（羊是毛绒实体非光点）。
- 价值：分层与聚焦的反面教材+正面方法各半：学分层逻辑，弃暗调执行。

## 5. Yonder: The Cloud Catcher Chronicles
- 开发商：Prideful Sloth（澳大利亚）
- 平台：PS4/PS5、Windows、Nintendo Switch、Xbox One/Series X|S
- 官方页面：https://www.yonderchronicles.com/ （商店记录所载官方站；本轮未打开精读，登记待核）
- 截图/视频：Steam 开发者页 https://store.steampowered.com/developer/PridefulSloth?l=english
- 美术方法（观察+商店描述）：Gemea 岛八种环境（热带海滩到雪山），明亮饱和的风格化自然、圆润低模形体、清晰色块分区；无战斗的放松探索。
- 可迁移：①岛屿多生态分区的色板分区法（起点草原只取其一区）；②明亮童话感与圆润形体与毛绒羊协调；③远山/海岸建立岛屿空间感。
- 不适合：其低模平涂程度若照搬正是本轮要摆脱的"球团树冠/平涂绿"；开放世界尺度与贴图预算不可比。
- 价值：色板与岛屿氛围参考；同时是"卡通但不够细腻"的警戒线——A 组动画卡通必须明显高于此完成度。

## 6. A Short Hike（补充独立游戏 1）
- 开发商：Adam Robinson-Yu（adamgryu）
- 平台：PC、Nintendo Switch、PS4、Xbox One 等
- 官方页面：https://www.ashorthike.com/press/ （官方 presskit，原文精读：源于 2018 年自然景观个人美术项目、夏季徒步与森林记忆）
- 截图/视频：https://www.ashorthike.com/press/images/screen1.png ；预告 https://www.youtube.com/embed/qsA5p0MKdoM
- 美术方法（观察）：低多边形 3D+低分辨率渲染的像素颗粒感；秋季色板（黄绿草甸、橙路、红枫、灰岩、蓝水）源于真实地点照片；大色块地表+稀疏花石点缀，细节克制。
- 可迁移：①真实地点取色而非凭空选绿；②地表大色块+点缀的密度节奏；③小岛一屏可读的空间组织。
- 不适合：像素化低清渲染与本项目"精致毛绒"品质目标冲突；秋季色板不适用于春日草原；细节密度过低。
- 价值：取色方法与克制密度参考；证明小团队自然场景靠色板与构图立住。

## 7. GRIS（补充独立游戏 2）
- 开发商：Nomada Studio；发行 Devolver Digital
- 平台：Windows、macOS、Nintendo Switch、PS4、Xbox 等
- 官方页面：本轮未打开官方站原文；公开报道 https://www.engadget.com/2018-08-09-gris-game-nomada-studio-conrad-roset.html （证据等级：媒体报道）
- 截图/视频：见上报道内图
- 美术方法（报道+观察）：Conrad Roset 水彩风；色彩随进程逐区恢复（红→绿→蓝→黄）的 colour script；极简构图、大留白、树冠几何化（方/三角）随状态变化；无 HUD。
- 可迁移：①colour script 先行：三风格样板先定每组色板脚本再做资产；②留白与主体聚焦；③环境状态变化用色彩而非堆模型。
- 不适合：2D 水彩平面、忧郁叙事、几何树冠与本项目 3D 自然主义目标相反；不可作植被制作参考。
- 价值：只借"色彩脚本+构图纪律"，不借造型。

## 8. 国内参考
### 8.1 TapTap《万物生长》（暂定名）开发者日志#3（原文精读）
- 开发商：TapTap 聚光灯创作挑战团队（日志署名"开发组"，具体主体未在日志中披露）
- 平台：TapTap（开发中）
- 官方页面：https://www.taptap.cn/moment/858818525609853165
- 截图：https://img2-tc.tapimg.com/moment/etag/FsPeRoP2UyyTHAeALVoW2aqmliO8_20261012211625.png/_tap_ugc.jpg 等日志内 5 图
- 美术方法：同一模拟内核换七种画法（扁平自然笔记/水墨淡彩/精灵绘卷/手绘草簇/晕染草毯/分层山峦/正式载体 G）；关键教训原文：逐株草都动却没有"一块草原"的感觉——细节对、气氛不对；整幅手绘草毯有气势但表达不了局部荣枯；山体拆 base 裸岩+cover 植被两层，cover 透明度接郁闭度，远景可读生态状态；确定性高程（value-noise+种子）生成岩群/湿地/砾石滩/灌木丛。
- 可迁移：①**同内核多画法公平对比**正是本轮三风格同场景同镜头的方法论先例；②"草原整体感>逐株细节"——密度须有低频浓淡（大尺度色块变化）打底，草簇只做高频点缀；③远山分层（岩+植被 cover）做远景；④种子确定性复现。
- 不适合：2D 水墨/精灵画法、生态模拟驱动美术与本项目固定关卡无关；整幅草毯贴图在 3D 斜俯视下会糊且占包体。
- 价值：国内公开日志中方法论最贴合本轮的一条，尤其"整体感"教训直击尖刺草簇失败模式。

### 8.2 WeGame / 好游快爆
- 本轮检索未找到可打开、且含自然植被制作拆解的 WeGame/好游快爆开发者公开日志原文。检索仅得媒体转述（如 https://www.gameres.com/862502.html 述 WeGame 翼计划《地表法则》生存游戏，写实 3D 场景+2D 人物，非植被制作拆解）。**如实登记：未找到，不凑数。** 后续如需补，须用户提供具体作品名或在平台内定向检索。

## 汇总判断（供 GPT-6 筛选，非最终裁决）
- 最可迁移组合：Alba 的地表 splat+渐变 UV+法线转移+clumping（低成本细腻）＋ Kena 的概念先行/光照/LOD 纪律 ＋ Tiny Glade 的规则策展 ＋《万物生长》的整体感与公平对比。
- 警戒线：Yonder/A Short Hike 的完成度下限、Ori/GRIS 的暗调与 2D 化不可迁移。
- 条目数：作品 7（Alba/Kena/Tiny Glade/Ori/Yonder/A Short Hike/GRIS）+ 国内 1 实读 + 1 未找到登记 = 9 条。
