# 05-首次实测与 mesh 修复说明（2026-12-24）

## 首次实测真实结果
- 环境：Windows + Cocos Creator 3.8.6，用户亲测，编辑器预览（日志前缀 PreviewInEditor，非 Simulator）。
- 真实日志：`[STAGE1] engine=3.8.6 init=true world=true config=physics-ammo backend=BulletWorld basis=constructor.name fixed=0.0166667 auto=true verdict=BULLET`
- 判定：Bullet 后端身份由真实运行证实。
- 随后报错：`mesh.initialize is not a function`，无 COLLISION-ENTER，画面灰屏。

## 根因与修复（用户2026-12-24批准阿九直接修后重测）
- 根因：Stage1Probe 第9/12行把 `primitives.box()` 返回的几何数据直接赋给 `MeshRenderer.mesh`，缺少 `utils.createMesh()` 转换；start() 在建 Ground 网格处中断，Box 未创建。此缺陷 2026-12-12 沙盒曾发生并修复，本次新探针重复发生，属执行方失误。
- 修复：import 增加 `utils`；第9行改为 `gm.mesh=utils.createMesh(primitives.box({width:20,height:1,length:20}));`；第12行改为 `bm.mesh=utils.createMesh(primitives.box({width:1,height:1,length:1}));`。其余逻辑、物理参数、配置未改。
- 新包：`package/ylj-formal-stage1.zip` 4257 字节，SHA-256 `1db8f2b518bc27fbff2560910eaf0e6f7a3f580bcc2ea9cbcbde9ab7982db922`；Stage1Probe.ts 1317 字节，SHA-256 `cda7dad42e52a0036cc441c701dbb1a5fc9fbe6c655ca70065fa0ecfda626c2c`。
- 旧包 4303 字节 SHA-256 `3b5a7ce4cf24f7bf930f13dccd401dd31080f5b585fa90c25358b02c6a913658` 已被新包取代，011 冻结的 ZIP/副本哈希证据对新包失效，须以本说明新哈希为准重新复审。
- 状态：碰撞/下落仍 UNVERIFIED，阶段1未通过，正式集成/阶段2未授权。下一步用户用新包重测（Simulator），回传日志与画面。

## 修复后重测真实结果（2026-12-24 13:58，用户亲测照片）
- 环境：Windows + Cocos Creator 3.8.6，编辑器预览（PreviewInEditor，非 Simulator，手册口径偏差如实记录）。
- 真实日志两行齐全：
  - `[STAGE1] engine=3.8.6 init=true world=true config=physics-ammo backend=BulletWorld basis=constructor.name fixed=0.0166667 auto=true verdict=BULLET`
  - `[STAGE1] COLLISION-ENTER box-ground`
- 画面：紫色地面已渲染（无材质默认色），无红色报错。
- 判定：Bullet 后端身份、固定步进 0.0166667、自动模拟、动态刚体下落与碰撞回调均有真实运行证据；Simulator 口径、连续录屏、证据目录归档未按 03 手册完成，E3-01至E3-07 不整体标 PASS，阶段1是否通过待 ChatGPT 独立复审裁决，正式集成/阶段2未授权。

## 入仓与证据更新（2026-12-24）
新包已同步至 package/ylj-formal-stage1.zip（4257字节，SHA-256 1db8f2b518bc27fbff2560910eaf0e6f7a3f580bcc2ea9cbcbde9ab7982db922），六份副本从新ZIP重新提取，M1/M2原始证据在 evidence/raw-fix1/，04报告已追加新包核验节，03交付包数值已更新。无连续录屏，不宣称箱体完整下落并稳定静止已证明。
