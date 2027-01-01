# 技能与学习使用账本 — YLJ-A8-VISUAL-SYSTEM-REBUILD-001 第一阶段

施工前已读审查仓库 `reports/技能与学习调用清单.md`（基线 b9fadb04…，4657 字节）。下表逐项记录：打开/调用、实际用在何处、具体改变、证据、未用原因。读过不等于用过；Gemini 认可不等于实测通过。

## 一、任务书点名 19 技能
| 技能 | 状态 | 实际用途与改变 | 证据 |
|---|---|---|---|
| ai-visual-director | 已打开 | 视觉路由核对：本轮为 Blender/Creator 程序化场景，非故事转视频管线；只取「先定视觉标准再施工」顺序，未用其分镜/角色流程 | PREFLIGHT-AND-STANDARDS.md 第四节 |
| yang-blender-vegetation | 已打开并用 | 树冠多叶簇分层（42 簇/棵、种子各异）、灌木/草簇交叉叶片基暗尖亮、根部接触 AO 暗盘、红色保留给信号故花避高饱和红 | scripts/build_sample.py tree/bush/tuft；renders/sample-a-veg_crates.png |
| yang-blender-qa-render-check | 已打开并用 | 同镜头同光位同分辨率对比、游戏距离看图、逐图查黑面/悬浮/穿插；五轮主镜头迭代亲眼验 | logs/build-a*.log；renders/ |
| yang-blender-uv-texture | 已打开并用 | 瀑布/天空/木纹/水雾/海面程序化贴图与 UV（瀑布 V 向滚动预留）、顶点色 sRGB→线性转换根治发白 | scripts/make_textures.py；textures/ |
| yang-blender-asset-optimization | 已打开并用 | 全样板合并为 12 个材质组、三角面预算 <15 万（A 实测见审计）、透明层限 falls/mist 两类 | scripts/audit_glb.py 输出 logs/audit-*.txt |
| yang-blender-export-cocos | 已打开并用 | 隔离导出 GLB、Y-up、仅选中网格、导出后独立解析审计（面数/材质/alpha/残留） | assets/visual-sample-{a,b}.glb；logs/audit-*.txt |
| game-visuals | 已打开并用 | 色板先行（6 色）、暖受光冷阴影、远景降饱和 | PREFLIGHT 第四节 1-4 |
| camera-lens-lut | 已打开未用 | 该技能为 ComfyUI 视频后期 LUT（需 Backlot 节点包），不适用于 Blender/Creator 场景样板；色彩改由 Standard 视图变换+调色板实现，不硬凑 | 本行即未用说明 |
| camera-control | 已打开（开头）并部分用 | 四个固定机位 + Creator 60 秒巡游路点（平滑插值）；正式相机手感（死区/前瞻）属冻结相机规则，本轮不改 | build_sample.py views；creator-project SceneTour.ts |
| cocos-creator | 已打开并用 | 基于用户实测过的 A8 Creator 包结构复制隔离工程，避免空场景；meta imported:false；场景/脚本引用审计 | creator-project/；logs/creator-audit.txt |
| cocos-creator-mobile-game | 已打开并用 | 设计分辨率 1280x720 预置、resources 加载 A/B、日志下载键、零编程操作说明 | creator-project/README-操作说明.md |
| yang-wechat-performance | 已打开并用 | DrawCall/三角/透明占比预算先行；FPS/DrawCall 真值标 UNVERIFIED 待用户 Creator 实测，不冒充 | reports/PERFORMANCE.md |
| myths-systematic-debugging | 已打开并用 | 发白根因定位为顶点色 sRGB 直写线性空间，整链修复非局部补丁；黑天/黑条纹根因见预检第三节 | logs/build-a2.log 前后对比 |
| defect-discovery | 已打开并用 | 交付前自查：泡沫盘 stepping-stone、前景沙地过量、瀑布被坡挡等五轮缺陷自查自修 | renders 迭代记录（logs/build-a3..a6.log） |
| myths-tdd-workflow | 已打开并用 | AC1-AC10 施工前冻结；GLB 审计脚本先于组包、故障注入证明审计会红 | PREFLIGHT 第五节；logs/fault-injection.txt |
| myths-verification-before-completion | 已打开并用 | 无新鲜证据不宣称完成；E2/E3/E4 分级不跨级 | TASK-RESULT-FINAL.md |
| proof_of_work | 已打开并用 | 哈希清单 SHA256SUMS、入仓后取回字节核对 | SHA256SUMS.txt |
| code-quality-gate | 已打开并用 | 写脚本（build_sample/SceneTour/audit）前查适用技能、交付前自查 | scripts/ |
| code-review-and-quality | 已打开并用 | 脚本自审：失败分支（加载失败日志）、状态清理（切换 A/B 先销毁旧岛） | creator-project SceneTour.ts |

另：superpowers-using-superpowers 入口已调用查表；brainstorming 跳过（老登任务书已定方向）；subagent 不代修代码（用户规矩）；TDD 只管代码/审计，视觉走参考图对照+Gemini 审图+用户裁决。

## 二、16 项学习经验对照（2026-12-31）
1. 色板先行区域色温 — 用：6 色调色板贯穿顶点色/贴图。
2. 暖光冷影双色阶 — 用（等效）：暖阳 (1,0.86,0.68)+冷蓝补光+顶点色顶暖底冷；卡通着色器本体属第二阶段，未在本样板引入新 shader。
3. 接触 AO 三区 — 用：树根苔藓暗盘、树冠/岩石/云底冷色。
4. 天空三区+雾+远景降饱和 — 用：渐变穹顶+雾色=地平线色+远浮岛降饱和。
5. 风场 — 未用：样板静态验证优先，风动 shader 属第二阶段全岛施工；草簇已预留基暗尖亮结构。
6. 云影 — 未用：需卡通着色器，同上。
7. 水五层 — 用：瀑布三层水帘+泡沫盘+水雾/飞溅面片，海面渐变+碎光。
8. 透光+边缘光 — 部分用：瀑布/水雾 emissive 兜底透亮；叶透光 shader 未引入。
9. 克制后期 — 用（原则）：不用 HBAO/重后期，Standard 视图变换；Creator 后期链第二阶段再议。
10. 机关反馈 — 未用：本轮纯视觉样板，不改机关逻辑（任务书禁止）。
11. 相机手感 — 未用：冻结相机规则不改；仅巡游展示。
12. UI 木框 — 未用：本轮无 UI 施工。
13. 设备分档 — 用：预算+分档建议，实测待用户 Creator。
14. 前 30 秒 — 未用：玩法节奏不在本轮授权内。
15. 变现不打断 — 未用：同上。
16. 合规 — 未用：提审事项不在本轮。

## 三、工具实际使用
Blender 4.2.0 无头（建模/材质/灯光/渲染/GLB 导出）、FFmpeg/ffprobe（原片核验抽帧）、Python+PIL（程序化贴图/审计/对比板）、Git/GitHub API（基线核验与入仓取回）、Gemini gemini-3-flash-preview（任务书+资料+真实画面审图，原文留痕 evidence/gemini/）。魔搭/腾讯云/Kaggle 本轮未用：本机可完成样板渲染，未产生付费/云费用，无需用户手动开机；全岛第二阶段若需大渲染再提前报备。
