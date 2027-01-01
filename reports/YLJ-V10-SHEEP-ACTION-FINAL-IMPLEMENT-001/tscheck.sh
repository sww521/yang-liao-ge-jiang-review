#!/bin/bash
# TypeScript 桩检查：静态类型检查，不等于 Cocos Creator 3.8.6 真实编译。
set -u
DIR="$(cd "$(dirname "$0")" && pwd)"
LOG="$DIR/tscheck.log"; CMD="$DIR/tscheck-command.txt"
TSC="${TSC:-}"
if [ -z "$TSC" ]; then
  if command -v tsc >/dev/null; then TSC="tsc";
  elif [ -x "$HOME/workspace/tools/mesh2motion/node_modules/.bin/tsc" ]; then TSC="$HOME/workspace/tools/mesh2motion/node_modules/.bin/tsc";
  else TSC="npx -y -p typescript@6.0.3 tsc"; fi
fi
{
  echo "node_version=$(node --version 2>&1)"
  echo "tsc_command=$TSC"
  echo "typescript_version=$($TSC --version 2>&1)"
  echo "entry=SheepV4Bootstrap.after.ts"
  echo "stub=tscheck/cc.d.ts"
  echo "config=tscheck/tsconfig.json (镜像ZIP内工程tsconfig: strict=false, experimentalDecorators, skipLibCheck, noEmit, files=[cc.d.ts, ../SheepV4Bootstrap.after.ts])"
  echo "command=$TSC -p tscheck/tsconfig.json"
  echo "scope=生产动作脚本静态类型检查（本地 cc 桩声明）"
  echo "limitation=这是 TypeScript 静态类型检查，不等于 Cocos Creator 3.8.6 真实编译"
} > "$CMD"
cp "$CMD" "$LOG"
echo "--- tsc output ---" >> "$LOG"
$TSC -p "$DIR/tscheck/tsconfig.json" >> "$LOG" 2>&1
code=$?
echo "exit_code=$code" >> "$LOG"
cat "$LOG"
exit $code
