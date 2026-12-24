# 10 PREFLIGHT-003 真实变更对照

- 基线 HEAD：`cb2abd4782a70974a66e0a180b12b266b26e66d3`（工作台台账 511）。修改前原文均取自该基线文件，修改后原文均取自本轮最终文件，审查人可按完整路径和原文直接核对。
- M1（测试包版本统一）已通过并冻结，本轮未重开、未更换测试包；下文只记录其历史结论，不包装成本轮新增修改。当前唯一执行包仍为 FIX-004，3567 字节，SHA-256 `972bcbdbdeada2f592326eb89e3655b091ebcca6d369d59b6cca286824a59360`。

## M2 恢复 E3-04 四个独立验证子项（01 号文件）

- 原问题：01 号只有一张七行压缩表，E3-04 被写成单一"碰撞回调"，四个子项丢失；E3-05、E3-06 定义与原矩阵不符（原矩阵 E3-05 为下落/穿透/静止独立判定，E3-06 为顺序证明）。
- 原文件完整路径：`reports/S3-SIMULATOR-FINAL-RETEST-PREFLIGHT-001/01-当前证据状态与剩余缺口.md`
- 原文件标题或表格位置：文件唯一表格 E3-04、E3-05、E3-06 三行。
- 修改前真实原文：
  > |E3-04|碰撞回调|COLLISION-ENTER|稳定复现|UNVERIFIED|
  > |E3-05|箱体下落接触|无完整证明|运动接触过程|UNVERIFIED|
  > |E3-06|接触后表现|无完整证明|穿透抖动稳定|UNVERIFIED|
- 修改后真实原文：
  > ## E3-04 碰撞链四子项（分别判定，缺一不可，总项仍 UNVERIFIED）
  >
  > E3-04 总状态：**UNVERIFIED**。下面四个子项各自独立审查，任何一个子项的证据不能替代另一个子项；源码结构证据不能写成运行时接触证据；V8 Console 历史证据不能写成本轮 E3 通过。
  >
  > ### E3-04-1 Ground 静态碰撞体
  > ### E3-04-2 Box 动态刚体
  > ### E3-04-3 实际下落接触
  > ### E3-04-4 碰撞回调日志
  >
  > ## E3-05 下落、穿透与稳定静止的独立判定
  > ## E3-06 同次运行顺序证明
- 修改文件完整路径：`reports/S3-SIMULATOR-FINAL-RETEST-PREFLIGHT-001/01-当前证据状态与剩余缺口.md`（同文件重写）
- 修改方式：整文件重写。E3-01 至 E3-07 七项总状态保留全部 UNVERIFIED；E3-04 下单列四个子项，每子项分别写已有前置证据、证据类型、本轮待验证内容、当前状态；E3-03 保持初始化异常检查并明说不得改回箱体下落测试；E3-05、E3-06 恢复原矩阵定义。
- 核验动作：逐项对照原矩阵 `reports/S3-SIMULATOR-RETEST-002/01-复测目标与验收矩阵.md` 的 E3-01 至 E3-07 验证目标；检查四子项标题与四字段是否齐全；检查全文无 PASS 自宣。
- 核验结果：七项定义与原矩阵一致，四子项可独立审查，总项仍 UNVERIFIED。
- 尚未解决的问题：本轮同次证据未取得，四子项与七项总状态仍全部 UNVERIFIED，待实测与独立复审。

## M3 完整重建 05 号异常表

- 原问题：05 号只有八行压缩表，缺原矩阵与原故障排查中的多数异常，且每项缺识别方法、是否允许继续等字段；四种接触情形未严格区分。
- 原文件完整路径：`reports/S3-SIMULATOR-FINAL-RETEST-PREFLIGHT-001/05-异常分类与停止条件.md`
- 原文件标题或表格位置：文件唯一表格，表头与八行异常。
- 修改前真实原文：
  > |异常|判定|动作|保存|停止|
  > |黑屏无场景|BLOCKED|停止|截图日志|当前步|
  > |有画面无法确认接触|UNVERIFIED|保存停判定|录屏|本项|
  > |持续明显抖动|FAIL|停止|录屏日志|测试|
  > |确认接触无回调|FAIL|停止|现场证据|测试|
  > |有回调无接触画面|UNVERIFIED|保存日志|Console|本项|
  > |物理初始化失败|FAIL|停止|日志|后续|
  > |穿透|FAIL|停止|录屏|测试|
  > |不下落|FAIL|停止|录屏日志|测试|
