# C′ E3 亲测指南（零基础，照做即可）

准备：解压测试包到「羊测试」文件夹，得到 YLJ-CPRIME-E3 文件夹（顶层文件夹，勿散开）。

1. 打开 Cocos Creator 3.8.6 → 打开项目 → 选 YLJ-CPRIME-E3 文件夹 → 等导入完成（首次较慢）。
2. 左侧资源面板 assets/scenes → 双击 MotionFixture.scene 打开。
3. 点顶部 ▶ 预览（编辑器预览，不要选浏览器预览）。画面出现胶囊/地面，Console 出现 [E3] STANDBY 即就绪。
   若 Console 红字报错：截图发回，停，不要改代码。
4. 点一下预览画面（让键盘生效，英文输入法）→ 按 D 键：手动队列120轮自动跑，约几分钟。
   Console 滚动 [E3] STEP 行属正常，不要按其他键。看到 [E3] E3-DONE + EXPORT 即完成。
5. Console 全选复制 → 粘贴到记事本 → 另存为 E3-manual.txt（桌面）。
6. 停预览 → 重新点 ▶ 预览 → 点画面 → 按 F 键：自动模拟队列120轮，同样等 E3-DONE。
7. Console 全选另存 E3-auto.txt。两个 txt 发回阿九。
异常：卡住超5分钟/红字/NaN → 截图+按 X 中止+按 B 导出，Console另存发回，不要重跑、不要清缓存。
注意：不要按 Enter/L/H/O 等旧夹具按键（那是旧队列）；本轮只用 D/F/B/X。
