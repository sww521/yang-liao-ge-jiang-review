# YLJ-006 第一阶段完整工程打包与交付核验

基准 Commit：220e2051431ecaf39769b0e3bdd17ae7b6363e88（ZIP 一致性修正轮）
验证等级：E1 静态审查（源码/场景/配置/引用/打包完整性）。
E2：LCPC mock（node test-lcpc.js ALL PASS exit=0）与 DIAG07 mock（node evidence/test-diag07.js ALL PASS exit=0，日志 evidence/DIAG07-E2-TEST-LOG.txt，16 组断言）均已完成；E2 不等于 Creator 实测。E3：DIAG07 S1/S2/R1 已实测（见审查仓库报告）；阶段A 羊静态接入已于 2026-12-16 完成 Creator 3.8.6 编辑器预览 E3 实测——A3 通过、A4 未演练、A5 部分通过、A6 通过（详见下文与审查仓库阶段A报告）。

## ZIP 交付

- 文件：yang-liao-ge-jiang-level1-greybox.zip（顶层文件夹同名，解压即工程目录）
- 本文件确实位于 ZIP 内（evidence/PACKAGE-DELIVERY-CHECK.md），且列入 SHA256SUMS.txt。
- ZIP 的 SHA256、字节数与文件数量记录在包外交付报告 reports/YLJ006-PACKAGE-DELIVERY-OUTER.md 中直接写明（包内文件无法自含自身校验值）。
- Review 仓库位置：reports/yang-liao-ge-jiang-level1-greybox.zip，工程副本 reports/level1-greybox/，两者与本地原件 cmp/diff 一致（核验时 IDENTICAL）。

## ZIP 内部目录树

```
yang-liao-ge-jiang-level1-greybox/
├── package.json                  # creator.version 3.8.6，工程入口
├── README.md
├── WINDOWS-OPEN-GUIDE.md         # 零基础打开步骤
├── LCPC-TEST-GUIDE.md            # LCPC 正向对照测试指南
├── DIAG07-TEST-GUIDE.md          # DIAG07 停止路径见证测试指南（含 Probe05 有效性检查）
├── SHA256SUMS.txt                # 工程文件校验清单（不含自身）
├── assets/
│   ├── scenes/
│   │   ├── Level1RingIsland.scene        # 正式主场景（22 对象）
│   │   ├── Level1RingIsland.scene.meta   # imported=false
│   │   ├── LifecycleProbe.scene(+.meta)   # LCPC 独立场景
│   │   └── StopPathProbe.scene(+.meta)    # DIAG07 独立见证场景
│   ├── resources/sheep/                  # 阶段A 羊模型三件资源（原样迁入）
│   │   ├── fluffy-sheep-v2.glb(+.meta)   # 原始配对，主UUID c80d0a86…
│   │   └── fluffy-sheep-runtime.prefab   # .meta 由 Creator 首次导入生成
│   └── scripts/
│       ├── GreyboxMain.ts
│       ├── GreyboxMain.ts.meta           # imported=false
│       ├── LifecycleProbeTarget.ts(+.meta)
│       ├── LifecycleProbeController.ts(+.meta)
│       ├── StopPathProbeTarget.ts(+.meta)
│       └── StopPathProbeController.ts(+.meta)
├── evidence/
│   ├── STAGE1-REPORT.md
│   ├── FIX-ROLL-AND-PLATFORM.md  # 翻滚/实心平台修复报告
│   ├── FIX-B-A-ANGULAR-FACTOR.md # B-A angularFactor 全冻结修复报告
│   ├── FIX-RUN-END.md            # RUN-END 生命周期修复报告
│   ├── STORAGE-PROBE.md          # 跨预览轮次存储探针报告
│   ├── RUN-END-PROBE-02B.md      # RUN-END 方案 B 诊断报告（含完整 diff）
│   ├── DIAG06-IMPLEMENT.md       # DIAG06 诊断实施说明
│   ├── LCPC-IMPLEMENT.md         # LCPC 正向对照实施说明
│   ├── DIAG07-IMPLEMENT.md       # DIAG07 阶段二实施说明
│   ├── STAGE-A-SHEEP-STATIC.md   # 阶段A 羊静态接入说明与实测指南
│   ├── test-diag07.js            # DIAG07 E2 mock 测试源文件（16 组断言）
│   ├── DIAG07-E2-TEST-LOG.txt    # 上述测试实际运行日志（ALL PASS exit=0）
│   └── PACKAGE-DELIVERY-CHECK.md # 本文件
└── settings/
    └── README.md
```

