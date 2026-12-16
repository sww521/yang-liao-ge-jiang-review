# 《羊了个犟》设计资料清理盘点清单（2026-12-17）

状态：**仅盘点，未删除、未修改任何工程/设计文件**（本清单为唯一新增文件）。等用户确认后再删；删除前另须 ChatGPT 审查撤销现行文件中的“保留不删”条款并同步引用。

## 识别结论（唯一现行基线）

- 第一关详细设计主入口：`reports/FIRST-LEVEL-DETAILED-DESIGN/00-第一关详细设计总索引.md`（R2，正文 01–10 + decisions/audit/research）
- 第一关产品总方案：`reports/FIRST-LEVEL-PRODUCT-V1/FIRST-LEVEL-PRODUCT-V1.0.md`（结项 `ed5f104f`；整合结项≠全部设计冻结）
- 爆款研究纲领：`reports/design-bible-v1.1/11_爆款机制与玩家喜爱因素深度研究补充纲领.md`
- 长期设计纲要：`reports/design-bible-v1.1/README.md` 及 00–08 分册
- 冻结决策原件：`reports/design-bible-v1.1/12_第一关产品设计决策记录YLJ-FL-PD-001.md`（FL-01~04）
- 仓库入口规则：`AGENTS.md`

## 计数

全仓文件 1025。设计类 198：类1 必须保留 55、类2 可以删除 63、类3 暂不能删除 80。非设计类不清理 827（工程代码/场景资源/测试验收证据/B1·B2a·B2b档案/ZIP·视频·日志/源码展开目录等，本次不逐个列）。198+827=1025。

分类口径：1=最新第一关设计/爆款研究/长期纲要/冻结决策/现行配套；2=已被现行基线完整替代；3=仍含现行未承接内容或性质不明。不得仅凭文件名判断，已读标题/开头并与 R2/总方案/FL-01~04 对照。

## 类1 必须保留（55）

### 仓库入口与长期规则/说明（README 过期段落需更新而非删除）（2）

- `AGENTS.md`
- `README.md`

### 设计纲领 V1.1 长期套装（02 与现行冲突时以 FL-01~04/总方案/详细设计为准）（7）

- `reports/design-bible-v1.1/00_产品定位与团队分工.md`
- `reports/design-bible-v1.1/01_核心玩法与系统规则.md`
- `reports/design-bible-v1.1/02_第一关完整玩法设计.md`
- `reports/design-bible-v1.1/03_第二三关与长期内容规划.md`
- `reports/design-bible-v1.1/04_Gemini反方审查与正式裁决.md`
- `reports/design-bible-v1.1/05_研发顺序与验收门槛.md`
- `reports/design-bible-v1.1/README.md`

### 11 号爆款研究长期必读纲领（1）

- `reports/design-bible-v1.1/11_爆款机制与玩家喜爱因素深度研究补充纲领.md`

### FL-01~04 冻结决策原件（1）

- `reports/design-bible-v1.1/12_第一关产品设计决策记录YLJ-FL-PD-001.md`

### 第一关产品总方案 V1.0 结项套装（ed5f104f，整合结项≠全部设计冻结）（6）

- `reports/FIRST-LEVEL-PRODUCT-V1/FIRST-LEVEL-PRODUCT-V1.0.md`
- `reports/FIRST-LEVEL-PRODUCT-V1/FIRST-LEVEL-DECISIONS-AND-CONSTRAINTS.md`
- `reports/FIRST-LEVEL-PRODUCT-V1/FIRST-LEVEL-PENDING-DECISIONS.md`
- `reports/FIRST-LEVEL-PRODUCT-V1/FIRST-LEVEL-CROSS-DOCUMENT-AUDIT.md`
- `reports/FIRST-LEVEL-PRODUCT-V1/FIRST-LEVEL-CHANGELOG.md`
- `reports/FIRST-LEVEL-PRODUCT-V1/FINAL-SUMMARY.md`

### 第一关详细设计 R2 现行正文与交接机制（唯一现行详细设计入口为 00 总索引）（12）