- 修改后真实原文：
  > - 四种接触相关情形必须严格区分：A-21 黑屏无相机无法观察（BLOCKED）；A-22 有画面但无法确认接触（UNVERIFIED）；A-23 已确认接触但无回调（FAIL）；A-24 有回调但接触画面证据不足（UNVERIFIED）。
  >
  > | A-15 | init=false 或 world=false（物理初始化失败） | 九字段中 init 或 world 为 false | FAIL | 明确记物理初始化 FAIL，不得记 BLOCKED | V8 Console 全文、分类说明 | 步骤 12 | 否，停判定 |
- 修改文件完整路径：`reports/S3-SIMULATOR-FINAL-RETEST-PREFLIGHT-001/05-异常分类与停止条件.md`（同文件重写）
- 修改方式：整文件重建为 A-01 至 A-37 共 37 项，分环境导入、初始化日志、接触回调、归档四组；每项写具体异常现象、识别方法、判定、立即动作、保存证据、停止位置、是否允许继续；文件末尾附原矩阵与原故障排查逐项覆盖核对；声明本表为唯一异常判定来源。
- 核验动作：把原矩阵每项 FAIL/BLOCKED/UNVERIFIED 与原故障排查十一条逐条映射到 A 编号，核对无遗漏；检查其他文件异常判定均引用 A 编号、无不同判定。
- 核验结果：原矩阵及原故障排查异常逐项均能在 05 号找到对应条目，判定与原矩阵一致，未降低标准。
- 尚未解决的问题：异常表本身未经实测触发验证；实测中若出现表外异常，按停止条件保存现场交复审裁决，不自行定判定。

## M4 重写 03 号 14 步实测操作手册

- 原问题：14 步是同一模板复制，每步只有标题式动作，操作位置一律写"Creator对应面板/顶部工具栏"，完成标志一律写"画面/文件可见"，且步骤 5、6 写成打开/查找已存在的场景与节点，与 ZIP 无场景文件的事实冲突，用户无法照着执行。
- 原文件完整路径：`reports/S3-SIMULATOR-FINAL-RETEST-PREFLIGHT-001/03-一次性连续实测操作手册.md`
- 原文件标题或表格位置：步骤 5、步骤 6 及全部步骤的字段行。
- 修改前真实原文：
  > ## 步骤5 资源管理器打开Stage1Scene
  > - 操作位置：Creator对应面板/顶部工具栏
  > - 具体动作：资源管理器打开Stage1Scene
  > - 预期结果：与步骤描述一致
  > - 完成标志：画面/文件可见
  >
  > ## 步骤6 层级找ProbeRoot
  > - 操作位置：Creator对应面板/顶部工具栏
  > - 具体动作：层级找ProbeRoot
- 修改后真实原文：
  > ## 步骤 5 创建并保存 Stage1Scene
  >
  > - **本步目的**：ZIP 里没有场景文件，必须新建场景；这一步把场景建好并保存。
  > - **操作位置**：Creator 资源管理器 + 层级管理器。
  > - **具体动作**：
  >   1. 在资源管理器里右键点击 `assets` 文件夹 → 创建 → Scene（菜单里也可能显示为「场景文件」）。新建的场景文件名称处于编辑状态，输入 `Stage1Scene` 按回车。
  >
  > ## 步骤 6 在层级管理器创建 ProbeRoot 节点
  >
  > - **本步目的**：新建探针组件要挂的空节点。ZIP 里没有预置节点，这一步必须亲手建。
- 修改文件完整路径：`reports/S3-SIMULATOR-FINAL-RETEST-PREFLIGHT-001/03-一次性连续实测操作手册.md`（同文件重写）
- 修改方式：整文件重写。14 步按任务书逐项落实：隔离目录、ZIP 哈希核对、解压与 Dashboard 导入内层文件夹、导入完成判断、新建并保存场景、新建 ProbeRoot、Inspector 挂载、runId 与证据目录、清空 Console 开始录屏、选模拟器启动、V8 调试器连接与放行（端口以本轮日志为准）、九字段与回调行核对、下落接触静止 10 秒观察、保存与归档。每步含八个字段：本步目的、操作位置、具体动作、正常预期结果、明确完成标志、必须保存的证据及文件名、异常处理、停止条件。界面名称依据 Cocos Creator 3.8 官方手册与用户电脑实际运行记录，未编造菜单；完成标志全部为可核对的具体状态，不再使用"画面/文件可见""与步骤描述一致"。
- 核验动作：逐步骤检查八字段齐全；检查步骤顺序与任务书 14 项一一对应；检查证据文件名与 06 号必需文件清单、07 号清单一致；全文检索旧模板词。
- 核验结果：14 步八字段齐全，创建/查找冲突已消除，证据文件名与 06、07 一致，旧模板词已清除。
- 尚未解决的问题：手册未经用户照此完整执行一遍；界面文字若与用户电脑实际显示有出入，按停止条件截图停下。箱体同色导致接触可能仍无法确认，已在步骤 13 与 A-22 如实处理。

