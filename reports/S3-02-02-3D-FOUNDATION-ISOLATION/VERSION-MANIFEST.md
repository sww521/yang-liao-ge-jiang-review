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
