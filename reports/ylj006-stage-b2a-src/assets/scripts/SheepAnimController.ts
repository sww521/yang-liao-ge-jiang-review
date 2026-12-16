// YLJ-006 Stage B1: idle + landing skeletal animation only.
// Final plan: dca9589f7e24e460732cd9d8f67df1ee9397bd3f
// Read-only w.r.t. gameplay: this controller only receives a state
// snapshot + landed notification from GreyboxMain. It NEVER writes
// the physics root, RigidBody, Collider, camera, model calibration
// (instance scale/y/yaw) or sheep-visual procedural transform.
// The only nodes it writes are model-internal bone/descendant nodes,
// and only when restoring the pre-animation TRS snapshot.
// Root Motion: GLB track analysis showed Root translation is
// constant (0,0,0) for idle/landing; no animation displacement is
// read or applied anywhere. Physics root is the sole motion source.
import { _decorator, Component, Node, Vec3, Quat, SkeletalAnimation,
  AnimationClip } from 'cc';
const { ccclass } = _decorator;

interface BoneSnap { node: Node; pos: Vec3; rot: Quat; scale: Vec3; }

@ccclass('SheepAnimController')
export class SheepAnimController extends Component {
  private anim: SkeletalAnimation | null = null;
  private snapshot: BoneSnap[] = [];
  private snapshotValid = false;
  private masterOn = true;          // animation master switch, default ON
  private boneDisabled = false;     // level-2 fallback / snapshot failure
  private idleOk = false;
  private landingOk = false;
  private mode: 'none' | 'idle' | 'landing' = 'none';
  private landingArmed = false;
  private prevState = 'idle';
  private landingElapsed = 0;
  private landingDuration = 0;
  // Landing-failure recovery callbacks (plan 16.2, two phases):
  // cleanup runs BEFORE pose restore (GreyboxMain zeroes its
  // procedural squash state and resets visual residual scale);
  // resume runs only AFTER pose restore, re-arming squash.
  onLandingFailureCleanup: (() => void) | null = null;
  onLandingFailedResumeSquash: (() => void) | null = null;

  private log(msg: string) { console.log(`[STAGE-B1] ${msg}`); }

  // Called by GreyboxMain immediately after model mount, before any
  // play() anywhere (Prefab playOnLoad=false). Snapshot first.
  init(inst: Node) {
    try {
      const rootAnim = inst.getComponent(SkeletalAnimation);
      const childAnim = rootAnim ? null
        : inst.getComponentInChildren(SkeletalAnimation);
      this.anim = rootAnim || childAnim;
      const where = rootAnim ? 'root-self' : (childAnim ? 'children' : 'not-found');
      // Snapshot BEFORE any play(); lookup above does not play.
      try { this.captureSnapshot(inst); }
      catch (e) { this.log(`SNAPSHOT-ERROR error=${e}`); this.snapshotValid = false; }
      this.log(`INIT found=${!!this.anim} foundAt=${where} snapshotBones=${this.snapshot.length} snapshotValid=${this.snapshotValid}`);
      if (!this.snapshotValid) { this.snapshotFail(); return; }
      if (!this.anim) { this.level2('no-SkeletalAnimation'); return; }
      this.idleOk = this.hasState('idle');
      this.landingOk = this.hasState('landing');
      this.log(`CLIPS idle=${this.idleOk} landing=${this.landingOk} others=not-played-B1`);
      if (!this.idleOk) this.log('FALLBACK level=1 clip=idle reason=state-missing');
      if (!this.landingOk) this.log('FALLBACK level=1 clip=landing reason=state-missing');
      if (this.masterOn && this.idleOk) this.playIdle('init');
      else if (this.masterOn && !this.idleOk) this.restoreSnapshot('idle-missing-init');
    } catch (e) {
      this.log(`INIT-ERROR error=${e}`);
      this.level2('init-exception');
    }
  }

  private hasState(name: string): boolean {
    try { return !!this.anim!.getState(name); } catch (e) { return false; }
  }

