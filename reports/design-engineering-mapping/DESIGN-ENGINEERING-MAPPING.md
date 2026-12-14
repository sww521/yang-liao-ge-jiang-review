# 设计总纲—现有工程映射与研发任务清单（深度修订版，2026-12-14）
依据 reports/design-bible-v1.1/（Commit 66ac8856）只读核对Review仓库。原版 reports/d1-prototype/DESIGN-ENGINEERING-MAPPING.md（Commit d1c2b00f）保留为审查历史，不删除。本版移至独立目录 reports/design-engineering-mapping/。

## 一、证据等级（恢复V1.1正式定义，不得更改）
|等级|正式定义|可声称|
|---|---|---|
|E0|设计构想|仅提出方案|
|E1|静态代码/资源审查|结构或代码静态符合|
|E2|Node/自动化测试|指定自动化用例通过|
|E3|Cocos Creator 3.8.6 + Bullet实测|对应引擎场景实测通过|
|E4|微信开发者工具/真机|对应平台通过|
|E5|真实玩家体验|体验目标经玩家验证|
不得跨级宣称。隔离原型E3≠正式场景E3，更≠E4/E5。

### 证据等级修正对照表（旧版错误→本版）
|对象|旧版误标|本版正确|依据|
|---|---|---|---|
|D1 A-E|E2|E3|Creator3.8.6+Bullet第三轮全PASS，1890步，日志evidence/creator-run-2026-12-14-fixed.log|
|C11/C12|E2|E3|Creator+Bullet实测PASS，Commit 566496898265e73d114ffe251487cb5ec9acb6d5，冻结|
|C01-C10|E1|E2|Node 47PASS/0FAIL（未独立复跑）；Creator未实测，整体UNVERIFIED|
|v1.1.4|E2部分（笼统）|逐项：模型显示证据不足待验证（见§七降级）/动画未播放UNVERIFIED/性能UNVERIFIED/B级6PASS·14UNVERIFIED|纲领06§3-4|
|正式工程YLJ-001|E0|未知/未验证|保护零访问，不得推断|
|旧沙盒YLJ-003|E1/E2历史|历史行为记录待验证（原始日志未保存，见§七）|不作当前系统证据|

## 二、工程路径与模块映射表（11模块深度）
### 1. 羊模型及动画
- 设计：高品质毛绒3D、斜俯视、生命感（用户原话：蹦跳不自然太呆板站着不动像死物，须精致）。
- 工程：YLJ-002 v1.1.4测试工程，GLB可导入，Prefab路径sheep/fluffy-sheep-runtime，缩放候选60.71；纲领06§3。
- 历史记录曾报告模型显示，但当前映射审查未找到对应原始Creator截图或日志，显示证据待验证，不得写成已实现并确认显示。未实现：动画未播放，日志动画State不存在（idle/charge/sprint/landing/respawn_sheepish/intro .animation）；.cconb内部裸名vs meta展示名、intro clip引用null待查。
- 证据：显示证据不足待验证，动画UNVERIFIED。复用：模型资源可复用；改造：SkeletalAnimation挂载/clips/state映射须Creator实测打印clips/_nameToState；重开发：生命感动画层（蓄力/空中/耳尾/落地/待机）未开发。
- 验收：Creator日志打印运行时clips与state，idle/sprint/charge/landing实际播放截图+日志，E3。

### 2. 主角移动、输入、跳跃、相机
- 设计：唯一操作者，移动/跳跃/顶撞/爆发/犟住，短跳无二段跳历史基线，落点可读（纲领01§1§4，TBD-008数值未冻结）。
- 工程：D1隔离creator-physics-test（Motor平地/斜坡A组E3）、旧沙盒滑行、creator-c01-c10-test最小Motor钳制候选（E2）。
- 已实现：隔离Motor移动、固定步、摇杆/按钮逻辑Node。缺：正式场景移动/跳跃/地面检测/相机边界/多点触控实测。
- 复用：固定步骨架、Motor思路；改造：钳制边界/穿透阈值0.02m；重开发：正式输入与相机。
- 验收：Creator正式灰盒移动跳跃落点日志+截图E3，微信真机E4。

