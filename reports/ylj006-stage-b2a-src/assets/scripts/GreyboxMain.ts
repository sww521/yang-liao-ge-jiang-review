// YLJ-006 Level1 ring-island greybox, stage 1 (revision: formal scene).
// Formal scene: assets/scenes/Level1RingIsland.scene contains GreyboxRoot
// with Ground/Step1/Step2/Platform/CrateA/CrateB/Pillar/Sheep nodes
// (position + scale=size authored in the scene file). This script adopts
// those scene nodes and attaches mesh/collider/rigidbody components at
// runtime; it does NOT invent a replacement layout. If a node is missing
// (temporary test scene), it creates it from the same table as fallback.
// Stage A (YLJ006 sheep static integration): the verified fluffy-sheep
// Prefab is loaded at runtime under sheep-visual as a purely visual
// instance. The box placeholder is kept as fallback and only hidden
// after the model loads successfully.
// Stage B1 (plan dca9589f): SheepAnimController plays ONLY idle +
// landing skeletal animation, reading state from here; it never
// writes physics root/RigidBody/Collider/camera/calibration.
// Master switch test key V (default ON); OFF restores Stage A.
// Status: UNVERIFIED (E1 static only) until run in Creator 3.8.6 + Bullet.
import { _decorator, Component, Node, Vec3, Quat, RigidBody, BoxCollider,
  CapsuleCollider, PhysicsSystem, ERigidBodyType, Label, Canvas, Camera,
  DirectionalLight, MeshRenderer, utils, Material, Color, input, Input,
  EventKeyboard, KeyCode, EventTouch, view, geometry, sys, resources,
  Prefab, instantiate } from 'cc';
import { SheepAnimController, B2aProcedural, captureVisualBase,
  composeVisualRotation, visualBaseRestore, VisualBase } from './SheepAnimController';
const { ccclass } = _decorator;

// Fixture candidates for stage-1 feel check, NOT frozen product values.
const MOVE_SPEED = 4.0;      // m/s horizontal
const JUMP_VY = 5.6;         // m/s initial vertical velocity
const MAX_FALL = -18;        // m/s terminal fall clamp
const GROUND = 1, SHEEP = 2, PROP = 4;
const CAM_OFFSET = new Vec3(0, 13, 11); // oblique top-down follow
const CAP_R = 0.35, CAP_H = 0.6;        // sheep capsule radius/cylinder
const GROUND_RAY = CAP_H / 2 + CAP_R + 0.18; // centre -> just below feet
// Stage A static sheep model. Rollback switch: set false to keep the
// box placeholder and skip model loading entirely (physics untouched).
const USE_SHEEP_MODEL = true;
const SHEEP_MODEL_PATH = 'sheep/fluffy-sheep-runtime';
// GLB native size ~1.20 x 1.20 x 1.27 m, feet at local y=0, head
// toward +Z. Capsule total height 1.3, bottom at centre-0.65, and the
// visual facing convention is head toward -Z, hence scale 1, y=-0.65,
// yaw 180. Historical 60.71 was NOT copied; Creator E3 calibrates.
const SHEEP_MODEL_SCALE = 1;
const SHEEP_MODEL_Y = -(CAP_H / 2 + CAP_R); // feet at capsule bottom
const SHEEP_MODEL_YAW = 180;

// Scene-authored layout table: name, fallback pos, size, colour, group.
// In the formal scene, pos/size come from the scene nodes themselves.
const LAYOUT: [string, Vec3, Vec3, [number, number, number], number][] = [
  ['Ground',   new Vec3(0, -0.5, 0),   new Vec3(36, 1, 24),    [96, 168, 92],   GROUND],
  ['Step1',    new Vec3(6, 0.25, -4),  new Vec3(4, 0.5, 4),    [120, 180, 104], GROUND],
  ['Step2',    new Vec3(11, 0.75, -4), new Vec3(4, 1.5, 4),    [132, 190, 112], GROUND],
  ['Platform', new Vec3(11, 0.75, 3),  new Vec3(5, 1.5, 5),    [140, 198, 118], GROUND], // solid pedestal top=1.5 bottom=0.0
  ['CrateA',   new Vec3(-5, 0.4, 3),   new Vec3(0.8, 0.8, 0.8),[200, 150, 80],  PROP],
  ['CrateB',   new Vec3(-5, 1.2, 3),   new Vec3(0.8, 0.8, 0.8),[190, 140, 72],  PROP],
  ['Pillar',   new Vec3(-10, 1.5, -6), new Vec3(1, 3, 1),      [170, 170, 178], PROP],
];

