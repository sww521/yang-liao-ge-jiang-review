# L1-R4E3 ZIP逐文件一致性核验表

ZIP：`reports/yang-liao-ge-jiang-L1-R4E3-TEST-PACK.zip`，62869字节，SHA256 `26e921ad02148cdae061f2b29e508bed263004316b4e375fe0a7664e6f27fcf8`。
对照：本 Commit 隔离工程 `reports/YLJ-MOTION-FIXTURE/` 下 assets/ 与 package.json（ZIP内顶层文件夹 YLJ-MOTION-FIXTURE-L1R4E3/ 去除后逐文件比对字节与SHA256）。
结果：工程文件37个全部一致；仓库 assets/+package.json 无 ZIP 外多余文件；ZIP 另含指南文件1个。

| 文件 | 字节 | SHA256 | 结果 |
|---|---:|---|---|
| assets/scenes/MotionFixture.scene | 7663 | `a5024bcbdb4ecbee12f0ee30d434819032c146a7aaf4d0d7627c48f13e49b7cf` | 一致 |
| assets/scenes/MotionFixture.scene.meta | 167 | `758061076afe7325c42e05a7941df9100eea8797c7724f9b8e9f2089cd45ee72` | 一致 |
| assets/scripts/core/types.ts | 3338 | `94bf9940f5b5f032c5fa5800c52d16b1a8bbb84c8b57fd2197cc9e15069554a7` | 一致 |
| assets/scripts/core/Geometry.ts | 1781 | `b4d8da4f4d8a623dba5a386271b7916ffca2f9f887250062ac9c5ac1203d993b` | 一致 |
| assets/scripts/core/Geometry.ts.meta | 172 | `0a73913832b9765ee9a6197b6df59b2a3d44e3640f8a82b2ad82930fd8c85e43` | 一致 |
| assets/scripts/core/types.ts.meta | 172 | `5d82f9f4a459dffde802dff1e098bdc4f05c0ec355c6daa7babc04b1a2703451` | 一致 |
| assets/scripts/core/Metrics.ts | 6953 | `734cf4eb55c78a7e0e278b298c7a2a9f00f182c8ef31f16691d8eb4b2c21cd32` | 一致 |
| assets/scripts/core/Metrics.ts.meta | 171 | `eee2569b7c76906ef6b9b2d4acf7d82fb62d6161755da6f3a72e24b89a55eea1` | 一致 |
| assets/scripts/input/FixtureInput.ts | 1965 | `9e00c0aa21f735f0039a356391b697be08188cceeca722f09eb4b712afe84ad9` | 一致 |
| assets/scripts/input/FixtureInput.ts.meta | 172 | `ca007fdcc3607627d0c4088f2ee8aa8ee422ccf5f97baf143f46ebd5d0d62090` | 一致 |
| assets/scripts/motion/MotionA.ts | 3431 | `08618de4548250903478cda1db456a8124edb4a7d1d3afef0ae9eb6d3520ce17` | 一致 |
| assets/scripts/motion/MotionB.ts | 2883 | `60cd1408e9853569347fd73e534085bec63f57ee09ab6a535058f51ee2d97be7` | 一致 |
| assets/scripts/motion/MotionA.ts.meta | 172 | `6c41cb539b75280115a049ccd5df5fa2e829729b0af10149263373d8ed2298a7` | 一致 |
| assets/scripts/motion/MotionB.ts.meta | 172 | `e4fc41de802fe8c3198c8cb6df41550785095b595c91def04b906fe53fcfe46b` | 一致 |
| assets/scripts/motion/MotionC.ts.meta | 172 | `9d1f755a90331d0df8559afa442c35b67dffe02ffc6d42e82182c3ede5096ac8` | 一致 |
| assets/scripts/motion/MotionC.ts | 6640 | `7b16645f865fa93228ecf8fabc49f3700407d27b43d1d62e3d56179e93851a96` | 一致 |
| assets/scripts/forces/ExternalForceSource.ts | 1219 | `a6e5674def2e82d26fec18d94aab7fbd097948170b2627084c643380cd6ee08e` | 一致 |
| assets/scripts/forces/ExternalForceSource.ts.meta | 172 | `85b793a5875e5f7ca373acfd7b96291bf34cbae8a538135e06cdf06ce637c72b` | 一致 |
| assets/scripts/fixture/TestDefinitions.ts | 10263 | `1ecb3204e4ee8b207323bb24ba1904551b37777e0af268110ddad1fbc81515a7` | 一致 |
| assets/scripts/fixture/ApiProbe.ts | 1838 | `0ad8143f905fb1d720e740e71911c85554d0b1e1e665d5198d00a64fd3cd82da` | 一致 |
| assets/scripts/fixture/FixtureMain.ts | 60584 | `ed34577a7fee4af8debacc5ff86b799500b165198badd4c92ea5a193307489ae` | 一致 |
| assets/scripts/fixture/ApiProbe.ts.meta | 172 | `4af43e078d50aba9224e5e3fd01e0651dd5c3fe8a73ab3c6037e59faedc91b67` | 一致 |
| assets/scripts/fixture/FixtureMain.ts.meta | 172 | `07354b49be08081e033c29a4f950b92c235faf094898b203077815cee1f533d5` | 一致 |
| assets/scripts/fixture/TestDefinitions.ts.meta | 172 | `bdaed5baf311559854b30100711d86a944dee78eef390a70379ce3c798d84c2b` | 一致 |
| assets/scripts/recorder/Recorder.ts | 6150 | `a2d823dee14b4100b8433bfaf61becd6a55947f245d471dcd3bbfc82432d9209` | 一致 |
| assets/scripts/recorder/Recorder.ts.meta | 172 | `8fc9ed0fc777cfd4761913e0bea2dab2b05cc2a73f5bc75cd1c00eff1cc10c96` | 一致 |
| assets/scripts/platform/PlatformProfile.ts | 2109 | `126847acdd8c200301e86b3d1bdb9effaa6548c5e5029c470685ff9a3efbd5d9` | 一致 |
| assets/scripts/platform/KinematicPlatform.ts | 4022 | `27a3e8b101e79f3c3168005bc6ddbed18e69a65ed6996998c29e39772eefdb1f` | 一致 |
| assets/scripts/platform/KinematicPlatform.ts.meta | 172 | `854df816f8e70c21a5ee6be03801e59a1c3aa718cb2a97d16ee4e385b4bafccd` | 一致 |
| assets/scripts/platform/PlatformProfile.ts.meta | 172 | `425862b4ed71a211c51733a4f3cc66a8f329163bbaec3efa0d2a5b99cafb35ce` | 一致 |
| assets/scripts/box/TestBox.ts | 1847 | `517c9587d38dc0eefd403bfae3b61ca2515bdfcab3863baf789a4a0283ade662` | 一致 |
| assets/scripts/box/TestBox.ts.meta | 172 | `7f7d4342f90939154a3092f385b21c771b88d75e5b175e985309f0e59a6c325e` | 一致 |
| assets/scripts/ui/FixtureHUD.ts | 556 | `1f08079830594d25ba62f84a84cc59d0070cce8503329f11fd049c12c28ef40f` | 一致 |
| assets/scripts/ui/FixtureHUD.ts.meta | 172 | `2492f07435fb08b8b012cece3fbf752c175a4cf76f4e7c9180c8cd7b567cffce` | 一致 |
| assets/scripts/l1/L1Core.ts | 28985 | `16217fd249acc77947cb0583413378916e74508961d272b03813755d23045ab7` | 一致 |
| assets/scripts/l1/L1Core.ts.meta | 171 | `7a24c4a72411a1ec4f2a5ee207a5bc600e5a956e87194bde5778c24358f7c5c0` | 一致 |
| package.json | 195 | `331d30aa0a43b07e53f97d59b5c8046153435f9d623f5134bf95d02fbe122357` | 一致 |
| （ZIP内指南文件，文件名编码显示异常） | 650 | `9f86aa020bfe160450156839b42e67414ec8c6e24714383c4b74dfae35790543` | 内容与本目录23-零基础指南.txt前版一致，仓库指南为扩充版 |
