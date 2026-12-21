# YLJ-FL-STAGE1-001 环境与初始状态报告

- 任务：第一关阶段1四区域七阶段环岛灰盒（隔离工程 + 自动化测试 + 空间渲染证据）。
- 工程路径：`reports/FL-STAGE1-GREYBOX-001/project/`（审查仓库内隔离目录）。
- 引擎版本：Cocos Creator 3.8.6（`package.json` creator.version=3.8.6，name=`ylj-fl-stage1-greybox`）。
- 场景：`assets/scenes/Stage1RingIsland.scene`，由已验通骨架 `reports/YLJ-CPRIME-E3-PREP-001/project` 的 `CPrimePrep.scene` 复制改名（场景名 MotionFixture→Stage1RingIsland，FixtureRoot→Stage1Root，组件压缩 uuid `d89dfp7uOtDx45Lu4QV6swN` 不变），scene.meta 为新 uuid。
- 脚本：`assets/scripts/Stage1Greybox.ts`，meta uuid 复用 `d89dfa7b-b8eb-43c7-8e4b-bb8415eacc0d` 使场景组件指向它，`imported:false` 强制编辑器导入时编译。
- 羊模型：`assets/resources/sheep/` 原样复制旧灰盒三件（glb + prefab + glb.meta）；prefab 无 .meta，与旧灰盒已实测状态一致。加载失败回退盒体羊。
- 隔离确认：未改设计文档、未改 CURRENT-STATUS、未推送、未动正式工程/旧灰盒/B1/B2a 冻结代码；全部新建文件只在 `reports/FL-STAGE1-GREYBOX-001/` 与交付 ZIP 目录内。
- 初始状态：onLoad 运行时按数据表建世界（102 个静态盒，全部 BoxCollider + RigidBody STATIC，组/掩码 GROUND=1/SHEEP=2/PROP=4），显示 STANDBY 提示等待玩家操作；无 start 命名冲突、入口不自动跑任何测试。
- 冻结口径遵守：去程开路—终点救援—回程护送；小羊羔全程趴背（视觉挂背）；晨钟仅地标占位、与水闸因果 OPEN；猎人营地/洞穴仅远景（可玩区外，测试断言）；水系统仅占位标注；木箱/弹簧/鹅仅占位、无机关逻辑（弹簧垫站上给 vy 起跳仅空间验证，日志标注 placeholder）；键盘 WASD+空格占位验证空间，注明非正式 D1 触控。
- 证据等级：E2 布局自动化测试 39/39 PASS（红→绿原始输出 `evidence/test-output.txt`）；tsc 5.4.5 以 cc 桩模块做语法检查通过（非 Creator 编译，如实标注）；空间渲染为数据渲染、非 Creator 截图。Creator E3 未执行，待用户亲测。
