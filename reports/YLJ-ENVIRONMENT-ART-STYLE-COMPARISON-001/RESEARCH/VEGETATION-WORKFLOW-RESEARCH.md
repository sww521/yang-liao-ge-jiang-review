# YLJ-ENVIRONMENT-ART-STYLE-COMPARISON-001 第一轮A：植被制作方法调研（草稿）

> 约束锚点：微信小游戏 / Cocos Creator 3.8.6 / 主包 4MB / 冻结毛绒羊 V10 / 斜俯视。已打开原文：80.lv 两篇植被拆解、ArtStation 风格化树拆解、Cocos 官方压缩纹理与 MeshRenderer 文档、TapTap 日志（见 game-art.md）。Blender 官方手册条目以官方文档页登记（Distribute Points on Faces / Sapling Tree Gen），步骤按官方参数语义写，试验时以本机 Blender 版本复核。未付费、未下载付费教程/盗版。

## 三条红线
1. **程序化树木不能当美术师**：ez-tree/Sapling/Geometry Nodes 只给枝干与树冠参数骨架；树种轮廓、枝叶组织、材质、组合须定向+裁决，默认结果不得当最终品质。
2. **草地不能全透明卡**：纸片感+排序+Overdraw。Cocos 官方：同批透明模型不排序、混合可能出错。混合方案：实体草簇（不透明/alpha-test）+少量面片+地表 splat/贴花/顶点色低频变化+远景纹理。
3. **不能只看静帧**：每条方法试验终点都是 Creator 3.8.6 隔离工程同机位截图+DrawCall/贴图内存数据，Blender 图只作中间证据。

---

## 1. Blender Geometry Nodes 植被散布
- 原始来源：Blender 官方手册 https://docs.blender.org/manual/zh-hans/3.0/modeling/geometry_nodes/point/distribute_points_on_faces.html
- 具体步骤：地形网格→Distribute Points on Faces（Random 快/Poisson Disk 保最小间距；Density 单位为点/平方米；Seed 固定复现；Selection 选面；输出 Normal/Rotation 供对齐坡面）→Instance on Points 实例化草簇/花/石集合（Pick Instance+随机索引选变体）→随机缩放（0.85–1.15 起步）与绕 Z 旋转→Join Geometry 保留地形→烘焙/实现实例后导出 GLB。密度用噪声/权重图调制成簇群而非均匀。
- 适用工具：Blender（Geometry Nodes）
- 是否适用本项目：**适用（生产端）**。斜俯视下簇群节奏与避路遮罩可控；但实例数直接决定三角面与包体，须按近/中/远分档密度，导出前实现并合并/实例化二选一实测。
- 试验建议：同地形三档密度（近景实体簇/中景稀疏簇/远景无簇靠地表色）同机位渲染+进 Creator 数 DrawCall 与面数；记录种子与参数表。

## 2. 草地簇群（柔软不尖刺）
- 原始来源：80.lv《Meadows》https://80.lv/articles/meadows-creating-stylized-nature-in-ue4 ；80.lv《Stylized Nature》https://80.lv/articles/stylized-nature-vegetation-animation-shaders?amp=1 ；TapTap《万物生长》https://www.taptap.cn/moment/858818525609853165
- 具体步骤：①地表先行：大尺度低频色变（splat/大纹理噪声渐变，Meadows 用 Clouds+Perlin 模糊入渐变、变化须 subtle）给"一块草原"整体感；②草簇手绘/建模成圆润簇形（Meadows 以真实植物照片为参考手绘简化、切形组簇），避免单根尖叶；③簇法线做平/朝上（flat look）使光照柔和成片；④花/高草成组出现于水边、路缘、兴趣点（Stylized Nature：同类成组、几乎不均匀散布，大中小资产每区齐备）；⑤风：顶点色 alpha 渐变控弯曲强度+绿通道二级噪声，shader 世界空间噪声统一驱动。
- 适用工具：Blender+手绘贴图（免费绘图软件即可）；Creator 自定义 effect 做顶点风（可选）
- 是否适用：**核心适用**。直接针对尖刺/芦苇/刺猬失败；alpha-test 簇+地表低频色是主包友好组合。顶点风在 Creator 须自写 effect 并验证 instancing 兼容。
- 试验建议：A/B/C 三组共用同一簇形库只换色板/密度；近景放大查簇轮廓是否圆润；Creator 里开关风对比帧率。

