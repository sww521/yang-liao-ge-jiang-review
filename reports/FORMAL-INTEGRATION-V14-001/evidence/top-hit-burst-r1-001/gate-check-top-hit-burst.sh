#!/bin/bash
# YLJ-V14-TOPHIT-BURST-001 machine gate. Usage: gate-check-top-hit-burst.sh <candidate-dir>
fail=0
C="$1"
chk(){ if eval "$2"; then echo "PASS $1"; else echo "FAIL $1"; fail=1; fi; }
chk "candidate exists" "[ -d '$C/assets/scripts' ]"
chk "185 files" "[ \$(find '$C' -type f | wc -l) -eq 185 ]"
chk "assembly uses enabled params" "grep -q topHitBurstActionParams '$C/assets/scripts/d1/ProductionAssembly.ts'"
chk "assembly no base params" "! grep -q 'baseActionParams(cfg)' '$C/assets/scripts/d1/ProductionAssembly.ts'"
chk "assembly no TOPHIT-DISABLED" "! grep -q TOPHIT-DISABLED '$C/assets/scripts/d1/ProductionAssembly.ts'"
chk "qiInitial 30 adjudicated" "grep -q 'qiInitial: 30' '$C/assets/scripts/production/ProductionConfig.ts'"
chk "no qiInitial 60" "! grep -q 'qiInitial: 60' '$C/assets/scripts/production/ProductionConfig.ts'"
chk "gains adjudicated" "grep -q 'gains: \[8, 7.5, 7, 6.5, 6, 5.5\]' '$C/assets/scripts/production/ProductionConfig.ts'"
chk "cooldown 650" "grep -q 'cooldownMs: 650' '$C/assets/scripts/production/ProductionConfig.ts'"
chk "classification explicit" "grep -q \"LightCrate: 'light'\" '$C/assets/scripts/d1/TopHitPolicy.ts' && grep -q \"MediumBlock: 'medium'\" '$C/assets/scripts/d1/TopHitPolicy.ts'"
chk "DynamicCube not classified" "! grep -q 'DynamicCube:' '$C/assets/scripts/d1/TopHitPolicy.ts'"
chk "fixtures mass2/8" "grep -q 'DYNAMIC,2' '$C/assets/scripts/d1/ProductionAssembly.ts' && grep -q 'DYNAMIC,8' '$C/assets/scripts/d1/ProductionAssembly.ts'"
chk "pre-solve velocity sample" "grep -q preSolveVel '$C/assets/scripts/d1/ProductionAssembly.ts'"
chk "no joystick speed substitute" "! grep -q 'speed:am.params.moveSpeed' '$C/assets/scripts/d1/ProductionAssembly.ts'"
chk "targetId rejection" "grep -q missing-target-id '$C/assets/scripts/d1/ActionManager.ts'"
chk "HUD one decimal" "grep -q 'qi.toFixed(1)' '$C/assets/scripts/d1/ProductionAssembly.ts'"
chk "burst cost from config" "grep -q 'am.qi<am.params.burstCost' '$C/assets/scripts/d1/ProductionInputAdapter.ts'"
chk "formal identity" "grep -q \"return 'formal'\" '$C/assets/scripts/d1/ProductionAssembly.ts'"
# BuildGate.ts contains the diagnostic authorizer string by design (baseline);
# the formal entry must not claim that identity.
chk "formal entry not diagnostic identity" "! grep -q E4-ReleaseDiagnostic '$C/assets/scripts/d1/ProductionAssembly.ts'"
chk "no RESET button in formal" "! grep -q \"mk('RESET'\" '$C/assets/scripts/d1/ProductionAssembly.ts'"
chk "no testOnly in production" "! grep -rq 'testOnly:true' '$C/assets/scripts'"
chk "no direct entry" "! grep -rqE 'directBegin|directMove|directEnd' '$C/assets/scripts'"
chk "no braceEffective invented caller" "! grep -q 'setBraceEffective(true)' '$C/assets/scripts/d1/ProductionAssembly.ts'"
chk "game.json template no workers" "! grep -q workers '$C/build-templates/wechatgame/game.json'"
chk "R1 crate registry wiring" "grep -q registerCrateTarget '$C/assets/scripts/d1/ProductionAssembly.ts' && grep -q 'crateId:entry?.crateId' '$C/assets/scripts/d1/ProductionAssembly.ts'"
chk "R1 target registry unique identity" "grep -q 'class TargetRegistry' '$C/assets/scripts/d1/TopHitPolicy.ts' && grep -q 'targetRegistry.resolve' '$C/assets/scripts/d1/ProductionAssembly.ts'"
chk "R1 no targetId from node name" "! grep -q 'targetId=(typeof other' '$C/assets/scripts/d1/ProductionAssembly.ts'"
chk "R1 reset fixture bullet verify" "grep -q readBulletTransform '$C/assets/scripts/d1/ProductionAssembly.ts' && grep -q homeRot '$C/assets/scripts/d1/ProductionAssembly.ts'"
chk "R1 reset before ready callback" "grep -q onResetBeforeReady '$C/assets/scripts/d1/ProductionAssembly.ts'"
chk "R1 README current" "grep -q 'formal-top-hit-burst-001' '$C/README.md' && grep -q 'topHit 已启用' '$C/README.md'"
# R4 checks
if grep -q "posSrc=node\|rotSrc=node\|pp=bt?bt.position:wp" "$C/assets/scripts/d1/ProductionAssembly.ts"; then echo "FAIL R4 node fallback present"; fail=1; else echo "PASS R4 no node fallback"; fi
grep -q "resetFixturesProduction" "$C/assets/scripts/d1/ProductionAssembly.ts" && echo "PASS R4 production verify used" || { echo "FAIL R4 verify missing"; fail=1; }
# R4-002 checks
chk "R4-002 per-candidate impl isolation" "grep -q candidateGetters '$C/assets/scripts/d1/BulletPhysicsPort.ts' && grep -q candidate-exception '$C/assets/scripts/d1/BulletPhysicsPort.ts'"
chk "R4-002 stage diagnostic log" "grep -q 'stage=' '$C/assets/scripts/d1/BulletPhysicsPort.ts' && grep -q 'actual=unavailable' '$C/assets/scripts/d1/BulletPhysicsPort.ts' && grep -q 'fixture=' '$C/assets/scripts/d1/BulletPhysicsPort.ts'"
chk "R4-002 no bare exception log" "! grep -q 'err=exception' '$C/assets/scripts/d1/BulletPhysicsPort.ts'"
echo "GATE-EXIT=$fail"
exit $fail
