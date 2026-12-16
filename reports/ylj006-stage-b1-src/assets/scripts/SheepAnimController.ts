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
  // Set by GreyboxMain: called on landing-clip failure AFTER pose
  // restore, so procedural squash can resume with no bone residue.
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
      this.log(`INIT found=${!!this.anim} foundAt=${where} snapshotBones=${this.snapshot.length}`);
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

  private captureSnapshot(inst: Node) {
    const out: BoneSnap[] = [];
    const walk = (n: Node) => {
      for (const c of n.children) {
        const p = c.position, r = c.rotation, s = c.scale;
        const vals = [p.x, p.y, p.z, r.x, r.y, r.z, r.w, s.x, s.y, s.z];
        if (!vals.every(v => Number.isFinite(v)))
          throw new Error(`non-finite-TRS node=${c.name}`);
        out.push({ node: c, pos: p.clone(), rot: r.clone(), scale: s.clone() });
        walk(c);
      }
    };
    walk(inst); // descendants only: instance calibration node excluded
    this.snapshot = out;
    this.snapshotValid = out.length > 0;
    this.log(`SNAPSHOT captured=${this.snapshotValid} bones=${out.length} beforeAnyPlay=true`);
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

  // Plan 16.2 order: stop anomaly -> (GreyboxMain clears squash via
  // callback after pose restore) -> snapshot/idle pose -> resume squash.
  private landingFailure(e: any) {
    this.landingOk = false; this.mode = 'none';
    try { (this.anim as any)?.stop?.(); } catch (err) { /* ignore */ }
    if (this.snapshotValid) {
      this.restoreSnapshot('landing-exception');
      if (this.idleOk && this.masterOn) this.playIdle('landing-exception-recovered');
    } else if (this.idleOk) this.playIdle('landing-exception');
    else this.level2('landing-exception-no-pose-source');
    this.log(`FALLBACK level=1 clip=landing reason=play-exception error=${e}`);
    try { this.onLandingFailedResumeSquash?.(); } catch (err) { /* ignore */ }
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
