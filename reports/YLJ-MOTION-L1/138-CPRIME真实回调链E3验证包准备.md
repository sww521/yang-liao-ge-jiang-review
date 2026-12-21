# 报告138 C′真实回调链E3验证包准备（YLJ-CPRIME-CREATOR-BULLET-CALLBACK-E3-001）

- 基线：50385d1e1b6a2d5d0dddd4f8c81305b94296d346；用户2026-12-21明确授权开始。
- 证据等级纠正：Creator 3.8.6+Bullet真实回调链=E3；微信=E4；玩家=E5。此前CURRENT-STATUS称E4已修正。
- 本轮只准备包+E2自检，未启动Creator，E3实测待用户亲测回传日志后判定；不宣称E3通过。

## 实施（只改隔离工程适配层+静态测试+指南）
- `CocosBulletCPrimeAdapter.ts`：新增J键独立入口（F=39轮/G/H不复用，FORMAL_RUN_AUTHORIZED未改）；cbSupport专用接收端（不用PrepDriver运动）；boundHandlers保存代次闭包；deliverContact/activeSupport共用驱动与cbSupport；日志名CPRIME-CALLBACK-E3-log.txt自动下载；运行期B键防误触导出。
- 场景A：当前代次真实物理3循环（分离→落下等Enter上限90步→Stay12步→快照→抬离等Exit上限30步），每循环CB-CYCLE含delta/snapMid/双diagnostics/verdict。
- 场景B：代次切换同collider uuid、registryVersion切换；旧闭包enter、旧身份dispatch新门、支撑建立后旧闭包exit三项受控注入（controlled-injection，明确非Bullet真实排队迟到回调），四标志全false+状态不变+新合法真实接触映射platform-1。
- 场景C：源头gate与接收端support registryVersion错位受控dispatch（mock-mismatched-support），源头查询/读速发生、接收端拒绝后colliderMap/映射零增。
- 场景D：接收端换回同代次support（test-only标注），真实落下循环恢复。
- 日志CB-BEGIN/CB-GENERATION/CB-CYCLE/CB-INJECT/CB-SCENARIO/CB-END：runId/creatorVersion(VERSION实读)/物理配置/collider.uuid/双身份/四标志/前后快照/判定；Bullet后端日志标UNVERIFIED，须用户项目设置截图确认（报告112截图为历史环境证据，不冒充本轮）。

## E2自检（原始输出raw/138-callback-e3-prep-e2-raw.txt，14784字节，SHA256 ecb65c2435e857581c592e43a5529db465a6c2041a74b29d97918b9dbcea2de9）
- 身份专项48/48、回归73/73、静态86/86（含新增cb-*五项），exit=0。
- 适配器TS transpile SYNTAX-OK（本地typescript，非Creator编译，E1）。

## Gemini（带完整背景，gemini-3.5-flash-lite）
- 采纳：传送清零速度、等事件兜底步数、注入source打标、C错位诚实标注、运行期防误触。
- 未采纳：任一步失败冻结挂起（改继续跑完收集全部证据，用户只跑一轮）；画面UI强显日志（自动下载历轮已验证，B键兜底重导出）。

## 测试包与操作
- ZIP本地hidden_files/cprime-e3-prep-001/yang-liao-ge-jiang-CPRIME-E3-PREP-001.zip，69555字节，SHA256 84c5e81023a2fea18ced16cfd0b0c60d67b34f495e6991b69ac566f8c6a8360f，未入仓二进制。
- 用户：停旧预览删旧工程→新文件夹解压→Creator打开→CPrimePrep.scene→项目设置物理=Bullet截图→编辑器预览→点画面只按一次J（禁F/G/H）→自动下载日志+截图发回。

## 边界
- 未改MotionCPrime/ActionManager/冻结语义/39轮/历史判定/UUID FAIL；未触正式工程；E3待亲测、E4/E5未验证、正式集成未授权、玩家可玩无新增。
