# Creator E3 包恢复说明（七分片）
分片：e3-close-003.zip.part-00、part-01、part-02、part-03、part-04、part-05、part-06
Windows合并：copy /b e3-close-003.zip.part-00+e3-close-003.zip.part-01+e3-close-003.zip.part-02+e3-close-003.zip.part-03+e3-close-003.zip.part-04+e3-close-003.zip.part-05+e3-close-003.zip.part-06 e3-close-003.zip
合并ZIP SHA256：478138e18596a200b0a32d3e4cfc0256dc81671173d9bdbda3e4feebed3620b9
PowerShell校验：Get-FileHash .\e3-close-003.zip -Algorithm SHA256
解压后核验MANIFEST.json与SHA256SUMS.txt。Creator 3.8.6 Dashboard打开解压后 creator/ 目录。场景 creator/assets/scene/scene-a8-opt.glb，羊 creator/assets/sheep/sheep-candidate4-final.glb，脚本 creator/assets/scripts/SceneTour.ts挂主相机。巡游60秒+覆盖木箱桥水闸鹅广场回程，记录FPS最低帧DrawCall加载内存，保存录像截图Console Profiler。
