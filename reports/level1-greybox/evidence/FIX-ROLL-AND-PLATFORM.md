# YLJ-006 修复：羊体翻滚 + 绿色平台下方穿行

基线实测 Commit `51f90f3069ede8bf0ad1f3f03d5d47410df41fcc`，媒体 Commit `db17dc69d8f1f28aefc67b62eecc8734b3dd4dd8`。
证据：实测报告/原始日志/视频/截图（reports/ 下 YLJ006-STAGE1-*）。本修复仅 YLJ-006，未触碰 YLJ-001/002/003、C11/C12，未进第二阶段，未冻结数值（速度4.0/跳跃5.6仍候选）。

## 根因
1. 翻滚：Dynamic 胶囊未约束旋转，`setAngularVelocity(0)` 只清角速度、不复位已累积 pitch/roll，碰撞力矩使羊倾斜/侧躺/头朝下且不恢复（日志中心 y 降至 0.35 长期躺倒）。
2. 平台穿行：Platform 旧尺寸 5×0.5×5m、中心 y=1.25，底面 y=1.0、顶面 y=1.5，净空 1.0m < 羊胶囊总高 1.3m（r=0.35、cylH=0.6）；直立进入被底面顶翻，躺倒高约0.7m 后从下方穿过。非实体穿透、非高速隧穿。

## 修复（仅 GreyboxMain.ts + Level1RingIsland.scene）
1. 刚体 `angularFactor = Vec3(0,1,0)`：物理层冻结 X/Z 轴旋转保持直立，保留 Y 轴转向；删除每帧角速度清零（会误杀 Y 转向）。不每帧重置 Transform。
2. Platform 改实心台座：尺寸 5×0.5×5 → 5×1.5×5m，中心 y 1.25 → 0.75m，顶面保持 y=1.5m（跳跃/站立不变），底面 y=1.0 → 0.0m，净空 1.0m → 0（无下方通道，不可能顶翻/穿过/卡死）。场景文件与脚本 fallback 布局表同步。未缩小羊、未降跳跃、未关碰撞。
3. 诊断日志：BUILD 行回读 angularFactor 与平台顶/底；STATE/TICK 行新增 euler=(x,y,z)，回归时 x/z 应≈0。

## 关键尺寸（米）
| 项 | 修复前 | 修复后 |
|---|---|---|
| 羊胶囊 r/cylH/总高 | 0.35/0.6/1.3 | 不变 |
| Platform 尺寸 | 5×0.5×5 | 5×1.5×5 |
| Platform 中心 y | 1.25 | 0.75 |
| Platform 顶/底 y | 1.5/1.0 | 1.5/0.0 |
| 平台下净空 | 1.0 | 0 |

## 验证等级
- E1 静态：TypeScript 转译诊断、场景 JSON 校验、ZIP 解压 SHA256 校验（见包外报告）。
- E2 Node：本工程无 Node 套件，无。
- E3 Creator 3.8.6+Bullet：修复版尚未实测，UNVERIFIED。须用户 Windows 按 WINDOWS-OPEN-GUIDE 跑 3 轮独立回归（每轮重启预览、存完整 Console 日志+截图/视频）：连续移动转向相机、地面/Step1/Step2/Platform 顶站立、地面与平台跳跃落地、空中/贴墙不二段跳、贴平台侧面不能进入下方/翻倒/卡死、木箱交互；日志 euler x/z≈0、error 0。
