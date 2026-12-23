# VERSION-MANIFEST S3-NEXT-MOVE R4
- 基线HEAD 30574edfc425498f88986d028bac25a8e44ba6c5（R3）；R4羊不动修复：手动ps.step在E3为no-op（速度读回位置钉死10280步），改引擎自动步进autoSimulation=true+wakeUp+linearFactor/damping显式+PHYSICS-PROBE诊断；四项证据visualYaw/STOP-CHECK/wallHits/Reset；见04-R4羊不动修复报告.md
- E2 28/28 PASS（原26+E2-27/28）变异18/18 restoreHashMatch=true 绿evidence/r4-e2-output.txt 变异evidence/r4-mutation-output.txt TS evidence/r4-ts-syntax.txt；R3 E3失败日志evidence/e3-r3-move-log-MOVE-20261223070435-f39d.txt保留；E3待用户重测
- GLB fluffy-sheep-v2.glb 415784字节 SHA256 96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d 未修改
- 测试包 ylj-s3-next-move.zip 166940字节 SHA256 47a429401be2fee14009d6cbcf430d24af6f6c046287b38e5a46e9644c9e80a5 50条目，本地git blob 51026a36b860fd615698e3bbef094518c61e2407（zip内VERSION-MANIFEST为打包时版，自引用身份以仓库版为准）；zip已入仓evidence/ylj-s3-next-move.zip，远端blob 51026a36b860fd615698e3bbef094518c61e2407与本地一致；仓库与开发工作台同步至台账398条同一停点