  // Snapshot ONLY the real skeleton: the SheepArmature subtree.
  // Prefab/GLB structure (verified read-only): FluffySheep has 29
  // SkinnedMeshRenderer mesh nodes plus SheepArmature>Root>
  // (Body>Head>Ear_L/Ear_R, Leg_FL/FR/BL/BR); GLB skin joints = the
  // 9 nodes Root/Body/Head/Ear_L/Ear_R/Leg_FL/Leg_FR/Leg_BL/Leg_BR.
  // Mesh nodes are NOT bones and are excluded; the instance
  // calibration node (inst itself) is never snapshotted/restored.
  private captureSnapshot(inst: Node) {
    const EXPECTED = ['Root', 'Body', 'Head', 'Ear_L', 'Ear_R',
      'Leg_FL', 'Leg_FR', 'Leg_BL', 'Leg_BR'];
    let armature: Node | null = null;
    let descendants = 0;
    const find = (n: Node) => {
      for (const c of n.children) {
        descendants++;
        if (c.name === 'SheepArmature' && !armature) armature = c;
        find(c);
      }
    };
    find(inst);
    if (!armature) throw new Error('armature-not-found name=SheepArmature');
    const out: BoneSnap[] = [];
    const seen = new Map<string, number>();
    const walk = (n: Node) => {
      const p = n.position, r = n.rotation, sc = n.scale;
      const vals = [p?.x, p?.y, p?.z, r?.x, r?.y, r?.z, r?.w,
        sc?.x, sc?.y, sc?.z];
      if (!n.name || !vals.every(v => Number.isFinite(v)))
        throw new Error(`invalid-TRS node=${n.name}`);
      if (Math.abs(sc.x) <= 1e-4 || Math.abs(sc.y) <= 1e-4
          || Math.abs(sc.z) <= 1e-4)
        throw new Error(`degenerate-scale node=${n.name}`);
      const qn = Math.sqrt(r.x * r.x + r.y * r.y + r.z * r.z + r.w * r.w);
      if (!(qn > 0.99 && qn < 1.01))
        throw new Error(`bad-quaternion node=${n.name} norm=${qn}`);
      seen.set(n.name, (seen.get(n.name) || 0) + 1);
      out.push({ node: n, pos: p.clone(), rot: r.clone(), scale: sc.clone() });
      for (const c of n.children) walk(c);
    };
    walk(armature);
    for (const name of EXPECTED) {
      if (seen.get(name) !== 1)
        throw new Error(`joint-check name=${name} count=${seen.get(name) || 0}`);
    }
    this.snapshot = out;
    this.snapshotValid = out.length === EXPECTED.length + 1;
    if (!this.snapshotValid)
      throw new Error(`bone-count bones=${out.length} expected=${EXPECTED.length + 1}`);
    this.log(`SNAPSHOT captured=true armature=SheepArmature bones=${out.length} joints=${EXPECTED.length} nonBoneExcluded=${descendants - out.length} names=${out.map(b => b.node.name).join(',')} beforeAnyPlay=true`);
  }

  private snapshotFail() {
    this.boneDisabled = true; this.mode = 'none';
    try { if (this.anim) (this.anim as any).enabled = false; } catch (e) { /* ignore */ }
    this.log('SNAPSHOT-FAIL fallback=stageA boneAnimation=disabled');
    this.log('FALLBACK level=2 reason=snapshot-fail');
  }

  private level2(reason: string) {
    const wasPlaying = this.mode !== 'none';
    this.boneDisabled = true; this.mode = 'none';
    try { (this.anim as any)?.stop?.(); } catch (e) { /* ignore */ }
    try { if (this.anim) (this.anim as any).enabled = false; } catch (e) { /* ignore */ }
    if (this.snapshotValid && wasPlaying) this.restoreSnapshot(`level2-${reason}`);
    this.log(`FALLBACK level=2 reason=${reason} pose=${this.snapshotValid ? 'snapshot' : 'static-untouched'}`);
  }

  private restoreSnapshot(reason: string) {
    if (!this.snapshotValid) {
      this.log(`POSE-RESTORE-FAILED reason=${reason} snapshot=invalid`);
      return;
    }
    for (const b of this.snapshot) {
      b.node.setPosition(b.pos);
      b.node.setRotation(b.rot);
      b.node.setScale(b.scale);
    }
    this.log(`POSE-RESTORE via=snapshot reason=${reason} bones=${this.snapshot.length}`);
  }

