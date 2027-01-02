# E3 证据对账

## grass-e3-full.zip
- 本地 stage/grass-e3-full.zip：674,120 字节，SHA256 60e8b263a726046fa01976644b78230b3efc01bc41cb929e2c4c7a57615c74a6，与入仓记录一致。
- ZIP 内 36 条目（目录 10 + 文件 26）：creator/project 工程（resources 两 GLB、scripts 三件、scenes 两件、README、package.json、settings、tsconfig）、data 四件（两 GLB、图集 PNG、split_baseline.py）、8 份报告；logs/ 与 images/ 为空目录。
- 该 ZIP 为 v1 包（实测前打包）：不含四张实测截图、不含 Console 日志、不含 v2 修复脚本与 CREATOR-E3-RESULT-UPDATE.md。原因：打包时点在实测之前，非文件丢失。
- SHA256SUMS.txt 22 项：逐项在 ZIP 内定位并重算，22 OK、0 差异、0 缺失。

## 截图与日志
- 四张用户 Creator 原始截图本地存在，已原样复制到 evidence/creator-e3/（未裁剪，Profiler 与 Console 完整）。
- 原始 Console 日志文本文件：不存在。Console 内容仅见于截图（[GRASS-E3] mode/fps 行）；未导出日志文件，如实登记，不以文字冒充原件、不补造。

## 数据一致性
| 指标 | A 合并单网格 | B 独立网格 |
|---|---|---|
| 草簇 | 258 | 258 |
| DrawCall | 3 | 260 |
| Triangle | 1222 | 1222 |
| Renderer | 0.33ms（斜俯视读数） | 1.28ms |
| FPS | 59（编辑器预览上限） | 59（编辑器预览上限） |
| GFX Texture Mem | 28.22M | 28.22M |
