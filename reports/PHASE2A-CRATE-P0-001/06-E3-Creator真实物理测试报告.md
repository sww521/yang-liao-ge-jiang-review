# E3判定：12/15，未通过（停等ChatGPT复审定点修正）

日志 runId CRATEP0-20261222031506-e496，32753字节，外部SHA256 279c8a74648e90abe368c7c805fd6c3c96441d173bd0b6a0f17cc99a872723ad，归档 evidence/e3-crate-p0-e496.txt。DONE自动导出成功，EXPORT-SHA不可用（digest undefined）已标注外部哈希。SOURCE gitHeadBase=8dc5e9cd9d107606bc3e48b376026a8512c94103+PHASE2A-CRATE-P0-001，TopHitCoreSha256=17b097ea…与归档一致。SCRIPTED-INPUT，非正式摇杆。

## 结果
PASS：T01无接触、T02正面推箱7.05m gain8且压板触发、T04斜向、T06贴墙、T07压板P0-TRIGGER triggerCount=1门开碰撞禁用、T09持续承压不重触发、T10离板锁存门仍开、T11 Reset恢复、T12越界检测、T13夹持可恢复、T14垫脚站立、T15旧代次拒绝+新鲜Reset（受控注入，真场景重载未验证）。

FAIL（原样保留，不改判）：
- T03 verdict=FAIL：qi 8->15.5。证据显示非Stay重结算（STAY settle=false、stayCount=75），而是T02接触ep1在TEST-END后EXIT、T03新回合ep2独立结算gain7.5；判定条件 settleCount===snap.settles 与时序冲突，属夹具判定/编排缺陷。
- T05 verdict=FAIL（真实行为失败）：木桩引导未 bound，crate z=2.75（阈值<1.45）贴南墙，crateMoved=4.35m。斜推方向/木桩布置需定点修正。
- T08 verdict=FAIL：证据本身成立（PLATE-ENTER Sheep、P0-NO-TRIGGER SHEEP_ALONE、latched=false triggerCount=0、EXIT stayCount=28），但判定要求结束时 sheepPressing=true，羊已离板走到x=2.85故false，属判定取样时点缺陷。

## 结论
核心链（真实推箱→压板→锁存开门→离板仍开→Reset恢复）证据成立；但15项未全过，2A未通过，执行者不自宣通过。未改正式工程/B1/B2a/D1/Q12，未进2B/2C/2D，E5未验证。下一步定点修正T03/T08判定与T05引导后复测，停等ChatGPT复审。
