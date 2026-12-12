# Q12业务验收收敛与Creator实测方案
## 七项矩阵
1爆发耗气 core.ts:52 Node通过 Creator待验;2爆发不返气 Sandbox.ts:235 Sandbox集成通过 Creator待验;3不占边沿 core:168 Node通过;4首次8 core:47 Node通过;5持续0 core:170 Node通过;6再结算7.5 core:169 Node通过;7冲量位移 Sandbox:238 Sandbox通过 Creator待验加固物破坏Creator待验。
## FI处置
01-05保留;06合并模块检查;07/10归档移除;08保留真实位移;09保留收益断言废弃门禁。
## Creator手册(零基础)
工程 D:\桌面文件\定点修复版\yang-liao-ge-jiang-v2-next-test,Creator3.8.6打开,双击assets/scenes灰盒场景(非anim-test),点顶部▶预览。A拉满松手看犟气归零羊冲刺;B爆发撞箱气不返箱位移;C普通顶首次+8持续不涨脱离再顶+7.5;D普通顶加固物不破爆发破;E输入链待实测。异常:截图+Console日志,停操作不改工程,发回证据。
## 风险停止
气返还/箱不移/输入无响应立即停保留截图日志。未知:加固物Creator表现、触摸链完整性。
## 第二轮补充
场景: assets/scenes/main.scene为灰盒,anim-test.scene为动画临时勿开。输入注册 Sandbox.ts:42-45 TOUCH_START/MOVE/END/CANCEL,onDown:181 onMove:211 onUp:216;源码已注册TOUCH事件,Creator桌面预览鼠标模拟触摸尚待实测。拉动方向由起点到当前点向量,松手onUp判定爆发/顶撞,接触释放由collideStep移出接触界。
证据索引: q12-fi09-real.mjs/fi09-pass.log qi15.5; q12-fi08-real.mjs/fi08-pass.log box.x5.2; fi01-full.log爆发污染。
Creator覆盖: 爆发耗气/撞箱不返/位移/加固物直接观察+UI数值; 首次8持续0再7.5需UI数值+Console; 输入链待实测。
手册: 打开工程→左侧assets/scenes双击main.scene→确认Hierarchy有Sandbox/Canvas→点顶部▶→预览窗口见羊/箱/UI→鼠标操作待验证;异常截图+Console复制日志停。
## 第三轮整改
场景事实:本地沙盒assets/scenes/main.scene(526B)+main.scene.meta存在,anim-test.scene动画临时;仓库未提交场景文件,属本地工程存在未提交。
手势事实 core:18移动>deadZone24锁定pull;core:22停留350ms hold;core:27未锁定松手=top普通顶撞;core:254满气拉距>260 armed爆发。源码判定:未锁定手势up=top;源码判定:移动>24px锁定pull;源码判定:满气拉距>260px armed。
鼠标模拟触摸:源码只证TOUCH事件注册,Creator桌面鼠标触发待实测,未验证。
FI08:fi08-run本地存在未进仓库,脚本仓库内不可独立复现,历史日志标记;FI09绝对路径依赖本地core.ts,仓库不可复现,executed清单非业务证明。
## 零基础手册展开
1双击Creator3.8.6图标;2打开工程选D:\桌面文件\定点修复版\yang-liao-ge-jiang-v2-next-test;3左侧资源管理器展开assets→scenes,双击main.scene(勿开anim-test);4确认Hierarchy有Canvas/Sandbox;5点顶部中间▶预览按钮;6预览窗口确认羊/木箱/犟气条显示,无则截图Console停。
普通顶:普通顶撞需羊朝向木箱有效接触,坐标未入库无法提供点击位置,预期羊小冲量顶箱,首次气+8。
拉动:按下拖动>24px后松开,预期羊沿方向滑行。
爆发:气满100时按下拖动>260px松开,预期气归零羊爆发冲刺撞箱箱位移气不返。
持续接触气不涨,脱离再顶+7.5。异常:截图预览+Console全文,停操作发回。
鼠标支持:待Creator实测(全手册统一)。普通顶撞方向:羊朝木箱方向,缺正式场景坐标,无法给出可靠现场点击位置,不猜测。
普通顶撞:需羊朝向木箱一侧有效接触;正式场景坐标未入库,无法提供可靠鼠标点击位置,待场景证据补齐。
拉动/爆发/普通顶撞鼠标步骤:Creator桌面鼠标模拟触摸尚未实测,暂不作为可执行指引;手势阈值24/260px为源码事实与鼠标支持区分。
待验证:当前尚无Creator桌面鼠标模拟触摸实测证据,本手册暂不提供可执行鼠标操作步骤,待实测后补充。
A/B/C为输入方式确认后待测项目,鼠标未实测前不可执行。业务预期保留,操作步骤删除。
