#!/bin/bash
# R1 mutation injection: each mutation must make restart-r1-e2-test FAIL.
set -u
E="$(cd "$(dirname "$0")" && pwd)"
C="$E/../../formal-top-hit-burst-001/assets/scripts/d1"
T="$E/e2-tests/restart-r1-e2-test.mjs"
run(){ node "$T" >/dev/null 2>&1; echo $?; }
mut(){ # file old new label
  cp "$C/$1" /tmp/r1mut.bak
  python3 -c "import pathlib,sys;p=pathlib.Path('$C/$1');s=p.read_text();assert '''$2''' in s;p.write_text(s.replace('''$2''','''$3''',1))"
  rc=$(run); cp /tmp/r1mut.bak "$C/$1"
  if [ "$rc" != "0" ]; then echo "MUTATION-CAUGHT $4"; else echo "MUTATION-MISSED $4"; fi
}
mut ProductionInputAdapter.ts "if(this.adapter.epoch!==this.epochAtBegin){this.fail('epoch-mismatch');return 'failed';}" "" epoch-check-removed
mut MotionSystem.ts "this.world.phase='OUTBOUND';" "" phase-reset-removed
mut ProductionInputAdapter.ts "if(this.state!=='executing'&&this.state!=='playing')return false;" "if(this.state!=='executing')return false;" markFailed-playing-reverted
rc=$(run); echo "RESTORED-EXIT $rc"
