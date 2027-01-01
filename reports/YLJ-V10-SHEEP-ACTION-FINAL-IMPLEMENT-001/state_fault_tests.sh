#!/bin/bash
# 五项状态逻辑故障注入：注入生产源码副本，state_test.mjs 真实执行必须检出
set -u
DIR="$(cd "$(dirname "$0")" && pwd)"
SRC="$DIR/SheepV4Bootstrap.after.ts"
LOGDIR="$DIR/state-fault-logs"; SUMMARY="$DIR/state-fault-tests.log"
mkdir -p "$LOGDIR"; : > "$SUMMARY"
[ -s "$SRC" ] && [ -s "$DIR/state_test.mjs" ] || { echo "FAIL 前置文件缺失" >> "$SUMMARY"; exit 1; }
run_fault() { # name python_expr desc
  local name="$1" expr="$2" desc="$3"
  local copy="$LOGDIR/$name.ts" log="$LOGDIR/$name.log"
  python3 -c "$expr" "$SRC" "$copy" || { echo "FAIL $name 注入脚本失败" | tee -a "$SUMMARY"; return 1; }
  if cmp -s "$SRC" "$copy"; then echo "FAIL $name 注入未改变源码" | tee -a "$SUMMARY"; return 1; fi
  node "$DIR/state_test.mjs" "$copy" > "$log" 2>&1; local code=$?
  echo "exit_code=$code" >> "$log"
  if [ "$code" -eq 0 ] || ! grep -q '^FAIL' "$log"; then
    echo "FAIL $name 未检出（$desc）exit=$code" | tee -a "$SUMMARY"; return 1
  fi
  echo "DETECTED $name exit=$code 检出: $(grep '^FAIL' "$log" | head -2 | tr '\n' ';')" | tee -a "$SUMMARY"
  return 0
}
detected=0
run_fault sf1-no-fly-reset "import sys;s=open(sys.argv[1]).read();open(sys.argv[2],'w').write(s.replace('if (ph >= 1) { this.resetActionTransform();','if (ph >= 1) { /*removed*/',1))" '删除fly结束复位调用' && detected=$((detected+1))
run_fault sf2-reset-scale "import sys;s=open(sys.argv[1]).read();open(sys.argv[2],'w').write(s.replace('this.sheepNode.setScale(1, 1, 1)','this.sheepNode.setScale(0.9, 0.9, 0.9)',1))" '复位缩放非1' && detected=$((detected+1))
run_fault sf3-reset-pivot "import sys;s=open(sys.argv[1]).read();open(sys.argv[2],'w').write(s.replace('this.pivotNode.setPosition(0, PIVOT_Y, 0)','this.pivotNode.setPosition(0, 0.4, 0)',1))" '复位轴心非0.53' && detected=$((detected+1))
run_fault sf4-no-ondisable-reset "import sys;s=open(sys.argv[1]).read();open(sys.argv[2],'w').write(s.replace('        this.actT = 0;\n        this.resetActionTransform();','        this.actT = 0;\n        /*removed*/',1))" '删除onDisable复位' && detected=$((detected+1))
run_fault sf5-accumulate "import sys;s=open(sys.argv[1]).read();open(sys.argv[2],'w').write(s.replace('n.setScale(1 + (SQUASH_XZ - 1) * c','n.setScale(n.scale.x + (SQUASH_XZ - 1) * c',1))" '破坏绝对赋值改累积' && detected=$((detected+1))

run_fault sf6-squash-no-position "import sys;s=open(sys.argv[1]).read();i=s.find('p.setPosition(0, PIVOT_Y, 0);',s.find('actMode === '+chr(39)+'squash'+chr(39)));open(sys.argv[2],'w').write(s[:i]+'/*removed*/'+s[i+len('p.setPosition(0, PIVOT_Y, 0);'):])" '删除squash轴心位置赋值' && detected=$((detected+1))
run_fault sf7-squash-no-rotation "import sys;s=open(sys.argv[1]).read();i=s.find('p.setRotationFromEuler(0, -12, 0);',s.find('actMode === '+chr(39)+'squash'+chr(39)));open(sys.argv[2],'w').write(s[:i]+'/*removed*/'+s[i+len('p.setRotationFromEuler(0, -12, 0);'):])" '删除squash旋转赋值' && detected=$((detected+1))
run_fault sf8-charging-no-rotation "import sys;s=open(sys.argv[1]).read();open(sys.argv[2],'w').write(s.replace('p.setRotationFromEuler(0, -12, 0);','/*removed*/',1))" '删除charging旋转赋值' && detected=$((detected+1))
run_fault sf9-fly-no-rotation "import sys;s=open(sys.argv[1]).read();open(sys.argv[2],'w').write(s.replace('p.setRotationFromEuler(-360 * ph, -12, 0);','/*removed*/',1))" '删除fly旋转赋值' && detected=$((detected+1))
run_fault sf10-breath-broken "import sys;s=open(sys.argv[1]).read();open(sys.argv[2],'w').write(s.replace('p.setPosition(0, PIVOT_Y + Math.max(0, Math.sin(t * 2.2)) * 0.008, 0);','/*removed*/',1))" '删除breath位置赋值' && detected=$((detected+1))
echo "RESULT $detected/10 DETECTED" >> "$SUMMARY"
# 恢复原始源码后正向重新通过
node "$DIR/state_test.mjs" "$SRC" > "$LOGDIR/restored-positive.log" 2>&1; code=$?
echo "restored_positive_exit=$code" >> "$SUMMARY"
if [ "$detected" -eq 10 ] && [ "$code" -eq 0 ]; then echo "FINAL_EXIT_CODE=0" >> "$SUMMARY"; exit 0; fi
echo "FINAL_EXIT_CODE=1" >> "$SUMMARY"; exit 1
