# C01 根因验证实验设计（基于 e9de6b4d 实测日志、0bad22d5 根因分析）

状态：本轮只做分析与实验设计。未修改任何源码，未更新 ZIP，未运行 Creator，未改物理参数。CLAMP_GAP=0.020m 不变；C01 继续未通过（FAIL，scriptGeomMaxIntrusion=0.020107），Bullet 真实穿透证据仍 UNAVAILABLE，不得判 PASS。0.015m 内部目标方案未批准、非已批准修复。C07 的 7/6 重复采样单独登记，不混入 C01 结论。

## 1. 原始日志五点速度链核对（diagStep 105，simStep 106，首次超限）

| 时点 | 字段 | 值 (m/s) |
|---|---|---|
| 设置前 | velBeforeSet.x | +0.000604 |
| 设置后立即回读 | velImmediateReadBack.x（targetVx=-0.000332） | -0.000332 |
| sync 后 step 前 | velBeforeStepAfterSync.x | -0.000332 |
| step 后 emit 前 | velAfterStepBeforeEmit.x | +0.000588 |
| 本步实际位移对应速度 | impliedVx = dxSheepPostClamp/dt = 0.000010/(1/60) | +0.000604 |

配套量：penPre=0.019993，predPenIfOldVel=0.020004，predPenIfTargetVel=0.019989，actualPen=0.020004；dxMinusOldVelDt=0.000000，dxMinusTargetDt=+0.000016；dxBox=-0.000001；overwriteSuspect=false。diagStep 106/107 同型（target -0.000983 起、步后仍 +0.000572、impliedVx≈设置前速度）。

两个必须分开的现象（不得混成一个原因）：
- 现象甲「位置按旧速度移动」：impliedVx 逐歩等于 velBeforeSet，dxMinusOldVelDt=0。证据强：diagStep 78（impliedVx=1.890210=velBeforeSet，target=0.515244）至 115 步同型，predPenIfOldVel 与 actualPen 逐歩相等。可能机制：手动步进顺序（写速度→syncSceneToPhysics→step→emitEvents）下，本步位置积分使用的是写入前的速度状态，写入只影响步后速度状态；或包装层缓存/同步覆盖。机制未证实，现象已实测。
- 现象乙「step 后速度仍为正」：target 为小负值（-0.000332 至 -0.006157）时，velAfterStepBeforeEmit 始终 ≈ velBeforeSet - 0.000016/步，未被拉向 target；而 target 大幅变化时（如 diagStep 78）步后速度确被拉向 target。可能机制：地面接触/摩擦黏滞对小速度指令的吞没、接触求解速度修正、或速度写入在求解中被约束投影。证据为相关性，机制未证实，须对照实验区分。

回读值 = target 只证明写入被接受，不证明本步按 target 积分（现象甲已否定）。

## 2. 地面接触/摩擦假设的最小对照实验

只改一个变量：羊与地面是否接触。其余全部相同：同一独立测试工程副本、同一初始水平速度、同一 target 指令序列、同一 FIXED=1/60、同一调用顺序（写线速度→写角速度→sync→step→emit）、同一分组/质量/摩擦/阻尼参数（不改材质数值，只改接触状态）。

- A 组（接触）：羊静置于地面（现 C01 条件），初速 vx0=+0.0006（复现 creep 量级），连续 60 步每步写 target=-0.001。
- B 组（无接触对照）：羊悬空于地面上方（y 抬高至不接触，重力下 vy 变化不影响水平判读；或临时关重力——二选一并记录，关重力本身是变量，优先悬空保留重力），其余与 A 完全相同。
- 每组每步记录：velBeforeSet、target、velImmediateReadBack、velBeforeStepAfterSync、velAfterStepBeforeEmit、impliedVx、dxSheep、sheepPos、是否接触地面（contact 计数）、writeSeq、overwriteSuspect。
- 判读：若 B 组步后速度被拉向 target（velAfterStep≈target）而 A 组不被拉，则支持地面接触/摩擦假设；若两组都不被拉，则否定摩擦为唯一原因，指向写入/求解时序；若两组都被拉，则原现象与初速量级或贴行状态有关，须回查。
- 附带同实验可顺带回答现象甲：比较两组 impliedVx 与 velBeforeSet/target 的关系；若 B 组 impliedVx=target 而 A 组=旧速度，则现象甲也与接触有关；若两组都=旧速度，则现象甲是步进时序问题，与摩擦无关。

