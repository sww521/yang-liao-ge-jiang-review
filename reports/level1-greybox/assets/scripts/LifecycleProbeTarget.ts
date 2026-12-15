// YLJ006 lifecycle positive-control probe target (PLAN-03).
// Independent test component: does NOT modify or reuse GreyboxMain.
// Console entry marker is the FIRST line of every callback, before
// any storage operation. Storage writes only while the SHARED
// context ctx.probeArmed is true; armed state is owned/modified by
// the controller through the same ctx object reference.
import { _decorator, Component, sys } from 'cc';
const { ccclass } = _decorator;

export interface LcpcContext {
  runId: string;
  testId: 'A' | 'B';
  seq: { n: number };
  startedAtMs: number;
  probeArmed: boolean;
  flags: { onLoad: boolean; onEnable: boolean;
           onDisable: boolean; onDestroy: boolean };
}

export const LCPC_EVENTS = ['START', 'TARGET_ENABLE',
  'DISABLE_ATTEMPT', 'DISABLE_RESULT', 'DESTROY_ATTEMPT',
  'DESTROY_RESULT', 'READBACK'];

export function lcpcKey(runId: string, event: string): string {
  return `YLJ006_LCPC_RUN_${runId}_${event}`;
}

export function lcpcWriteEvent(ctx: LcpcContext, event: string,
    fields: any): string {
  const rec = { runId: ctx.runId, testId: ctx.testId, event,
    at: new Date().toISOString(),
    tMs: Date.now() - ctx.startedAtMs, seq: ++ctx.seq.n, ...fields };
  const raw = JSON.stringify(rec);
  let err = '';
  try { sys.localStorage.setItem(lcpcKey(ctx.runId, event), raw); }
  catch (e) { err = String(e); }
  console.log(`[LCPC] WRITE event=${event} runId=${ctx.runId} ok=${err === ''} error=${err} raw=${raw}`);
  return err;
}

// attempt/result: {status:'present'|'missing'|'read_error'|'corrupt', value?}
// Read failure is never no_attempt_evidence.
export function lcpcDeriveState(attempt: any, result: any): string {
  if (attempt.status === 'read_error' || attempt.status === 'corrupt'
      || result.status === 'read_error' || result.status === 'corrupt')
    return 'undetermined_read_incomplete';
  if (attempt.status === 'missing' && result.status === 'missing')
    return 'no_attempt_evidence';
  if (attempt.status === 'present' && result.status === 'missing')
    return 'attempted_unknown';
  if (result.status === 'present'
      && typeof result.value?.writeState === 'string')
    return result.value.writeState;
  return 'undetermined_read_incomplete';
}

@ccclass('LifecycleProbeTarget')
export class LifecycleProbeTarget extends Component {
  private ctx: LcpcContext | null = null;
  private done = new Set<string>();

  // Single injection entry: all context at once, verified field by
  // field. Controller sets ctx.probeArmed=true as the last step
  // after this returns true, before the node is activated.
  initContext(ctx: LcpcContext): boolean {
    this.ctx = ctx;
    const ok = !!ctx && typeof ctx.runId === 'string' && ctx.runId !== ''
      && (ctx.testId === 'A' || ctx.testId === 'B')
      && !!ctx.seq && typeof ctx.seq.n === 'number'
      && typeof ctx.startedAtMs === 'number'
      && typeof ctx.probeArmed === 'boolean' && !!ctx.flags;
    if (!ok) this.ctx = null;
    return ok;
  }

  private contextReady(): boolean {
    const c = this.ctx;
    return !!c && c.runId !== '' && !!c.seq && !!c.flags;
  }

  private enter(callback: string) {
    // FIRST action of every callback: unconditional entry marker.
    const c = this.ctx;
    console.log(`[LCPC] CALLBACK_ENTER test=${c ? c.testId : '?'} callback=${callback} runId=${c ? c.runId : 'none'} contextReady=${this.contextReady()} armed=${c ? c.probeArmed : false} seq=${c ? ++c.seq.n : -1} tMs=${c ? Date.now() - c.startedAtMs : -1}`);
    if (c) (c.flags as any)[callback] = true;
  }

  // ATTEMPT first, immediate readback, then RESULT. Independent
  // try/catch: diagnostic failure never breaks the lifecycle.
  private segment(name: 'DISABLE' | 'DESTROY', callback: string) {
    const ctx = this.ctx;
    if (!ctx || !ctx.probeArmed) return;
    if (this.done.has(name)) {
      console.log(`[LCPC] SEGMENT-SKIP-DUPLICATE name=${name} runId=${ctx.runId}`);
      return;
    }
    this.done.add(name);
    const enteredAt = new Date().toISOString();
    const attemptRaw = JSON.stringify({ runId: ctx.runId,
      testId: ctx.testId, event: `${name}_ATTEMPT`, callback,
      at: enteredAt, enteredAt, tMs: Date.now() - ctx.startedAtMs,
      seq: ++ctx.seq.n, writeAttempted: true });
    const attemptKey = lcpcKey(ctx.runId, `${name}_ATTEMPT`);
    let state = ''; let error = '';
    try {
      sys.localStorage.setItem(attemptKey, attemptRaw);
      let back: string | null = null; let readError = '';
      try { back = sys.localStorage.getItem(attemptKey); }
      catch (e) { readError = String(e); }
      if (readError) {
        state = 'write_ok_readback_unavailable';
        error = `read_error:${readError}`;
      } else if (back === attemptRaw) {
        state = 'write_ok_readback_ok';
      } else {
        state = 'write_ok_readback_mismatch';
        error = `readback=${back}`;
      }
    } catch (e) {
      state = 'write_error_persisted'; error = String(e);
    }
    console.log(`[LCPC] SEGMENT name=${name} runId=${ctx.runId} enteredAt=${enteredAt} writeState=${state} error=${error}`);
    lcpcWriteEvent(ctx, `${name}_RESULT`,
      { callback, enteredAt, writeState: state, error });
  }

  onLoad() { this.enter('onLoad'); }

  onEnable() {
    this.enter('onEnable');
    const ctx = this.ctx;
    if (ctx && ctx.probeArmed) {
      try {
        lcpcWriteEvent(ctx, 'TARGET_ENABLE',
          { callback: 'onEnable', enteredAt: new Date().toISOString() });
      } catch (e) {
        console.log(`[LCPC] DIAG-ERROR where=onEnable error=${String(e)}`);
      }
    }
  }

  onDisable() {
    this.enter('onDisable');
    try { this.segment('DISABLE', 'onDisable'); }
    catch (e) {
      console.log(`[LCPC] DIAG-ERROR where=onDisable error=${String(e)}`);
    }
  }

  onDestroy() {
    this.enter('onDestroy');
    try { this.segment('DESTROY', 'onDestroy'); }
    catch (e) {
      console.log(`[LCPC] DIAG-ERROR where=onDestroy error=${String(e)}`);
    }
  }
}
