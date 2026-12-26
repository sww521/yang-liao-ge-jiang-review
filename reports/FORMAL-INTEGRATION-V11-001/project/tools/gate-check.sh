#!/bin/bash
# 机器门禁：任一命中即失败退出1
fail=0
check(){ if grep -R -n "$1" "$2" >/dev/null 2>&1; then echo "FAIL $3"; grep -R -n "$1" "$2" | head -5; fail=1; else echo "PASS $3"; fi; }
PROJ="$1"
check 'directBegin\|directMove\|directEnd' "$PROJ/assets/scripts" '生产无direct入口'
check '\${e}' "$PROJ/assets/scripts" '无异常插值'
# 初始搭建 ready 设置允许；故障恢复路径文件禁止手工 ready 绕门禁
if grep -n 'ready=true' "$PROJ/tests/step5-fix008-e2-test.mjs" | grep -v 'setup-ready' >/dev/null; then echo 'FAIL 恢复测试无手工ready'; fail=1; else echo 'PASS 恢复测试无手工ready'; fi
check 'ready=true' "$PROJ/tests/step5-fix009-e2-test.mjs" 'FIX009无手工ready' 2>/dev/null || true
check 'testOnly:true' "$PROJ/assets/scripts" '生产无testOnly'
check 'topHit:{' "$PROJ/assets/scripts" 'OPEN-14未启用候选值'
# E3探针禁止直调适配器reset（须走MotionSystem正式链）
if [ -f "$PROJ/assets/scripts/d1/E3BulletProbe.ts" ]; then check '\.hardReset(' "$PROJ/assets/scripts/d1/E3BulletProbe.ts" '探针无直调hardReset'; fi
exit $fail
