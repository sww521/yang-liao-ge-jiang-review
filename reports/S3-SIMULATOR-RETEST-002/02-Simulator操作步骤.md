PREFLIGHT-002现行版本：本轮只用ylj-formal-stage1-logfix004.zip 3567字节 SHA-256 972bcbdbdeada2f592326eb89e3655b091ebcca6d369d59b6cca286824a59360，探针1305字节2986c4e354068ec85aa342fe1054e74fddcc7cf1eefa557887a6a77fbb067b88。下文4257字节旧包为历史版本，不得用于本轮实测。
# 02 Simulator操作步骤（唯一六步流程）
第一步创建证据目录：启动Creator/Dashboard/Simulator前建E3-YYYYMMDD-HHMMSS目录、生成runId、建run-id.txt填运行前信息、开始连续录屏，首画面拍目录名与Windows任务栏时钟。
第二步版本取证：Dashboard已安装版本列表截图显示3.8.6、Creator关于页完整版本号截图。
第三步导入工程：核对ZIP reports/S3-FORMAL-INTEGRATION-001/package/ylj-formal-stage1.zip 4257字节SHA-256 1db8f2b518bc27fbff2560910eaf0e6f7a3f580bcc2ea9cbcbde9ab7982db922，解压导入Creator 3.8.6，等待完成无致命错误，保存导入完成截图。
第四步场景组件：创建Stage1Scene、ProbeRoot，挂载Stage1Probe，Inspector挂载截图，保存场景。
第五步启动Simulator：选Simulator（不得Browser/DevTools替代），录屏中清空Creator Console，启动Simulator，连续录制下落接触稳定，记录接触时刻，展开折叠复制Console全文，完成E3-01至06核验。
第六步归档：按05-证据归档与哈希清单.md保存原件、生成file-list与sha256、核对数量、整目录打包回传。文件名不加runId前缀。
