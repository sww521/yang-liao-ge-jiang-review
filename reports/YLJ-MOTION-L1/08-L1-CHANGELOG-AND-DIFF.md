# 08 变更与差异
新增：assets/scripts/l1/L1Core.ts(+meta imported=false)、tests/test-l1.mjs、tools/l1-judge.mjs、reports/YLJ-MOTION-L1/00-08。
修改：Recorder.ts（结构化采样）、FixtureMain.ts（L1 队列/采样/碰撞身份/sync 单变量）。
未改：MotionA/B/C、TestDefinitions、正式工程、B1/B2a。旧队列 Enter 不变。
命令：node --import ./tests/register-hook.mjs tests/test-l1.mjs（19/19）；test-fixture（62/62）；static-check（15/15）。
