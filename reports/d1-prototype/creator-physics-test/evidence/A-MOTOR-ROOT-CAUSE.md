# A-motor 根因调查报告（2026-12-14 Windows Creator 3.8.6 实跑）

状态（第二轮调查时历史状态）：只调查，未修改任何代码。等待审查后再修复。（第三轮已修复并全量复测通过，见文末。）
证据：`creator-run-2026-12-14.log`（Bullet 已切换，A FAIL / B、C、D、E PASS，固定步统计一致）。

## 结论（最可能根因，高置信）

`PhysicsTestScene.cube()` 用 `col.size.set(size.x, size.y, size.z)` 原地修改
BoxCollider 的 size 向量，绕过了 `size` 属性的 setter，物理形状没有按新尺寸
更新，停留在 BoxCollider 默认尺寸 1×1×1。于是四块地面和斜坡在 Bullet 里
只是各自中心处一个 1 米小方块，羊的路线根本踩不到，持续自由下坠。

## 证据链

1. 源码 `PhysicsTestScene.ts:168`：
   `const col = n.addComponent(BoxCollider); col.size.set(size.x, size.y, size.z);`
   Cocos API 中 BoxCollider 的 `_size` 默认值为 `new Vec3(1, 1, 1)`，
   `size` 是带 setter 的访问器；对 getter 返回的向量调用 `.set()` 是原地
   修改，不触发 setter 的形状更新逻辑。
2. 地面设计尺寸 44×1×14 等远大于默认 1×1×1：ground-main 中心 (0,-0.5,4)，
   若碰撞体只有 1×1×1，覆盖 x∈[-0.5,0.5]、z∈[3.5,4.5]；A 平地路线
   z=-2、x 从 -6 到 1.7，全程不在任何地面碰撞体内。斜坡同理：设计
   6×0.4×4，实际碰撞体约 1×1×1 在 (-8,0.8,-4) 旋转，羊在 x=-8.7 时
   已 y=-1.637，踩不到。
3. 日志事件统计：全程 1928 条 EVENT 中，box2↔sheep 296 条、box8↔sheep
   106 条、kinematic-platform↔sheep 542 条，而 ground-*/slope 与羊的
   碰撞事件为 0 条。地面/斜坡从未与羊发生接触。
4. 羊下坠是纯自由落体：vy 每秒约 -9.8 递增（-9.752→-19.016→-27.818），
   无任何支撑反力；水平速度 motor 给的 4m/s 保持（3.997），说明 Motor
   本身工作正常，只是脚下没有可碰撞表面。
5. 为什么 B/C/D/E 仍 PASS：它们用的 cube 尺寸接近或不依赖精确尺寸——
   木箱设计 0.8³ 与默认 1³ 接近，照样真实碰撞（C 接触回合完整）；
   平台设计 3×0.4×2、实际约 1³，羊落在平台中心附近仍被承载（D PASS，
   但承载面积与设计不符，属"碰巧成立"，修复后需复测确认）；
   sweep 目标设计厚 0.04、实际约 1 厚，扫掠照样命中（E PASS，
   同样需修复后复测）；B 是脚本冲量测速，不依赖地面。
   B/C 阶段羊同样在下坠（STATE y 持续为负），只是判定不看 y。

## 逐项排查（任务书 1–5）

1. 平地/斜坡 Mesh、Collider、RigidBody、过滤：Mesh 尺寸正确（视觉正常）；
   RigidBody 类型 STATIC 正确；未设置 group/mask，全部默认组，无过滤排除；
   问题只在 Collider 尺寸未生效（见上）。
2. 羊 CapsuleCollider：radius=0.35、cylinderHeight=0.6 用属性赋值（走
   setter），中心默认 0；与木箱/平台真实碰撞事件齐全，胶囊本身正常。
3. Motor：`motor()` 只 setLinearVelocity 且保留 vy，不写位置；日志水平
   速度精确 3.997，Motor 无覆盖物理位置/速度问题。
4. sync 顺序：pre-step → syncSceneToPhysics → step(FIXED,FIXED,1) →
   emitEvents → post-step；step/sync/emit 计数各 1890 一致，B–E 判定
   正常，时序无问题。
5. 平地/斜坡是否形成 Bullet 可碰撞表面：没有。碰撞体停留在默认
   1×1×1，未形成设计中的大面积地面与斜坡面。

## 最小修复方案（第二轮历史方案，当时待审查批准后实施、本轮未改；第三轮已实施）

- `cube()` 中改为属性赋值触发 setter：
  `col.size = new Vec3(size.x, size.y, size.z);`
  （或先赋值再 addComponent，二选一，优先前者，一行改动。）
- 不删减 A 测试、不降标准、不传送/改位置/关重力；B–E 逻辑不动。
- 修复后必须在 Windows Creator 3.8.6 全量重跑 A–E：A 预期羊落在地面
  y≈0.65 附近并爬坡；同时复核 D（平台真实尺寸 3×0.4×2 承载）与
  E（目标真实厚度 0.04 时单步发现 >3 是否仍成立）——这两项此前是在
  错误尺寸下 PASS 的，修复后结论以新日志为准，不得沿用旧 PASS 冒充。
- 建议顺带在 BUILD 日志打印每个 cube 的 col.size 回读值，防同类问题
  静默复发（可选，不改判定阈值）。

## 未验证项

- （第二轮调查时证据状态）上述根因是源码+日志+API 文档的交叉推断，当时未在 Creator 内打印
  col.size/形状尺寸实测；修复重跑日志是最终证据。第三轮已通过 Creator 日志回读 13 项 Collider 尺寸，全部 match=true。
- （第二轮历史结论）Creator/Bullet/Motor 的 A 判定当时仍 FAIL 待修复复测；B–E 为第二轮实跑 PASS（D/E 尺寸前提有误，见上，须复测）。第三轮已修复并全量复测A—E通过。

## 第三轮修复验证（2026-12-14）
- 原因：BoxCollider.size 通过 Vec3.set 原地修改，未触发 setter，物理形状停留默认1×1×1（第二轮A FAIL历史保留）。
- 修复：改为 `col.size = new Vec3(...)` 属性赋值触发尺寸更新；地面/斜坡碰撞尺寸正确，13项回读全match。
- A重新通过：平地 flatOk=true、斜坡上行 slopeMaxY=2.510、越顶下坡 endPos y=0.407。
- 第三轮B—E全量重跑通过，不继承第二轮错误尺寸PASS。
