# YLJ006 RUN-END 生命周期最小修复

基线 Commit：7be9a7538fcbcda0319dcef8ab8155ae19e600be；调查报告 Commit：cf8d22096d11edfb4b1a309fea1b847262ef5cf1。
状态：E1 静态自查完成；E2 无；E3 修复版 Creator 实测 UNVERIFIED，待用户 Windows 验证，不自宣通过。

## 问题
B-A 三轮实测均有 RUN-BEGIN、无 RUN-END。原 RUN-END 唯一输出点在 onDestroy 首行，停止预览时可能未触发或日志通道已拆除（调查报告结论，根因未完全区分）。

## 修改（仅 GreyboxMain.ts 日志生命周期 + 指南 + 本报告）
- 新增 `private runEndLogged = false;`（L51）。
- 新增 `emitRunEnd(reason)`（L70-74）：已输出直接返回；首次先置 true 再经 log() 输出同一 runId 的 RUN-END，带 `reason=` 标记来源。每个 runId 至多一条。
- `onDisable()` 调用 `emitRunEnd('onDisable')`（L75），时机早于 onDestroy。
- `onDestroy()` 改调用 `emitRunEnd('onDestroy')`（L76-77），原 input.off 六条解绑完整保留（L78-83）。
- GreyboxMain.ts SHA256：修改前 1ab35bd4d41f9c14114dd154d1c9b5de5400c6ad2d5ce9a67e52a9015673393d → 修改后 5088d007ce1fd7c84c76bb2fc9495275d6bdf032ec8cae5040664183181ab2d7。
- WINDOWS-OPEN-GUIDE.md：停止预览后应恰好一条同 runId RUN-END 且带 reason，不得重复。

## 冻结范围未改（静态核对）
angularFactor=(0,0,0)、rotation=visualOnly、实心平台 solidPedestal top=1.5 bottom=0.0、RUN-BEGIN/runId 生成、场景、碰撞体、移动/跳跃/物理参数、squash/bob、视觉尺寸均未改。未触碰 YLJ-001/002/003 与冻结 C11/C12，未进 A-3/C-A，未合入正式工程。

## 用户验收（Creator 3.8.6 + Bullet）
全覆盖解压新包→打开工程→双击 Level1RingIsland→清 Console→点 ▶→移动跳跃贴墙顶箱→点 ■ 停止→截图 Console 尾部并复制全部日志。检查：RUN-BEGIN 恰好一条；停止后同 runId RUN-END 恰好一条，reason=onDisable 或 onDestroy；B-A 朝向/物理无退化。若仍缺失，提交日志分析，不擅自扩大修复。