### 3. 木箱、顶撞、冲量、碰撞
- 设计：普通顶撞自动触发、脚本唯一主动推动C′候选、重箱压P1、不可推入死角。
- 工程：creator-collision-test（C11/C12 E3冻结）、creator-c01-c10-test（reports/d1-prototype/creator-c01-c10-test/assets/scripts/SettlementLedger.ts、reports/d1-prototype/creator-c01-c10-test/assets/scripts/CollisionSettlementScene.ts，Commit fbe2fdf37e9ac5854b29840dfacda6d84c2d3772/e6b08293a5a60823cd167a98b3f792a3b6ac0663，E2）、creator-physics-test C组推箱E3隔离。
- 已实现：Group/Mask分离(1/2/4/8)、BoxEntity+BoxSense子节点Trigger、父子同步偏差0、账本冷却逻辑Node47PASS。缺：C01持续接触/C07冲量Creator实测、C′整体、正式场景。
- 复用：分离结构冻结复用；改造：C01穿透阈值恢复0.02、C07 awakeBefore施力前、C01质量进PASS三项退回；重开发：正式顶撞手感。
- 验收：三项修复→E1/E2审查→批准Creator实测日志E3。

### 4. P0/P1/P2踏板
- 设计：P0教学观察、P1重箱持续压约2秒、P2联动解锁汇合W1（GD-005）。
- 工程：仅设计文档（纲领02§5、蓝图），无代码。证据E0。全部重开发。验收：压住计时/一次性保护/Reset同步Creator实测E3。

### 5. 弹簧
- 设计：弹簧/木桥区教学弹性跨越、安全失败恢复、支线捷径。
- 工程：仅设计，历史储备。E0。重开发。验收：弹射落点可读、失败恢复E3。

### 6. 水闸W0-W3
- 设计：W0锁定低水位→W1解锁汇合→W2高水位→W3泄洪中水位；爆发/机械双路线，机械必须完整（GD-003/004）。
- 工程：状态设计文档（FIRST-LEVEL-SLUICE-DUAL-ROUTE-STATE.md等），无实现。E0。重开发（状态机唯一事实源）。验收：双路线通关、W0-W3反馈、Reset同步E3。

### 7. 浮台、浮木
- 设计：浮台去程高水位、浮木回程中水位，停靠/落点明确，统一状态复位（GD-008）。
- 工程：仅设计；D1 D组Kinematic平台承载E3隔离可参考。E0（平台承载隔离E3）。改造复用Kinematic承载思路，重开发浮台浮木。验收：运动停靠碰撞复位一致E3。

### 8. 大鹅G0-G4
- 设计：G0巡逻G1察觉G2调查G3追逐G4返回，预警可读、绕行脱离、不堵死唯一通路（GD-007，TBD-009阈值未定）。
- 工程：仅设计。E0。重开发。验收：五状态可观察闭环、不堵通路E3，体验E5。

### 9. 检查点、Reset、重生
- 设计：检查点/重生/相机/物理一致，永久进度不丢，Reset防刷（纲领01§3）。
- 工程：账本Reset逻辑Node（C08候选），无正式实现。E2逻辑/正式UNVERIFIED。改造账本，重开发状态机六情形（停稳/掉沟/超时/重试/整关重开/检查点重生）。验收：Reset账本实测、视觉碰撞位置触发器四一致E3。

### 10. 犟气与Q12
- 设计：已确认首次8、第二次7.5、冷却650ms、持续接触只计一次、犟住不产气；其余未冻结（TBD-001~007）。
- 工程：SettlementLedger.ts Node实现已确认部分。E2。复用账本骨架，数值待裁决不得硬编码正式经济。验收：经济模拟冻结→实测收益/冷却/HUD可读E3/E5。

### 11. 第一关去程、终点、变化式回程
- 设计：环形主路线+内圈捷径+支线，七区，晨钟终点，W2→W3回程至少两项实质变化，5-15分钟（纲领02）。
- 工程：蓝图/布局文档，旧灰盒历史方案，无可玩完整关。E0。重开发灰盒闭环。验收：双路线通关、回程差异、失败恢复E3，真机E4，玩家时长E5。

