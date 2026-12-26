# 02 B1 Reset恢复闭环修正报告
- 复现红：新测试首跑第二次显式Reset被not-ready拒绝、onShow把safeStop偷开为idle、基础配置不存在，EXIT=1。
- 唯一方案受控重试：ResetGate仅在ready，或ready=false且(mode=safeStop/reset或physicsFault)时放行显式Reset；suspended拒绝；resetInProgress防重入；成功且无physicsFault才ready=true；失败保持ready=false+safeStop，不伪装physicsFault。
- onShow：仅ready=true且无physicsFault且不在Reset中才endReset(true)；失败后回前台不自动开，显式Reset可恢复。
- MotionSystem：syncOk后独立读回位置与目标差<0.05且残余速度<0.05才成功，否则回滚账本/世界/物理并safeStop。
- 验证：formal-v11-e2-test B1十组全过（首次失败、重试成功、重试再失败、hide/show、非恢复态拒绝、physicsFault不回归、异常、位置核验不符、速度核验不符、重入、后台故障）；变异去掉重试放行6 FAIL、去掉onShow ready检查2 FAIL，恢复后全绿。
