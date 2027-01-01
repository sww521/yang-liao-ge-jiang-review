#!/bin/bash
# CLOSE-004 optimize pipeline. Run from a clean-build dir assembled from
# package src/ + assets/source/ (see evidence/rebuild). Stage files are kept
# so every stage can be audited (evidence/rebuild/STAGE-BY-STAGE-*).
# Stages: weld -> simplify(ratio 0.14,error 0.01) -> resize 512 -> prune ->
# dedup -> repair_nonmanifold (vertex split, geometry unchanged) -> prune.
set -e
cd "$(dirname "$0")/.."
if [ -x "$HOME/workspace/tools/gltf-transform/node_modules/.bin/gltf-transform" ]; then
  GT="$HOME/workspace/tools/gltf-transform/node_modules/.bin/gltf-transform"
else
  GT="npx -y @gltf-transform/cli@4.5.1"
fi
echo "gltf-transform: $GT"
$GT --version
$GT weld scene-promo-high.glb promo-weld.glb
$GT simplify promo-weld.glb promo-simp.glb --ratio 0.14 --error 0.01
$GT resize promo-simp.glb promo-resize.glb --width 512 --height 512
$GT prune promo-resize.glb promo-prune.glb
$GT dedup promo-prune.glb promo-dedup.glb
python3 src/repair_nonmanifold.py promo-dedup.glb promo-repaired.glb
$GT prune promo-repaired.glb scene-promo-opt.glb
ls -lh scene-promo-high.glb promo-weld.glb promo-simp.glb promo-resize.glb \
       promo-prune.glb promo-dedup.glb promo-repaired.glb scene-promo-opt.glb
sha256sum scene-promo-high.glb promo-weld.glb promo-simp.glb promo-resize.glb \
          promo-prune.glb promo-dedup.glb promo-repaired.glb scene-promo-opt.glb
