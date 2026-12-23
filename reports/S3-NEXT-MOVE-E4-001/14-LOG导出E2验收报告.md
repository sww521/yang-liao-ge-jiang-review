# 14-LOG 导出 E2 验收报告（R6）

日期：2026-12-23。任务 YLJ-S3-NEXT-MOVE-E4-001-R6，用户已授权。基线 R5 HEAD `5a8b139e5c398e16cd3e1408a8b0442ec2e11bc6`（远端 list_commits 核对一致）。本轮施工待亲测，执行者不自宣通过。

- 红：evidence/r6-log-export-red.txt（LogExportCore 不存在，exit=1）。
- 绿：tests/test-log-export.mjs L01-L17 全 PASS（evidence/r6-log-export-e2.txt）；原 tests/test-move.mjs 49/49（evidence/r6-move-e2.txt；E2-31 口径更新：Copy failed modal 改分段面板，理由见 13 号）。
- L01 空、L02 短、L03 长分段、L04 编号、L05 拼接完整、L06 中间段失败重试、L07 重复点击 busy、L08 storage 先存、L09 重开恢复、L10 错误详情、L11 缩小重试完整、L12 容量保护关键保留、L13 SHA256 对照、L14 摘要字段、L15 缺段/重段/无编号检出、L16 UI 接线守卫、L17 分段覆盖无重叠。
- 变异 40/40（原33+LOG七项：删段号、丢中间段、段重复、删 storage、删重试、失败标成功、删面板 COPY），restoreHashMatch=true，evidence/r6-log-export-mutation.txt。
- E2 是 Node 纯逻辑+静态守卫，不是微信/真机证据；真机复制成功待用户补测 UNVERIFIED。