实验须在独立诊断场景进行，不改 C01 判定逻辑与参数；结果只作根因证据，不直接改限位算法。

## 3. 时序问题分析（甲、乙分开）

- 甲的证据链：五点速度链中只有 impliedVx 与 velBeforeSet 恒等，与 target 无关；预测式 predPenIfTargetVel 系统性偏低、predPenIfOldVel 逐歩命中。当前两步前瞻假设「本步=旧速度、下步=新速度」，但实测下步仍按其设置前速度（即上一步步后速度）积分，新速度从未在位置积分中完整生效，故前瞻第二步假设被推翻。
- 乙的证据链：步后速度对小 target 不敏感、对大 target 敏感，呈黏滞/死区特征；每步仅衰减约 0.000016 m/s。creep 速度约 +0.0005 m/s 持续数百步，pen 每步 +0.00001~0.00002 累积超限（105 步首超 0.020004，最大 0.020107，243 步超限，传送拉回后锯齿复现）。
- 两者叠加才致超限：甲使限位指令晚一步且被稀释，乙使小负指令无法把速度拉负，羊以 creep 持续逼近并越过限界。修复若只解决其一（如只提前一步）仍可能被另一机制吞没，实验设计须分别验证。

## 4. 0.015m 内部目标方案再评估

- 余量意义：本次实测最大超出量 0.000107m，0.005m 余量约为其 47 倍；瞄准 0.015 时预期 maxIntrusion≈0.0151（推断，非实测）。
- 性质：这是本次单次运行的经验余量，不是已证明的上界。creep 累积量取决于贴行持续步数、初速度、接触状态与传送拉回周期，单次样本不能给出可证明上界；离线治理器证明（capW+单调）的前提参数（Dmax、alpha 界、e_max、Bmin）仍未实测标定。
- 边界条件（不能保证安全）：初速度更大导致单步位移超过余量（如 vx=2 时单步 0.0333m > 0.005）；接触状态变化使 creep 速度增大；贴行时间更长且无传送拉回时累积可超过 0.005；箱体反向运动使限界迎面移动；速度被其他代码覆盖。故 0.015 只能作为候选内部目标，须经第 2 节实验标定 creep 上界后，再决定是否足够；判定标准仍 ≤0.020 不变，瞄准值内收只严不宽。

## 5. 下一步最小实验（先验证什么）

先做第 2 节 A/B 对照（单变量：地面接触），一次运行同时判读甲、乙两现象的机制归属。理由：它决定修复方向——若摩擦黏滞成立，修复须用足够强负指令克服死区或内收目标避开死区；若时序成立，修复须按旧速度积分模型重构限位（如治理器）。在机制未明前不同时改限位算法、目标值与物理参数，避免多变量混杂无法归因。实验后凭日志再申请修复授权；修复仍须 Creator 复跑验证，C01 在 Bullet 穿透证据可用前最高标 UNVERIFIED。

## 结论分级

- 已实测证明：五点速度链数值、impliedVx=旧速度、creep 累积超限过程、箱近静止、无其他脚本覆盖、Trigger 63/重叠 69/sustained=true。
- 推断待验证：现象甲的步进时序机制、现象乙的地面摩擦黏滞机制、0.015 目标的预期效果。
- 无法保证：0.005 余量对所有初速/接触/时长的安全性；Bullet 真实穿透量。