## M5 补齐 06 号 PowerShell 归档闭环

- 原问题：原脚本只比较清单与哈希行数就打包，ZIP 只打印哈希不落盘，不检查必需源文件、不检查 ZIP 可读性，成功标志在未验证 ZIP 内容时就输出。
- 原文件完整路径：`reports/S3-SIMULATOR-FINAL-RETEST-PREFLIGHT-001/06-E3-07证据归档与哈希操作.md`
- 原文件标题或表格位置：文件内 PowerShell 代码块后半段。
- 修改前真实原文：
  > if((Get-Content file-list.txt).Count -ne $files.Count){throw 'list count mismatch'}
  > if((Get-Content sha256.txt).Count -ne $files.Count){throw 'hash count mismatch'}
  > foreach($line in Get-Content sha256.txt){$h,$rel=$line -split '  ',2; if((Get-FileHash (Join-Path $RunDir $rel) -Algorithm SHA256).Hash -ne $h){throw "hash mismatch $rel"}}
  > Compress-Archive -Path "$RunDir\*" -DestinationPath "$RunDir.zip" -Force
  > Get-FileHash "$RunDir.zip" -Algorithm SHA256
  > Write-Host 'ARCHIVE OK'
- 修改后真实原文：
  >     $ZipPath = Join-Path $ParentDir "$RunId.zip"
  >     Compress-Archive -Path $RunDirFull -DestinationPath $ZipPath -Force
  >     if (-not (Test-Path -LiteralPath $ZipPath -PathType Leaf)) { throw "Archive ZIP was not created: $ZipPath" }
  >     $ZipSize = (Get-Item -LiteralPath $ZipPath).Length
  >     if ($ZipSize -le 0) { throw "Archive ZIP is empty: $ZipPath" }
  >
  >     Write-Host "ARCHIVE-OK-$RunId"
  > } catch {
  >     Write-Host "ARCHIVE-FAILED: $($_.Exception.Message)"
  >     throw
  > }
- 修改文件完整路径：`reports/S3-SIMULATOR-FINAL-RETEST-PREFLIGHT-001/06-E3-07证据归档与哈希操作.md`（同文件重写）
- 修改方式：整文件重写。脚本设置严格错误处理；检查 RunDir 占位符、存在性、runId 格式、父目录为 evidence、不在正式工程内、不是 Creator 工程目录；逐个检查 21 个必需源文件存在且非空；生成 file-list.txt 与 sha256.txt；回读核对行数、路径一一对应、逐文件重算 SHA-256 与大小；生成 ZIP 后检查存在、大小大于零、用 .NET 压缩库逐条核对条目并读完验证可读；ZIP SHA-256 写入 `<run-id>-archive-record.txt`；全部通过才输出唯一成功标志 `ARCHIVE-OK-<run-id>`，失败输出 `ARCHIVE-FAILED:` 加具体文件或命令并抛错。只改第一行路径，所有变量脚本内定义。
- 核验动作：静态逐行检查变量定义、分支与失败路径；核对必需文件清单与 03 号步骤证据文件名一致；检查全目录只有 06 号含脚本代码块。
- 核验结果：静态检查通过，成功与失败路径均有明确处理；未声称已在用户电脑实测。
- 尚未解决的问题：脚本未经用户电脑 PowerShell 实测，E3-07 仍 UNVERIFIED。

## 同步修改（02、04、07、08、09 与 CURRENT-STATUS）

- 原问题：02 号只有版本核对、无六阶段总览；07 号清单完成标志全是模板词；08 号 E3-05、E3-06 定义与原矩阵不符且无 E3-04 子项；04 号未区分两个 Console；09 号无全局一致性核对记录。
- 原文件完整路径与位置：`reports/S3-SIMULATOR-FINAL-RETEST-PREFLIGHT-001/02-测试包与源码版本核对.md` 全文；`07-用户最终执行清单.md` 第 1—14 项；`08-原验收矩阵逐项映射表.md` 表格 E3-05、E3-06 行；`04-录屏与Console证据关联标准.md` Console 一节；`09-本轮变更与未解决问题.md` 全文。
- 修改前真实原文：
  > 1. 检查隔离目录｜完成标志：画面/文件可见｜异常停当前步截图
  > |E3-05|下落接触|13|录屏|UNVERIFIED|
  > |E3-06|接触后表现|13|录屏10秒|UNVERIFIED|
  > ## Console
  > 同次运行全文截图，Default levels，Filter空，不清空后补截。
