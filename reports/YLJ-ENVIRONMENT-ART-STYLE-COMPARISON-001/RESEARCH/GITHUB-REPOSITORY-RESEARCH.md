# GitHub与免费资产专项调研（YLJ-ENVIRONMENT-ART-STYLE-COMPARISON-001 第一轮B）

日期：2027-01-02。只读调研：未付费、未注册、未下载大文件、未运行/未渲染任何候选（CSV `actually_run_rendered` 全为未运行）。GitHub数据经官方MCP连接器 `search_repositories`/`get_file_contents` 读取，LICENSE为原文首段/要点核对；非GitHub源读官方许可页。Star/Fork仅参考（2027-01-02快照），不作品质证明。

## 结论先行
- 候选共 **30** 个（GitHub 26 + 官方资产站 4），真正相关、无凑数。
- 许可清晰 **23** 个（≥10目标达成）；LICENSE-UNVERIFIED **5** 个：jarikomppa/proctree, AnuragG211/grass_gen, PolyForgeWorks/Verdant-Lite, GPUOpen-Tools/compressonator, ninofiliu/blender-ambientcg-addon，不入商业候选池。
- 可下载验证源文件≥5：ez-tree、Casmo/tree.js、abpy Sapling、meshoptimizer、glTF-Transform、Poly Haven、ambientCG、Kenney等均有公开源/直下（本轮未实际下载，按任务只读）。
- `pajama-studio/ez-tree-toon`：GitHub搜索0结果，未能确认存在，**不编造**；`Casmo/tree.js` 已确认存在（101★，MIT）。
- Blender Geometry Nodes草地：GitHub真正相关开源仓极少（grass_gen为空仓）；草地路线不能押单一现成仓，须自建GN簇群+实体草簇/贴花/远景纹理混合（呼应任务书第二点）。

## 三条植被生产方法（样板测试建议）
1. **程序化树木离线烘焙**：ez-tree（MIT，GLB导出）为主、Casmo/tree.js（MIT，exportBakedTree）对照、Sapling（GPL工具）为Blender内对照。生成器只是工具，树种轮廓/枝叶组织/材质/组合决定品质（任务书第一点）。
2. **免费资产+Blender统一**：Poly Haven/ambientCG的CC0地表/岩石/树皮PBR + KayKit CC0道具；Kenney/Quaternius仅灰盒占位与风格对比，禁作正式植被母版（低模平色与V10割裂）。
3. **自建散布系统**：Blender Geometry Nodes草簇散布（留道路/视线通道）+ three-stylized实例草方法参考 + Farcard式远景impostor；实体草簇+少量面片+地表贴花+远景纹理混合，忌全透明草卡（Overdraw/纸片感）。

## 优化工具链（须Creator实测，勿假设支持）
meshoptimizer/gltfpack、glTF-Transform（MIT）、KTX-Software/Basis（Apache-2.0，避etcdec非开源件）、Draco（Apache-2.0）、free-tex-packer、xatlas。EXT_meshopt/Draco/KTX2在Cocos Creator 3.8.6+微信的解码支持与包体收益**未验证**，静帧好看不等于引擎内成立（任务书第三点）。

## 风险与限制
- koerye/foliage-mass-prototype：自定义许可，软件非商业、生成资产可商用，采用前须通读全文复核；其AI图生植物另涉输入权利。
- Quaternius逐包CC0/QAL混杂，QAL禁资产再分发；下载时逐包归档许可文本与哈希。
- GPL工具（Sapling/Ivy/cliffgenerator）：工具分发须GPL，生成网格一般不自动传染，但保留判断记录。
- Poly Haven站点内容/插件不在CC0免费内；ambientCG一人运营API可靠性有限，资产须本地归档。
- 所有面数/材质数据为仓描述或第三方抽样，非本轮实测；协调性为判断，须同框渲染后由GPT-6/用户裁决。

## 明细
见同目录 `asset-register.csv`（30行，25列：URL/作者/更新/StarFork/许可原文要点/依赖/资产许可差异/商用署名修改再分发/付费/下载/源文件/格式/面数材质/Blender与Creator GLB/未运行声明/V10协调/裁决）。
