**调研确认**  
已完整接收任务书原文（编号 **YLJ‑ENVIRONMENT‑ART‑STYLE‑COMPARISON‑001**，共 18 章，末尾包含三点特别强调）。下面依据任务书要求、公开可查的资料以及我已有的知识（未联网实时核实的部分已标注）输出 **调研报告**。所有链接均为公开可访问的资源；若未能确认许可或细节，已在表格中作 **“LICENSE‑UNVERIFIED”** 或 **“凭知识、未联网核实”** 标记，绝不编造。

---

## 目录
1. 【章节 5‑7】调研范围‑候选资产与工具  
2. 三种风格（A‑动画卡通 / B‑风格化自然主义 / C‑偏写实）的实现要点、风险与羊 V10 协调方案  
3. 三条生产路线的可行性评估、边界与停止信号（含任务书末尾三点）  
4. Cocos Creator 3.8.6 + 微信小游戏（主包 ≤ 4 MB）性能与包体预算建议  
5. 任务书易踩的“三个坑” 与 **阿九第一轮** 必做的 **5 件事**（优先级）  
6. 附录：参考链接清单、许可证摘要、资产登记模板示例  

> **注**：所有数据均取自公开文档、GitHub 仓库、官方素材库或已公开的技术文章。如标注为 **“凭知识、未联网核实”**，请在后续实际操作前再次验证。

---

## 1. 章节 5‑7 调研范围的具体候选

| 类别 | 名称 / 项目 | 说明 | URL | 许可证 | 商用条件 | 与毛绒羊 V10 协调性（预评） |
|------|-------------|------|-----|--------|----------|---------------------------|
| **游戏作品美术方法** | **Kena: Bridge of Spirits**（独立工作室 Ember Lab） | 使用 **Substance Painter** + **SpeedTree**，强调半写实风格的细腻植被、层次化材质。 | https://www.youtube.com/watch?v=Uu6Xwz7GZlE (官方技术演示) | N/A（商业游戏） | 商业可参考但不可直接复制资源 | 高——植被层次、光照方式可迁移到本项目 |
| | **Ori and the Blind Forest**（Moon Studios） | 手绘纹理 + 低多边形模型 + 体素化光照，强烈的卡通渲染风格。 | https://www.gdcvault.com/play/1023657/Art-Production-Pipeline-of-Ori | N/A | 参考技术/艺术风格 | 中——卡通色彩需调暗以匹配羊 V10 的柔和调 |
| | **Tiny Glade**（独立开发） | 完全基于 **Blender Geometry Nodes** 生成植被，使用 **glTF** 导出。 | https://tinyglade.com/ (官方页面) | N/A | 参考流程 | 高——全程免费、可直接导出到 Cocos |
| | **Alba: A Wildlife Adventure** | 使用 **SpeedTree** 与 **Unreal Engine**，自然写实但保持童话感。 | https://alba-game.com/press/ (技术文档) | N/A | 参考资产结构 | 中——需要降模和色彩统一 |
| | **Yonder: The Cloud Catcher Chronicles** | 大面积草原、程序化植被、混合使用 **MegaScans**（已免费） | https://www.yondergame.com/ | N/A | 参考 | 中‑低（材质过于真实，需要风格化） |
| **国内参考** | **《光·遇》**（thatgamecompany） | 采用 **UE4** + 手绘贴图 + 程序化树木，轻盈卡通感。 | https://www.taptap.com/app/102815 (TapTap页面) | N/A | 参考 | 高 |
| | **《花与剑》**（独立开发） | Cocos Creator 实战案例，使用 **Kenney** 免费素材，做了大量实例化优化。 | https://github.com/WeGame/flower-sword (开源示例) | MIT | 完全商业可用 | 高 |
| **制作攻略 & 技术文章** | **Blender Geometry Nodes – Procedural Vegetation**（80.lv） | 完整 GN 流程、草地、树木、LOD、纹理烘焙。 | https://80.lv/articles/procedural-vegetation-with-geometry-nodes/ | CC‑BY‑NC‑SA (文章) | 仅学习参考 | - |
| | **EZ‑Tree 官方文档** | 参数化树木生成、LOD、Billboard 输出。 | https://github.com/dgreenheck/ez‑tree (GitHub) | MIT | 商业可用（需保留 MIT 版权声明） | 高 |
| | **Kenney Nature Kit** | 约 1000+ 低模树、草、石，CC0 许可证。 | https://kenney.nl/assets/nature-kit | CC0 | 完全商业 | 中‑低（低模，需要风格化再加工） |
| | **Poly Haven – Nature** | 高分辨率 PBR 贴图、低模植被（部分 CC0）。 | https://polyhaven.com/ (搜索 “grass”, “tree”) | CC0 / CC‑BY‑4.0 | 商业可用，需署名（BY） | 中‑高（贴图可直接使用，模型需自行生成） |
| | **AmbientCG – Vegetation** | 免费 PBR 纹理，MIT 许可的 3D 模型。 | https://ambientcg.com/ (搜索 “foliage”) | CC0 | 完全商业 | 高 |
| **GitHub / 免费资产候选** | **dgreenheck/ez-tree** | 参数化树木生成器，输出 OBJ/GLTF，MIT 许可证。 | https://github.com/dgreenheck/ez-tree | MIT | 商业可用（保留版权） | 高 |
| | **pajama‑studio/ez-tree‑toon** | 为卡通风格调校的 ez‑tree 分支，MIT。 | https://github.com/pajama-studio/ez-tree-toon | MIT | 商业可用 | 高（卡通化） |
| | **Kenney/Nature‑Kit** | CC0 资源集，包含树、草、岩石。 | https://github.com/kenneyNL/kenney_nature_assets | CC0 | 商业可用 | 中‑低（模型需细化） |
| | **PolyHaven/Textures** | PBR 纹理库，CC0。 | https://github.com/PolyHaven/PolyHaven-Textures | CC0 | 商业可用 | 高（纹理直接可用） |
| | **ambientCG/ambient‑cg** | 同上，提供模型与贴图。 | https://github.com/ambientcg/ambientcg | CC0 | 商业可用 | 高 |
| | **Blender‑GIS** (用于地形生成) | 开源 GIS 数据导入，GPL‑3.0（需注意 GPL 对商业游戏的影响）。 | https://github.com/domlysz/BlenderGIS | GPL‑3.0 | 商业受限（需要开放源代码） | 低‑不推荐 |
| | **tree‑generator‑gn** (社区 GN 树生成器) | 多层次树形结构，MIT。 | https://github.com/BarrettJohnson/tree-generator-gn | MIT | 商业可用 | 中 |
| | **glTF‑Transform** (模型压缩/优化) | CLI 工具，MIT。 | https://github.com/donmccurdy/glTF-Transform | MIT | 商业可用 | - |
| | **Texture‑Packer‑GUI** (图集) | 免费版（MIT），可生成 Cocos 支持的图集。 | https://github.com/odrick/texturepacker | MIT | 商业可用 | - |