- `reports/FIRST-LEVEL-DETAILED-DESIGN/README.md`
- `reports/FIRST-LEVEL-DETAILED-DESIGN/00-第一关详细设计总索引.md`
- `reports/FIRST-LEVEL-DETAILED-DESIGN/01-总体玩法与完整流程.md`
- `reports/FIRST-LEVEL-DETAILED-DESIGN/02-总体地图与路线.md`
- `reports/FIRST-LEVEL-DETAILED-DESIGN/03-木箱与基础机关.md`
- `reports/FIRST-LEVEL-DETAILED-DESIGN/04-水闸晨钟与水系系统.md`
- `reports/FIRST-LEVEL-DETAILED-DESIGN/05-大鹅领地与行为系统.md`
- `reports/FIRST-LEVEL-DETAILED-DESIGN/06-救援终点与小羊羔系统.md`
- `reports/FIRST-LEVEL-DETAILED-DESIGN/07-回程护送与全关进度系统.md`
- `reports/FIRST-LEVEL-DETAILED-DESIGN/08-相机视觉UI音频与新手引导.md`
- `reports/FIRST-LEVEL-DETAILED-DESIGN/09-动画资源性能与微信包体.md`
- `reports/FIRST-LEVEL-DETAILED-DESIGN/10-设计变更记录与研发验收索引.md`

### 详细设计 decisions 四状态清单（4）

- `reports/FIRST-LEVEL-DETAILED-DESIGN/decisions/FROZEN-正式冻结规则.md`
- `reports/FIRST-LEVEL-DETAILED-DESIGN/decisions/APPROVED-已批准实施事项.md`
- `reports/FIRST-LEVEL-DETAILED-DESIGN/decisions/PROPOSED-设计提案.md`
- `reports/FIRST-LEVEL-DETAILED-DESIGN/decisions/OPEN-待裁决事项.md`

### 详细设计 audit 交叉审查证据（5）

- `reports/FIRST-LEVEL-DETAILED-DESIGN/audit/01-产品方案一致性审查.md`
- `reports/FIRST-LEVEL-DETAILED-DESIGN/audit/02-模块依赖与冲突审查.md`
- `reports/FIRST-LEVEL-DETAILED-DESIGN/audit/03-失败恢复与死档审查.md`
- `reports/FIRST-LEVEL-DETAILED-DESIGN/audit/04-性能与包体审查.md`
- `reports/FIRST-LEVEL-DETAILED-DESIGN/audit/05-完整交叉审查.md`

### 详细设计 research 技术预研（支撑 OPEN/S1）（6）

- `reports/FIRST-LEVEL-DETAILED-DESIGN/research/01-Cocos物理与机关.md`
- `reports/FIRST-LEVEL-DETAILED-DESIGN/research/02-动画与角色.md`
- `reports/FIRST-LEVEL-DETAILED-DESIGN/research/03-相机与渲染.md`
- `reports/FIRST-LEVEL-DETAILED-DESIGN/research/04-微信包体与加载.md`
- `reports/FIRST-LEVEL-DETAILED-DESIGN/research/05-目标设备与性能测试.md`
- `reports/FIRST-LEVEL-DETAILED-DESIGN/research/06-S1美术样板技术准备.md`

### 现行依据原件：资产总账/D1 基线/设计工程映射/统一玩法勘误裁决（8）

- `reports/project-management/YLJ-ASSET-LEDGER-01.md`
- `reports/core-feel-sandbox-v01-2026-12-12/D1-PRODUCT-BASELINE-REVIEW-2026-12-13.md`
- `reports/design-engineering-mapping/DESIGN-ENGINEERING-MAPPING.md`
- `reports/design-engineering-mapping/README.md`
- `reports/gameplay-v1.1.2-errata-2026-12-12/yang-liao-ge-jiang-gameplay-v1.1.2-errata.md`
- `reports/gameplay-v1.1.2-errata-2026-12-12/parts/part-density-standard.md`
- `reports/gameplay-v1.1.2-errata-2026-12-12/parts/part-official-docs-check.md`
- `reports/gameplay-v1.1.2-errata-2026-12-12/parts/part-rulings-errata.md`

### 五线研究事实证据源/唯一总索引（正文过时段落引用须以整合声明为准）（3）

- `reports/FIRST-LEVEL-PARALLEL-RESEARCH-01/D/FL-D-ANIMATION-INVENTORY.md`
- `reports/FIRST-LEVEL-PARALLEL-RESEARCH-01/E/FL-E-WECHAT-RULES.md`
- `reports/FIRST-LEVEL-PARALLEL-RESEARCH-01/FINAL-SUMMARY.md`

## 类2 可以删除（确认后删）（63）

### R2 重命名保留旧清单，已被 FIRST-LEVEL-DECISIONS-AND-CONSTRAINTS.md 替代（删前须撤销现行文件“保留不删”条款）（1）

