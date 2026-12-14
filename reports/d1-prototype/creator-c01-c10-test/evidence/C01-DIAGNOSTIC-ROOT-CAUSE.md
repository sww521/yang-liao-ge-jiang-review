# C01 Creator/Bullet 实测根因分析（诊断日志 e9de6b4d）

只分析，未改源码/ZIP，未运行新测试。C01 仍 FAIL/UNVERIFIED（Bullet 真实穿透 UNAVAILABLE），C07 本轮 7/6 组判 UNVERIFIED（重复采样，另案）。

## 实测事实（日志直接证明）

1. **本步位移恒等于设置前旧速度×dt，设置速度本步不积分。** diagStep 78：velBeforeSet=1.890210，target=0.515244，impliedVx=1.890210，dxMinusOldVelDt=0.000000，dxMinusTargetDt=0.022916。79–115 步同型：impliedVx 逐歩等于 velBeforeSet（105 步 0.000604=0.000604），predPenIfOldVel 与 actualPen 逐歩相等，predPenIfTargetVel 系统性偏低（105 步 0.019989 vs 实际 0.020004）。
2. **回读值≠积分速度。** velImmediateReadBack 与 velBeforeStepAfterSync 均等于 target（105 步 -0.000332），但本步位移按旧速度积分、步后速度 velAfterStepBeforeEmit=+0.000588。回读只能证明包装层接受了写入，不能证明 Bullet 本步按此积分。
3. **步后速度近乎与小目标速度无关、只缓慢衰减。** 84–115 步 target 从 +0.0179 降到 -0.006157，步后速度却始终≈设置前速度-0.000016/步（105 步 0.000604→0.000588，115 步 0.000456→0.000443）。即小幅负速度指令没有把步后速度拉负，羊以约 0.0005 m/s 持续 creep 前进。
4. **超限是 creep 累积、非单步冲过。** pen 84 步 0.019701 起每步 +0.00001~0.00002，105 步首次 0.020004，最大值 0.020107（diagStep 202），共 243 步超 0.02；116 步 clamp 传送拉回后再次 creep 超限，呈锯齿。箱体几乎不动（dxBox=-0.000001/步，boxVel≈-0.000063），箱运动不是预测误差来源。
5. **无其他脚本覆盖。** DIAG-WRITERS 审计只有 CollisionSettlementScene 写速度；overwriteSuspect 全程 false，步间速度/位置差为 0。Trigger enter=63、几何重叠建立=69、sustained=true，接触时序已修复，不是本轮超限原因。

## 根因排序（推断，证据强弱标注）

1. **（强）速度写入与位置积分的步序错位**：手动 syncSceneToPhysics→step 时序下，本步位置按写入前速度积分，写入速度只影响步后速度状态。两步前瞻公式假设"本步旧速度、下步新速度"，但实测步后速度并不等于新速度（见事实3），公式的下步速度假设不成立，预测因此每步低估约 (implied-target)×dt 并累积。
2. **（中）地面接触/摩擦求解吞掉小速度指令**：羊贴地（y≈0.636），步后速度衰减量恒定约 0.000016/步且对小 target 不敏感，符合接触摩擦冲量上限/静摩擦黏滞的表现；target 较大时（78 步 0.515→步后 0.408）步后速度确被拉向 target，说明写入并非完全无效，而是小指令被接触求解覆盖。具体是摩擦、接触约束还是包装层同步覆盖，日志不能区分，须额外实验（如离地对照、改摩擦对照）验证——本轮不改参数。
3. **（弱/已排除）** 箱体运动、Trigger 时序、其他脚本覆盖、冲量参数：均有日志证据排除。

## 最小修复方案（待批准实施）

只改 `CollisionSettlementScene.ts` C01 driveVx 计算一处：限位瞄准内部目标 0.015m（cap 公式中以 0.015 代替 CLAMP_GAP 作为瞄准值），判定标准仍 `scriptGeomMaxIntrusion <= CLAMP_GAP (0.02m)` 不变、不删失败条件。理由：实测 creep 超出量最大仅 0.000107m，0.005m 余量覆盖 40 倍以上；且与已审查的广义上限组+单调方案内部目标一致，后续可平滑升级为完整治理器。副作用：羊贴箱距离略增（pen 停在约 0.015），持续接触/trigger 判定不受影响（重叠建立步不变）；不改任何物理参数、分组、冲量。备选（不推荐先行）：pen 超内部目标时给强负速度（如 -0.05）克服黏滞——阈值未经实测标定，可能引起抖动，须先做速度阶梯实验。

验证：用户 Windows 同步骤复跑，预期 VERDICT scriptGeomMaxIntrusion≈0.0151≤0.02、sustained=true；C01 脚本判据全过仍只标 UNVERIFIED（Bullet 穿透 UNAVAILABLE），不宣布 PASS。C07 重复采样（7/6）须另案修复后再判 DATA-ONLY。

## 结论分级

- 已实测证明：本步位移=旧速度积分、回读≠积分速度、小负指令不拉负步后速度、creep 累积超限 0.000107、无覆盖脚本、箱近静止。
- 日志推断：步序错位+地面接触黏滞为根因组合。
- 待实验验证：摩擦/接触/同步三者各自贡献、强负速度阈值、Dmax 与 alpha/e_max 标定。
