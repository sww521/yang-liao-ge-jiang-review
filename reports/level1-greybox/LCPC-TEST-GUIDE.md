# LCPC 正向对照测试指南（审核通过后才执行）

每轮：打开 LifecycleProbe 场景（不要用灰盒场景）→点 ▶→点一下游戏画面→
按数字键→等 Console 出现 TEST_COMPLETE→点 ■→复制完整 Console 日志发回。
- A 第1/2轮：按 1（主动禁用组件）
- B 第1/2轮：按 2（主动销毁对象）
每轮单独一次 Preview 启动，只按一次键；不按 M；不清理 localStorage；不改代码。
