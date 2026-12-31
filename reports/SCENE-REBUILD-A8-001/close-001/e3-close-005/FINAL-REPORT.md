# YLJ-SCENE-REBUILD-A8-E3-CLOSE-005 最终报告

基线 45e14dbf4b9725810bcb4a37104d6512e7b183d8（施工前核对为远程当前 HEAD）。上一轮设计基线 efc406f7150572d48cd17a6a5826aa60671c9043。只解决复审两个问题：ZIP 负面测试真实性、实际水线外部海岸线连通性。未修改场景模型、美术、桥体几何与参数、正式工程、正式资源；未覆盖旧审计数据。证据等级 E2，Creator E3 仍未验证（UNVERIFIED），不自宣通过，等待 ChatGPT 独立复审与用户裁决。

## 必须明确的数值

- ZIP 缺片测试真实进程退出码：2（独立校验程序数量检查拦截，六个分片喂入）。
- ZIP 错序测试真实进程退出码：3（前两个分片交换顺序，顺序检查拦截）。
- ZIP 正常恢复真实进程退出码：0（七分片齐全顺序正确，合并 51043605 字节，ZIP 成员 70 个完整性通过，SHA256 478138e18596a200b0a32d3e4cfc0256dc81671173d9bdbda3e4feebed3620b9 一致）。
- ZIP 补充内容互换真实进程退出码：5（内容互换、文件名不变，ZIP 完整性 CRC 失败拦截）。
- 外部海岸线连通分量数量：1（743 段、744 顶点、长度 299.29 m 的开链）。
- 内部水域边界数量：3（136 段、108 段、14 段三个闭合环，来自实际连通分量识别，不是端点覆盖次数）。异常分量 0，连通分量总数 4。
- 360 度有效与缺失角度数量：有效单交点 343 度；无交点缺失 17 度（0-10、354-359）；多交点 0 度。
- 新算法 CV：0.239306（均值 38.8290 m、总体标准差 9.2920 m、最小 24.1822 m、最大 58.5958 m；口径为外部开链有效单交点角度统计）。
- 外部闭合状态：UNVERIFIED。外部开链两个端点 (57.60,-6.19) 与 (57.60,11.12) 位于地形网格东边界 x=57.60，直线距离 17.31 m，角度 353.866 度与 10.923 度；水线在地形网格内不闭合，缺失 17 度正是射线穿过该缺口。不得强行认定为闭合外部海岸线，CV 不得读作闭合海岸线 CV。
- Creator E3：仍未验证，UNVERIFIED。

## 问题 A 整改

新增独立程序 src/zip_recovery_check.py 1.0.0，真实接收分片并执行数量、顺序、合并、ZIP 完整性、SHA256 五项检查，退出码 0/2/3/4/5/6。src/zip_negative_tests.py 1.0.0 与更新版 src/negative_tests.py 2.0.0 均在临时副本注入故障、subprocess.run 启动被测程序、只取真实 returncode；旧版手工写 exit_code 的 zip_test 已删除。原始七分片施工前后逐片 SHA256 一致，临时副本全部删除并验证。证据：ZIP-NEGATIVE-TEST-REPORT.md、evidence/zip-negative-tests.json/.log、evidence/negative-tests-full.json/.log。

## 问题 B 整改

更新 src/audit_coastline.py 2.0.0：保留地形三角形与 up=0 平面求交（1001 交线段）；端点以 0.0001 m 容差聚类（容差写入 JSON，聚类最大直径 7.105e-15 m，1e-9 至 0.1 m 九档容差扫描分量数与大小恒为 4 个分量 743/136/108/14）；连通分量分析后按连接关系与空间嵌套分类，外部选择证据（最长、包围盒包围其余质心、其余质心全部嵌套在内、分类闭合段不是水线段）记录在 COASTLINE-COMPONENT-AUDIT.json；内部 3 个闭合环与外部开链分离；360 度射线仅对外部连通分量求交，有效/缺失/多交点分别记录，多交点不取最大半径。严格闭合模式 --strict-closure 真实退出码 3，错误 GLB 哈希真实退出码 2，失败不被成功覆盖。证据：COASTLINE-COMPONENT-AUDIT.md/.json、evidence/coastline-components.log。

## 既有结果保留

