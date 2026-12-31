# Creator E3 包恢复说明
第一步恢复完整ZIP：按 part-00 到 part-05 顺序合并为 e3-close-003.zip（Windows: copy /b part-00+part-01+part-02+part-03+part-04+part-05 e3-close-003.zip）。
第二步核验ZIP SHA256（见仓库提交说明与FINAL-REPORT附带值）。
第三步解压。第四步核验MANIFEST.json与SHA256SUMS.txt。
第五步打开解压后 creator/ 工程（Cocos Creator 3.8.6 Dashboard 打开该目录）。
第六步执行E3：场景 creator/assets/scene/scene-a8-opt.glb，羊 creator/assets/sheep/sheep-candidate4-final.glb，脚本 creator/assets/scripts/SceneTour.ts 挂主相机，运行巡游60秒+录像截图Console Profiler回传。
