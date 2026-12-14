# 源码与ZIP一致性
- ZIP 44147字节 SHA256 fad08aadc539896fa2a0a22cc33a9e2e5cd6e526d297e49b178b6c68b21e0cdc
- 解压sha256sum -c 14文件全OK（ZIP内共15文件含SHA256SUMS.txt）；与Review目录diff仅本说明及历史证据日志/分析（不在ZIP内，预期）。
- 本轮：日志导出改进（唯一runId、RUN-BEGIN/END、结束仅精简summary、单次文件creator-run-<runId>.log）；玩法/物理/限位参数（CLAMP_GAP=0.02、内部目标0.015）/判定未改，C01仍UNVERIFIED，C07最高DATA-ONLY。五次实测证据与判定不变，未重跑；新导出格式待下次实测验证。