  private playIdle(reason: string) {
    if (!this.anim || !this.idleOk || this.boneDisabled || !this.masterOn) return;
    try {
      const st: any = this.anim.getState('idle');
      st.wrapMode = AnimationClip.WrapMode.Loop;
      this.anim.play('idle');
      this.mode = 'idle';
      this.log(`PLAY idle loop=true reason=${reason}`);
    } catch (e) {
      this.idleOk = false; this.mode = 'none';
      try { (this.anim as any)?.stop?.(); } catch (err) { /* ignore */ }
      this.restoreSnapshot('idle-play-exception');
      this.log(`FALLBACK level=1 clip=idle reason=play-exception error=${e}`);
    }
  }

  // Read-only state feed from GreyboxMain (every frame).
  notifyState(state: string) {
    try {
      if ((state === 'jump-up' || state === 'fall')
          && this.prevState !== 'jump-up' && this.prevState !== 'fall') {
        this.landingArmed = true;
        this.log(`LANDING-ARMED by=${state}`);
      }
      if (state === 'jump-up' && this.mode === 'landing') {
        // Re-jump interrupts landing same frame; never lock input.
        this.mode = 'none';
        this.log('LANDING-INTERRUPTED by=jump');
        if (this.idleOk) this.playIdle('landing-interrupted');
        else { try { (this.anim as any)?.stop?.(); } catch (e) { /* ignore */ }
          this.restoreSnapshot('landing-interrupted-no-idle'); }
      }
      this.prevState = state;
    } catch (e) { this.log(`NOTIFY-STATE-ERROR error=${e}`); }
  }

  // Landed notification: armed flag is consumed on receipt, even if
  // the clip is missing/disabled/fails (plan 14.3/15).
  notifyLanded() {
    try {
      if (!this.landingArmed) {
        this.log('LANDING-SKIP reason=not-armed');
        return;
      }
      this.landingArmed = false; // consumed immediately, unconditionally
      if (!this.masterOn || this.boneDisabled || !this.landingOk || !this.anim) {
        this.log(`LANDING-SKIP reason=${!this.masterOn ? 'master-off'
          : this.boneDisabled ? 'bone-disabled' : 'landing-unavailable'} armedConsumed=true`);
        return;
      }
      const st: any = this.anim.getState('landing');
      st.wrapMode = AnimationClip.WrapMode.Normal;
      this.landingDuration = st.duration || 0;
      this.landingElapsed = 0;
      this.anim.play('landing');
      this.mode = 'landing';
      this.log(`PLAY landing once=true duration=${this.landingDuration}`);
    } catch (e) {
      this.landingFailure(e);
    }
  }

  // Plan 16.2 strict order: (1) stop anomaly + disable landing
  // retry for this run; (2) GreyboxMain cleanup callback zeroes
  // procedural squash state and resets visual residual scale;
  // (3) restore bone snapshot / verified idle pose; (4) only then
  // resume procedural squash via the resume callback. No landing
  // mid-frame may remain under procedural squash.
  private landingFailure(e: any) {
    this.landingOk = false; this.mode = 'none'; // retry disabled
    try { (this.anim as any)?.stop?.(); } catch (err) { /* ignore */ }
    this.log('LANDING-FAILURE step=1-stop retryDisabled=true');
    try { this.onLandingFailureCleanup?.(); } catch (err) { /* ignore */ }
    this.log('LANDING-FAILURE step=2-procedural-cleanup');
    if (this.snapshotValid) {
      this.restoreSnapshot('landing-exception');
      if (this.idleOk && this.masterOn) this.playIdle('landing-exception-recovered');
    } else if (this.idleOk) this.playIdle('landing-exception');
    else this.level2('landing-exception-no-pose-source');
    this.log('LANDING-FAILURE step=3-pose-restored');
    this.log(`FALLBACK level=1 clip=landing reason=play-exception error=${e}`);
    try { this.onLandingFailedResumeSquash?.(); } catch (err) { /* ignore */ }
    this.log('LANDING-FAILURE step=4-squash-resumed');
  }

  update(dt: number) {
    if (this.mode !== 'landing' || !this.anim) return;
    try {
      this.landingElapsed += dt;
      const st: any = this.anim.getState('landing');
      const done = this.landingElapsed > 0.05
        && (!st || !st.isPlaying
          || (this.landingDuration > 0 && st.time >= this.landingDuration));
      const timedOut = this.landingDuration > 0
        && this.landingElapsed > this.landingDuration + 2;
      if (timedOut && !done) { this.landingFailure('poll-timeout'); return; }
      if (done) {
        this.mode = 'none'; this.landingElapsed = 0;
        this.log('LANDING-DONE returned=idle');
        if (this.idleOk) this.playIdle('landing-done');
        else this.restoreSnapshot('landing-done-no-idle');
      }
    } catch (e) { this.landingFailure(e); }
  }

