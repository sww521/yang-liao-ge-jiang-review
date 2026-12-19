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

## R1 修订（基线 3b28b543ba45f788d381d8d77a4b3e01d942f990，只备包未实测）
- A 专用键清理独立核验：`clearNsVerified()` 枚举→删除→独立再枚举+逐键读回，分类 removed/residual/unknown，异常原文记录；轮次间清理失败收集 `interCaseClearFailures`，最终行 `E3-RESIDUAL-CLEANUP`（全 removed 才 PASS，residual 判 FAIL，unknown/枚举失败判 UNVERIFIED），禁止吞异常报成功；decoy 删除失败留待最终分类，不再裸抛。历史 `fixture:` 键零写入零删除。
- B 新增 `postDeleteReadFail` 场景（E3-06）：删前读回成功、remove 已执行、删后读回抛异常 → unknown=[fixture:e3x]、notRemoved=[fixture:e3y]（停删）、removed=[]、整批 ok=false，实际数据 x 已消失/y 保留逐项断言。
- C 原 E2 全部保留，新增断言 5 条（postDeleteReadFail、残留核验正例、noop→residual/FAIL、remove 抛异常读回证明 residual/FAIL、删后读回抛异常→unknown/UNVERIFIED，负例均核对历史键不变）。
- D 历史键只读清单+逐键 SHA256 前后对照入 `E3-HISTORY-UNCHANGED` 证据，不记录原始内容。
- E2：test-l1 228/228、test-fixture 62/62、static 31/31，exit 均 0；原始输出 `raw/27-R1-E2-raw.txt` SHA256 `7cc07a99c231e5e3417b09d3e0e8dea4ef490923711036e5ffa4f0ff1cfaf8bd`，Diff `raw/27-R1-diff.txt` SHA256 `b9c691ea4bb90490ebd9751404be5b879426fcc48c95ab21869896358316c3f0`。
- 修改文件 SHA256：StorageE3Probe.ts `a5275fc6952aadecc154830542ce456c795b3ef3eb429703d07ca4b0c9396cee`、test-l1.mjs `145858708f771a1e0e64ea6dc7d513ccae50fb9571ecd1b3a65aa36ed0d6d8c5`、static-check.mjs `c039b23cb69dc1a7fb5aa36e3ad3a6a3b42fa65aee3dce69c3ea32888435fc18`。Metrics.ts `aa0c2a60…`、L1Core.ts `a14b6738…`、KinematicPlatform.ts `985d0ae3…` 未改；冻结物理参数零修改，正式工程零访问。
- ZIP 重打：80702 字节，SHA256 `d2a26b2e38c34ece78e0e6465d5f37d8b106615c540e5faca25746a98090c03d`，40 条目，独立解压与仓库夹具 assets/+package.json 逐文件一致（mismatch 0，guide 除外）。ZIP 二进制入仓待浏览器网页上传（覆盖 reports/ 同名包），上传核对前不宣称入仓、不让用户提前测。Creator E3 仍未实测。

## 最终补正（基线 8358a1e948edafd14c213346118a7e103e8f171c，只备包未实测）
- M1 结束日志语义：删除 `residualRemoved=${r.residualKeys.length}` 错误字段。新增 `storageE3EndSummary(rows)`，只读 `E3-RESIDUAL-CLEANUP` 证据输出 `cleanupVerdict/removed/residual/unknown/residualOrUnknown/enumerationError`；证据缺失或无效时 `cleanupVerdict=UNVERIFIED` 且计数为 `unknown`，不压缩成 0/成功。FixtureMain W 键结束日志改用该摘要。
- O1 枚举审计：`snapHistory()` 对 `key(i)` 在 [0,length) 返回 null/非字符串逐项记录 `{index,kind}`（不记录历史内容），任一异常使历史快照不完整：E3-02 降 UNVERIFIED，`E3-HISTORY-UNCHANGED` 降 UNVERIFIED 且 `historySnapshotComplete=false`，异常清单入证据。专用命名空间枚举同样记录异常：已知专用键仍删除，但无法证明完整时清理结论 UNVERIFIED、相关键不计 removed。历史 `fixture:` 键仍只读零写删，已通过存储业务逻辑未改。
- 新增断言：M1 正常 PASS/残留 FAIL/unknown UNVERIFIED/证据缺失四态与证据计数一致且无 `residualRemoved`；O1 null/非字符串两种异常审计降级、历史完好无内容泄漏；static 接线 1 条。原断言全部保留未删减放宽。
- E2：test-l1 234/234、test-fixture 62/62、static 32/32，exit 均 0；原始输出 `raw/27-final-E2-raw.txt` SHA256 `3139a69d99db501ec18be518ac6015d5b0b0e5372246965e0fd1b3c0b0bfaec0`，Diff `raw/27-final-diff.txt` SHA256 `d0ebc569a6d31e52583374850368c088179fd996908e72b8656acdb25809c801`。
- 修改文件 SHA256：FixtureMain.ts `8aff6ab608b0747d9efc1b86476623fdb5577e0862b0be219715468cfe6f0a2c`、StorageE3Probe.ts `ded49ce65ab22ccd6676d91d7152af6ad93cf603602a80192e2b1c208c3003e7`、test-l1.mjs `7bf88dc440f8bdbd2c9faea00571d045a92a20a79afe375159ab37e223d38e28`、static-check.mjs `c5c35c718786ead8844b221c4d15da0865c1fff5cc2869d648134bdb0bf2c176`。Metrics.ts `aa0c2a60b48f441206b174855ae3ddffb837aa3fb23a5487806f2aff20fd2719` 与 R2.3 基线 177f9711 一致未改；L1Core.ts `a14b6738…`、KinematicPlatform.ts `985d0ae3…` 未改；冻结物理参数零修改，正式工程零访问。
- ZIP 重打：84465 字节，SHA256 `265df2ddc429d72c0de8a754d172cf11fff8a0abf46a2dcce0fee0e05e2692db`，40 个文件（顶层文件夹 YLJ-MOTION-FIXTURE-R23E3 含 guide.txt），独立解压与仓库夹具 assets/+package.json 逐文件一致（mismatch 0，guide 与 27-零基础指南.txt 一致）。ZIP 二进制入仓待浏览器网页上传覆盖 reports/ 同名包，上传核对前不宣称入仓、不让用户提前测。
- 未验证不变：Creator E3 尚未实测；MANUAL 文件独立读回未验证（UNVERIFIED）；AUTO 真实文件能力未验证；模拟故障注入不是 Creator 真实异常实测；不代表 M7 物理通过，六门未闭合，不进第二层。
