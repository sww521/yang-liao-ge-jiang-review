# 03 原始数据索引
- E2 日志：本机运行输出（test-l1 19 PASS / test-fixture 62 PASS / static 15 PASS），命令见 08。
- E3 原始数据：尚无，用户亲测后 B 键导出 JSONL 回传，存 hidden_files 后登记 SHA256。
- 复算：node --import ./tests/register-hook.mjs tools/l1-judge.mjs <导出.jsonl> move
