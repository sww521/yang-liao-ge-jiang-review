# YLJ-FORMAL-INTEGRATION-V14-E3-CLOSURE-002 整改报告
基线 690d29098e5f095723e74fa5b470efb576bd8000。仅隔离工程，topHit 关闭，冻结参数未改。
1 爆发预检：Adapter.burstPrecheck 统一入口，qi>=60 且状态可执行才喂方向；低气量拒绝记 BURST-REJECT，不改方向/移动/pending。键盘 Shift 同门禁。
2 掉落普通失败：fall 调 system.reset('local')，不走 full；保留犟气/阶段/背负/救援；检查点 OPEN 未扩展；阈值 y<-5（地面0.66/平台2.65 依据）。
3 落地：仅法线 n.y>0.5 脚下支撑触发 onLand，删名称/高度兜底，法线缺失保守拒绝；墙面侧面不解锁。
4 失焦：blur 统一清按键/锁存/犟住/移动/pending/触点；真实 KEYUP 立即生效无窗口；onDestroy 解两套监听。
5 构建隔离：见 构建配置说明.md，正式产物核验 UNVERIFIED（本机无 Creator）。
6 事件配对：ENTER 全覆盖 UUID，LAND 独立，56/54 差额为掉穿重置中断，见 evidence/事件配对表.md。
待用户 Creator 复测，不自宣通过。

## Gemini复审补正
- 低气拒绝清 pendingImpulse。
- 掉落重置前对未结束接触补 CONTACT-ABORT(uuid) 闭环。
- reset(local) 经 MotionSystem 清速度冲量同步；阈值配置化待正式关卡。
- 失焦 blur 与 EVENT_HIDE 双覆盖（Adapter onHide 已有）。
- 构建隔离正式产物仍 UNVERIFIED，须 Creator 环境核验，不冒充完成。
