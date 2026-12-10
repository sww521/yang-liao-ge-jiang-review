# V0 版本识别补充说明：SHA 比对与坐标转换链（静态分析，2026-12-10）

结论先行：Windows 三份文件（GameFlow.ts、first-level.ts、LevelView.ts）SHA 与 Linux 一致，方可确认审查的关卡数据源、加载器与转换链版本一致；LevelView 转换链经核对为 1:1（无偏移、无缩放、无换算），此时源码坐标即运行坐标，三项精确门槛由源码 + 转换链证明，不由画面目测证明。画面只能定性确认 V2 已加载，永远不能证明精确坐标。LevelView.ts 不一致或无法确认时，必须停止精确坐标证明。

## 1. SHA 比对：能否确认代码版本一致

[已确认事实] 能到“三份文件一致”这一步。三份文件 SHA 一致只能证明关卡数据源（first-level.ts）、加载器（GameFlow.ts）与转换链（LevelView.ts）与审查版本一致，不能证明整个工程同步（场景文件、stepper 等其他文件可能不同）。

Linux 实测 SHA-256（`sha256sum`，三文件均为 LF，无回车符）：
- `assets/scripts/game/GameFlow.ts`：`686debb31d06b7bf7c09fa6626b2aee7919b9cd12bf618d9ce8bca1d9a1cb40c`
- `assets/scripts/core/first-level.ts`：`9a32ee32d1105fc5f6c66d00d7601add7f4500e883ab3c2bdbfdeb2b1ee9ce89`
- `assets/scripts/components/LevelView.ts`：`24eafe86afca3ec8f5e28ca263b8f2e5e0822ac32807537790cdb084e115a3ae`

Windows 最少操作（PowerShell，三条命令均为必检项，逐条复制执行；不需要打开 Cocos、不改任何文件；如同步后文件夹名有变，只改路径中的文件夹部分）：
```powershell
Get-FileHash -Algorithm SHA256 'D:\桌面文件\yang-liao-ge-jiang-v2-sheep-test-v1.1.4\yang-liao-ge-jiang-v2-sheep-test\assets\scripts\game\GameFlow.ts'
Get-FileHash -Algorithm SHA256 'D:\桌面文件\yang-liao-ge-jiang-v2-sheep-test-v1.1.4\yang-liao-ge-jiang-v2-sheep-test\assets\scripts\core\first-level.ts'
Get-FileHash -Algorithm SHA256 'D:\桌面文件\yang-liao-ge-jiang-v2-sheep-test-v1.1.4\yang-liao-ge-jiang-v2-sheep-test\assets\scripts\components\LevelView.ts'
```

行尾差异处理（字节级，不做文本解码）：若哈希不一致，先算一次字节级归一化哈希再比对——直接读原始文件字节，只把 CRLF 字节序列（13,10）换成 LF（10），不做文本解码、编码转换，其他字节保持完全不变；归一化后一致即内容相同，只是行尾不同，不得误判为代码不同，仍不一致才是代码真的不同。原方法的问题：`Get-Content -Raw` 解码文本后再用 UTF-8 重新编码，在 Windows PowerShell 5.1 下无 BOM 的 UTF-8 文件可能被错误解码，中文字符会影响归一化后的 SHA。命令（PowerShell 5.1 可用；把 `$f` 换成对应文件路径）：
```powershell
$f = 'D:\桌面文件\yang-liao-ge-jiang-v2-sheep-test-v1.1.4\yang-liao-ge-jiang-v2-sheep-test\assets\scripts\game\GameFlow.ts'; $b = [System.IO.File]::ReadAllBytes($f); $o = New-Object byte[] $b.Length; $j = 0; for ($i = 0; $i -lt $b.Length; $i++) { if ($b[$i] -eq 13 -and ($i + 1) -lt $b.Length -and $b[$i+1] -eq 10) { continue } $o[$j] = $b[$i]; $j++ }; (Get-FileHash -InputStream ([System.IO.MemoryStream]::new($o, 0, $j)) -Algorithm SHA256).Hash
```
三份文件分别执行：把 `$f` 依次换成 GameFlow.ts、first-level.ts、LevelView.ts 的路径，各算一次，与上面 Linux 值逐一比对。

## 2. LevelView 坐标转换链核对（`assets/scripts/components/LevelView.ts`，187 行）

