# 第一关灰盒技术预设计（草原 / 木箱坡道 / 水闸瀑布）

性质：技术预设计（CODE-REVIEWED 方案层），不创建完整第一关工程，不改冻结规则：
左摇杆+右三键（跳跃/爆发/犟住）、顶撞移动接触自动、爆发满100耗100不返气、
650ms 全局冷却、Q12 8/0/7.5、Reset 保留犟气/Q12/冷却/账本、犟住不自动冲刺、
禁空中爆发与 Burst 中跳跃、Recover 中禁爆发、Brace 须松开才能跳。
Gemini 稿中耗50/顶撞+25/冷却1.5s/犟住20%移速与冻结规则冲突，未采纳，待裁决。
数值凡未标“已裁决”者均为夹具候选/待标定。Creator/Bullet 全部 UNVERIFIED，
须 A–E 实测通过后再进灰盒实施；鹅群、晨钟、小团子本轮只留接口不设计细节。

## 通用分层（每区共用）
节点层级：LevelRoot / Environment（静态几何）/ Gameplay（机关与检查点）/
Actors（羊、伙伴占位）/ CameraRig / UI（摇杆、三键、犟气条）/ AudioFX 占位。
- 羊：Dynamic 胶囊 RigidBody + CapsuleCollider，电机 setLinearVelocity 写水平
  速度保留 vy，setPosition 仅复位（CODE-REVIEWED，A 测试待实测 UNVERIFIED）。
- 固定步：autoSimulation=false + 累加器 1/60，pre-step 逻辑→sync→step→
  emitEvents→采样（CODE-REVIEWED）；机关状态机只在固定步推进，不用渲染帧计时。
- 输入：左摇杆方向+幅度、右三键边沿/电平分离，多点触控独立归属，
  cancel/blur 清理（NODE-TESTED 逻辑层；真实触摸 UNVERIFIED）。
- 检查点：每区入口一个，Reset 回检查点清速度/临时状态/输入，保留犟气/Q12/
  冷却/账本与已完成机关进度（NODE-TESTED 规则层；刚体清零时序 UNVERIFIED）。
- 落点阴影：羊正下方圆形接触阴影随高度缩放（方案层，UNVERIFIED）；
  45° 斜俯视跟随镜头、遮挡半透明（方案层，UNVERIFIED）。

## 一、起点草原（教学：移动/顶撞/爆发）
- 节点：Ground_Static、Slope_Static、Stake_Light×N（可顶木桩）、
  Barrier_Reinforced（加固木障）、Carrot_Pickup、Checkpoint_Start、Trigger_Teach。
- 脚本/组件：SheepMotor、TopContact（接触边沿+650ms 门控+Q12 账本）、
  BurstController（满100耗100、每步 sweepCapsule、deferred 队列、每步<=3）、
  StakeBreakable、BarrierBreakable（仅 Burst 可破，普通顶撞反弹积微量气）。
- 碰撞体：地面/坡 Static Box；木桩 Dynamic 或 Static+脚本破坏（二选一待实测，
  倾向 Static 触发破坏动画以控成本）；木障 Static Box + 触发体。
- 状态机：木桩 Intact→Shaken→Broken；木障 Intact→(Burst 命中)→Broken；
  教学提示 Idle→Shown→Done（成功一次永久消失）。
- 输入/输出：输入摇杆与三键；输出犟气增减、障碍破坏事件、教学完成标记。
- Reset：回起点检查点，木桩/木障保持已破状态不回滚，犟气等保留。
- 风险：顶撞接触边沿在 Bullet 下重复触发（靠账本+冷却兜底，UNVERIFIED）；
  Burst 冲出浮岛（固定距离+撞硬物 Recover 硬直，距离待标定）；
  防卡死：木障前必有木桩或胡萝卜补气（设计铁律，灰盒须逐点核对）。

