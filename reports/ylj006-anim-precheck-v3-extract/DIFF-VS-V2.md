# V3 相对 V2 文件差异报告

- V2 ZIP：200875 字节，SHA256 `c715d94c0b814991a364f841beecb6afb91ccdbaf31bc7a18597beeab23062eb`
- V3 ZIP：199388 字节，SHA256 `e0a4d19a4cb38b42fb5de85cc828165767d3e0e194a95506c513abaa8b488a32`
- 比较方法：两 ZIP 逐文件（去掉顶层文件夹名 V2/V3 后按相对路径）字节与 SHA256 实算。

- V2 文件数 42，V3 文件数 42，新增/删除文件：无。

## 内容不同的文件（仅 3 个）

| 文件 | V2 字节/SHA256 | V3 字节/SHA256 |
|---|---|---|
| `ANIM-PRECHECK-GUIDE.md` | 1157 `93d7e7aabcc7fb1867a53a6ae3e76a25d95577969ca733d58f7359225301e87d` | 1317 `13798ab609283808c5fd1ebccad67bed2faac8ce790e48ac6a1edf0d971ae005` |
| `SHA256SUMS.txt` | 4062 `b3e441e1c1e73754a4af36c166b5206d917f75a22ec46daa79ce11bb98a5a2fd` | 4062 `022b7e5c0788e87e7b26dc7736c2923081f804378205034b4837ce5f3633b86b` |
| `assets/scripts/AnimPrecheck.ts` | 3016 `6153478695c8769f61e6844d06d7c745cf25d59d96201e9992a647d1ff8a7c96` | 3115 `7dca7c09ed9d6bc3a2a4ce98a87ec3ce1dc70856368458852124a9306d30d382` |

说明：`AnimPrecheck.ts` 为复审通过修正版（landing 正常结束清除 15 秒超时定时器）；指南更新为 V3；SHA256SUMS 随之更新。

## 内容逐字节相同的文件（39 个）

