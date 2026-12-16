# B2b R1 交付展开清单（B2B-DELIVERY-MANIFEST）

## 原 R1 ZIP（本次展开依据，未重新编码、未修改、未覆盖）

- 路径：`reports/yang-liao-ge-jiang-STAGE-B2B-PROBE-R1.zip`
- 大小：124730 字节
- SHA-256：`14be7bee49798acb4c666bfcfbde1dd076958b52576106df755dc27b200bf61b`
- 依据 Commit：`95ffff0b86105b0138b201d1298b5176d4a054f9`
- 历史原 ZIP `reports/yang-liao-ge-jiang-STAGE-B2B-PROBE.zip`（124103 字节，SHA-256 `0fd45e66f6c0795ff4d41b16d057b90fcd7a7aa14cd9f1e08b3d81be588f37a3`）保留不覆盖。

## 展开文件（与 R1 ZIP 内原文件逐字节一致，cmp 实测）

| 展开路径 | 大小（字节） | SHA-256 | 与 ZIP 内原文件逐字节一致 |
|---|---:|---|---|
| `reports/YLJ006-STAGE-B2B-REVIEW-MATERIALS/assets/scripts/AnimProbeB2b.ts` | 8653 | `be5cbc87b7cb193db7e94a784fcf3feb273799f4a1056f075802c626fc79f9b6` | 是（IDENTICAL） |
| `reports/YLJ006-STAGE-B2B-REVIEW-MATERIALS/assets/scripts/AnimProbeB2b.ts.meta` | 172 | `fa588e62b76779bee5ed1c40fb32fafbef559234552c3a842aee20c8bcc5cdf0` | 是（IDENTICAL） |
| `reports/YLJ006-STAGE-B2B-REVIEW-MATERIALS/assets/scenes/B2bProbe.scene` | 7695 | `c1dffaf7ededfa78313530bf94eabcb01c24bceefe9dad9d994ff2245b33caca` | 是（IDENTICAL） |
| `reports/YLJ006-STAGE-B2B-REVIEW-MATERIALS/assets/scenes/B2bProbe.scene.meta` | 167 | `717ad4d841dc262286f6a76c468456d2ba55422162084fd96c36b34b6e585e3f` | 是（IDENTICAL） |
| `reports/YLJ006-STAGE-B2B-REVIEW-MATERIALS/assets/resources/sheep/fluffy-sheep-runtime.prefab` | 89768 | `dfe9b7bb365e71a61537636a97c0cef4482c61256a413d933589add19572c844` | 是（IDENTICAL） |
| `reports/YLJ006-STAGE-B2B-REVIEW-MATERIALS/assets/resources/sheep/fluffy-sheep-v2.glb.meta` | 21748 | `535f3d43facfee03f51e4c19c1030531672852f65b139f46ed96f847da6cd35e` | 是（IDENTICAL） |
| `reports/YLJ006-STAGE-B2B-REVIEW-MATERIALS/evidence/test-b2b-probe.js` | 3708 | `b9aa9a84bfe5789071f4d10173422c6f9ca6af9ab041bc08531b30966c99bb96` | 是（IDENTICAL） |
| `reports/YLJ006-STAGE-B2B-REVIEW-MATERIALS/evidence/E2-LOG.txt` | 772 | `cc765e799599921125a50fb71de5e4e6a740863e028f9dab4ce035f809065eaf` | 是（IDENTICAL） |
| `reports/YLJ006-STAGE-B2B-REVIEW-MATERIALS/README.md` | 584 | `8e2f1fd0aa9ad58bb6dde45e1448076c990c2cfbd238b1f46b5affeb37e8f801` | 是（IDENTICAL） |
| `reports/YLJ006-STAGE-B2B-REVIEW-MATERIALS/B2B-PROBE-GUIDE.md` | 783 | `f103508914c39864cf246105c7fc978dc2f7a1b998e8681a3ca9fc17c291b024` | 是（IDENTICAL） |
| `reports/YLJ006-STAGE-B2B-REVIEW-MATERIALS/SHA256SUMS.txt` | 1153 | `ef49d842341846186e79018aa220cca46a7031127062a3c226bb5e64e746cb41` | 是（IDENTICAL） |
| `reports/YLJ006-STAGE-B2B-REVIEW-MATERIALS/package.json` | 189 | `9f21fa453e925dab3d6738c1fdd2699c476935be36f3d97a5cec1e559246c33a` | 是（IDENTICAL） |

说明：本次新增展开 `assets/resources/sheep/fluffy-sheep-runtime.prefab` 与 `assets/resources/sheep/fluffy-sheep-v2.glb.meta`，供核对资源原样复用（Prefab SHA-256 `dfe9b7bb365e71a61537636a97c0cef4482c61256a413d933589add19572c844`、GLB Meta SHA-256 `535f3d43facfee03f51e4c19c1030531672852f65b139f46ed96f847da6cd35e`，与阶段 A 基准一致）。GLB 本体未展开，其哈希见下方 SHA256SUMS（`96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d`）。R1 ZIP 内无 `fluffy-sheep-runtime.prefab.meta`（Creator 首次导入时生成），本次不虚构补造。

## R1 ZIP 内部 SHA256SUMS 逐项校验（全新解压实测，12/12 OK，exit=0）

