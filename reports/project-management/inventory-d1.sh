#!/usr/bin/env bash
# ASSET-INVENTORY-01 / D1-PROTOTYPE-09 独立盘点脚本
# 分别盘点 A 原始工作目录与 B Review 同步副本；不进入受保护工程。
set -u
A="$HOME/workspace/yang-liao-ge-jiang-d1-prototype"
B="$HOME/workspace/goals/yang-liao-ge-jiang-mini-game/review-repo/reports/d1-prototype"
echo "inventory_time: $(date -Is)"
echo "node_version: $(node --version)"
for label in A B; do
  if [ "$label" = A ]; then dir="$A"; else dir="$B"; fi
  echo "===== $label dir: $dir"
  echo "--- find . -type f | sort"
  (cd "$dir" && find . -type f | sort)
  echo "--- stat + sha256sum (per file, sorted)"
  (cd "$dir" && find . -type f | sort | while IFS= read -r f; do printf '%s %s ' "$f" "$(stat -c%s "$f")"; sha256sum "$f" | cut -d' ' -f1; done)
  echo "--- test: (cd $dir && node d1-test.mjs)"
  (cd "$dir" && node d1-test.mjs); echo "test_exit_code[$label]=$?"
done
echo "===== sha256 per-file comparison A vs B"
fail=0
(cd "$A" && find . -type f | sort) > /tmp/inv-a.txt
(cd "$B" && find . -type f | sort) > /tmp/inv-b.txt
if diff -u /tmp/inv-a.txt /tmp/inv-b.txt; then echo "file_list: IDENTICAL"; else echo "file_list: DIFFER"; fail=1; fi
while IFS= read -r f; do
  ha=$(sha256sum "$A/$f" | cut -d' ' -f1); hb=$(sha256sum "$B/$f" | cut -d' ' -f1)
  if [ "$ha" = "$hb" ]; then echo "MATCH $f $ha"; else echo "MISMATCH $f A=$ha B=$hb"; fail=1; fi
done < /tmp/inv-a.txt
echo "comparison_result: $([ $fail -eq 0 ] && echo ALL_MATCH || echo MISMATCH_FOUND)"
exit $fail