- `reports/FIRST-LEVEL-PRODUCT-V1/FIRST-LEVEL-FROZEN-DECISIONS.md`

### 详细设计旧索引稿（约1.2KB），已被 R2 充实版正文全覆盖（删前须撤销保留条款并改 00/02 对旧09引用）（9）

- `reports/FIRST-LEVEL-DETAILED-DESIGN/01-总体地图与路线.md`
- `reports/FIRST-LEVEL-DETAILED-DESIGN/02-起点草原与新手教学.md`
- `reports/FIRST-LEVEL-DETAILED-DESIGN/04-水闸晨钟与水系联动.md`
- `reports/FIRST-LEVEL-DETAILED-DESIGN/06-救援终点与小羊羔.md`
- `reports/FIRST-LEVEL-DETAILED-DESIGN/07-回程护送与环境变化.md`
- `reports/FIRST-LEVEL-DETAILED-DESIGN/08-UI音效与反馈.md`
- `reports/FIRST-LEVEL-DETAILED-DESIGN/09-性能资源与包体约束.md`
- `reports/FIRST-LEVEL-DETAILED-DESIGN/archive/03-木箱与基础机关.md`
- `reports/FIRST-LEVEL-DETAILED-DESIGN/archive/05-大鹅领地与行为系统.md`

### 旧横向拖拽蓄力发射关卡及实施计划，已被 FL-02（拖拽/蓄力松手 REJECTED）与环岛救援护送替代（删前注意 README/P1 历史引用断链）（6）

- `design/第一关重设计方案-v8-2026-12-05.md`
- `plans/P1-实施计划-v1.2.md`
- `plans/P1-步骤4实施计划-v4.md`
- `plans/P1-步骤4实施计划-v5.md`
- `plans/P1-步骤4实施计划-v6.md`
- `plans/P1-步骤4实施计划-v7.md`

### 已被 R2/总方案承接的 12-14 快照与水闸/四机关/绿色平台方案（5）

- `reports/LEVEL1-GREEN-PLATFORM-AND-3D-ART-PLAN-2026-12-14.md`
- `reports/LEVEL1-RING-ISLAND-STATUS-AND-GREYBOX-GAPS-2026-12-14.md`
- `reports/LEVEL1-SLUICE-GREYBOX-PLAN-REVISION2-2026-12-14.md`
- `reports/LEVEL1-SLUICE-UNIFICATION-AND-GREYBOX-PLAN-2026-12-14.md`
- `reports/YLJ006-STAGE1-GAMEPLAY-IMPLEMENTATION-PLAN.md`

### 旧浮岛/四区/旧横版期方案，已被环岛 R2-01/02/03 替代（9）

- `reports/level1-floater-map-2026-12-09.html`
- `reports/level1-four-zone-layout-2026-12-09.html`
- `reports/level1-four-zone-layout-plan-2026-12-09.md`
- `reports/level1-complete-3d-scene-plan-2026-12-10.md`
- `reports/level1-art-upgrade-plan-2026-12-09.md`
- `reports/level1-phase2-resource-plan-2026-12-09.md`
- `reports/phase2-3-level-adjustment-proposal-2026-12-09.md`
- `reports/phase2-l2l6-keep-2hp-proposal-2026-12-09.md`
- `reports/phase3-l10-redesign-proposal-2026-12-09.md`

### 灰盒玩法迭代稿 v0.1~v0.3.3，已被 v0.3.4裁决→纲领V1.1→总方案/R2 逐级替代（22）