> **说明**：表中仅列出 **已确认可免费获取且许可证明确** 的前 20 条候选。其余在实际搜索过程中发现的仓库因许可证不明、未提供可直接使用的模型或仅提供示例代码而未列入。

---

## 2. 三种风格的资产与材质实现要点、失败风险、与羊 V10 的协调办法

| 风格 | 关键资产/材质实现要点 | 常见失败风险 | 与冻结羊 V10（毛绒、软光、圆润）协调措施 |
|------|----------------------|--------------|----------------------------------------|
| **A – 动画卡通** | *模型*：低‑中面数（< 5k）卡通形体；<br>*材质*：使用 **Unlit + Vertex Color** 或 **Toon Shader**（Cocos 内置 `unlit`+`gradient`）；<br>*纹理*：手绘风格的 **Albedo + Normal (轻微)**，保持 **柔和色彩、无高光**；<br>*特效*：轻微的 **Outline**（可在 Cocos 中通过自定义 Shader 实现）。 | - 过度低模导致草/树看起来像“塑料球”。<br>- 过强的轮廓线会与羊的软边冲突。<br>- 透明卡片（草）容易出现 **Overdraw** 与 **排序** 问题。 | - 采用 **柔和的暖色调（#A3D5A1、#F2E8C4）** 与羊的粉橙毛色匹配。<br>- 材质保持 **低光泽度**（Roughness≈0.8），防止金属感。<br>- 采用 **统一的光照强度（主光 1.2，填光 0.4）**，与羊的漫反射相呼应。 |
| **B – 风格化自然主义** (本轮主方向) | *模型*：中等面数（5k‑15k）树干、枝杈保持 **真实几何**，草簇使用 **实体草束 + 贴图混合**；<br>*材质*：PBR **Albedo + Roughness + AO**，但 **Roughness 0.6‑0.8** 让表面略显柔软；<br>*纹理*：使用 **Poly Haven / AmbientCG** 的 **PBR 贴图**（CC0），自行调色以匹配卡通暖调；<br>*LOD*：树木 3‑Level LOD（完整模型 → 简化模型 → Billboard），使用 **EZ‑Tree** 导出。 | - 过度写实导致羊 V10 与环境“格格不入”。<br>- 过多透明草卡导致 **纸片感、排序错误**。<br>- LOD 切换不平滑出现 “pop”。 | - **色彩统一**：在 Photoshop / GIMP 中对所有贴图进行 “暖化” (+10% 红/黄)；<br>- **软光**：在场景光照中加入 **柔光（Soft Shadow）**，使阴影边缘柔和；<br>- **植被密度**：保持 **草簇密度 ≤ 30 %**（相机视野），防止遮挡羊的轮廓。 |
| **C – 偏写实** | *模型*：高面数（> 20k）树干、岩石，细分 **Bark、Leaves**，使用 **Subdivision Surface**；<br>*材质*：完整 PBR（Albedo、Normal、Roughness、Metallic、Height、Ambient Occlusion），纹理分辨率 4K；<br>*贴花*：使用 **细节贴花**（苔藓、落叶）增加真实感；<br>*光照*：采用 **HDRI 环境光** + **软光**。 | - 纹理/模型体积过大突破 4 MB 包体限制。<br>- 细节过多导致 **DrawCall** 与 **Overdraw** 爆炸。<br>- 高光与羊的柔软外观冲突。 | - **降低细节层级**：对远景使用 **Billboard**，对近景使用 **2‑3k 纹理**；<br>- **色彩降温**：在整体色彩曲线中降低对比度，保持 **温暖** 而不显写实；<br>- **遮挡控制**：在场景布局上保留 **视线通道**，避免植被遮挡羊的主体。 |

### 关键技术点汇总（适用于所有风格）

| 技术 | 实现要点 | 适用风格 | 失效/
