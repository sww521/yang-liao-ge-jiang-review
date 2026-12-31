# Creator E3 包恢复说明（七分片完整恢复）

本包由七个分片组成，缺一不可：

- e3-close-003.zip.part-00
- e3-close-003.zip.part-01
- e3-close-003.zip.part-02
- e3-close-003.zip.part-03
- e3-close-003.zip.part-04
- e3-close-003.zip.part-05
- e3-close-003.zip.part-06

第一步，在分片所在文件夹打开命令提示符，按顺序合并全部七个分片：

copy /b e3-close-003.zip.part-00+e3-close-003.zip.part-01+e3-close-003.zip.part-02+e3-close-003.zip.part-03+e3-close-003.zip.part-04+e3-close-003.zip.part-05+e3-close-003.zip.part-06 e3-close-003.zip

第二步，核验完整包 SHA256，必须与下面完全一致：

478138e18596a200b0a32d3e4cfc0256dc81671173d9bdbda3e4feebed3620b9

PowerShell 校验命令：Get-FileHash .\e3-close-003.zip -Algorithm SHA256

核验失败立即停止，不得继续使用不完整工程。

第三步，解压 e3-close-003.zip 到独立工作目录。

第四步，核验解压目录中的 MANIFEST.json 与 SHA256SUMS.txt。

第五步，用 Cocos Creator 3.8.6 的 Dashboard 打开解压后的 creator/ 工程目录，等待资源导入完成。

第六步，执行 E3：场景 creator/assets/scene/scene-a8-opt.glb，主角羊 creator/assets/sheep/sheep-candidate4-final.glb，脚本 creator/assets/scripts/SceneTour.ts 挂载到主相机，连续运行巡游 60 秒，保存原始录像、截图、Console 日志与 Profiler 读数回传。