- `reports/graybox-v01-2026-12-12/yang-liao-ge-jiang-graybox-v0.1.md`
- `reports/graybox-v02-2026-12-12/yang-liao-ge-jiang-graybox-v0.2.md`
- `reports/graybox-v03-2026-12-12/yang-liao-ge-jiang-graybox-v0.3.md`
- `reports/graybox-v031-2026-12-12/yang-liao-ge-jiang-graybox-v0.3.1.md`
- `reports/graybox-v032-2026-12-12/yang-liao-ge-jiang-graybox-v0.3.2.md`
- `reports/graybox-v033-2026-12-12/yang-liao-ge-jiang-graybox-v0.3.3.md`
- `reports/graybox-v01-2026-12-12/parts/line-a-controls.md`
- `reports/graybox-v01-2026-12-12/parts/line-b-map.md`
- `reports/graybox-v01-2026-12-12/parts/line-c-systems.md`
- `reports/graybox-v01-2026-12-12/parts/line-d-tech.md`
- `reports/graybox-v02-2026-12-12/parts/line-a-controls.md`
- `reports/graybox-v02-2026-12-12/parts/line-b-map.md`
- `reports/graybox-v02-2026-12-12/parts/line-c-systems.md`
- `reports/graybox-v02-2026-12-12/parts/line-d-tech.md`
- `reports/graybox-v03-2026-12-12/parts/line-a-controls.md`
- `reports/graybox-v03-2026-12-12/parts/line-b-map.md`
- `reports/graybox-v03-2026-12-12/parts/line-c-systems.md`
- `reports/graybox-v03-2026-12-12/parts/line-d-tech.md`
- `reports/graybox-v031-2026-12-12/parts/line-a-controls.md`
- `reports/graybox-v031-2026-12-12/parts/line-b-map.md`
- `reports/graybox-v031-2026-12-12/parts/line-c-systems.md`
- `reports/graybox-v031-2026-12-12/parts/line-d-tech.md`

### 第一关布局迭代稿，地图路线由 R2-02 承接（5）

- `reports/core-feel-sandbox-v01-2026-12-12/LEVEL1-LAYOUT.md`
- `reports/core-feel-sandbox-v01-2026-12-12/LEVEL1-LAYOUT-V2.md`
- `reports/core-feel-sandbox-v01-2026-12-12/LEVEL1-LAYOUT-V3.md`
- `reports/core-feel-sandbox-v01-2026-12-12/LEVEL1-LAYOUT-V4.md`
- `reports/core-feel-sandbox-v01-2026-12-12/LEVEL1-LAYOUT-FINAL-CANDIDATE.md`

### 旧拉放/蓄力控制模型方案，已被 D1+FL-02 替代（拉放发射 REJECTED）（3）

- `reports/core-feel-sandbox-v01-2026-12-12/D0-REVIEW.md`
- `reports/core-feel-sandbox-v01-2026-12-12/STAGE3-CORE-FEEL-PLAN.md`
- `reports/core-feel-sandbox-v01-preparation-2026-12-12/core-feel-sandbox-v01-preparation.md`

### 第一关蓝图/路线图/映射旧版，已被总方案V1.0+R2/深度修订版替代（3）

- `reports/d1-prototype/FIRST-LEVEL-PRODUCT-BLUEPRINT-V1.md`
- `reports/d1-prototype/FIRST-LEVEL-ROUTE-CONNECTION-MAP.md`
- `reports/d1-prototype/DESIGN-ENGINEERING-MAPPING.md`

## 类3 暂不能删除（80）

### 纲领内快照/手册/账本/清单：承接未逐项对账（06工程快照、07执行手册、08决策账本、清单已过期缺11/12号须重生成）（4）

- `reports/design-bible-v1.1/06_当前工程状态与风险.md`
- `reports/design-bible-v1.1/07_Muse执行手册与交接指令.md`
- `reports/design-bible-v1.1/08_设计决策账本与待定项.md`
- `reports/design-bible-v1.1/文件清单与SHA256.md`

### 12号整理版，属结项8文件套装且被审查范围引用，解除引用前不删（1）

- `reports/FIRST-LEVEL-PRODUCT-V1/YLJ-FL-PD-001.md`

### 五线研究 A-E 规格细节未逐项承接进 R2（A逐区/0.7纪律/验收13步、B CC0逐件/色板/S1-S5、C坐标/T1-T9/反馈表、D27项矩阵/仲裁、E3.2MB分配/加载/风险/S1-S12）；含 FL-01/04 已否决段落引用须避开（23）

