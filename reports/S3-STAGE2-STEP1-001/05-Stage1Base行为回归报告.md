# 05 Stage1Base 行为回归报告
按 FIX-005 既有口径 project/lifecycle-test.mjs 原样执行：真实 Stage1Base.ts 源码注入 cc mock 执行 start/reset/onDestroy，9/9 exit=0（输入监听注册、碰撞体注册、Reset 清速度、当前代次回调有效、旧回调拒绝、连续 Reset 单 handler、最新代次回调有效、销毁注销、旧回调静默）。原始输出 evidence/behavior-9of9.txt。边界：cc mock 下的组件行为证据，Bullet 世界真实初始化/真实碰撞属 E3，见07未验证。
