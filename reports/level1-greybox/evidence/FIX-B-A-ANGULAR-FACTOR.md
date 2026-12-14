# YLJ-006 修复第一步 B-A 交付报告（angularFactor 全冻结）

授权：仅 B-A。依据设计 YLJ006-FIX-DESIGN-03.md，几何复核最终版 Commit f201a0017009c447a2b919e2bce27a6c62267c34。
工程基线：YLJ-006 隔离灰盒当前版（GreyboxMain.ts 修改前 SHA256 e8469e6018456ced6dc9a195cb9b5d7217d0db6abaf05a62e341b3030a3c248a，ZIP 21858a9974de225da65b3588a8efc8dd51c9c77bf789b2532d5e5e1019fd0545）；实心平台与翻滚修复确认仍在（BUILD solidPedestal top=1.5 bottom=0.0、RUN-END 在 onDestroy）。

## 修改（仅 GreyboxMain.ts + 指南）
- L179：`angularFactor = new Vec3(0, 1, 0)` → `new Vec3(0, 0, 0)`，注释同步（胶囊绕 Y 对称，朝向由 visual 子节点独占，接触力矩不再扭转刚体）。
- BUILD 日志新增 `rotation=visualOnly`，angularFactor 值本身为运行时回读。
- update 注释同步；无每帧角速度清零、无 Transform 重置。
- WINDOWS-OPEN-GUIDE.md 回归①补 B-A 验收（朝向服从输入、euler x/y/z 恒 0）。
未改：A 视觉尺寸/位置、C squash、D 日志生命周期、场景、平台几何、碰撞体、跳跃/移动参数；未加 facing 诊断字段。未触碰 YLJ-001/002/003、C11/C12，未合并正式工程，未进 A-3/C-A。

## 证据等级
E1 静态自查见包外报告；E2 无；E3 B-A 版 Creator 实测 UNVERIFIED，待用户 Windows 3 轮回归（移动朝向/贴墙/木箱/站立/跳跃落地/euler 恒 0/翻滚保持/平台阻挡/不二段跳/RUN-END 截图）。
回滚：将 L179 改回 (0,1,0) 即恢复上一版行为。
