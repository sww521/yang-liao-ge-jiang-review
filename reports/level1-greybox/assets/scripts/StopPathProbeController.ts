// YLJ006 DIAG07 stop-path controller (stage 2, plan section 5).
// Press 4 = read back previous formal round (no arming).
// Press 3 = arm this formal round (S1/S2), strict order:
// uniqueness check -> START -> index append -> ARM -> armed=true.
// R1 presses 4 only, never 3. One readback + one arm attempt per
// Preview launch. Does NOT modify GreyboxMain, does NOT talk to
// Probe05, does NOT call any editor stop interface.
import { _decorator, Node, input, Input, EventKeyboard,
  KeyCode } from 'cc';
import { StopPathProbeTarget, Diag07Context, Diag07Storage,
  DIAG07_WITNESSES, DIAG07_INDEX_CAPACITY, diag07Storage,
  diag07IndexKey, diag07RunKey, diag07ReadbackKey,
  diag07PredeterminedKeys, diag07ReadIndex, diag07SerializeIndex,
  diag07ParseSlot, diag07WriteAndVerify, diag07ReadRecord,
  diag07DeriveState } from './StopPathProbeTarget';
const { ccclass } = _decorator;

@ccclass('StopPathProbeController')
export class StopPathProbeController extends StopPathProbeTarget {
  private readbackDone = false;
  private armAttempted = false;
  private readerSessionTag = '';
  // Test seam.
  runIdFactory: () => string = () => this.genRunId();

  onLoad() {
    this.witnessId = 'controller';
    const ctx: Diag07Context = { runId: '', armed: false };
    this.initContext(ctx, 'controller');
    this.enterMarker('load');
    this.readerSessionTag = `reader-${this.utcTs()}-${this.rand4()}`;
    // Create witness-a / witness-b: inactive + detached ->
    // addComponent -> inject shared ctx -> attach -> activate.
    const parent = this.node.parent ?? this.node;
    for (const wid of ['witness-a', 'witness-b']) {
      const node = new Node(`StopPathProbe-${wid}`);
      node.active = false;
      const comp = node.addComponent(StopPathProbeTarget);
      comp.storageFactory = this.storageFactory;
      if (!comp.initContext(ctx, wid)) {
        console.log(`[DIAG07] DIAG-ERROR where=inject witnessId=${wid}`);
      }
      parent.addChild(node);
      node.active = true;
    }
    input.on(Input.EventType.KEY_DOWN, this.onKey, this);
    console.log('[DIAG07] READY press=4:capacity-check+readback-previous press=3:arm-formal-round note=click-game-view-first S1-press4-first-check-remaining>=2 R1=press4-only');
  }

  onDestroy() {
    // Entry marker + own lifecycle segment first (base), then
    // unregister input. Never clears ctx.armed.
    super.onDestroy();
    try { input.off(Input.EventType.KEY_DOWN, this.onKey, this); }
    catch (e) {
      console.log(`[DIAG07] DIAG-ERROR where=input-off error=${String(e)}`);
    }
  }

  private onKey(e: EventKeyboard) {
    try {
      if (e.keyCode === KeyCode.DIGIT_4) {
        if (this.readbackDone) {
          console.log('[DIAG07] KEY_IGNORED key=4 reason=readback-already-done');
          return;
        }
        this.readbackDone = true;
        this.readbackPrevious();
      } else if (e.keyCode === KeyCode.DIGIT_3) {
        if (this.armAttempted) {
          console.log('[DIAG07] KEY_IGNORED key=3 reason=arm-already-attempted');
          return;
        }
        this.armAttempted = true;
        this.arm();
      }
    } catch (err) {
      console.log(`[DIAG07] DIAG-ERROR where=onKey error=${String(err)}`);
    }
  }

