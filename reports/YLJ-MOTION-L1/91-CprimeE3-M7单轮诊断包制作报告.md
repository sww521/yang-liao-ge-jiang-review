# 报告91 C′ E3 M7单轮诊断包制作报告

- 任务：YLJ-CPRIME-E3-FIX-005 第三阶段前置（ChatGPT裁决：报告90阶段1—2通过、E2证据补齐通过、允许制作单轮诊断包、允许用户亲测M7-platform B r1一次不计有效；正式六轮尚未授权）
- 基线 HEAD：`cda69ef7d5d93f674ccb4246c0b2836018d263c0`（报告90 E2证据补齐）
- 状态：诊断包已制作，停等用户亲测1轮并回传自动下载日志；未启动Creator、未伪造E3
- 有效轮次：114/120不变，M10未闭合；C′是否胜过B未验证；真实持久化独立读回UNVERIFIED；玩家可玩内容无新增

## 诊断包

- 本地包：`hidden_files/cprime-e3-2026-12-20/yang-liao-ge-jiang-CPRIME-E3-TEST-PACK.zip`
- 仓内目标路径：`reports/yang-liao-ge-jiang-CPRIME-E3-TEST-PACK.zip`（ZIP二进制段须父代理浏览器上传覆盖并取回逐字节核对后才是最终HEAD；本报告文本段先行入仓，不得提前转交审查）
- 大小：136762字节；SHA256：`891af1a87ede84ebb2481cbeb86515fd856bcc9fed79ca4a09e631659db51db0`；65条目，顶层文件夹 `YLJ-CPRIME-E3/`，无 library/temp/node_modules 缓存
- 内容为报告90修复版源码（M7停用StepBlock+读回、六碰撞体清单、几何/真实接触字段拆分、supportVel只认supportedReal、contactSteps只认真实接触、CONTACT-EVENT记录），本轮仅更新包内亲测指南为单轮诊断版并同步驱动文件头注释，算法/报告79预登记参数/矩阵零改

## 队列与操作

- 待机不自动跑（入口 startQueue，非生命周期 start）；只按一次G跑 auto 诊断1轮：M7-platform、B、repeat=1、360步，不计有效；D/F禁用，单次启动锁，X中止
- 跑完自动下载 `E3-m7-diag1.txt`（Blob下载，真SHA256+EXPORT-BLOB-READBACK行），用户原样回传，不用手动另存控制台
- 包内指南 `00-先看我-E3亲测指南.md` 为零基础步骤：停旧预览→新文件夹解压→Creator 3.8.6打开MotionFixture→编辑器预览→STANDBY确认→只按一次G→等E3-DONE→回传下载文件；报红/自动跑/EXPORT-FAILED/E3-BLOCKED则停下拍照、不重跑不改文件

## 打包前自检（E1/E2）

- 包内源码核对：队列过滤 `M7-platform && arch==='B' && repeat===1`、`E3-m7-diag1.txt`、stepBlockActive、supportedReal、CONTACT-EVENT、EXPORT-BLOB-READBACK 均在包内；指南含单轮与自动下载说明
- 回归：`node e2-90/test90.mjs` 本次复跑 test90 PASS 15/15 exit0（与报告90证据一致，不重复宣称新证据）
- Gemini带完整背景实际调用，gemini-3.8-flash不可用降级3.6-flash；采纳打包清单（单次锁/D-F屏蔽/StepBlock读回/SHA咬合/顶层文件夹/清缓存）与停止条件清单；未采纳其浏览器无痕/UI按钮等与Creator编辑器预览不符的建议

## 诊断判定与停止条件（亲测日志回来后核）

须核：StepBlock active=false读回、角色落点y≈1.05、contactPlat真实事件证据、contactNormal方向、接触前supportVel=0、真实向上接触期间正确注入平台速度、接触解除supportVel清零、角色随平台真实移动、contactSteps与真实接触逐步一致、六碰撞体清单、SHA256与Blob读回。

任一成立即保留完整日志、停止后续六轮、不得改数据凑通过：法线方向与判断相反（normal.y<=0）、碰撞事件不触发、角色没有随平台移动、StepBlock未停用、接触前注入或解除后未清零、日志缺失/报红/导出失败。

## 未验证事项

- Creator 3.8.6+Bullet真实接触事件管线、法线约定、平台承载随行：UNVERIFIED，待本轮亲测日志
- 正式六轮补测未授权；M10闭合、C′胜B、真实持久化独立读回均未验证，不得宣称
