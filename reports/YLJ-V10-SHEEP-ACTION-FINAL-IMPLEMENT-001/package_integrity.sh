#!/bin/bash
# ZIP 与仓库源码一致性验证（自定位）
set -u
DIR="$(cd "$(dirname "$0")" && pwd)"
ZIP="$DIR/sheep-v10-action-final-test.zip"
LOG="$DIR/package-integrity.log"
EXPECTED_BYTES=851130
EXPECTED_SHA=157586ecea915cb3b3ce28ce65cbda3b8eb552e5bf326010f32b1e6fb0b938a8
GLB_SHA=9c5ee0ca4b0ad48058c9789e18d02a21e6661cd9e2c218404a4c7e8558147e13
fails=0
say() { echo "$1" | tee -a "$LOG"; }
: > "$LOG"
[ -s "$ZIP" ] || { say "FAIL ZIP不存在或为空 $ZIP"; echo "FINAL_EXIT_CODE=1" >> "$LOG"; exit 1; }
bytes=$(stat -c%s "$ZIP"); sha=$(sha256sum "$ZIP" | cut -d' ' -f1)
say "zip_bytes=$bytes expected=$EXPECTED_BYTES"
say "zip_sha256=$sha expected=$EXPECTED_SHA"
[ "$bytes" = "$EXPECTED_BYTES" ] && say "PASS ZIP字节数" || { say "FAIL ZIP字节数"; fails=1; }
[ "$sha" = "$EXPECTED_SHA" ] && say "PASS ZIP SHA256" || { say "FAIL ZIP SHA256"; fails=1; }
if unzip -t "$ZIP" >> "$LOG" 2>&1; then say "PASS ZIP完整性 unzip -t"; else say "FAIL ZIP完整性"; fails=1; fi
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
unzip -q "$ZIP" -d "$TMP" || { say "FAIL ZIP解压"; echo "FINAL_EXIT_CODE=1" >> "$LOG"; exit 1; }
SRC="$(find "$TMP" -name 'SheepV4Bootstrap.ts' -type f | head -1)"
GLB="$(find "$TMP" -name 'sheep-v4-animated.glb' -type f | head -1)"
say "source_in_zip=${SRC#$TMP/}"
say "glb_in_zip=${GLB#$TMP/}"
if cmp -s "$SRC" "$DIR/SheepV4Bootstrap.after.ts"; then say "PASS ZIP内生产脚本与仓库SheepV4Bootstrap.after.ts内容一致 cmp"; else say "FAIL ZIP内脚本与仓库源码不一致"; fails=1; fi
say "zip_source_sha256=$(sha256sum "$SRC" | cut -d' ' -f1)"
say "repo_source_sha256=$(sha256sum "$DIR/SheepV4Bootstrap.after.ts" | cut -d' ' -f1)"
gsha=$(sha256sum "$GLB" | cut -d' ' -f1)
say "glb_sha256=$gsha expected=$GLB_SHA"
[ "$gsha" = "$GLB_SHA" ] && say "PASS GLB哈希冻结值" || { say "FAIL GLB哈希"; fails=1; }
# 贴图内嵌于GLB（sheep_v10_basecolor），独立贴图文件哈希记录于asset-hashes.md
say "texture_embedded_in_glb=sheep_v10_basecolor expected_sha256=a2d599d249ddbc320191ac3decaf0252e5fbb7e3e47f879ea05f6f6c43024b26 (独立贴图文件不在本目录，GLB哈希不变即内嵌贴图不变)"
echo "FINAL_EXIT_CODE=$fails" >> "$LOG"
exit $fails