  isMasterSwitchOn() { return this.masterOn; }

  // Master switch: OFF restores Stage A same frame (stop + snapshot);
  // ON only with a valid snapshot and no level-2 disable.
  setMasterSwitch(on: boolean) {
    if (on === this.masterOn) return;
    this.masterOn = on;
    this.log(`MASTER-SWITCH on=${on}`);
    try {
      if (!on) {
        this.mode = 'none';
        try { (this.anim as any)?.stop?.(); } catch (e) { /* ignore */ }
        this.restoreSnapshot('master-off');
      } else if (this.snapshotValid && !this.boneDisabled && this.idleOk) {
        this.playIdle('master-on');
      } else {
        this.log(`MASTER-ON-BLOCKED snapshotValid=${this.snapshotValid} boneDisabled=${this.boneDisabled} idleOk=${this.idleOk} fallback=stageA`);
      }
    } catch (e) { this.log(`MASTER-SWITCH-ERROR error=${e}`); this.level2('master-switch-exception'); }
  }

  // Procedural gating queries for GreyboxMain (read-only).
  suppressIdleBob(): boolean {
    return this.masterOn && !this.boneDisabled && this.snapshotValid
      && (this.mode === 'idle' || this.mode === 'landing');
  }
  suppressMoveBob(): boolean { return this.mode === 'landing'; }
  suppressSquash(): boolean {
    return this.masterOn && !this.boneDisabled && this.snapshotValid && this.landingOk;
  }
  isLandingPlaying(): boolean { return this.mode === 'landing'; }
}

// ===== Stage B2a procedural presentation (plan 7107bed2) =====
// Pure solver: absolute values from baseline each frame, no
// accumulation, single writer per channel, landing yields to B1.
// Ear micro-motion: DISABLED pending Creator sampling-order proof.
export interface B2aInput { state: string; speed: number; accel: number;
  turnRate: number; landing: boolean; dt: number; }
export interface QuatLike { x: number; y: number; z: number; w: number; }
export interface VisualBase { pos: { x: number; y: number; z: number };
  rot: QuatLike; scale: { x: number; y: number; z: number }; }
