# YLJ-A8-PROMO-VISUAL-QUALITY-UV-RASTER-VERIFY-CLOSE-009 任务结果

基线 `09fa2e0623125caa9165dac1fb7da38b6406cce3`。只改审计代码、测试、日志、报告，未改最终 GLB（7067bb3c…）、Creator ZIP（1f92221e…）、阈值、资产与正式工程。

1. falls 实际 UV 独立验证：解析最终 GLB 全部 falls primitive 40 三角，生产网格与独立 reference（重心坐标逐中心+整数偏移，不调用生产函数）逐单元完全一致，covered_cells=16384、coverage=1.0、bbox=[0,0,1,1]、V -1..1、unknown=0。旧 0.0995 为有限采样漏采，新 1.0 为 Repeat 平铺真实覆盖。
2. 引用严格失败关闭：material/texture/image/sampler 索引负数与越界均 unknown；sampler 缺省默认 Repeat、显式非法不静默回退；Clamp/Mirrored 标记 unsupported unknown 不按 Repeat 算；非 TRIANGLES mode 与索引数非 3 倍数失败关闭。九项负测全检出。
3. 平铺真实故障注入：隔离临时副本中把生产平铺替换为逐顶点取模，跨 U 测试真实非零退出（exit=1，左有右无中间误覆盖 3889 单元），原/坏源码哈希与命令日志在 uv-fault-break-tiling.log；正式源码未污染，恢复后正向全过。
4. Gemini 标注：gemini-close008-review.txt 标题改为「复审摘要转写」，不称逐字原文。
5. 故障注入总计 17/17（close009-uv-fault-tests.log），UV 专项 12/12。门禁外层真跑全部回归，见 gate-check-close009.log。E2 待 ChatGPT 独立复审不自宣通过；E3/E4/E5 UNVERIFIED。