| 文件 | 期望 SHA-256 | 结果 |
|---|---|---|
| `B2B-PROBE-GUIDE.md` | `f103508914c39864cf246105c7fc978dc2f7a1b998e8681a3ca9fc17c291b024` | OK |
| `README.md` | `8e2f1fd0aa9ad58bb6dde45e1448076c990c2cfbd238b1f46b5affeb37e8f801` | OK |
| `assets/resources/sheep/fluffy-sheep-runtime.prefab` | `dfe9b7bb365e71a61537636a97c0cef4482c61256a413d933589add19572c844` | OK |
| `assets/resources/sheep/fluffy-sheep-v2.glb` | `96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d` | OK |
| `assets/resources/sheep/fluffy-sheep-v2.glb.meta` | `535f3d43facfee03f51e4c19c1030531672852f65b139f46ed96f847da6cd35e` | OK |
| `assets/scenes/B2bProbe.scene` | `c1dffaf7ededfa78313530bf94eabcb01c24bceefe9dad9d994ff2245b33caca` | OK |
| `assets/scenes/B2bProbe.scene.meta` | `717ad4d841dc262286f6a76c468456d2ba55422162084fd96c36b34b6e585e3f` | OK |
| `assets/scripts/AnimProbeB2b.ts` | `be5cbc87b7cb193db7e94a784fcf3feb273799f4a1056f075802c626fc79f9b6` | OK |
| `assets/scripts/AnimProbeB2b.ts.meta` | `fa588e62b76779bee5ed1c40fb32fafbef559234552c3a842aee20c8bcc5cdf0` | OK |
| `evidence/E2-LOG.txt` | `cc765e799599921125a50fb71de5e4e6a740863e028f9dab4ce035f809065eaf` | OK |
| `evidence/test-b2b-probe.js` | `b9aa9a84bfe5789071f4d10173422c6f9ca6af9ab041bc08531b30966c99bb96` | OK |
| `package.json` | `9f21fa453e925dab3d6738c1fdd2699c476935be36f3d97a5cec1e559246c33a` | OK |

## 标定未被覆盖的证明（Y=-0.65、Scale=1、Yaw=180°）

探针源码 `assets/scripts/AnimProbeB2b.ts` 第 53–57 行：

```ts
// Stage-A model calibration (B2 plan 12.1): scale=1, y=-0.65, yaw=180.
// Do not override to suit the ground; ground top is aligned to feet y=-0.65.
inst.setPosition(0, -0.65, 0);
inst.setRotationFromEuler(0, 180, 0);
inst.setScale(1, 1, 1);
```

- 无 `inst.setPosition(0, 0, 0)`，Prefab 实例位置未被重置为 Y=0。
- 地面迁就标定：场景 `GroundReference` 节点 y=-0.7、网格半高 0.05，地面顶面 y=-0.65 与脚底齐平。

E2 自动断言 `evidence/test-b2b-probe.js` 第 46–55 行（标定检查 5 项）：

- `calibration y=-0.65 not overridden`：断言含 `inst.setPosition(0, -0.65, 0)` 且不含 `inst.setPosition(0, 0, 0)`；
- `calibration scale=1`：断言含 `inst.setScale(1, 1, 1)`；
- `calibration yaw=180`：断言含 `inst.setRotationFromEuler(0, 180, 0)`；
- `no extra calibration writes on inst`：断言 `inst` 标定写入恰 3 处，无新标定参数；
- `ground top aligns feet y=-0.65`：断言地面节点 y + 半高 0.05 = -0.65。

## E2 测试报告（静态层，非 Creator E3）

- 脚本：`evidence/test-b2b-probe.js`；完整日志：`evidence/E2-LOG.txt`。
- 本次在 R1 ZIP 全新解压目录复跑 `node evidence/test-b2b-probe.js`：**22/22 PASS，exit=0**（旧 17 项 + 新增标定 5 项），复跑输出与包内 `E2-LOG.txt` 逐字一致（diff 无差异）。
- E2 只证明静态结构、资源哈希与标定写入形态，不证明 Creator 实际播放。

## 当前阶段边界（如实标注）

- B2b 仍未通过静态复审，本清单不宣称 B2b 通过。
- Creator E3 仍未获准开始，未要求用户 Creator 实测。
- Sprint 循环与 Charge 末帧保持仍未得到视觉验证。
- B1、B2a 继续冻结，不重测、不补拍、不修改。
- 不迁入正式工程 YLJ-001，不进入 B2c/B2d，不接入 Sprint/Charge 正式玩法。

## 本次变更范围

- 仅在 `reports/YLJ006-STAGE-B2B-REVIEW-MATERIALS/` 新增展开 Prefab 与 GLB Meta 两文件，并将本清单更新为 R1 口径。
- 未修改任何 TypeScript 源码、场景、Prefab、GLB、Meta、测试逻辑或测试结果，未重新打包或覆盖原 ZIP 与 R1 ZIP。
- 本任务仅为交付材料展开与审查准备，不是工程开发授权。

## 异常或无法核验事项

- 无。展开 12 文件全部与 R1 ZIP 内原文件逐字节一致，内部 SHA256SUMS 12/12 OK，E2 复跑 22/22 PASS。
