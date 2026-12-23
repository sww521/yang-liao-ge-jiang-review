# VERSION-MANIFEST S3-02-02
- 基线HEAD f5cd0fd8fa1684c47305e3ea1c62bfe448fc2516
- 测试包 ylj-s3-02-02-foundation.zip 137985字节 SHA256 97bf5ea3da25b12d4a11688c2829ef8fee38e05a8d1cc590a45c48b10d73d7b6 27条目
- GLB fluffy-sheep-v2.glb 415784字节 SHA256 96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d
- E2 14/14 PASS 变异3/3；E3未运行未验证
- 二进制已入仓并核对blob：zip远端blob e20a317d520e6077ac909f2fa2a22d532d4948d7=本地git hash-object（evidence/ylj-s3-02-02-foundation.zip 137985字节）；GLB远端blob 5c4ce76f77d54988228cd757883e3cae7b05fb80=本地git hash-object（project/assets/resources/sheep/fluffy-sheep-v2.glb 415784字节）；二进制提交2b3f93312f4bb73d2640e547f24adfa3e837448c、04450a900558c15b3a913b20b4e920a9594f67c6

- R1基线HEAD 433f45d098f60d7da21587b53f28c9e91c617921；R1测试包 ylj-s3-02-02-foundation.zip 144724字节 SHA256 d62d002b466e8f51e22b2221b19a49acefa89da1661cc1858b1cfb8d6665e88a 28条目（旧包137985字节作废）
- R1 E2 17/17 PASS 变异6/6 restoreHashMatch=true；红证据evidence/r1-e2-red.txt；E3未运行未验证
- R1 GLB未修改 415784字节 SHA256 96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d
- R1二进制已入仓并核对blob：zip远端blob a994d381cbb94dae2bb86879a1ca3d769b106221=本地git hash-object（evidence/ylj-s3-02-02-foundation.zip 144724字节，提交c55df712e47339663bfa5a6d00eab589bc258947，文本提交dc123bf7c11a5a6ac1481ca9103b1be504202175）；GLB远端blob 5c4ce76f77d54988228cd757883e3cae7b05fb80未变

- R1第二轮基线HEAD 38e6fbddd39bf725b926072190c6a1d65a464e3e；H4启动Reset失败闭锁BLOCKED/FAIL-STOP+O1漂移样本不足INVALID；E2 20/20 PASS变异8/8 restoreHashMatch=true，红evidence/r1r2-e2-red.txt；E3未运行未验证
- R1第二轮测试包 ylj-s3-02-02-foundation.zip 148212字节 SHA256 3dccec5c0651050c92fdcfb977749f3ac76ed775e8d393901221138bcc2dc044 29条目 ZIP-MATCH，本地git blob a8f7666c1644cbf7de6b253f4942a53ac0efb89d（旧包144724字节作废）；GLB未修改415784字节SHA256 96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d
- R1第二轮二进制已入仓并核对blob：zip远端blob a8f7666c1644cbf7de6b253f4942a53ac0efb89d=本地git hash-object（evidence/ylj-s3-02-02-foundation.zip 148212字节，提交ca38c77709a7d406347414d48c3aee67de699ce0，文本提交31f69d0643f28b340ec72e1d67d01cc4419098e2）；GLB远端blob 5c4ce76f77d54988228cd757883e3cae7b05fb80未变

- R2 E3首测红字修复基线HEAD de1f9d530dfb2ea4b9c49a9ffbcdf1c4bbd6c795；首测报红（速度属性读undefined.y每帧抛错+动画根节点未查+静态mass警告）该轮E3未通过保留；修出参getter/动画root-self/idle裸名/静态不写mass；E2红20/21 exit=1→绿21/21 PASS exit=0，变异10/10 restoreHashMatch=true，红evidence/r2-e2-red.txt；E3未重测未验证
- R2测试包 ylj-s3-02-02-foundation.zip 151231字节 SHA256 a1af51aaa2343383c3e7b0752c3ef4109b79da7a32911bdb485f31943e714b14 30条目 ZIP-MATCH，本地git blob 3acaa5be823141810489eb1f9c3d7fcc14785c78（旧包148212字节作废）；GLB未修改415784字节SHA256 96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d；R2二进制已入仓并核对blob：zip远端blob 3acaa5be823141810489eb1f9c3d7fcc14785c78=本地git hash-object（evidence/ylj-s3-02-02-foundation.zip 151231字节，提交90979f46c682aa5f15a023e9aae767e1d4b69e02，文本提交1e512c477d0464be45e2f748b9d812ed48194620）；GLB远端blob 5c4ce76f77d54988228cd757883e3cae7b05fb80未变

- R3路线修正基线HEAD 0e259587201aacd9c2715c5e050716f7e143ef68；to-cube-south位置门控路点(2.6,2.3)→forward-cube(0,1)中心线向北，cubeContactSeen历史标记Enter置true/Exit不清；E2红21/23 exit=1→绿23/23 PASS exit=0，变异12/12 restoreHashMatch=true，红evidence/r3-e2-red.txt；E3未重测未验证
- R3测试包 ylj-s3-02-02-foundation.zip 159198字节 SHA256 b4bbaa1daa44dbcdad116e3e5f93bd35b7d526ced2dc511b3244ae46a423cb04 35文件条目 ZIP-MATCH，本地git blob f31051f10aa286cc3d9005d68137b462babc507e（旧包151231字节作废）；GLB未修改415784字节SHA256 96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d；R3二进制已入仓并核对blob：zip远端blob f31051f10aa286cc3d9005d68137b462babc507e=本地git hash-object（evidence/ylj-s3-02-02-foundation.zip 159198字节，提交678f61ceca63ec5e38c6b14c9f5b5f157fb4ba8d，文本提交84e9d1d86339321090e2b6186eda8bd0582cebdb）；GLB远端blob 5c4ce76f77d54988228cd757883e3cae7b05fb80未变

- R3.1路线证据修正基线HEAD be27c47b266aa97ae7bf8cb166420f94c35faed2；新增FoundationRoute.ts纯逻辑（运行时+E2同模块）、ROUTE-INPUT节流实际输入日志、E2-22动态方向覆盖、route-dynamic-direction-reversed变异；E2红22/23 exit=1→绿23/23 PASS exit=0，变异13/13 restoreHashMatch=true，红evidence/r3.1-e2-red.txt；E3未重测，复审通过才亲测
- R3.1测试包 ylj-s3-02-02-foundation.zip 163703字节 SHA256 3c2c5e58c6dd7f5cd1767a836715867152a47af14f7180a2f2d78aabca5e0288 36文件条目 ZIP-MATCH，本地git blob 172e95571ac3a8a4cc61c72e124238eb6b13b093（旧包159198字节作废）；GLB未修改415784字节SHA256 96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d；zip待浏览器覆盖上传evidence/并核对远端blob=本地后转交（zip内VERSION-MANIFEST为打包时版本，自引用身份以仓库版为准）
