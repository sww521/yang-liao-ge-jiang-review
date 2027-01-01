# CLOSE-007 图集区域扫描正负样本校准

算法：羊模板变体（全图/中心60%/象限 × 旋转0/90/180/270/翻转，3图共45模板）多尺度滑动窗口灰度归一化相关候选（每模板保留最佳窗口）→ 彩色32px归一化MAD对齐复核（尺度/偏移/各向异性搜索）→ 第二阶段局部精对齐。区域分数为对齐后归一化MAD，与整图score是不同度量；阈值0.50位于实测空带内（正样本最大0.4433、负样本最小0.6047），未为消除误报放宽（负样本远离阈值）。

正样本 14 个，检出 14，漏报 0；负样本 13 个，误报 0；unknown 样本（噪声图/坏UV引用）在注入测试中失败关闭。

| 正样本 | 分数 |
|---|---|
| full_small_corner | 0.1733 |
| full_tiny80 | 0.3787 |
| center60_embed | 0.2072 |
| quad_embed | 0.2713 |
| quad_rot90 | 0.1983 |
| full_rot180 | 0.2742 |
| full_flip | 0.2235 |
| jpeg_embed | 0.186 |
| bright_embed | 0.1923 |
| contrast_embed | 0.2053 |
| gamma_embed | 0.182 |
| nonuniform_embed | 0.2639 |
| plaque_embed | 0.2546 |
| normalmap_embed | 0.4433 |

| 负样本 | 分数 |
|---|---|
| final0_waterfall | 0.606 |
| final1_wood | 0.7076 |
| final2_crate | 0.6195 |
| final3_Image_0 | 0.6317 |
| final4_Image_0 | 0.7212 |
| final5_Image_0 | 0.6183 |
| final6_Image_0 | 0.7372 |
| final7_Image_0 | 0.8381 |
| final8_Image_0 | 0.6169 |
| final9_Image_0 | 0.6422 |
| final10_Image_0 | 0.6047 |
| props_goose_embedded_in_wood | 0.622 |
| wood_embedded_in_crate | 0.6489 |

原始日志：atlas-embedding-tests.log；机器数据：atlas-positive-negative-calibration.json。
