# V0 Windows 核验操作指南（2026-12-10，待 ChatGPT 审核）

[待验证事项] 本指南待 ChatGPT 审核通过后方可执行；审核前请勿操作。本指南只做核验，不改任何文件、不做 Bug1/Bug2 测试、不接入模型、不改物理与碰撞。

依据：V0 报告（提交 `903b7179`）与补充说明（提交 `bd01ab2f`），结论未改动；本指南只是把已审核的结论变成可照着做的步骤。

## 0. 总览：要确认什么

| # | 确认项 | 怎么确认 | 通过标准 |
|---|---|---|---|
| 1 | 三份文件与已审核版本一致 | PowerShell 三条 SHA 命令（§2） | 三个哈希值与 Linux 值一致（字母大小写不算差别） |
| 2 | 真实第一关运行 V2 | Cocos 预览画面（§4） | 画面出现 V2 特征：两处木箱 + 石柱、三处弹簧、四处浮岛、薄平台、旗很远 |
| 3 | LevelRoot 世界变换恒等 | Inspector + 层级管理器（§5） | 世界位置 (0,0,0)、世界旋转 (0,0,0)、世界缩放 (1,1,1)，父链无额外变换 |
| 4 | 三项精确坐标门槛成立 | 证明链（§6）：上面 1+2+3 全过 | 由源码 + 转换链证明，不由画面证明 |

停止规则：任一项失败或无法确认，立即停止，不要继续做后面的步骤（见 §7）。

## 1. 操作前准备

- 电脑：Windows，已装 Cocos Creator 3.8.6；测试工程已同步到本机。
- 测试工程文件夹：`D:\桌面文件\yang-liao-ge-jiang-v2-sheep-test-v1.1.4\yang-liao-ge-jiang-v2-sheep-test`。如果同步后文件夹名变了，下面命令只改文件夹名那一段，文件后面的部分不动。
- 正式工程不要打开：`D:\桌面文件\yang-liao-ge-jiang` 与 `D:\桌面文件\yang-liao-ge-jiang-v2` 都不要碰。
- 全程只看不动手改：不要改代码、场景、数字，不要点保存；如果弹出保存提示，点取消，停下告诉我。
- 每一步的结果按 §7 的清单记下来发回给我。

## 2. 三份文件 SHA 核验（PowerShell）

1. 按 Win+R，输入 `powershell`，按回车，打开 PowerShell 窗口。
2. 逐条复制下面三条命令，每粘贴一条按一次回车，等它出结果再粘贴下一条。
3. 每条命令会输出一长串字母和数字（Hash）。把每一行的结果和下面给出的 Linux 值逐字比对。字母大小写不同不算差别，只看字母和数字本身是否一样。

```powershell
Get-FileHash -Algorithm SHA256 'D:\桌面文件\yang-liao-ge-jiang-v2-sheep-test-v1.1.4\yang-liao-ge-jiang-v2-sheep-test\assets\scripts\game\GameFlow.ts'
```
应得：`686debb31d06b7bf7c09fa6626b2aee7919b9cd12bf618d9ce8bca1d9a1cb40c`

```powershell
Get-FileHash -Algorithm SHA256 'D:\桌面文件\yang-liao-ge-jiang-v2-sheep-test-v1.1.4\yang-liao-ge-jiang-v2-sheep-test\assets\scripts\core\first-level.ts'
```
应得：`9a32ee32d1105fc5f6c66d00d7601add7f4500e883ab3c2bdbfdeb2b1ee9ce89`

```powershell
Get-FileHash -Algorithm SHA256 'D:\桌面文件\yang-liao-ge-jiang-v2-sheep-test-v1.1.4\yang-liao-ge-jiang-v2-sheep-test\assets\scripts\components\LevelView.ts'
```
应得：`24eafe86afca3ec8f5e28ca263b8f2e5e0822ac32807537790cdb084e115a3ae`

- 三个都一致 → 通过，做 §4。
- 某个不一致 → 先做 §3（只对不一致的那个文件做），不要直接判失败。
- 命令报错、提示找不到文件 → 无法确认，停止（见 §7）；先检查文件夹名是否和 §1 写的一样（只改文件夹名那一段）。

