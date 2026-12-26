#!/bin/bash
# 机器门禁：检查对象不存在/grep失败/命中违规均FAIL并退出1；每条PASS有真实对象
fail=0
check(){ # pattern path label
  if [ ! -e "$2" ]; then echo "FAIL $3 (check target missing: $2)"; fail=1; return; fi
  grep -R -n "$1" "$2" >/dev/null 2>&1; rc=$?
  if [ $rc -eq 0 ]; then echo "FAIL $3"; grep -R -n "$1" "$2" | head -5; fail=1;
  elif [ $rc -eq 1 ]; then echo "PASS $3";
  else echo "FAIL $3 (grep error rc=$rc)"; fail=1; fi
}
PROJ="$1"
[ -d "$PROJ" ] || { echo "FAIL project dir missing: $PROJ"; exit 1; }
check 'directBegin\|directMove\|directEnd' "$PROJ/assets/scripts" '生产无direct入口'
check '\${e}' "$PROJ/assets/scripts" '无异常插值'
if [ ! -f "$PROJ/tests/step5-fix008-e2-test.mjs" ]; then echo 'FAIL 恢复测试无手工ready (target missing)'; fail=1;
elif grep -n 'ready=true' "$PROJ/tests/step5-fix008-e2-test.mjs" | grep -v 'setup-ready' >/dev/null; then echo 'FAIL 恢复测试无手工ready'; fail=1;
else echo 'PASS 恢复测试无手工ready'; fi
check 'testOnly:true' "$PROJ/assets/scripts" '生产无testOnly'
check 'topHit:{' "$PROJ/assets/scripts" 'OPEN-14未启用候选值'
check '\.hardReset(' "$PROJ/assets/scripts/d1/E3BulletProbe.ts" '探针无直调hardReset'
exit $fail
