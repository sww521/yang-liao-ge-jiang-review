# Blender 精修报告（两候选）
基线 HEAD：28d8d094a96bbb85926938d2ebbddb2c8c49972a（任务书基线；施工时远程 HEAD 已前进至 f6ba65e8565c67debb0837cdf7b447d8bfd40caf，本轮只新增独立目录，不覆盖并发提交）。
工具版本：@casmo/tree.js 1.1.0（npm）、three 0.187、Node v24.22.1、Blender 4.2.0（Linux 无头，Cycles CPU）。
证据等级：E0 文档 / E1 离线生成 / E2 自动化解析与 Blender 渲染。Creator 3.8.6 实机 E3、微信 E4、玩家 E5 均为 UNVERIFIED（本机 Linux 无 Creator）。
边界：未改正式工程/正式场景/主角羊/路线机关相机玩法；未购买、未付费。
图：images/sheet-oak-candidate-angles.png、sheet-spruce-candidate-angles.png（精修前）；images/oak-final-{front,side,threequarter,game,far,close}.png、spruce-final-*.png（精修后）。源文件 blender/oak-final.blend、spruce-final.blend、grass-meadow.blend。
## 精修动作
- 剥离 _PAINT/_MASS_NORMAL/_WIND* 自定义属性，风动映射 TEXCOORD_1/2（scripts/glbtools.py）。
- 定高：橡树 5.2m、冷杉 6.0m；原点贴地、冠心对齐；1.15m 白方块作羊高参照。
- 补贴图：橡树 spray-lobed+bark-furrowed，冷杉 spray-needle+bark-fibrous；spray 提亮（gamma 0.42）存 grass/bright-*.png；叶材质 alpha clip 0.42、双面。
- 顶点色提亮（pow 0.60 ×1.38 截断），粗糙度 0.95、金属度 0。
- 叶量扫掠：橡树 leaves 24/32/40 对比（images/sheet-refined-sweep.png），选 32 平衡密度与面数。
| 文件 | 字节 | 三角面 | 顶点 | 材质 | 贴图 | 包围盒尺寸(m,未缩放) |
|---|---|---|---|---|---|---|
| oak-final.glb | 1057328 | 7948 | 15295 | 2 | 2 | 8.25×7.31×10.57 |
| spruce-final.glb | 1153512 | 8722 | 16322 | 2 | 2 | 5.79×7.6×6.21 |
## 检查结论
- 干枝连接：主枝与干连接无裂缝，根盘贴地；但冠下裸细枝外露（橡树左上、冷杉下部）。
- 剪影：橡树宽冠、冷杉锥形，辨识度成立；橡树冠呈三团分离，中间有洞。
- 叶簇：补贴图后碎片感减轻，近景仍见三角卡边缘与暗面；远景/游戏镜头可读。
- 材质色彩：提亮后仍偏暗绿，暗部接近死黑，需 Cocos 侧包裹光/半兰伯特或继续提亮顶点色。
- 面数：橡树 7,948、冷杉 8,722（Blender 导出合并双面卡后），单棵可接受，多棵须实例化/合批，包体各约 1.1MB 偏大（贴图+顶点数据），正式用须压缩贴图与减顶点属性。
- GLB 完整性：2 材质、2 贴图嵌入、TEXCOORD_0/1/2+COLOR_0 齐全，独立解析通过（ASSET-STATS.json）。
