# 实机试跑前检查清单

逐项打勾，全部通过才进入操作步骤。任何一项不符，停下拍照
发回，不要自行处理。**本清单不授权安装或执行菜单**——安装
v0.1.3 与点击菜单①②③④ 须另行明确授权。

## A. 工程与备份

- [ ] 测试工程文件夹存在：
  `D:\桌面文件\yang-liao-ge-jiang-v2-sheep-test-v1.1.4\yang-liao-ge-jiang-v2-sheep-test`
  （扩展只认这个完整路径，路径不同会被安全门拒绝，这是
  正常保护，不要改文件夹名迁就它。）
- [ ] 完整备份存在：
  `yang-liao-ge-jiang-v2-sheep-test-BACKUP-2026-12-11`，
  打开看一眼里面有 `assets` 文件夹、大小正常。
- [ ] 正式工程 `D:\桌面文件\yang-liao-ge-jiang` 不打开、
  不触碰（本轮与它无关）。

## B. Creator 与工程状态

- [ ] Cocos Creator 版本为 3.8.6（启动界面或“关于”里看）。
- [ ] 打开的是测试工程（标题栏/最近项目路径与上面一致）。
- [ ] Assets 面板里能看到 `assets/resources/level1/ground-v4.glb`；
  不要双击改它、不要右键重新导入。
- [ ] `assets/resources/level1/` 里目前没有 `ground-v4.prefab`
  文件（v0.1.2 试跑失败时未生成；若已存在，停下拍照发回，
  不要删除）。
- [ ] Console 面板可打开（菜单“面板 → 控制台”或底部标签），
  能看到日志输出；试跑前点 Console 的清除按钮清空旧日志。

## C. 扩展包

- [ ] 已下载 v0.1.3 ZIP，大小 22,656 字节
  （右键文件 → 属性看大小；对不上就重新下载，不要用旧包）。
- [ ] 解压后是文件夹 `ylgj-scene-trial`，里面恰好 4 个文件：
  `main.js`、`scene.js`、`package.json`、`layout-trial.json`。
  不要打开编辑任何一个。
- [ ] 知道当前工程里 v0.1.2 扩展的位置（工程 `extensions`
  文件夹下）；本轮准备阶段不卸载、不覆盖它。

## D. 场景

- [ ] 知道专用预览场景名必须是 `level1-assembly-preview`
  （扩展只在这个场景里组装，游戏场景会被拒绝）。
- [ ] 若该场景已存在，打开后 Hierarchy 里没有残留的
  `Level1_Assembly_Preview` 或 `ground-v4` 节点；
  有残留先拍照发回，不要保存。

## E. 记录准备

- [ ] 手机或截图工具就绪：每一步 Console 日志和 Hierarchy
  都要截图（日志是验收证据）。
- [ ] 已打开 `acceptance-report-template.md`，边做边填。
