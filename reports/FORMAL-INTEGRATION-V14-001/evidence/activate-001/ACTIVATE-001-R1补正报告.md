# ACTIVATE-001-R1补正报告
根因：MERGE-001包内9个中文文件名原始字节为UTF-8但未置UTF-8标志，ACTIVATE-001重打包时按乱码字符串以UTF-8写入，导致乱码固化。R1以MERGE-001为唯一来源，恢复原始UTF-8路径并置标志，只改外层目录名。
新ZIP 1311387字节 SHA256 b51763be2be96b5e6eccb4a4699ef1683519bf8e461f062288359b818819c6f4，185文件，相对路径与逐文件SHA256与MERGE-001完全一致，中文可正确解码无乱码，生产代码/场景/Prefab/配置/美术零修改，冻结规则不变。
747处置口径：747个原始路径未保留，其中9个有归档副本（archive/extensions），738个library/temp未进入新包，2个被替换旧版本由完整备份保留（备份10034302字节SHA b20a783aa69e7697a99e74a194bfb1ef18628f00049e52d3f91a60ea2dfa762f，恢复演练880一致）。
E2/R3证据来源：独立运行记录存在。2026-12-28 22:06:40 +08:00 node restart-implement-e2-test.mjs 输出TOTAL 73/73退出码0，日志regression-e2-73.log；22:06:40 node restart-r3-e2-test.mjs 输出R3-E2 66/66退出码0，日志regression-r3-66.log；提交基线8519023f至2a67ebde。非历史复用冒充。E3/E4/真机复用同内容证据不重做。
检察官：逐文件比较、编码标志、哈希、处置口径、证据来源、冻结均核；门禁脚本exit0见下。未切换Windows目录、未发布。
