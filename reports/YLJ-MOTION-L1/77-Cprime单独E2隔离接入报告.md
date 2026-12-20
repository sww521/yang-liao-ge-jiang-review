# 报告77 C′单独E2隔离接入与自动化验证（YLJ-CPRIME-E2-001）

基线HEAD `e9377d38b1fbae8bc0627d11598c29dbeb190917`（报告76最终，用户授权开干）。Gemini带完整背景实际调用，gemini-3.8-flash未降级。采纳：适配器隔离不回写夹具核心、xz映射同号固化、半隐式欧拉+dt固化1/60不做摩擦代偿、封存态step拒绝/NaN/dt负例、步序逆序跳步、M6拆逻辑/E3、M4量纲拆清；未采纳多writer并发（单线程同步仲裁已由writer唯一性+篡改负例覆盖）。

## 接入
新增 `reports/YLJ-CPRIME-IMPLEMENT-001/src/FixtureCPrimeAdapter.ts`：独立分支 `createFixtureBranch('CPrime')`（A/B/未知分支拒绝），只调用MotionCPrime，不调用MotionA/MotionB/L1Core，未改夹具核心/正式工程。映射：夹具(x,z)->C′(x,y:=z)同号；vy独立透传不覆写；output作水平加速度，半隐式欧拉 v+=output*dt、pos+=v*dt，dt固化1/60非此拒绝。逐step记录branch/runId/step/input/velReal/target/err/output/intent/externalNet/writerId/guardStates/velAfter/posAfter。`validateRunRecords`核分支/runId/writer/dt/步序连续/账本逐条target-output/err重算/积分重算/vy不变，并联validateLedger。

## M1–M8覆盖矩阵（诚实分级）
| 格 | E2本轮 | 说明 |
|---|---|---|
| M1基础移动 | PASS（起步/急停收敛/反向/斜向/模拟量） | Node积分，非Bullet |
| M2贴墙 | UNVERIFIED | 需Creator/Bullet碰撞，E3 |
| M3推动态箱 | UNVERIFIED | 需Bullet动量求解，E3 |
| M4外部冲量 | 部分PASS | externalNet合成+恢复；瞬时dv量纲不冒充，物理存活E3 |
| M5爆发 | 逻辑PASS | 空中拒绝/地面触发/target档；衰减物理E3 |
| M6犟住 | M6a逻辑PASS | Brace门控/target；阻挡位移闭环E3 |
| M7持续机关+平台 | M7a合成PASS | 持续源group cap；平台承载E3 |
| M8跳跃落地 | UNVERIFIED | vy透传已测，grounded/落地边沿E3 |

## 测试
新增E2 29/29 PASS（M1×7/M4×2/M5×3/M6a×2/M7a/Guard×2/负例11/dt）：负例含错分支A/B、dt、NaN、重复/逆序/跳步、记录篡改、writer串用A、记录缺失、账本篡改、绕适配器直调检测、封存后step拒绝且sealState=fail-seal-incomplete禁新run。原272/272保留，回归test-l1 510/510、test-fixture 78/78、static-check 58/58、test-guard-isolation 14/14 exit均0。原始输出`reports/YLJ-CPRIME-IMPLEMENT-001/raw/77-test-raw.txt`，Diff`raw/77-diff.txt`。性能见raw中test-cprime perf行（Node v24.22.1纯逻辑，不外推Creator/真机）。测试包待入仓核对（父代理浏览器上传后更新最终HEAD）。

## 声明
未改A/B、L1Core、FixtureMain、正式工程、冻结架构；未接Charge/Sprint；未启动Creator/微信/真机；未正式比较、未宣称胜过B；真实持久化未验证、封存恒incomplete；M2/M3/M7平台/M8物理UNVERIFIED待E3。停等ChatGPT复审，复审后申请E3授权。玩家可玩内容无新增。
