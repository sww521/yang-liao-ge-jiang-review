# 源码与ZIP一致性说明
- ZIP: creator-collision-test.zip（16798 字节）SHA256 88f2b6c71503b6afa92713756d4cd65668b577f41e14023e96f7b3c6c655f43d
- 解压后与本目录源码逐文件一致（本说明文件与 evidence/ 历史原始日志不在 ZIP 内）；2026-12-14 核对 diff EXIT=0、SHA256SUMS 9文件全 OK。
- 本轮只修 C11 有符号位移判定：boxDeltaX=finalX-boxStartX，要求 |boxDeltaX-1.0|<0.05，日志记录有符号 boxDeltaX；README/EXPECTED-VS-ACTUAL 同步。未改 Group/Mask、父子同步、C12 子节点结构、步进/时长/羊速/碰撞体，未改 A-E/正式工程/v1.1.4/旧沙盒，历史日志保留。
- C11/C12 本修订版 UNVERIFIED，未实跑，不宣称通过。