## 3. 树木分枝与树冠
- 原始来源：Blender 官方 Sapling Tree Gen https://docs.blender.org/manual/en/3.2/addons/add_curve/sapling.html ；80.lv Meadows（Sapling 树干+球体雕树冠体积+毛发粒子布卡+球面法线转移）；80.lv Stylized Nature（样条树干枝、3 quad 交叉叶组散布于枝体积、叶组法线外指、按树冠轮廓布组）
- 具体步骤：①先定树种轮廓剪影（定向裁决），生成器只出枝干骨架：Sapling/ez-tree 调 Shape/Branch Distribution/Splitting/Growth/Pruning，Bevel 分辨率压面数；②树冠先做体积团块（多团块错落、非单球），叶卡/叶组沿轮廓与枝端布，内层留暗；③法线转移：球/团块法线转到叶卡，整冠受光成柔和体积、组间明暗给定义；④树干枝连接处加根盘/苔藓/草簇遮接缝，接触阴影落地。
- 适用工具：Blender（Sapling 内置免费；ez-tree 为候选待许可核验）
- 是否适用：**适用但须人工定向**（红线1）。斜俯视主要看树冠顶与轮廓，枝干细节预算应让给冠形与色层；单球团冠直接判失败。
- 试验建议：两种树各出 3 个轮廓变体同机位灰模对比先过剪影关，再上叶卡与材质；记录生成参数与种子。

## 4. 叶片卡片与植被图集
- 原始来源：ArtStation Ghislain Girardot 风格化树拆解 https://cremuss.artstation.com/projects/Vyz12R （原文精读）；80.lv Stylized Nature（白纹理+alpha、256×256、颜色由材质属性控）
- 具体步骤：①单叶建模→组簇→烘焙成叶卡纹理，边缘加叶使同一纹理兼作平铺；②Blender 烘 mask（R=opacity/G=depth/B=每叶随机）与法线；③树冠三层 inflated shell（内层省面），第二 UV 投影烘高度/层渐变；④球面投影改法线；⑤叶卡点缀轮廓增蓬松；⑥最内层强制不透明防看穿树干，层渐变做内暗假 AO，渐变驱动 albedo/SSS 色+假 rim。图集：多簇/花/叶共图集、白色 alpha 纹理+材质色复用。
- 适用工具：Blender 烘焙+图集打包；Creator 材质
- 是否适用：**适用（克制使用）**。shell+少量卡比全卡省 Overdraw；256–512 图集省包体。但 SSS/rim 须 Creator effect 复刻并实测，不可假设 Blender 效果平移。
- 试验建议：同树三版（全卡/shell+卡/纯 shell）比面数、透明像素占比、Creator 帧率与观感。

## 5. LOD 与 Billboard
- 原始来源：Alba 官方文（松树 4 LOD、按可见性取舍）https://ustwogames.co.uk/news/the-environment-art-of-alba-a-wildlife-adventure/ ；Kena 80.lv（HLOD 合并远景、billboard 远景、调 LOD 阈值）https://80.lv/articles/visual-identity-development-of-kena-bridge-of-spirits
- 具体步骤：近景完整簇/树→中景减卡减面→远景 billboard 或合并代理（HLOD 思路：远景多网格合成一代理降 DrawCall）；LOD 切换距离按斜俯视实际可见尺寸定；billboard 只用于远山林线等不可达区域。
- 适用工具：Blender 减面/烘 billboard；Creator 距离切换（自写或组件）
- 是否适用：**适用**。环岛斜俯视远景占比大，billboard 林线+远山是包体/性能关键；注意 billboard 在斜俯视下角度固定、不可近用。
- 试验建议：同机位 LOD 开/关截图查跳变；记录各档面数与切换距离。

## 6. 散布遮罩（避路/避视线/坡度/湿度）
- 原始来源：Blender 手册 Distribute Points（Selection/Density 语义，见条目1）；Alba 地形 splat 规则（高度/坡度决定 Dirt/Grass/Cliff，stamp 修正）；Stylized Nature 成组布置原则
- 具体步骤：遮罩=坡度（法线 Z 阈值）×高度带×道路距离场（路心零密度、路缘花草带）×噪声簇群×兴趣点加权；土路本身用 splat 画入地表而非贴片，路缘以石/草簇收边；视线通道与机关/木箱/弹簧周围留空。
- 适用工具：Blender 权重绘制/节点；地表 splat 纹理
- 是否适用：**核心适用**。保辨路与交互可读（验收标准18）。
- 试验建议：遮罩可视化图（红=禁布）与最终散布叠加核对；玩家视角查路是否被草淹。

## 7. PBR 自然材质（风格化版）
- 原始来源：80.lv Meadows（colormap 一至两色、几乎去 roughness、法线/光照做功、岩石例外加细节）；Alba（渐变 UV、decal、无非法线贴图、法线转移）
- 具体步骤：草/土/木/石以色板+渐变+少量 detail 区分，不堆高频噪声；岩石用大尺度法线+平铺细节+顶点色苔藓（Meadows 石像：Z-up 苔藓+顶点绘制增减）；粗糙度保持高、避免塑料高光；贴图分辨率按屏幕占比分配。
- 适用工具：Blender 材质/烘焙；Creator standard 材质
- 是否适用：**适用（风格化 PBR）**。照片级 PBR 与毛绒羊割裂且费包体；B 组自然主义靠色层与形体而非高频贴图。
- 试验建议：四材质同光照色卡测试图进 Creator 核色偏；灰阶查明度分离。

