#!/bin/bash
# YLJ-V10-SHEEP-ACTION-EVIDENCE-REPRODUCIBILITY-CLOSE-001 五项负面测试
# 自定位：从脚本所在目录找 ZIP 与 check_action.mjs，解压 ZIP 取真实生产源码注入错误。
# 任一前置失败直接 FAIL 非零退出，禁止跳过冒充成功。
set -u
DIR="$(cd "$(dirname "$0")" && pwd)"
ZIP="$DIR/sheep-v10-action-final-test.zip"
CHECKER="$DIR/check_action.mjs"
LOGDIR="$DIR/negative-logs"
SUMMARY="$DIR/negative-tests.log"
mkdir -p "$LOGDIR"
: > "$SUMMARY"
fail_all() { echo "FAIL $1" | tee -a "$SUMMARY"; echo "FINAL_EXIT_CODE=1" >> "$SUMMARY"; exit 1; }
[ -s "$ZIP" ] || fail_all "ZIP不存在或为空: $ZIP"
[ -s "$CHECKER" ] || fail_all "check_action.mjs不存在或为空: $CHECKER"
command -v node >/dev/null || fail_all "node不可用"
command -v unzip >/dev/null || fail_all "unzip不可用"
TMP="$(mktemp -d)" || fail_all "mktemp失败"
trap 'rm -rf "$TMP"' EXIT
unzip -q "$ZIP" -d "$TMP" || fail_all "ZIP解压失败: $ZIP"
SRC="$(find "$TMP" -name 'SheepV4Bootstrap.ts' -type f | head -1)"
GLB="$(find "$TMP" -name 'sheep-v4-animated.glb' -type f | head -1)"
[ -n "$SRC" ] && [ -s "$SRC" ] || fail_all "ZIP内未定位到生产脚本SheepV4Bootstrap.ts"
[ -n "$GLB" ] && [ -s "$GLB" ] || fail_all "ZIP内未定位到GLB sheep-v4-animated.glb"
echo "source_in_zip=${SRC#$TMP/}" >> "$SUMMARY"
echo "glb_in_zip=${GLB#$TMP/}" >> "$SUMMARY"
echo "checker=check_action.mjs" >> "$SUMMARY"
run_neg() {
  local name="$1" expr="$2" desc="$3"
  local copy="$LOGDIR/$name.ts" log="$LOGDIR/$name.log"
  sed "$expr" "$SRC" > "$copy"
  if cmp -s "$SRC" "$copy"; then
    echo "FAIL $name 注入未改变源码（$desc）" | tee -a "$SUMMARY"; return 1
  fi
  node "$CHECKER" "$copy" "$GLB" > "$log" 2>&1
  local code=$?
  echo "exit_code=$code" >> "$log"
  if [ "$code" -eq 0 ]; then
    echo "FAIL $name 未检出（$desc）checker exit=0" | tee -a "$SUMMARY"; return 1
  fi
  if ! grep -q '^FAIL' "$log"; then
    echo "FAIL $name checker非零但日志无FAIL项（$desc）" | tee -a "$SUMMARY"; return 1
  fi
  echo "DETECTED $name exit=$code 检出: $(grep '^FAIL' "$log" | head -3 | tr '\n' ';')" | tee -a "$SUMMARY"
  return 0
}
detected=0
run_neg neg1-squash-068 's/const SQUASH_Y = 0.72/const SQUASH_Y = 0.68/' '压扁Y 0.72->0.68' && detected=$((detected+1))
run_neg neg2-pivot-feet 's/const PIVOT_Y = 0.53/const PIVOT_Y = 0/' '轴心 0.53->0' && detected=$((detected+1))
run_neg neg3-duration-changed 's/const FLY_DURATION = 1.15/const FLY_DURATION = 0.90/' '时长 1.15->0.90' && detected=$((detected+1))
run_neg neg4-interrupt-residual 's/-360 \* ph/-350 * ph/' '翻转 -360->-350' && detected=$((detected+1))
run_neg neg5-accumulation 's/n\.setScale(1 + (SQUASH_XZ - 1) \* c/n.setScale(n.scale.x + (SQUASH_XZ - 1) * c/' '绝对缩放->累积缩放' && detected=$((detected+1))
echo "RESULT $detected/5 DETECTED" >> "$SUMMARY"
if [ "$detected" -eq 5 ]; then echo "FINAL_EXIT_CODE=0" >> "$SUMMARY"; exit 0; fi
echo "FINAL_EXIT_CODE=1" >> "$SUMMARY"; exit 1