- 修改后真实原文：
  > | 第一阶段 准备隔离目录与版本核对 | 建全新隔离目录、确认不进正式工程；核对 FIX-004 ZIP 文件名、3567 字节与完整 SHA-256 | 步骤 1、2 |
  > - [ ] 5. 资源管理器右键 assets → 创建 → Scene，命名 Stage1Scene，双击打开，层级有 Main Camera 与 Main Light，Ctrl+S 保存。证据：`pending\05-scene-created.png`。异常：A-10、A-11、A-12。
  > | E3-06 | 证明清空 Console→启动→接触→回调顺序 | 01 号 E3-06、04 号 | 9—13 | 连续录屏、顺序说明 | UNVERIFIED |
  > - **V8 Console**：调试面板窗口的 Console 标签页。两行目标日志以这里为准；查看时确认 Default levels、过滤框为空；不清空、不输入任何命令；步骤 14 全文保存为 `console-v8-full.txt`，截图 `screenshots/11-v8-console.png`。
- 修改文件完整路径：`reports/S3-SIMULATOR-FINAL-RETEST-PREFLIGHT-001/02-测试包与源码版本核对.md`、`04-录屏与Console证据关联标准.md`、`07-用户最终执行清单.md`、`08-原验收矩阵逐项映射表.md`、`09-本轮变更与未解决问题.md`、`CURRENT-STATUS.md`
- 修改方式：02 保留冻结版本核对并新增六阶段与 14 步对应表；04 重写录屏覆盖与双 Console 区分；07 重写为与 03 逐步对应的打勾清单；08 重写映射表含 E3-04 四子项；09 重写为本轮变更、全局一致性十项核对记录与未解决问题；CURRENT-STATUS 顶部新增 PREFLIGHT-003 现行停点，旧停点降为历史。
- 核验动作：02 对照表与 03 步骤号逐项核对；07 与 03 同序核对；08 与原矩阵及 01 定义核对；全文检索模板词与冲突判定。
- 核验结果：同步文件与 01、03、05、06 口径一致，无模板词残留，无冲突判定。
- 尚未解决的问题：无新增未解决项；实测与复审状态见 09 号文件。

## M5-FINAL-FIX 归档 ZIP 内部内容哈希校验补齐（06 号文件，2026-12-24）

- 原问题：06 号脚本能检查源文件存在与哈希、清单与哈希路径对应、ZIP 存在非空可打开、预期条目存在且可读，但没有证明 ZIP 内部文件的实际字节内容与打包前源文件一致；`file-list.txt`、`sha256.txt` 因排除自引用也未做 ZIP 内部内容检查；重复条目、额外条目与条目数量未核对。
- 原文件完整路径：`reports/S3-SIMULATOR-FINAL-RETEST-PREFLIGHT-001/06-E3-07证据归档与哈希操作.md`（基线 HEAD `72edeb1ea32df358c0b2256a04c21821eab7d91a`，工作台台账 512）
- 原文件标题或表格位置：文件内 PowerShell 代码块 ZIP 检查段（`Add-Type -AssemblyName System.IO.Compression.FileSystem` 之后）及文末「脚本逐项保证什么」第 5—7 项。
- 修改前真实原文：
  >     Add-Type -AssemblyName System.IO.Compression.FileSystem
  >     $Zip = [System.IO.Compression.ZipFile]::OpenRead($ZipPath)
  >     try {
  >         $EntryNames = @($Zip.Entries | ForEach-Object { $_.FullName -replace '\\', '/' })
  >         $ExpectedEntries = @($RelPaths | ForEach-Object { "$RunId/" + ($_ -replace '\\', '/') }) +
  >             @("$RunId/file-list.txt", "$RunId/sha256.txt")
  >         foreach ($Expected in $ExpectedEntries) {
  >             if ($EntryNames -notcontains $Expected) { throw "ZIP entry missing: $Expected" }
  >         }
  >         foreach ($Entry in $Zip.Entries) {
  >             if ($Entry.FullName.EndsWith('/')) { continue }
  >             $Stream = $Entry.Open()
  >             try {
  >                 $Buffer = New-Object byte[] 8192
  >                 while ($Stream.Read($Buffer, 0, $Buffer.Length) -gt 0) { }
  >             } finally { $Stream.Dispose() }
  >         }
  >         $EntryCount = $EntryNames.Count
  >     } finally { $Zip.Dispose() }
  >
  > 5. ZIP 检查：生成后检查真实存在且大小大于零；用 .NET 压缩库打开 ZIP，核对每个预期条目都在（证据文件加两份清单，顶层为 runId 文件夹），并逐条读完每个条目验证可读性；只调用 `Compress-Archive` 不算通过。
