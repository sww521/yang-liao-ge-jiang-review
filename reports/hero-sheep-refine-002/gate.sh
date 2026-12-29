#!/bin/bash
# Machine gate for YLJ-HERO-SHEEP-REFINE-002 stage. Exit !=0 on any failure.
set -u
STAGE="$(cd "$(dirname "$0")/../stage" && pwd)"
fail=0; checks=0
req() { checks=$((checks+1)); if [ ! -s "$STAGE/$1" ]; then echo "FAIL missing $1"; fail=$((fail+1)); else echo "PASS exists $1 $(stat -c%s "$STAGE/$1")B"; fi; }
for pct in 70 65 60; do
  req "sheep-refine-v21-bell$pct.blend"; req "sheep-source-v21-bell$pct.glb"
  req "sheep-runtime-v21-bell$pct.blend"; req "sheep-runtime-v21-bell$pct.glb"
  req "sheep-runtime-v21-bell$pct-opt.glb"; req "stats-v21-bell$pct.json"
  req "v21-bell$pct-front.jpg"; req "v21-bell$pct-oblique.jpg"; req "v21-bell$pct-side.jpg"
done
req fur-v21-color.png; req fur-v21-normal.png
req HERO-SHEEP-REFINE-002.md; req asset-sha256.txt; req verify-result.json
req compare-v20-v21-front.jpg; req compare-v21-bell-70-65-60.jpg
req v21-bell65-gameview.jpg; req v21-bell65-headtop.jpg; req v21-bell65-belly.jpg
req v21-bell65-trot-f1.jpg; req v21-bell65-clay-connection.jpg
# sha256 manifest re-check
checks=$((checks+1))
if (cd "$STAGE" && sha256sum -c asset-sha256.txt > /tmp/gate-sha.log 2>&1); then
  echo "PASS sha256 manifest $(grep -c ': OK' /tmp/gate-sha.log) files"
else echo "FAIL sha256 manifest"; grep -v ': OK' /tmp/gate-sha.log | head; fail=$((fail+1)); fi
# verify result must show zero fails
checks=$((checks+1))
if grep -q '"fails": \[\]' "$STAGE/verify-result.json"; then echo "PASS verify-result fails=[]";
else echo "FAIL verify-result"; fail=$((fail+1)); fi
echo "GATE checks=$checks fails=$fail"
[ "$fail" -eq 0 ]
