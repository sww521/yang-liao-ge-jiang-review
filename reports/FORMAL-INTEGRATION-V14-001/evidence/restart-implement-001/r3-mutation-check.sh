#!/bin/bash
set -u
E="$(cd "$(dirname "$0")" && pwd)"; C="$E/../../formal-top-hit-burst-001/assets/scripts/d1"
T="$E/e2-tests/restart-r3-e2-test.mjs"
mut(){ cp "$C/ProductionInputAdapter.ts" /tmp/r3mut.bak
 python3 -c "import pathlib;p=pathlib.Path('$C/ProductionInputAdapter.ts');s=p.read_text();assert '''$1''' in s;p.write_text(s.replace('''$1''','''$2''',1))"
 node "$T" >/dev/null 2>&1; rc=$?; cp /tmp/r3mut.bak "$C/ProductionInputAdapter.ts"
 [ "$rc" != "0" ] && echo "MUTATION-CAUGHT $3" || echo "MUTATION-MISSED $3"; }
mut "if(visible){ try{p.registerRetryHit();}" "try{p.registerRetryHit();}catch(_e){} if(false){" fake-hit-allowed
mut "catch(_e){ try{deps.onPreGateFailure('pre-gate-exception');}catch(_e2){}" "catch(_e){ throw _e;" pregate-escape
node "$T" >/dev/null 2>&1; echo "RESTORED-EXIT $?"
