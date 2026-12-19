# 27 R2.3 Creator E3 存储实测准备报告

- 基线：`177f97117b6c7800ba9d0ac50b1898817589adbc`（报告26 R2.3收口）；进度登记 `0c7e1109854729340b9dbc9b61b3f044fdce41f9`
- 状态：只备包，未实测，不宣称任何 E3 通过。停等 ChatGPT 复审放行后用户亲测（按 W 一次 + B 导出 + MANUAL 文件回传）。
- 冻结核对：Metrics.ts SHA256 `aa0c2a60b48f441206b174855ae3ddffb837aa3fb23a5487806f2aff20fd2719` 与任务书一致未改；test-l1.mjs 现 SHA256 `3dfa588b6ea3af7a70eef352a251090e7e7668dd026ffc430048c67ac06c06ad`（任务书登记 `c85c1aa5…`，差异仅新增探针 E2 断言 2 条）；R4相对速度/contactGap/N=2/M=2/漂移阈值1.0/平台驱动摩擦/MotionC/C′/M3/M8/报告24-25结论未改；正式工程零访问。

## 探针设计（W 键，StorageE3Probe.ts）
新增 `assets/scripts/fixture/StorageE3Probe.ts`（+meta imported=false）与 FixtureMain KEY_W 接线。安全隔离：历史 `fixture:` 键只枚举+逐键读哈希快照（前后对比 E3-HISTORY-UNCHANGED），永不写删；全部破坏性检查在专用命名空间包装层内（真实键 `e3store-<session>:fixture:...`），cleanup/restore/淘汰只能碰探针自有键，结束删除残留专用键并记录。
- E3-01：专用非 fixture 键 set/get/length/key(i)/remove/删后读回，异常原文记录。
- E3-02：专用命名空间 backupHistory 枚举+逐键字节，decoy 非 fixture 键排除；真实历史只读枚举计数。
- E3-03 MANUAL：输出备份文本（BEGIN/END 标记）+SHA256 供用户存文件回传外部核对；Creator 内无文件读回通道，判 UNVERIFIED，不冒充。
- E3-04：无 artifact adapter 时 AUTO 拒绝、exported:true 清理拒绝、专用键保留。
- E3-05：模拟配额（专用键故障注入）下未核验导出/产物删除后淘汰零删除；真实配额与真实 AUTO 路径 UNVERIFIED 并在日志标注 simulated。
- E3-06：模拟 artifact+专用故障注入验证 removed/notRemoved/unknown 三分互斥、unknown 停删；无法安全制造的真实异常路径 UNVERIFIED 标注。
- E3-07：模拟 artifact 恢复逐键读回；MANUAL 恢复 UNVERIFIED 标注。
每项一行 `[E3STORE] {item,verdict,evidence}` JSON，另有 BEGIN/END 与 MANUAL 文本段。

## E2（≠E3）
test-l1 223/223（新增探针假 localStorage 断言 2 条：六项 PASS、E3-03 UNVERIFIED+历史不变+无残留）、test-fixture 62/62、static 30/30，exit 均 0。原始输出 `raw/27-R23E3-E2-raw.txt` SHA256 `eaabf280dfe0cb26e2081debdde4e278f4febc12110b0d4b3d8fe3563a5d6367`。

## 实测包
`reports/yang-liao-ge-jiang-L1-R23E3-TEST-PACK.zip` 77992 字节 SHA256 `4cc037b7835c278420a9849af7a46c06b574eb4e0339a02c3caf198401e48713`，40 条目（顶层文件夹 YLJ-MOTION-FIXTURE-R23E3，含 guide.txt）。ZIP 内工程文件与仓库隔离夹具 assets/+package.json 逐字节核验一致（mismatch 0，guide 除外）。零基础指南 `27-零基础指南.txt`：导入→双击 MotionFixture.scene→编辑器预览 STANDBY→清控制台英文输入法按 W→保存整段日志+MANUAL 文件→按 B 导出；异常截图保留、不改代码不清缓存。

## 未验证
Creator 3.8.6 真实 localStorage 能力、真实历史枚举、MANUAL 文件外部核对、真实配额、真实 AUTO、cleanup 真实异常路径——全部待用户亲测日志判定。正式 M7 仍 FAIL/UNVERIFIED、free 六轮不改判、B-OFF UNVERIFIED、六门未闭合、不进第二层。
