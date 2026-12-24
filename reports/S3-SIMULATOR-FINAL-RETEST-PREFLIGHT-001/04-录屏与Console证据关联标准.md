# 04-录屏与Console证据关联标准.md
基线054dcb10648fe9295e861a9c39536c3ecc63904d。实际路径核实：02为02-Simulator操作步骤.md、03为03-日志采集与故障排查.md、06为06-代码与场景最小修改预案.md（任务书所列名称不存在，以实际为准）。
唯一runId E3-YYYYMMDD-HHMMSS，录屏覆盖清空到静止与回调日志，Console全文同次，禁止拼接剪辑，录屏开头拍runId文本。

详细版补充：本文件结论可追溯基线原件，证据等级不跨级，阶段1未通过。

DOC-FIX修正：当前补测包统一为FIX-004 ZIP 3567字节 SHA-256 972bcbdbdeada2f592326eb89e3655b091ebcca6d369d59b6cca286824a59360，探针1305字节2986c4e3...；4257字节为旧mesh修复包历史版本，不与当前矩阵混用。E3状态整体均UNVERIFIED（子项部分证实不标PASS），E3-03为初始化异常分类、下落画面属E3-04/05。异常：黑屏BLOCKED、持续抖动FAIL、确认接触无回调FAIL，与原矩阵统一。03十四步每步操作位置/动作/预期/完成标志/证据/停止位置，区分Simulator与编辑器/浏览器预览。07与03逐步对应，最终覆盖E3-01至07。
PowerShell完整命令：
$RunDir='D:\evidence\E3-YYYYMMDD-HHMMSS'; Set-Location $RunDir
$files=Get-ChildItem -Recurse -File | Where-Object {$_.Name -notin @('file-list.txt','sha256.txt')}
$files | ForEach-Object {$_.FullName.Substring($RunDir.Length+1)} | Set-Content file-list.txt
$files | ForEach-Object {"$((Get-FileHash $_.FullName -Algorithm SHA256).Hash)  $($_.FullName.Substring($RunDir.Length+1))"} | Set-Content sha256.txt
Write-Host $files.Count (Get-Content file-list.txt).Count (Get-Content sha256.txt).Count
Compress-Archive -Path "$RunDir\*" -DestinationPath "$RunDir.zip" -Force
Get-FileHash "$RunDir.zip" -Algorithm SHA256
复算：对每文件Get-FileHash与sha256.txt比对。