- `DIAG07-TEST-GUIDE.md`（3720 字节，SHA256 `7ec183b9330247a6f3fcc9044141d42f7f1669fdf63fcb66facb19ee09e344b9`）
- `LCPC-TEST-GUIDE.md`（460 字节，SHA256 `9ee00c7c5d97be6ea671915a7574c653bf7dc642282b975f126056c82effc1e4`）
- `README.md`（1969 字节，SHA256 `1ea135e76ec7e66fa482aa57bdb6d166f03a884d17214892d6c5248038e871f2`）
- `WINDOWS-OPEN-GUIDE.md`（2922 字节，SHA256 `ae3bbffd17e37a1be3ce3eb0fef220036e590b3188e03b3b7b0b113735d34b53`）
- `assets/resources/sheep/fluffy-sheep-runtime.prefab`（89768 字节，SHA256 `dfe9b7bb365e71a61537636a97c0cef4482c61256a413d933589add19572c844`）
- `assets/resources/sheep/fluffy-sheep-v2.glb`（415784 字节，SHA256 `96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d`）
- `assets/resources/sheep/fluffy-sheep-v2.glb.meta`（21748 字节，SHA256 `535f3d43facfee03f51e4c19c1030531672852f65b139f46ed96f847da6cd35e`）
- `assets/scenes/Level1RingIsland.scene`（12523 字节，SHA256 `1ee4f331df6ed62a28ffb92c69272975692d0d8c5353e6004885a7727046a32d`）
- `assets/scenes/Level1RingIsland.scene.meta`（166 字节，SHA256 `81073640ccc5e646ea25c6e746a6835eb90ecbe0a423f8993c8b5dbc294fc26c`）
- `assets/scenes/LifecycleProbe.scene`（5415 字节，SHA256 `b6100912669dde6b75de06b76594cca91bb6e1a9b887aefbe61ec11bb5cab30a`）
- `assets/scenes/LifecycleProbe.scene.meta`（167 字节，SHA256 `1dbbaa2392fb205676613a65c8d49de4611ceb223918bbbe04393b0efd67d4dc`）
- `assets/scenes/StopPathProbe.scene`（5412 字节，SHA256 `8cedf9a52aceea8611c673ce986932e3eff3faabff9c9dcc0adbd550eaa1793d`）
- `assets/scenes/StopPathProbe.scene.meta`（167 字节，SHA256 `c011728cd80cce85b886bc242d6356e8ec78095c66c0f41e53447a664a208b5c`）
- `assets/scripts/AnimPrecheck.ts.meta`（171 字节，SHA256 `94c6c4f90f7c6ad7912b060b8794eaf90b1f5de22817be3726e7fe0e0f1ccc46`）
- `assets/scripts/GreyboxMain.ts`（34589 字节，SHA256 `0cb637280e2112822e77c11e326b8c43cefbe32c68967ad3d66e7d9306c52652`）
- `assets/scripts/GreyboxMain.ts.meta`（171 字节，SHA256 `a056cbd959906f5dfbd0157bab1977d911dd3ce4f8d13d742ec9cbb4ffc3b430`）
- `assets/scripts/LifecycleProbeController.ts`（7806 字节，SHA256 `23a8110c8f5c15360812d16565d8f574e33e6cc50e6d1db3bab7417c069337c8`）
- `assets/scripts/LifecycleProbeController.ts.meta`（172 字节，SHA256 `88b6238ae37c63d775bb3220c53a0d162d7464ca5a410593f56dce85631b5b50`）
- `assets/scripts/LifecycleProbeTarget.ts`（5985 字节，SHA256 `4f7013383f9df846646cfd810813d2469403935227385cce722cc01a49d36885`）
- `assets/scripts/LifecycleProbeTarget.ts.meta`（172 字节，SHA256 `bf71ade8edf343bfc45c4163541a094c9b76d0f4c5e89bba4ca2857c83159ac1`）
- `assets/scripts/StopPathProbeController.ts`（15078 字节，SHA256 `7b0a6e178aa714f22831b8ed28dc982eca57ee5d7059d4be323c4efa01f4a8ea`）
- `assets/scripts/StopPathProbeController.ts.meta`（172 字节，SHA256 `0a812d02f170da54067ca163f3c367d430f6617caa446d4dd4c3848025b0dfd4`）
- `assets/scripts/StopPathProbeTarget.ts`（17216 字节，SHA256 `368fbbcb8623f4586cb901eb65cccfeea8fb940edb8a9e898a397b3f4550c0fa`）
- `assets/scripts/StopPathProbeTarget.ts.meta`（172 字节，SHA256 `8655c3d4df9bce4b8ab3c00dd96ef363ed83fc278b9368d9c6a49f97b5b0e2ea`）
- `evidence/DIAG06-IMPLEMENT.md`（4574 字节，SHA256 `c83d516c2db7e7f9a2731337305902dd3563ab6dc3b8040b362af6eaf88ec1c9`）
- `evidence/DIAG07-E2-TEST-LOG.txt`（90805 字节，SHA256 `d36ce01b4092081262879b9023703d6fcab8eff070cc6e8a7180f8b89ff7de70`）
- `evidence/DIAG07-IMPLEMENT.md`（3168 字节，SHA256 `a78d67ab33be93b69648b43f4b5e884e4adcd87e8ffff8a88b697eeebf6f465a`）
- `evidence/FIX-B-A-ANGULAR-FACTOR.md`（1562 字节，SHA256 `8fdb46d4007a8c23037b23f1a110b9545137599e94a656e8956a35ef57fe0204`）
- `evidence/FIX-ROLL-AND-PLATFORM.md`（2474 字节，SHA256 `88ee846cdb9e4de8681fb2d10ea8ac2a78b0135bff442545f5820d83eb094440`）
- `evidence/FIX-RUN-END.md`（2083 字节，SHA256 `c9c9e7ea532bc3eff6d01df2151bd703c3c2d28f95a2e4e46b53a44dde9d51a2`）
- `evidence/LCPC-IMPLEMENT.md`（1857 字节，SHA256 `d2f7f71415cc5a8e26d98974dd4d3884d4259fab5f907a8a7965a0e7b21c3e1b`）
- `evidence/PACKAGE-DELIVERY-CHECK.md`（6676 字节，SHA256 `b482f43c1efde55f251a0b8fbf9b6f2c6f8b4cd3e68e964a8dc8852c42eb7050`）
- `evidence/RUN-END-PROBE-02B.md`（8281 字节，SHA256 `2d911e881e1c1947024f324316781ba902397836ea0c81a39f731e3bfcc1f592`）
- `evidence/STAGE-A-SHEEP-STATIC.md`（4535 字节，SHA256 `b5e908f2c42732a7c6abf6598c6e5dcba1ba2bedbeef1c83ac2b69e1ce653d6f`）
- `evidence/STAGE1-REPORT.md`（4196 字节，SHA256 `ca1be8532b44b824d67e374a31abf7ffabc24d0a74dda7200521c4ba6e5388ee`）
- `evidence/STORAGE-PROBE.md`（3886 字节，SHA256 `c09a87ed11f960129b472f2c9e18c7b7e9974f9ae3b837375d7f0a364793825d`）
- `evidence/test-diag07.js`（18181 字节，SHA256 `5594b8fe1fcc04c44fdf1fb679d45cc86463d0848583931c6a813e584eb055e1`）
- `package.json`（206 字节，SHA256 `9c859c35195ea7ce1a9ea2a2b9bcec0b3b2e86be4a23dd87fe1622fca440b012`）
- `settings/README.md`（246 字节，SHA256 `4b5fb542b8e613f5d6d7996b980151eb0861872ae14d7ede7a6024af439815a4`）

其中包括 Prefab `assets/resources/sheep/fluffy-sheep-runtime.prefab`、GLB、全部 Meta、场景 `assets/scenes/Level1RingIsland.scene`、玩法代码 `assets/scripts/GreyboxMain.ts`，均未变化。
