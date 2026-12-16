# 阶段B动画预验证指南 V2（零基础）

V2 只修正探针查找：先查 Prefab 根节点自身，再查子节点。V1 已 FAIL（no-SkeletalAnimation），不要再测 V1 包。

1. 解压本包，用 Cocos Dashboard 导入文件夹 `yang-liao-ge-jiang-ANIM-PRECHECK-V2`，Creator 3.8.6 打开。
2. 场景选 Level1RingIsland（不要选当前场景），预览方式选编辑器预览（不要浏览器）。
3. 开始录屏，点 ▶。羊站着别动，看 idle 是否循环呼吸/微动约5秒。
4. 随后自动播 landing 一次，看落地挤压动作，播完自动回 idle。
5. 全程别按方向键。录到回 idle 后再等3秒，停预览、停录屏。
6. 点 Console 的 Error 旁边按钮打开完整日志，保存发回（日志+录屏）。

预期日志依次出现：MODEL-MOUNTED、[ANIM-PRECHECK] BEGIN found=true foundAt=root-self、COMPONENT node=fluffy-sheep-runtime、CLIPS、DEFAULT-CLIP、STATE×6、PLAY idle、IDLE-CHECK、PLAY landing、LANDING-DONE、RESULT。
失败：任一 FAIL、found=false、State missing、羊不动、landing 不停或不回 idle——停下发日志+录屏，不要改任何文件。