- 桥体：桥板 22、桥端 5.8/6.6、sag=0.85、最大净空隙 0.07683181493372526 m、最大坡度 0.2579237336738343，正向复跑不变（evidence/positive-test.log，VERIFY_EXIT=0、BRIDGE_EXIT=0）。
- 资产哈希不变：高质量 GLB 58540b00a08eece25bce2cdd33c09227275449c6ae9acaf374d81aea34c6d4c7；优化 GLB a8335164b2ebc18bccf82416fc9eaaadd32db6a2cf3927e29d579d7f455278f7；Blend 6f344d89d1a8210dd17a430bf22d17de6af1a9f3e07841ab6dd48eb068e2e9dd。
- 历史口径分离：参数化 CV 0.306（PARAMETRIC-COASTLINE-AUDIT.json）与旧每度最大半径 CV 0.240（e3-close-004 旧口径）保留，未覆盖；新算法 CV 0.239306 单独报告，口径不同不得混读。
- 视觉残余原样保留：桥头生根、岸线低面、鹅巢呆板、瀑布硬切。未擅自修模或改场景美术。

## 验收标准逐项

A 缺片真实非零：returncode 2，满足。B 错序真实非零：returncode 3，满足。C 正常恢复 exit 0：满足。D 原始七分片未改变：逐片哈希一致，满足。E 外部识别连通性证据：743 段开链、度直方图 {1:2, 2:742}、遍历完整、嵌套证据入 JSON，满足；闭合本身 UNVERIFIED 如实标注。F 内部与外部分离：内部 3 个实际闭合分量，满足。G 缺失角度如实记录：17 度逐个列明并给出缺口原因，满足。H CV 口径明确可复现：有效单交点 343 度、总体标准差、脚本与命令可复跑，满足。I 参数化与实际水线分离：满足。J 三资产哈希不变：满足。K 桥体冻结参数不变：满足。L 正向 verify exit 0：满足。M 日志命令退出码可追溯：evidence/ 下原始日志与 JSON，满足。

## 检察官十条逐项核对表

1. 逐文件逐行查：新脚本四件逐行自查；旧 zip_test 第 80 行手工 exit_code、旧 audit_coastline 第 30-39 行最大半径与 interior 计数已复现并在新版删除（evidence/reproduction.log、evidence/gate-check.log grep 结果，新代码仅在注释与历史字段提及 farthest/max_radius）。
2. 证据来源：ZIP 判定来自独立进程 returncode（E2）；海岸线来自实际 GLB 三角形求交与图连通性（E2）；Creator E3 无证据标 UNVERIFIED，不跨级。
3. 失败分支追问：数量失败不继续合并、顺序失败不合并、合并 IO 失败 exit 4、ZIP 完整性失败 exit 5、SHA 失败 exit 6；海岸线严格闭合失败 exit 3、GLB 哈希不符 exit 2；每项失败后不执行后续成功判定。
4. 失败不被覆盖：每项用例独立记录 returncode 与 verdict，任一 FAIL 整体 FAIL；首次 /tmp 空间不足正向合并真实 exit 4 已如实记录在 ZIP 报告，改磁盘临时目录重跑才 exit 0，未用后一次成功抹掉前一次失败记录。
5. 失败向上传播：外壳整体退出码随任一用例失败为 1；海岸线闭合 UNVERIFIED 写入 JSON/MD/FINAL，--strict-closure 以 exit 3 向上传播。
6. 异常二次抛错：合并 OSError 记录异常类名与信息后返回 exit 4，不读不可信异常做插值判定；GLB 加载异常返回 exit 2。
7. 测试替身层级：无替身，ZIP 用真实分片副本加真实校验程序进程，海岸线用真实 GLB 网格；证明的是审计程序与数据连通性，不证明 Creator 运行、真机或好玩。
8. 参数裁决依据：分片数 7 与合并 SHA256 来自任务书与 e3-close-003 既有包；端点容差 0.0001 m 为审计参数，九档扫描证明分量结果对容差不敏感；桥体与资产数值来自任务书冻结项并实测复核；无候选值以生产身份启用。
9. 状态完整生命周期：临时副本创建、注入、子进程、删除、删除验证逐项记录；原始分片哈希前后比对；外部开链端点、缺失角度、闭合状态全程一致传递到 JSON、MD、FINAL。
10. 生产测试共用实现：ZIP 校验只有一份实现 src/zip_recovery_check.py，专项外壳与完整负面测试共用它；海岸线审计单脚本自包含 GLB 读取，不依赖旧 audit_bridge。

机器门禁脚本退出码：gate-check.sh GATE_CHECK_EXIT=0（evidence/gate-check.log）；Python 编译 COMPILE_EXIT=0；JSON 校验通过。
Gemini 复审：见 evidence/gemini-review.txt（任务书原文加本报告与关键证据送审，阿九与 Gemini 都认可后才提交）。
机制新增：本轮新增独立校验程序真实退出码口径与连通分量闭合状态传播（--strict-closure），后续同类审计沿用，不再接受外壳自写退出码或最大半径代替连通性。
