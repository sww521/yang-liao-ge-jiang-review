# 预检、宣传片分析与视觉标准 — YLJ-A8-VISUAL-SYSTEM-REBUILD-001 第一阶段

基线 HEAD：`b9fadb046099c355e86930eb9faff3c1a7495983`（list_commits 实测）。隔离目录 `reports/YLJ-A8-VISUAL-SYSTEM-REBUILD-001/`，不改正式工程/路线/冻结玩法/主角羊 V10。

## 一、必读文件核验（逐个取回，字节数为实测）
CURRENT-STATUS.md 389656 / AGENTS.md 7242 / README.md 152765 / 审查整改纪律V1.0.md 309 / 技能与学习调用清单.md 4657 / 11号纲领 63015 / 15号美术总纲 15102 / E3-USER-TEST-RESULT-20270101.md 1676 / DEFECT-ROOT-CAUSE.md 4179 / RESIDUAL-ISSUES.md 3286 / CLOSE-009-TASK-RESULT-FINAL.md 1545 / ART-DIRECTION-REPORT.md 4741 / PROMO-BREAKDOWN.md 2240 / ART-DIRECTION.md 1886 / GAP-ANALYSIS.md 1868 / TASK-RESULT.md 4665 / S1-001报告.md 2549。
异常如实记录：FINAL-ASSET-MANIFEST.json 经 get_file_contents 取回 0 字节（本地旧副本存在于 yang-a8-promo-close004/repo 同路径，未以本地副本冒充仓库取回）；reports/S1-WORLD-ART-QUALITY-REFINE-003/images/ 目录存在（before_after_board.jpg 等），promo_contact_sheet.png 本轮以原片重新抽帧联系表替代并留痕，不假装读过旧图。
人设说明书 SOUL.md/IDENTITY.md/AGENTS.md 已按常驻注入执行：检察官十条、机器门禁、证据分级不跨级、全面排查、Gemini 复审两方认可才提交、不自宣通过。

## 二、宣传片原片研究（真实读取）
三份副本 SHA256 均为 `f15622a3dbe575be08c9044493f0ad4eae6dcd67529e43448df7f7b522415b8a`，与任务书一致。ffprobe：1280x720、24fps、240帧、10.0s、11010085字节。FFmpeg 0.5s 间隔抽 20 帧 + 5x4 联系表（evidence/promo/），阿九亲眼逐帧看，Gemini 同图审看（evidence/gemini/）。
逐帧要点：0-2s 草地木箱近景，草厚绒多层、木箱暖棕有苔藓、云海托岛缘；2-4.5s 绳桥跨峡谷、瀑布青蓝白沫、桥板宽厚绳索锚固；4.5-6.5s 水闸水道落水，泡沫飞溅、水色 turquoise 深浅；6.5-10s 晨钟广场低机位，鹅卵石、铜钟、红灯笼、蓝旗、花坛，蓝天积云。共性：近机位前景遮挡、暖阳软影（阴影面深绿不发黑）、饱和但柔和、天空占画面且明亮、岛缘被云/崖/藤遮断不见圆盘轮廓。

## 三、A8 现状核心差距（E3 实测）
天空纯黑（Creator 场景无天空/环境光兜底）、海面发白（材质+光照无深浅）、岛暗闷（环境补光不足、阴影近黑）、瀑布黑条纹（水纹几何误挂 veg_vcol 顶点色材质且顶点色为黑）、桥板悬空绳索穿柱（结构连接未做实）、树冠低模团块、瀑布静态。帧率 58-61 合格不代表画面合格；CLOSE-009 E2 只是 UV 审计。

## 四、本轮视觉标准（学习成果落地，每项对应资产）
1. 色彩：全岛 6 色（天蓝/草绿两阶/ turquoise 水/暖棕木/暖石灰/朱红点缀），A 柔和、B 饱和+16% 不艳俗。应用：全部顶点色/贴图调色板。
2. 主光+补光：暖阳 (1,0.86,0.68) 52°斜射软影角0.28 + 冷蓝补光0.85 + 天空蓝环境0.30（Gemini终审整改后定版）；Creator 半球环境光天蓝/暖绿 ground、skyIllum 0.85、方向光暖白。治暗闷黑影。
3. 暖受光冷阴影：顶点色顶暖底冷（树冠/岩石/云），阴影保留蓝绿不压黑。
4. 天空远景：渐变穹顶 emissive 贴图（Creator 不依赖场景天空盒，根治黑天）+积云簇+云海环+远浮岛降饱和+雾色=地平线色。
5. 植被：树冠 42 叶簇分层（非单球复制、每棵种子不同）、灌木/草簇交叉叶片基暗尖亮/花床沿路成簇、根部苔藓衔接、留白路径。
6. 水体：海径向浅 turquoise→深蓝顶点渐变+碎光贴图（泡沫环盘因 stepping-stone 感已删除，云海托岛缘）；瀑布三层专用纹理材质+emissive 0.38 防黑+泡沫盘+水雾/飞溅面片，Creator 脚本 UV 滚动做流动。
7. 材质：木纹程序化贴图（年轮/板缝）、岩石位移多面体平滑法线（圆润）+苔藓顶+层理崖壁、绳索真实几何锚固。
8. 透明检查：falls/mist 专用材质、双面、alpha 混合、emissive 兜底，GLB 审计查 alphaMode/材质名，禁止 veg_vcol 串挂。
9. 导出检查：GLB 独立解析（面数/材质/贴图/绕序内向率/包围盒），Creator 工程预置场景/灯光/巡游/日志，1/2 键 A/B 对比。
10. 性能分档：样板合并材质约 12 个 DrawCall 量级、三角面预算 <15 万；全岛第二阶段按 DrawCall<80、透明层≤3 类分档，低端关水雾/减草簇。FPS/DrawCall 真值待用户 Creator 实测，不冒充。

## 五、AC 验收标准（施工前冻结）
AC1 原片哈希/ffprobe/20帧/联系表齐；AC2 A/B 同镜头同光位同分辨率渲染；AC3 样板同框含天空云海植被岩石海瀑布桥箱；AC4 瀑布无黑条纹（材质审计+渲染）；AC5 桥板有纵梁支撑、绳索锚固不穿柱（结构图+审计）；AC6 GLB 审计通过且无羊残留；AC7 Creator 隔离包可打开预置（E3 待用户实测标 UNVERIFIED）；AC8 Gemini 看图复审原文留痕且必须项清零；AC9 门禁+故障注入+哈希+检察官十条；AC10 不越权（正式工程零修改）。
