# YLJ006-RUN-END-PROBE-02B 方案 B 诊断

任务：用已验证可跨 PreviewInEditor 轮次保存的 sys.localStorage，
判断停止预览时 onDisable/onDestroy/emitRunEnd 是否真正执行、由哪个
回调触发、RUN-END 日志是否因日志通道关闭而丢失。
本轮是诊断，不是宣称修复完成。RUN-END 继续 UNVERIFIED。

## 基线（实施前核对，E1）

- GreyboxMain.ts 修改前 SHA256 `5da62d9dca5b9bdcf39a74082723a1f29cdbcc1032a57e1371a26c6565d165b3`
  （存储探针版）；ZIP 修改前 28745 字节，SHA256
  `f2731695612937559dedb12546be60fd3743cf2c291b3a05805415ef1e5fcd04`。
- 前置证据：YLJ006-LOCALSTORAGE-PROBE-01 两轮实测（E3）证明
  sys.localStorage 独立键跨预览轮次可写可读（第二轮 READ_SUCCESS
  raw=第一轮 probeId）；RUN-END 仍 0 条。
- B-A 完整保留：angularFactor=(0,0,0)、rotation=visualOnly、
  实心平台 top=1.5 bottom=0.0、input.off 六条解绑均在。

## 实现（仅 GreyboxMain.ts 诊断段）

- 独立键 `YLJ006_RUN_END_RECORD`，记录为 JSON：
  {marker:"YLJ006_RUN_END_RECORD_V1", runId, reason, endedAt(ISO)}。
- emitRunEnd(reason)：先打 CALLBACK_ENTER；已记录过则打
  CALLBACK_SKIP_DUPLICATE 并返回（第一次 reason 保留、不覆盖）；
  否则置 runEndLogged=true 后在回调内同步 setItem（无定时器/延迟/
  异步），打 WRITE_SUCCESS/WRITE_FAILED，再保留原 RUN-END Console 输出。
- onLoad：先 runEndProbeRead() 读上一轮记录（在 RUN-BEGIN 之前），
  校验 marker/runId/reason，输出 READ_SUCCESS（带 prevRunId/
  prevReason/raw）/READ_EMPTY/READ_FAILED，读后 removeItem 清理
  （cleaned=true/false 如实报告），再走 RUN-BEGIN 与原流程。
- 读/写/清理各自 try/catch 隔离：存储失败只打日志，不影响游戏
  逻辑、输入解绑与生命周期。存储探针 storageProbe() 原样保留。
- 日志标识：[RUN-END-PROBE] CALLBACK_ENTER / CALLBACK_SKIP_DUPLICATE /
  WRITE_SUCCESS / WRITE_FAILED / READ_SUCCESS / READ_EMPTY /
  READ_FAILED，均带 runId，可区分上一轮与当前轮。
  「预览环境初始化完毕」不作为 RUN-END（至多 PREVIEW-RESET-OBSERVED）。
- 修改后 GreyboxMain.ts SHA256
  `50282f4100611e1fdeca2ed76a4181a4c7e06980b84375004f6acd41ea94a675`。
- 未改：B-A 物理、羊模型/碰撞/场景/Prefab、移动/跳跃/重力/玩法、
  RUN-BEGIN/runId 生成、六条 input.off。未触碰 YLJ-001/002/003、
  C11、C12、D1；未迁移正式工程；未顺便处理其他问题。

## Creator 3.8.6 两轮实测步骤（用户 Windows 执行）

1. 删旧解压文件夹，解压本 ZIP，Creator 打开工程，双击
   Level1RingIsland 场景，确认物理后端 Bullet。
2. 第一轮：清 Console，点 ▶。应先见 [RUN-END-PROBE] READ_EMPTY
   （首次无旧记录）或 READ_SUCCESS（更早轮次残留），随后 RUN-BEGIN，
   记下本轮 runId。移动/跳跃/顶木箱确认 B-A 无退化。点 ■ 停止预览，
   复制 Console 日志存 txt（第 1 轮；停止瞬间日志可能不全，原样保留）。
3. 第二轮：不清工程数据，清 Console，再点 ▶。看最前面
   [RUN-END-PROBE] READ 行：
   - READ_SUCCESS 且 prevRunId=第一轮 runId、prevReason 为
     onDisable 或 onDestroy = 第一轮至少该回调执行到了同步写入位置；
   - READ_EMPTY = 未读到记录，不能直接断言回调未执行，须结合
     第一轮 WRITE 行与异常分析；
   - READ_FAILED/WRITE_FAILED 附 error 原文回传。
   点 ■ 停止，复制日志存 txt（第 2 轮），两轮一起回传。
4. 有红字原样截图，不改代码。

## 证据边界

- 第二轮读到上一轮 runId+reason，只能证明对应回调执行到了同步
  存储写入成功的位置；不能证明全部生命周期行为正常，不能证明
  微信真机一致。未读到不能直接证明回调未执行（存储不可用、写入
  失败、环境清理等须先排除；本探针 WRITE_FAILED/READ_FAILED 与
  cleaned 字段为此留痕）。
