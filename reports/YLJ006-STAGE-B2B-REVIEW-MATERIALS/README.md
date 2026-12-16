# YLJ-006 阶段 B2b 独立隔离探针（临时测试工程）

与正式游戏工程 YLJ-001 完全分离。只验证现有 Sprint / Charge Clip 隔离播放：
idle 2s → sprint Loop ≥5 圈 → idle 2s → charge Normal 单次 → 末帧保持 2s → crossFade 回 idle。
不接入玩法、不改 B1/B2a/GLB/Prefab/Meta。原地播放不验证真实移动滑步。

状态：R1 标定修订（scale=1/y=-0.65/yaw=180，地面顶面对齐脚底）；E2 静态检查见 evidence/；Creator 3.8.6 实测（E3）尚未进行，不得宣称通过。
操作见 B2B-PROBE-GUIDE.md。
