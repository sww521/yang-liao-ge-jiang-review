#!/bin/bash
# 五项负面测试：真实注入错误副本，检查器必须 exit 1 检出
cd "$(dirname "$0")/.."
SRC=project/sheep-v4-test/assets/scripts/SheepV4Bootstrap.ts
GLB=project/sheep-v4-test/assets/resources/sheep-v4-animated.glb
mkdir -p evidence/negative
run() {
  name="$1"; file="evidence/negative/$name.ts"
  node tests/check_action.mjs "$file" "$GLB" > "evidence/negative/$name.log" 2>&1
  code=$?
  echo "$name checker_exit=$code $(grep -c '^FAIL' evidence/negative/$name.log) FAIL lines"
  grep '^FAIL' "evidence/negative/$name.log" | head -3
  if [ "$code" -eq 0 ]; then echo "NEGATIVE TEST FAILED TO DETECT: $name"; exit 1; fi
}
sed 's/const SQUASH_Y = 0.72/const SQUASH_Y = 0.68/' "$SRC" > evidence/negative/neg1-squash-068.ts
sed 's/const PIVOT_Y = 0.53/const PIVOT_Y = 0/' "$SRC" > evidence/negative/neg2-pivot-feet.ts
sed 's/const FLY_DURATION = 1.15/const FLY_DURATION = 0.90/' "$SRC" > evidence/negative/neg3-duration-changed.ts
sed 's/p.setRotationFromEuler(-360 \* ph/p.setRotationFromEuler(-350 * ph/' "$SRC" > evidence/negative/neg4-interrupt-residual.ts
sed 's/n.setScale(1 + (SQUASH_XZ - 1) \* c/n.setScale(n.scale.x + (SQUASH_XZ - 1) * c/' "$SRC" > evidence/negative/neg5-accumulation.ts
run neg1-squash-068
run neg2-pivot-feet
run neg3-duration-changed
run neg4-interrupt-residual
run neg5-accumulation
echo "ALL 5 NEGATIVE TESTS DETECTED"
