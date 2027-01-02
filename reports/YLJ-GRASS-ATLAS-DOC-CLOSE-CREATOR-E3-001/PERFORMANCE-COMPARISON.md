# 性能对照（结构数据已核，运行数据待 E3）
| 项 | A 合并 | B 独立 | 来源 |
|---|---|---|---|
| 草簇 | 258 | 258 | 脚本+日志 |
| 网格/Renderer | 1 | 258 | GLB 解析 |
| 三角面 | 1032 | 1032 | GLB 解析 |
| 顶点 | 2064 | 2064 | GLB 解析 |
| 材质 | 1 | 1（共享） | GLB 解析 |
| 贴图 | 1 张 1024 图集 | 同一张 | GLB 解析 |
| GLB 字节 | 185284 | 412324 | 文件 |
| DrawCall | UNAVAILABLE 待 Profiler | UNAVAILABLE 待 Profiler | — |
| FPS/CPU/GPU | UNAVAILABLE | UNAVAILABLE | — |
贴图内存估算：1024×1024 RGBA 约 4MB（未压缩估算，标估算）。透明排序/overdraw 待 E3 观察。Creator 自动合批是否合并 B 组 Renderer 以实测为准。
