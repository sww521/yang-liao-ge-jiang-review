// S3-02-02 3D foundation isolation. Real Bullet, STANDBY never auto-runs.
// G=SCRIPTED-INPUT auto check, WASD/arrows=joystick-vector stand-in,
// R=reset, B=export log. Jump/burst/brace/topHit INTERFACE-ONLY.
// All numbers TEST-ONLY (FoundationCore). No fixture migration.
import { _decorator, Component, Node, Vec3, RigidBody, BoxCollider,
  CapsuleCollider, PhysicsSystem, ERigidBodyType, Label, Canvas,
  DirectionalLight, MeshRenderer, utils, Material, Color, input, Input,
  EventKeyboard, KeyCode, VERSION, PhysicsMaterial, resources, Prefab,
  instantiate, SkeletalAnimation } from 'cc';
import { FOUNDATION_CONFIG as C, mapInputToWorld, smoothFactor,
  WriteOwnership, requestD1Action, facingYawDeg, ContactTracker, checkResetState, RESET_TOLERANCES, autoStartDecision, evaluateDrift } from './FoundationCore';
import { cubeRouteDecision, FORWARD_CUBE_INPUT } from './FoundationRoute';
import { AppliedInputTracker, stepRangeLabel, AppliedRecord } from './FoundationInput';
import { evaluateGroupMask, EXPECTED_SHEEP_GROUP_MASK, EXPECTED_CUBE_GROUP_MASK, GroupMask } from './FoundationGroup';
const { ccclass } = _decorator;
const GROUND = 1, SHEEP = 2, PROP = 4;
// R3 route (TEST-ONLY): south waypoint on cube centerline x=2.6, z=2.3 is
// 1.05m south of expanded contact boundary (cube z0.4+half0.5+radius0.35=1.25).
const CUBE_ROUTE_SOUTH_X = 2.6;
const CUBE_ROUTE_SOUTH_Z = 2.3;
@ccclass('FoundationIsolation')
export class FoundationIsolation extends Component {
  private runId = 'FOUND-' + new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)
    + '-' + Math.floor(Math.random() * 0xffff).toString(16).padStart(4, '0');
  private logs: string[] = []; private seq = 0; private nowMs = 0;
  private ownership = new WriteOwnership();
  private physicsRoot!: Node; private visualRoot!: Node; private sheepRb!: RigidBody;
  private cube!: Node; private sheepCol!: CapsuleCollider; private cubeCol!: BoxCollider;
  private groupMaskFirstStepDone = false; private groupMaskOk = false;
  private cubeHome = new Vec3(2.6, 0.51, 0.4); // TEST-ONLY near rest
  private label!: Label; private keys = new Set<number>();
  private contacts = new ContactTracker(); // R1 H2 current state, never cleared on Reset
  private physicsStepCount = 0; private stepAcc = 0; private manualStepOk = false;
  private resetTx = 0;
  private resetPending: { why: string; tx: number; startStep: number; syncOk: boolean;
    before: string; done: (ok: boolean, reason?: string) => void } | null = null; private modelLoaded = false;
  private idlePlaying = false; private autoPhase = ''; private autoMs = 0;
  private nextInput = { x: 0, y: 0 }; // R3.2: computed for a LATER cycle, never logged as applied
  private inputTracker = new AppliedInputTracker();
  private pendingRouteLogs: string[] = []; // primitive snapshots, flushed after physics steps
  private driftSamples: Vec3[] = [];
  private cubeStart = new Vec3(); private checks: Record<string, boolean> = {};
  private cubeContactSeen = false; // R3 H2 history: Enter sets, Exit never clears
  private phaseStartPos = new Vec3(); private phaseStartInput = { x: 0, y: 0 };
  // R3.1 H1 route execution evidence: throttled actual-input records.
  private routeLogCount = 0; private lastRouteLogInput = { x: 999, y: 999 };
  private lastRouteLogMs = -9999; private forwardCubeLogged = false;
  private visualYaw = 180;
  private log(tag: string, msg: string) {
    const line = `[${this.runId}] [${++this.seq}] [${tag}] t=${this.nowMs.toFixed(0)}ms ${msg}`;
    this.logs.push(line); console.log(line);
  }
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
  private box(name: string, p: Vec3, s: Vec3, rgb: number[], group: number,
      type: ERigidBodyType = ERigidBodyType.STATIC) {
    const n = new Node(name); n.setPosition(p); this.node.addChild(n);
    const mr = n.addComponent(MeshRenderer); mr.mesh = this.boxMesh(s.x, s.y, s.z);
    mr.setMaterial(this.mat(rgb[0], rgb[1], rgb[2]), 0);
    const col = n.addComponent(BoxCollider); col.size = s.clone();
    const pm = new PhysicsMaterial(); pm.friction = 0.8; pm.restitution = 0; col.material = pm;
    const rb = n.addComponent(RigidBody); rb.type = type;
    if (type === ERigidBodyType.DYNAMIC) rb.mass = 1; // static: never set mass=0 (Physics warning)
    rb.useGravity = type === ERigidBodyType.DYNAMIC;
    (rb as any).allowSleep = false;
    if (name === 'DynamicCube') {
      this.cubeCol = col;
      this.logGroupMask(name, 'post-rigidbody', col, EXPECTED_CUBE_GROUP_MASK);
      this.logGroupMask(name, 'pre-set', col, EXPECTED_CUBE_GROUP_MASK);
    }
    try { col.setGroup(group); col.setMask(GROUND | SHEEP | PROP); } catch (e) { this.log('GM', `${e}`); }
    if (name === 'DynamicCube') this.logGroupMask(name, 'post-set', col, EXPECTED_CUBE_GROUP_MASK);
    this.log('BUILD', `${name} type=${type} pos=(${p.x},${p.y},${p.z}) size=(${s.x},${s.y},${s.z}) TEST-ONLY`);
    return n;
  }
  onLoad() {
    const ps: any = PhysicsSystem.instance;
    try { if (ps) { ps.enable = true; ps.gravity = new Vec3(0, -C.gravity, 0);
      ps.fixedTimeStep = 1 / 60;
      // R1 H1: manual stepping so Reset waits count REAL physics steps
      // (2C-proven pipeline step+emitEvents; syncAfterEvents not required).
      this.manualStepOk = typeof ps.step === 'function'
        && typeof ps.emitEvents === 'function'
        && typeof ps.syncSceneToPhysics === 'function';
      ps.autoSimulation = !this.manualStepOk;
      if (!this.manualStepOk) this.log('ENV', 'BLOCKED manual-step API missing step/emitEvents/syncSceneToPhysics; Reset verification will fail-closed');
    } }
    catch (e) { this.log('ENV', `physics setup threw ${e}`); }
    this.log('ENV', `runId=${this.runId} engineVersion=${VERSION} creatorExpected=3.8.6 physicsEnable=${ps?.enable} physicsWorld=${ps?.physicsWorld?.constructor?.name} gravity=${ps?.gravity?.y} scene=FoundationIsolation manualStepOk=${this.manualStepOk} packageHashRuntime=UNAVAILABLE runtimeHead=UNAVAILABLE`);
    // Write ownership: one writer per transform (H4).
    [['PhysicsRoot','Bullet'],['VisualRoot','VisualMount+Facing'],
     ['Skeleton','SkeletalAnimation'],['CameraRig','CameraFollow']]
      .forEach(([n,w]) => this.log('OWNERSHIP', `${n} writer=${w} ${this.ownership.claim(n,w).reason}`));
    this.box('Ground', new Vec3(0,-0.5,0), new Vec3(24,1,18), [110,190,95], GROUND);
    this.box('ObstacleWall', new Vec3(0,1,-2.2), new Vec3(5,2,0.6), [170,120,80], GROUND);
    this.cube = this.box('DynamicCube', this.cubeHome.clone(), new Vec3(1,1,1),
      [230,160,60], PROP, ERigidBodyType.DYNAMIC);
    const cubeCol = this.cube.getComponent(BoxCollider)!;
    cubeCol.on('onCollisionEnter', (ev: any) => this.onContact('DynamicCube', ev), this);
    cubeCol.on('onCollisionExit', (ev: any) => this.onContactExit('DynamicCube', ev), this);
    // PhysicsRoot: sole physics transform writer = Bullet.
    this.physicsRoot = new Node('PhysicsRoot');
    this.physicsRoot.setPosition(C.home.x, C.home.y, C.home.z);
    this.node.addChild(this.physicsRoot);
    const cap = this.physicsRoot.addComponent(CapsuleCollider);
    this.sheepCol = cap;
    cap.radius = C.capsuleRadius; (cap as any).cylinderHeight = C.capsuleCylinderHeight;
    const pm = new PhysicsMaterial(); pm.friction = 0.8; pm.restitution = 0; cap.material = pm;
    // R3.3: align with 2A proven order: RigidBody first, then group/mask.
    this.sheepRb = this.physicsRoot.addComponent(RigidBody);
    this.sheepRb.type = ERigidBodyType.DYNAMIC; this.sheepRb.mass = C.mass;
    this.sheepRb.angularFactor = new Vec3(0, 0, 0);
    (this.sheepRb as any).allowSleep = false; (this.sheepRb as any).useCCD = true;
    this.logGroupMask('PhysicsRoot', 'post-rigidbody', cap, EXPECTED_SHEEP_GROUP_MASK);
    this.logGroupMask('PhysicsRoot', 'pre-set', cap, EXPECTED_SHEEP_GROUP_MASK);
    try { cap.setGroup(SHEEP); cap.setMask(GROUND | PROP); } catch (e) { this.log('GM', `${e}`); }
    this.logGroupMask('PhysicsRoot', 'post-set', cap, EXPECTED_SHEEP_GROUP_MASK);
    cap.on('onCollisionEnter', (ev: any) => this.onContact('PhysicsRoot', ev), this);
    cap.on('onCollisionExit', (ev: any) => this.onContactExit('PhysicsRoot', ev), this);
    // VisualRoot: child, mount+facing only, never writes PhysicsRoot.
    this.visualRoot = new Node('VisualRoot'); this.physicsRoot.addChild(this.visualRoot);
    const placeholder = new Node('BoxPlaceholder'); this.visualRoot.addChild(placeholder);
    const pmr = placeholder.addComponent(MeshRenderer);
    pmr.mesh = this.boxMesh(0.7, 0.7, 0.9); pmr.setMaterial(this.mat(250,246,230), 0);
    placeholder.setPosition(0, -0.3, 0);
    try {
      resources.load('sheep/fluffy-sheep-runtime', Prefab, (err, prefab) => {
        if (err || !prefab) { this.log('MODEL', `MODEL-LOAD-FAILED err=${err} placeholder-visible`); return; }
        const inst = instantiate(prefab); inst.name = 'Skeleton';
        inst.setPosition(0, C.modelY, 0); inst.setRotationFromEuler(0, C.modelYawDeg, 0);
        inst.setScale(C.modelScale, C.modelScale, C.modelScale);
        this.visualRoot.addChild(inst); placeholder.active = false;
        this.modelLoaded = true;
        const rootAnim = inst.getComponent(SkeletalAnimation);
        const anim = rootAnim ?? inst.getComponentInChildren(SkeletalAnimation);
        const foundAt = rootAnim ? 'root-self' : (anim ? 'children' : 'not-found');
        let idleOk = false;
        try { idleOk = !!anim?.getState('idle'); } catch (e) { idleOk = false; }
        this.log('MODEL', `MODEL-MOUNTED scale=1 y=-0.65 yaw=180 animFoundAt=${foundAt} idleState=${idleOk}`);
        if (anim && idleOk) {
          try { anim.play('idle'); this.idlePlaying = true;
            this.log('ANIM', `playing=idle foundAt=${foundAt} rootMotionWritesPhysicsRoot=false`); }
          catch (e) { this.log('ANIM', `play idle threw ${e}`); }
        } else this.log('ANIM', `SkeletalAnimation/idle NOT FOUND foundAt=${foundAt} idleState=${idleOk}`);
      });
    } catch (e) { this.log('MODEL', `MODEL-LOAD-THREW ${e}`); }
    const cam = this.node.parent?.getChildByName('Main Camera');
    if (cam) { cam.name = 'CameraRig'; this.snapCamera(cam); }
    const ln = new Node('Light'); this.node.addChild(ln);
    ln.setRotationFromEuler(-50, -30, 0); ln.addComponent(DirectionalLight);
    const canvas = new Node('Canvas'); this.node.addChild(canvas); canvas.addComponent(Canvas);
    const lnode = new Node('Status'); canvas.addChild(lnode); lnode.setPosition(-360, 300, 0);
    this.label = lnode.addComponent(Label); this.label.fontSize = 24;
    this.label.string = 'STANDBY: press G auto-check; WASD move; R reset; B log';
    input.on(Input.EventType.KEY_DOWN, (e: EventKeyboard) => this.onKey(e.keyCode, true));
    input.on(Input.EventType.KEY_UP, (e: EventKeyboard) => this.onKey(e.keyCode, false));
    this.log('STANDBY', 'no auto-run; G=SCRIPTED-INPUT; D1 jump/burst/brace/topHit INTERFACE-ONLY');
  }
  private snapCamera(cam: Node) {
    const p = this.physicsRoot?.worldPosition ?? new Vec3(C.home.x, C.home.y, C.home.z);
    cam.setPosition(p.x + C.cameraOffset.x, p.y + C.cameraOffset.y, p.z + C.cameraOffset.z);
    cam.setRotationFromEuler(-42, 0, 0);
  }
  private onContact(self: string, ev: any) {
    const other = ev?.otherCollider?.node?.name ?? '?';
    const n = this.contacts.enter(self, other);
    if ((self === 'PhysicsRoot' && other === 'DynamicCube')
      || (self === 'DynamicCube' && other === 'PhysicsRoot')) {
      if (!this.cubeContactSeen) this.log('CUBE-CONTACT-SEEN', `real CONTACT-ENTER ${self} vs ${other} step=${this.physicsStepCount} phase=${this.autoPhase || 'manual'}`);
      this.cubeContactSeen = true;
    }
    this.log('CONTACT-ENTER', `${self} vs ${other} count=${n} step=${this.physicsStepCount} pos=${this.fmt(this.physicsRoot.worldPosition)}`);
    this.log('CONTACT-STATE', this.contacts.snapshot().join(' ') || 'none');
  }
  private onContactExit(self: string, ev: any) {
    const other = ev?.otherCollider?.node?.name ?? '?';
    const n = this.contacts.exit(self, other);
    this.log('CONTACT-EXIT', `${self} vs ${other} count=${n} step=${this.physicsStepCount}`);
    this.log('CONTACT-STATE', this.contacts.snapshot().join(' ') || 'none');
  }
  private fmt(p: Vec3) { return `(${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)})`; }
  private fmtIn(i: { x: number; y: number }) { return `(${i.x.toFixed(2)},${i.y.toFixed(2)})`; }
  // R3.3: REAL runtime readback only. Missing/throwing getter -> NaN
  // fail-closed verdict, never the preset value, never disables collision.
  private readGroupMask(col: any): GroupMask {
    try {
      const group = typeof col?.getGroup === 'function' ? col.getGroup() : NaN;
      const mask = typeof col?.getMask === 'function' ? col.getMask() : NaN;
      return { group, mask };
    } catch (e) { return { group: NaN, mask: NaN }; }
  }
  private logGroupMask(name: string, stage: string, col: any,
      expected: GroupMask): GroupMask {
    const v = this.readGroupMask(col);
    const match = v.group === expected.group && v.mask === expected.mask;
    this.log('GROUP-MASK', `${name} stage=${stage} group=${v.group} mask=${v.mask} expectedGroup=${expected.group} expectedMask=${expected.mask} match=${match} step=${this.physicsStepCount}`);
    return v;
  }
  private logGroupMaskFirstStep() {
    if (this.groupMaskFirstStepDone || !this.sheepCol || !this.cubeCol) return;
    this.groupMaskFirstStepDone = true;
    const sheep = this.logGroupMask('PhysicsRoot', 'first-physics-step', this.sheepCol, EXPECTED_SHEEP_GROUP_MASK);
    const cube = this.logGroupMask('DynamicCube', 'first-physics-step', this.cubeCol, EXPECTED_CUBE_GROUP_MASK);
    const verdict = evaluateGroupMask(sheep, cube);
    this.groupMaskOk = verdict.ok;
    this.log('GROUP-MASK', `verdict ok=${verdict.ok} sheepOk=${verdict.sheepOk} cubeOk=${verdict.cubeOk} sheepMaskIncludesCube=${verdict.sheepMaskIncludesCube} cubeMaskIncludesSheep=${verdict.cubeMaskIncludesSheep} mutual=${verdict.mutual} failures=${verdict.failures.join(',') || 'none'} step=${this.physicsStepCount}`);
  }
  // R3.2: queue primitive snapshot; flushed after physics steps with step range.
  private queueRouteLog(rec: AppliedRecord, extra: string) {
    const wd = mapInputToWorld(rec.appliedInput, { x: 0, z: -1 }, { x: 1, z: 0 });
    this.pendingRouteLogs.push(`phase=${rec.phase} inputSource=${rec.inputSource} appliedInput=${this.fmtIn(rec.appliedInput)} nextInput=${this.fmtIn(this.nextInput)} nextAppliesFrom=next-update-cycle worldDirection=(${wd.x.toFixed(2)},${wd.z.toFixed(2)}) updateCycle=${rec.updateCycle} physicsStepStart=${rec.physicsStepStart} autoMs=${rec.autoMs.toFixed(0)} ${extra}`);
  }
  // Cocos 3.8 RigidBody velocity is out-param getter only, no property
  // (E3首测红字根因: property read undefined -> reading 'y' every frame,
  // update threw before physics step/camera). Missing API -> NaN (fail-closed).
  private linVel(rb: RigidBody): Vec3 { const v = new Vec3(NaN, NaN, NaN);
    try { rb.getLinearVelocity(v); } catch (e) { /* NaN fail-closed */ } return v; }
  private angVel(rb: RigidBody): Vec3 { const v = new Vec3(NaN, NaN, NaN);
    try { (rb as any).getAngularVelocity(v); } catch (e) { /* NaN fail-closed */ } return v; }
  private onKey(kc: KeyCode, down: boolean) {
    if (down && kc === KeyCode.KEY_B) { this.exportLog(); return; }
    if (down && kc === KeyCode.KEY_G && (!this.autoPhase || this.autoPhase === 'BLOCKED')) { this.startAuto(); return; }
    if (down && kc === KeyCode.KEY_R) { this.resetAll('manual'); return; }
    if (down && kc === KeyCode.SPACE) {
      const r = requestD1Action('jump');
      this.log('D1-INTERFACE', `jump accepted=${r.accepted} reason=${r.reason}`); return; }
    if (down) this.keys.add(kc); else this.keys.delete(kc);
  }
  private resetAll(why: string, done: (ok: boolean, reason?: string) => void = () => {}) {
    if (this.resetPending) { this.log('RESET-BUSY', `why=${why} pendingTx=${this.resetPending.tx} ignored`); return; }
    const ps: any = PhysicsSystem.instance;
    const tx = ++this.resetTx;
    const cubeRb = this.cube.getComponent(RigidBody)!;
    const before = `sheep=${this.fmt(this.physicsRoot.worldPosition)} cube=${this.fmt(this.cube.worldPosition)} sheepLin=${this.fmt(this.linVel(this.sheepRb))} cubeLin=${this.fmt(this.linVel(cubeRb))} cubeAng=${this.fmt(this.angVel(cubeRb))}`;
    // R1 H1: clear linear AND angular velocity for both bodies first.
    this.sheepRb.setLinearVelocity(new Vec3(0,0,0));
    this.sheepRb.setAngularVelocity(new Vec3(0,0,0));
    cubeRb.setLinearVelocity(new Vec3(0,0,0));
    cubeRb.setAngularVelocity(new Vec3(0,0,0));
    this.physicsRoot.setWorldPosition(C.home.x, C.home.y, C.home.z);
    this.cube.setWorldPosition(this.cubeHome.clone());
    this.cube.setRotationFromEuler(0,0,0);
    try { (this.sheepRb as any).wakeUp?.(); (cubeRb as any).wakeUp?.(); } catch (e) { this.log('RESET', `tx=${tx} wakeUp threw ${e}`); }
    // Required sync: missing API is BLOCKED, never silently skipped.
    let syncOk = false; let failReason = '';
    if (typeof ps?.syncSceneToPhysics === 'function') {
      try { ps.syncSceneToPhysics(); syncOk = true; }
      catch (e) { failReason = `SYNC-THREW:${e}`; this.log('RESET-BLOCKED', `tx=${tx} syncSceneToPhysics threw ${e}`); }
    } else { failReason = 'SYNC-API-MISSING'; this.log('RESET-BLOCKED', `tx=${tx} syncSceneToPhysics API missing`); }
    if (!this.manualStepOk) { failReason = failReason || 'MANUAL-STEP-API-MISSING'; this.log('RESET-BLOCKED', `tx=${tx} manual physics stepping unavailable, cannot wait real steps`); }
    this.log('RESET-BEGIN', `tx=${tx} why=${why} before=[${before}] syncOk=${syncOk} startStep=${this.physicsStepCount} contactsKept=[${this.contacts.snapshot().join(' ')}]`);
    if (!syncOk || !this.manualStepOk) { done(false, failReason); return; }
    // Verify only after real physics steps (pollReset in update).
    this.resetPending = { why, tx, startStep: this.physicsStepCount, syncOk, before, done };
  }
  private pollReset() {
    const r = this.resetPending; if (!r) return;
    const waited = this.physicsStepCount - r.startStep;
    if (waited < RESET_TOLERANCES.minWaitSteps) return;
    const cubeRb = this.cube.getComponent(RigidBody)!;
    const q: any = this.cube.worldRotation;
    const rotDeg = 2 * Math.acos(Math.min(1, Math.abs(q?.w ?? 1))) * 180 / Math.PI;
    const v3 = (v: any) => ({ x: v?.x ?? NaN, y: v?.y ?? NaN, z: v?.z ?? NaN });
    const res = checkResetState({
      sheepPos: v3(this.physicsRoot.worldPosition), cubePos: v3(this.cube.worldPosition),
      sheepHome: C.home, cubeHome: v3(this.cubeHome),
      sheepLin: v3(this.linVel(this.sheepRb)), sheepAng: v3(this.angVel(this.sheepRb)),
      cubeLin: v3(this.linVel(cubeRb)), cubeAng: v3(this.angVel(cubeRb)),
      cubeRotDeg: rotDeg, syncOk: r.syncOk, waitedSteps: waited });
    if (res.ok) {
      this.resetPending = null;
      this.log('RESET-SUCCESS', `tx=${r.tx} why=${r.why} waitedSteps=${waited} sheep=${this.fmt(this.physicsRoot.worldPosition)} cube=${this.fmt(this.cube.worldPosition)} sheepLin=${this.fmt(this.linVel(this.sheepRb))} cubeLin=${this.fmt(this.linVel(cubeRb))} cubeRotDeg=${rotDeg.toFixed(3)}`);
      this.log('CONTACT-STATE', `after-reset ${this.contacts.snapshot().join(' ') || 'none'}`);
      r.done(true);
    } else if (waited >= RESET_TOLERANCES.maxWaitSteps) {
      this.resetPending = null;
      this.log('RESET-FAILED', `tx=${r.tx} why=${r.why} waitedSteps=${waited} failures=${res.failures.join(',')} sheep=${this.fmt(this.physicsRoot.worldPosition)} cube=${this.fmt(this.cube.worldPosition)} sheepLin=${this.fmt(this.linVel(this.sheepRb))} cubeLin=${this.fmt(this.linVel(cubeRb))} cubeAng=${this.fmt(this.angVel(cubeRb))} cubeRotDeg=${rotDeg.toFixed(3)}`);
      r.done(false, res.failures.join(','));
    }
  }
  private startAuto() {
    if (this.resetPending) { this.log('AUTO-BUSY', 'reset verifying, G ignored'); return; }
    this.checks = {}; this.driftSamples = []; this.cubeContactSeen = false;
    this.label.string = 'AUTO reset verifying... do not touch keys';
    this.log('AUTO', 'SCRIPTED-INPUT reset-first; contacts NOT cleared, maintained by Enter/Exit');
    this.resetAll('auto-start', (ok, reason) => {
      const d = autoStartDecision(ok, reason);
      this.checks['resetStartVerified'] = d.resetStartVerified;
      if (!d.proceed) {
        // H4 fail-closed: no idle-drift/later phases, zero input, no PASS, no auto-retry.
        this.autoPhase = 'BLOCKED'; this.nextInput = { x: 0, y: 0 }; this.inputTracker.beginPhase('BLOCKED', { x: 0, y: 0 }); this.autoMs = 0;
        this.label.string = 'AUTO BLOCKED FAIL-STOP: start Reset failed, log exported, send it back';
        this.log('AUTO-BLOCKED', `FAIL-STOP auto-start Reset failed reason=${d.reason} appliedInput=(0,0) nextInput=(0,0) laterPhases=NOT-EXECUTED verdict=FAIL checks=${Object.entries(this.checks).map(([k,v])=>`${k}=${v}`).join(' ')}`);
        this.exportLog(); return;
      }
      this.cubeStart = this.cube.worldPosition.clone();
      this.setPhase('idle-drift', { x: 0, y: 0 });
      this.label.string = 'AUTO running... do not touch keys';
      this.log('AUTO', `SCRIPTED-INPUT start resetStartVerified=${ok} phases=idle-drift>forward-wall>to-cube-south>forward-cube>stop>reset`);
    });
  }
  private setPhase(p: string, inp: { x: number; y: number }) {
    // R3.2: lastInput = last ACTUALLY applied input of ending phase (or NONE),
    // never the nextInput computed but not yet applied.
    if (this.autoPhase) this.log('AUTO-PHASE-END', `${this.autoPhase} durationMs=${this.autoMs.toFixed(0)} startNextInput=(${this.phaseStartInput.x.toFixed(2)},${this.phaseStartInput.y.toFixed(2)}) lastInput=${this.inputTracker.phaseEndLastInput()} nextInputAtEnd=(${this.nextInput.x.toFixed(2)},${this.nextInput.y.toFixed(2)}) routeLogCount=${this.routeLogCount} step=${this.physicsStepCount} updateCycle=${this.inputTracker.updateCycle} startSheep=${this.fmt(this.phaseStartPos)} endSheep=${this.fmt(this.physicsRoot.worldPosition)} cube=${this.fmt(this.cube.worldPosition)}`);
    this.autoPhase = p; this.autoMs = 0; this.nextInput = { ...inp };
    this.inputTracker.beginPhase(p, inp);
    this.phaseStartPos = this.physicsRoot.worldPosition.clone(); this.phaseStartInput = { ...inp };
    this.routeLogCount = 0; this.lastRouteLogInput = { x: 999, y: 999 }; this.lastRouteLogMs = -9999;
    if (p === 'forward-cube') this.forwardCubeLogged = false;
    this.log('AUTO-PHASE', `${p} nextInput=(${inp.x.toFixed(2)},${inp.y.toFixed(2)}) appliedFromNextUpdateCycle=true sheep=${this.fmt(this.physicsRoot.worldPosition)} cube=${this.fmt(this.cube.worldPosition)}`);
  }
  private finishAuto() {
    const cubeMoved = Vec3.distance(this.cube.worldPosition, this.cubeStart);
    this.log('AUTO-PHASE-END', `stop durationMs=${this.autoMs.toFixed(0)} lastInput=${this.inputTracker.phaseEndLastInput()} nextInputAtEnd=${this.fmtIn(this.nextInput)} routeLogCount=${this.routeLogCount} step=${this.physicsStepCount} updateCycle=${this.inputTracker.updateCycle} endSheep=${this.fmt(this.physicsRoot.worldPosition)} cube=${this.fmt(this.cube.worldPosition)}`);
    this.checks['cubeMoved>0.2'] = cubeMoved > 0.2;
    this.checks['groupMaskReadback'] = this.groupMaskFirstStepDone && this.groupMaskOk;
    this.autoPhase = 'reset-verify'; this.nextInput = { x: 0, y: 0 }; this.inputTracker.beginPhase('reset-verify', { x: 0, y: 0 });
    this.resetAll('auto-end', (ok) => {
      this.checks['resetEndVerified'] = ok;
      const all = Object.entries(this.checks);
      const verdict = all.length > 0 && all.every(([,v]) => v);
      this.log('AUTO-DONE', `verdict=${verdict ? 'PASS' : 'FAIL'} checks=${all.map(([k,v]) => `${k}=${v}`).join(' ')} cubeMoved=${cubeMoved.toFixed(2)} modelLoaded=${this.modelLoaded} idlePlaying=${this.idlePlaying} physicsSteps=${this.physicsStepCount}`);
      this.label.string = verdict ? 'DONE auto-check PASS: log auto-downloaded, send it back'
        : 'DONE auto-check FAIL: log auto-downloaded, send it back (do not retry-clean)';
      this.autoPhase = ''; this.nextInput = { x: 0, y: 0 }; this.inputTracker.beginPhase('', { x: 0, y: 0 });
      this.exportLog();
    });
  }
  private exportLog() {
    try {
      const blob = new Blob([this.logs.join('\n')], { type: 'text/plain;charset=utf-8' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
      a.download = `foundation-log-${this.runId}.txt`; a.click(); URL.revokeObjectURL(a.href);
    } catch (e) { this.log('EXPORT', `download failed ${e}; copy Console`); }
  }
  update(dt: number) {
    this.nowMs += dt * 1000;
    // R3.2: capture appliedInput BEFORE tickAuto() computes nextInput.
    // Movement this cycle uses appliedInput only; route logs record both.
    let appliedInput = { x: 0, y: 0 }; let inputSource = 'manual-keys';
    const phaseAtApply = this.autoPhase || 'manual';
    if (this.resetPending) { appliedInput = { x: 0, y: 0 }; inputSource = 'reset-pending-zero'; }
    else if (this.autoPhase === 'BLOCKED') { appliedInput = { x: 0, y: 0 }; inputSource = 'blocked-zero'; }
    else if (this.autoPhase && this.autoPhase !== 'reset-verify') {
      appliedInput = { ...this.nextInput }; inputSource = `auto:${this.autoPhase}`;
      this.autoMs += dt * 1000;
    } else if (this.autoPhase === 'reset-verify') { appliedInput = { x: 0, y: 0 }; inputSource = 'reset-verify-zero'; }
    else {
      if (this.keys.has(KeyCode.KEY_A) || this.keys.has(KeyCode.ARROW_LEFT)) appliedInput.x -= 1;
      if (this.keys.has(KeyCode.KEY_D) || this.keys.has(KeyCode.ARROW_RIGHT)) appliedInput.x += 1;
      if (this.keys.has(KeyCode.KEY_W) || this.keys.has(KeyCode.ARROW_UP)) appliedInput.y += 1;
      if (this.keys.has(KeyCode.KEY_S) || this.keys.has(KeyCode.ARROW_DOWN)) appliedInput.y -= 1;
    }
    const appliedRecord = this.inputTracker.apply(phaseAtApply, inputSource,
      appliedInput, this.physicsStepCount, this.autoMs);
    if (inputSource.startsWith('auto:')) this.tickAuto(appliedRecord);
    // camera forward/right projected XZ: camera yaw 0, pitch -42 => fwd -Z, right +X
    const dir = mapInputToWorld(appliedInput, { x: 0, z: -1 }, { x: 1, z: 0 });
    const applyVel = () => { const v = this.linVel(this.sheepRb);
      try { (this.sheepRb as any).wakeUp?.(); } catch (e) { /* best effort */ }
      this.sheepRb.setLinearVelocity(new Vec3(dir.x * C.moveSpeed, v.y, dir.z * C.moveSpeed)); };
    let stepsExecuted = 0;
    if (this.manualStepOk) {
      const ps: any = PhysicsSystem.instance;
      this.stepAcc += Math.min(dt, 0.1);
      while (this.stepAcc >= 1 / 60 && stepsExecuted < 3) {
        applyVel(); ps.step(1 / 60, 1 / 60, 1); ps.emitEvents();
        this.physicsStepCount++; this.stepAcc -= 1 / 60; stepsExecuted++;
        this.logGroupMaskFirstStep();
        this.pollReset();
      }
      if (stepsExecuted === 3) this.stepAcc = 0; // drop backlog, no spiral
    } else applyVel();
    // R3.2: flush queued route evidence with the REAL step range this
    // applied snapshot drove (shared across steps, never per-step claims).
    for (const base of this.pendingRouteLogs) {
      this.log('ROUTE-INPUT', `${base} physicsStepsExecuted=${this.manualStepOk ? stepsExecuted : 'UNKNOWN-auto-simulation'} physicsStepRange=${stepRangeLabel(appliedRecord.physicsStepStart, stepsExecuted, this.manualStepOk)} sharedInputAcrossSteps=${stepsExecuted > 1} sheepAfter=${this.fmt(this.physicsRoot.worldPosition)} cubeAfter=${this.fmt(this.cube.worldPosition)}`);
    }
    this.pendingRouteLogs = [];
    if (dir.x !== 0 || dir.z !== 0) {
      const target = facingYawDeg(dir);
      let diff = ((target - this.visualYaw + 540) % 360) - 180;
      this.visualYaw += diff * smoothFactor(10, dt);
      this.visualRoot.setRotationFromEuler(0, this.visualYaw, 0);
    }
    const cam = this.node.parent?.getChildByName('CameraRig');
    if (cam) {
      const p = this.physicsRoot.worldPosition, f = smoothFactor(C.cameraRate, dt);
      const cur = cam.worldPosition;
      cam.setWorldPosition(cur.x + (p.x + C.cameraOffset.x - cur.x) * f,
        cur.y + (p.y + C.cameraOffset.y - cur.y) * f,
        cur.z + (p.z + C.cameraOffset.z - cur.z) * f);
      cam.setRotationFromEuler(-42, 0, 0);
    }
  }
  private tickAuto(appliedRecord: AppliedRecord) {
    const p = this.physicsRoot.worldPosition;
    if (this.autoPhase === 'idle-drift') {
      this.driftSamples.push(p.clone());
      if (this.autoMs > 2000) {
        const dv = evaluateDrift(this.driftSamples.slice(30)); // skip settle; O1 invalid != zero
        this.checks['groundContact'] = this.contacts.has('PhysicsRoot','Ground');
        this.checks['idleDrift<0.05'] = dv.valid && dv.drift < 0.05;
        this.log('CHECK', `idleDrift=${dv.valid ? dv.drift.toFixed(3) : 'INVALID'} driftSamples=${dv.samples} groundContact=${this.checks['groundContact']}`);
        this.setPhase('forward-wall', { x: 0, y: 1 });
      }
    } else if (this.autoPhase === 'forward-wall' && this.autoMs > 2600) {
      this.checks['obstacleContact'] = this.contacts.has('PhysicsRoot','ObstacleWall');
      this.checks['noTunnel z>-1.9'] = p.z > -1.9;
      this.log('CHECK', `obstacleContact=${this.checks['obstacleContact']} sheep=${this.fmt(p)}`);
      this.setPhase('to-cube-south', { x: 0, y: 0 });
    } else if (this.autoPhase === 'to-cube-south') {
      // Position-gated steering to south waypoint (scripted input only,
      // real Bullet movement); timeout is fail evidence, never teleport.
      const d = cubeRouteDecision({ x: p.x, z: p.z },
        { x: CUBE_ROUTE_SOUTH_X, z: CUBE_ROUTE_SOUTH_Z });
      const dist = d.dist;
      if (!d.valid || d.arrived || this.autoMs > 4000) {
        this.checks['cubeRouteSouth'] = d.valid && d.arrived;
        this.routeLogCount++;
        this.log('CHECK', `cubeRouteSouth=${this.checks['cubeRouteSouth']} waypoint=(${CUBE_ROUTE_SOUTH_X},${CUBE_ROUTE_SOUTH_Z}) dist=${Number.isFinite(dist) ? dist.toFixed(2) : 'INVALID'} sheep=${this.fmt(p)} cube=${this.fmt(this.cube.worldPosition)}`);
        this.setPhase('forward-cube', { ...FORWARD_CUBE_INPUT }); // due north -Z, applies next cycle
        this.queueRouteLog(appliedRecord, `final=true valid=${d.valid} arrived=${d.arrived} sheep=${this.fmt(p)} cube=${this.fmt(this.cube.worldPosition)} waypoint=(${CUBE_ROUTE_SOUTH_X},${CUBE_ROUTE_SOUTH_Z}) waypointDist=${Number.isFinite(dist) ? dist.toFixed(2) : 'INVALID'}`);
      } else {
        this.nextInput = { ...d.input }; this.inputTracker.setNext(d.input);
        const inputDelta = Math.hypot(d.input.x - this.lastRouteLogInput.x,
          d.input.y - this.lastRouteLogInput.y);
        if (this.routeLogCount === 0 || inputDelta > 0.05
          || this.autoMs - this.lastRouteLogMs >= 500) {
          this.queueRouteLog(appliedRecord, `sheep=${this.fmt(p)} cube=${this.fmt(this.cube.worldPosition)} waypoint=(${CUBE_ROUTE_SOUTH_X},${CUBE_ROUTE_SOUTH_Z}) waypointDist=${dist.toFixed(2)} reason=${this.routeLogCount === 0 ? 'first' : (inputDelta > 0.05 ? 'input-change' : 'heartbeat')}`);
          this.routeLogCount++; this.lastRouteLogInput = { ...d.input };
          this.lastRouteLogMs = this.autoMs;
        }
      }
    } else if (this.autoPhase === 'forward-cube' && !this.forwardCubeLogged) {
      this.forwardCubeLogged = true; this.routeLogCount++;
      const awd = mapInputToWorld(appliedRecord.appliedInput, { x: 0, z: -1 }, { x: 1, z: 0 });
      this.queueRouteLog(appliedRecord, `north=${awd.z < -0.99 && Math.abs(awd.x) < 0.01} sheep=${this.fmt(p)} cube=${this.fmt(this.cube.worldPosition)} waypointDist=${Math.hypot(this.cube.worldPosition.x - p.x, this.cube.worldPosition.z - p.z).toFixed(2)}`);
    } else if (this.autoPhase === 'forward-cube'
      && ((this.cubeContactSeen && Vec3.distance(this.cube.worldPosition, this.cubeStart) > 0.5 && this.autoMs > 600)
        || this.autoMs > 2600)) {
      this.checks['cubeContact'] = this.cubeContactSeen;
      const current = this.contacts.has('PhysicsRoot','DynamicCube');
      this.log('CHECK', `cubeContact=${this.checks['cubeContact']} cubeContactCurrent=${current} cubeSeparatedAfterContact=${this.cubeContactSeen && !current} sheep=${this.fmt(p)} cube=${this.fmt(this.cube.worldPosition)}`);
      this.setPhase('stop', { x: 0, y: 0 });
    } else if (this.autoPhase === 'stop' && this.autoMs > 1200) {
      const v = this.linVel(this.sheepRb);
      this.checks['stopped'] = Math.hypot(v.x, v.z) < 0.2;
      this.checks['modelLoaded'] = this.modelLoaded;
      this.checks['idlePlaying'] = this.idlePlaying;
      this.finishAuto();
    }
  }
}