- 修改后真实原文：
  >     $HashRelPaths = @()
  >     $SourceHashByRel = @{}
  >     $SourceSizeByRel = @{}
  >
  >     foreach ($ManifestRel in @('file-list.txt', 'sha256.txt')) {
  >         $ManifestFull = Join-Path $RunDirFull $ManifestRel
  >         if (-not (Test-Path -LiteralPath $ManifestFull -PathType Leaf)) { throw "Manifest file missing before archiving: $ManifestRel" }
  >         if ($SourceHashByRel.ContainsKey($ManifestRel)) { throw "Duplicate evidence relative path: $ManifestRel" }
  >         $SourceHashByRel[$ManifestRel] = (Get-FileHash -LiteralPath $ManifestFull -Algorithm SHA256).Hash.ToLower()
  >         $SourceSizeByRel[$ManifestRel] = [int64](Get-Item -LiteralPath $ManifestFull).Length
  >     }
  >
  >         $DuplicateFileEntries = @($FileEntryNames | Group-Object | Where-Object { $_.Count -gt 1 })
  >         if ($DuplicateFileEntries.Count -gt 0) { throw "ZIP duplicate file entry: $($DuplicateFileEntries[0].Name)" }
  >         foreach ($FileEntryName in $FileEntryNames) {
  >             if (-not $ExpectedEntrySet.ContainsKey($FileEntryName)) { throw "ZIP unexpected extra file entry: $FileEntryName" }
  >         }
  >         if ($FileEntryNames.Count -ne $ExpectedEntries.Count) {
  >             throw "ZIP file entry count $($FileEntryNames.Count) != expected entry count $($ExpectedEntries.Count)"
  >         }
  >             if ([int64]$Entry.Length -ne [int64]$SourceSizeByRel[$Rel]) {
  >                 throw "ZIP entry length mismatch: $Rel (zip=$($Entry.Length), source=$($SourceSizeByRel[$Rel]))"
  >             }
  >                 $Stream = $Entry.Open()
  >                 $Sha256 = [System.Security.Cryptography.SHA256]::Create()
  >                 $HashBytes = $Sha256.ComputeHash($Stream)
  >                 $EntryHash = ([System.BitConverter]::ToString($HashBytes) -replace '-', '').ToLower()
  >             if ($EntryHash -ne $SourceHashByRel[$Rel]) {
  >                 throw "ZIP entry SHA256 mismatch: $Rel (zip=$EntryHash, source=$($SourceHashByRel[$Rel]))"
  >             }
  >
  > 6. ZIP 内部内容逐字节检查：对每个文件条目定位 `<run-id>/相对路径`，先比较条目长度与打包前源文件长度，再打开条目流计算实际内容的 SHA-256，与打包前源文件 SHA-256 比较；任一文件长度或哈希不一致，立即指出相对路径并失败。`file-list.txt` 与 `sha256.txt` 虽不写入自身清单，脚本仍单独记录它们打包前的哈希与长度并做同样的 ZIP 内部比对，不因排除自引用而跳过。条目读不出或算哈希失败时同样指出相对路径并失败。
- 修改文件完整路径：`reports/S3-SIMULATOR-FINAL-RETEST-PREFLIGHT-001/06-E3-07证据归档与哈希操作.md`（同文件定点补齐，未推翻重写）；同步 `09-本轮变更与未解决问题.md`、`10-DOC-FIX变更对照.md`（本节）、`CURRENT-STATUS.md`。
- 修改方式：保留原脚本结构、PowerShell 5.1 兼容写法（`Compress-Archive -Path`，未引入 `-LiteralPath`）与唯一成功标志。回读 `sha256.txt` 时把每个源文件已验证的 SHA-256 与长度按正斜杠相对路径存入对照表；`file-list.txt`、`sha256.txt` 单独计算打包前哈希与长度存入同一对照表。ZIP 打开后文件条目与目录条目分开核对：预期文件条目全部存在、重复文件/目录条目拒绝、预期外额外文件条目与预期外目录条目拒绝、文件条目数量与预期数量必须一致；随后逐文件按 `<run-id>/相对路径` 定位条目，先比条目长度，再打开条目流计算实际内容 SHA-256 与打包前源文件比较，任一不一致指出相对路径抛错，条目读取或算哈希失败同样指出相对路径抛错。全部通过后才生成归档记录（新增 `zipDirectoryEntries`、`zipFileEntriesVerified`）并输出 `ARCHIVE-OK-<run-id>`；失败输出 `ARCHIVE-FAILED:` 加具体文件或环节并抛错，不输出成功标志。用户仍只需要改第一行 `$RunDir`，所有变量脚本内定义，不要求安装第三方模块。
- 核验动作：与基线文件逐行 diff 核对改动范围只在 06 号 ZIP 校验相关段落与说明文字；静态逐行检查变量定义、失败路径、成功标志位置与唯一性、无 `Compress-Archive -LiteralPath`；同一校验逻辑在本机做等价正反测试 12 例（正常正斜杠条目名、PowerShell 5.1 反斜杠条目名、带预期目录条目通过；同长度篡改、长度不一致、两份清单分别篡改、重复条目、额外条目、缺失条目、预期外目录条目、重复目录条目均被拒绝并指出具体路径）。
- 核验结果：静态检查与等价逻辑正反测试均符合任务书要求；**未声称脚本已在用户电脑实测**，E3-07 仍 UNVERIFIED。
- 尚未解决的问题：脚本待实测时在用户电脑 PowerShell 真实运行验证；本修正不代表 E3 通过、不代表阶段1通过、不代表正式集成或阶段2获批。M1—M4、M6 冻结内容未重开。

