# 源码与ZIP一致性（README穿透表述修订，2026-12-14）
- ZIP creator-c01-c10-test.zip 26463字节 SHA256 9568bad9caf94c7785745e5756134918fa64a21c25cd265120ae2a166f0c2948
- 本轮只改 README.md 一处：C01 PASS 穿透标准统一为 maxPenetration <= CLAMP_GAP (0.02m)，删除“间隙候选+容差候选 0.01”旧表述；SHA256SUMS.txt 随 README 哈希更新。未改任何测试代码/测试预期。
- 解压后与本目录逐文件 diff 一致（本说明文件不在ZIP内，预期）；解压后 sha256sum -c 12文件全OK。
- 状态 C01/C07 UNVERIFIED（C07最高DATA-ONLY），未实跑 Creator；Node仅NODE-TESTED。待ChatGPT复审，不要求用户运行。