## 三、历史工程方案映射
|工程|可复用|仅历史参考|与V1.1冲突|证据不足|
|---|---|---|---|---|
|旧P1灰盒|检查点/移动浮岛思路|3960宽、4区域、发射次数评星|发射物理vs斜俯视3D冒险，不得直接作首关|完整映射未做TBD-011|
|旧沙盒YLJ-003|滑行手感、Q12逻辑|拖动发射方案|旧操作方案已被D1基准取代|正式可用性|
|D1 YLJ-004|固定步、Motor、sweep、Kinematic承载|隔离夹具数值|无（隔离不等于正式）|正式场景|
|C01-C10|账本、仲裁候选、三点采样|夹具候选参数|三项退回未修|Creator实测|
|C11/C12|分离结构冻结|—|无|正式场景整合|
|v1.1.4 YLJ-002|历史报告曾称羊模型显示（原始截图/日志未找到，待验证）、场景节点|B级报告|动画未播放|性能/真机|
|正式YLJ-001|未知|—|未知|保护零访问，全部未知|

## 四、历史方案冲突表（四类区分，不自行选择）
|事项|A已裁决|B未冻结|C历史参考|D待ChatGPT裁决|
|---|---|---|---|---|
|Reset犟气/Q12/冷却|防刷、永久进度不丢|保留策略TBD-007|旧摘要曾写保留|待ChatGPT裁决（经济模拟非既定前置，见§七）|
|爆发消耗|机械路线保底、不死档|消耗/清零TBD-003|历史100清零草案|完整资源模拟裁决|
|单关时长|5-15分钟用户确认|首关具体目标|旧首关5-8/6.5-8|真实玩家测量定|
|发射物理vs斜俯视|斜俯视3D冒险方向|最终映射TBD-011|3960宽发射评星|映射表审查裁决|
|伙伴同行|首关不同行GD-001|后续登场TBD-010|旧伙伴同行方案|后续关卡设计|

## 五、研发依赖和并行任务表
|任务|依赖|可并行|须审查/授权|
|---|---|---|---|
|C01-C10三项退回修复|无|与羊动画诊断并行（隔离）|修复后E1/E2审查|
|C01-C10静态审查|三项修复+ZIP核验|—|ChatGPT审查，批准才Creator实测|
|羊动画诊断|Creator实测环境|与C01-C10并行|诊断报告审查|
|基础移动/碰撞/地面|动画+Motor钳制|部分并行|隔离E3后申请正式|
|第一关机关灰盒|移动碰撞+数值部分冻结|机关可分项隔离并行|灰盒方案审查|
|完整第一关|机关灰盒+检查点Reset|—|Gemini压力测试+ChatGPT裁决|
|正式场景整合|完整灰盒E3|—|用户明确授权YLJ-001|
|微信构建真机|正式整合|—|E4验收，性能实测|

## 六、自查与声明
自查：证据等级已恢复正式定义并逐项重标；11个模块均已梳理设计目标、当前工程状态、证据等级、缺失项、复用或重开发边界及验收要求；对尚无实现代码的模块明确标注为仅设计或未实现，不虚构工程路径和Commit；历史映射与冲突四类齐全；依赖并行明确；未夸大完成度，未知写未知，未实测写UNVERIFIED。
明确声明：本次没有修改任何代码、资源和受保护工程（YLJ-001/002/003、D1、C11/C12均未动），只修订映射文档并移至独立目录，旧版保留历史。完成后暂停等待ChatGPT审查，不自行开始下一阶段。

