# 核心手感灰盒阶段盘点（2026-12-12）
版本：沙盒 yang-liao-ge-jiang-v2-next-test，最新提交 603d9dc6。
## 滑行冻结参数（core.ts CFG）
pullMax260 deadZone24 holdMs350 topCooldownMs650 topImpulse6 burstImpulse16 burstMs600 friction2.2 maxSpeed18 qiMax100 fieldQiCap40。未擅自修改[源码核对]。
## 系统状态
- 拉放滑行：源码已实现；Creator实测通过（用户确认滑行减速正常）。
- 顶撞转向：源码已实现（top+冷却）；Creator部分验证（木箱第一次动，后续连顶未验收）。
- 犟住蓄力：源码已实现（拉住停住转犟住）；Creator犟气显示已可见，增长未验收通过。
- 爆发：源码已实现A′/B；Creator未完整验收。
- 物理：木箱可推动逻辑在，接触范围紧；水域/斜坡力场在；穿透未系统验证。
- UI输入：双相机UI可见[Creator实测]；按钮冲突修复等实测，不能称根因修复。
- 动画：独立测试入口六段可播（intro开头分离资源问题）；正式灰盒场景未接入羊动画，仍占位几何。intro不进首版，开场idle。
## 不能称完成
犟气增长、木箱连顶、按钮冲突、爆发完整链、动画正式接入、微信/真机。
## 下一步顺序
犟气增长验收→木箱连顶→按钮实测→爆发链→动画接入灰盒（idle/sprint/charge优先）。
