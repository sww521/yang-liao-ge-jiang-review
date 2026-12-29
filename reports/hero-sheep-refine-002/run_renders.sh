#!/bin/bash
set -e
cd ~/workspace/yang-hero-refine-002
B=~/workspace/tools/blender/blender-4.2.0-linux-x64/blender
$B -b --python scripts/render_evidence.py -- out/sheep-refine-v21-bell65.blend v21-bell65 full65 > out/render-full65.log 2>&1; echo full65 done; grep -c rendered out/render-full65.log
$B -b --python scripts/render_evidence.py -- ~/workspace/yang-bell-cavity-close/out/sheep-refine-bell65.blend v20-bell65 compare > out/render-v20.log 2>&1; echo v20 done; grep -c rendered out/render-v20.log
for pct in 70 60; do
$B -b --python scripts/render_evidence.py -- out/sheep-refine-v21-bell$pct.blend v21-bell$pct tier > out/render-tier$pct.log 2>&1; echo tier$pct done; grep -c rendered out/render-tier$pct.log
done
$B -b --python scripts/render_evidence.py -- out/sheep-refine-v21-bell65.blend v21-bell65 clay > out/render-clay.log 2>&1; echo clay done
$B -b --python scripts/render_evidence.py -- out/sheep-runtime-v21-bell65.blend v21-bell65 dynamic > out/render-dynamic.log 2>&1; echo dynamic done; grep -c rendered out/render-dynamic.log
echo ALL-RENDERS-DONE
