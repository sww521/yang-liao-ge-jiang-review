# R4 材质 localSetLayout 修复报告（2026-12-23）

## 判定
R3 微信开发者工具复测 FAIL（包缺陷，非用户操作）：摇杆/LOG/RESET 可见，地面/墙/箱子/羊全不见。
用户日志（evidence/e4-r3-wechat-log-excerpt.txt，runId MOVE-20261223080002-49a7，基础库 3.18.3）：
MATERIAL-OK effect=builtin-standard 后 ONLOAD-FAIL stage=boxes，
TypeError: Cannot read properties of undefined (reading 'localSetLayout')，
栈 setMaterial->_onMaterialModified->_onRebuildPSO->setSubModelMaterial。
即材质 initialize/setProperty 没抛错，挂到 MeshRenderer 触发引擎 PSO 重建时崩，
onLoad 在第一个箱子中断，羊/相机/灯/UI 正常逻辑没跑完（只剩兜底 UI）。
根因未完全定死（微信构建下运行时材质 pass 布局未就绪为最高嫌疑，编辑器预览正常）；
不瞎猜为已证实，修复按多层防御，是否消失以复测截图+LOG 为准。

## 修复（只改平台适配层 FoundationIsolation.ts，移动核心/冻结/GLB 零改）
1. 材质创建+挂载延后到 start()（渲染管线就绪后），onLoad 只排队 pendingMaterials。
2. 优先 builtin-unlit（pass/布局最少），失败再 builtin-standard。
3. 挂载前校验 material.passes[0].localSetLayout 存在，无效记 MATERIAL-INVALID 且绝不挂载。
4. setMaterial 单独 try/catch，失败记 MATERIAL-SET-FAIL+stack，绝不中断场景/物理/UI 构建。
5. box() 改为先建 BoxCollider/RigidBody/group-mask，再建 mesh 排队材质；
   材质失败时箱子仍有碰撞，不再出现无物理的半成品。
6. 挂载失败有界重试：每 30 帧重试、最多 10 次，仍失败记 MATERIAL-GIVEUP 并清队
   （箱子可能不可见但物理不受影响，日志可定位）。
7. 新增日志 MATERIAL-APPLY attempt/ok/fail/pending；RENDER-PROBE 增加 pendingMaterials。
Gemini-3.5-flash-lite 带完整背景参谋：采纳延后 start/unlit 优先/布局校验；
其建议的真实 .mtl 资产克隆更稳，但本机无编辑器生成原件、手写 effect UUID 未核实，
本轮不冒充采用，列为复测仍失败时的下一步（需在 Creator 里建材质资产后随包）。

## 证据
- E2 红 43/47 -> 绿 47/47（evidence/e4-r4-e2-red.txt / e4-r4-e2-output.txt），
  新增 E2-44 延后 start、E2-45 布局校验+unlit 优先、E2-46 碰撞先于材质、E2-47 有界重试。
- 变异 32/32 restoreHashMatch=true（evidence/e4-r4-mutation-output.txt；
  首跑 30/32，两条变异字符串含原词子串未被抓，已收紧后全过，如实记录）。
- T01-T15 全部 UNVERIFIED，E4/E5 未验证；未改正式工程/冻结/B1/B2a/R4 移动核心/参数/GLB；
  玩家可玩内容无新增，执行者不自宣通过。
