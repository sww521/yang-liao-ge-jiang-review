# 《羊了个犟》顶撞收益与爆发连通隔离候选 formal-top-hit-burst-001

> 本目录是 YLJ-V14-TOPHIT-BURST-001（含 R1 整体补正）建成的**隔离候选工程**，位于审查仓库 `reports/FORMAL-INTEGRATION-V14-001/formal-top-hit-burst-001/`，不是正式工程。本候选仅隔离验证，不等于正式工程已合并；未经用户另行明确批准，不得合并、替换或覆盖正式工程，不得发布、提审或上线。

## 当前状态（与生产配置一致）

- **topHit 已启用**：普通顶撞收益、冲量与木箱结算已从生产接触入口接通，爆发已完整连通（输入→扣气→真实物理位移）。
- 犟气：初始 **30**、上限 100、爆发消耗 **60**。开局气不足爆发会被拒绝并显示「气不足」，这是预期行为；必须**先通过顶撞积气**达到 60 以上，再验证成功爆发（准确扣 60、真实窜出、不返气）。
- 普通顶撞：移动接触自动触发，无顶撞按钮；同一目标收益递减 8/7.5/7/6.5/6/5.5、最低 5；收益/冲量/木箱结算统一受 650ms 门控；爆发不占该冷却。
- 目标识别：棕色木箱 **LightCrate**（2kg，轻物，右前方）；灰蓝大块 **MediumBlock**（8kg，中型物，左后方，全速撞才结算）；黄色方块 **DynamicCube**（未分类，撞了不涨气）；四面墙为固定障碍（不涨气）。LightCrate/MediumBlock 是隔离验证夹具，不是正式第一关箱体规格冻结。
- 犟住有效抵抗耗气：算法已实现（10/s），但生产环境无外力来源，**真机 UNVERIFIED/OPEN**，不要把「犟住+摇杆」当有效抵抗验收。
- 检查点：快照字段仍 **OPEN** 并明确阻断，不验收完整恢复。
- HUD 气量显示一位小数（如 qi=38.0），顶撞/拒绝有可见文字反馈。

## 引擎与入口

- 引擎：Cocos Creator **3.8.6**，请用 3.8.6 打开，不要用其他版本打开后保存。
- 唯一场景入口：`assets/Integration.scene`；生产入口组件 `assets/scripts/d1/ProductionAssembly.ts`。
- 生产配置唯一来源：`assets/scripts/production/ProductionConfig.ts` 的 `topHitBurstActionParams()`（数值来自已裁决 OPEN-14 配置）。
- 正式资源：`assets/resources/sheep/fluffy-sheep-v2.glb`（占位蓬松羊，非美术定版）与 `assets/resources/white.png`；resources 分包为临时方案，未冻结为永久架构。
- `diagnostics/` 与 `archive/` 在 `assets/` 之外，不参与正式构建；不要移回 assets。诊断验收包 `preview-diagnostic-top-hit-burst-001.zip`（键盘+RESET按钮）与正式包物理隔离，正式构建不含诊断入口。

## 横屏配置

- `build-templates/wechatgame/game.json` 为 `"deviceOrientation": "landscape"`（1280×720 横屏），且无空 workers 字段。
- 构建后必须核对产物 `game.json` 横屏一致；模板正确不等于产物正确。

## 打开、预览、构建步骤（Windows，零编程基础版）

1. 解压候选 ZIP 得到 `formal-top-hit-burst-001` 文件夹，放在不含中文和空格的路径下。
2. Cocos Creator 3.8.6 导入该文件夹，等首次导入缓存生成完成。
3. 双击 `assets/Integration.scene` 打开唯一场景。
4. 「项目 → 项目设置 → 功能裁剪」物理引擎选 **bullet**（不要 builtin）。
5. 预览：应看到羊、左摇杆、JUMP/BURST/BRACE 按钮，标签 `qi=30.0`。先撞棕色木箱积气，再验爆发；桌面预览用诊断包（WASD/方向键、空格跳、Shift 爆发、F 犟住、R 重置）。
6. 微信构建按审查仓库构建设置固定清单 B 方案（分离引擎关、引擎原生代码分包开、Wasm3D 物理开、resources 小游戏分包、Bullet、横屏、仅 Integration、调试关），构建后核对 game.json，再开发者工具导入、扫码真机。
7. 不要新建场景替代 Integration.scene，不要改 `.meta` UUID。

## 门禁与证据

- 机器门禁：审查仓库 `reports/FORMAL-INTEGRATION-V14-001/evidence/top-hit-burst-r1-001/gate-check-top-hit-burst.sh`，退出码 0 才算通过。
- E2 证据：同目录 `e2-tests/` 与原始日志；执行报告 `执行报告R1.md`。E2 只证明逻辑与静态配置，不证明 Creator 构建或真机。
- 真机验收说明：`evidence/top-hit-burst-001/真机验收说明.md`（一轮测完，日志回传判定）。

## 证据等级与未验证项

- E2（Node 自动化）：已跑，见证据目录原始日志。
- E3（Creator 预览/构建）、E4（微信开发者工具与真机）、主包/总包体积：**UNVERIFIED**，待用户实测与构建后逐文件核算（主包≤3,500,000 字节、总量≤31,457,280 字节）。
- OPEN：犟住有效抵抗真机耗气、检查点快照字段、音频清单、resources 永久分包架构、羊步态与生命感、S1 美术定版。均未裁决或未实施，不要在本工程自行补上。
