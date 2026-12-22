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
@ccclass('SpringIsolation')
export class SpringIsolation extends Component {
  private runId = 'SPRING-' + new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)
    + '-' + Math.floor(Math.random() * 0xffff).toString(16).padStart(4, '0');
  private logs: string[] = []; private seq = 0; private nowMs = 0;
  private core = new SpringCore(SPRING_CONFIG, s => this.log('CORE', s));
  private sheep!: Node; private sheepRb!: RigidBody; private sheepCol!: CapsuleCollider;
  private padVis!: Node; private obstacleCol: any = null; private obstacleNode: any = null; private label!: Label; private keys = new Set<number>();
  private built = false; private running = false; private done = false;
  private trials: any[] = []; private trialIdx = -1; private trialT = 0;
  private cur: any = null; private verdicts: string[] = [];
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
  onLoad() {
    const ps: any = PhysicsSystem.instance;
    try { if (ps) { ps.enable = true; ps.gravity = new Vec3(0, -SPRING_CONFIG.gravity, 0); } }
    catch (e) { this.log('ENV', `physics setup threw ${e}`); }
    this.log('ENV', `engineVersion=${VERSION} creatorExpected=3.8.6 physicsEnable=${ps?.enable} physicsWorld=${ps?.physicsWorld?.constructor?.name} fixedTimeStep=${ps?.fixedTimeStep} gravity=${ps?.gravity?.y} scene=SpringIsolation runtimeHead=UNAVAILABLE gitStatus=UNAVAILABLE`);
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
    this.label.string = 'STANDBY: G run A10+B10+S1-S8 (S7 manual return); 1/2 scheme; WASD; R; B';
    input.on(Input.EventType.KEY_DOWN, (e: EventKeyboard) => {
      this.keys.add(e.keyCode);
      if (e.keyCode === KeyCode.KEY_G && !this.running) this.startAuto();
      if (e.keyCode === KeyCode.KEY_1) { this.core.setScheme('A'); this.label.string = 'Scheme A controlled launch'; }
      if (e.keyCode === KeyCode.KEY_2) { this.core.setScheme('B'); this.label.string = 'Scheme B impulse launch'; }
      if (e.keyCode === KeyCode.KEY_B) this.exportLog();
      if (e.keyCode === KeyCode.KEY_R) this.resetAll('manual-R');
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
    this.core.exit();
    this.log('TRIGGER-EXIT', `state=${this.core.state}`);
  }
  private onGroundEnter(ev: ICollisionEvent) {
    const other = (ev as any).otherCollider?.node as Node;
    if (!other || this.core.state !== 'AIRBORNE' || !this.cur) return;
    const v = new Vec3(); this.sheepRb.getLinearVelocity(v);
    if (this.nowMs - this.cur.releaseMs < 300 || v.y > 0.5) return;
    const p = this.sheep.worldPosition;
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
    const supported = hasNormal ? ((nyB !== null && nyB >= 0.7) || (nyA !== null && nyA <= -0.7))
      : (groundNames.includes(other.name) && p.y < 1.0);
    const ndesc = hasNormal ? `normalYB=${nyB?.toFixed(2)} normalYA=${nyA?.toFixed(2)}` : 'normal=UNAVAILABLE-FALLBACK name+height';
    if (!supported) { if (this.cur) this.cur.landRejects = (this.cur.landRejects || 0) + 1;
      this.log('LAND-REJECT', `with=${other.name} ${ndesc} pos=(${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}) state=${this.core.state} not a supporting surface, flight continues`); return; }
    this.log('LAND-CONTACT', `with=${other.name} ${ndesc} vy=${v.y.toFixed(2)}`);
    const landing = this.core.land(p.x, p.z);
    Object.assign(this.cur, { landMs: this.nowMs, landX: p.x, landY: p.y, landZ: p.z,
      landing, airSec: (this.nowMs - this.cur.releaseMs) / 1000,
      hDisp: Math.hypot(p.x - this.cur.relX, p.z - this.cur.relZ) });
    this.log('LANDED', `trial=${this.cur.id} with=${other.name} pos=(${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}) landing=${landing} airSec=${this.cur.airSec.toFixed(2)} apexY=${this.cur.apexY.toFixed(2)} hDisp=${this.cur.hDisp.toFixed(2)}`);
    if (this.cur.kind === 'safety' && !this.cur.safetyLanded) {
      this.cur.safetyLanded = landing === 'SAFETY'; this.cur.phase = 'manual-return';
      this.cur.landing = undefined; this.trialT = 0;
      this.label.string = 'S7 SAFETY landed: WASD walk WEST back onto spring';
      this.log('SAFETY-RETURN-BEGIN', `landing=${landing} manual WASD return required, no teleport; walk west onto spring to retrigger`);
    }
  }
  private place(x: number, y: number, z: number, why: string) {
    this.sheep.setWorldPosition(x, y, z); this.sheep.setRotationFromEuler(0, 0, 0);
    this.sheepRb.setLinearVelocity(new Vec3(0, 0, 0));
    this.sheepRb.setAngularVelocity(new Vec3(0, 0, 0));
    try { (this.sheepRb as any).wakeUp?.(); } catch (e) { /* best-effort */ }
    this.log('SETUP', `${why} sheep->(${x},${y},${z}) setup teleport, not a launch`);
  }
  private resetAll(reason: string) {
    if (!this.built) return;
    const bp = this.sheep.worldPosition; const bv = new Vec3(); this.sheepRb.getLinearVelocity(bv);
    this.log('RESET-BEGIN', `input=${reason} stateBefore=${this.core.state} posBefore=(${bp.x.toFixed(2)},${bp.y.toFixed(2)},${bp.z.toFixed(2)}) velBefore=(${bv.x.toFixed(2)},${bv.y.toFixed(2)},${bv.z.toFixed(2)}) releases=${this.core.releaseCount}`);
    this.core.reset(); this.place(HOME.x, HOME.y, HOME.z, reason);
    this.padVis.setPosition(0, 0.12, 0);
    if (this.cur) { this.cur.landing = undefined; this.cur.phase = undefined; }
    const av = new Vec3(); this.sheepRb.getLinearVelocity(av);
    this.log('RESET-ALL', `${reason} stateAfter=${this.core.state} posAfter=(${HOME.x},${HOME.y},${HOME.z}) velAfter=(${av.x},${av.y},${av.z}) padY=0.12 releases=${this.core.releaseCount} retriggerReady=true`);
  }
  private startAuto() {
    this.runId = 'SPRING-' + new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)
      + '-' + Math.floor(Math.random() * 0xffff).toString(16).padStart(4, '0');
    this.logs = []; this.seq = 0; this.verdicts = []; this.done = false;
    this.core = new SpringCore(SPRING_CONFIG, s => this.log('CORE', s));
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
    this.trialIdx = -1; this.running = true;
    this.log('AUTO', 'SCRIPTED-INPUT A10+B10+S1-S8 started; S7 needs manual WASD return; identical scene/target both schemes; params frozen within run');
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
    this.cur = { ...t, triggerMs: 0, compressMs: 0, releaseMs: 0, apexY: 0, landRejects: 0,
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
    if (c.expectNoRelease) ok = releases === 0 && finite && this.core.rejectedSince(c.rejectedStart).includes('INVALID_CONTACT');
    else if (c.kind === 'safety') ok = releases === 2 && c.safetyLanded && c.manualReturn && c.landing === 'TARGET' && finite;
    else if (c.kind === 'obstacle') ok = releases === 1 && c.landRejects >= 1 && !!c.landing && finite && p.y > -1;
    else ok = releases === 1 && c.landing === 'TARGET' && finite && p.y > -1;
    this.verdicts.push(`${c.id}:${ok ? 'PASS' : 'FAIL'}`);
    this.log('TRIAL-END', `${c.id} verdict=${ok ? 'PASS' : 'FAIL'} reason=${reason} releases=${releases} landing=${c.landing ?? 'NONE'} land=(${c.landX?.toFixed(2)},${c.landZ?.toFixed(2)}) apexY=${c.apexY.toFixed(2)} airSec=${c.airSec?.toFixed(2)} hDisp=${c.hDisp?.toFixed(2)} finite=${finite} landRejects=${c.landRejects || 0} safetyLanded=${!!c.safetyLanded} manualReturn=${!!c.manualReturn} rejectedThisTrial=[${this.core.rejectedSince(c.rejectedStart).join(',')}]`);
    this.nextTrial();
  }
  private finish() {
    this.running = false; this.done = true;
    const a = this.verdicts.filter(v => /^A\d+:PASS/.test(v)).length;
    const b = this.verdicts.filter(v => /^B\d+:PASS/.test(v)).length;
    this.label.string = 'DONE: log auto-downloaded; stop preview';
    this.log('DONE', `A target ${a}/10 B target ${b}/10 verdicts=[${this.verdicts.join(' ')}] criterion>=9/10 each, no penetration/stuck/repeat (judge from raw log) auto-exporting`);
    this.exportLog();
  }
  update(dt: number) {
    if (!this.built || !this.sheepRb) return;
    this.nowMs += dt * 1000;
    const p = this.sheep.worldPosition;
    const rel = this.core.tick(dt, p.x, p.y, p.z);
    if (rel.release) {
      if (this.cur?.kind === 'safety' && !this.cur.safetyLanded) {
        // TEST-ONLY recovery trial vector: land x=2.8 SAFETY (outside
        // target 3.8..6.2); excluded from A/B statistics.
        rel.vx = (2.8 - p.x) / SPRING_CONFIG.flightTimeSec; rel.vz = (0 - p.z) / SPRING_CONFIG.flightTimeSec;
        this.log('SAFETY-TRIAL-VECTOR', `weak launch to x=2.8 SAFETY, not A/B statistics`);
      }
      if (rel.kind === 'SET_VELOCITY_ONCE') {
        this.sheepRb.setLinearVelocity(new Vec3(rel.vx!, rel.vy!, rel.vz!));
      } else {
        this.sheepRb.applyImpulse(new Vec3(rel.vx!, rel.vy!, rel.vz!));
      }
      if (this.cur?.kind === 'safety' && this.cur.safetyLanded) this.cur.phase = undefined;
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
        if (this.trialT > 60) { this.endTrial('TIMEOUT-manual-return-60s'); return; }
        if (this.core.state === 'READY' || this.core.state === 'COOLDOWN') {
          let dx = 0, dz = 0;
          if (this.keys.has(KeyCode.KEY_A)) dx -= 1; if (this.keys.has(KeyCode.KEY_D)) dx += 1;
          if (this.keys.has(KeyCode.KEY_W)) dz -= 1; if (this.keys.has(KeyCode.KEY_S)) dz += 1;
          if (dx || dz) { this.cur.manualReturn = true;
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
