#!/bin/bash
set -u
E="$(cd "$(dirname "$0")" && pwd)"; C="$E/../../formal-top-hit-burst-001/assets/scripts/d1"
T="$E/e2-tests/restart-r2-e2-test.mjs"
cp "$C/ProductionInputAdapter.ts" /tmp/r2mut.bak
python3 -c "import pathlib;p=pathlib.Path('$C/ProductionInputAdapter.ts');s=p.read_text();p.write_text(s.replace('try{fallback();}catch(_e2){}','',1))"
node "$T" >/dev/null 2>&1; rc=$?
cp /tmp/r2mut.bak "$C/ProductionInputAdapter.ts"
[ "$rc" != "0" ] && echo "MUTATION-CAUGHT fallback-removed" || echo "MUTATION-MISSED fallback-removed"
node "$T" >/dev/null 2>&1; echo "RESTORED-EXIT $?"
