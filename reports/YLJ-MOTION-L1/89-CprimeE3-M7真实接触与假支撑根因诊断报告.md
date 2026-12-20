# 报告89 C′ E3 M7真实接触与假支撑根因诊断

任务 `YLJ-CPRIME-E3-FIX-004-DIAG-001`，唯一基线报告88 HEAD `247a75d435781dc9a163509d867fc657dd5a461f`。本轮只读诊断：未改算法/参数/夹具，未做包，未重跑，未启动Creator。有效仍114/120，M10未闭合，报告88六轮继续无效，真实持久化独立读回UNVERIFIED，不宣称C′胜B/E3通过。玩家可玩内容无新增。

## 结论（一句话）

**角色从未站在平台上，而是站在常驻静态台阶 StepBlock 上；平台在其脚下0.1m处滑过。** `supported` 是几何近似且因浮点边界误判为true，触发 supportVel 注入，控制器主动推角色产生0.36-0.38m位移；`contactSteps` 统计的是 `contactPlat||supported` 而非真实接触。六个问题同源于此。

## 1. 真实几何（源码+日志）

| 物体 | 构建（FixtureMain.buildScene / KinematicPlatform） | 世界几何 |
|---|---|---|
| Ground | staticBox pos(0,-0.5,0) size(60,1,30) group GROUND=1 | 顶面 y=0 |
| **StepBlock** | staticBox pos(2,0.25,0) size(4,0.5,4) group GROUND=1 | **顶面 y=0.5，x∈[0,4]** |
| Platform | pos y=0.2，BoxCollider size(3,0.4,3)，KINEMATIC，group PROP=4 mask7 | 顶面 y=0.4，x半宽1.5 |
| FixtureChar | CapsuleCollider radius0.35 cylinderHeight0.6（FIXED），DYNAMIC mass5 useGravity=true，group CHAR=2 mask5(GROUND\|PROP)，sharedMaterial friction0.5 | 半高=0.3+0.35=0.65，底面=中心y-0.65 |

- M7-platform 起点 charPos=[0,1.2,0]（CPrimeE3Main.cells），底面0.55，距StepBlock顶0.05、距平台顶0.15。
- 日志实测：step0-5 vy按重力递增至-0.81、y 1.2→1.159；约step10 y=1.1493、vy≈0，此后 y 恒1.149999976、vy≈0。底面=0.499999976≈StepBlock顶0.5。**0.1m间隙真实存在**：底面0.5 - 平台顶0.4 = 0.1。
- CPrimeE3Main.nextJob 只移Wall(x=30)、开关TestBox/Platform，**从未停用StepBlock**（全文件无 StepBlock 引用）；FixtureMain 的 stepNode.active 开关只在L1路径。E3全程StepBlock常驻激活，且恰在M7角色脚下（x0..4覆盖角色0..0.38全程）。
- 隐藏承担者就是StepBlock（非Ground：Ground顶0，角色底0.5未触及）。

## 2. contactPlat恒false / contactNormal恒null

- 注册无误：CPrimeE3Main.nextJob 首次在角色CapsuleCollider上 `cap.on('onCollisionEnter'/'onCollisionStay'/'onCollisionExit')`，回调过滤 `otherCollider.node.name==='Platform'`，enter/stay置true并取 contacts[0].normal，exit置false。与FixtureMain既有监听同写法。
- 过滤无误：char group2 mask5 含PROP(4)，plat group4 mask7 含CHAR(2)，physConfig读回一致（platRbType4/charRbType1/charUseGravity true/charFriction0.5）。
- **恒false的真实原因：角色与平台从未接触**（垂直间隙0.1m，中间隔着StepBlock顶面）。事件管线没有机会触发；这不是事件丢失证据，也不能反证管线正常——管线本身仍UNVERIFIED，须在真接触场景验证（见§8诊断方案）。
- 几何重叠（supportOverlap，|Δx|≤1.85的水平投影）≠几何接近（gap0.1）≠Bullet真实接触（无）≠持续承载（无）。报告86字段把四者混在 supported/contact 里。

## 3. supported / contactSteps / lastContactStep 来源链

- `supported = plat && overlap0 && |supportGap0|<0.1`，其中 supportGap0=charY-(platY+0.2)-0.65。角色稳态y=1.149999976 → gap=0.099999976，**以2.4e-8的浮点余量越过<0.1门**，supported=true。容差0.1恰等于真实间隙0.1，设计上必然临界误判。
- STEP记录的 supportGap 用写死式 charY-(0.2+0.2)-0.65，与判定式等价（platY恒0.2），同为0.099999976。
- supported步126-129/轮：step约8-9 gap降至<0.1起，至平台滑出overlap（|Δx|>1.85，step133-134）止。supportOverlap转false后supported同歩转false；报告88所说"supported维持两步"实为overlap与supported同源同歩，platSteps.contact 与 STEP.supported 记录时序差一歩量级，不构成真实接触延续。
- `contactSteps`：PlatformGate 统计 PlatStep.contact，而调用处填 `contact: this.contactPlat || supported`（CPrimeE3Main platSteps.push）。**contactSteps=126-129统计的是几何supported步，不是真实接触步**；lastContactStep同理。字段名与语义冲突，validPlatform的 no-real-contact-evidence 理由因此未触发（靠 endOverlap/contact-not-sustained 两条才拒绝，属侥幸）。
- supportVel 在无真实接触时仍注入：`supportVel = supported ? platVel : 0`，supported为几何误判即注入(1,0)。

