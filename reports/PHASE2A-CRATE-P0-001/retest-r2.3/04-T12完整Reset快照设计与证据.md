# T12快照（E3判定PASS）
顺序：真实越界（OUT-OF-BOUNDS y=-2.10，续跌至y=-15.47）→Reset→立即T12-RESET-SNAPSHOT→TEST SETUP北车道→复推。快照：crate(-2,0.45,0)距HOME0、线/角速度0、碰撞enabled；sheep(-4.2,0.7,0)距HOME0、线/角速度0、碰撞enabled；plateY=0.030、latched=false、triggerCount=0、cratePressing/sheepPressing/supportContact/qualified=false、currentEp=''；doorY=1.00、doorOpen=false、doorColEnabled=true；qiBefore=qiAfter=15.5（Reset犟气规则OPEN，只记录）；snapshotBeforeSetup=true、resetOk=true。
限制如实保留：CrateP0Core接触集合private且冻结未改，以public getters+夹具状态判定，日志明示，未伪造空数组。
北车道复推repushDx=4.49、latched=false、triggerCount=0、doorOpen=false，T12 PASS。证据evidence/e3-crate-p0-780f.txt。
