# 分片还原说明
二进制文件以 base64 分片入仓（每片 <=1.4MB）。还原示例：
cat <file>.b64.part-* | base64 -d > <file>
还原后用 SHA256SUMS.txt 中 <file> 条目核对哈希与字节数。

- assets/bush2_opt.glb：4 片，还原字节 4150468，SHA256 1359d145a6a1ddb97f6205bebfca348123d6b87da1fb9a43625820bf09fb106b
- assets/bush3_opt.glb：4 片，还原字节 4195152，SHA256 e13bd5b0e0c18035ce40a7b05489529c6b180b51ae50d5d959b80c309dd1f91e
- assets/rock2_opt.glb：3 片，还原字节 2722616，SHA256 e7f64471df8af9b1590eac4efa2cb8cbc470ee226992b0ed3b1723f5ebd79cf6
- assets/rock3_opt.glb：4 片，还原字节 3264776，SHA256 3b6e4001ce00892de4d77574027e5c16da9da3d718d2c620586f830682bb4477
- assets/tree2_opt.glb：5 片，还原字节 4597344，SHA256 686b5e9d6a8d0de10b76b7dbdb240f4d7fa8c5954641a8e374b5928cf9765933
- assets/tree3_opt.glb：4 片，还原字节 3823012，SHA256 990387d89e0c397af9c1ab81c1fe55d6311f318af39bccd78e35016011423ddf
- creator-project/ai-composition-sample/assets/resources/composition-scene.glb：8 片，还原字节 8328464，SHA256 aa9792e922aac381267f972923b411ba72ff652bbf4caeef46d383c3be6b46d5
- images/bush2_concept.jpg：1 片，还原字节 182120，SHA256 30555abeb00ad555d3e59d94dedb836876349a6f58c478793952f7c5b18aa377
- images/bush3_concept.jpg：1 片，还原字节 184377，SHA256 71bae9583500b74a5bc629c3cc497d921c3bb9909dfae2280ae11a2f1a8f1fa9
- images/concept_overall.jpg：1 片，还原字节 161553，SHA256 f6699d8f1c8b7c994884caa3a71391c5ca2caecb7c9a59abf7d496ced9aa32e2
- images/far.jpg：1 片，还原字节 146723，SHA256 bcae173d4ae0bbee58e0b2bc667d255a070ecefdcd877fd16e139dbb338de9fd
- images/grass_close.jpg：1 片，还原字节 65717，SHA256 2a60b62bdf9fdae702e759ab1e5d04060aed5ca809588b0eb3801beb95c8269b
- images/main.jpg：1 片，还原字节 153579，SHA256 f279d60523ce83b44a8f15143def25a54bb758dbf1988a2998de020913cbc412
- images/road_close.jpg：1 片，还原字节 76801，SHA256 8a089730df707cd4f7d06498a6ed32be99111df0f598c3dd020d9aab13ee9046
- images/rock2_concept.jpg：1 片，还原字节 122819，SHA256 d0e3bc809feefe075610a1356b159545d4d22ef65e3830236b7d97f92e2aa015
- images/rock3_concept.jpg：1 片，还原字节 91377，SHA256 4a9af2e0564b5b44d116805c8584b91548eb55235e8cddc8101e19bc9a3baafa
- images/side.jpg：1 片，还原字节 128564，SHA256 f89e9f5c96b2c175e53dff83d931fbe602f8be4c7ffd9899401661d4b8b6d050
- images/tree2_concept.jpg：1 片，还原字节 94330，SHA256 2f0814b3621f1d179cfca4c411328e8de2c346be67028c3076414e1934e2f733
- images/tree3_concept.jpg：1 片，还原字节 105796，SHA256 fcac11dd5b91023eff24776685f30e472b8a661e64cc97d84ca5354538668dc1
