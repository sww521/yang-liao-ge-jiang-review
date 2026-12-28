#!/bin/bash
set -u
EV="$(cd "$(dirname "$0")" && pwd)"
CAND="$EV/../../formal-top-hit-burst-001"
fail=0
chk(){ if eval "$2"; then echo "GATE-PASS $1"; else echo "GATE-FAIL $1"; fail=1; fi; }
chk file-count-185 "[ \$(find \"$CAND\" -type f | wc -l) -eq 185 ]"
chk formal-identity "grep -q \"return 'formal'\" \"$CAND/assets/scripts/d1/ProductionAssembly.ts\""
chk no-diagnostic-entry "! grep -q \"return 'E4-ReleaseDiagnostic'\" \"$CAND/assets/scripts/d1/ProductionAssembly.ts\""
chk no-testonly "! grep -rq 'testOnly:true' \"$CAND/assets\""
chk qi30 "grep -rq 'qiInitial:30\|qiInitial=30' \"$CAND/assets/scripts/production/ProductionConfig.ts\""
chk checkpoint-open "grep -q 'checkpoint-snapshot-fields-open' \"$CAND/assets/scripts/d1/MotionSystem.ts\""
chk single-gate "grep -q 'this.adapter.gate()' \"$CAND/assets/scripts/d1/ProductionAssembly.ts\" && ! grep -q 'new ResetGate(' \"$CAND/assets/scripts/d1/ProductionAssembly.ts\""
chk no-after-physics-count "! grep -q 'AFTER_PHYSICS' \"$CAND/assets/scripts/d1/ProductionInputAdapter.ts\" && [ \$(grep -c 'AFTER_PHYSICS' \"$CAND/assets/scripts/d1/BulletPhysicsPort.ts\") -eq 1 ]"""
chk pause-ui "grep -q '暂停' \"$CAND/assets/scripts/d1/ProductionAssembly.ts\" && grep -q '确认重开' \"$CAND/assets/scripts/d1/ProductionAssembly.ts\" && grep -q '重试重开' \"$CAND/assets/scripts/d1/ProductionAssembly.ts\""
chk counter "grep -q 'BulletSubstepCounter' \"$CAND/assets/scripts/d1/BulletPhysicsPort.ts\" && grep -q 'DynamicsWorld_stepSimulation' \"$CAND/assets/scripts/d1/BulletPhysicsPort.ts\""
chk script-meta-imported-false "! grep -rl 'typescript' \"$CAND/assets/scripts\" --include='*.meta' | xargs grep -l '\"imported\": *true' | grep -q ."""
chk e2-green "node \"$EV/e2-tests/restart-implement-e2-test.mjs\" >/dev/null 2>&1"
echo "GATE-EXIT $fail"
exit $fail