[坐标转换推导] 数据 → 节点位置 → 物理碰撞坐标，三步全部 1:1，无偏移、无缩放、无换算公式。
- 地形段：`top` 是顶面（`top = t.top ?? 60`）；薄板高 40、中心 `top−20`，普通段高 120、中心 `top−60`；x 中心 `(x0+x1)/2`。薄平台（1740–1980，top 220，thin）：盒子 240×40，中心 (1860,200)，顶面恰为 220。
- 浮岛：盒子中心 `(floaterX(f,t), f.y−60)`，高 120 → **f.y 是顶面**（此前“浮岛 y 语义未写明”现已明确：y 是顶面，不是中心）。`floaterX = f.x + amp·sin(2πt/period)`（`level-ground.ts:24`）；B 在 t=0 时 x=2840，范围 2760–2920；`syncFloaters` 只改 x，不动 y。
- 弹簧：m.x 是弹簧中心 x；**m.y 是底座底面（地面高度），不是中心**——底座中心 m.y+10、顶面 m.y+20，弹簧圈中心 m.y+32。`angle` 不用于视觉（视觉弹簧不旋转），只用于物理 `springImpulse(angle, power)`（`physics.ts:112`）。弹簧 (1480,40)：底座底面在 y=40。
- 检查点：LevelView 不建检查点节点，坐标直接取自 first-level.ts 数据，由 GameFlow/stepper 使用，无转换。
- 星星：球心 (star.x, star.y)，视觉半径 radius×0.5，收集判定 radius。1:1。
- 终点旗：杆底在 flag.y（flag.y 是旗所在地面高度），旗面在 (flag.x+32, flag.y+100)。（注：LevelView 注释称“杆底埋进坡面/地面 10”，与代码底面恰在 flag.y 不符，不影响三项门控。）
- 几何体：`primitive-factory.ts` 的 box/cylinder/sphere 均直接 `setPosition(x, y, z)`，无偏移；z 恒为 0。
- LevelRoot：`GameBootstrap.ts`（`assets/scripts/components/GameBootstrap.ts:46`）只给 LevelRoot 挂 LevelView 组件，代码层面无任何 transform 设置；但 LevelRoot 节点本身在场景里的 transform 由编辑器场景文件决定，本地无 .scene 文件，无法静态确认——1:1 链成立的前提是场景中 LevelRoot 的世界变换为恒等变换：世界位置 (0,0,0)、世界旋转 (0,0,0)、世界缩放 (1,1,1)，且父节点及祖先节点没有引入额外变换。只确认本地位置和缩放不够；若最少操作无法可靠确认世界变换，标记为[待验证]，不得声称 1:1 坐标链已在 Windows 侧成立。
- CameraRig：只改 MainCamera 节点位置（跟随），只影响视图，不改变世界坐标。
- 物理：stepper/level-ground 直接用同一套数据坐标（`landingTop` 用 `seg.top`，`groundBelow` 用 f.y 作顶面，`springImpulse` 用 angle/power）；视觉与物理用同一套坐标，无第二套换算。
- 关于 LevelView 注释“位置按 (m.x, m.y, 0) 的逻辑坐标换算，见 2.5D 方案 §2.2”：代码中不存在坐标换算公式，所谓“换算”只是几何体以中心定位所需的固定偏移（盒子中心 = 顶面 − 高/2）；逻辑坐标本身 1:1。

## 3. 三项精确门槛能否被证明

[坐标转换推导] 情况 A——Windows 三份文件 SHA 与 Linux 一致，且 LevelView 转换 1:1（本机已核对）：源码坐标即运行坐标。三项精确门槛（弹簧 (1480,40)、薄平台 x=1740–1980、顶面 y=220）由源码 + 转换链证明，不由画面目测证明；运行画面的作用只是定性确认 V2 确实被加载（有浮岛、三处弹簧、宽地图），不是精确坐标验证。

[坐标转换推导] 情况 B——LevelView.ts SHA 比对为必检项（不是可选项）：三份文件内容一致，才允许引用 Linux 已审查的转换链作为 Windows 运行坐标证明。LevelView.ts 不一致或无法确认时，必须停止精确坐标证明，不能按情况 A 放行；转换链须按 Windows 侧文件重新核对。行尾差异仍按 §1 的 LF/CRLF 归一化方法处理。

