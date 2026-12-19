# 12 39轮逐轮判定表（新判定工具复算，2026-12-19）

判定工具按cellId预期（静止格不再误判FAIL）。旧批light/off轨迹在Recorder structuredEvents内，新口径下判UNVERIFIED，须P6复测闭合；其余33轮PASS。

| # | cellId | arch | mode | expectation | samples | lightRows | displacement | verdict |
|---|---|---|---|---|---|---|---|---|
| 1 | L1-P1-001 | A | full | still | 180 | 0 | 0.000 | PASS |
| 2 | L1-P7-001 | A | full | move | 180 | 0 | 11.590 | PASS |
| 3 | L1-P5-001 | A | full | move | 240 | 0 | 2.583 | PASS |
| 4 | L1-P8-001-syncON | A | full | move | 180 | 0 | 11.593 | PASS |
| 5 | L1-P8-001-syncOFF | A | full | move | 180 | 0 | 11.595 | PASS |
| 6 | L1-P1-001 | A | full | still | 180 | 0 | 0.000 | PASS |
| 7 | L1-P7-001 | A | full | move | 180 | 0 | 11.595 | PASS |
| 8 | L1-P5-001 | A | full | move | 240 | 0 | 2.583 | PASS |
| 9 | L1-P8-001-syncON | A | full | move | 180 | 0 | 11.591 | PASS |
| 10 | L1-P8-001-syncOFF | A | full | move | 180 | 0 | 11.595 | PASS |
| 11 | L1-P1-001 | A | full | still | 180 | 0 | 0.000 | PASS |
| 12 | L1-P7-001 | A | full | move | 180 | 0 | 11.595 | PASS |
| 13 | L1-P5-001 | A | full | move | 240 | 0 | 2.583 | PASS |
| 14 | L1-P8-001-syncON | A | full | move | 180 | 0 | 11.591 | PASS |
| 15 | L1-P8-001-syncOFF | A | full | move | 180 | 0 | 11.593 | PASS |
| 16 | L1-P1-001 | B | full | still | 180 | 0 | 0.000 | PASS |
| 17 | L1-P7-001 | B | full | move | 180 | 0 | 8.278 | PASS |
| 18 | L1-P5-001 | B | full | move | 240 | 0 | 2.643 | PASS |
| 19 | L1-P8-001-syncON | B | full | move | 180 | 0 | 8.278 | PASS |
| 20 | L1-P8-001-syncOFF | B | full | move | 180 | 0 | 8.278 | PASS |
| 21 | L1-P1-001 | B | full | still | 180 | 0 | 0.000 | PASS |
| 22 | L1-P7-001 | B | full | move | 180 | 0 | 8.278 | PASS |
| 23 | L1-P5-001 | B | full | move | 240 | 0 | 2.643 | PASS |
| 24 | L1-P8-001-syncON | B | full | move | 180 | 0 | 8.278 | PASS |
| 25 | L1-P8-001-syncOFF | B | full | move | 180 | 0 | 8.278 | PASS |
| 26 | L1-P1-001 | B | full | still | 180 | 0 | 0.000 | PASS |
| 27 | L1-P7-001 | B | full | move | 180 | 0 | 8.278 | PASS |
| 28 | L1-P5-001 | B | full | move | 240 | 0 | 2.643 | PASS |
| 29 | L1-P8-001-syncON | B | full | move | 180 | 0 | 8.278 | PASS |
| 30 | L1-P8-001-syncOFF | B | full | move | 180 | 0 | 8.278 | PASS |
| 31 | L1-P6-001-full | B | full | move | 180 | 0 | 8.278 | PASS |
| 32 | L1-P6-001-full | B | full | move | 180 | 0 | 8.278 | PASS |
| 33 | L1-P6-001-full | B | full | move | 180 | 0 | 8.278 | PASS |
| 34 | L1-P6-001-light | B | light | move | 0 | 0 | - | UNVERIFIED |
| 35 | L1-P6-001-light | B | light | move | 0 | 0 | - | UNVERIFIED |
| 36 | L1-P6-001-light | B | light | move | 0 | 0 | - | UNVERIFIED |
| 37 | L1-P6-001-off | B | off | move | 0 | 0 | - | UNVERIFIED |
| 38 | L1-P6-001-off | B | off | move | 0 | 0 | - | UNVERIFIED |
| 39 | L1-P6-001-off | B | off | move | 0 | 0 | - | UNVERIFIED |

classify174: A-OFF未回位但位移相同-负对照有效,同步只影响起点; B-OFF自动回位-同步非该路径必要条件,机制UNVERIFIED

原始日志核对：源txt 15,693,998字节/38,619行/SHA256 9cc17887e04fccbfb7722b3f95bf8e46b162c845cd297e1894bc685765db346d，与报告12一致；提取后段39轮JSONL 10,170,368字节/24,687行/SHA256 45410aa5eefb689413ebf9582fd6fb91036eee491d04e8572fe92d4b32e4a793，BEGIN/END各39。

分片SHA256: part1 495c4925892667a80c3189a6510eb61bb92bba551a0d923394c69ed14fe8ac68; part2 b994c9492a91c77040954780b31940618fc67e389a7df97179d4c1d7cf55aeed; part3 ad1a2f372b2a7d3df4de04416aa95f660961c001f7d4f6f412f14cfb4d4874d5; part4 e1b9160d22d1470408ade62f89807ae54883a1457708c04e4abc78ed97ea3c83。cat part1..4 拼接SHA256应为45410aa5eefb689413ebf9582fd6fb91036eee491d04e8572fe92d4b32e4a793。