## 3. 必要时的字节级行尾归一化（只在 §2 不一致时做）

- 什么时候做：只有 §2 里某个文件的哈希不一致时，才对那个文件做这一步；一致的文件不用做。
- 怎么做：把下面对应文件的命令整条复制到 PowerShell，按回车，把输出的哈希值再和 §2 的 Linux 值比对。
- 为什么用这个方法：它直接读文件字节，只换行尾，不经过文本解码，不会因为中文字符算错哈希。不要用网上搜到的 Get-Content 方法，那个方法在 Windows PowerShell 5.1 下会算错。

GameFlow.ts：
```powershell
$f = 'D:\桌面文件\yang-liao-ge-jiang-v2-sheep-test-v1.1.4\yang-liao-ge-jiang-v2-sheep-test\assets\scripts\game\GameFlow.ts'; $b = [System.IO.File]::ReadAllBytes($f); $o = New-Object byte[] $b.Length; $j = 0; for ($i = 0; $i -lt $b.Length; $i++) { if ($b[$i] -eq 13 -and ($i + 1) -lt $b.Length -and $b[$i+1] -eq 10) { continue } $o[$j] = $b[$i]; $j++ }; (Get-FileHash -InputStream ([System.IO.MemoryStream]::new($o, 0, $j)) -Algorithm SHA256).Hash
```

first-level.ts：
```powershell
$f = 'D:\桌面文件\yang-liao-ge-jiang-v2-sheep-test-v1.1.4\yang-liao-ge-jiang-v2-sheep-test\assets\scripts\core\first-level.ts'; $b = [System.IO.File]::ReadAllBytes($f); $o = New-Object byte[] $b.Length; $j = 0; for ($i = 0; $i -lt $b.Length; $i++) { if ($b[$i] -eq 13 -and ($i + 1) -lt $b.Length -and $b[$i+1] -eq 10) { continue } $o[$j] = $b[$i]; $j++ }; (Get-FileHash -InputStream ([System.IO.MemoryStream]::new($o, 0, $j)) -Algorithm SHA256).Hash
```

LevelView.ts：
```powershell
$f = 'D:\桌面文件\yang-liao-ge-jiang-v2-sheep-test-v1.1.4\yang-liao-ge-jiang-v2-sheep-test\assets\scripts\components\LevelView.ts'; $b = [System.IO.File]::ReadAllBytes($f); $o = New-Object byte[] $b.Length; $j = 0; for ($i = 0; $i -lt $b.Length; $i++) { if ($b[$i] -eq 13 -and ($i + 1) -lt $b.Length -and $b[$i+1] -eq 10) { continue } $o[$j] = $b[$i]; $j++ }; (Get-FileHash -InputStream ([System.IO.MemoryStream]::new($o, 0, $j)) -Algorithm SHA256).Hash
```

- 归一化后一致 → 内容相同，只是行尾不同（Windows CRLF 与 Linux LF 之别），算通过，做 §4。
- 归一化后仍不一致 → 代码真的不同，失败，停止（见 §7）。

## 4. Cocos 真实第一关场景检查（只看不动手改，共 5 步）

1. 打开 Cocos Creator，打开测试工程（不是正式工程），双击打开场景 `level1-first-stubborn`。
2. 点运行预览（播放按钮），等画面出来。
3. 看出生点右侧：V2 应有两处木箱与一处石柱；V1 只有一处木箱，无石柱。
4. 向右拖动画面看中段：V2 应出现三处红色弹簧与四处浮岛，右上方有一处明显抬高的薄平台；V1 只有一处弹簧、没有任何浮岛、地面一平到底。
5. 记录三项结果：第一处弹簧是否在画面中段（V2 约 1480 处，V1 在 600 处）；薄平台是否在右上方且明显高于地面；终点旗是否在很远处（V2 旗在 3760，须拖很久才到；V1 旗在 830，很快就到）。

