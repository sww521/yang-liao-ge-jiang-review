#!/bin/bash
# 机器门禁：从头执行全部检查，任一失败最终退出码非零。输出同步写入 gate-check.log。
set -u
DIR="$(cd "$(dirname "$0")" && pwd)"
if [ -z "${GATE_LOGGED:-}" ]; then
  GATE_LOGGED=1 bash "$0" "$@" 2>&1 | tee "$DIR/gate-check.log"
  exit ${PIPESTATUS[0]}
fi
fails=0
check() { # name condition_result detail
  if [ "$2" -eq 0 ]; then echo "PASS $1 | $3"; else echo "FAIL $1 | $3"; fails=1; fi
}
cd "$DIR"
echo "gate_dir=$DIR"
echo "node=$(node --version 2>&1)"
# 1 关键文件存在非空
for f in TASK-RESULT-FINAL.md check_action.mjs state_test.mjs state_fault_tests.sh negative_tests.sh gate-check.sh tscheck.sh package_integrity.sh SheepV4Bootstrap.after.ts SheepV4Bootstrap.before.ts asset-hashes.md code-diff.patch sheep-v10-action-final-test.zip action-sequence.mp4 test-before-red.log tscheck/cc.d.ts tscheck/tsconfig.json images/keyframes-contact-sheet.png; do
  [ -s "$f" ]; check "文件存在非空 $f" $? "$f"
done
# 2 冻结参数
for kv in "SQUASH_Y = 0.72" "SQUASH_XZ = 1.12" "STRETCH_Y = 1.08" "PIVOT_Y = 0.53" "FLY_DURATION = 1.15"; do
  grep -q "const $kv" SheepV4Bootstrap.after.ts; check "冻结参数 $kv" $? "SheepV4Bootstrap.after.ts"
done
# 3 ZIP/GLB/源码一致性（真实执行）
bash package_integrity.sh > /dev/null 2>&1; check "ZIP完整性与源码/GLB一致" $? "package_integrity.sh -> package-integrity.log"
# 4 正向测试真实执行（ZIP内源码+GLB）
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
unzip -q sheep-v10-action-final-test.zip -d "$TMP"
SRC="$(find "$TMP" -name 'SheepV4Bootstrap.ts' -type f | head -1)"
GLB="$(find "$TMP" -name 'sheep-v4-animated.glb' -type f | head -1)"
node check_action.mjs "$SRC" "$GLB" > test-after-green.log 2>&1; code=$?
echo "exit_code=$code" >> test-after-green.log
pass_count=$(grep -c '^PASS' test-after-green.log); fail_count=$(grep -c '^FAIL' test-after-green.log || true)
echo "positive_pass=$pass_count positive_fail=$fail_count"
[ "$code" -eq 0 ] && [ "$pass_count" -eq 22 ] && [ "$fail_count" -eq 0 ]; check "正向测试22/22" $? "check_action.mjs exit=$code PASS=$pass_count FAIL=$fail_count"
# 5 五项负面真实执行
bash negative_tests.sh > /dev/null 2>&1; code=$?
grep -q "RESULT 5/5 DETECTED" negative-tests.log && [ "$code" -eq 0 ]; check "负面测试5/5检出" $? "negative_tests.sh exit=$code"
for n in neg1-squash-068 neg2-pivot-feet neg3-duration-changed neg4-interrupt-residual neg5-accumulation; do
  [ -s "negative-logs/$n.log" ] && grep -q '^FAIL' "negative-logs/$n.log"; check "负测日志 $n" $? "negative-logs/$n.log"
done
# 5b 状态切换真实执行 + 五项状态故障注入
node state_test.mjs SheepV4Bootstrap.after.ts > state-test.log 2>&1; code=$?
echo "exit_code=$code" >> state-test.log
state_pass=$(grep -c '^PASS' state-test.log); branch_pass=$(grep -cE '^PASS (charging|squash|breath|fly)\.(scale|position|rotation)\.' state-test.log)
echo "state_pass=$state_pass branch_component_pass=$branch_pass"
[ "$code" -eq 0 ] && grep -q "STATE TEST ALL PASS" state-test.log && [ "$state_pass" -eq 49 ] && [ "$branch_pass" -eq 36 ]; check "状态测试真实执行生产脚本(49断言/四分支36分量)" $? "exit=$code state_pass=$state_pass branch=$branch_pass"
bash state_fault_tests.sh > /dev/null 2>&1; code=$?
grep -q "RESULT 10/10 DETECTED" state-fault-tests.log && [ "$code" -eq 0 ]; check "状态故障注入10/10检出" $? "state_fault_tests.sh exit=$code"
for n in sf1-no-fly-reset sf2-reset-scale sf3-reset-pivot sf4-no-ondisable-reset sf5-accumulate sf6-squash-no-position sf7-squash-no-rotation sf8-charging-no-rotation sf9-fly-no-rotation sf10-breath-broken; do
  [ -s "state-fault-logs/$n.log" ] && grep -q '^FAIL' "state-fault-logs/$n.log"; check "状态故障日志 $n" $? "state-fault-logs/$n.log"
done
# 6 TypeScript 桩检查真实执行
bash tscheck.sh > /dev/null 2>&1; code=$?
[ "$code" -eq 0 ] && [ -s tscheck.log ] && grep -q "exit_code=0" tscheck.log; check "TypeScript桩检查" $? "tscheck.sh exit=$code"
# 7 关键日志非空
for f in test-after-green.log negative-tests.log state-test.log state-fault-tests.log tscheck.log package-integrity.log; do
  [ -s "$f" ]; check "日志非空 $f" $? "$f bytes=$(stat -c%s "$f" 2>/dev/null || echo 0)"
done
echo "FINAL_EXIT_CODE=$fails"
exit $fails