## M5-PATH-CASE-FIX ZIP 条目路径大小写敏感（Ordinal）修正（06 号文件，2026-12-24）

- 原问题：06 号脚本的源文件对照表、预期条目集合、预期目录集合使用默认大小写不敏感的 Hashtable，文件/目录重复检查使用 `Group-Object`，预期条目缺失判断使用 `-notcontains`；ZIP 内仅文件名或目录名大小写与源文件不一致时会被当作同一路径放过，源文件路径、ZIP 条目路径、预期路径三者不能保证精确一致。
- 原文件完整路径：`reports/S3-SIMULATOR-FINAL-RETEST-PREFLIGHT-001/06-E3-07证据归档与哈希操作.md`（基线 HEAD `1aaab04b33c59898f5ea01ce4634aae4c8ef8d96`，工作台台账 513）
- 原文件标题或表格位置：文件内 PowerShell 代码块源文件对照表定义、ZIP 条目集合与重复检查段。
- 修改前真实原文：
  >     $SourceHashByRel = @{}
  >     $SourceSizeByRel = @{}
  >         $ExpectedEntrySet = @{}
  >         foreach ($Expected in $ExpectedEntries) {
  >             if ($ExpectedEntrySet.ContainsKey($Expected)) { throw "Duplicate expected ZIP entry: $Expected" }
  >             $ExpectedEntrySet[$Expected] = $true
  >         }
  >         $ExpectedDirectorySet = @{}
  >         $DuplicateFileEntries = @($FileEntryNames | Group-Object | Where-Object { $_.Count -gt 1 })
  >         if ($DuplicateFileEntries.Count -gt 0) { throw "ZIP duplicate file entry: $($DuplicateFileEntries[0].Name)" }
  >         $DuplicateDirectoryEntries = @($DirectoryEntryNames | Group-Object | Where-Object { $_.Count -gt 1 })
  >         if ($DuplicateDirectoryEntries.Count -gt 0) { throw "ZIP duplicate directory entry: $($DuplicateDirectoryEntries[0].Name)" }
  >             if ($FileEntryNames -notcontains $Expected) { throw "ZIP entry missing: $Expected" }
  >     if ($RunId -notmatch '^E3-\d{8}-\d{6}$') { throw "RunDir leaf is not a run-id (E3-YYYYMMDD-HHMMSS): $RunId" }
  >     if ((Split-Path -Leaf $ParentDir) -ne 'evidence') { throw "RunDir parent folder must be named evidence: $ParentDir" }
