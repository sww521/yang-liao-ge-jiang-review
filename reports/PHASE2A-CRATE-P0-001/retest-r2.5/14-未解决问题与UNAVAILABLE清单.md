# 未解决问题与 UNAVAILABLE 清单（R2.5，身份补证后修正）

- E3 已由用户 Creator 3.8.6 + Bullet 亲测，T01-T15 15/15 PASS，runId CRATEP0-20261222082646-a3a4，原始日志 evidence/e3-crate-p0-a3a4.txt 76596 字节，外部 SHA256 40e26c477eccc17b9fbf539be689a23b9ffafdce782570fb5495b66ec5133712。
- 历史构建包原件已找回：43153 字节，SHA256 21497f0a67f971f86f746fb781422ca6a81390f5bd9a34dc891adc2f152312c2，包内 11 个关键文件与 VERSION-MANIFEST 逐项一致（见 15 号补证报告）。ZIP 二进制须浏览器上传入仓，入仓前仓库内尚缺该原件。
- runtime HEAD：UNAVAILABLE（日志为硬编码基线标签）。git status：UNAVAILABLE。Creator 内部 EXPORT-SHA：UNAVAILABLE。
- Creator 实际打开工程路径无可复核原件，构建包与历史运行工程身份对应：UNVERIFIED，不标 PASS（日志 R2.5 独有字段与 TopHitCore 哈希对应证据见 15 号）。
- 接触集合 private 不可直读，以 public getters 判定，未伪造。犟气 Reset 规则 OPEN 只记录。
- E5 真实玩家体验未验证。阶段 2A 整体结项仍以 ChatGPT 独立复审和用户裁决为准；2B 未授权；正式工程未触碰。

> 最终收口（16 号报告）：历史 ZIP 原件 43153 字节、SHA256 21497f0a67f971f86f746fb781422ca6a81390f5bd9a34dc891adc2f152312c2，包内 11 关键文件独立复核 11/11 MATCH；Creator 历史打开路径凭据有边界查找未找到，身份对应 UNVERIFIED，runtime HEAD/git status/EXPORT-SHA UNAVAILABLE。ZIP 二进制入仓以仓库 evidence/ylj-phase2a-crate-p0-r2.5.zip 实际文件取回核对为准。
