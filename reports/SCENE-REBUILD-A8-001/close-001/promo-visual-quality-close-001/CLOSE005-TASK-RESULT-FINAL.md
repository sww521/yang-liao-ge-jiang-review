# YLJ-A8-PROMO-VISUAL-QUALITY-EVIDENCE-CLOSE-005 任务结果

基线 HEAD `88273ee1022b81a4b65be3ccf919ebd0848b0178`；CLOSE-004 包提交 `965d22255d1563b552c9b6f8f886a64cb18db540`。证据补正，未改正式工程/拓扑/路线/机关/水位因果/玩法/相机/正式主角羊，未覆盖 CLOSE-003/004 原始证据。最终 GLB 与 Creator ZIP 字节、SHA256 不变（GLB 6231684 字节 `7067bb3cbda3b2826da40382bc887688ac5b602d98a1020801bd7a17fe043608`；ZIP 13335271 字节 `1f92221e8adece9575a4802b8aac14e456eefe1fd6ae3e8b9601bc9ad71c8208`），无无意义重导/重打包。最终 HEAD 以提交回执与 CURRENT-STATUS 同步条目为准。

## 问题1 羊材质/贴图内容级溯源：已证明不存在
脚本 `src/audit_sheep_provenance.py` 独立解析羊源与最终 GLB：图片原始哈希+像素哈希+128 缩略图内容距离 mad128（阈值12），材质参数指纹（去名、纹理引用换图片哈希），完整材质→纹理→图片→节点引用链。羊 3 图在最终 GLB 均不存在（最近 mad128 51.191/77.581/18.089）；28 材质指纹无一命中；通用 Material_0/Image_0 八组逐张判定为 props 场景资源（mad128 35.8–77.6）；无共享、无来源不明项。阳性对照 before GLB 检出 3 图（mad128 0.127/0.521/0.146）+redcord 指纹，exit1；最终 exit0。证据 `evidence/export/sheep-material-texture-provenance.{json,md}`、`sheep-provenance-audit.log`；门禁新增两项真实检查。

## 问题2 几何一致性哈希：已修正并证明
旧算法九坐标平坦排序，XYZ 调换漏检（测试先红 6/7 exit1）。新算法：三完整 XYZ 元组内排序→全部三角形排序→SHA256（含三角形数）。`src/test_geometry_hash.py` 7/7：顶点分裂不变、坐标改/XYZ调换/组合改/增删三角形必变、仅顺序不变。用新算法重跑修复阶段（dedup→repair）：非流形 78→0，逐 primitive 几何哈希修复前后相等，新增属性逐字复制校验全 true。日志 `evidence/topology/geometry-hash-close005.log`。未改最终场景几何。

## 问题3 before 数值差异：无法复现，如实保留待裁决
仓库内 audit-before.log（Blob 4afb7b22，CLOSE-003/004 同版）为 trees=1/rocks=0；同一 before GLB（fc25d5f0）索引/坐标焊接多精度/重复面各口径复算均为 1/0；仓库文本无 2/3 记录。原任务书 2/3 来源无法恢复，标记无法复现、未验证，不改写原任务书、不凑数。详见 `evidence/topology/BEFORE-COUNT-RECONCILIATION.md` 与原始日志。请 ChatGPT/用户裁决是否以 1/0 关闭。

## 问题4 预检留痕：已对账
`CLOSE005-PREFLIGHT-RECONCILIATION.md`：CLOSE-004 前 01–10 正文未读如实登记不补写；CLOSE-005 施工前按基线取回 00–10 并逐文件核 Blob SHA、读取结构与冻结标注；技能清单当前版 a64f5818 与选择/未用原因、16 项取舍齐全。

## 门禁与回归
门禁新增 sheep_provenance_final_clean / sheep_provenance_before_detected / geometry_hash_tests_pass 及 CLOSE-005 必需文件；CLOSE-004 十项负测与 ZIP 全量哈希未重做、保持不变（全量回归结果见 evidence/logs/gate-check.log）。

## 状态分级
E2 待 ChatGPT 独立复审，不自宣通过；E3/E4/E5 UNVERIFIED。复审通过后交用户 Windows Creator 3.8.6 E3，E4 独立，E5 用户判断，正式集成另行授权。

## 检察官十条
①逐文件自查：新脚本/文档/门禁逐项核；②证据来源：内容哈希与原始日志，不以名称冒充内容；③失败分支：阳性对照 exit1、红测试 exit1 均真实；④失败不被成功覆盖：问题3 未验证明确保留；⑤状态传播：未验证项进报告/CURRENT-STATUS；⑥异常处理：解析失败 exit 非零；⑦测试层级：真实 GLB 本体与真实修复阶段；⑧参数依据：mad128 阈值12 由阳性对照 0.1–0.5 与阴性 18–78 间隔支撑；⑨状态生命周期：最终资产未变、旧证据未覆盖；⑩生产/测试同实现：门禁直接运行交付脚本。
