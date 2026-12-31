#!/bin/bash
set -e
cd "$(dirname "$0")/.."
GT="npx -y @gltf-transform/cli@4.5.1"
$GT weld scene-promo-high.glb promo-weld.glb
$GT simplify promo-weld.glb promo-simp.glb --ratio 0.14 --error 0.01
$GT resize promo-simp.glb promo-resize.glb --width 512 --height 512
$GT prune promo-resize.glb promo-prune.glb
$GT dedup promo-prune.glb scene-promo-opt.glb
cp scene-promo-opt.glb creator/assets/scene/scene-promo-opt.glb
ls -lh scene-promo-high.glb scene-promo-opt.glb
