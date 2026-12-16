# V3 预验证包解压审查补充

用途：供 ChatGPT 独立审查源码与结构（其文件通道无法下载解压 ZIP 二进制）。本目录文件均由本地从 V3 ZIP 原样抽取/实算生成，未修改工程，未进入 B1，用户暂不要打开 Creator 测试。

- V3 ZIP：`reports/yang-liao-ge-jiang-ANIM-PRECHECK-V3.zip`，199388 字节，SHA256 `e0a4d19a4cb38b42fb5de85cc828165767d3e0e194a95506c513abaa8b488a32`，顶层文件夹 `yang-liao-ge-jiang-ANIM-PRECHECK-V3/`，42 文件。
- `FILE-LIST.md`：解压后全部文件清单（相对路径、字节、SHA256）。
- `SHA256SUMS.txt`：ZIP 内原样抽取，覆盖 41 文件。
- `assets/scripts/AnimPrecheck.ts`：ZIP 内原样抽取，3115 字节，SHA256 `7dca7c09ed9d6bc3a2a4ce98a87ec3ce1dc70856368458852124a9306d30d382`，与复审通过源码逐字节一致。
- `ANIM-PRECHECK-GUIDE.md`：ZIP 内原样抽取的操作指南。指南明确：场景选 Level1RingIsland（不要选当前场景）、编辑器预览（不要浏览器）；即不要选 LifecycleProbe / StopPathProbe 等 DIAG 场景。
- `DIFF-VS-V2.md`：相对 V2 逐文件差异报告，仅 AnimPrecheck.ts、指南、SHA256SUMS 三文件不同，其余 39 文件逐字节相同（含 Prefab、GLB、Meta、场景、GreyboxMain）。

开始前已读仓库根 AGENTS.md 与 11 号研究纲领；11 号未转为冻结参数或授权。本次为工程审查材料整理，不包装成产品进步。未调用其他 AI。
