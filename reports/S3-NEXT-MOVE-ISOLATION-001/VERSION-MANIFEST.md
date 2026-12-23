# VERSION-MANIFEST S3-NEXT-MOVE R2
- 基线HEAD c01c4207c8bc8ca80a14ee20d27da33665d0d9ca（第一轮）；R2坐标修正：四入口getUILocation统一UI坐标、UITransform缺失/非有限拒绝诊断
- E2 23/23 PASS（原18+坐标E2-19~23）变异13/13 restoreHashMatch=true 红evidence/r2-e2-red.txt 绿evidence/r2-e2-output.txt 变异evidence/r2-mutation-output.txt TS evidence/r2-ts-syntax.txt；E3未亲测
- GLB fluffy-sheep-v2.glb 415784字节 SHA256 96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d 未修改，远端blob 5c4ce76f77d54988228cd757883e3cae7b05fb80
- 测试包 ylj-s3-next-move.zip 151253字节 SHA256 40a860f513381bae5e42f8c9376db9e53804d26145e0d14739aac0ae8a2d4303 32条目 ZIP-MATCH，本地git blob e110499315faa53ac4c5b39510e3f1c91dd49c96（zip内VERSION-MANIFEST为打包时版，自引用身份以仓库版为准）；zip已入仓evidence/ylj-s3-next-move.zip，远端blob e110499315faa53ac4c5b39510e3f1c91dd49c96与本地一致
