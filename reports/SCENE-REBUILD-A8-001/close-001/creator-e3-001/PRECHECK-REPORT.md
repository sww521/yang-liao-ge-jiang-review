# YLJ-SCENE-REBUILD-A8-CREATOR-E3-001 预检报告

- 任务：《第一关A8隔离场景Creator 3.8.6真实运行验证与E3证据闭环》
- 唯一基线 HEAD：`fe98be430056a28790feb2432b6340c6c4391186`
- 测试日期：2026-12-31
- 测试人员：用户本人在 Windows 电脑前操作，阿九远程指导并记录

## 1. README 分片说明问题核实

基线版 `reports/SCENE-REBUILD-A8-001/close-001/e3-close-003/CREATOR-E3-PACKAGE-README.md`（blob SHA `d92f4dab010fca79a7b85439867adabbc2176cec`）只写 part-00 至 part-05，合并命令漏 part-06，问题属实。本轮已修正为 part-00 至 part-06 七分片完整恢复，恢复后核验 SHA256 `478138e18596a200b0a32d3e4cfc0256dc81671173d9bdbda3e4feebed3620b9`，修正版随本包提交。

## 2. 本地恢复预检（阿九 Linux 侧，先于实测）

- 七分片合并 51,043,605 字节，SHA256 与任务书一致。
- ZIP 70 成员 testzip 通过，包内 SHA256SUMS 全部 OK。
- 高质量 GLB `58540b00a08eece25bce2cdd33c09227275449c6ae9acaf374d81aea34c6d4c7`、优化 GLB `a8335164b2ebc18bccf82416fc9eaaadd32db6a2cf3927e29d579d7f455278f7`、Blend `6f344d89d1a8210dd17a430bf22d17de6af1a9f3e07841ab6dd48eb068e2e9dd`，与冻结值一致。
- Creator 工程内场景 GLB 与优化 GLB 同哈希；羊 GLB SHA256 `e5e0dff156cddac11aac29ebb656ee8bfb7ff0d1dc38c2011d346fa2c1fea38a`。
- 仓库 e3-close-003 目录七分片逐个核对存在：part-00 至 part-05 各 8,388,608 字节，part-06 711,957 字节。

## 3. Windows 实测环境

- Windows 10 专业版 22H2，OS 内部版本 19045.6456（用户系统信息页照片核对；设备 ID、产品 ID 不入仓）。
- CPU：13th Gen Intel Core i5-13500 2.50 GHz；内存 16.0 GB；显卡 Intel UHD Graphics 770。
- Cocos Creator 3.8.6（标题栏与 Console 日志 `Cocos Creator v3.8.6` 双证）。

## 4. 权限边界

本轮只修正恢复说明、在隔离目录执行 E3、增加真实运行证据。未修改高质量/优化 GLB、Blend、桥体、场景模型美术材质、正式工程与正式资源；未处理视觉残余；未关闭任何 OPEN/PROPOSED。