## 8. 风格化光照
- 原始来源：Kena crafted lighting；Meadows（HDR skylight、锐阴影伪赛璐璐、LUT 调色、动态光为植被风）；Alba Sorolla 色板
- 具体步骤：暖色平行光+天光补暗部（暗部不死黑、保留色）；阴影锐度适中；远景大气透视提亮降饱和（不压暗）；LUT/色调统一在 Creator 内定版，不靠后期辉光/暗角掩盖资产问题。
- 适用工具：Creator 光照/雾/后处理（克制）
- 是否适用：**适用**。三组同光照方向同曝光公平对比；Creator 与 Blender 光照模型不同，定版必须在 Creator。
- 试验建议：同场景三曝光档+灰阶图；查羊 V10 与草地明度差。

## 9. 场景构图
- 原始来源：Stylized Nature（兴趣点加细节、资产引导玩家、大中小齐备）；Meadows（先草图构图→blockout→单镜头打磨）；Alba（为拍照构图）；《万物生长》整体感教训
- 具体步骤：先 blockout 定路线/地标（晨钟远景）/树位剪影→近中远三层→密度节奏（密-疏-密）→主体留白；斜俯视查空间关系与遮挡；每区大中小资产齐备但不乱堆。
- 适用工具：Blender blockout；Creator 同机位复核
- 是否适用：**核心适用**。
- 试验建议：三组共用同一 blockout 与机位，只换资产/材质/色板，构图差异即判不公平。

## 10. 低端移动优化（Creator/微信）
- 原始来源：Cocos 官方 MeshRenderer/批处理 https://docs.cocos.com/creator/3.4/manual/en/engine/renderable/model-component （原文精读；3.8.6 以本机版本复核）；Cocos 官方压缩纹理 https://docs.cocos.com/creator/3.8/manual/en/asset/compress-texture.html （原文精读）
- 具体步骤与官方限制：①批处理优先级 static→instancing→VB-merging；static 须同材质同顶点结构、合后不可动；instancing 适合同网格大量重复、可加自定义实例属性（如草地风/色差）；VB-merging 每帧合并有 CPU 开销、单批至多 10 模型；**同批透明不排序**；非均匀缩放法线不准。②纹理：微信小游戏支持 ASTC/ETC1/ETC2/PVR；官方荐 ASTC，高品质模型贴图 6×6、低品质 8×8；**ASTC 开发者工具不支持、须真机调试**；配置压缩后须另备 PNG/JPG 兜底防不支持设备异常。③共享材质/图集、合并静态、实例化重复簇三选一实测，不迷信 DrawCall 越低越好（官方明示须 CPU/GPU 平衡实测）。
- 适用工具：Cocos Creator 3.8.6、微信开发者工具、真机
- 是否适用：**决定性适用**。主包 4MB 下图集+ASTC+实例化是必答题。
- 试验建议：独立网格 vs 合并 vs 实例化三版同场景测 DrawCall/FPS/内存；ASTC 6×6 vs 8×8 真机查色带与 alpha 边缘。

## 11. glTF/GLB 烘焙与压缩
- 原始来源：glTF Transform 官方 https://gltf-transform.dev/cli （MIT；optimize/draco/meshopt/resize 命令语义）
- 具体步骤：Blender 导出 GLB（应用变换、烘 AO/顶点色入属性）→gltf-transform inspect 查面数/贴图/扩展→dedup/prune/weld→按需 simplify→几何压缩 draco（小、解码慢）或 meshopt（快、含动画/morph）→贴图 resize 上限。**关键：压缩扩展须运行时解码支持，Cocos/微信是否支持 Draco/meshopt/KTX2 必须实测，未验证前不得作为包体达标依据**；纹理 GPU 压缩走 Creator ASTC 路线而非假设 KTX2。
- 适用工具：Blender、glTF Transform（免费 MIT）
- 是否适用：**条件适用**。inspect/prune/resize 无风险；几何压缩待 Creator 导入实测。
- 试验建议：同一 GLB 原版/quantize/meshopt/draco 四版导入 Creator 3.8.6 记录成功与否、体积、加载时间。

## 采用矩阵速览（供 TECHNIQUE-ADOPTION-MATRIX 细化）
| 方法 | 采用 | 理由 |
|---|---|---|
| Geometry Nodes 散布+遮罩 | 采用 | 可复现、避路可控 |
| 地表 splat 低频色+实体簇 | 采用（主路线） | 整体感+省 Overdraw |
| 全透明草卡 | 淘汰 | 纸片/排序/Overdraw |
| Sapling/ez-tree 骨架+人工冠形 | 采用（定向后） | 生成器不当美术师 |
| shell+少量叶卡+法线转移 | 采用 | 省面省透明、柔和体积 |
| billboard 远景/HLOD 合并 | 采用 | 远景预算 |
| 照片级 PBR/高频贴图 | 淘汰 | 割裂毛绒羊、费包体 |
| ASTC+图集+实例化/静态合并 | 采用（真机验） | 官方路线 |
| Draco/meshopt/KTX2 | 待验证 | Creator 支持未证 |

条目数：方法 11 条（Geometry Nodes/草簇/分枝树冠/叶卡图集/LOD-Billboard/散布遮罩/PBR/光照/构图/移动优化/glTF 压缩）。
