// YLJ-PHASE2B-SPRING-ISOLATION-001 isolated Creator E3 fixture (round 2).
// Real Bullet. Scheme A: setLinearVelocity ONCE at release (inverse-solved
// to pre-registered target). Scheme B: applyImpulse ONCE, fixed direction.
// No airborne velocity/position control, no Tween/trajectory faking.
// STANDBY on load (never auto-runs): G = A x10 + B x10 + specials,
// 1/2 = manual scheme A/B, WASD manual walk, R reset, B export log.
// DONE auto-downloads log (UTF-8). Scripted input labeled SCRIPTED-INPUT.
// All numbers TEST-ONLY from SPRING_CONFIG (single source, SpringCore.ts).
import { _decorator, Component, Node, Vec3, RigidBody, BoxCollider,
  CapsuleCollider, PhysicsSystem, ERigidBodyType, Label, Canvas,
  DirectionalLight, MeshRenderer, utils, Material, Color, input, Input,
  EventKeyboard, KeyCode, ICollisionEvent, ITriggerEvent, VERSION,
  PhysicsMaterial } from 'cc';
import { SpringCore, SPRING_CONFIG } from './SpringCore';
const { ccclass } = _decorator;
const GROUND = 1, SHEEP = 2, TRIGGER = 8;
const HOME = new Vec3(-2.5, 0.7, 0);
const ASSIST_STATES = ['READY', 'COMPRESSING', 'AIRBORNE', 'COOLDOWN'];
@ccclass('SpringIsolation')
export class SpringIsolation extends Component {
  private runId = 'SPRING-' + new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)
    + '-' + Math.floor(Math.random() * 0xffff).toString(16).padStart(4, '0');
  private logs: string[] = []; private seq = 0; private nowMs = 0;
  private core = new SpringCore(SPRING_CONFIG, s => this.log('CORE', s));
  private sheep!: Node; private sheepRb!: RigidBody; private sheepCol!: CapsuleCollider;
  private padVis!: Node; private obstacleCol: any = null; private obstacleNode: any = null; private label!: Label; private keys = new Set<number>();
  private stateLabel!: Label; private lastStateShown = ''; private resetSeq = 0;
  private resetStatesDone = new Set<string>();
  private built = false; private running = false; private done = false;
  private trials: any[] = []; private trialIdx = -1; private trialT = 0;
  private cur: any = null; private verdicts: string[] = []; private pendingResetCheck = false;
  // V1.3: independent manual-flight release time (cur=null after auto
  // sequence). Set only on a real manual release, cleared on manual
  // landing settle / Reset / startAuto; never inherited across runs.
  private manualReleaseMs: number | null = null;
  // V1.4 auto Reset assist: SCRIPTED operator only. It injects WASD
  // keys (existing manual-walk path) and calls the existing resetAll
  // entry at real state moments; it never assigns core.state, never
  // calls core.land/reset directly, never writes physics itself.
  // Real Bullet flight/landing and ordinary-A retrigger still happen
  // through the unchanged mechanism. Started explicitly with T after
  // DONE; manual R or G cancels it.
  private assistActive = false; private assistStep = 0;
  private assistPhase = ''; private assistPhaseMs = 0;
  private assistLandMark = 0; private manualLandSeq = 0;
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
  private setGM(col: any, group: number, mask: number) {
    try { col.setGroup(group); col.setMask(mask); } catch (e) { this.log('GM', `setGM threw ${e}`); }
  }
  private log(tag: string, msg: string) {
    const line = `[${this.runId}] [${++this.seq}] [${tag}] t=${this.nowMs.toFixed(0)}ms ${msg}`;
    this.logs.push(line); console.log(line);
  }
  private box(name: string, x: number, y: number, z: number, sx: number, sy: number, sz: number,
      r: number, g: number, b: number, group: number, mask: number, friction = 0.8) {
    const n = new Node(name); n.setPosition(x, y, z); this.node.addChild(n);
    const mr = n.addComponent(MeshRenderer); mr.mesh = this.boxMesh(sx, sy, sz);
    mr.setMaterial(this.mat(r, g, b), 0);
    const col = n.addComponent(BoxCollider); col.size = new Vec3(sx, sy, sz);
    const pm = new PhysicsMaterial(); pm.friction = friction; pm.restitution = 0; col.material = pm;
    const rb = n.addComponent(RigidBody); rb.type = ERigidBodyType.STATIC; rb.mass = 0; rb.useGravity = false;
    (rb as any).allowSleep = false; this.setGM(col, group, mask);
    this.log('BUILD', `${name} STATIC pos=(${x},${y},${z}) size=(${sx},${sy},${sz}) friction=${friction} TEST-ONLY`);
    return { n, rb, col };
  }
  // V1.1 P0-02: real runtime environment, re-logged after every log
  // clear (startAuto) so the exported log always contains it. Fields
  // the runtime cannot provide are UNAVAILABLE, never expected values.
  private logEnv(where: string) {
    const ps: any = PhysicsSystem.instance;
    const u = (x: any) => x === undefined || x === null ? 'UNAVAILABLE' : x;
    this.log('ENV', `where=${where} runId=${this.runId} engineVersion=${u(VERSION)} creatorExpected=3.8.6 physicsEnable=${u(ps?.enable)} physicsWorld=${u(ps?.physicsWorld?.constructor?.name)} fixedTimeStep=${u(ps?.fixedTimeStep)} maxSubSteps=${u(ps?.maxSubSteps)} autoSimulation=${u(ps?.autoSimulation)} gravity=${u(ps?.gravity?.y)} scene=SpringIsolation package=ylj-phase2b-spring.zip packageHashRuntime=UNAVAILABLE packageHashRecordedIn=11-E3身份核验+CURRENT-STATUS runtimeHead=UNAVAILABLE gitStatus=UNAVAILABLE`);
  }
  onLoad() {
    const ps: any = PhysicsSystem.instance;
    try { if (ps) { ps.enable = true; ps.gravity = new Vec3(0, -SPRING_CONFIG.gravity, 0); } }
    catch (e) { this.log('ENV', `physics setup threw ${e}`); }
    this.logEnv('onLoad');
    const S = SPRING_CONFIG.safety;
    this.box('GroundSafety', (S.minX + S.maxX) / 2, -0.5, 0, S.maxX - S.minX, 1, S.maxZ - S.minZ, 110, 190, 95, GROUND, SHEEP);
    this.box('StartPlatform', -3.5, 0.01, 0, 3, 0.02, 3, 150, 200, 140, GROUND, SHEEP);
    const T = SPRING_CONFIG.target;
    this.box('TargetZone', T.x, 0.01, T.z, T.halfX * 2, 0.02, T.halfZ * 2, 240, 200, 60, GROUND, SHEEP);
    this.box('SpringBase', 0, 0, 0, 1.2, 0.04, 1.2, 190, 90, 70, GROUND, SHEEP, 0); // R1 flush top y=0.02, walk-over, no side block
    this.padVis = new Node('SpringPadVisual'); this.padVis.setPosition(0, 0.12, 0); this.node.addChild(this.padVis);
    const pmr = this.padVis.addComponent(MeshRenderer); pmr.mesh = this.boxMesh(1.0, 0.16, 1.0); // visual only, no collider
    pmr.setMaterial(this.mat(230, 120, 80), 0);
    const trig = new Node('SpringTrigger'); trig.setPosition(0, 0.5, 0); this.node.addChild(trig);
    const tcol = trig.addComponent(BoxCollider);
    tcol.size = new Vec3(SPRING_CONFIG.spring.triggerHalfX * 2, 1.0, SPRING_CONFIG.spring.triggerHalfZ * 2);
    tcol.isTrigger = true; this.setGM(tcol, TRIGGER, SHEEP);
    tcol.on('onTriggerEnter', this.onTrigEnter, this);
    tcol.on('onTriggerStay', this.onTrigStay, this);
    tcol.on('onTriggerExit', this.onTrigExit, this);
    this.log('BUILD', `SpringTrigger size=(1.9,1.0,1.9) pos=(0,0.5,0) validHalf=(0.6,0.6) baseFlushTop=0.02 target=(${T.x},${T.z}) half=(${T.halfX},${T.halfZ}) pre-registered TEST-ONLY`);
    const ob = this.box('AirObstacle', 2.5, 2.2, 0, 0.6, 0.6, 0.6, 200, 60, 60, GROUND, SHEEP, 0);
    this.obstacleNode = ob.n; this.obstacleCol = ob.col; this.obstacleCol.enabled = false; this.obstacleNode.active = false;
    this.log('BUILD', 'AirObstacle TEST-ONLY at (2.5,2.2,0) size 0.6 disabled except S8 airborne-contact trial');
    this.sheep = new Node('Sheep'); this.sheep.setPosition(HOME); this.node.addChild(this.sheep);
    const vis = new Node('SheepVisual'); this.sheep.addChild(vis);
    const mr = vis.addComponent(MeshRenderer); mr.mesh = this.boxMesh(0.7, 0.7, 0.9);
    mr.setMaterial(this.mat(250, 246, 230), 0);
    this.sheepCol = this.sheep.addComponent(CapsuleCollider);
    this.sheepCol.radius = SPRING_CONFIG.capsuleRadius;
    (this.sheepCol as any).cylinderHeight = SPRING_CONFIG.capsuleCylinderHeight;
    this.sheepRb = this.sheep.addComponent(RigidBody);
    this.sheepRb.type = ERigidBodyType.DYNAMIC; this.sheepRb.mass = SPRING_CONFIG.mass;
    (this.sheepRb as any).allowSleep = false; (this.sheepRb as any).useCCD = true;
    (this.sheepRb as any).linearDamping = 0; this.sheepRb.angularFactor = new Vec3(0, 0, 0);
    this.setGM(this.sheepCol, SHEEP, GROUND | TRIGGER);
    this.sheepCol.on('onCollisionEnter', this.onGroundEnter, this);
    const cam = this.node.parent?.getChildByName('Main Camera');
    if (cam) { cam.setPosition(1, 11, 13); cam.setRotationFromEuler(-42, 0, 0); }
    const ln = new Node('Light'); this.node.addChild(ln); ln.setRotationFromEuler(-50, -30, 0);
    ln.addComponent(DirectionalLight);
    const canvas = new Node('Canvas'); this.node.addChild(canvas); canvas.addComponent(Canvas);
    const lnode = new Node('Status'); canvas.addChild(lnode); lnode.setPosition(-320, 300, 0);
    this.label = lnode.addComponent(Label); this.label.fontSize = 24;
    const snode = new Node('StateStatus'); canvas.addChild(snode); snode.setPosition(-320, 255, 0);
    this.stateLabel = snode.addComponent(Label); this.stateLabel.fontSize = 28;
    this.stateLabel.string = 'STATE=READY';
    this.label.string = 'STANDBY: G run A10+B10+S1-S9 (S7 hold A west, S9 A out D back); DONE then T auto Reset assist; WASD; R; B';
    input.on(Input.EventType.KEY_DOWN, (e: EventKeyboard) => {
      this.keys.add(e.keyCode);
      if (e.keyCode === KeyCode.KEY_G && !this.running) this.startAuto();
      if (e.keyCode === KeyCode.KEY_1) { this.core.setScheme('A'); this.label.string = 'Scheme A controlled launch'; }
      if (e.keyCode === KeyCode.KEY_2) { this.core.setScheme('B'); this.label.string = 'Scheme B impulse launch'; }
      if (e.keyCode === KeyCode.KEY_B) this.exportLog();
      if (e.keyCode === KeyCode.KEY_T && this.done && !this.running) this.startAssist();
      if (e.keyCode === KeyCode.KEY_R) { if (this.assistActive) { this.assistActive = false; this.log('AUTO-RESET-ASSIST-CANCEL', 'manual R cancelled assist'); } this.resetAll('manual-R'); }
    });
    input.on(Input.EventType.KEY_UP, (e: EventKeyboard) => this.keys.delete(e.keyCode));
    this.built = true;
    this.log('STANDBY', 'loaded, NOT auto-running. Press G. sheep=(-2.5,0.7,0) spring=(0,0) target=(5,0) half=(1.2,1.2)');
  }
  private onTrigEnter(ev: ITriggerEvent) {
    const other = (ev as any).otherCollider?.node as Node;
    if (!other || other.name !== 'Sheep') return;
    const p = this.sheep.worldPosition;
    const r = this.core.enter(p.x, p.y, p.z);
    this.log('TRIGGER-ENTER', `sheep=(${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}) ok=${r.ok} reason=${r.reason} state=${this.core.state}`);
    if (r.ok && this.cur) { this.cur.triggerMs = this.nowMs; this.cur.compressMs = this.nowMs; }
    // FINAL-CLOSURE-002: real re-entry only counts after a confirmed
    // EXIT and after D-east movement has begun (log-seq order, same-ms ok).
    if (this.cur?.kind === 'cooldown' && this.cur.exitAfterCooldown && !this.cur.s9ReenterMs) {
      this.cur.s9ReenterMs = this.nowMs; this.cur.s9ReenterSeq = this.seq;
      this.cur.s9ReenterX = p.x; this.cur.s9ReenterState = this.core.state;
      if (!this.cur.s9EastBeginMs) this.cur.s9OrderFail = (this.cur.s9OrderFail || '') + 'REENTER_BEFORE_EAST;';
      this.cur.s9Phase = 'REENTER_CONFIRMED';
      this.log('S9-REENTER-CONFIRMED', `phase=REENTER_CONFIRMED reenterMs=${this.nowMs.toFixed(0)} reenterSeq=${this.seq} exitSeq=${this.cur.s9ExitSeq} eastBeginSeq=${this.cur.s9EastBeginSeq ?? 'NONE'} pos=(${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}) state=${this.core.state} orderFail=${this.cur.s9OrderFail || 'NONE'}`);
    }
  }
  private onTrigStay(ev: ITriggerEvent) {
    const other = (ev as any).otherCollider?.node as Node;
    if (!other || other.name !== 'Sheep') return;
    const p = this.sheep.worldPosition;
    const before = this.core.state;
    const r = this.core.stay(p.x, p.y, p.z);
    if (r.ok || before !== this.core.state) {
      this.log('TRIGGER-STAY', `sheep=(${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}) ok=${r.ok} reason=${r.reason} state=${this.core.state}`);
      if (r.ok && this.cur) { this.cur.triggerMs = this.nowMs; this.cur.compressMs = this.nowMs; }
    }
  }
  private onTrigExit(ev: ITriggerEvent) {
    const other = (ev as any).otherCollider?.node as Node;
    if (!other || other.name !== 'Sheep') return;
    const stateBeforeExit = this.core.state;
    this.core.exit();
    this.log('TRIGGER-EXIT', `state=${this.core.state} inside=${this.core.inside}`);
    if (this.cur?.kind === 'cooldown' && this.cur.cooldownChecked && !this.cur.exitAfterCooldown) {
      const ep = other.worldPosition;
      this.cur.s9WestMinX = Math.min(this.cur.s9WestMinX ?? ep.x, ep.x);
      this.cur.s9WestDist = (this.cur.s9WestStartX ?? ep.x) - this.cur.s9WestMinX;
      const westOk = this.cur.s9Phase === 'MOVE_WEST' && !!this.cur.keyASeen && this.cur.s9WestDist >= 1.0;
      if (!westOk) this.cur.s9OrderFail = (this.cur.s9OrderFail || '') + 'EXIT_BEFORE_WEST_EVIDENCE;';
      this.cur.exitAfterCooldown = true; this.cur.rearmed = this.core.state === 'READY';
      this.cur.s9ExitMs = this.nowMs; this.cur.s9ExitSeq = this.seq; this.cur.s9ExitX = ep.x;
      this.cur.s9Phase = westOk ? 'EXIT_CONFIRMED' : 'EXIT_UNCONFIRMED';
      this.log('S9-EXIT-CONFIRMED', `phase=${this.cur.s9Phase} westOk=${westOk} keyASeen=${!!this.cur.keyASeen} westStartX=${this.cur.s9WestStartX?.toFixed(2)} westMinX=${this.cur.s9WestMinX.toFixed(2)} s9WestDist=${this.cur.s9WestDist.toFixed(2)} westThreshold=1.0 exitMs=${this.nowMs.toFixed(0)} exitSeq=${this.seq} exitX=${ep.x.toFixed(2)} stateBefore=${stateBeforeExit} stateAfter=${this.core.state} rearmed=${this.cur.rearmed} orderFail=${this.cur.s9OrderFail || 'NONE'}`);
      this.log('COOLDOWN-EXIT-REARM', `exitAfterCooldown=true rearmed=${this.cur.rearmed} state=${this.core.state}`);
    }
  }
  private onGroundEnter(ev: ICollisionEvent) {
    const other = (ev as any).otherCollider?.node as Node;
    if (!other || this.core.state !== 'AIRBORNE') return;
    // V1.3 P0-01: auto path (cur exists) keeps trial logic; manual
    // path (cur=null) requires this flight's real manual release.
    if (!this.cur && this.manualReleaseMs === null) return;
    const releaseMs = this.cur ? this.cur.releaseMs : this.manualReleaseMs!;
    const v = new Vec3(); this.sheepRb.getLinearVelocity(v);
    const p = this.sheep.worldPosition;
    // V1.1 P0-01: classify FIRST. Non-supporting collisions (S8 air
    // obstacle hit at vy~0.75 in round 2) must record LAND-REJECT and
    // must not be swallowed by the release-time / vy landing filter,
    // which now constrains only supporting-surface landing below.
    // R1 landing guard: supporting surface only. Contact normal when the
    // engine provides it (|ny|>=0.7); fallback = known ground names +
    // sheep centre near ground height. Side hit on base is not landing.
    let nyB: number | null = null, nyA: number | null = null;
    try { const c = (ev as any).contacts?.[0];
      const nb = c?.getWorldNormalOnB?.(); if (nb) nyB = nb.y;
      const na = c?.getWorldNormalOnA?.(); if (na) nyA = na.y;
    } catch (e) { nyB = null; nyA = null; }
    const groundNames = ['GroundSafety', 'StartPlatform', 'TargetZone', 'SpringBase'];
    // Signed direction: supporting top face normal on B points up (+y);
    // equivalently normal on A (sheep) points down (-y). No Math.abs.
    const hasNormal = nyB !== null || nyA !== null;
    const supported = groundNames.includes(other.name) && (hasNormal
      ? ((nyB !== null && nyB >= 0.7) || (nyA !== null && nyA <= -0.7))
      : p.y < 1.0);
    const ndesc = hasNormal ? `normalYB=${nyB?.toFixed(2)} normalYA=${nyA?.toFixed(2)}` : 'normal=UNAVAILABLE-FALLBACK name+height';
    if (!supported) {
      if (!this.cur) { // manual: classify+log only, no trial counters
        this.log('MANUAL-LAND-REJECT', `with=${other.name} ${ndesc} pos=(${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}) vel=(${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}) sinceReleaseMs=${(this.nowMs - releaseMs).toFixed(0)} not a supporting surface, flight continues`);
        return; }
      this.cur.landRejects = (this.cur.landRejects || 0) + 1;
      // V1.2 P0-01: only a real AirObstacle collision counts toward S8;
      // other non-supporting hits stay generic LAND-REJECT only.
      if (other.name === 'AirObstacle') this.cur.obstacleHitCount = (this.cur.obstacleHitCount || 0) + 1;
      const og = this.obstacleCol?.getGroup?.() ?? 'UNAVAILABLE';
      const om = this.obstacleCol?.getMask?.() ?? 'UNAVAILABLE';
      const op = this.obstacleNode?.worldPosition;
      this.log('LAND-REJECT', `with=${other.name} ${ndesc} pos=(${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}) vel=(${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}) sinceReleaseMs=${(this.nowMs - releaseMs).toFixed(0)} landRejects=${this.cur.landRejects} obstacleHitCount=${this.cur.obstacleHitCount || 0} not a supporting surface, flight continues`);
      this.log('S8-DIAG', `trial=${this.cur.id} hitTarget=${other.name} hitMs=${this.nowMs.toFixed(0)} sheepPos=(${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}) sheepVel=(${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}) obstacleActive=${this.obstacleNode?.active ?? 'UNAVAILABLE'} obstacleEnabled=${this.obstacleCol?.enabled ?? 'UNAVAILABLE'} obstaclePos=${op ? `(${op.x.toFixed(2)},${op.y.toFixed(2)},${op.z.toFixed(2)})` : 'UNAVAILABLE'} obstacleSize=0.6 obstacleGroup=${og} obstacleMask=${om} collider=${other.name} landRejects=${this.cur.landRejects} obstacleHitCount=${this.cur.obstacleHitCount || 0}`);
      return; }
    if (this.nowMs - releaseMs < 300 || v.y > 0.5) {
      this.log(this.cur ? 'LAND-FILTERED' : 'MANUAL-LAND-FILTERED', `with=${other.name} supported=true sinceReleaseMs=${(this.nowMs - releaseMs).toFixed(0)} vy=${v.y.toFixed(2)} landing filter, not landed yet`); return; }
    if (!this.cur) { // V1.3 manual landing: real support contact only
      this.log('MANUAL-LAND-CONTACT', `with=${other.name} ${ndesc} pos=(${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}) vel=(${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}) sinceReleaseMs=${(this.nowMs - releaseMs).toFixed(0)}`);
      const mLanding = this.core.land(p.x, p.z); this.manualLandSeq++;
      this.manualReleaseMs = null; // settle once; state now COOLDOWN
      this.label.string = 'MANUAL LAND: COOLDOWN, press R NOW to verify Reset';
      this.log('MANUAL-LANDED', `with=${other.name} ${ndesc} pos=(${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}) vel=(${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}) sinceReleaseMs=${(this.nowMs - releaseMs).toFixed(0)} landing=${mLanding} state=${this.core.state} ${this.core.snapshot()}`);
      return; }
    // V2.1 penetration numeric criterion (pre-registered): capsule half
    // height = cylinderHeight/2 + radius = 0.3+0.35 = 0.65. Support tops:
    // GroundSafety 0, Start/Target/SpringBase 0.02. Expected centre =
    // top+0.65 (0.65/0.67). depth = expected-actual; PASS depth in
    // [-0.15, +0.05] (contact may register up to ~1 step early at
    // vy~-5.5/60=0.09; >0.05 sunk = penetration).
    const supportTop = other.name === 'GroundSafety' ? 0 : 0.02;
    const expectedCentreY = supportTop + 0.65;
    const depth = expectedCentreY - p.y;
    const penetrationOk = depth >= -0.15 && depth <= 0.05;
    // V2.1 closure: cumulative penetration - EVERY supported landing is
    // recorded and judged; any single failure fails the whole trial
    // (S7/S9 first safety/cooldown landing included, not overwritten).
    if (!this.cur.penetrations) this.cur.penetrations = [];
    this.cur.penetrations.push({ support: other.name, depth, ok: penetrationOk });
    this.cur.penetrationOk = this.cur.penetrations.every((x: any) => x.ok);
    this.cur.penetrationDepth = depth;
    this.log('PENETRATION-CHECK', `trial=${this.cur.id} landingIndex=${this.cur.penetrations.length} support=${other.name} supportTop=${supportTop} expectedCentreY=${expectedCentreY.toFixed(2)} actualCentreY=${p.y.toFixed(3)} depth=${depth.toFixed(3)} tolerance=[-0.15,0.05] ok=${penetrationOk} cumulativeOk=${this.cur.penetrationOk}`);
    this.log('LAND-CONTACT', `with=${other.name} ${ndesc} vy=${v.y.toFixed(2)}`);
    const landing = this.core.land(p.x, p.z);
    Object.assign(this.cur, { landMs: this.nowMs, landX: p.x, landY: p.y, landZ: p.z,
      landing, airSec: (this.nowMs - this.cur.releaseMs) / 1000,
      hDisp: Math.hypot(p.x - this.cur.relX, p.z - this.cur.relZ) });
    this.log('LANDED', `trial=${this.cur.id} with=${other.name} pos=(${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}) landing=${landing} airSec=${this.cur.airSec.toFixed(2)} apexY=${this.cur.apexY.toFixed(2)} hDisp=${this.cur.hDisp.toFixed(2)}`);
    if (this.cur.kind === 'safety' && !this.cur.safetyLanded) {
      this.cur.safetyLanded = landing === 'SAFETY'; this.cur.phase = 'manual-return';
      this.cur.landing = undefined; this.trialT = 0;
      this.cur.returnStartMs = this.nowMs; this.cur.returnSec = undefined;
      this.cur.safetyLandX = p.x; this.cur.minReturnX = p.x;
      this.cur.keyASeen = false; this.cur.keysSeen = '';
      this.label.string = 'S7 SAFETY landed: hold A walk WEST back onto spring';
      this.log('SAFETY-RETURN-BEGIN', `landing=${landing} landX=${p.x.toFixed(2)} manual A-key west return required, no teleport/R; 60s from now`);
    }
    if (this.cur.kind === 'cooldown' && !this.cur.firstLanded) {
      this.cur.firstLanded = true; this.cur.firstLanding = landing;
      this.cur.phase = 'manual-return'; this.cur.landing = undefined; this.trialT = 0;
      this.cur.returnStartMs = this.nowMs; this.cur.returnSec = undefined;
      this.cur.cooldownChecked = false; this.cur.cooldownExpiredInside = false;
      this.cur.s9Phase = 'WAIT_COOLDOWN'; this.cur.s9OrderFail = ''; this.cur.keyASeen = false; this.cur.keysSeen = '';
      this.label.string = 'S9 landed inside trigger: WAIT for prompt, do not move yet';
      this.log('COOLDOWN-HOLD-BEGIN', `landing=${landing} at=(${p.x.toFixed(2)},${p.z.toFixed(2)}) inside=${this.core.inside} wait cooldown expiry inside trigger`);
    }
  }
  private place(x: number, y: number, z: number, why: string) {
    this.sheep.setWorldPosition(x, y, z); this.sheep.setRotationFromEuler(0, 0, 0);
    this.sheepRb.setLinearVelocity(new Vec3(0, 0, 0));
    this.sheepRb.setAngularVelocity(new Vec3(0, 0, 0));
    try { (this.sheepRb as any).wakeUp?.(); } catch (e) { /* best-effort */ }
    this.log('SETUP', `${why} sheep->(${x},${y},${z}) setup teleport, not a launch`);
  }
  private snapFields(): string {
    const p = this.sheep.worldPosition; const e = this.sheep.eulerAngles;
    const v = new Vec3(); this.sheepRb.getLinearVelocity(v);
    const av = new Vec3(); this.sheepRb.getAngularVelocity(av);
    return `pos=(${p.x.toFixed(3)},${p.y.toFixed(3)},${p.z.toFixed(3)}) rot=(${e.x.toFixed(1)},${e.y.toFixed(1)},${e.z.toFixed(1)})`
      + ` vel=(${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}) angVel=(${av.x.toFixed(3)},${av.y.toFixed(3)},${av.z.toFixed(3)})`
      + ` padY=${this.padVis.position.y.toFixed(3)} ${this.core.snapshot()}`;
  }
  private resetAll(reason: string) {
    if (!this.built) return;
    // V1.1 P0-04: every manual Reset is followed by an ordinary
    // scheme-A retrigger check; force scheme A before history capture
    // so its SCHEME event is not miscounted in the Reset delta.
    const isResetSample = reason === 'manual-R' || reason === 'auto-reset-assist';
    if (isResetSample) { this.core.setScheme('A');
      this.label.string = 'Reset done: hold D east onto spring, normal A retrigger check'; }
    const resetId = ++this.resetSeq; const sb = this.core.state;
    // V2.1 closure: history/audit lengths captured BEFORE any Reset log
    // line, so BEGIN/ALL deltas are exact. core.reset() appends exactly
    // one events entry ('RESET READY'); that +1 is counted, not hidden.
    const logsBefore = this.logs.length;
    const eventsBefore = this.core.events.length;
    const rejectedBefore = this.core.rejected.length;
    const auditBefore = `totalTriggers=${this.core.totalTriggers} totalReleases=${this.core.totalReleases}`;
    const trialBefore = this.cur ? `${this.cur.id} phase=${this.cur.phase ?? 'NONE'} landing=${this.cur.landing ?? 'NONE'} penetrations=${(this.cur.penetrations || []).length}` : 'NONE';
    this.log('RESET-BEGIN', `resetId=${resetId} input=${reason} stateBefore=${sb} running=${this.running} trialBefore=${trialBefore} manualReleaseMs=${this.manualReleaseMs ?? 'NONE'} sinceManualReleaseMs=${this.manualReleaseMs === null ? 'NONE' : (this.nowMs - this.manualReleaseMs).toFixed(0)} logsHistBefore=${logsBefore} eventsHistBefore=${eventsBefore} rejectedHistBefore=${rejectedBefore} ${this.snapFields()}`);
    // A Reset interrupting an auto trial invalidates that trial: it is
    // stopped and recorded INVALID, never continued as a normal sample.
    let interrupted = '';
    if (this.running && this.cur) {
      interrupted = this.cur.id;
      this.verdicts.push(`${interrupted}:INVALID-RESET`);
      this.log('TRIAL-INVALID-RESET', `resetId=${resetId} trial=${interrupted} interrupted by Reset, auto sequence stopped, sample INVALID not counted as PASS/FAIL normal trial`);
    }
    // FINAL-CLOSURE-002: unified cleanup on EVERY Reset path (running
    // or already finished): no trial object / special kind can survive
    // into a later manual trigger. History/audit/verdicts preserved.
    const specialKindBefore = this.cur?.kind ?? 'NONE';
    this.running = false; this.cur = null; this.trialT = 0; this.manualReleaseMs = null;
    this.trialIdx = -1; this.trials = []; this.done = false;
    if (isResetSample) this.pendingResetCheck = true;
    this.core.reset(); this.place(HOME.x, HOME.y, HOME.z, reason);
    this.padVis.setPosition(0, 0.12, 0);
    if (this.obstacleCol) this.obstacleCol.enabled = false;
    if (this.obstacleNode) this.obstacleNode.active = false;
    this.keys.clear();
    const curCleared = this.cur === null && this.trialT === 0 && !this.running;
    const snapAfter = this.snapFields();
    const eventsAfter = this.core.events.length;
    const auditAfter = `totalTriggers=${this.core.totalTriggers} totalReleases=${this.core.totalReleases}`;
    // RESET-VALID is produced only after every field verifies: state,
    // HOME position, zero linear/angular velocity, pad, timers, locks,
    // current-cycle counts zero, audit totals unchanged, history kept.
    const verified = snapAfter.includes('pos=(-2.500,0.700,0.000)')
      && snapAfter.includes('vel=(0.000,0.000,0.000)')
      && snapAfter.includes('angVel=(0.000,0.000,0.000)')
      && snapAfter.includes('rot=(0.0,0.0,0.0)')
      && snapAfter.includes('padY=0.120') && snapAfter.includes('state=READY')
      && snapAfter.includes('inside=false')
      && snapAfter.includes('compressT=0.000') && snapAfter.includes('cooldownT=0.000')
      && snapAfter.includes('releasedThisContact=false')
      && snapAfter.includes('rejectedThisEntry=false')
      && snapAfter.includes('triggerCount=0') && snapAfter.includes('releaseCount=0')
      && auditAfter === auditBefore
      && eventsAfter === eventsBefore + 1
      && this.core.rejected.length === rejectedBefore
      && this.logs.length > logsBefore && curCleared;
    this.log('RESET-VERIFY', `resetId=${resetId} verified=${verified} auditBefore=[${auditBefore}] auditAfter=[${auditAfter}] eventsHist=${eventsBefore}->${eventsAfter} (delta=${eventsAfter - eventsBefore}, RESET event itself counted) rejectedHist=${rejectedBefore}->${this.core.rejected.length} logsHist=${logsBefore}->${this.logs.length} interruptedTrial=${interrupted || 'NONE'}`);
    this.log('RESET-ALL', `resetId=${resetId} ${reason} curCleared=${curCleared} trialT=0 specialKind=NONE specialKindBefore=${specialKindBefore} running=false ${snapAfter} auditPreserved=${auditAfter === auditBefore} historyPreserved=${eventsAfter === eventsBefore + 1} retriggerReady=${verified}`);
    if (isResetSample) {
      if (!verified) {
        this.log('RESET-INVALID', `resetId=${resetId} state=${sb} post-Reset verification FAILED, not counted as a Reset-state sample`);
      } else if (this.resetStatesDone.has(sb)) {
        this.log('RESET-INVALID', `resetId=${resetId} state=${sb} duplicate, not counted as a new Reset-state sample; retry in a missing state`);
      } else {
        this.resetStatesDone.add(sb);
        this.log('RESET-VALID', `resetId=${resetId} state=${sb} verified=true validStatesDone=[${[...this.resetStatesDone].join(',')}] need READY,COMPRESSING,AIRBORNE,COOLDOWN`);
      }
    }
  }
  private startAuto() {
    this.runId = 'SPRING-' + new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)
      + '-' + Math.floor(Math.random() * 0xffff).toString(16).padStart(4, '0');
    this.logs = []; this.seq = 0; this.verdicts = []; this.done = false;
    // V1.1 P0-03: Reset four-state coverage is per-run; a previous
    // run in the same Creator session must not pollute this run.
    this.resetStatesDone = new Set<string>(); this.pendingResetCheck = false; this.manualReleaseMs = null; this.assistActive = false; this.assistPhase = '';
    this.core = new SpringCore(SPRING_CONFIG, s => this.log('CORE', s));
    this.logEnv('startAuto');
    this.trials = [];
    for (let i = 1; i <= 10; i++) this.trials.push({ id: `A${i}`, scheme: 'A', z: 0, speed: 3 });
    for (let i = 1; i <= 10; i++) this.trials.push({ id: `B${i}`, scheme: 'B', z: 0, speed: 3 });
    this.trials.push({ id: 'S1-left-A', scheme: 'A', z: -0.4, speed: 3 });
    this.trials.push({ id: 'S2-right-A', scheme: 'A', z: 0.4, speed: 3 });
    this.trials.push({ id: 'S3-lowspeed-A', scheme: 'A', z: 0, speed: 1.5 });
    this.trials.push({ id: 'S4-sidegraze-R', scheme: 'A', z: 0.8, speed: 3, expectNoRelease: true });
    this.trials.push({ id: 'S5-sidegraze-L', scheme: 'A', z: -0.8, speed: 3, expectNoRelease: true });
    this.trials.push({ id: 'S6-reset-normal-A', scheme: 'A', z: 0, speed: 3 });
    this.trials.push({ id: 'S7-safety-manual-return', scheme: 'A', z: 0, speed: 3, kind: 'safety' });
    this.trials.push({ id: 'S8-airborne-obstacle', scheme: 'A', z: 0, speed: 3, kind: 'obstacle' });
    this.trials.push({ id: 'S9-cooldown-inside-trigger', scheme: 'A', z: 0, speed: 3, kind: 'cooldown' });
    this.trialIdx = -1; this.running = true;
    this.log('AUTO', 'SCRIPTED-INPUT A10+B10+S1-S9 started; S7 manual A-west return; S9 wait prompt then A west out + D east back; identical scene/target both schemes; params frozen within run');
    this.nextTrial();
  }
  private nextTrial() {
    this.trialIdx++;
    if (this.trialIdx >= this.trials.length) { this.finish(); return; }
    const t = this.trials[this.trialIdx];
    this.core.reset(); this.core.setScheme(t.scheme);
    const obOn = t.kind === 'obstacle';
    if (this.obstacleCol) this.obstacleCol.enabled = obOn;
    if (this.obstacleNode) this.obstacleNode.active = obOn;
    if (obOn) this.log('S8-DIAG', `trial=${t.id} obstacleActive=${this.obstacleNode?.active ?? 'UNAVAILABLE'} obstacleEnabled=${this.obstacleCol?.enabled ?? 'UNAVAILABLE'} obstaclePos=(2.5,2.2,0) obstacleSize=0.6 obstacleGroup=${this.obstacleCol?.getGroup?.() ?? 'UNAVAILABLE'} obstacleMask=${this.obstacleCol?.getMask?.() ?? 'UNAVAILABLE'} landRejects=0 obstacleHitCount=0`);
    this.cur = { ...t, triggerMs: 0, compressMs: 0, releaseMs: 0, apexY: 0, landRejects: 0, obstacleHitCount: 0,
      releasesBefore: this.core.releaseCount, rejectedStart: this.core.rejected.length, landed: false };
    this.place(HOME.x, HOME.y, t.z, `trial ${t.id}`);
    this.trialT = 0;
    this.log('TRIAL-BEGIN', `${t.id} scheme=${t.scheme} z=${t.z} walkSpeed=${t.speed} target=(5,0) half=(1.2,1.2)`);
    this.label.string = `Running ${t.id} (${this.trialIdx + 1}/${this.trials.length})`;
  }
  private endTrial(reason: string) {
    const c = this.cur; const p = this.sheep.worldPosition;
    const releases = this.core.releaseCount - c.releasesBefore;
    const finite = [p.x, p.y, p.z, c.apexY].every(Number.isFinite);
    let ok: boolean;
    const westDist = (c.safetyLandX ?? 0) - (c.minReturnX ?? 0);
    const manualWest = !!c.keyASeen && westDist >= 1.0;
    // V2.1 closure: real manual-return elapsed (first special landing
    // -> second release), independent of the ordinary 8s trial timer.
    const returnSec = c.returnSec !== undefined ? c.returnSec
      : (c.returnStartMs !== undefined ? (this.nowMs - c.returnStartMs) / 1000 : undefined);
    const returnOk = returnSec !== undefined && returnSec <= 60;
    const pens = c.penetrations || [];
    const penetrationAllOk = pens.length > 0 && pens.every((x: any) => x.ok);
    const penNeed = (c.kind === 'safety' || c.kind === 'cooldown') ? 2 : 1;
    const penOk = penetrationAllOk && pens.length >= penNeed;
    if (c.kind === 'safety') this.log('SAFETY-RETURN-EVIDENCE',
      `keyASeen=${!!c.keyASeen} keysSeen=${c.keysSeen || 'NONE'} safetyLandX=${c.safetyLandX?.toFixed(2)} minReturnX=${c.minReturnX?.toFixed(2)} westDist=${westDist.toFixed(2)} manualWest=${manualWest} returnSec=${returnSec?.toFixed(2)} returnLimitSec=60 returnOk=${returnOk}`);
    if (c.expectNoRelease) ok = releases === 0 && finite && this.core.rejectedSince(c.rejectedStart).includes('INVALID_CONTACT');
    else if (c.kind === 'safety') ok = releases === 2 && c.safetyLanded && manualWest && returnOk && c.landing === 'TARGET' && finite && penOk;
    else if (c.kind === 'cooldown') { const s9Ok = c.s9Phase === 'SECOND_RELEASE' && !c.s9OrderFail
        && (c.s9WestDist ?? 0) >= 1.0 && (c.s9EastDist ?? 0) >= 0.5
        && c.s9WestBeginSeq < c.s9ExitSeq && c.s9ExitSeq < c.s9EastBeginSeq
        && c.s9EastBeginSeq <= c.s9ReenterSeq && c.s9ReenterSeq < c.s9SecondReleaseSeq;
      c.s9SequenceOk = s9Ok;
      this.log('S9-TRIAL-END', `phase=TRIAL_END s9SequenceOk=${s9Ok} orderFail=${c.s9OrderFail || 'NONE'} westStartX=${c.s9WestStartX?.toFixed(2)} westMinX=${c.s9WestMinX?.toFixed(2)} s9WestDist=${c.s9WestDist?.toFixed(2)} exitMs=${c.s9ExitMs?.toFixed(0)} exitX=${c.s9ExitX?.toFixed(2)} eastStartX=${c.s9EastStartX?.toFixed(2)} eastMaxX=${c.s9EastMaxX?.toFixed(2)} s9EastDist=${c.s9EastDist?.toFixed(2)} reenterMs=${c.s9ReenterMs?.toFixed(0)} reenterX=${c.s9ReenterX?.toFixed(2)} reenterState=${c.s9ReenterState} releases=${releases} returnSec=${returnSec?.toFixed(2)} penetrationCount=${pens.length}`);
      ok = releases === 2 && c.cooldownExpiredInside && c.exitAfterCooldown && c.rearmed && s9Ok && returnOk && c.landing === 'TARGET' && finite && penOk; }
    else if (c.kind === 'obstacle') ok = releases === 1 && (c.obstacleHitCount || 0) >= 1 && !!c.landing && finite && penOk;
    else ok = releases === 1 && c.landing === 'TARGET' && finite && penOk;
    this.verdicts.push(`${c.id}:${ok ? 'PASS' : 'FAIL'}`);
    this.log('TRIAL-END', `${c.id} verdict=${ok ? 'PASS' : 'FAIL'} reason=${reason} releases=${releases} landing=${c.landing ?? 'NONE'} land=(${c.landX?.toFixed(2)},${c.landZ?.toFixed(2)}) apexY=${c.apexY.toFixed(2)} airSec=${c.airSec?.toFixed(2)} hDisp=${c.hDisp?.toFixed(2)} finite=${finite} landRejects=${c.landRejects || 0} obstacleHitCount=${c.obstacleHitCount || 0} safetyLanded=${!!c.safetyLanded} manualWest=${manualWest} penetrationCount=${pens.length} penetrationResults=[${pens.map((x: any) => `${x.support}:${x.depth.toFixed(3)}:${x.ok ? 'OK' : 'BAD'}`).join(',')}] penetrationAllOk=${penetrationAllOk} returnSec=${returnSec?.toFixed(2)} returnOk=${returnOk} cooldownExpiredInside=${!!c.cooldownExpiredInside} exitAfterCooldown=${!!c.exitAfterCooldown} rejectedThisTrial=[${this.core.rejectedSince(c.rejectedStart).join(',')}]`);
    this.nextTrial();
  }
  private finish() {
    this.running = false; this.done = true;
    const a = this.verdicts.filter(v => /^A\d+:PASS/.test(v)).length;
    const b = this.verdicts.filter(v => /^B\d+:PASS/.test(v)).length;
    this.label.string = 'DONE auto: DO NOT stop preview; press T auto Reset assist (hands off), final log auto-exports';
    this.log('DONE', `A target ${a}/10 B target ${b}/10 verdicts=[${this.verdicts.join(' ')}] criterion>=9/10 each, no penetration/stuck/repeat (judge from raw log) auto-exporting`);
    this.exportLog();
  }
  update(dt: number) {
    if (!this.built || !this.sheepRb) return;
    this.nowMs += dt * 1000;
    if (this.core.state !== this.lastStateShown) {
      this.lastStateShown = this.core.state;
      this.stateLabel.string = `STATE=${this.core.state}`;
      this.log('STATE-CHANGE', `state=${this.core.state} inside=${this.core.inside}`);
    }
    const p = this.sheep.worldPosition;
    const rel = this.core.tick(dt, p.x, p.y, p.z);
    if (rel.release) {
      if ((this.cur?.kind === 'safety' && !this.cur.safetyLanded)
          || (this.cur?.kind === 'cooldown' && !this.cur.firstLanded)) {
        // TEST-ONLY special-trial vectors, excluded from A/B statistics:
        // S7 land x=2.8 SAFETY; S9 land x=0.3 inside trigger footprint.
        const tx = this.cur.kind === 'cooldown' ? 0.3 : 2.8;
        rel.vx = (tx - p.x) / SPRING_CONFIG.flightTimeSec; rel.vz = (0 - p.z) / SPRING_CONFIG.flightTimeSec;
        this.log('SPECIAL-TRIAL-VECTOR', `kind=${this.cur.kind} weak launch to x=${tx}, not A/B statistics`);
      }
      if (rel.kind === 'SET_VELOCITY_ONCE') {
        this.sheepRb.setLinearVelocity(new Vec3(rel.vx!, rel.vy!, rel.vz!));
      } else {
        this.sheepRb.applyImpulse(new Vec3(rel.vx!, rel.vy!, rel.vz!));
      }
      if ((this.cur?.kind === 'safety' && this.cur.safetyLanded)
          || (this.cur?.kind === 'cooldown' && this.cur.firstLanded)) {
        // V2.1 closure: manual-return clock stops at second release;
        // ordinary flight/trial timer restarts here so a slow (<=60s)
        // return can never trip the 8s timeout during second flight.
        this.cur.returnSec = this.cur.returnStartMs !== undefined
          ? (this.nowMs - this.cur.returnStartMs) / 1000 : undefined;
        this.cur.phase = undefined; this.trialT = 0;
        this.log('RETURN-TIME', `trial=${this.cur.id} returnSec=${this.cur.returnSec?.toFixed(2)} limitSec=60 withinLimit=${(this.cur.returnSec ?? 999) <= 60} flightTimerRestarted=true`);
      }
      if (this.cur?.kind === 'cooldown' && this.cur.firstLanded) {
        this.cur.s9EastMaxX = Math.max(this.cur.s9EastMaxX ?? p.x, p.x);
        this.cur.s9EastDist = this.cur.s9EastMaxX - (this.cur.s9ExitX ?? this.cur.s9EastMaxX);
        this.cur.s9Phase = 'SECOND_RELEASE'; this.cur.s9SecondReleaseSeq = this.seq + 1;
        this.log('S9-SECOND-RELEASE', `phase=SECOND_RELEASE eastStartX=${this.cur.s9EastStartX?.toFixed(2)} eastMaxX=${this.cur.s9EastMaxX.toFixed(2)} s9EastDist=${this.cur.s9EastDist.toFixed(2)} eastThreshold=0.5 reenterSeq=${this.cur.s9ReenterSeq} orderFail=${this.cur.s9OrderFail || 'NONE'}`);
        this.cur.s9SecondReleaseSeq = this.seq;
      }
      if (!this.cur && this.pendingResetCheck) {
        this.pendingResetCheck = false;
        const expectedVx = (5 - p.x) / SPRING_CONFIG.flightTimeSec;
        this.log('RESET-RETRIGGER-CHECK', `specialKind=NONE scheme=${this.core.scheme} kind=${rel.kind} vec=(${rel.vx!.toFixed(3)},${rel.vy!.toFixed(3)},${rel.vz!.toFixed(3)}) expectedNormalAVx=${expectedVx.toFixed(3)} normalA=${Math.abs(rel.vx! - expectedVx) < 0.01} weakSpecialVector=false`);
      }
      if (!this.cur) this.manualReleaseMs = this.nowMs;
      this.core.airborne();
      if (this.cur) Object.assign(this.cur, { releaseMs: this.nowMs, relX: p.x, relY: p.y, relZ: p.z, apexY: p.y });
      this.log('RELEASE-APPLIED', `kind=${rel.kind} vec=(${rel.vx!.toFixed(3)},${rel.vy!.toFixed(3)},${rel.vz!.toFixed(3)}) at=(${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}) once-only, airborne uncontrolled`);
    }
    // pad visual compress feedback (visual only)
    const targetY = this.core.state === 'COMPRESSING' ? 0.05 : 0.12;
    const dy = this.padVis.position.y;
    if (Math.abs(dy - targetY) > 0.005) this.padVis.setPosition(0, dy + (targetY - dy) * Math.min(1, dt * 10), 0);
    if (this.cur && this.core.state === 'AIRBORNE') this.cur.apexY = Math.max(this.cur.apexY, p.y);
    if (this.running && this.cur) {
      this.trialT += dt;
      const landed = this.cur.landing !== undefined;
      if (this.cur.expectNoRelease && p.x > 2) { this.endTrial('walked past, no release'); return; }
      if (this.cur.phase === 'manual-return') {
        const returnElapsed = this.cur.returnStartMs !== undefined
          ? (this.nowMs - this.cur.returnStartMs) / 1000 : this.trialT;
        if (returnElapsed > 60) { this.endTrial('TIMEOUT-manual-return-60s'); return; }
        if (this.cur.kind === 'cooldown' && !this.cur.cooldownChecked && this.trialT > 1.2) {
          this.cur.cooldownChecked = true;
          const st = this.core.state;
          this.cur.cooldownExpiredInside = st === 'COOLDOWN' && this.core.inside;
          this.cur.s9Phase = 'MOVE_WEST'; this.cur.s9WestStartX = p.x; this.cur.s9WestMinX = p.x;
          this.cur.s9WestBeginSeq = this.seq + 1;
          this.log('S9-WEST-BEGIN', `phase=MOVE_WEST westStartX=${p.x.toFixed(2)} hold A west at least 1.0 then real EXIT`);
          this.cur.s9WestBeginSeq = this.seq;
          this.label.string = 'S9 cooldown expired inside: hold A WEST out, then D EAST back in';
          this.log('COOLDOWN-EXPIRED-INSIDE', `state=${st} inside=${this.core.inside} expiredInside=${this.cur.cooldownExpiredInside} pos=(${p.x.toFixed(2)},${p.z.toFixed(2)}) not READY before EXIT`);
        }
        this.cur.minReturnX = Math.min(this.cur.minReturnX ?? p.x, p.x);
        if (this.cur.kind === 'cooldown' && this.cur.s9Phase === 'MOVE_WEST')
          this.cur.s9WestMinX = Math.min(this.cur.s9WestMinX ?? p.x, p.x);
        if (this.cur.kind === 'cooldown' && this.cur.exitAfterCooldown && this.keys.has(KeyCode.KEY_D) && !this.cur.s9EastBeginMs) {
          this.cur.s9Phase = 'MOVE_EAST'; this.cur.s9EastStartX = p.x; this.cur.s9EastMaxX = p.x;
          this.cur.s9EastBeginMs = this.nowMs; this.cur.s9EastBeginSeq = this.seq + 1;
          this.log('S9-EAST-BEGIN', `phase=MOVE_EAST eastStartX=${p.x.toFixed(2)} exitX=${this.cur.s9ExitX?.toFixed(2)} hold D east back in`);
          this.cur.s9EastBeginSeq = this.seq;
        }
        if (this.cur.kind === 'cooldown' && this.cur.s9EastBeginMs)
          this.cur.s9EastMaxX = Math.max(this.cur.s9EastMaxX ?? p.x, p.x);
        if (this.keys.has(KeyCode.KEY_A)) this.cur.keyASeen = true;
        for (const [kc, ch] of [[KeyCode.KEY_A, 'A'], [KeyCode.KEY_D, 'D'], [KeyCode.KEY_W, 'W'], [KeyCode.KEY_S, 'S']] as const) {
          if (this.keys.has(kc) && !(this.cur.keysSeen || '').includes(ch)) this.cur.keysSeen = (this.cur.keysSeen || '') + ch;
        }
        if (this.core.state === 'READY' || this.core.state === 'COOLDOWN') {
          let dx = 0, dz = 0;
          if (this.keys.has(KeyCode.KEY_A)) dx -= 1; if (this.keys.has(KeyCode.KEY_D)) dx += 1;
          if (this.keys.has(KeyCode.KEY_W)) dz -= 1; if (this.keys.has(KeyCode.KEY_S)) dz += 1;
          const canMove = !(this.cur.kind === 'cooldown' && !this.cur.cooldownChecked);
          if (canMove && (dx || dz)) { this.cur.manualReturn = true;
            const v = new Vec3(); this.sheepRb.getLinearVelocity(v);
            const len = Math.hypot(dx, dz) || 1;
            this.sheepRb.setLinearVelocity(new Vec3(dx / len * 3, v.y, dz / len * 3));
          }
        }
        return;
      }
      if (landed && this.trialT > 0.5) { this.endTrial('landed'); return; }
      if (this.trialT > 8) { this.endTrial('TIMEOUT-8s'); return; }
      // walk east only before release; NEVER override airborne velocity
      if (this.core.state === 'READY') {
        const v = new Vec3(); this.sheepRb.getLinearVelocity(v);
        this.sheepRb.setLinearVelocity(new Vec3(this.cur.speed, v.y, 0));
      } else if (this.core.state === 'COMPRESSING') {
        const v = new Vec3(); this.sheepRb.getLinearVelocity(v);
        this.sheepRb.setLinearVelocity(new Vec3(0, v.y, 0));
      }
      return;
    }
    this.tickAssist(p);
    if (!this.running && this.core.state !== 'AIRBORNE' && this.core.state !== 'RELEASE') {
      let dx = 0, dz = 0;
      if (this.keys.has(KeyCode.KEY_A)) dx -= 1; if (this.keys.has(KeyCode.KEY_D)) dx += 1;
      if (this.keys.has(KeyCode.KEY_W)) dz -= 1; if (this.keys.has(KeyCode.KEY_S)) dz += 1;
      const v = new Vec3(); this.sheepRb.getLinearVelocity(v);
      const len = Math.hypot(dx, dz) || 1;
      this.sheepRb.setLinearVelocity(new Vec3(dx / len * 3, v.y, dz / len * 3));
    }
    if (p.y < -5) { this.log('OUT-OF-BOUNDS', `sheep y=${p.y.toFixed(2)} recovery reset`); this.resetAll('oob'); }
  }
  private startAssist() {
    if (this.assistActive || this.resetStatesDone.size >= ASSIST_STATES.length) { this.log('AUTO-RESET-ASSIST-IGNORED', `alreadyActive=${this.assistActive} validStatesDone=[${[...this.resetStatesDone].join(',')}]`); return; }
    this.assistActive = true; this.assistStep = 0; this.assistPhase = 'seek';
    this.assistPhaseMs = this.nowMs; this.assistLandMark = this.manualLandSeq;
    this.keys.clear();
    this.label.string = 'AUTO RESET ASSIST running: hands off keyboard/mouse';
    this.log('AUTO-RESET-ASSIST-BEGIN', `SCRIPTED-INPUT auto-reset-assist order=[${ASSIST_STATES.join(',')}] each: seek real state -> resetAll(auto-reset-assist) -> D ordinary-A retrigger -> real MANUAL-LANDED; no state assignment, no direct core.land/reset, no physics writes by assist`);
  }
  private assistFail(why: string) {
    this.log('AUTO-RESET-ASSIST-FAIL', `step=${ASSIST_STATES[this.assistStep] ?? 'NONE'} phase=${this.assistPhase} why=${why} state=${this.core.state} validStatesDone=[${[...this.resetStatesDone].join(',')}] assist stopped, evidence kept, press B export log`);
    this.assistActive = false; this.keys.clear();
    this.label.string = 'AUTO RESET ASSIST FAILED: press B export log, send back';
  }
  private assistReset(target: string, p: Vec3) {
    this.keys.clear();
    this.log('AUTO-RESET-ASSIST-RESET', `SCRIPTED-INPUT auto-reset-assist target=${target} state=${this.core.state} pos=(${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}) calling existing resetAll entry`);
    this.resetAll('auto-reset-assist');
    this.assistPhase = 'retrigger'; this.assistPhaseMs = this.nowMs;
    this.assistLandMark = this.manualLandSeq;
  }
  private tickAssist(p: Vec3) {
    if (!this.assistActive || this.running) return;
    if (this.nowMs - this.assistPhaseMs > 20000) { this.assistFail('timeout-20s'); return; }
    const target = ASSIST_STATES[this.assistStep];
    if (this.assistPhase === 'seek') {
      if (target === 'READY') {
        this.keys.clear();
        if (this.core.state === 'READY') this.assistReset(target, p);
      } else if (target === 'COMPRESSING') {
        if (this.core.state === 'COMPRESSING') this.assistReset(target, p);
        else { this.keys.delete(KeyCode.KEY_D); this.keys.add(KeyCode.KEY_A); }
      } else if (target === 'AIRBORNE') {
        if (this.core.state === 'AIRBORNE' && this.manualReleaseMs !== null
            && this.nowMs - this.manualReleaseMs >= 180 && p.y > 1.2) this.assistReset(target, p);
        else if (this.core.state === 'COMPRESSING' || this.core.state === 'RELEASE'
            || this.core.state === 'AIRBORNE') this.keys.clear();
        else { this.keys.delete(KeyCode.KEY_D); this.keys.add(KeyCode.KEY_A); }
      } else if (target === 'COOLDOWN') {
        if (this.core.state === 'COOLDOWN' && this.manualLandSeq > this.assistLandMark) this.assistReset(target, p);
        else if (this.core.state === 'COMPRESSING' || this.core.state === 'RELEASE'
            || this.core.state === 'AIRBORNE') this.keys.clear();
        else { this.keys.delete(KeyCode.KEY_D); this.keys.add(KeyCode.KEY_A); }
      }
      return;
    }
    if (this.assistPhase === 'retrigger') {
      if (this.manualReleaseMs !== null) {
        this.keys.clear(); this.assistPhase = 'wait-land'; this.assistPhaseMs = this.nowMs;
        this.log('AUTO-RESET-ASSIST-RETRIGGER-RELEASED', `target=${target} ordinary-A release observed, waiting real MANUAL-LANDED`);
      } else if (this.core.state === 'COMPRESSING') this.keys.clear();
      else { this.keys.delete(KeyCode.KEY_A); this.keys.add(KeyCode.KEY_D); }
      return;
    }
    if (this.assistPhase === 'wait-land') {
      this.keys.clear();
      if (this.manualLandSeq > this.assistLandMark) {
        this.log('AUTO-RESET-ASSIST-RETRIGGER-LANDED', `target=${target} real MANUAL-LANDED observed validStatesDone=[${[...this.resetStatesDone].join(',')}]`);
        this.assistStep++;
        if (this.assistStep >= ASSIST_STATES.length) {
          this.assistActive = false;
          this.label.string = 'AUTO RESET ASSIST DONE: final log exporting';
          this.log('AUTO-RESET-ASSIST-DONE', `SCRIPTED-INPUT auto-reset-assist all 4 states reset+retrigger+landed validStatesDone=[${[...this.resetStatesDone].join(',')}] exporting final log`);
          this.exportLog();
        } else {
          this.assistPhase = 'seek'; this.assistPhaseMs = this.nowMs;
          this.assistLandMark = this.manualLandSeq;
          this.log('AUTO-RESET-ASSIST-STEP', `next target=${ASSIST_STATES[this.assistStep]} seek real state`);
        }
      }
    }
  }
  private async exportLog() {
    let text = this.logs.join('\n') + '\n';
    try {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      text += `[${this.runId}] [EXPORT-SHA256] ${[...new Uint8Array(buf)].map(x => x.toString(16).padStart(2, '0')).join('')}\n`;
    } catch (e) { text += `[${this.runId}] [EXPORT] sha256 unavailable: ${e}\n`; }
    try {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
      a.download = `spring-log-${this.runId}.txt`; a.click(); URL.revokeObjectURL(a.href);
    } catch (e) { this.log('EXPORT', `download failed ${e}; copy Console`); }
  }
}
