# YLJ-V14-TOPHIT-BURST-001-ACTIVATE-001 执行报告
## 结论（状态区分，不跨级）
- 代码已集成：是。MERGE-001合并工程185文件即新正式工程内容，含暂停入口/界面/继续取消二次确认/跨帧Reset事务/唯一ResetGate/READY最后开放/Bullet子步门禁与独立核验/SafeStop显式重试/abortAll微信修复，生产调用路径ProductionAssembly→topHitBurstActionParams实证接线。本轮零代码修改。
- 正式工程工作目录已切换：否，待用户Windows执行（本机Linux无用户D盘正式目录、Creator无Linux版）。切换包与逐步说明已备，见《切换与回滚说明》；用户完成切换并回传ready/qi截图前不写已切换。
- Creator构建已通过：复用证据。用户Windows Creator 3.8.6已对同内容合并包构建成功14s（MERGE-001构建记录，HEAD 8519023f），本轮交付ZIP逐文件内容与该包完全一致；本轮未新构建，不冒充。
- 微信开发者工具模拟器已通过：复用证据（同上，ready=true qi=30、暂停入口在）。
- 真机是否重新验证：本轮未重新验证；复用RESTART E4真机15项全对（同代码内容）。
- 是否发布：未发布、未提审。
## 基线与备份
见《基线与备份核验报告》：合并ZIP 1327687字节/SHA d50336aa/185文件、历史快照10034302字节/SHA b20a783a/880文件复算一致；备份10034302字节同哈希、恢复演练880文件逐文件一致。用户Windows当前正式目录状态UNVERIFIED，切换前须核对快照外新增内容，有新增先停。
## 185映射
见《185文件逐项映射清单》：同路径相同33、同路径替换2、归档保留98、归档扩展副本9、新增43，合计185。正式880未进入185的747个为library505+temp233+extensions9（构建缓存/旧扩展副本），全部保留在完整备份中不删除，见处置清单。
已知瑕疵如实保留：archive/extensions docs下9个中文文件名在合并包内为乱码编码（归档不参与编译，MERGE-001已验收包即如此），本轮不改以免破坏已验收哈希；正式美术/关卡阶段另行处理。
## 冻结与回归
见《冻结规则核对报告》全PASS。回归新鲜重跑：E2 73/73、R3 66/66（日志regression-*.log），机器门禁GATE-EXIT 0，负向注入（qiInitial改99）门禁exit1被抓。E3/E4/构建复用依据：交付内容与已验收/已构建/已真机验证包逐文件哈希一致，任务书§七允许复用。
## 构建包体（复用MERGE-001同内容构建）
总量4.14MB、主包2.28MB（≤3.5MB目标、≤4MB硬限）、resources1.36MB、cocos-js/assets约459KB含Bullet WASM、chunks约52KB；game.json landscapeRight、三段分包、无空workers、无分离引擎plugins。构建产物SHA未在MERGE-001记录，本轮标UNVERIFIED不编造；用户切换后重新构建时补记。
## 交付物
formal-activated-001.zip 1311863字节 SHA256 241535a2b3d15728b6a7d663022fbf895c37a5868a31b3801f381b12591bf1b7（185文件，逐文件内容=合并包，仅顶层名不同）。
## 检察官十条核对表
1. 逐文件逐行查：185逐项映射+880处置逐项、ProductionConfig/MotionSystem关键行grep，结果见清单与冻结报告。
2. 证据来源：哈希/文件数脚本复算（E2级）；构建/模拟器/真机为用户Windows实测复用（E3/E4级，注明复用）；Windows目录切换UNVERIFIED。
3. 失败分支追问：备份恢复失败则停、映射冲突则停、门禁失败不推送、切换失败回滚备份，见切换与回滚说明。
4. 失败不被覆盖：负向注入日志独立保留exit1；UNVERIFIED项不被PASS覆盖。
5. 失败向上传播：Reset失败SafeStop/READY关闭为既有已验收实现，E2覆盖。
6. 异常二次抛错：本轮零代码修改；既有abortAll修复已真机验证。
7. 测试替身层级：E2替身仅在Bullet/Cocos边界，证明逻辑不证明真机，已注明。
8. 参数裁决依据：OPEN-14裁决数值唯一来源ProductionConfig，逐项grep。
9. 状态完整生命周期：READY/ResetGate/pause为已验收实现，本轮未改。
10. 生产测试共用实现：E2驱动真实生产模块；诊断不在assets。
机器门禁脚本退出码：0（activate-gate.log）；负向注入退出码：1。
本轮机制新增：无新机制；沿用检察官表+机器门禁+台账。