- 修改后真实原文：
  >     $SourceHashByRel = New-Object -TypeName 'System.Collections.Generic.Dictionary[System.String,System.String]' -ArgumentList ([System.StringComparer]::Ordinal)
  >     $SourceSizeByRel = New-Object -TypeName 'System.Collections.Generic.Dictionary[System.String,System.Int64]' -ArgumentList ([System.StringComparer]::Ordinal)
  >         $ExpectedEntrySet = New-Object -TypeName 'System.Collections.Generic.HashSet[System.String]' -ArgumentList ([System.StringComparer]::Ordinal)
  >         foreach ($Expected in $ExpectedEntries) {
  >             if (-not $ExpectedEntrySet.Add($Expected)) { throw "Duplicate expected ZIP entry: $Expected" }
  >         }
  >         $ExpectedDirectorySet = New-Object -TypeName 'System.Collections.Generic.HashSet[System.String]' -ArgumentList ([System.StringComparer]::Ordinal)
  >         $FileEntryNameSet = New-Object -TypeName 'System.Collections.Generic.HashSet[System.String]' -ArgumentList ([System.StringComparer]::Ordinal)
  >         foreach ($FileEntryName in $FileEntryNames) {
  >             if (-not $FileEntryNameSet.Add($FileEntryName)) { throw "ZIP duplicate file entry: $FileEntryName" }
  >         }
  >         $DirectoryEntryNameSet = New-Object -TypeName 'System.Collections.Generic.HashSet[System.String]' -ArgumentList ([System.StringComparer]::Ordinal)
  >         foreach ($DirectoryEntryName in $DirectoryEntryNames) {
  >             if (-not $DirectoryEntryNameSet.Add($DirectoryEntryName)) { throw "ZIP duplicate directory entry: $DirectoryEntryName" }
  >         }
  >             if (-not $FileEntryNameSet.Contains($Expected)) { throw "ZIP entry missing: $Expected" }
  >     if ($RunId -cnotmatch '^E3-\d{8}-\d{6}$') { throw "RunDir leaf is not a run-id (E3-YYYYMMDD-HHMMSS): $RunId" }
  >     if ((Split-Path -Leaf $ParentDir) -cne 'evidence') { throw "RunDir parent folder must be named evidence: $ParentDir" }
  >     $RelPathKeySet = New-Object -TypeName 'System.Collections.Generic.HashSet[System.String]' -ArgumentList ([System.StringComparer]::Ordinal)
  >     foreach ($RelPath in $RelPaths) { [void]$RelPathKeySet.Add($RelPath -replace '\\', '/') }
  >     foreach ($RequiredRel in $Required) {
  >         if (-not $RelPathKeySet.Contains($RequiredRel -replace '\\', '/')) { throw "Required evidence file missing or wrong case: $RequiredRel" }
  >     }
- 修改文件完整路径：`reports/S3-SIMULATOR-FINAL-RETEST-PREFLIGHT-001/06-E3-07证据归档与哈希操作.md`（同文件定点修正）；同步 `09-本轮变更与未解决问题.md`、`10-DOC-FIX变更对照.md`（本节）、`CURRENT-STATUS.md`。
- 修改方式：全部路径比较改大小写敏感 Ordinal 精确规则。源文件哈希/长度对照表改 `StringComparer.Ordinal` 的 Dictionary；预期文件条目集合、预期目录集合、实际文件条目集合、实际目录条目集合改 Ordinal HashSet；文件与目录重复检查改 HashSet.Add 返回值判定；缺失、额外、预期外目录判断改 Ordinal HashSet.Contains；不再依赖默认大小写不敏感的 Hashtable、`Group-Object`、`-contains`。runId 格式改 `-cnotmatch`、父目录名改 `-cne`、清单排除与清单/哈希路径对照及哈希字符串比较改 `-cne`；源文件必需清单新增 Ordinal 实际相对路径核对。反斜杠统一为正斜杠的分隔符兼容保留，统一后再做 Ordinal 精确比较。成功标志仍只在全部检查完成后输出，PowerShell 5.1 兼容与 `Compress-Archive -Path` 不变，用户仍只改第一行 `$RunDir`。
- 核验动作：与基线文件逐行 diff；静态检查脚本内已无 Hashtable 字面量、`Group-Object`、`-contains`/`-notcontains`，Ordinal 构造 7 处，变量全部定义，成功标志唯一且在全部核对之后；同一校验逻辑本机等价测试 14 例并记录原始结果（见下）。
- 核验结果：原 12 例回归全部通过——正常正斜杠、PowerShell 5.1 反斜杠条目名、带预期目录条目通过，同长度篡改、长度不一致、两份清单分别篡改、重复/额外/缺失条目、预期外/重复目录条目均被拒绝。新增大小写反向测试 2 例均失败并指出具体路径：仅改 ZIP 文件名大小写（`run-id.txt`→`RUN-ID.TXT`，内容不变）被判 `ZIP entry missing: E3-20261225-093000/run-id.txt`；仅改 ZIP 目录名大小写（`screenshots`→`Screenshots`）被判 `ZIP unexpected directory entry: E3-20261225-093000/Screenshots/`。**未声称脚本已在用户电脑实测**，E3-07 仍 UNVERIFIED。
- 尚未解决的问题：脚本待实测时在用户电脑 PowerShell 真实运行验证；完成后停止，不自行宣布实测放行，等待 ChatGPT 独立复审与用户决定。M1—M4、M6 未重开，FIX-004 版本与哈希不变。

