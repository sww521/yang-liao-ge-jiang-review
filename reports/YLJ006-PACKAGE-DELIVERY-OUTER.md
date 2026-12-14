# YLJ-006 ZIP 交付一致性修正——包外交付报告

基准 Commit：220e2051431ecaf39769b0e3bdd17ae7b6363e88

## ZIP 实际值（直接写明）

- 文件：yang-liao-ge-jiang-level1-greybox.zip
- SHA256：69dcb5c69a77e219b2db0ecd13243b0cb07c78d7299047566422d75d7d0401a8
- 字节数：19445
- 条目数：17（11 个文件 + 6 个目录条目）
- Review 仓库位置：reports/yang-liao-ge-jiang-level1-greybox.zip
- 工程副本：reports/level1-greybox/
- 本报告为包外报告，不在 ZIP 内；ZIP 内含 evidence/PACKAGE-DELIVERY-CHECK.md。

## 一致性修正

- 决定：evidence/PACKAGE-DELIVERY-CHECK.md 放入 ZIP 内，已重新打包并确认确实存在（解压后 test -f 通过）。
- 工程目录、ZIP 内部目录、SHA256SUMS.txt 三者统一：清单列 10 个文件（不含 SHA256SUMS.txt 自身），每个文件均真实存在于 ZIP 内，校验值正确。
- ZIP 内部目录树见包内 evidence/PACKAGE-DELIVERY-CHECK.md，与实际 unzip -l 一致。

## 完整性检查（E1 静态，非 Creator 实测）

- 打包前：工程目录内 sha256sum -c SHA256SUMS.txt，10 文件全部 OK，EXIT=0。
- 打包后：全新目录解压 ZIP，sha256sum -c SHA256SUMS.txt，10 文件全部 OK，EXIT=0。
- 本地目录核验不冒充 Creator 3.8.6 实测：打开/导入/预览/运行仍全部 UNVERIFIED（E3 无），E2 无。
- 正式羊模型/骨骼动画仍缺失，未伪造通过。

## 边界

- 仅修改 YLJ-006 交付文件与报告（evidence/PACKAGE-DELIVERY-CHECK.md、SHA256SUMS.txt、重新打包 ZIP、本包外报告）。
- 未修改 YLJ-001/002/003、冻结 C11/C12、正式工程；未开始第二阶段；未改游戏运行逻辑。
