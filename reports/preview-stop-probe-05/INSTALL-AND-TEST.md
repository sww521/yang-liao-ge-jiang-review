# 安装、测试、卸载（零基础步骤）

## 安装（二选一，优先 A）

### A. 扩展管理器导入 ZIP（推荐）

1. 打开 Cocos Creator 3.8.6 和 YLJ-006 灰盒工程。
2. 点顶部菜单「扩展」→「扩展管理器」。
3. 点「全局（Global）」分页；如果没有全局分页或导入按钮不可用，改用下面的 B。
4. 点导入按钮（+），在文件选择框里选 `ylj006-preview-stop-probe.zip`，点「打开」。
5. 在列表里找到 `ylj006-preview-stop-probe`，点右侧「启用」。
6. 看 Creator 控制台（Console）应出现一行 `[YLJ006-PROBE] probe:load ...`。
   没出现就先停下，把扩展管理器截图和 Console 截图发回来，不要继续测。

日志位置（A）：`C:\Users\你的用户名\.CocosCreator\extensions\ylj006-preview-stop-probe\logs\probe-log.jsonl`
（Creator 3.8.6 若使用版本目录，则在 `.CocosCreator\builtin-extensions\3.8.6\ylj006-preview-stop-probe\logs\` 下；
找不到时在扩展管理器里点该扩展的打开文件夹图标，从打开的文件夹进 `logs`。）

### B. 开发（Develop）分页临时导入文件夹

1. 把 ZIP 解压到桌面，得到 `ylj006-preview-stop-probe` 文件夹（里面直接是 package.json）。
2. Creator 顶部菜单「扩展」→「扩展管理器」→「开发（Develop）」分页。
3. 点导入按钮，选桌面上的 `ylj006-preview-stop-probe` 文件夹。
4. 启用后看 Console 出现 `[YLJ006-PROBE] probe:load ...`。
5. 注意：临时导入下次打开工程要重新导入；日志在桌面该文件夹的 `logs\probe-log.jsonl`。

不要把扩展放进游戏工程的 `assets` 目录。测试期间不要运行其他会广播
`scene:preview-stop` 的第三方扩展或工具。

## 测试矩阵（每项至少重复两次，逐项记下开始时间）

| 编号 | 操作 | 目的 |
|---|---|---|
| T1 | 启动预览，再点工具栏停止 | 验证正常停止 |
| T2 | 启动预览，暂停，再点停止 | 验证暂停后停止 |
| T3 | 启动预览，停止，再重新启动 | 验证重复启停 |
| T4 | 不启动预览，切换场景 | 排除普通场景切换误报 |
| T5 | 不启动预览，关闭场景 | 排除普通场景关闭误报 |
| T6 | 不启动预览，保存场景 | 排除普通保存误报 |
| T7 | 启动预览，正常关闭 Creator | 观察退出时消息（放最后做） |

每做完一项，在纸上或手机备忘录记：编号 + 第几次 + 几点几分做的。
全部做完后，把 `logs\probe-log.jsonl` 整个文件和你的时间记录一起发回来。

## 卸载

1. 「扩展」→「扩展管理器」，找到 `ylj006-preview-stop-probe`，先点「禁用」。
2. 点卸载/删除按钮；或关闭 Creator 后手动删除扩展文件夹
   （A 在 `.CocosCreator\extensions\` 或 `builtin-extensions\3.8.6\` 下，
   B 直接删桌面文件夹）。
3. 卸载前先把 `logs\probe-log.jsonl` 复制出来留档，删文件夹会连日志一起删。
