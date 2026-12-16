# YLJ-006 阶段 B2b 探针标定修订 R1

- 审查依据：`e0b124b3f7dad3626bad257948766d3635125ba0`；B2 最终方案 §12.1 标定 scale=1、y=-0.65、yaw=180°。
- 本轮体验改善：无直接玩家体验改善，属工程证据整理（恢复既有标定，保证隔离画面可信）。

## 修订（仅 B2b 探针 + E2）
1. `AnimProbeB2b.ts` mount()：`inst.setPosition(0, 0, 0)` → `inst.setPosition(0, -0.65, 0)`，注释写明标定来源；`setRotationFromEuler(0, 180, 0)`、`setScale(1, 1, 1)` 不变。未重新测量、未创造新标定值。
2. 地面关系核对：原 `GroundReference` 节点 y=-0.05，探针地面网格半高 0.05，地面顶面 y=0；羊脚底标定 y=-0.65。原探针是改模型迁就地面。R1 改地面迁就标定：场景 `GroundReference` y=-0.05 → y=-0.7，地面顶面 = -0.7 + 0.05 = -0.65，与脚底齐平。相机/灯光/其余场景内容未动。
3. README/指南同步 R1 顶层文件夹名与标定说明。

## E2（静态层，非 E3）
`node evidence/test-b2b-probe.js` **22/22 PASS exit=0**：旧 17 项全部保留通过，新增 5 项标定检查全部通过——y=-0.65 未被覆盖、scale=1、yaw=180、inst 标定写入仅 3 处无额外参数、地面顶面对齐脚底 -0.65。日志见展开材料 `evidence/E2-LOG.txt`。全新解压 SHA256SUMS 12/12 OK，E2 复跑 22/22 PASS。

## 交付
- 原 ZIP 保留不覆盖：`reports/yang-liao-ge-jiang-STAGE-B2B-PROBE.zip`，124103 字节，SHA256 `0fd45e66f6c0795ff4d41b16d057b90fcd7a7aa14cd9f1e08b3d81be588f37a3`。
- 修订 ZIP：`reports/yang-liao-ge-jiang-STAGE-B2B-PROBE-R1.zip`，124730 字节，SHA256 `14be7bee49798acb4c666bfcfbde1dd076958b52576106df755dc27b200bf61b`，顶层文件夹同名，20 条目（13 文件），包内 SHA256SUMS 12 项。
- 完整 Diff：`reports/YLJ006-STAGE-B2B-CALIBRATION-FIX-DIFF.txt`。
- 展开审查材料 `reports/YLJ006-STAGE-B2B-REVIEW-MATERIALS/` 与源码抽取 `reports/ylj006-stage-b2b-probe-src/` 已同步为 R1 内容，与 R1 ZIP 内逐字节一致。

## 未修改 / 未验证
- 未改 B1/B2a 冻结代码、GreyboxMain.ts、SheepAnimController.ts、GLB/Prefab/Meta、正式场景/物理、YLJ-001；未接入 Sprint/Charge 玩法，未新增动画，未进入 B2c/B2d。
- Creator E3 尚未进行，不宣称 B2b 通过；等 ChatGPT 重新审查 R1 后另行授权实测。
