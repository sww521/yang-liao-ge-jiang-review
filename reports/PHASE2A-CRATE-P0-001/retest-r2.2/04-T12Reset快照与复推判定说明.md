# T12说明
阶段一Reset快照（任何摆位前）：crate距CRATE_HOME<0.05、线/角速度<0.05、latched=false、triggerCount=0、doorOpen=false、doorCol.enabled=true、cratePressing=false，日志T12-RESET-SNAPSHOT。
阶段二：TEST SETUP明确标注摆北车道(-3,0.45,-2.2)/羊(-4.4,0.7,-2.2)，东推1.2s，位移>0.2且全程不触发P0（dz=-2.2在承压带|dz|≤0.35外）。
判定=oobSeen∧resetOk∧复推位移∧!latched∧trigger=0∧doorCol启用。