## M5-ORDINAL-COMPLETE-FIX 剩余路径比较统一 Ordinal.Equals（06 号文件，2026-12-24）

- 原问题：06 号脚本已有七处 Ordinal Dictionary/HashSet，但三处单值路径比较仍用大小写敏感不等运算符：Get-ChildItem 文件集合排除两份清单的 FullName 比较、file-list 与 sha256 相对路径逐项比较、父目录 evidence 名称比较；本轮要求统一为 `StringComparer.Ordinal.Equals`，完成 Ordinal 精确比较。
- 原文件完整路径：`reports/S3-SIMULATOR-FINAL-RETEST-PREFLIGHT-001/06-E3-07证据归档与哈希操作.md`（基线 HEAD `4786c18d8fef378d962c621f464e8cfccab3a963`，工作台台账 514）
- 原文件标题或表格位置：文件内 PowerShell 代码块父目录检查、文件集合排除、清单路径对照三处。
- 修改前真实原文：
  >     if ((Split-Path -Leaf $ParentDir) -cne 'evidence') { throw "RunDir parent folder must be named evidence: $ParentDir" }
  >         Where-Object { $_.FullName -cne $ListPath -and $_.FullName -cne $HashPath } |
  >         if ($SortedList[$i] -cne $SortedHash[$i]) { throw "file-list.txt and sha256.txt path mismatch: $($SortedList[$i]) vs $($SortedHash[$i])" }
  >         if ($ActualHash -cne $RecordedHash) { throw "SHA256 mismatch for: $Rel" }
  >             if ($EntryHash -cne $SourceHashByRel[$Rel]) {
- 修改后真实原文：
  >     if (-not [System.StringComparer]::Ordinal.Equals((Split-Path -Leaf $ParentDir), 'evidence')) { throw "RunDir parent folder must be named evidence: $ParentDir" }
  >         Where-Object { -not [System.StringComparer]::Ordinal.Equals($_.FullName, $ListPath) -and -not [System.StringComparer]::Ordinal.Equals($_.FullName, $HashPath) } |
  >         if (-not [System.StringComparer]::Ordinal.Equals($SortedList[$i], $SortedHash[$i])) { throw "file-list.txt and sha256.txt path mismatch: $($SortedList[$i]) vs $($SortedHash[$i])" }
  >         if (-not [System.StringComparer]::Ordinal.Equals($ActualHash, $RecordedHash)) { throw "SHA256 mismatch for: $Rel" }
  >             if (-not [System.StringComparer]::Ordinal.Equals($EntryHash, $SourceHashByRel[$Rel])) {
- 修改文件完整路径：`reports/S3-SIMULATOR-FINAL-RETEST-PREFLIGHT-001/06-E3-07证据归档与哈希操作.md`（同文件定点修正）；同步 `09-本轮变更与未解决问题.md`、`10-DOC-FIX变更对照.md`（本节）、`CURRENT-STATUS.md`。
- 修改方式：三处剩余路径比较全部改 `StringComparer.Ordinal.Equals`（文件集合排除处为两处 Equals），两处 SHA-256 字符串比较一并统一；已有七处 Ordinal Dictionary/HashSet、ZIP 文件与目录条目校验、长度与哈希校验、反斜杠转正斜杠、唯一成功标志、失败抛错、PowerShell 5.1 兼容、`Compress-Archive -Path`、用户只改第一行 `$RunDir` 全部保留。
- 核验动作：与基线逐行 diff；静态检索脚本代码与全文，确认已无大小写敏感不等运算符承担精确比较，`Ordinal.Equals` 共 6 处、Ordinal 集合构造 7 处；同一校验逻辑本机等价测试回归与新增测试并记录原始结果。
- 核验结果：原 14 项全部回归通过；新增非 ASCII 路径精确比较测试通过——含 `中文证据-说明.txt` 的正常包通过，仅换一字为不同码位即被判缺失并指出完整路径；仅大小写不同的路径复检仍被拒绝；共 17 例全部符合预期。**等价逻辑测试不是用户电脑实测**，脚本未在用户电脑 PowerShell 验证，E3-07 仍 UNVERIFIED。
- 尚未解决的问题：等待 ChatGPT 最终复审；完成后停止，不自行宣布实测放行。M1—M4、M6 未重开，FIX-004 不变。

## 本轮未改动声明

- 未修改任何代码、场景、节点、物理参数、资源或 ZIP；未启动 Creator、Simulator、微信开发者工具；未要求用户实测；未修改验收标准；未启动正式集成或阶段2。
- E3-01 至 E3-07 全部 UNVERIFIED；阶段1未通过；达到验收标准后停止，等待 ChatGPT 独立复审，不自行宣布放行。
