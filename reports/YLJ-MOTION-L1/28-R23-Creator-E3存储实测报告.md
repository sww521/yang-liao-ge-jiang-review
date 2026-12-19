# 报告28：R2.3 Creator E3 存储实测报告（E3-01～E3-07）

- 实测：用户亲测，2026-12-19 18:23（日志时间），Cocos Creator v3.8.6 编辑器预览（日志含 `[Scene] Cocos Creator v3.8.6` 与 `[PreviewInEditor] Cocos Creator v3.8.6`），工程路径 `D:\桌面文件\实测包(2)\YLJ-MOTION-FIXTURE-R23E3`，W 键一次跑完。
- 基线：实测包 ZIP 已入仓 `391660520537439e6415f0b1173516576588edc7`（84465 字节，SHA256 `265df2ddc429d72c0de8a754d172cf11fff8a0abf46a2dcce0fee0e05e2692db`）；报告27 最终补正段。
- 原始证据：`raw/28-E3STORE-Creator-E3-原始日志.txt`（75299 字节，114 行，SHA256 `45b4f037879f95d3c3e585c9d33ab0a97929d401de0c1b7fc6e9f166094cd70a`），与用户回传文件逐字节一致。
- 结论：**6 PASS / 1 UNVERIFIED / 0 FAIL**。E3-03 MANUAL 独立文件读回未完成，保持 UNVERIFIED，不改判。正式 M7 仍 FAIL/UNVERIFIED、free 六轮 UNVERIFIED、B-OFF UNVERIFIED、六门未闭合，不进第二层。停等 ChatGPT 复审。

## 逐项判定（E3，Creator 3.8.6 实测）

| 项 | 判定 | 证据要点 |
|---|---|---|
| E3-01 localStorage 能力探针 | PASS | getItem/setItem/removeItem/key 均为 function、length 为 number；写入后 length 387→388，读回 `probe-1797675791399-中文`（string，中文往返一致），key 枚举找到专用键，删除后读回 null |
| E3-02 历史键枚举与逐键读回 | PASS | 专用命名空间备份 backup-1 成功，entries fixture:e3a(12B)/fixture:e3b(4B)，SHA256 `2cc4be63…`，decoy 非 fixture 键被排除；真实历史键只读枚举 232 个，枚举错误 null、异常清单 [] |
| E3-03 MANUAL 真实文件保存与独立读回 | **UNVERIFIED** | 探针按设计在 Creator 内判 UNVERIFIED（mode=MANUAL，backup-1，98 字节，SHA256 `2cc4be636baa2fe09f46826127d4ec1dc74aa52f194947c417c712307646bbf4`）。用户未回传独立保存的备份文件，故无真实文件保存+独立读回证据。日志内 MANUAL-BACKUP 文本已提取归档 `raw/28-E3STORE-MANUAL备份文本-日志提取.txt`（98 字节，SHA256 与日志登记值逐字一致），但这是**从日志提取**，不是用户独立保存再读回的文件，不得冒充 MANUAL 文件证据。补齐路径：用户将该文本另存为文件后回传，执行方独立读回核对字节/SHA；清理前新鲜读回仍须另行完成 |
| E3-04 AUTO 不可用拒绝 | PASS | autoOk=false，理由为无 artifact adapter、自动保存核验不可用；无产物清理被拒（cleanupWithoutArtifactOk=false），专用键保留；localStorage 未冒充独立产物存储 |
| E3-05 配额淘汰保护 | PASS（模拟路径） | 未核验确认被拒、旧键保留；模拟 AUTO 核验+确认后产物被删，配额保存仍拒绝淘汰、键保留。真实 Creator 配额与真实 AUTO 产物路径按日志 note 仍 UNVERIFIED（simulatedQuota=true，故障注入仅专用键） |
| E3-06 cleanupHistory 三分 | PASS（模拟故障注入） | normal 全 removed；removeNoop 全 notRemoved 且 ok=false；removeThrewAfterActing 读回证明 removed；preReadFail unknown=[fixture:e3y]、零删除；postDeleteReadFail unknown=[fixture:e3x]、notRemoved=[fixture:e3y]、stoppedAfterUnknown=true、整批 ok=false；五例三分类互斥（disjoint=true），与实际残留状态逐项一致。真实异常存储路径无法安全制造部分仍 UNVERIFIED |
| E3-07 恢复验证 | PASS（模拟产物） | verifyOk=true，restored=[fixture:e3a, fixture:e3b]、notRestored=[]；MANUAL 恢复在 Creator 内仍 UNVERIFIED（须新鲜文件读回） |
| E3-RESIDUAL-CLEANUP 专用键残留清理 | PASS | removed 2 个专用键（e3store-1797675791399:fixture:e3a/e3b），residual=[]、unknown=[]、enumerationError=null、interCaseClearFailures=[]；结束日志 `cleanupVerdict=PASS removed=2 residual=0 unknown=0 residualOrUnknown=0 enumerationError="none"`，M1 语义修正实测成立 |
| E3-HISTORY-UNCHANGED 历史键未动 | PASS | 历史键前后均 232 个，逐键 SHA256 前后对照完全一致（执行方复算 historyKeyHashesBefore==historyKeyHashesAfter，232/232），枚举异常前后均 []；历史 `fixture:` 键零写入、零删除 |

## 边界与未验证

- E3-03 MANUAL 独立文件保存/读回/清理前新鲜读回：UNVERIFIED（缺用户回传的独立文件）。
- E3-05 真实配额、E3-04/E3-05/E3-07 真实 AUTO 产物路径：Creator 无独立文件 API，UNVERIFIED，未伪造。
- E3-06 真实异常存储路径：模拟故障注入通过，真实路径 UNVERIFIED。
- 本报告只验 R2.3 存储行为，不代表 M7 物理通过、不代表六门闭合、不进第二层、B2b E3 未授权、微信 E4 未启动。
- 日志中 Main Light 组件损坏红字与 importer 版本警告为既有环境提示，与存储测试无关，未影响判定。
