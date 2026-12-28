#!/bin/bash
# Reverse fault injection: each mutation must make the E2 suite FAIL.
set -u
SRC="$(cd "$(dirname "$0")/../.." && pwd)"
WORK="$(mktemp -d)"
mkdir -p "$WORK/reports/FORMAL-INTEGRATION-V14-001/evidence/restart-implement-001"
cp -a "$SRC/formal-top-hit-burst-001" "$WORK/reports/FORMAL-INTEGRATION-V14-001/"
cp -a "$(dirname "$0")/e2-tests" "$WORK/reports/FORMAL-INTEGRATION-V14-001/evidence/restart-implement-001/"
CAND="$WORK/reports/FORMAL-INTEGRATION-V14-001/formal-top-hit-burst-001/assets/scripts/d1"
TEST="$WORK/reports/FORMAL-INTEGRATION-V14-001/evidence/restart-implement-001/e2-tests/restart-implement-e2-test.mjs"
cp -a "$CAND" "$WORK/orig"
run_mut(){
  name="$1"; file="$2"; from="$3"; to="$4"
  cp -a "$WORK/orig/." "$CAND/"
  python3 - "$CAND/$file" "$from" "$to" <<'PY'
import pathlib,sys
p=pathlib.Path(sys.argv[1]);s=p.read_text()
assert sys.argv[2] in s, sys.argv[2]
p.write_text(s.replace(sys.argv[2],sys.argv[3],1))
PY
  if node "$TEST" >"$WORK/out.log" 2>&1; then echo "MUTATION-SURVIVED $name"; else echo "MUTATION-CAUGHT $name ($(grep -c '^FAIL' "$WORK/out.log") fails)"; fi
}
run_mut zero-step-counts BulletPhysicsPort.ts "const expected=Math.abs(timeStep)<=1.1920929e-7?0:1;" "const expected=Math.abs(timeStep)<=1.1920929e-7?1:1;"
run_mut return-mismatch-accepted BulletPhysicsPort.ts "if(result!==expected){this.untrustedSeq++;return;}" "if(false){this.untrustedSeq++;return;}"
run_mut ready-early ProductionInputAdapter.ts "if(done>=this.hooks.requiredSubsteps){" "if(done>=0){"
run_mut untrusted-ignored ProductionInputAdapter.ts "if(snap.untrustedSeq!==this.baseUntrusted){" "if(false){"
run_mut cancel-executes ProductionInputAdapter.ts "cancelConfirm():boolean{ if(this.state!=='confirm')return false; this.state='paused'; return true; }" "cancelConfirm():boolean{ if(this.state!=='confirm')return false; this.state='executing'; return true; }"
run_mut anti-penetration-removed ProductionInputAdapter.ts "nowWallMs-this.confirmShownAt<PauseRestartUiCore.ANTI_PENETRATION_MS" "nowWallMs-this.confirmShownAt<0"
run_mut failure-record-erased ProductionInputAdapter.ts "this.adapter.resetFailed=false; this.adapter.fallRecoverFailed=false;" "this.adapter.resetFailed=false; this.adapter.resetFailures=[]; this.adapter.fallRecoverFailed=false;"
run_mut rotation-not-verified BulletPhysicsPort.ts "if(!(dot>0.999))" "if(!(dot>-1))"
run_mut node-fallback-pass BulletPhysicsPort.ts "if(!bt||bt.error||!bt.position)return {ok:false" "if(!bt||bt.error||!bt.position)return {ok:true"
run_mut pause-accumulates-nowms ProductionAssembly.ts "const gameplayFrozen=" "this.nowMs+=dt*1000;const gameplayFrozen="
cp -a "$WORK/orig/." "$CAND/"
node "$TEST" >"$WORK/out.log" 2>&1 && echo "RESTORED-GREEN $(tail -1 "$WORK/out.log")" || echo "RESTORED-RED"
rm -rf "$WORK"
