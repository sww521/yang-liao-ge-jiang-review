#!/bin/bash
set -e
cd ~/workspace/yang-hero-refine-002
B=~/workspace/tools/blender/blender-4.2.0-linux-x64/blender
for pct in 70 65 60; do
  $B -b --python scripts/build_fur_v21.py -- final E $pct > out/final-src-$pct.log 2>&1
  echo "source $pct done"; grep -E "FUR21|FROZEN|SOURCE" out/final-src-$pct.log
done
for pct in 70 65 60; do
  $B -b --python scripts/build_runtime_v21.py -- $pct > out/final-run-$pct.log 2>&1
  echo "runtime $pct done"; grep -E "FROZEN|RUNTIME" out/final-run-$pct.log
  ~/workspace/tools/gltf-transform/node_modules/.bin/gltf-transform optimize out/sheep-runtime-v21-bell$pct.glb out/sheep-runtime-v21-bell$pct-opt.glb --compress meshopt --texture-compress webp > out/opt-$pct.log 2>&1
  echo "opt $pct done $(stat -c%s out/sheep-runtime-v21-bell$pct-opt.glb)"
done
$B -b --python scripts/stats_v21.py > out/stats.log 2>&1; grep STATS out/stats.log
$B -b --python scripts/verify_frozen.py > out/verify.log 2>&1; echo "verify exit=$?"; tail -n 3 out/verify.log
echo ALL-FINAL-DONE
