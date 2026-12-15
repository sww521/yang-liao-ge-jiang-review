// YLJ006 lifecycle positive-control controller (PLAN-03).
// Independent test scene only. Press 1 = test A (disable component),
// press 2 = test B (destroy node). One test per Preview launch.
// Does NOT modify GreyboxMain, does NOT talk to Probe05, does NOT
// call any editor stop interface. Readback completes while Preview
// is still running.
import { _decorator, Component, Node, input, Input, EventKeyboard,
  KeyCode, sys } from 'cc';
import { LifecycleProbeTarget, LcpcContext, LCPC_EVENTS, lcpcKey,
  lcpcWriteEvent, lcpcDeriveState } from './LifecycleProbeTarget';
const { ccclass } = _decorator;

const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms));

@ccclass('LifecycleProbeController')
export class LifecycleProbeController extends Component {
  private started = false;

  onLoad() {
    input.on(Input.EventType.KEY_DOWN, this.onKey, this);
    console.log('[LCPC] READY press=1:testA-disable press=2:testB-destroy note=click-game-view-first');
  }
  onDestroy() {
    input.off(Input.EventType.KEY_DOWN, this.onKey, this);
  }

  private onKey(e: EventKeyboard) {
    const test = e.keyCode === KeyCode.DIGIT_1 ? 'A'
      : e.keyCode === KeyCode.DIGIT_2 ? 'B' : null;
    if (!test) return;
    if (this.started) {
      console.log(`[LCPC] KEY_IGNORED key=${test} reason=one-test-per-launch`);
      return;
    }
    this.started = true;
    this.run(test).catch(err =>
      console.log(`[LCPC] DIAG-ERROR where=run error=${String(err)}`));
  }

