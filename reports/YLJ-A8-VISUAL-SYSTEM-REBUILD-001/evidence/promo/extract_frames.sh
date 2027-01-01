#!/bin/bash
set -euo pipefail
SRC="$HOME/workspace/user/files/1000045560_39_zhhw.mp4"
OUT="$(dirname "$0")/frames"
ffprobe -v error -show_streams -show_format "$SRC" > "$(dirname "$0")/ffprobe.txt"
sha256sum "$SRC" > "$(dirname "$0")/sha256.txt"
ffmpeg -y -v error -i "$SRC" -vf "fps=2,scale=640:360" "$OUT/frame-%02d.jpg"
ffmpeg -y -v error -i "$SRC" -vf "fps=2,scale=320:180,tile=5x4:margin=4:padding=4" -frames:v 1 "$(dirname "$0")/contact-sheet.jpg"
ls "$OUT" | wc -l