// Capture the sheep-visual ORIGINAL baseline (position, rotation
// quaternion, scale) at runtime. Never assume identity rotation.
export function captureVisualBase(pos: any, rot: any, scale: any): VisualBase {
  const vals = [pos?.x, pos?.y, pos?.z, rot?.x, rot?.y, rot?.z, rot?.w,
    scale?.x, scale?.y, scale?.z];
  if (!vals.every((v: any) => Number.isFinite(v)))
    throw new Error('visual-base-invalid-TRS');
  const n = Math.hypot(rot.x, rot.y, rot.z, rot.w);
  if (!(n > 0.99 && n < 1.01)) throw new Error('visual-base-bad-quaternion');
  return { pos: { x: pos.x, y: pos.y, z: pos.z },
    rot: { x: rot.x / n, y: rot.y / n, z: rot.z / n, w: rot.w / n },
    scale: { x: scale.x, y: scale.y, z: scale.z } };
}
// Exact baseline restore values (copies; mutating them is safe).
export function visualBaseRestore(b: VisualBase): VisualBase {
  return { pos: { ...b.pos }, rot: { ...b.rot }, scale: { ...b.scale } };
}
function axisQuat(ax: number, ay: number, az: number, deg: number): QuatLike {
  const h = (Number.isFinite(deg) ? deg : 0) * Math.PI / 360;
  const s = Math.sin(h);
  return { x: ax * s, y: ay * s, z: az * s, w: Math.cos(h) };
}
function qmul(a: QuatLike, b: QuatLike): QuatLike {
  return { x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
    y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
    z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
    w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z };
}
// Composition order (documented, single writer):
//   q = qBase * qYaw(facing) * qPitch * qRoll
// i.e. procedural yaw/pitch/roll are applied in the baseline frame,
// pitch before roll. B2a off => pitch=roll=0 => qBase*qYaw (B1 facing
// behaviour, baseline preserved). Exact baseline = facing=pitch=roll=0.
export function composeVisualRotation(base: QuatLike, facingDeg: number,
    pitchDeg: number, rollDeg: number): QuatLike {
  const q = qmul(qmul(qmul(base, axisQuat(0, 1, 0, facingDeg)),
    axisQuat(1, 0, 0, pitchDeg)), axisQuat(0, 0, 1, rollDeg));
  const n = Math.hypot(q.x, q.y, q.z, q.w) || 1;
  return { x: q.x / n, y: q.y / n, z: q.z / n, w: q.w / n };
}
export class B2aProcedural {
  enabled = true; bobOn = true; startStopOn = true; rollOn = true;
  jumpOn = true; earOn = false; // ear forced off, unverified order
  private phase = 0; private pitch = 0; private roll = 0; private bob = 0;
  private bobEnv = 0; private prevState = 'idle'; private prevLanding = false;
  setEar(on: boolean) { this.earOn = false; return false; }
  reset() { this.phase = 0; this.pitch = 0; this.roll = 0; this.bob = 0;
    this.bobEnv = 0; this.prevState = 'idle'; this.prevLanding = false; }
  private damp(cur: number, target: number, dt: number, rate: number) {
    const k = 1 - Math.exp(-rate * Math.min(Math.max(dt, 0), 0.05));
    let v = cur + (target - cur) * k;
    if (!Number.isFinite(v)) v = 0;
    if (Math.abs(v) < 1e-4 && Math.abs(target) < 1e-4) v = 0;
    return v;
  }
  step(inp: B2aInput) {
    const dt = Number.isFinite(inp.dt) ? Math.min(Math.max(inp.dt, 0), 0.05) : 0;
    const speed = Number.isFinite(inp.speed) ? Math.max(0, inp.speed) : 0;
    const accel = Number.isFinite(inp.accel) ? inp.accel : 0;
    const turn = Number.isFinite(inp.turnRate) ? inp.turnRate : 0;
    const state = typeof inp.state === 'string' ? inp.state : 'idle';
    // Bob continuity: entering move from idle/air/landing restarts
    // phase at a zero crossing; an amplitude envelope ramps bob in
    // and out, so stop/restart/jump/land never jump in height.
    if (state === 'move' && this.prevState !== 'move') this.phase = 0;
    if (inp.landing && !this.prevLanding) this.phase = 0;
    this.prevState = state; this.prevLanding = !!inp.landing;
    if (!this.enabled || inp.landing) {
      this.pitch = this.damp(this.pitch, 0, dt, 18);
      this.roll = this.damp(this.roll, 0, dt, 18);
      this.bobEnv = this.damp(this.bobEnv, 0, dt, 18);
      this.bob = this.damp(this.bob, 0, dt, 18);
      if (!this.enabled) this.reset();
      return { bob: this.bob, pitch: this.pitch, roll: this.roll, ear: 0 };
    }
    const grounded = state === 'move' || state === 'idle';
    const bobActive = this.bobOn && state === 'move' && speed > 0.05;
    this.bobEnv = this.damp(this.bobEnv, bobActive ? 1 : 0, dt, 10);
    if (bobActive) {
      this.phase += dt * (6 + speed * 1.6);
      const amp = Math.min(0.09, 0.03 + speed * 0.015);
      this.bob = this.bobEnv * Math.abs(Math.sin(this.phase)) * amp;
    } else this.bob = this.damp(this.bob, 0, dt, 14);
    // pitch: air pose wins over start/stop (single writer)
    let pitchT = 0;
    if (this.jumpOn && state === 'jump-up') pitchT = -7;
    else if (this.jumpOn && state === 'fall') pitchT = 9;
    else if (this.startStopOn && grounded)
      pitchT = Math.max(-8, Math.min(8, accel * 0.9));
    this.pitch = this.damp(this.pitch, pitchT, dt, grounded ? 10 : 8);
    this.pitch = Math.max(-12, Math.min(12, this.pitch));
    // roll: continuous turning bank, clamped, no accumulation
    const rollT = this.rollOn && grounded
      ? Math.max(-10, Math.min(10, turn * 0.06)) : 0;
    this.roll = this.damp(this.roll, rollT, dt, 10);
    return { bob: this.bob, pitch: this.pitch, roll: this.roll, ear: 0 };
  }
}