- `reports/FIRST-LEVEL-PARALLEL-RESEARCH-01/A/FL-A-LEVEL-DESIGN.md`
- `reports/FIRST-LEVEL-PARALLEL-RESEARCH-01/A/FL-A-LEVEL-FLOW.md`
- `reports/FIRST-LEVEL-PARALLEL-RESEARCH-01/A/FL-A-LEVEL-AREA-SPEC.md`
- `reports/FIRST-LEVEL-PARALLEL-RESEARCH-01/A/FL-A-LEVEL-MECHANISM-SPEC.md`
- `reports/FIRST-LEVEL-PARALLEL-RESEARCH-01/A/FL-A-LEVEL-ACCEPTANCE.md`
- `reports/FIRST-LEVEL-PARALLEL-RESEARCH-01/B/FL-B-ART-DIRECTION.md`
- `reports/FIRST-LEVEL-PARALLEL-RESEARCH-01/B/FL-B-ENVIRONMENT-SPEC.md`
- `reports/FIRST-LEVEL-PARALLEL-RESEARCH-01/B/FL-B-ASSET-INVENTORY.md`
- `reports/FIRST-LEVEL-PARALLEL-RESEARCH-01/B/FL-B-MATERIAL-LIGHTING-GUIDE.md`
- `reports/FIRST-LEVEL-PARALLEL-RESEARCH-01/B/FL-B-ART-ACCEPTANCE.md`
- `reports/FIRST-LEVEL-PARALLEL-RESEARCH-01/C/FL-C-UI-FLOW.md`
- `reports/FIRST-LEVEL-PARALLEL-RESEARCH-01/C/FL-C-UI-LAYOUT.md`
- `reports/FIRST-LEVEL-PARALLEL-RESEARCH-01/C/FL-C-TUTORIAL-FLOW.md`
- `reports/FIRST-LEVEL-PARALLEL-RESEARCH-01/C/FL-C-FEEDBACK-SPEC.md`
- `reports/FIRST-LEVEL-PARALLEL-RESEARCH-01/C/FL-C-UI-ACCEPTANCE.md`
- `reports/FIRST-LEVEL-PARALLEL-RESEARCH-01/D/FL-D-ACTION-MATRIX.md`
- `reports/FIRST-LEVEL-PARALLEL-RESEARCH-01/D/FL-D-STATE-TRANSITION.md`
- `reports/FIRST-LEVEL-PARALLEL-RESEARCH-01/D/FL-D-RESOURCE-GAP.md`
- `reports/FIRST-LEVEL-PARALLEL-RESEARCH-01/D/FL-D-ANIMATION-ACCEPTANCE.md`
- `reports/FIRST-LEVEL-PARALLEL-RESEARCH-01/E/FL-E-ASSET-BUDGET.md`
- `reports/FIRST-LEVEL-PARALLEL-RESEARCH-01/E/FL-E-LOADING-STRATEGY.md`
- `reports/FIRST-LEVEL-PARALLEL-RESEARCH-01/E/FL-E-PERFORMANCE-RISK.md`
- `reports/FIRST-LEVEL-PARALLEL-RESEARCH-01/E/FL-E-PERFORMANCE-ACCEPTANCE.md`

### 吸引力留存/机关布局/完整体验整合/根纲要对齐：R2 只吸收方向或未承接工程阶段判定（5）

- `reports/YLJ006-FIRST-LEVEL-ATTRACTION-RETENTION-RESEARCH.md`
- `reports/YLJ006-MECHANICS-AND-LEVEL-LAYOUT-RESEARCH.md`
- `reports/YLJ006-FIRST-LEVEL-COMPLETE-EXPERIENCE-INTEGRATION.md`
- `reports/YLJ006-ROOT-BIBLE-ALIGNMENT-AND-STAGE1-REVISION.md`
- `reports/P1-步骤4-阶段5-检查点与留存设计分析-2026-12-06.md`

### 美术/音效/分享/通关页/好友挑战/擂台等方案细节未逐项承接或未裁决（12）

- `reports/level1-art-quality-upgrade-plan-2026-12-11.md`
- `reports/level1-art-sample-plan-2026-12-09.md`
- `reports/level1-art-sample-progress-review-2026-12-09.md`
- `reports/level1-art-upgrade-full-plan-2026-12-09.md`
- `reports/level1-bug12-art-final-report-2026-12-09.md`
- `reports/level1-stage2-visual-sample-2026-12-10.md`
- `reports/level1-audio-risk-revision-draft-2026-12-10.md`
- `reports/level1-character-sound-plan-2026-12-09.md`
- `reports/level1-charge-share-design-2026-12-10.md`
- `reports/level1-complete-page-design-2026-12-10.md`
- `reports/level1-friend-challenge-scoring-2026-12-10.md`
- `reports/level1-arena-feasibility-2026-12-10.md`

### 跳跃反馈/生命感/尘土/赌气坐姿：用户生命感质量要求相关，效果未落地或只部分承接（11）