- removeItem 与 getItem/setItem 同属 sys.localStorage 接口，但跨轮
  实测只证明过 get/set；清理是否生效以 cleaned 字段与第三轮
  READ_EMPTY 为准，当前 UNVERIFIED。
- 当前等级：E1 静态自查；E2 无；E3 本版未实测 UNVERIFIED。
  完成后停止，等待 ChatGPT 审查，不自行推进其他任务。

## 完整 diff（GreyboxMain.ts，修改前→修改后）

```diff
--- a/assets/scripts/GreyboxMain.ts
+++ b/assets/scripts/GreyboxMain.ts
@@ -56,6 +56,10 @@
 
   onLoad() {
     const ps: any = PhysicsSystem.instance;
+    // YLJ006-RUN-END-PROBE-02B: read the previous preview round's
+    // RUN-END record BEFORE this round's RUN-BEGIN, then clean it up
+    // so it can never be mistaken for this round's end record.
+    this.runEndProbeRead();
     this.log('RUN-BEGIN', 'stage=1 formalScene=Level1RingIsland backendMustBe=Bullet builtinRun=INVALID');
     this.storageProbe();
     if (ps) { ps.autoSimulation = true; ps.fixedTimeStep = 1 / 60; ps.maxSubSteps = 4; }
@@ -94,9 +98,60 @@
       console.log(`[STORAGE-PROBE] WRITE_FAILED probeId=${probeId} key=${key} raw=${probeId} error=${e}`);
     }
   }
+  // YLJ006-RUN-END-PROBE-02B (scheme B diagnostic, NOT a claimed fix):
+  // sys.localStorage cross-round persistence was proven by
+  // YLJ006-LOCALSTORAGE-PROBE-01 (E3). emitRunEnd synchronously writes
+  // this round's end record inside the lifecycle callback itself (no
+  // timer / deferred / async), so the next preview round can tell
+  // whether onDisable/onDestroy actually ran even if the RUN-END
+  // console line was lost with the PreviewInEditor log channel.
+  // First callback wins: a later callback never overwrites the first
+  // reason. All storage access is exception-isolated.
+  private runEndProbeRead() {
+    const key = 'YLJ006_RUN_END_RECORD';
+    let raw: string | null = null;
+    try {
+      raw = sys.localStorage.getItem(key);
+    } catch (e) {
+      console.log(`[RUN-END-PROBE] READ_FAILED runId=${this.runId} key=${key} raw=null error=${e}`);
+      return;
+    }
+    if (raw === null || raw === undefined || raw === '') {
+      console.log(`[RUN-END-PROBE] READ_EMPTY runId=${this.runId} key=${key} raw=${raw}`);
+      return;
+    }
+    let prevRunId = '', prevReason = '', valid = false;
+    try {
+      const rec = JSON.parse(raw);
+      prevRunId = String(rec?.runId ?? ''); prevReason = String(rec?.reason ?? '');
+      valid = rec?.marker === 'YLJ006_RUN_END_RECORD_V1' && prevRunId !== ''
+        && (prevReason === 'onDisable' || prevReason === 'onDestroy');
+    } catch (e) { valid = false; }
+    // Clean up after reading (valid or not) so a stale record is never
+    // mistaken for a later round's end record.
+    let cleaned = false;
+    try { sys.localStorage.removeItem(key); cleaned = true; } catch (e) { cleaned = false; }
+    if (valid)
+      console.log(`[RUN-END-PROBE] READ_SUCCESS runId=${this.runId} prevRunId=${prevRunId} prevReason=${prevReason} key=${key} cleaned=${cleaned} raw=${raw}`);
+    else
+      console.log(`[RUN-END-PROBE] READ_FAILED runId=${this.runId} key=${key} cleaned=${cleaned} raw=${raw} error=invalid-record`);
+  }
   private emitRunEnd(reason: string) {
-    if (this.runEndLogged) return;
+    console.log(`[RUN-END-PROBE] CALLBACK_ENTER runId=${this.runId} reason=${reason}`);
+    if (this.runEndLogged) {
+      console.log(`[RUN-END-PROBE] CALLBACK_SKIP_DUPLICATE runId=${this.runId} reason=${reason}`);
+      return;
+    }
     this.runEndLogged = true;
+    const key = 'YLJ006_RUN_END_RECORD';
+    const record = JSON.stringify({ marker: 'YLJ006_RUN_END_RECORD_V1',
+      runId: this.runId, reason, endedAt: new Date().toISOString() });
+    try {
+      sys.localStorage.setItem(key, record);
+      console.log(`[RUN-END-PROBE] WRITE_SUCCESS runId=${this.runId} reason=${reason} key=${key} raw=${record}`);
+    } catch (e) {
+      console.log(`[RUN-END-PROBE] WRITE_FAILED runId=${this.runId} reason=${reason} key=${key} raw=${record} error=${e}`);
+    }
     this.log('RUN-END', `stage=1 formalScene=Level1RingIsland previewStopped reason=${reason}`);
   }
   onDisable() { this.emitRunEnd('onDisable'); }
```
