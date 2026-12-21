# 报告108 PREP-001 定点修正 FIX-001（YLJ-CPRIME-CREATOR-E3-PREP-001-FIX-001）

基线 `92d01b54471d5de2a9727eb1cc8b309b2201cb96`。只修复审3项，未运行 Creator/Bullet，停等 ChatGPT 独立复审；通过后仍须用户另行授权才实测。

## 三项修正
1. H1 M5 输入时序：新增纯逻辑 `project/assets/scripts/adapter/PrepSceneInput.ts`（+.meta，不依赖 cc），`prepAInput(s)`：1-29正向、30正向触发Burst锁定正向、31-59反向、60+普通移动。Creator 适配器 A-m5 直接调用同一函数；Node E2 新增 `prep-A-scene-input-timing`（29/30/31/60边界）与 `prep-A-scene-input-locked-recover`（同函数驱动 PrepDriver 140步：Burst lockedDir恒(1,0)、期间确有反向输入、Recover后回Move）。
2. H2 无效断言删除：`prep-A-single-force-per-step` 改真实计数 `port.st.forces.length === 80`（A场景80步恰80次 applyForce）。
3. H3 T+1 严格断言：两Guard、旧 endStep 为整数、新 createStep === endStep+1、`pending-activate` 事件 physicsStep===newCreate、终止当步无提前激活。严格断言首跑真失败并查明：原 B 输入95步再按时旧Guard已于94终止、走直接 register 无 pending 事件；改 B 再按时点为92步（fading期间，测试与 Creator 场景同步），实测 pending-create@92、pending-activate@95=94+1。未改 ActionManager T+1 逻辑、未放宽断言。

## 核心不变（SHA256 前后一致，与基线源逐字节一致）
- ActionManager.ts `b33439504c2a7895852f94f95e0c871fac85b56ae2e847ac9dccea39971cd0da`
- MotionCPrime.ts `587de4000818b2e7c073a490affe91f3482d8a78327a4e248884a17a3c4f76a6`
- SupportContactAdapter.ts `46aa4239d995dbc0b3bd06dace531a594429f719d75c521600fafece1b1cf2ed`
TEST-ONLY 5/10/0.1/3、Guard强度4不变。

## E2 证据（Node v24.22.1，原始输出 `reports/YLJ-CPRIME-E3-PREP-001/raw/108-fix001-e2-raw.txt` 1018行，含命令/退出码）
PREP 14/14（原12+新增2）、PREP STATIC 23/23（原20+新增3：meta-PrepSceneInput/prep-input-no-cc/adapter-uses-prep-input）；回归 FIX004 19/19、FIX003 37/37、FIX002 62/62、M5M6 77/77、C′272/272、C′E2 45/45、L1 510/510、Fixture 78/78、GuardIso 14/14、Static 58/58，全部 exit=0 无减少。
Gemini 带完整背景实际调用降级 gemini-3.6-flash：采纳单一事实源纯函数+.meta+无cc静态检查、T+1事件同步/空值检查；未采纳固定45步位移断言（Recover退出取决于收敛非固定步，超出任务书时序口径）。

## ZIP
`reports/yang-liao-ge-jiang-CPRIME-E3-PREP-001.zip` 重新打包并已入仓核对（ZIP入仓 `41c4563b07c63eb6c79badee6e2eb10d6c12700b`，远端blob `fe46637d415cca59894a22dbf697c43018343f9c`与本地git hash-object一致、逐字节一致），48104字节，SHA256 `e4fc4876b4a0ad17c65253a5607be0d8d86aeda188bc8022127108c40b91cf74`，顶层文件夹含新增 PrepSceneInput.ts+.meta。

## 未验证
Creator/Bullet 未运行；650ms、uuid跨运行、持久化独立读回、111轮、整体E3、胜B 均 UNVERIFIED/未裁决。120/120、M10 CLOSED 保留。玩家可玩内容无新增。
