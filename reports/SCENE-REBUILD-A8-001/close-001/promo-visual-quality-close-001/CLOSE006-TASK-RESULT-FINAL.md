# YLJ-A8-PROMO-VISUAL-QUALITY-EVIDENCE-CLOSE-006 任务结果

基线 HEAD `d31370aa66861a036c6aefa45ac8f76af18080d5`。只在隔离目录施工，未改正式工程/资源/主角羊/玩法/路线/机关/相机/冻结设计，未改最终几何，未重做 CLOSE-004 十项负测与 ZIP 哈希，未改 CLOSE-005 几何哈希。最终 GLB 6231684 字节 `7067bb3cbda3b2826da40382bc887688ac5b602d98a1020801bd7a17fe043608`、Creator ZIP 13335271 字节 `1f92221e8adece9575a4802b8aac14e456eefe1fd6ae3e8b9601bc9ad71c8208` 原样保留。最终 HEAD 以提交回执与 CURRENT-STATUS 为准。

## 变换容忍比对（漏检排除）
判定分数 score=min(全图归一化MAD, 源图裁剪区归一化MAD)，保留原始/像素哈希与 mad128 报告。阈值 0.35 独立验证：羊源正样本 21 个（JPEG/缩放/亮度/对比度/伽马/中心裁剪/象限裁剪）最大 0.1543 漏报 0；场景负样本 11 个最小 0.8873 误报 0。mad128 单独会漏（亮度/伽马正样本达 22.73/27.07），已降为报告项并说明。

## 来源分类闭环
输入全记录哈希：羊源、before、最终、8 件 props 源 GLB、3 张纹理原件。最终 11 图全部 scene-source 且有 positive 来源依据：waterfall/wood/crate 分别全等三张纹理原件（score 0.0），八组 Image_0 分别匹配 bell/sluice/goose/stall/cart/windmill/lantern/mushroom（0.025–0.071）。wood 与羊 plaque mad128=18.089 为木纹表面接近，score 对羊 0.9891、对 wood.png 0.0，确认为场景源。无 sheep-source/shared-source/unknown。28 材质来源链（参数→槽→Texture→Image→节点→源）与 UV 范围在 `evidence/export/CLOSE006-SOURCE-PROVENANCE.md/.json`；无纹理材质注明参数+构建脚本依据。

## 负面测试与门禁
`src/test_provenance_transforms.py` 38/38：羊图重编码/裁剪/颜色变换注入隔离副本均检出 exit1，props 图注入 exit0 不误判，未知噪声图 unknown exit1 失败关闭，原最终 GLB 哈希未变。门禁更新为带全部场景源的分类检查（11 图 scene-source、无 unknown）+变换测试实跑；原始日志 evidence/export/close006-provenance-audit.log、provenance-transform-tests.log。

## 状态
E2 待 ChatGPT 独立复审，不自宣通过；E3/E4/E5 UNVERIFIED。复审通过后交用户 Creator E3，E4 独立，E5 用户判断，正式集成另行授权。残余：before 2/3 待裁决、dedup 非确定、NORMAL 反向非零（均维持既有申报）。
