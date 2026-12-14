# 源码与ZIP一致性（第一阶段六项修订，2026-12-14）
- ZIP creator-c01-c10-test.zip 26337字节 SHA256 22c53fa8a89775bb98d1de1e9f5cf03b341ee3d634600fe56b295547fc473f79 三项退回修复
- 解压后与本目录逐文件 diff 一致（本说明文件不在ZIP内，预期）；解压后 sha256sum -c 12文件全OK。
- 修订：Motor预测钳制、C01冲量候选3→1持续接触+Stay/几何重叠、配置门槛参与PASS、truncatedMs/droppedMs分开、Node C05边界47项、C07质量回读。
- 状态 C01/C07 UNVERIFIED（C07最高DATA-ONLY），未实跑 Creator；Node仅NODE-TESTED。待ChatGPT复审，不要求用户运行。
