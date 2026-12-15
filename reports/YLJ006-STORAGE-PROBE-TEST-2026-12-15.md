# YLJ006-LOCALSTORAGE-PROBE-01 实测日志分析（2026-12-15，含第二轮补测）

## 结论

**跨预览轮次存储已验证（E3，本机 Creator 3.8.6 PreviewInEditor 范围）。**
用户补测回传的新日志包含真正的第二轮预览：第二轮启动时
`READ_SUCCESS raw=YLJ006-20261215023805-314f`，raw 恰为第一轮写入的 probeId，
随后第二轮 `WRITE_SUCCESS` 写入本轮 probeId。这证明第一轮经
`sys.localStorage`（独立键 `YLJ006_STORAGE_PROBE`）写入的数据，在停止预览、
预览环境重置后，能被第二轮 PreviewInEditor 读到。

本报告只分析日志，未改工程、未推送。RUN-END 仍为 0 条、继续 UNVERIFIED；
本结论不证明 RUN-END 回调执行，也不自行推进 RUN-END 方案 B，等待
ChatGPT 审查与下一轮明确授权。

## 回传文件

| 文件 | 字节 | 行数 | SHA256 |
|---|---:|---:|---|
| `_______5_ou4t.txt`（文件 1） | 7316 | 56 | `e99beb887a49565d0d13f26b011578088dac319a3c4deab3976eb67b9c505d9a` |
| `_______6_y2e0.txt`（文件 2） | 15688 | 102 | `9c4ed4f4d0682805f7c39b5597177222da45fc13d8edc67217fe674bc69e217f` |
| `_______7_29gu.txt`（文件 3，第二轮补测） | 35693 | 222 | `2309013a1f535a4f6c2f4a40fc28a8f32714ce61ecc5a647adb7a0de98e82c42` |

- 三个文件是同一 Console 的累积导出：文件 1 是文件 2 的逐字节前缀，
  文件 2 又是文件 3 的逐字节前缀（脚本核对）。因此文件 3 是包含两轮的
  完整累积日志，前两份只是第一轮运行中先后导出的中间快照。
- 原始日志同步为 `reports/YLJ006-STORAGE-PROBE-LOG1-2026-12-15.log`、
  `reports/YLJ006-STORAGE-PROBE-LOG2-2026-12-15.log` 与
  `reports/YLJ006-STORAGE-PROBE-LOG3-2026-12-15.log`（文件 3）。

## 两轮探针事实（E3，用户 Creator 3.8.6 实测）

### 第一轮（10:38:05）

1. `[YLJ006][RUN-BEGIN] runId=YLJ006-20261215023805-314f stage=1 formalScene=Level1RingIsland backendMustBe=Bullet`
2. `[STORAGE-PROBE] READ_EMPTY probeId=YLJ006-20261215023805-314f key=YLJ006_STORAGE_PROBE raw=null`
3. `[STORAGE-PROBE] WRITE_SUCCESS probeId=YLJ006-20261215023805-314f key=YLJ006_STORAGE_PROBE raw=YLJ006-20261215023805-314f`

READ_EMPTY 为独立键首次运行的预期结果；WRITE_SUCCESS 证明 `setItem` 未抛异常。

### 轮次边界

- 第一轮最后一条 TICK 为 10:43:15（runId `...023805-314f`）。
- 10:43:17 出现 `[PreviewInEditor] 预览环境初始化完毕`。按调查 02A 口径，
  该行只能记为 PREVIEW-RESET-OBSERVED，不能替代 RUN-END、不能证明上一轮
  运行时正常结束；但它与随后新 runId 的 RUN-BEGIN 一起，标示预览已停止并
  重新启动，构成两轮之间的边界。
- 全日志 RUN-END 仍为 0 条。

### 第二轮（10:43:44）

1. `[YLJ006][RUN-BEGIN] runId=YLJ006-20261215024344-4667 stage=1 formalScene=Level1RingIsland backendMustBe=Bullet`
2. `[STORAGE-PROBE] READ_SUCCESS probeId=YLJ006-20261215024344-4667 key=YLJ006_STORAGE_PROBE raw=YLJ006-20261215023805-314f`
3. `[STORAGE-PROBE] WRITE_SUCCESS probeId=YLJ006-20261215024344-4667 key=YLJ006_STORAGE_PROBE raw=YLJ006-20261215024344-4667`

第二轮先读后写顺序正确；读到的 raw 与第一轮 probeId 逐字一致，
且不等于第二轮自身 probeId，排除“读到本轮刚写入值”的可能。

### 计数与无退化核对（文件 3 全日志）

- RUN-BEGIN 2、RUN-END 0；READ_EMPTY 1、READ_SUCCESS 1、WRITE_SUCCESS 2、
  READ_FAILED 0、WRITE_FAILED 0；`[PreviewInEditor] 预览环境初始化完毕` 2 次
  （10:37:58 第一轮前、10:43:17 两轮之间）。
- 两轮 BUILD 均为 `angularFactor=(0, 0, 0)`、
  `platform=solidPedestal top=1.5 bottom=0.0`、`rotation=visualOnly`，
  B-A 与实心平台完整保留；日志含 Creator 3.8.6 与 Bullet 后端切换记录，
  场景 `Level1RingIsland`，确认探针版在跑。
- euler 记录 138 条全部 `(0.0,0.0,0.0)`；两轮羊均全程 idle 站立
  （pos=(0.00,0.65,4.00)），无移动/跳跃采样，朝向与移动本轮未测
  （此前 B-A 三轮已测，不以本轮替代）。
- error 0 条；warn 1 条为场景 importer 版本警告（与此前各轮相同，非探针相关）。
- 工程文件未改：`GreyboxMain.ts` SHA256
  `5da62d9dca5b9bdcf39a74082723a1f29cdbcc1032a57e1371a26c6565d165b3`、
  探针 ZIP 28745 字节 SHA256
  `f2731695612937559dedb12546be60fd3743cf2c291b3a05805415ef1e5fcd04`，
  与交付时一致。

## 证据边界

- 已证明（E3）：`sys.localStorage` 在本机 Creator 3.8.6 PreviewInEditor 中
  可调用；独立键 `YLJ006_STORAGE_PROBE` 第一轮写入的值，在停止预览、
  环境重置后的第二轮能被读回（raw 与第一轮 probeId 一致）。
  即跨预览轮次存储在本机该环境下可用。
- 未证明：`onDisable`/`onDestroy` 是否执行（RUN-END 仍 0 条，继续
  UNVERIFIED）；把结束记录写入存储的 RUN-END 方案 B 尚未实施，其
  写入时机（停止瞬间回调内写入）与本探针的启动时写入不同，仍须单独
  授权实施并实测；微信真机/正式构建的存储行为；换工程目录、清缓存后
  的持久性。

## 下一步

等待 ChatGPT 审查本报告；如需推进 RUN-END 方案 B，须另行明确授权
（在 `emitRunEnd` 内同步写入 runId+reason、下一轮 `onLoad` 读出核对），
不自行实施。
