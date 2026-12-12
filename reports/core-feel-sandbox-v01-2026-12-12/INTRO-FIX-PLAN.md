# intro播放策略修复方案
实测：idle/charge/sprint/landing/respawn自然；intro开头羊身头脚瞬间分离+循环接缝跳变。
分离排查：首帧与默认姿势差异需对比intro第0帧关节变换与bind pose；若首帧即分离属资源首帧关键帧问题，播放逻辑只能crossFade淡入掩盖不能根治，须如实标注。切换残留用crossFade(name,0.25)替代play。
方案（只改AnimTest.ts）：intro强制单次WrapMode.Normal，结束事件后crossFade到idle循环；其他动作保留L切换；全部切换改crossFade。
验证：按6看开头分离是否减轻、播完自动回idle、接缝不再跳。
