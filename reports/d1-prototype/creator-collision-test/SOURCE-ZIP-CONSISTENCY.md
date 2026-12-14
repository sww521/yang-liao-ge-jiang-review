# 源码与ZIP一致性说明
- ZIP: creator-collision-test.zip（18922 字节，顶层文件夹，17 条目）SHA256 68c549143f666963b6b878a3746e383908f6d4e24a82d78bc9098bb69fca51c7
- 解压后与源码目录逐文件一致 diff EXIT=0、解压后 SHA256SUMS 9 文件全 OK；与本 Review 目录差异仅为本说明、evidence/ 两份历史原始日志、zip-verification/（均不在 ZIP 内，预期）。2026-12-14 核对。
- 本轮只修 C12 地面接触判定缺陷：c12 木箱首次触地 enter 在 C11（复测 simStep=7），旧判定只数 phase=C12 enter 致误判 FAIL（同轮 C11 PASS，原始日志 e04ee3f3 保留不改写）。新判定区分首次 enter（C11，记 firstEnterStep）/持续接触（C11+C12 stay 合计≥1 且 exit=0）/C12 新 enter（仅记录不要求），另加 C12 全 300 步 y 采样全程 0.400±0.02 且结束 |vy|≤0.1，四证据齐备 groundContactOk。未删地面验证，未改 Group/Mask、实体+Trigger 子节点结构、步进/时长/羊速/碰撞体，未改 A-E/正式工程/v1.1.4/旧沙盒。
- C11/C12 本修订版 UNVERIFIED，未实跑，不宣称通过；须 ChatGPT 审查后重跑取得新日志。