  private utcTs(): string {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}`
      + `${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}`;
  }
  private rand4(): string {
    return Math.floor(Math.random() * 0x10000)
      .toString(16).padStart(4, '0');
  }
  private genRunId(): string {
    return `YLJ006-DIAG07-${this.utcTs()}-${this.rand4()}`;
  }

  // ---------- arming (plan 5.4.1 + 5.4.2) ----------
  arm(): boolean {
    const storage = this.storageFactory();
    const ctx = this.ctx as Diag07Context;
    let runId = '';
    let judge: ReturnType<typeof diag07ReadIndex>['judge'] | null = null;
    for (let attempt = 0; attempt < 10 && !runId; attempt++) {
      const cand = this.runIdFactory();
      const idx = diag07ReadIndex(storage);
      judge = idx.judge;
      if (judge.status === 'corrupt' || judge.status === 'conflict'
          || judge.status === 'read_error') {
        // Never treat as empty index; abort before any write.
        console.log(`[DIAG07] ARM_ABORT reason=index-${judge.status} detail=${judge.reason} slot0Raw=${idx.slots[0].raw} slot1Raw=${idx.slots[1].raw}`);
        return false;
      }
      if (judge.entries.length >= DIAG07_INDEX_CAPACITY) {
        console.log(`[DIAG07] ARM_ABORT reason=index-capacity entries=${judge.entries.length} capacity=${DIAG07_INDEX_CAPACITY}`);
        return false;
      }
      if (judge.entries.some(en => en.runId === cand)) {
        console.log(`[DIAG07] RUNID_CHECK runId=${cand} conflict=index-history`);
        continue;
      }
      let conflict = false;
      for (const key of diag07PredeterminedKeys(cand)) {
        let v: string | null;
        try { v = storage.getItem(key); }
        catch (e) {
          console.log(`[DIAG07] RUNID_CHECK runId=${cand} key=${key} readError=${String(e)} conflict=unknown`);
          conflict = true; break;
        }
        if (v !== null) {
          console.log(`[DIAG07] RUNID_CHECK runId=${cand} key=${key} exists=true conflict=true`);
          conflict = true; break;
        }
      }
      if (conflict) continue;
      runId = cand;
      console.log(`[DIAG07] RUNID_CHECK runId=${runId} checkedKeys=20 indexStatus=${judge.status} indexGen=${judge.gen} history=${judge.entries.length} conflict=false`);
    }
    if (!runId || !judge) {
      console.log('[DIAG07] ARM_ABORT reason=runid-conflict-retry-limit');
      return false;
    }
    ctx.runId = runId;
    const remaining = DIAG07_INDEX_CAPACITY - judge.entries.length;
    if (remaining < 2) {
      console.log(`[DIAG07] CAPACITY_WARN runId=${runId} remaining=${remaining} note=S1-needs-remaining>=2`);
    }
    // Step 2: START (only fields known now).
    const startRaw = JSON.stringify({ schema: 'diag07-v1', runId,
      event: 'START', witnessIds: DIAG07_WITNESSES,
      uniqueness: { checkedKeys: 20, indexStatus: judge.status,
        indexGen: judge.gen, historyCount: judge.entries.length,
        remainingCapacity: remaining,
        plannedAppendSlot: judge.targetSlot },
      epochMs: Date.now(), iso: new Date().toISOString() });
    const startRes = diag07WriteAndVerify(storage,
      diag07RunKey(runId, 'START'), startRaw);
    console.log(`[DIAG07] START_WRITE runId=${runId} ok=${startRes.ok} stage=${startRes.stage} error=${startRes.error}`);
    // Step 3: index append (skipped when START failed).
    let append: any = { status: 'not_attempted' };
    if (startRes.ok) {
      const newEntries = [...judge.entries,
        { runId, appendedAtEpochMs: Date.now() }];
      const newGen = judge.gen + 1;
      const raw = diag07SerializeIndex(newGen, newEntries);
      const targetKey = diag07IndexKey(judge.targetSlot);
      const wr = diag07WriteAndVerify(storage, targetKey, raw);
      let verify = 'not_attempted';
      if (wr.ok) {
        let back: string | null = null; let readError = '';
        try { back = storage.getItem(targetKey); }
        catch (e) { readError = String(e); }
        const parsed = diag07ParseSlot(judge.targetSlot, back, readError);
        verify = parsed.state === 'valid' && parsed.gen === newGen
          && parsed.entries.some(en => en.runId === runId)
          ? 'ok' : `failed:${parsed.state}:${parsed.error}`;
      }
      append = { status: wr.ok && verify === 'ok' ? 'ok' : 'failed',
        slot: judge.targetSlot, genAfter: newGen,
        writeStage: wr.stage, writeError: wr.error, verify };
      console.log(`[DIAG07] INDEX_APPEND runId=${runId} slot=${judge.targetSlot} genAfter=${newGen} status=${append.status} verify=${verify}`);
    }
    // Step 4: ARM with actual results known now.
    const armedOutcome = startRes.ok && append.status === 'ok';
    const armRaw = JSON.stringify({ schema: 'diag07-v1', runId,
      event: 'ARM',
      start: { ok: startRes.ok, stage: startRes.stage,
        error: startRes.error },
      indexAppend: append,
      outcome: armedOutcome ? 'armed' : 'aborted',
      abortReason: armedOutcome ? ''
        : (!startRes.ok ? `start-${startRes.stage}` : 'index-append'),
      epochMs: Date.now(), iso: new Date().toISOString() });
    const armRes = diag07WriteAndVerify(storage,
      diag07RunKey(runId, 'ARM'), armRaw);
    console.log(`[DIAG07] ARM_WRITE runId=${runId} outcome=${armedOutcome ? 'armed' : 'aborted'} ok=${armRes.ok} stage=${armRes.stage} error=${armRes.error}`);
    if (!armedOutcome || !armRes.ok) {
      if (!armRes.ok) {
        console.log(`[DIAG07] ARM_WRITE_FAILED runId=${runId} stage=${armRes.stage} error=${armRes.error}`);
      }
      console.log(`[DIAG07] ARM_ABORT runId=${runId} armed=false note=aborted-round-excluded-from-judgement`);
      return false;
    }
    // Step 5: armed last, only when all four succeeded.
    ctx.armed = true;
    console.log(`[DIAG07] ARMED runId=${runId} armed=true note=run>=10s-then-normal-stop`);
    return true;
  }

  // Read-only capacity precheck: S1+S2 need two new index
  // slots. Press 4 before S1; remaining<2 means do NOT start
  // S1. After S1, remaining=1 is expected and S2 may use the
  // last slot (arm() only blocks at full capacity).
  capacityPrecheck(): { history: number; capacity: number;
      remaining: number; canStartPair: boolean;
      indexStatus: string } {
    const storage = this.storageFactory();
    const judge = diag07ReadIndex(storage).judge;
    const history = judge.entries.length;
    const remaining = DIAG07_INDEX_CAPACITY - history;
    const canStartPair = (judge.status === 'ok'
      || judge.status === 'empty') && remaining >= 2;
    console.log(`[DIAG07] INDEX_CAPACITY history=${history} capacity=${DIAG07_INDEX_CAPACITY} remaining=${remaining} canStartS1S2Pair=${canStartPair} indexStatus=${judge.status} note=remaining<2-do-not-start-S1-after-S1-remaining1-S2-may-use-last-slot`);
    return { history, capacity: DIAG07_INDEX_CAPACITY,
      remaining, canStartPair, indexStatus: judge.status };
  }

  // ---------- readback (plan 5.4.3) ----------
  readbackPrevious(): boolean {
    this.capacityPrecheck();
    const storage = this.storageFactory();
    const idx = diag07ReadIndex(storage);
    const judge = idx.judge;
    if (judge.status === 'empty') {
      console.log('[DIAG07] READBACK none reason=index-empty note=no-previous-round');
      return false;
    }
    if (judge.status !== 'ok') {
      console.log(`[DIAG07] READBACK aborted reason=index-${judge.status} detail=${judge.reason} slot0State=${idx.slots[0].state} slot0Raw=${idx.slots[0].raw} slot1State=${idx.slots[1].state} slot1Raw=${idx.slots[1].raw} note=not-guessing-latest-runId`);
      return false;
    }
    const skipped: any[] = [];
    let target = '';
    for (let i = judge.entries.length - 1; i >= 0; i--) {
      const rid = judge.entries[i].runId;
      const arm = diag07ReadRecord(storage, diag07RunKey(rid, 'ARM'));
      console.log(`[DIAG07] READBACK-ARM-CHECK runId=${rid} status=${arm.status} outcome=${arm.value?.outcome ?? ''}`);
      if (arm.status === 'read_error') {
        console.log(`[DIAG07] READBACK aborted reason=arm-read-error runId=${rid} error=${arm.error}`);
        return false;
      }
      if (arm.status === 'present' && arm.value?.outcome === 'armed') {
        target = rid; break;
      }
      skipped.push({ runId: rid, armStatus: arm.status,
        outcome: arm.value?.outcome ?? 'missing-or-corrupt' });
    }
    if (!target) {
      console.log(`[DIAG07] READBACK none reason=no-armed-round skipped=${JSON.stringify(skipped)}`);
      return false;
    }
    return this.readbackRun(storage, target, 'index', skipped);
  }

  // Operator-supplied runId: auxiliary only, never claimed as
  // index-verified (plan 5.4.3).
  readbackByOperatorRunId(runId: string): boolean {
    console.log(`[DIAG07] READBACK operator-supplied runId=${runId} note=index-not-verified`);
    return this.readbackRun(this.storageFactory(), runId,
      'operator-supplied', []);
  }

  private readbackRun(storage: Diag07Storage, target: string,
      source: string, skipped: any[]): boolean {
    const rbKey = diag07ReadbackKey(target);
    let existing: string | null;
    try { existing = storage.getItem(rbKey); }
    catch (e) {
      console.log(`[DIAG07] READBACK aborted reason=readback-key-read-error target=${target} error=${String(e)}`);
      return false;
    }
    if (existing !== null) {
      console.log(`[DIAG07] READBACK exists target=${target} raw=${existing} note=not-overwriting`);
      return false;
    }
    const suffixes = ['START', 'ARM'];
    for (const w of DIAG07_WITNESSES) {
      suffixes.push(`HB_FIRST_${w}`, `HB_${w}`);
    }
    for (const w of DIAG07_WITNESSES) {
      for (const ev of ['DISABLE', 'DESTROY']) {
        suffixes.push(`LC_${w}_${ev}_ATTEMPT`, `LC_${w}_${ev}_RESULT`);
      }
    }
    const rec: Record<string, any> = {};
    for (const suf of suffixes) {
      const key = diag07RunKey(target, suf);
      const r = diag07ReadRecord(storage, key);
      rec[suf] = r;
      console.log(`[DIAG07] READBACK-RAW target=${target} suffix=${suf} key=${key} status=${r.status} raw=${r.raw}`);
    }
    const witnesses: any = {};
    for (const w of DIAG07_WITNESSES) {
      const hbFirst = rec[`HB_FIRST_${w}`];
      const hb = rec[`HB_${w}`];
      witnesses[w] = {
        disable: diag07DeriveState(rec[`LC_${w}_DISABLE_ATTEMPT`],
          rec[`LC_${w}_DISABLE_RESULT`]),
        destroy: diag07DeriveState(rec[`LC_${w}_DESTROY_ATTEMPT`],
          rec[`LC_${w}_DESTROY_RESULT`]),
        disableLcSeq: rec[`LC_${w}_DISABLE_ATTEMPT`].value?.lcSeq ?? null,
        destroyLcSeq: rec[`LC_${w}_DESTROY_ATTEMPT`].value?.lcSeq ?? null,
        hbFirstStatus: hbFirst.status,
        hbStatus: hb.status,
        hbLastHbSeq: hb.value?.hbSeq ?? null,
        hbLastEpochMs: hb.value?.epochMs ?? null,
        hbWriteResult: hb.value?.writeResult ?? null,
        hbReadbackResult: hb.value?.readbackResult ?? null,
      };
    }
    const judgement = { schema: 'diag07-v1', targetRunId: target,
      source, readerSessionTag: this.readerSessionTag,
      skippedAborted: skipped,
      startStatus: rec.START.status, armStatus: rec.ARM.status,
      armOutcome: rec.ARM.value?.outcome ?? null,
      witnesses,
      note: 'no_attempt_evidence 仅表示存储中未观测到 ATTEMPT/RESULT 记录；回调入口是否出现须结合对应 Console 日志判断，不得仅凭存储缺失断言未观测到 CALLBACK_ENTER',
      epochMs: Date.now(), iso: new Date().toISOString() };
    console.log(`[DIAG07] READBACK-JUDGE ${JSON.stringify(judgement)}`);
    const wr = diag07WriteAndVerify(storage, rbKey,
      JSON.stringify(judgement));
    console.log(`[DIAG07] READBACK-WRITE target=${target} ok=${wr.ok} stage=${wr.stage} error=${wr.error}`);
    return wr.ok;
  }
}