## 七、第三轮修订（Commit 34f8313d审查退回）
### 精确路径映射（仓库 sww521/yang-liao-ge-jiang-review，main）
|模块|工程目录/具体文件|Commit|报告/日志|实际功能|复用边界|
|---|---|---|---|---|---|
|羊动画|未找到实现文件（YLJ-002保护，未访问）；报告 reports/蓬松羊动画State全部不存在-专项只读排查-2026-12-08.md|未记录完整SHA|同左|仅诊断|诊断可复用，动画未实现|
|移动输入|reports/d1-prototype/creator-physics-test/assets/scripts/PhysicsTestScene.ts；reports/d1-prototype/d1-core.ts|47635e978e0d8866fa1bbaba4f57d2aa31e4dd2d（收尾）|creator-physics-test/evidence/creator-run-2026-12-14-fixed.log|隔离Motor/固定步|思路复用，非正式移动|
|木箱碰撞|reports/d1-prototype/creator-collision-test/assets/scripts/CollisionProbeScene.ts；reports/d1-prototype/creator-c01-c10-test/assets/scripts/SettlementLedger.ts、reports/d1-prototype/creator-c01-c10-test/assets/scripts/CollisionSettlementScene.ts|C11/C12日志566496898265e73d114ffe251487cb5ec9acb6d5；C01-C10源码fbe2fdf37e9ac5854b29840dfacda6d84c2d3772/ZIP e6b08293a5a60823cd167a98b3f792a3b6ac0663|creator-collision-test/evidence/creator-run-2026-12-14-c11c12-final.log；creator-c01-c10-test/evidence/node-test-2026-12-14.log|分离结构E3；账本E2|分离冻结复用；账本待实测|
|P0/P1/P2|未找到实现文件|—|reports/design-bible-v1.1/02_第一关完整玩法设计.md|仅设计E0|重开发|
|弹簧|未找到实现文件|—|同上|仅设计E0|重开发|
|水闸W0-W3|未找到实现文件|—|reports/d1-prototype/FIRST-LEVEL-SLUICE-DUAL-ROUTE-STATE.md|状态设计E0|重开发|
|浮台浮木|未找到实现文件（Kinematic承载在PhysicsTestScene.ts D组）|同D1|fixed.log|隔离承载E3|思路参考|
|大鹅G0-G4|未找到实现文件|—|纲领02|仅设计E0|重开发|
|检查点Reset|reports/d1-prototype/creator-c01-c10-test/assets/scripts/SettlementLedger.ts（账本逻辑）|fbe2fdf37e9ac5854b29840dfacda6d84c2d3772|node-test日志|E2逻辑|改造，正式未实现|
|犟气Q12|同SettlementLedger.ts|同上|同上|8/7.5/650ms逻辑E2|数值未冻结部分不得硬编码|
|第一关|未找到可玩实现文件|—|reports/d1-prototype/FIRST-LEVEL-PRODUCT-BLUEPRINT-V1.md|蓝图E0|重开发灰盒|
完整SHA未记录处明确标注，不以短SHA冒充完整。

### 证据复核降级
- v1.1.4模型显示：纲领06断言“已能显示”，但仓库内未找到对应Creator原始日志/截图路径（检测报告v1.1.4为工具报告，E6b/E6c/C/D未验证）。降为证据不足/待验证（E1报告级），不再标E3。
- YLJ-003旧沙盒：reports/core-feel-sandbox-v01-2026-12-12/Q12-CREATOR-RESULT.md记Creator预览行为（START/END通过、MOVE间接、原始日志未保存）。证据不完整，降为待验证（历史行为记录），不标完整E3；Node部分E2。
- D1 A-E、C11/C12有原始日志，E3成立（隔离范围）。

### Reset原始裁决核对（TBD-007）
- 历史正式表述：FIRST-LEVEL-PRODUCT-BLUEPRINT-V1.md:208“保留犟气/Q12/冷却剩余，这是已经冻结的规则”；D1-TECHNICAL-READINESS-REVIEW.md:93同口径NODE-TESTED。
- 冲突：纲领V1.1 01§3/02:86/08 TBD-007称保留策略未冻结、须重新核对原始裁决。
- 结论：存在历史“冻结保留”表述与V1.1“未冻结”冲突；何者为最终裁决待ChatGPT裁决，本表不自行选择。“经济模拟”不是已确立的既定前置条件，仅为待裁决时可能需要的分析手段，删除此前“待ChatGPT裁决（经济模拟非既定前置，见§七）”的既定表述。未冻结：保留/清零/部分保留、补给、死档恢复。

### 并行边界
- 羊动画诊断：仅YLJ-002测试工程（须授权访问），与C01-C10隔离并行，不得触碰YLJ-001/003/004。
- C01-C10修复：仅creator-c01-c10-test独立工程；先修三项退回（穿透0.02m、awakeBefore施力前、C01质量进PASS）→提交修订包→ChatGPT静态审查→新授权才Creator实测。
### 自查修正
上一版“自查完成/11模块均含路径Commit”与实际不符（路径不精确、v1.1.4/YLJ-003证据拔高），本轮已纠正；未补齐完整SHA处已明示。声明：只改本文档，未改代码/资源/受保护工程。
