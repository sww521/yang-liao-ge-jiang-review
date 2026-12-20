# 报告107 C′ Creator 3.8.6 + Bullet 隔离实测准备（YLJ-CPRIME-E3-PREP-001）

基线 `25f1c4eece6ba7a65d1aa1e49fc54ca01f12b9e4`。只准备、未运行 Creator/Bullet，停等 ChatGPT 复审 H1-H16；通过后仍须用户另行授权才实测。

## 交付
- 工程：`reports/YLJ-CPRIME-E3-PREP-001/project/`（package.json creator 3.8.6、场景 CPrimePrep 代码建场景、core 三模块逐字节复制未改、adapter 接线层）。
- 适配层：`PrepDriver.ts`（纯逻辑编排，PhysicsPort 注入）+ `CocosBulletCPrimeAdapter.ts`（真实接触回调/手动物理步/唯一 applyForce/自动下载）+ `Sha256.ts`（旧包复用）。
- 场景 A-m5（140步爆发锁定/Recover）、B-m6（220步 Guard 变向/回中/pending T+1）、C-support（300步平台随行/接触解除）；G 一次跑三场景，自动下载 `CPRIME-E3-PREP-001-log.txt`。
- ZIP：`reports/yang-liao-ge-jiang-CPRIME-E3-PREP-001.zip`（待入仓核对），47151 字节，SHA256 `e93e2df6bf7a9b52323f4868deb1e3eefbe22b36525e9299c2e799564b6259cd`，24 条目顶层文件夹。
- 指南/API：`reports/YLJ-CPRIME-E3-PREP-001/00-先看我-Creator隔离测试工程打开指南.md`、`01-API核对与时序说明.md`。

## 关键口径
ActionManager 唯一生命周期权威（tryBurst/updateBrace 在 snapshot 前）；Support pre-step callbackStep<supportPhysicsStep；velReal 世界系不预减；唯一写入 applyForce(output×mass5)；接触按注册 colliderId 路由、未注册只记诊断不喂适配器；grounded=上一步 supportValid；TEST-ONLY 5/10/0.1/3、Guard 强度4；650ms 不实施 UNVERIFIED；FAIL 封存 fail-seal-incomplete。

## E2 证据（Node v24.22.1，原始输出 raw/107-e2-raw.txt 1010 行）
新增 PREP 12/12、PREP STATIC 20/20；回归 FIX004 19/19、FIX003 37/37、FIX002 62/62、M5M6 77/77、C′272/272、C′E2 45/45、L1 510/510、Fixture 78/78、GuardIso 14/14、Static 58/58，全部 exit=0 无减少。
Gemini 带完整背景实际调用降级 gemini-3.5-flash：采纳时序骨架/法向翻转/日志封存链；未采纳多平台排序选主（违 ambiguous 语义）、650ms 折算39步（任务明令不实施）、EVENT_BEFORE_PHYSICS 未实证事件名（改手动步进先例）。

## 未验证
Creator/Bullet 未运行；Bullet 后端文件层无声明须人工确认；核心 import 带 .ts 后缀 Creator 解析 UNVERIFIED；uuid 跨运行、650ms、持久化独立读回、111轮、整体E3、胜B 均 UNVERIFIED/未裁决。120/120、M10 CLOSED 保留。玩家可玩内容无新增（地基准备层）。
