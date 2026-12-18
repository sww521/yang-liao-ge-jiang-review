# 00 工程盘点（第一层前置门）
- 隔离工程：审查仓库 `reports/YLJ-MOTION-FIXTURE/`（YLJ-MOTION-FIXTURE，package.json creator.version=3.8.6，name=ylj-motion-fixture）。来源：2026-12-17 独立夹具编码入仓（870a30ef 起，R1.1 c0de4cb6）。准备方案基准 be639449 与工程代码版本分开记录。
- 正式工程 D:\桌面文件\yang-liao-ge-jiang-v2：未访问、未修改（本机为 Linux，无该路径）。
- 物理：autoSimulation=false 手动 PhysicsSystem.step(1/60)，maxSubSteps=8，gravity -9.8，FIXED mass=5/胶囊 r0.35 h0.6/targetSpeed4.0（types.ts）。Bullet 接入方式 E3 未验证。
- 脚本调用链：FixtureMain（唯一写入者）→MotionA/B/C（只返回数值）/FixtureInput/ExternalForceSource/Recorder/TestBox/KinematicPlatform。旧 C 不是 C′，C′ 无实现。
- 能力盘点：物理步入口已存在未验证(E3)；速度写入/读回接口已存在未验证；applyForce 已存在；质量读回本轮加记录未验证；Collider 身份本轮改 uuid 优先+fallback 标记未验证；碰撞回调已存在归属未验证；Recorder 本轮扩结构化采样；FrameMap 已存在；174 代码=旧队列 T1-T10 A/B/C 174 轮。
- 本机无 Creator，E3 全部 UNVERIFIED，须用户 Windows Creator 3.8.6 亲测。
