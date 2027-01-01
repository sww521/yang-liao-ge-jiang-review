# 交付包一致性（本轮实测，原始输出见 package-integrity.log）
- ZIP：sheep-v10-action-final-test.zip，851130 字节，SHA256 157586ecea915cb3b3ce28ce65cbda3b8eb552e5bf326010f32b1e6fb0b938a8，与原报告记录一致，未重打包。
- unzip -t 完整性通过；解压定位 sheep-v4-test/assets/scripts/SheepV4Bootstrap.ts，与仓库 SheepV4Bootstrap.after.ts 内容 cmp 一致（SHA256 e83f824d0513ee9c1ed8a18df200347270f5c17176fd1fc8f394993323b5b92d）。
- ZIP 内 GLB SHA256 9c5ee0ca4b0ad48058c9789e18d02a21e6661cd9e2c218404a4c7e8558147e13，冻结值不变；贴图内嵌于 GLB，独立贴图哈希 a2d599d249ddbc320191ac3decaf0252e5fbb7e3e47f879ea05f6f6c43024b26 记录于 asset-hashes.md。
- 复跑：bash package_integrity.sh（自定位，不依赖外部路径）。