- `reports/level1-jump-feedback-spec-2026-12-09.md`
- `reports/level1-sheep-liveliness-motion-upgrade-2026-12-10.md`
- `reports/level1-polish-sprint-dust-trail-2026-12-10.md`
- `reports/line-d-sheep-jump-lifelessness-diagnosis.md`
- `reports/review-round3-revision-2026-12-11/line-d-sheep-jump-lifelessness-diagnosis.md`
- `reports/jump-lifelikeness-sample-2026-12-11/dust-recipe.md`
- `reports/jump-lifelikeness-sample-2026-12-11/dust-summary.md`
- `reports/jump-lifelikeness-sample-2026-12-11/jump-sample-comparison.md`
- `reports/jump-lifelikeness-split-2026-12-11/d2-dust-cocos/d2-dust-cocos-particle-plan.md`
- `reports/jump-lifelikeness-split-2026-12-11/d2-dust-cocos/dust-blender-to-cocos-mapping.md`
- `reports/level1-sulk-pose-feasibility-2026-12-10.md`

### 相机未决清单多副本内容不完全相同，删前须定哪份为准（3）

- `reports/line-d-camera-open-questions.md`
- `reports/line-e-camera-open-questions.md`
- `reports/review-round3-revision-2026-12-11/line-e-camera-open-questions.md`

### 性能包体调查原件，R2-09/E线估算来源未核对承接（2）

- `reports/level1-performance-package-investigation-2026-12-09.md`
- `reports/d1-prototype/WECHAT-MINI-GAME-PERFORMANCE-BUDGET.md`

### 灰盒裁决稿 V0.3.4 及勘误：决策链原件含已被否决拉放模型，删前须确认归档方式（2）

- `reports/graybox-v034-foundation-decisions-2026-12-12/yang-liao-ge-jiang-graybox-v0.3.4.md`
- `reports/graybox-v034-foundation-decisions-2026-12-12/errata-v0.3.4.md`

### D1/犟住/顶撞/C′/灰盒物理技术设计：R2 未承接，现行物理边界依据（9）

- `reports/core-feel-sandbox-v01-2026-12-12/D1-TECH-DESIGN.md`
- `reports/d1-prototype/BRACE-PHYSICS-DESIGN.md`
- `reports/d1-prototype/ORDINARY-COLLISION-PHYSICS-DESIGN.md`
- `reports/d1-prototype/ORDINARY-COLLISION-PHYSICS-SEQUENCE.md`
- `reports/d1-prototype/C-PRIME-FEASIBILITY-REVIEW.md`
- `reports/d1-prototype/FIRST-LEVEL-GREYBOX-TECHNICAL-PLAN.md`
- `reports/d1-prototype/FIRST-LEVEL-PHYSICS-AND-MECHANISM-PLAN.md`
- `reports/d1-prototype/FIRST-LEVEL-PHYSICS-RISK-COMPARISON.md`
- `reports/d1-prototype/FIRST-LEVEL-TECHNICAL-FEASIBILITY-REVIEW.md`

### Reset/水闸双路线/场景架构原件：对应 OPEN 未裁决（3）

- `reports/d1-prototype/FIRST-LEVEL-RESET-AND-RESOURCE-STATE-DESIGN.md`
- `reports/d1-prototype/FIRST-LEVEL-SLUICE-DUAL-ROUTE-STATE.md`
- `reports/d1-prototype/FIRST-LEVEL-SCENE-AND-NODE-ARCHITECTURE.md`

### 动作盘点/蓬松羊表现与动画清单/美术布局决策/AI工具调查：只部分承接或性质待定（5）

- `reports/core-feel-sandbox-v01-2026-12-12/ANIMATION-INVENTORY.md`
- `reports/蓬松羊角色表现设计与技术实施计划-2026-12-06.md`
- `reports/蓬松羊V2/ANIMATION-LIST.md`
- `reports/v040-review-round2-2026-12-11/art-layout-decisions.md`
- `reports/羊了个犟-AI游戏开发工具适配性调查报告-v1.md`

## 删除前置条件（重要）

1. 类2 中详细设计旧索引稿与旧冻结清单：现行 README/00/10/CHANGELOG 明文“保留不删”，且 00/02 仍引用旧09。须先经审查批准撤销条款、改引用，再删。
2. 类2 中 design/plans 旧方案仍被根 README 与 P1 历史报告引用，删时同步改索引或明确接受历史断链。
3. 类3 须逐项承接对账（承接进现行正文或裁决放弃）后才能转类2，不整批删。
4. 本地副本无 .git，删除只能在远端仓库执行并保留 Git 历史；删前确认远端文件与 Commit。
5. 工程代码、场景、Prefab/GLB/Meta、物理、测试验收证据、B1/B2a/B2b 档案一律不在清理范围。