[待验证事项] 情况 C——任一环不能成立，还缺的证据（逐项）：Windows 三份文件 SHA 未做；LevelView.ts 未比对（必检项）；LevelRoot 世界变换未确认（须 Windows 侧在 Inspector 只看：确认 LevelRoot 世界位置 (0,0,0)、世界旋转 (0,0,0)、世界缩放 (1,1,1)，且父节点及祖先节点没有引入额外变换；Inspector 只显示本地变换，须同时确认父链——若 LevelRoot 直接挂在场景根节点下且本地变换为恒等，即可确认世界变换为恒等，否则须逐级确认祖先节点；任一环节无法确认即标记为[待验证]，不得声称 1:1 坐标链已在 Windows 侧成立）；场景挂载未确认（V0 报告 §3 缺少 2）；画面确认未做（V0 报告 §4 五步）。

[已确认事实] 画面目测永远不能证明精确坐标：1480、1740–1980、220 这三个数字来自源码与转换链，不来自目测。

## 4. 三类证据区分

| 类别 | 内容 | 能证明什么 |
|---|---|---|
| [源码数据] | first-level.ts 写明的坐标：弹簧 (1480,40)、薄平台 x0 1740 / x1 1980 / top 220、浮岛 A/B/C/D、旗 (3760,240) | 数据本身的精确值 |
| [坐标转换推导] | LevelView 转换链：1:1，无偏移/缩放/换算；f.y、top、m.y 语义如 §2；前提是 LevelRoot 世界变换为恒等变换（世界位置 (0,0,0)、世界旋转 (0,0,0)、世界缩放 (1,1,1)，父节点及祖先节点无额外变换），未确认前不得声称 1:1 坐标链已在 Windows 侧成立 | 源码坐标 = 运行坐标 |
| [运行时画面证据] | 预览画面：有浮岛、三处弹簧、宽地图 | 只能定性确认 V2 已加载，不能证明精确坐标 |

三类不得混写；模拟结果不得写成真机结论；本说明未写任何尚未实现的自动化能力。

本说明为静态分析，不是真机运行结论；Windows 确认结果出来后另行记录。

## 修订记录（2026-12-10，ChatGPT 审核后两处文字修订）

- 改动 1（LevelView.ts SHA 改为必检项）：结论先行、§1、§3 情况 A/B/C 同步修改——GameFlow.ts、first-level.ts、LevelView.ts 三份文件均须比对（Linux SHA 已列出三份；Windows 命令由两条增至三条，均为必检项）；三份文件内容一致，才允许引用 Linux 已审查的转换链作为 Windows 运行坐标证明；LevelView.ts 不一致或无法确认时，必须停止精确坐标证明，不能按情况 A 放行；行尾差异仍按 §1 的 LF/CRLF 归一化方法处理。其余内容未动。
- 改动 2（LevelRoot 恒等变换条件补完整）：§2 LevelRoot 条、§3 情况 C、§4 表格同步修改——由“位置 0,0,0、缩放 1”补全为世界位置 (0,0,0)、世界旋转 (0,0,0)、世界缩放 (1,1,1)，且父节点及祖先节点没有引入额外变换；Inspector 只显示本地变换，须同时确认父链（LevelRoot 直接挂在场景根节点下且本地变换为恒等，即可确认世界变换为恒等，否则须逐级确认祖先节点）；任一环节无法确认即标记为[待验证]，不得声称 1:1 坐标链已在 Windows 侧成立。其余内容未动。
- 未改：LevelView 转换链核对结论（1:1）、三项精确门槛、SHA 实测值、V0 报告及其他已通过报告；未改任何工程文件；未开展真机验证。

## 修订记录（2026-12-10，LF/CRLF 归一化命令兼容性修正）

- 改动（§1 行尾差异处理）：归一化命令由文本解码方式改为字节级处理——直接读原始文件字节，只把 CRLF 字节序列（13,10）换成 LF（10），不做文本解码、编码转换，其他字节保持完全不变；命令可在 Windows PowerShell 5.1 使用，三份文件分别执行（把 `$f` 依次换成对应路径）。原方法的问题：`Get-Content -Raw` 解码文本后再用 UTF-8 重新编码，在 PowerShell 5.1 下无 BOM 的 UTF-8 文件可能被错误解码，中文字符会影响归一化后的 SHA。
- 未改：三份文件必检项、LevelRoot 世界变换条件、LevelView 转换链核对结论（1:1）、三项精确门槛、SHA 实测值、V0 报告及其他已通过报告；未改任何工程文件；未开展真机验证。