- 看到 V2 特征（三处弹簧、四处浮岛、薄平台、旗很远）→ 定性确认 V2 已加载，通过本节，做 §5。
- 看到 V1 特征（一处弹簧、无浮岛、旗很近）→ 真实第一关仍在运行 V1，失败，立即停止（见 §7）。
- 预览空白、黑屏、报错、画面出不来 → 无法确认，立即停止（见 §7）。说明：画面能正常出现，本身就说明场景挂载正常（关卡内容只能由 GameBootstrap 挂载后加载出来）；画面出不来，不要自己修，记下来发回。
- 画面只能定性确认 V2 已加载，不能证明 1480、1740–1980、220 这三个精确数字；精确坐标靠 §6 的证明链。

## 5. LevelRoot 世界变换检查（只看不动手改）

1. 在 Cocos Creator 左侧层级管理器（Hierarchy）里找到 LevelRoot，点一下选中它。
2. 看右侧属性检查器（Inspector）里的 Transform，找到位置、旋转、缩放三行，只看不改：
   - 位置 Position：应为 0, 0, 0
   - 旋转 Rotation：应为 0, 0, 0
   - 缩放 Scale：应为 1, 1, 1
3. 看 LevelRoot 在层级管理器里的位置（判断父链）。检查器里看到的数字是 LevelRoot 相对于它父节点的数字，不是它在整个世界里的数字；只有父节点们也都是 0,0,0 / 0,0,0 / 1,1,1，世界变换才等于这些数字。
   - 情况一：LevelRoot 直接在最顶层，上面没有父节点 → 只要第 2 步三行数字全对，世界变换就是恒等，通过。
   - 情况二：LevelRoot 上面有父节点 → 把父节点、祖父节点一直往上逐个点开，每个节点都在检查器里核对同样的三行数字（位置 0,0,0、旋转 0,0,0、缩放 1,1,1）；全部都对才通过。
4. 结果：
   - 三行数字全对且父链全对 → 通过。
   - 任何一个数字不对 → 失败，停止（见 §7）。
   - 找不到 LevelRoot、找不到 Transform 三行、父链看不懂 → 无法确认，停止（见 §7），不要猜。

## 6. 三项坐标门槛判定表

| 门槛 | 成立条件（缺一不可） | 画面能不能证明 |
|---|---|---|
| 第一处弹簧 (1480,40) | ① 三份 SHA 一致（§2，或归一化后一致 §3）；② LevelRoot 世界变换恒等（§5）；③ 预览定性确认 V2 已加载（§4） | 不能。1480、40 这两个数字来自源码 + 转换链，不来自目测 |
| 薄平台 x=1740–1980 | 同上三条 | 不能 |
| 薄平台顶面 y=220 | 同上三条 | 不能 |

三项门槛共用同一条证明链：三份文件一致 → 源码坐标可信；LevelView 转换链 1:1（已审核的结论，补充说明 §2）→ 源码坐标 = 运行坐标，Windows 侧靠 LevelView.ts SHA 一致来引用它，不需要再核对代码；LevelRoot 世界变换恒等 → 转换链在 Windows 侧成立；预览画面只负责定性确认 V2 已加载。

## 7. 三种结果处理

- 全部通过：§2（三份 SHA 一致或归一化后一致）+ §4（画面 V2 特征）+ §5（LevelRoot 世界变换恒等）全部通过 → V0 门控成立，三项精确坐标门槛成立。把下面清单的结果发回，等下一步安排。本指南到此结束，不包含 Bug1/Bug2 真机验证。
- 任一项失败：立即停止，不要继续做后面的步骤；不要按 V2 坐标开展任何验证；Bug1、Bug2 只保留为代码模拟诊断，不得声称已经完成真实复现。把失败项和看到的现象发回。
- 任一项无法确认：立即停止，标记无法确认；把看到的现象原样发回（文字 + 截图），不要猜、不要自行判断通过。

发回清单（复制填写）：

- 三个哈希值（GameFlow / first-level / LevelView）：一致 / 不一致 / 报错——
- 归一化（只在不一致时做）：做过 / 没做；结果——
- 预览画面：V2 特征 / V1 特征 / 空白或报错——
- LevelRoot 三行数字：位置——；旋转——；缩放——
- LevelRoot 父链：无父节点 / 有父节点（各节点数字是否全对）/ 看不懂——
- 总结果：通过 / 失败（哪一项）/ 无法确认（哪一项）——