@ccclass('GreyboxMain')
export class GreyboxMain extends Component {
  private runId = 'YLJ006-' + new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)
    + '-' + Math.floor(Math.random() * 0xffff).toString(16).padStart(4, '0');
  private sheep!: Node; private sheepRb!: RigidBody; private visual!: Node;
  private boxPlaceholder: Node | null = null;
  private sheepModel: Node | null = null;
  private animCtrl: SheepAnimController | null = null;
  private b2a = new B2aProcedural(); private prevSpeed = 0; private prevFacing = 0;
  private visualBase: VisualBase = captureVisualBase(
    { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, { x: 1, y: 1, z: 1 });
  private cam!: Node; private label!: Label;
  private keys = new Set<number>();
  private touchDir = new Vec3(); private touchStartT = 0; private touchStartP = new Vec3();
  private jumpQueued = false;
  private state = 'idle'; private stateTime = 0; private landSquash = 0;
  private wasGrounded = false; private facing = 0; private logTick = 0;
  private rayOk: boolean | null = null;

  private log(tag: string, msg: string) {
    console.log(`[YLJ006][${tag}] runId=${this.runId} ${msg}`);
  }

  onLoad() {
    const ps: any = PhysicsSystem.instance;
    // Diagnostic failure must never block game initialisation.
    try { this.diagStart(); } // readback previous rounds, RUN-BEGIN, START, index
    catch (e) { console.log(`[DIAG06] DIAG-ERROR where=onLoad runId=${this.runId} error=${e}`); }
    if (ps) { ps.autoSimulation = true; ps.fixedTimeStep = 1 / 60; ps.maxSubSteps = 4; }
    this.buildWorld();
    input.on(Input.EventType.KEY_DOWN, this.onKeyDown, this);
    input.on(Input.EventType.KEY_UP, this.onKeyUp, this);
    input.on(Input.EventType.TOUCH_START, this.onTouchStart, this);
    input.on(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
    input.on(Input.EventType.TOUCH_END, this.onTouchEnd, this);
    input.on(Input.EventType.TOUCH_CANCEL, this.onTouchCancel, this);
    this.log('READY', 'keys=WASD/arrows move, Space jump (edge-triggered), V anim master switch; touch=hold half to steer, quick tap jump');
  }
  // ===== YLJ006-DIAG06-IMPLEMENT-01 (scheme bd42d14e) =====
  // Independent event keys, each written once; no cleanup during
  // diagnosis. onDisable/onDestroy recorded separately, never deduped.
  // Same-round readback success does NOT prove cross-environment
  // persistence. M0 (key M) only proves the record chain in normal
  // running state, not that lifecycle callbacks run at preview stop.
  private diagSeq = 0;
  private diagDone = new Set<string>();
  private diagKey(event: string, runId = this.runId) {
    return `YLJ006_DIAG06_RUN_${runId}_${event}`;
  }
  private diagChecksum(gen: number, runIds: string[]): string {
    let s = `DIAG06IDX1|gen=${gen}|n=${runIds.length}`;
    for (const id of runIds) s += `|${id.length}:${id}`; // ASCII runId
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i) & 0xff;
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h.toString(16).padStart(8, '0');
  }
  // Slot status is one of: 'valid' | 'empty' (key truly absent:
  // getItem returned null/undefined) | 'read_error' (getItem threw;
  // content unknown, may still hold evidence) | 'corrupt' (a value
  // exists but is empty-string / unparseable / field-or-checksum
  // invalid). These must never be conflated.
  private diagReadIndexSlot(slot: number): any {
    const key = `YLJ006_DIAG06_INDEX_${slot}`;
    let raw: string | null = null;
    try { raw = sys.localStorage.getItem(key); }
    catch (e) { return { slot, key, raw: null, status: 'read_error',
      valid: false, empty: false, error: String(e) }; }
    if (raw === null || raw === undefined)
      return { slot, key, raw: null, status: 'empty',
        valid: false, empty: true, error: '' };
    if (raw === '')
      return { slot, key, raw, status: 'corrupt', valid: false,
        empty: false, error: 'empty-string-value' };
    try {
      const v = JSON.parse(raw);
      const ok = Number.isInteger(v?.gen) && v.gen >= 0
        && Array.isArray(v?.runIds)
        && v.runIds.every((x: any) => typeof x === 'string' && /^[\x21-\x7e]+$/.test(x))
        && v?.checksum === this.diagChecksum(v.gen, v.runIds);
      return { slot, key, raw, status: ok ? 'valid' : 'corrupt',
        valid: ok, empty: false, gen: v?.gen, runIds: v?.runIds,
        error: ok ? '' : 'field-or-checksum-invalid' };
    } catch (e) { return { slot, key, raw, status: 'corrupt',
      valid: false, empty: false, error: String(e) }; }
  }
  // Returns {state, gen, runIds, slots}; state is one of:
  // 'ok' (at least one valid slot and the other slot valid or
  // truly empty), 'empty' (both slots truly absent), 'conflict'
  // (both valid, same gen, different content), 'corrupt' (ANY slot
  // corrupt, even beside a valid slot), 'read_error' (a slot could
  // not be read, so the true newest index is unknown). A
  // read_error is NEVER reported as empty. Safe-append condition:
  // ONLY 'ok'/'empty' may append; every other state is
  // non-appendable, because appending writes slot gen%2 and could
  // overwrite a corrupt/unreadable/conflicting slot that may still
  // hold forensic evidence. Corrupt slots are never overwritten,
  // cleaned or rewritten; both slots' raw/status/error are kept in
  // `slots` for the readback log. In 'corrupt' state runIds/gen
  // still expose the best valid slot (if any) for readback
  // enumeration and runId collision checks only, never for append.
  private diagReadIndex(): any {
    const slots = [this.diagReadIndexSlot(0), this.diagReadIndexSlot(1)];
    const valid = slots.filter(x => x.status === 'valid');
    const best = valid.length
      ? valid.reduce((a, b) => (b.gen > a.gen ? b : a)) : null;
    if (valid.length === 2 && valid[0].gen === valid[1].gen
        && JSON.stringify(valid[0].runIds) !== JSON.stringify(valid[1].runIds))
      return { state: 'conflict', gen: valid[0].gen, runIds: [], slots };
    if (slots.some(x => x.status === 'corrupt'))
      return { state: 'corrupt', gen: best ? best.gen : -1,
        runIds: best ? best.runIds.slice() : [], slots };
    if (slots.some(x => x.status === 'read_error'))
      return { state: 'read_error',
        gen: best ? best.gen : -1, runIds: [], slots };
    if (best)
      return { state: 'ok', gen: best.gen, runIds: best.runIds.slice(), slots };
    return { state: 'empty', gen: -1, runIds: [], slots };
  }
  private diagWriteRaw(key: string, raw: string): string {
    try { sys.localStorage.setItem(key, raw); return ''; }
    catch (e) { return String(e); }
  }
  private diagWriteEvent(event: string, fields: any): string {
    const rec = { runId: this.runId, event, at: new Date().toISOString(),
      seq: ++this.diagSeq, ...fields };
    const raw = JSON.stringify(rec);
    const err = this.diagWriteRaw(this.diagKey(event), raw);
    console.log(`[DIAG06] WRITE event=${event} runId=${this.runId} ok=${err === ''} error=${err} raw=${raw}`);
    return err;
  }
  // One diagnostic segment: ATTEMPT first, immediate readback of the
  // ATTEMPT record, then RESULT. writeState is one of the five
  // scheme states, except an immediate-readback getItem exception,
  // which is the separate undetermined state
  // write_ok_readback_unavailable (readback result unknown; NOT a
  // content mismatch and not disguised as any of the five).
  // no_attempt_evidence is the next-round observation when neither
  // key exists; it is never written as a claim.
  private diagSegment(name: 'MANUAL' | 'DISABLE' | 'DESTROY') {
    if (this.diagDone.has(name)) {
      console.log(`[DIAG06] SEGMENT-SKIP-DUPLICATE name=${name} runId=${this.runId} note=event-keys-written-once`);
      return;
    }
    this.diagDone.add(name);
    const enteredAt = new Date().toISOString();
    const attemptRaw = JSON.stringify({ runId: this.runId,
      event: `${name}_ATTEMPT`, at: enteredAt, enteredAt,
      seq: ++this.diagSeq, writeAttempted: true });
    const attemptKey = this.diagKey(`${name}_ATTEMPT`);
    let state = ''; let error = '';
    try {
      sys.localStorage.setItem(attemptKey, attemptRaw);
      let back: string | null = null; let readError = '';
      try { back = sys.localStorage.getItem(attemptKey); }
      catch (e) { readError = String(e); }
      if (readError) {
        // setItem succeeded but readback is unknown: undetermined,
        // never write_ok_readback_mismatch. Keep the raw exception.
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
    console.log(`[DIAG06] SEGMENT name=${name} runId=${this.runId} enteredAt=${enteredAt} writeState=${state} error=${error}`);
    // If this RESULT write itself fails, next round observes
    // attempted_unknown; never claim a persisted failure we did not save.
    this.diagWriteEvent(`${name}_RESULT`,
      { enteredAt, writeState: state, error });
  }
  // attempt/result are {status:'present'|'missing'|'read_error'|
  // 'corrupt', value?}. Only a truly missing key (getItem returned
  // null/undefined) counts as absence. Any read_error/corrupt in
  // the pair makes the round undetermined: reported as such, never
  // disguised as one of the five writeStates (in particular a read
  // failure is never no_attempt_evidence). A persisted RESULT
  // writeState is returned as-is, including the undetermined
  // write_ok_readback_unavailable from an immediate-readback
  // getItem exception, so next-round judgement recognises it.
  private diagDeriveState(attempt: any, result: any): string {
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
  private diagReadback(index: any) {
    for (const s of index.slots)
      console.log(`[DIAG06] READBACK-INDEX slot=${s.slot} status=${s.status} valid=${s.valid} empty=${!!s.empty} error=${s.error ?? ''} raw=${s.raw}`);
    console.log(`[DIAG06] READBACK-INDEX-STATE state=${index.state} gen=${index.gen} runIds=${JSON.stringify(index.runIds)}`);
    if (index.state !== 'ok' && index.state !== 'empty')
      console.log(`[DIAG06] READBACK-UNDETERMINED indexState=${index.state} note=index-may-be-incomplete-valid-slot-runIds-enumerated-if-any-operator-runId-record-required-index-not-overwritten`);
    const events = ['START', 'MANUAL_ATTEMPT', 'MANUAL_RESULT',
      'DISABLE_ATTEMPT', 'DISABLE_RESULT', 'DESTROY_ATTEMPT',
      'DESTROY_RESULT', 'READBACK'];
    const summary: any[] = [];
    for (const runId of index.runIds) {
      if (runId === this.runId) continue;
      const rec: any = {};
      for (const ev of events) {
        const key = this.diagKey(ev, runId);
        let raw: string | null = null; let readError = '';
        try { raw = sys.localStorage.getItem(key); }
        catch (e) { readError = String(e); }
        // Raw output first, judgement after.
        console.log(`[DIAG06] READBACK-RAW runId=${runId} event=${ev} key=${key} readError=${readError} raw=${raw}`);
        if (readError) {
          rec[ev] = { status: 'read_error', error: readError };
          console.log(`[DIAG06] READBACK-READ-ERROR runId=${runId} event=${ev} error=${readError} note=content-unknown-not-absence`);
        } else if (raw === null || raw === undefined) {
          rec[ev] = { status: 'missing' };
        } else if (raw === '') {
          rec[ev] = { status: 'corrupt', error: 'empty-string-value' };
          console.log(`[DIAG06] READBACK-CORRUPT runId=${runId} event=${ev} reason=empty-string-value raw=${raw}`);
        } else {
          try {
            const v = JSON.parse(raw);
            if (v?.runId === runId && v?.event === ev)
              rec[ev] = { status: 'present', value: v };
            else {
              rec[ev] = { status: 'corrupt', error: 'key-mismatch' };
              console.log(`[DIAG06] READBACK-CORRUPT runId=${runId} event=${ev} reason=key-mismatch raw=${raw}`);
            }
          } catch (e) {
            rec[ev] = { status: 'corrupt', error: String(e) };
            console.log(`[DIAG06] READBACK-CORRUPT runId=${runId} event=${ev} reason=parse-failed error=${e} raw=${raw}`);
          }
        }
      }
      const row = { runId, startStatus: rec.START.status,
        manual: this.diagDeriveState(rec.MANUAL_ATTEMPT, rec.MANUAL_RESULT),
        manualAttempt: rec.MANUAL_ATTEMPT.status,
        manualResult: rec.MANUAL_RESULT.status,
        disable: this.diagDeriveState(rec.DISABLE_ATTEMPT, rec.DISABLE_RESULT),
        disableAttempt: rec.DISABLE_ATTEMPT.status,
        disableResult: rec.DISABLE_RESULT.status,
        destroy: this.diagDeriveState(rec.DESTROY_ATTEMPT, rec.DESTROY_RESULT),
        destroyAttempt: rec.DESTROY_ATTEMPT.status,
        destroyResult: rec.DESTROY_RESULT.status };
      summary.push(row);
      console.log(`[DIAG06] READBACK-JUDGE ${JSON.stringify(row)}`);
      if (row.startStatus === 'missing')
        console.log(`[DIAG06] READBACK-RECORD-MISSING runId=${runId} note=index-has-runId-but-START-truly-absent`);
      else if (row.startStatus !== 'present')
        console.log(`[DIAG06] READBACK-UNDETERMINED runId=${runId} startStatus=${row.startStatus} note=START-content-unknown-not-absence`);
    }
    return summary;
  }
  private diagStart() {
    // runId uniqueness against the index; regenerate suffix on clash.
    let index = this.diagReadIndex();
    let guard = 0;
    while (index.runIds.includes(this.runId) && guard++ < 20) {
      const old = this.runId;
      this.runId = old.slice(0, -4)
        + Math.floor(Math.random() * 0xffff).toString(16).padStart(4, '0');
      console.log(`[DIAG06] RUNID-COLLISION old=${old} new=${this.runId}`);
    }
    const summary = this.diagReadback(index);
    this.log('RUN-BEGIN', 'stage=1 formalScene=Level1RingIsland backendMustBe=Bullet builtinRun=INVALID diag06=1 manualKey=M');
    // START event first, index append second (orphan, never dangling).
    this.diagWriteEvent('START', { startedAt: new Date().toISOString() });
    const appendable = index.state === 'ok' || index.state === 'empty';
    if (!appendable) {
      // conflict / corrupt / read_error: never overwrite, clean or
      // rewrite slots that may still hold evidence (append would
      // write slot gen%2); this round stays an orphan record
      // recoverable only via the operator's runId note.
      console.log(`[DIAG06] INDEX-NOT-APPENDED state=${index.state} runId=${this.runId} note=index-not-overwritten-operator-runId-record-required`);
    } else {
      const runIds = [...index.runIds, this.runId].slice(-20);
      const gen = index.gen + 1;
      const slot = gen % 2;
      const raw = JSON.stringify({ gen, runIds,
        checksum: this.diagChecksum(gen, runIds) });
      const err = this.diagWriteRaw(`YLJ006_DIAG06_INDEX_${slot}`, raw);
      console.log(`[DIAG06] INDEX-WRITE slot=${slot} gen=${gen} ok=${err === ''} error=${err} raw=${raw}`);
    }
    this.diagWriteEvent('READBACK',
      { indexState: index.state, previous: summary });
  }
  onDisable() {
    try {
      console.log(`[DIAG06] CALLBACK_ENTER runId=${this.runId} reason=onDisable`);
      this.diagSegment('DISABLE');
    } catch (e) {
      console.log(`[DIAG06] DIAG-ERROR where=onDisable runId=${this.runId} error=${e}`);
    }
    try {
      this.log('RUN-END', 'stage=1 formalScene=Level1RingIsland previewStopped reason=onDisable');
    } catch (e) { /* diagnostic logging must not break lifecycle */ }
  }
  onDestroy() {
    try {
      try {
        console.log(`[DIAG06] CALLBACK_ENTER runId=${this.runId} reason=onDestroy`);
        this.diagSegment('DESTROY');
      } catch (e) {
        console.log(`[DIAG06] DIAG-ERROR where=onDestroy runId=${this.runId} error=${e}`);
      }
      try {
        this.log('RUN-END', 'stage=1 formalScene=Level1RingIsland previewStopped reason=onDestroy');
      } catch (e) { /* diagnostic logging must not break lifecycle */ }
    } finally {
      // Input unbinding is guaranteed even if diagnostics throw.
      input.off(Input.EventType.KEY_DOWN, this.onKeyDown, this);
      input.off(Input.EventType.KEY_UP, this.onKeyUp, this);
      input.off(Input.EventType.TOUCH_START, this.onTouchStart, this);
      input.off(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
      input.off(Input.EventType.TOUCH_END, this.onTouchEnd, this);
      input.off(Input.EventType.TOUCH_CANCEL, this.onTouchCancel, this);
    }
  }
  private onKeyDown(e: EventKeyboard) {
    if (e.keyCode === KeyCode.SPACE && !this.keys.has(KeyCode.SPACE)) this.jumpQueued = true;
    const manualTrigger = e.keyCode === KeyCode.KEY_M && !this.keys.has(KeyCode.KEY_M);
    if (e.keyCode === KeyCode.KEY_V && !this.keys.has(KeyCode.KEY_V)) {
      // B1 test-only master switch; never affects physics/gameplay.
      if (this.animCtrl) this.animCtrl.setMasterSwitch(!this.animCtrl.isMasterSwitchOn());
      else console.log('[STAGE-B1] MASTER-SWITCH ignored reason=no-controller-model-fallback');
    }
    if (e.keyCode === KeyCode.KEY_B && !this.keys.has(KeyCode.KEY_B)) {
      this.b2a.enabled = !this.b2a.enabled; if (!this.b2a.enabled) this.b2a.reset();
      console.log(`[STAGE-B2A] SWITCH enabled=${this.b2a.enabled} ear=off-unverified`);
    }
    this.keys.add(e.keyCode); // normal input state first, always
    if (manualTrigger) {
      try {
        console.log(`[DIAG06] MANUAL-TRIGGER runId=${this.runId} note=M0-only-proves-normal-state-record-chain`);
        this.diagSegment('MANUAL');
      } catch (e) {
        console.log(`[DIAG06] DIAG-ERROR where=onKeyDown-M runId=${this.runId} error=${e}`);
      }
    }
  }
  private onKeyUp(e: EventKeyboard) { this.keys.delete(e.keyCode); }
  private steerFromTouch(e: EventTouch) {
    // Use the real visible width, never a hard-coded design width.
    const w = view.getVisibleSize().width || 1280;
    const p = e.getLocation();
    this.touchDir.set(p.x < w / 2 ? -1 : 1, 0, 0);
  }
  private onTouchStart(e: EventTouch) {
    const p = e.getLocation();
    this.touchStartT = performance.now(); this.touchStartP.set(p.x, p.y, 0);
    this.steerFromTouch(e);
  }
  private onTouchMove(e: EventTouch) { this.steerFromTouch(e); }
  private onTouchEnd(e: EventTouch) {
    const p = e.getLocation();
    const dtMs = performance.now() - this.touchStartT;
    const moved = Math.hypot(p.x - this.touchStartP.x, p.y - this.touchStartP.y);
    // Only a quick, near-stationary tap jumps; releasing a steer hold does not.
    if (dtMs < 250 && moved < 24) this.jumpQueued = true;
    this.touchDir.set(0, 0, 0);
  }
  private onTouchCancel() { this.touchDir.set(0, 0, 0); }

  private mat(r: number, g: number, b: number): Material {
    const m = new Material(); m.initialize({ effectName: 'builtin-standard' });
    m.setProperty('mainColor', new Color(r, g, b, 255)); return m;
  }
  private boxMesh(sx: number, sy: number, sz: number): any {
    const u: any = utils as any; const fn = u?.MeshUtils?.createMesh ?? u?.createMesh;
    if (typeof fn !== 'function') { this.log('ENV', 'BLOCKED mesh API missing'); return null; }
    const x = sx / 2, y = sy / 2, z = sz / 2;
    const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
    const faces: [number[][], number[]][] = [
      [[[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]],[0,0,1]], [[[x,-y,-z],[-x,-y,-z],[-x,y,-z],[x,y,-z]],[0,0,-1]],
      [[[x,-y,z],[x,-y,-z],[x,y,-z],[x,y,z]],[1,0,0]], [[[-x,-y,-z],[-x,-y,z],[-x,y,z],[-x,y,-z]],[-1,0,0]],
      [[[-x,y,z],[x,y,z],[x,y,-z],[-x,y,-z]],[0,1,0]], [[[-x,-y,-z],[x,-y,-z],[x,-y,z],[-x,-y,z]],[0,-1,0]]];
    faces.forEach(([verts, n], f) => { verts.forEach(v => { pos.push(v[0],v[1],v[2]); nor.push(n[0],n[1],n[2]); });
      uv.push(0,0,1,0,1,1,0,1); const b = f * 4; idx.push(b,b+1,b+2,b,b+2,b+3); });
    return fn.call(u?.MeshUtils ?? u, { positions: pos, normals: nor, uvs: uv, indices: idx,
      minPos: {x:-x,y:-y,z:-z}, maxPos: {x,y,z} });
  }
  private setGM(col: any, group: number, mask: number, id: string) {
    try { col.setGroup(group); col.setMask(mask); } catch (e) { this.log('GM', `${id} setGM threw ${e}`); }
    this.log('GM', `${id} group=${col.getGroup?.()} mask=${col.getMask?.()} intended=(${group},${mask})`);
  }
  // Adopt the scene-authored node when present (its scale encodes size);
  // otherwise create it from the layout table (temporary test scene only).
  private adoptStatic(id: string, pos: Vec3, size: Vec3,
      color: [number, number, number], group: number) {
    let n = this.node.getChildByName(id);
    let sz = size;
    if (n) {
      const s = n.scale;
      if (s.x > 0 && s.y > 0 && s.z > 0) sz = new Vec3(s.x, s.y, s.z);
      n.setScale(1, 1, 1);
      this.log('SCENE', `adopt ${id} pos=${n.position} size=${sz} group=${group}`);
    } else {
      n = new Node(id); n.setPosition(pos); this.node.addChild(n);
      this.log('SCENE', `fallback-create ${id} (not in scene file)`);
    }
    const mr = n.addComponent(MeshRenderer);
    mr.mesh = this.boxMesh(sz.x, sz.y, sz.z); mr.setMaterial(this.mat(...color), 0);
    const col = n.addComponent(BoxCollider);
    col.size = new Vec3(sz.x, sz.y, sz.z); // setter, never size.set()
    const rb = n.addComponent(RigidBody); rb.type = ERigidBodyType.STATIC; rb.useGravity = false;
    // GROUND collides with sheep+props; PROP collides with sheep+ground.
    this.setGM(col, group, group === GROUND ? SHEEP | PROP : SHEEP | GROUND, id);
    return n;
  }
  private buildWorld() {
    // Reuse the formal scene's Main Camera / Main Light when present.
    const scene = this.node.parent;
    const sceneCam = scene?.getChildByName('Main Camera');
    if (sceneCam) { this.cam = sceneCam; this.log('SCENE', 'adopt Main Camera'); }
    else {
      this.cam = new Node('Camera'); this.node.addChild(this.cam);
      this.cam.addComponent(Camera);
    }
    if (!scene?.getChildByName('Main Light')) {
      const light = new Node('Light'); light.setRotationFromEuler(-50, -30, 0);
      this.node.addChild(light); light.addComponent(DirectionalLight);
    }
    for (const [id, pos, size, color, group] of LAYOUT)
      this.adoptStatic(id, pos, size, color, group);
    // Sheep: adopt scene node (spawn transform) or create at default spawn.
    const sceneSheep = this.node.getChildByName('Sheep');
    if (sceneSheep) { this.sheep = sceneSheep; this.log('SCENE', `adopt Sheep spawn=${this.sheep.position}`); }
    else { this.sheep = new Node('Sheep'); this.sheep.setPosition(0, 1.2, 4); this.node.addChild(this.sheep); }
    const cap = this.sheep.addComponent(CapsuleCollider);
    cap.radius = CAP_R; cap.cylinderHeight = CAP_H;
    this.sheepRb = this.sheep.addComponent(RigidBody);
    this.sheepRb.type = ERigidBodyType.DYNAMIC; this.sheepRb.mass = 5;
    this.sheepRb.useGravity = true; this.sheepRb.angularDamping = 0.99;
    // B-A: freeze ALL rigidbody rotation at the physics level
    // (angularFactor 0 on X/Y/Z). Capsule is Y-symmetric, so facing is
    // owned solely by the visual child node; contact torque can no
    // longer twist the body away from the move direction.
    this.sheepRb.angularFactor = new Vec3(0, 0, 0);
    (this.sheepRb as any).allowSleep = false;
    this.setGM(cap, SHEEP, GROUND | PROP, 'Sheep');
    this.visual = new Node('sheep-visual'); this.sheep.addChild(this.visual);
    // Capture ORIGINAL sheep-visual baseline incl. rotation quat.
    this.visualBase = captureVisualBase(this.visual.position,
      this.visual.rotation, this.visual.scale);
    // Box placeholder kept whole under one node so Stage A can hide it
    // on model-load success and restore it instantly as fallback.
    this.boxPlaceholder = new Node('box-placeholder');
    this.visual.addChild(this.boxPlaceholder);
    const body = new Node('body'); body.setPosition(0, 0.05, 0); this.boxPlaceholder.addChild(body);
    const bmr = body.addComponent(MeshRenderer);
    bmr.mesh = this.boxMesh(0.72, 0.62, 0.95); bmr.setMaterial(this.mat(250, 244, 230), 0);
    const head = new Node('head'); head.setPosition(0, 0.32, -0.58); this.boxPlaceholder.addChild(head);
    const hmr = head.addComponent(MeshRenderer);
    hmr.mesh = this.boxMesh(0.42, 0.42, 0.42); hmr.setMaterial(this.mat(70, 60, 58), 0);
    for (const sx of [-1, 1]) {
      const ear = new Node('ear'); ear.setPosition(0.3 * sx, 0.48, -0.5); this.boxPlaceholder.addChild(ear);
      const emr = ear.addComponent(MeshRenderer);
      emr.mesh = this.boxMesh(0.22, 0.1, 0.16); emr.setMaterial(this.mat(70, 60, 58), 0);
    }
    const canvas = new Node('Canvas'); this.node.addChild(canvas); canvas.addComponent(Canvas);
    const ln = new Node('StatusLabel'); canvas.addChild(ln); ln.setPosition(-430, 320, 0);
    this.label = ln.addComponent(Label); this.label.fontSize = 22;
    this.label.string = 'YLJ-006 greybox stage1: WASD/arrows move, Space jump';
    // Snap camera to follow position immediately (no opening swoop).
    const sp = this.sheep.worldPosition;
    this.cam.setWorldPosition(sp.x + CAM_OFFSET.x, sp.y + CAM_OFFSET.y, sp.z + CAM_OFFSET.z);
    this.cam.lookAt(new Vec3(sp.x, sp.y + 0.5, sp.z));
    this.log('BUILD', `scene nodes adopted; sheep capsule r=${CAP_R} cylH=${CAP_H} totalH=${CAP_H + 2 * CAP_R} mass=5 angularFactor=${this.sheepRb.angularFactor} platform=solidPedestal top=1.5 bottom=0.0 rotation=visualOnly`);
    this.loadSheepModel();
  }

  // Stage A: static visual mount only. Failure at any step keeps the
  // box placeholder visible and never blocks movement/physics.
  private loadSheepModel() {
    if (!USE_SHEEP_MODEL) {
      console.log('[STAGE-A] MODEL-SKIPPED reason=USE_SHEEP_MODEL-false fallback=box-placeholder');
      return;
    }
    try {
      resources.load(SHEEP_MODEL_PATH, Prefab, (err, prefab) => {
        if (err || !prefab) {
          console.log(`[STAGE-A] MODEL-LOAD-FAILED path=${SHEEP_MODEL_PATH} error=${err} fallback=box-placeholder-visible`);
          return;
        }
        try {
          const inst = instantiate(prefab);
          inst.name = 'fluffy-sheep-runtime';
          inst.setPosition(0, SHEEP_MODEL_Y, 0);
          inst.setRotationFromEuler(0, SHEEP_MODEL_YAW, 0);
          inst.setScale(SHEEP_MODEL_SCALE, SHEEP_MODEL_SCALE, SHEEP_MODEL_SCALE);
          this.visual.addChild(inst);
          this.sheepModel = inst;
          if (this.boxPlaceholder) this.boxPlaceholder.active = false;
          const fluffy = inst.getChildByName('FluffySheep');
          console.log(`[STAGE-A] MODEL-MOUNTED hierarchy=Sheep>sheep-visual>fluffy-sheep-runtime>FluffySheep fluffyFound=${!!fluffy} scale=${SHEEP_MODEL_SCALE} y=${SHEEP_MODEL_Y} yaw=${SHEEP_MODEL_YAW} boxPlaceholderHidden=true animationControl=b1-idle-landing`);
          // B1: controller on Prefab instance root; snapshot inside
          // init() runs before any play(). Failure never blocks physics.
          try {
            this.animCtrl = inst.addComponent(SheepAnimController);
            this.animCtrl.onLandingFailureCleanup = () => {
              this.landSquash = 0;
              this.visual.setScale(this.visualBase.scale.x,
                this.visualBase.scale.y, this.visualBase.scale.z);
              console.log(`[STAGE-B1] SQUASH-CLEANUP landSquash=0 visualScale=(${this.visualBase.scale.x},${this.visualBase.scale.y},${this.visualBase.scale.z})`);
            };
            this.animCtrl.onLandingFailedResumeSquash = () => {
              this.landSquash = 1;
              console.log('[STAGE-B1] SQUASH-RESUME landSquash=1');
            };
            this.animCtrl.init(inst);
          } catch (e) {
            console.log(`[STAGE-B1] FALLBACK level=2 reason=controller-create-exception error=${e}`);
            this.animCtrl = null;
          }
        } catch (e) {
          console.log(`[STAGE-A] MODEL-MOUNT-FAILED error=${e} fallback=box-placeholder-visible`);
          if (this.boxPlaceholder) this.boxPlaceholder.active = true;
        }
      });
    } catch (e) {
      console.log(`[STAGE-A] MODEL-LOAD-THREW error=${e} fallback=box-placeholder-visible`);
    }
  }

  // Grounded = downward ray from capsule centre hits GROUND/PROP with an
  // upward-facing normal. Wall contact can never satisfy this.
  private checkGrounded(): boolean {
    const ps: any = PhysicsSystem.instance;
    const p = this.sheep.worldPosition;
    if (ps && typeof ps.raycastClosest === 'function') {
      const ray = new geometry.Ray(p.x, p.y, p.z, 0, -1, 0);
      const hit = ps.raycastClosest(ray, GROUND | PROP, GROUND_RAY, false);
      if (this.rayOk === null) { this.rayOk = true; this.log('GROUND', 'mode=raycastClosest mask=GROUND|PROP'); }
      if (!hit) return false;
      const n = ps.raycastClosestResult?.hitNormal;
      return !n || n.y > 0.6; // upward support only; steep/wall normals rejected
    }
    if (this.rayOk === null) { this.rayOk = false; this.log('GROUND', 'BLOCKED raycastClosest unavailable; grounded=false (no wall-contact fallback)'); }
    return false;
  }

  private inputDir(): Vec3 {
    const d = new Vec3();
    if (this.keys.has(KeyCode.KEY_A) || this.keys.has(KeyCode.ARROW_LEFT)) d.x -= 1;
    if (this.keys.has(KeyCode.KEY_D) || this.keys.has(KeyCode.ARROW_RIGHT)) d.x += 1;
    if (this.keys.has(KeyCode.KEY_W) || this.keys.has(KeyCode.ARROW_UP)) d.z -= 1;
    if (this.keys.has(KeyCode.KEY_S) || this.keys.has(KeyCode.ARROW_DOWN)) d.z += 1;
    if (d.lengthSqr() === 0 && this.touchDir.lengthSqr() > 0) d.set(this.touchDir);
    if (d.lengthSqr() > 0) d.normalize();
    return d;
  }

  update(dt: number) {
    if (!this.sheepRb) return;
    const vel = new Vec3(); this.sheepRb.getLinearVelocity(vel);
    const grounded = this.checkGrounded() && vel.y <= 0.6;
    const dir = this.inputDir();
    let vy = Math.max(vel.y, MAX_FALL);
    if (this.jumpQueued && grounded) { vy = JUMP_VY; this.log('JUMP', `vy=${vy} grounded=true`); }
    else if (this.jumpQueued) this.log('JUMP', 'rejected: not grounded');
    this.jumpQueued = false;
    this.sheepRb.setLinearVelocity(new Vec3(dir.x * MOVE_SPEED, vy, dir.z * MOVE_SPEED));
    // No per-frame angular-velocity zeroing or Transform reset:
    // angularFactor (0,0,0) above is the physics-level constraint.
    // Facing: visual head is at -Z; yaw so -Z aligns with move direction.
    if (dir.lengthSqr() > 0) {
      const target = Math.atan2(-dir.x, -dir.z) * 180 / Math.PI;
      let diff = ((target - this.facing + 540) % 360) - 180;
      this.facing += diff * Math.min(1, dt * 12);
    }
    const moving = dir.lengthSqr() > 0;
    const next = !grounded ? (vel.y > 0.5 ? 'jump-up' : 'fall')
      : moving ? 'move' : 'idle';
    if (next !== this.state) {
      if ((next === 'idle' || next === 'move') && !this.wasGrounded) {
        this.landSquash = 1; this.log('LAND', `pos=${this.sheep.worldPosition}`);
        this.animCtrl?.notifyLanded();
      }
      this.state = next; this.stateTime = 0;
      this.log('STATE', `state=${next} grounded=${grounded} euler=(${this.sheep.eulerAngles.x.toFixed(1)},${this.sheep.eulerAngles.y.toFixed(1)},${this.sheep.eulerAngles.z.toFixed(1)})`);
    }
    this.wasGrounded = grounded;
    this.animCtrl?.notifyState(this.state);
    this.stateTime += dt;
    this.landSquash = Math.max(0, this.landSquash - dt * 6);
    // B1 gating: bone idle replaces procedural idle bob; move bob is
    // temporary feedback only and pauses during bone landing; bone
    // landing replaces procedural squash. Values unchanged.
    const bob = this.state === 'move'
        ? (this.animCtrl?.suppressMoveBob() ? 0
          : Math.abs(Math.sin(this.stateTime * 10)) * 0.08)
      : this.state === 'idle'
        ? (this.animCtrl?.suppressIdleBob() ? 0
          : Math.sin(this.stateTime * 2.2) * 0.02) : 0;
    const stretch = this.state === 'jump-up' ? 1.12 : this.state === 'fall' ? 0.96 : 1;
    const squash = this.animCtrl?.suppressSquash() ? 1
      : 1 - this.landSquash * 0.25;
    const hSpeed = Math.hypot(vel.x, vel.z);
    const accel = dt > 0 ? (hSpeed - this.prevSpeed) / dt : 0;
    const turnRate = dt > 0 ? (((this.facing - this.prevFacing + 540) % 360) - 180) / dt : 0;
    this.prevSpeed = hSpeed; this.prevFacing = this.facing;
    // B2a apply: writes ONLY sheep-visual, baseline-relative.
    // Rotation order: qBase * qYaw(facing) * qPitch * qRoll.
    // B2a off/landing: pitch=roll=0 (B1 facing on baseline).
    try {
      const b2 = this.b2a.step({ state: this.state, speed: hSpeed, accel,
        turnRate, landing: !!this.animCtrl?.isLandingPlaying(), dt });
      const useB2 = this.b2a.enabled && !this.animCtrl?.isLandingPlaying();
      const q = composeVisualRotation(this.visualBase.rot, this.facing,
        useB2 ? b2.pitch : 0, useB2 ? b2.roll : 0);
      this.visual.setRotation(new Quat(q.x, q.y, q.z, q.w));
      this.visual.setPosition(this.visualBase.pos.x,
        this.visualBase.pos.y + (useB2 && this.state === 'move' ? b2.bob : bob),
        this.visualBase.pos.z);
      this.visual.setScale(
        this.visualBase.scale.x * Math.min(1.25, 1 / Math.sqrt(squash)),
        this.visualBase.scale.y * stretch * squash, this.visualBase.scale.z);
    } catch (e) {
      // Exception: disable B2a, restore exact original baseline.
      this.b2a.enabled = false; this.b2a.reset();
      const r = visualBaseRestore(this.visualBase);
      this.visual.setPosition(r.pos.x, r.pos.y, r.pos.z);
      this.visual.setRotation(new Quat(r.rot.x, r.rot.y, r.rot.z, r.rot.w));
      this.visual.setScale(r.scale.x, r.scale.y, r.scale.z);
      console.log(`[STAGE-B2A] ERROR fallback=baseline-restored error=${e}`);
    }
    // Follow camera: frame-rate independent exponential smoothing.
    const sp = this.sheep.worldPosition;
    const desired = new Vec3(sp.x + CAM_OFFSET.x, sp.y + CAM_OFFSET.y, sp.z + CAM_OFFSET.z);
    const cur = this.cam.worldPosition;
    const k = 1 - Math.exp(-dt * 5);
    this.cam.setWorldPosition(cur.x + (desired.x - cur.x) * k,
      cur.y + (desired.y - cur.y) * k, cur.z + (desired.z - cur.z) * k);
    this.cam.lookAt(new Vec3(sp.x, sp.y + 0.5, sp.z));
    if (++this.logTick % 120 === 0)
      this.log('TICK', `state=${this.state} pos=(${sp.x.toFixed(2)},${sp.y.toFixed(2)},${sp.z.toFixed(2)}) vel=(${vel.x.toFixed(2)},${vel.y.toFixed(2)},${vel.z.toFixed(2)}) grounded=${grounded} euler=(${this.sheep.eulerAngles.x.toFixed(1)},${this.sheep.eulerAngles.y.toFixed(1)},${this.sheep.eulerAngles.z.toFixed(1)})`);
    this.label.string = `YLJ-006 greybox  state=${this.state}  WASD move / Space jump / V anim / B B2a`;
  }
}
