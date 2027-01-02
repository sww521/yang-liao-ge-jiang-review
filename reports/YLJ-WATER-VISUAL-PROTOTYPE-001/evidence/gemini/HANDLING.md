# Gemini 参谋意见处理对照
- 发送：任务书原文全文（work/gemini-packet.txt，含任务书一字不落）+ 6 图（A_front/A_caustics_double/B_baseline/B_combo/C_oblique/C_close）。
- Gemini 确认收到：标题 YLJ-WATER-VISUAL-PROTOTYPE-001、基线 HEAD daf638855e6f45f9fa83e4cc3e0fc2e7830de269。模型 gemini-3.8-flash。原始意见：gemini-review-raw.txt。
- 结论：必须先改。
## 采纳并整改（本轮唯一针对性整改）
1. 湿润灰板/多边形贴片 → wet 材质提亮（0.64,0.57,0.42）、alpha_factor 0.48→0.34；岩石湿润环收窄（+0.45→+0.30）、seg 32→64、wob 0.08→0.03；foamring alpha 0.45→0.34、岩石泡沫环收窄 seg64。
2. 尾迹矩形纸带 → 改梯形面（羊脚窄、向后渐宽）、起点对齐羊脚、trailfoam alpha 0.5→0.38。
3. 涟漪硬边多边形环 → ripple.png 重做 512 平滑软边双环、低频缓变 wobble、高斯柔化。
4. 瀑布垂直条纹 → falls-streak.png 重做横向打断+噪声、repeat (1,2)→(1,1)、粗糙度 0.35→0.5。
## 未采纳/保留申报
- 瀑布分股几何重塑、崖岩/树低模、池边灰膜彻底消除：超出样板技术验证范围，列残余缺陷由用户/ChatGPT 裁决，不无限追加。
- Gemini 为参谋意见，不替代 ChatGPT 复审与用户最终审美裁决。
