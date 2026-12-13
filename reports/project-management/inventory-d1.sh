#!/usr/bin/env bash
# ASSET-INVENTORY-01 / D1-PROTOTYPE-10 独立盘点脚本
# 分别盘点 A 原始工作目录与 B Review 同步副本；不进入受保护工程。
# 退出码：A/B 任一 Node 测试失败、文件列表不一致、任一 SHA 不一致 => 非零；
# 仅两处测试均成功且列表一致且全部 SHA 一致才返回 0。
# INVENTORY_A / INVENTORY_B 可覆盖目录（仅供临时隔离失败路径验证）。
set -u
A="${INVENTORY_A:-$HOME/workspace/yang-liao-ge-jiang-d1-prototype}"
B="${INVENTORY_B:-$HOME/workspace/goals/yang-liao-ge-jiang-mini-game/review-repo/reports/d1-prototype}"
echo "inventory_time: $(date -Is)"
echo "node_version: $(node --version)"
test_exit_A=1; test_exit_B=1
for label in A B; do
  if [ "$label" = A ]; then dir="$A"; else dir="$B"; fi
  echo "===== $label dir: $dir"
  echo "--- find . -type f | sort"
  (cd "$dir" && find . -type f | sort)
  echo "--- stat + sha256sum (per file, sorted)"
  (cd "$dir" && find . -type f | sort | while IFS= read -r f; do printf '%s %s ' "$f" "$(stat -c%s "$f")"; sha256sum "$f" | cut -d' ' -f1; done)
  echo "--- test: (cd $dir && node d1-test.mjs)"
  (cd "$dir" && node d1-test.mjs); code=$?
  echo "test_exit_code[$label]=$code"
  if [ "$label" = A ]; then test_exit_A=$code; else test_exit_B=$code; fi
done
echo "===== sha256 per-file comparison A vs B"
list_fail=0; sha_fail=0
tmp_a=$(mktemp); tmp_b=$(mktemp)
(cd "$A" && find . -type f | sort) > "$tmp_a"
(cd "$B" && find . -type f | sort) > "$tmp_b"
if diff -u "$tmp_a" "$tmp_b"; then echo "file_list: IDENTICAL"; else echo "file_list: DIFFER"; list_fail=1; fi
while IFS= read -r f; do
  if [ ! -f "$B/$f" ]; then echo "MISSING_IN_B $f"; sha_fail=1; continue; fi
  ha=$(sha256sum "$A/$f" | cut -d' ' -f1); hb=$(sha256sum "$B/$f" | cut -d' ' -f1)
  if [ "$ha" = "$hb" ]; then echo "MATCH $f $ha"; else echo "MISMATCH $f A=$ha B=$hb"; sha_fail=1; fi
done < "$tmp_a"
rm -f "$tmp_a" "$tmp_b"
echo "comparison_result: $([ $list_fail -eq 0 ] && [ $sha_fail -eq 0 ] && echo ALL_MATCH || echo MISMATCH_FOUND)"
echo "===== final summary"
echo "test_exit_code[A]=$test_exit_A"
echo "test_exit_code[B]=$test_exit_B"
echo "file_list_mismatch=$list_fail"
echo "sha_mismatch=$sha_fail"
final=0
[ "$test_exit_A" -ne 0 ] && { echo "FAIL_REASON: A node test failed (exit $test_exit_A)"; final=1; }
[ "$test_exit_B" -ne 0 ] && { echo "FAIL_REASON: B node test failed (exit $test_exit_B)"; final=1; }
[ "$list_fail" -ne 0 ] && { echo "FAIL_REASON: file list mismatch"; final=1; }
[ "$sha_fail" -ne 0 ] && { echo "FAIL_REASON: sha256 mismatch"; final=1; }
if [ $final -eq 0 ]; then echo "final_result: PASS"; else echo "final_result: FAIL"; fi
echo "final_exit_code=$final"
exit $final
