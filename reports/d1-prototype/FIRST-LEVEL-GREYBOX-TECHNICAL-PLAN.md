# 第一关灰盒技术预设计（草原 / 木箱坡道 / 水闸瀑布）

性质：技术预设计（CODE-REVIEWED 方案层），不创建完整第一关工程，不改冻结规则：
左摇杆+右三键（跳跃/爆发/犟住）、顶撞移动接触自动、爆发满100耗100不返气、
650ms 全局冷却、Q12 8/0/7.5、Reset 保留犟气/Q12/冷却/账本、犟住不自动冲刺、
禁空中爆发与 Burst 中跳跃、Recover 中禁爆发、Brace 须松开才能跳。
Gemini 稿中耗50/顶撞+25/冷却1.5s/犟住20%移速与冻结规则冲突，统一标记为不采纳；冻结规则（满100耗100、Q12、650ms、犟住不自动冲刺）为已裁决口径，不写成等待裁决。
数值凡未标“已裁决”者均为夹具候选/待标定。Creator/Bullet 全部 UNVERIFIED，
须 A–E 实测通过后再进灰盒实施；第一关只保留主角羊、敌对或中立环境生物、机关和场景对象；不创建可跟随、可收集、可协作的小羊角色节点。

## 通用分层（每区共用）
节点层级：LevelRoot / Environment（静态几何）/ Gameplay（机关与检查点）/
Actors（仅主角羊）/ CameraRig / UI（摇杆、三键、犟气条）/ AudioFX 占位。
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
  StakeBreakable、BarrierBreakable（仅 Burst 可破；普通顶撞只反弹、不参与犟气结算，不产生任何犟气收益）。木桩 Stake_Light 若列为有效普通顶撞目标，严格按 Q12 结算（首次8、持续接触0、脱离后再次结算7.5、之后递减，650ms 全局冷却门控）；未列为有效目标的木桩明确不参与犟气结算。二者须在灰盒清单中逐个标注，不得含糊。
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


## 第一关犟气资源表（闭环核对，未批准来源标 BLOCKED）

冻结规则：爆发满100耗100不返气；普通顶撞 Q12 首次8、持续接触0、脱离后
再次结算7.5、之后递减（gain=max(0,8-used*0.5)）；650ms 全局冷却统一门控
冲量/收益/木箱结算；Reset 保留犟气、Q12 账本、冷却剩余与关卡账本，
重启关卡才初始化。不得新增 +25 收益、20% 犟住移速或 1.5s 冷却（Gemini
冲突建议统一不采纳）。

| 节点 | 犟气状态/来源 | Q12 结算与收益 | 状态 |
|---|---|---|---|
| 初始犟气 | 出生值未在已批准设计中给出；若为0，草原第一次爆发前必须靠顶撞攒满100 | — | BLOCKED/待产品裁决 |
| 草原第一次爆发前 | 候选来源：有效木桩顶撞。单目标首次8+再结算7.5+递减，攒满100需多目标多次结算；木桩数量、是否有效目标、是否可重复结算均未批准 | 每目标首次8、持续0、脱离再结算7.5、之后递减，650ms 门控 | BLOCKED/待产品裁决，不得假设一定攒满 |
| 草原爆发消耗后 | 爆发耗100清零且不返气；恢复候选：剩余有效木桩顶撞、胡萝卜补给（见下） | 同 Q12 | BLOCKED/待产品裁决 |
| 木箱区 | 是否需要爆发未在已批准设计中明确；推箱/弹簧/木桥按本方案不要求爆发。木箱是否为有效顶撞目标未批准 | 若列为有效目标按 Q12；否则不参与结算，须逐箱标注 | BLOCKED/待产品裁决 |
| 水闸锁扣爆发前 | 破锁需满100爆发；来源候选：木箱区/水渠前有效目标顶撞、犟住抗流是否积气（速率未裁决）、胡萝卜补给 | 顶撞同 Q12；犟住积气未裁决不得计入闭环 | BLOCKED/待产品裁决，不得假设一定攒满 |
| 胡萝卜一次性补给 | 是否存在、位置、恢复量、是否刷新均未批准；Gemini 稿“瞬间回满100/障碍前10米必放”为不采纳建议，不得作为闭环依据 | — | BLOCKED/待产品裁决 |
| 耗尽后恢复路径 | Reset 保留犟气与账本，不回满、不重置 Q12 次数；若有效目标已结算至收益递减至0且无补给，存在死档风险，恢复路径未批准 | 账本保留，收益继续递减 | BLOCKED/待产品裁决，灰盒前必须闭环 |

结论：当前犟气资源来源未经产品设计批准，闭环未成立（BLOCKED）。
灰盒实施前须由产品裁决逐项给出初始值、有效目标清单与数量、胡萝卜规则、
犟住是否积气，并用 Q12 公式验算每段爆发前可达100；在此之前不得假设
玩家一定能获得足够犟气，不得开工完整第一关。

## 实施顺序（授权后）
1. A–E Creator 实测通过/问题清单 → 2. 草原灰盒（移动顶撞爆发）→
3. 木箱坡道灰盒 → 4. 水闸灰盒 → 5. 三区串联盲测（无讲解上手、
单次卡关<=45s 候选口径）。每步独立验收，不跨级宣称。
