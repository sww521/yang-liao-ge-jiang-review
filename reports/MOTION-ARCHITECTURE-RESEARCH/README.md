# 主角运动架构研究（YLJ-MOTION-RESEARCH-001）

- 性质：只读技术调查（E0/E1）。不构成实施批准，不改变 FL-01～FL-04，不升级任何 PROPOSED/OPEN。
- 基线：`1196f80adb6f0038cc168f4fd7b301cb6d955b96`；代码证据取 B2a 冻结展开源码 `reports/ylj006-stage-b2a-src/assets/scripts/GreyboxMain.ts`（705 行）与 `SheepAnimController.ts`（397 行）。
- 结论一句话：当前水平速度每帧被输入直接覆写（`GreyboxMain.update` 第 628 行），外部冲量在水平方向存活不超过一帧；顶撞反冲、爆发、机关推力、犟住抵抗若直接叠加会被吃掉。推荐方向为「运动状态机 + 外部冲量统一仲裁」（研究建议，待审查与用户授权后才可实施）。
- 文件：01 事实审计 / 02 兼容风险 / 03 候选比较 / 04 推荐与验证计划。
- 未修改任何工程代码、场景、资源；未启动 B2b Creator E3；自动化与 Creator 测试本轮未运行。
