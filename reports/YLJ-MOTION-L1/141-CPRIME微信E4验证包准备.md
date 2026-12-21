# 报告141 C′微信E4验证包准备（YLJ-CPRIME-WECHAT-E4-001）

- 基线：eb1bedf282ee053ba07e86f24b3dcd7669499c8a（报告140 E3整体PASS）；用户2026-12-21正式授权E4。
- **判定：包已准备，E4-A开发者工具/E4-B真机均未执行（UNVERIFIED），待用户亲测回传日志判定。** E5未验证；正式集成未授权；玩家可玩无新增。

## 只改适配层（核心/冻结语义零改）
文件：`reports/YLJ-CPRIME-E3-PREP-001/project/assets/scripts/adapter/CocosBulletCPrimeAdapter.ts`、`tests/static-check-prep.mjs`、打开指南。未改ActionManager/MotionCPrime/SupportContactAdapter/CallbackIdentityGate/ContactDelivery/PrepDriver/场景/Prefab/Meta。
1. 触摸入口：TOUCH_START点屏启动A-D（保留J键Creator回归）；phase状态机standby→running→wait-bg→done防抖，运行中点屏不重入。
2. 环境入日志：E4-ENV/CB-BEGIN.env含Creator VERSION、sys.platform/os、wx.getSystemInfoSync（model/system/version/SDKVersion）、getAccountInfoSync；无wx如实wxPresent=false。
3. 前后台：game EVENT_HIDE/EVENT_SHOW记E4-LIFECYCLE+状态快照；A-D后E4-WAIT-BACKGROUND等用户切后台回来点屏收尾，hide→show完整才lifecycle=PASS，否则UNVERIFIED不冒充。
4. 日志导出：微信环境全量存sys.localStorage键YLJ-CPRIME-E4-LOG+wx.setClipboardData复制全量（失败降级摘要并记录clipboard结果）+console全量；浏览器Blob下载保留。日志名CPRIME-CALLBACK-E4-log.txt，EXPORT-SHA256同E3口径。
5. wx.showModal显示A-D判定与下一步（非微信环境静默跳过）。

## 证据边界（不变）
B旧闭包/C错位仍受控注入，非Bullet真实排队迟到；E4不包装为真机自然异常。Bullet后端仍须构建前项目设置截图。场景卸载/重进以代次切换（B）+前后台（lifecycle）覆盖，真实场景重载未单独验证，如实标注。

## E2自检（raw/141-wechat-e4-prep-e2-raw.txt，SHA256 7e166957…）
身份48/48、回归73/73、静态92/92（新增e4-touch-entry/env/lifecycle/export/phase五项，cb-log-name更新为E4名）。适配器括号平衡核对通过（非Creator编译，编译以用户构建为准）。

## Gemini（带完整背景，auto全503后钉gemini-3.5-flash-lite成功）
- 采纳：触摸防抖锁、剪贴板失败降级摘要+Storage全量、构建前核Bullet裁剪/AppID、零基础指南。
- 未采纳：showModal前后director.pause/resume（phase状态机已防重入，pause反扰前后台观测）；切后台手动pause物理（本包autoSimulation=false手动步进，wait-bg期无步进，无dt暴增路径）；竖屏锁定（本游戏横屏1280x720，指南写横屏）。

## 包与操作
ZIP 73545字节 SHA256 135822fc7b377ee3fb4926f34d01c5f2a72301c5dd4cb9f5a38c0ee1ce2e56e3（32条目，顶层文件夹，含指南）。用户：Creator构建微信小游戏（AppID测试号、横屏、Bullet截图）→开发者工具导入点屏跑+切后台收尾复制日志→真机扫码预览同流程粘贴日志+手机型号。禁止上传/发布正式版、禁按F/G/H。