## 4. 0.36-0.38m位移来源

- 平台摩擦（A）：**零**。无接触，无摩擦传导。
- 控制器supportVel主动位移（B）：**主因**。supported期 B stepForce 收到 supportVel=(1,0)（target=supportVel+input×速度，input=0），C′喂支撑局部系速度 velReal-supportVel（target0、err=-(vel-1)）；两者 out.x 均值约6.65m/s²（B6.668/C′6.651），持续约127步。无supported时out=0（step0-5、step140后实测）。
- StepBlock摩擦（C）：**阻力而非动力**。角色站在StepBlock上，控制器推力与台阶摩擦平衡，vel.x稳态约0.21m/s（远低于平台1m/s），supported期平均vel.x约0.167。推力撤除后摩擦使角色近乎立即停住（step140 vel.x≈0）。
- 归因表述：0.36-0.38m = 假支撑触发的控制器主动位移，受StepBlock摩擦限速；与平台承载无关。B/C′几乎一致正因为两者收到同一假supportVel、站在同一台阶上，非架构差异证据。

## 5. 平台离开后悬停

不悬停，是站在StepBlock上：平台滑出后角色x≈0.36-0.38仍在StepBlock x∈[0,4]内，底面0.5=台阶顶，vy=0、useGravity=true、charSleeping=false（allowSleep=false）全部自洽。重力被台阶法向力平衡，无垂直速度覆写（仅maxFall钳制，未触发）。

## 6. 证据口径修正方案（不新增数值PASS线）

- 字段拆分：`geomOverlap`（水平投影）、`geomGap`（垂直间隙）、`contactPlat`（真实事件）、`supportedReal`（真实接触且法线向上类证据）分开记录；删除含混 supported 或改名 geomSupportedCandidate。
- `contactSteps/lastContactStep` 只统计 contactPlat=true 步；PlatformGate 输入 contact 只填真实接触。
- supportVel 注入条件改为真实接触证据（contactPlat），几何候选不得触发注入；grounded 同理不得由几何supported单独置真（或明确标注近似且不参与注入）。
- RUN-BEGIN physConfig 增加全部常驻碰撞体清单（Ground/Wall/StepBlock/TestBox/Platform 的 active/pos/size/group/mask）读回，防隐藏承担者再次漏检。
- 滑移等指标继续只记录，数值PASS线仍PROPOSED待批。

## 7. 最小修复方案（待授权，本轮未实施）

无需变更预登记参数的修正（夹具层）：
1. M7-platform 轮次停用StepBlock（nextJob 按 j.plat 或 cell 显式 stepNode.active=false 并读回记录）；或把平台/角色移出StepBlock范围——前者改动最小且不改预登记几何数值，但属场景条件变更，须复审确认不构成矩阵条件改变。
2. §6字段语义与注入条件修正。
3. validPlatform门 contact 只认真实接触（§6）。

须申请变更的修正：若停用StepBlock被认定改变报告79预登记场景条件，或需改角色起点y/平台高度/尺寸/摩擦，则列变更提案待ChatGPT+用户批准，不自行实施。注意：停用StepBlock后角色将落到平台顶0.4（中心y≈1.05），与L1历史M7"char rested at y=1.05 on platform top"一致，预期真接触成立，但承载随行仍须实测，不得预判通过。

## 8. 后续最小诊断/验证方案（待授权）

- 先1轮B组M7-platform诊断轮（不计有效）：停用StepBlock+字段拆分后，记录 contactPlat/contactNormal/geomGap/全部碰撞体清单，验证事件管线真触发、角色落点y≈1.05、supportVel仅接触后注入。
- 诊断成立后，再按原计划B/C′各3共6轮正式补测，自动下载日志（标配），申请M10闭合复审。
- 若诊断轮contactPlat仍false，则事件管线本身有问题，另行定点查（监听对象/Stay事件/kinematic-dynamic事件产生），不扩大轮次。

## 9. 未验证事项

- 事件管线在真接触下是否正常（UNVERIFIED，§8验证）。
- 停用StepBlock后真实承载随行量、滑移（UNVERIFIED，须实测）。
- platFriction读回null（平台无sharedMaterial，默认摩擦实际值未读回）。
- 真实持久化独立读回UNVERIFIED；M5逆向爆发、M6犟住不利、M6c B离群、M7-cont轨迹差异继续独立保留。

## 10. Gemini独立审查

带完整背景实际调用，gemini-3.8-flash未降级（首调连接中断后重调成功）。Gemini独立确认根因链成立（几何截断→浮点下溢假阳性→supportVel污染），采纳其三层归因表述（非预期支撑遮挡/假阳性幽灵支撑/速度注入伪带动）与停用StepBlock+支撑判定绑定真实碰撞体、诊断轮验证落点y=1.05/contactPlat转true的建议。未采纳：其"保持<0.1阈值不变"与本报告字段拆分方案不冲突但不单独作为修复（几何容差本身即临界设计，须拆分语义）；边界等价性人工固定底面测试不纳入（改条件、收益低）。
