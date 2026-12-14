# C01失败分析（931bf86f，只分析未改代码）
## 结论
C01 FAIL真实：scriptGeomMaxIntrusion=0.0294>CLAMP_GAP0.02，sustained=false。C07 DATA-ONLY不变。
## 1 侵入0.0294
simStep79 sheepX=-0.6831 penPre=-0.0021；80预测钳制driveVx=1.324，但羊本步仍移动0.0315m(=1.89*dt旧速度)，到-0.6516侵入0.0294；81才拉回limit-0.6610。证据指向setLinearVelocity在本步积分未完全生效/一歩滞后（set后syncSceneToPhysics再step），预测公式假设速度立即生效不成立。之后稳定0.0200-0.0201。
## 2 overlapBroken66
enter64/settle65时羊-1.1556/-1.1241，几何overlap定义羊右缘>=箱sense左缘(boxX-0.7=-0.7)，66羊右缘-0.7426仍false，69才true。Trigger感应范围与几何overlap定义/采样时机不一致，sustained从enter后立即要求overlap，必然误报中断。stayCount持续增长、无exit，实际接触未断。
## 3 共同根因
部分共同：边界时序/定义未对齐（速度一歩滞后、Trigger与几何阈值不同），非箱体物理异常；箱冲量后0.891衰减停0.069正常。
## 4 冲突
脚本Motor限位与Bullet速度积分时序冲突；羊-箱分组分离无Bullet接触，限位全靠脚本。
## 5 Bullet穿透
分组分离无接触流形，Creator无可靠接触深度API，仍UNAVAILABLE/UNVERIFIED。可靠方案：独立探针同组实体碰撞读接触点/法线，或sweepCapsule预测距离，均须新探针验证不得冒充。
## 6 最小修复建议（待批准）
只改CollisionSettlementScene.ts：①钳制提前一歩/按实测旧速度预测并在越限前限速，保留0.02不放宽；②overlapBroken只在首次几何overlap成立后开始计中断，或统一Trigger/几何定义；③日志加速度设置前后回读。副作用：提前减速改变接触时序须复测。不得删失败条件、C07不升级。