## 引用一致性核验（E1）

- GreyboxMain.ts.meta uuid = 1280f160-5797-83c2-4e00-e572178f3196；
  按 Cocos UUID 压缩规则计算得 1280fFgV5eDwk4A5XIXjzGW，
  与 Level1RingIsland.scene 中 GreyboxRoot 脚本组件 __type__ 逐字一致。
- 场景节点：Main Light、Main Camera、GreyboxRoot（Ground/Step1/Step2/Platform/CrateA/CrateB/Pillar/Sheep）。
- 两个 .meta 均 imported=false，Creator 导入时强制编译/导入，不跳过。
- package.json 标 creator.version=3.8.6。

## 打包前后完整性核对

- 打包前：工程目录内 sha256sum -c SHA256SUMS.txt 全部 OK，EXIT=0。
- 打包后：全新目录解压 ZIP，sha256sum -c SHA256SUMS.txt 全部 OK，EXIT=0。
- 清单每个文件真实存在于 ZIP 内，校验值正确。
- 解压后直接选工程目录用 Creator 3.8.6 打开；不要求用户建场景、挂脚本或补文件（见 WINDOWS-OPEN-GUIDE.md）。

## Creator 3.8.6 实际验证情况

- 打开工程/导入/编辑器预览运行：2026-12-16 已在用户 Windows
  Creator 3.8.6 经 Dashboard 打开 Level1RingIsland 实测（E3）。
- 移动/跳跃/落地/grounded/相机跟随：E3 实测正常，euler 全
  (0,0,0)、不躺倒；台阶/平台站立、贴墙一圈未测。
- 阶段A 羊模型静态接入 E3 结果：A3 静态显示通过（毛绒羊正常
  显示、蹄贴地、Console MODEL-MOUNTED fluffyFound=true）；
  A4 盒体回退未演练，不宣称通过；A5 物理回归部分通过（见上）；
  A6 Console 通过（Error 0、无 MODEL-LOAD-FAILED，仅导入时
  3 条 Warning）。无动画控制，未伪造动画通过。
- 浏览器预览（localhost:7456）灰屏未深究，判定以编辑器预览为准。
- RUN-END 继续 UNVERIFIED。

## 用户最少操作（E3 取证）

1. 解压 ZIP，Creator 3.8.6 打开工程文件夹，等导入完成。
2. 项目设置确认物理后端 Bullet。
3. 双击 assets/scenes/Level1RingIsland 打开主场景，清空 Console，点 ▶ 预览。
4. WASD/方向键移动、空格跳跃；截图预览画面，复制 Console 全部日志存 txt，一起回传。有红字原样截图，不自行改代码。

## 已完成 / 未完成 / 风险

- 已完成：完整独立工程 ZIP、正式主场景文件、脚本 UUID 引用一致、校验清单核对、打开指南（E1）；阶段A 静态显示与 Console E3 通过、物理回归 E3 部分通过（2026-12-16）。
- 未完成：A4 盒体回退演练、A5 台阶/平台站立与贴墙一圈、骨骼动画播放与状态切换（阶段B，未授权未做）、第二阶段全部系统（未授权未做）、RUN-END 验收。
- 风险：移动速度/跳跃高度为候选值未冻结。犟气/Q12/Reset 未冻结。浏览器预览灰屏原因未查明。
- 边界：未修改 YLJ-001/002/003，未修改冻结 C11/C12，未合入正式工程，未从旧工程复制冻结资源。