## 二、木箱坡道区（推箱/弹簧/木桥）
- 节点：Platform_Lower/Upper、Ramp_Static、Crate_2kg、Crate_8kg、
  SpringPad、Bridge_Kinematic（升起木桥）、CrateResetZone（掉出检测）、
  Checkpoint_Crate、HiddenBell 占位。
- 脚本/组件：CrateBody（Dynamic Box，质量 2/8 候选）、SpringTrigger
  （固定抛物线弹射，参数候选）、BridgeController（Kinematic 平台移动）、
  CrateWatchdog（掉出/卡死计时复位）。
- 碰撞体：木箱 Dynamic Box；坡道/平台 Static；弹簧 Static+Trigger；
  木桥 Kinematic Box（承载能力 D 测试待实测，UNVERIFIED，不预设能带动羊）。
- 状态机：木箱 Idle→Pushed→Sliding→Settled，掉出→Resetting→Idle（2s 候选）；
  弹簧 Armed→Compressed→Launched→Cooldown；木桥 Down→Rising→Up（单向不回落，
  与水闸只开不关同口径，待产品确认）。
- 输入/输出：输入羊顶撞/推动接触；输出木桥升起、路线连通、隐藏铃铛事件。
- Reset：羊回本区检查点；木箱若在可玩区外或卡死角自动复位到出生点，
  已升起木桥保留；推箱顺序允许多种，不卡角度（验收口径）。
- 风险：Dynamic 箱持续接触抖动/堆叠穿透（C 测试待实测）；弹簧弹箱落点
  不可控（固定抛物线+落区放大）；Kinematic 桥承载羊失败时备选：桥升起后
  转 Static 再通行（替代方案，待 D 结果裁决）。

## 三、水闸瀑布区（犟住抗流/爆发破锁/涨潮浮台）
- 节点：Channel_Lower（水渠）、FlowField_Trigger（水流力场）、GateLock
  （水闸锁扣）、SluiceGate、WaterPlane（水位面）、FloatPlatform×N
  （Kinematic 浮台）、SafePlatform_Before/After、Checkpoint_Sluice。
- 脚本/组件：FlowForce（脚本主动外力，施加前判定 Brace 抵抗方向、只施加
  一次，scale 0.2 与 cos<=-0.5 候选）、GateLockBreakable（仅 Burst）、
  WaterLevelController（涨潮动画+浮台联动）、FloatPlatformController。
- 碰撞体：水渠/平台 Static；力场 Trigger（无实体碰撞）；锁扣 Static+Trigger；
  浮台 Kinematic Box（承载 UNVERIFIED，同木桥备选口径）。
- 状态机：水闸 Closed→LockBroken→Rising→Open（只开不关）；水位 Low→Rising→
  High；浮台 Down→Rising→Up；力场 Active（涨潮后低路淹没，力场随水位调整）。
- 输入/输出：输入犟住抵抗方向、Burst 破锁；输出水位/浮台状态、高路连通、
  检查点推进到涨潮后安全台。
- Reset：涨潮前回渠前检查点；涨潮后回高路安全台，水闸保持 Open、
  水位保持 High，不把玩家困死低处（验收口径）；被冲退不扣犟气。
- 风险：浮台同步承载穿透（本区最大风险，D 测试+灰盒专项实测）；
  水流力与 Bullet 接触冲量叠加（脚本力只走力场通道，不叠加碰撞冲量）；
  涨潮演出时羊站位安全（触发时锁定到安全台或无敌窗口，待设计裁决）；
  Brace 数值未标定，水流强度须与 scale 联合调参。

## 实施顺序（授权后）
1. A–E Creator 实测通过/问题清单 → 2. 草原灰盒（移动顶撞爆发）→
3. 木箱坡道灰盒 → 4. 水闸灰盒 → 5. 三区串联盲测（无讲解上手、
单次卡关<=45s 候选口径）。每步独立验收，不跨级宣称。