  private genRunId(): string {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    const ts = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`
      + `${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
    const rand = Math.floor(Math.random() * 0x10000)
      .toString(16).padStart(4, '0');
    return `YLJ006-LCPC-${ts}-${rand}`;
  }

  // Strict key-existence check over ALL 7 event keys:
  // getItem(key) !== null means the key exists (empty-string value
  // is still a conflict). Read exception = uniqueness unconfirmed.
  private checkRunId(runId: string): boolean {
    for (const ev of LCPC_EVENTS) {
      let v: string | null;
      try { v = sys.localStorage.getItem(lcpcKey(runId, ev)); }
      catch (e) {
        console.log(`[LCPC] RUNID_CHECK runId=${runId} event=${ev} readError=${String(e)} conflict=unknown`);
        return false;
      }
      if (v !== null) {
        console.log(`[LCPC] RUNID_CHECK runId=${runId} event=${ev} exists=true conflict=true`);
        return false;
      }
    }
    console.log(`[LCPC] RUNID_CHECK runId=${runId} checkedKeys=7 conflict=false`);
    return true;
  }

  private async run(test: 'A' | 'B') {
    let runId = '';
    for (let i = 0; i < 10 && !runId; i++) {
      const cand = this.genRunId();
      if (this.checkRunId(cand)) runId = cand;
    }
    if (!runId) {
      console.log('[LCPC] TEST_ABORT reason=runid_conflict');
      return;
    }
    const ctx: LcpcContext = { runId, testId: test, seq: { n: 0 },
      startedAtMs: Date.now(), probeArmed: false,
      flags: { onLoad: false, onEnable: false,
               onDisable: false, onDestroy: false } };
    console.log(`[LCPC] TEST_BEGIN test=${test} runId=${runId}`);
    lcpcWriteEvent(ctx, 'START', { startedAt: new Date().toISOString() });
    try {
      sys.localStorage.setItem(`YLJ006_LCPC_LAST_${test}`, runId);
    } catch (e) {
      console.log(`[LCPC] DIAG-ERROR where=pointer error=${String(e)}`);
    }

    // Init sequence: inactive + detached node -> addComponent ->
    // inject all context -> arm last -> attach -> activate last.
    const node = new Node('LifecycleProbeTargetNode');
    node.active = false;
    const target = node.addComponent(LifecycleProbeTarget);
    if (ctx.flags.onLoad || ctx.flags.onEnable) {
      console.log('[LCPC] TEST_ABORT reason=callback_before_inject');
      return;
    }
    if (!target.initContext(ctx)) {
      console.log('[LCPC] TEST_ABORT reason=inject_failed');
      return;
    }
    ctx.probeArmed = true;
    console.log(`[LCPC] INJECT_OK runId=${runId} armed=${ctx.probeArmed}`);
    const parent = this.node.parent ?? this.node;
    parent.addChild(node);
    node.active = true;

    await wait(500);
    const baseline = ctx.flags.onEnable && node.isValid
      && target.isValid && target.enabled && node.active;
    console.log(`[LCPC] BASELINE test=${test} onLoad=${ctx.flags.onLoad} onEnable=${ctx.flags.onEnable} enabled=${target.enabled} nodeValid=${node.isValid} compValid=${target.isValid} active=${node.active} ok=${baseline}`);
    if (!baseline) {
      console.log('[LCPC] TEST_ABORT reason=baseline_not_observed');
      ctx.probeArmed = false;
      return;
    }

    let actionConfirmed = false;
    if (test === 'A') {
      console.log(`[LCPC] CONTROL_DISABLE_BEGIN enabledBefore=${target.enabled}`);
      target.enabled = false;
      await wait(500);
      actionConfirmed = target.enabled === false;
      console.log(`[LCPC] CONTROL_DISABLE_DONE enabledAfter=${target.enabled} nodeValid=${node.isValid} compValid=${target.isValid} active=${node.active}`);
    } else {
      console.log(`[LCPC] CONTROL_DESTROY_BEGIN nodeValidBefore=${node.isValid} enabledBefore=${target.enabled}`);
      node.destroy();
      await wait(500);
      if (node.isValid) await wait(1000);
      actionConfirmed = !node.isValid;
      console.log(`[LCPC] CONTROL_DESTROY_DONE nodeValidAfter=${node.isValid} compValid=${target.isValid} enabledAfter=unavailable_destroyed`);
    }

    // Fixed-order readback while Preview still running.
    const order = ['START', 'TARGET_ENABLE', 'DISABLE_ATTEMPT',
      'DISABLE_RESULT', 'DESTROY_ATTEMPT', 'DESTROY_RESULT'];
    const rec: any = {};
    for (const ev of order) {
      const key = lcpcKey(runId, ev);
      let raw: string | null = null; let readError = '';
      try { raw = sys.localStorage.getItem(key); }
      catch (e) { readError = String(e); }
      console.log(`[LCPC] READBACK-RAW runId=${runId} event=${ev} key=${key} readError=${readError} raw=${raw}`);
      if (readError) rec[ev] = { status: 'read_error', error: readError };
      else if (raw === null || raw === undefined)
        rec[ev] = { status: 'missing' };
      else if (raw === '')
        rec[ev] = { status: 'corrupt', error: 'empty-string-value' };
      else {
        try { rec[ev] = { status: 'present', value: JSON.parse(raw) }; }
        catch (e) { rec[ev] = { status: 'corrupt', error: String(e) }; }
      }
    }
    const disable = lcpcDeriveState(rec.DISABLE_ATTEMPT, rec.DISABLE_RESULT);
    const destroy = lcpcDeriveState(rec.DESTROY_ATTEMPT, rec.DESTROY_RESULT);
    const dSeq = rec.DISABLE_ATTEMPT.value?.seq;
    const xSeq = rec.DESTROY_ATTEMPT.value?.seq;
    const seqOrder = typeof dSeq === 'number' && typeof xSeq === 'number'
      ? (dSeq < xSeq ? 'disable<destroy' : 'destroy<disable')
      : 'unavailable';
    const contaminated = test === 'A'
      && (rec.DESTROY_ATTEMPT.status === 'present'
        || rec.DESTROY_RESULT.status === 'present'
        || ctx.flags.onDestroy);
    const judge = { runId, test, actionConfirmed,
      startStatus: rec.START.status,
      targetEnableStatus: rec.TARGET_ENABLE.status,
      disable, destroy, order: seqOrder, contaminated,
      flags: { ...ctx.flags },
      note: 'no_attempt_evidence=未观测到回调入口及存储尝试证据' };
    console.log(`[LCPC] READBACK-JUDGE ${JSON.stringify(judge)}`);
    lcpcWriteEvent(ctx, 'READBACK', { judge });
    console.log(`[LCPC] TEST_COMPLETE test=${test} runId=${runId}`);
    // Controller disarms the SHARED context (A/B unified; B does
    // not depend on the destroyed component instance).
    ctx.probeArmed = false;
    console.log(`[LCPC] DISARMED armed=${ctx.probeArmed}`);
  }
}
