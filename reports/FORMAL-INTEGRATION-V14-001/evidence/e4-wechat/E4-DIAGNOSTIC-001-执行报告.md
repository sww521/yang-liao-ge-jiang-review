任务: YLJ-V14-E4-DIAGNOSTIC-001 主角羊 resources 分包真机首屏诊断 V1.0
任务基线 HEAD: 162e4c94a58924e215691a1d30ec093c87b4a21e（list_commits现场核对为仓库当前HEAD）
014施工基线: e7495b7fc94a9d675190473f21f96ce117804645
014构建/报告提交: 8d61f9fd301d771c684917143534970156e8d5a6
审查仓库: sww521/yang-liao-ge-jiang-review
冻结边界: FL-01~FL-04冻结; qiInitial=30; topHit:null关闭; OPEN-14未启用; 正式工程零修改零合并零发布; 六Clip不删不降级; 不引入音频资源/不裁决音频格式。
证据等级: 本文件为准备阶段材料。开发者工具证据 != 真机E4证据; 真机未执行前全部标UNVERIFIED, 不自宣通过。

# E4-DIAGNOSTIC-001 执行报告（准备阶段）

## 结论先行
准备材料已齐, 唯一测试包已锁定014构建产物原样导入, 禁止重构（理由见唯一测试包信息）。真机尚未执行, T1-T6全部UNVERIFIED。本报告不宣称分包首屏通过, 不宣称完整E4通过。下一步: ChatGPT独立复审准备材料 -> 用户按记录表真机执行 -> 证据回传后阿九判定+ChatGPT复审 -> 用户裁决资源归属。

## AC判定（准备阶段）
|AC|判定|证据|
|---|---|---|
|唯一包来源/路径/字节/SHA可核验|PASS（准备）|014-wechatgame-build.zip 1041355字节 SHA256 fd1777f5...; 现场重算|
|与014 resources分包配置一致|PASS（准备）|主包2183250/resources1411927/WASM469148 SHA一致/game.json三分包与目录一致, 逐文件清单重算|
|真机首次冷启动>=3|UNVERIFIED|待用户执行T1|
|清缓存冷启动>=3|UNVERIFIED|待T2|
|正常+弱网结果|UNVERIFIED|待T1/T3; 无弱网条件须标UNVERIFIED不顶替|
|羊出现/可操作逐次耗时|UNVERIFIED|双口径计时法已定（录屏外部+LOG t）, 待实测|
|分包失败反馈证据|部分: 源码+标签机制已核, 真机未触发|MODEL-FAIL/ANIM-FAIL标签+ready关闭; 无法安全模拟失败时标UNVERIFIED, 不伪造|
|六Clip可用+基础操作回归|开发者工具层PASS, 真机UNVERIFIED|014 LOG六Clip verified/摇杆跳跃落地; 真机待T5|
|日志完整导出对应轮次|机制已备, 真机UNVERIFIED|LOG剪贴板+轮次命名规则|
|qiInitial=30/topHit:null/diagnosticError=0|开发者工具层PASS, 真机待复核|014 LOG BASE-CONFIG/READY qi=30/diagnosticError 0次|
|正式工程零修改零合并|PASS（本轮）|只写审查仓库证据目录+CURRENT-STATUS, 未碰正式工程/生产逻辑/资源归属|
|CURRENT-STATUS准确记录|PASS（准备）|新停点登记本轮状态/证据等级/下一步|

## 阻断问题预判（测前先摆明）
- 若真机出现长期无羊/黑白屏/软锁/失败无标签/READY前误操作无反馈/弱网或切后台无法恢复: 按任务书判定当前分包方案存在阻断, 阿九不自行搬资源回主包, 提交证据+折中方案（羊模型+首屏待机进主包/非首屏动画分包的拆分清单/包体/加载/回归风险）等用户裁决。
- 预览真机与正式版首次安装不等同（见唯一包信息限制1）, 结论不得外推到所有设备/网络/正式版。

## 检察官十条核对
1逐文件逐行查: zip75文件逐文件字节+SHA重算; ProductionAssembly loadSheep/initAnimationThenReady/setLabel行级核查失败标签与ready关闭; resources.meta/builder.json核查重构风险。
2证据来源: 仓库HEAD list_commits现场核对162e4c94; 包账现场重算非抄表; 014 LOG为开发者工具证据不冒充真机。
3失败分支追问: MODEL-FAIL/ANIM-FAIL后ready关闭+标签显示, 无重试按钮, 恢复=重进/清缓存重进, 已写入操作说明; 弱网60秒卡死判定与停测路径已定。
4失败不被覆盖: T3/T6做不到标UNVERIFIED, 不用正常网络/热启动结果顶替; 未触发切后台不写通过。
5失败向上传播: 加载失败不进READY, 操作门禁保持关闭（adapter.ready仅finishReady置true）。
6异常二次抛错: 本轮无新增代码; 既有失败日志含err message拼接为既有实现, 本轮不改生产逻辑, 如实保留不掩盖。
7测试替身层级: 无替身; 开发者工具/预览真机/正式版三层分开标注。
8参数裁决依据: 包体数值为014任务书冻结口径+现场重算; 无新毫秒硬门槛, 体验可接受与否由用户判断。
9状态生命周期: ready设置者finishReady/失败保持关闭/切后台safeStop既有链; T6专测加载期切后台。
10生产测试共用: 本轮零生产代码修改; 诊断LOG为014既有构建身份, 不伪造加载成功。
机器门禁: 见门禁原始日志（命令/cwd/Node/HEAD/完整输出/退出码）。

## 本轮机制新增
- 唯一包锁定规则: 分包设置不随预置包复现时, 必须锁定构建产物原样导入并明示禁止重构, 防混测。
- 双口径计时: 录屏外部计时与LOG场景内t分开记录, 防把场景内196ms类数值冒充用户首屏等待。
