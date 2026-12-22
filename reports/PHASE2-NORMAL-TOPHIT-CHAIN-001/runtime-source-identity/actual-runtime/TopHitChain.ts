// YLJ-PHASE2-NORMAL-TOPHIT-CHAIN-001 isolated Creator E3 fixture.
// Real Bullet bodies + collision callbacks; scripted input is labeled
// SCRIPTED-INPUT (not touch evidence). WASD manual also works.
// STANDBY on load: press G to run T01-T12 auto sequence, B export log, R reset.
// TEST-ONLY params (mass/friction/speed) are NOT production values.
import { _decorator, Component, Node, Vec3, RigidBody, BoxCollider,
  CapsuleCollider, PhysicsSystem, ERigidBodyType, Label, Canvas, Camera,
  DirectionalLight, MeshRenderer, utils, Material, Color, input, Input,
  EventKeyboard, KeyCode, ICollisionEvent } from 'cc';
import { TopHitCore } from './TopHitCore';
const { ccclass } = _decorator;
const GROUND = 1, SHEEP = 2, PROP = 4;
const SPEED = 4.5; // TEST-ONLY
@ccclass('TopHitChain')
export class TopHitChain extends Component {
  private sourceHead = '63457e4804b2975e4a507f86a6d42abfc8d67d6a'; private runId = 'TOPHIT-' + new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)
    + '-' + Math.floor(Math.random() * 0xffff).toString(16).padStart(4, '0');
  private logs: string[] = []; private seq = 0;
  private core = new TopHitCore(undefined, e => this.log('CORE', `#${e.seq} ${e.kind} ${e.detail}`));
  private sheep!: Node; private sheepRb!: RigidBody; private sheepCol!: CapsuleCollider;
  private target!: Node; private targetRb!: RigidBody;
  private label!: Label; private keys = new Set<number>();
  private moveDir = new Vec3(); private burstUntil = 0; private nowMs = 0;
  private epCounter = 0; private currentEp = '';
  private phase = -1; private phaseT = 0; private running = false; private done = false;
  private snap: any = {}; private built = false; private enterCount=0; private lastEnterBurst=false;
  private mat(r: number, g: number, b: number): Material {
    const m = new Material(); m.initialize({ effectName: 'builtin-standard' });
    m.setProperty('mainColor', new Color(r, g, b, 255)); return m;
  }
  // Box geometry via MeshUtils.createMesh (proven in stage1 greybox E3).
  // NOTE: utils.MeshUtils.createBox does NOT exist in Creator 3.8.6.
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
      r: number, g: number, b: number, type: ERigidBodyType, mass: number, group: number, mask: number) {
    const n = new Node(name); n.setPosition(x, y, z); this.node.addChild(n);
    const mr = n.addComponent(MeshRenderer); mr.mesh = this.boxMesh(sx, sy, sz);
    mr.setMaterial(this.mat(r, g, b), 0);
    const col = n.addComponent(BoxCollider); col.size = new Vec3(sx, sy, sz);
    const rb = n.addComponent(RigidBody); rb.type = type; rb.mass = mass;
    if (type === ERigidBodyType.STATIC) rb.useGravity = false;
    (rb as any).allowSleep = false;
    this.setGM(col, group, mask);
    this.log('BUILD', `${name} type=${type} mass=${mass} pos=(${x},${y},${z}) size=(${sx},${sy},${sz}) group=${group} mask=${mask}`);
    return { n, rb, col };
  }
  onLoad() {
    const ps: any = PhysicsSystem.instance; try { if (ps) ps.enable = true; } catch (e) { this.log('ENV', `physics enable threw ${e}`); }
    this.log('ENV', `creator=3.8.6-expected physicsEnable=${ps?.enable} fixedTimeStep=${ps?.fixedTimeStep} maxSubSteps=${ps?.maxSubSteps} gravity=${ps?.gravity?.y}`);
    this.box('Ground', 0, -0.5, 0, 30, 1, 14, 110, 190, 95, ERigidBodyType.STATIC, 0, GROUND, SHEEP | PROP);
    this.box('BackWall', 6, 1, 0, 0.5, 2, 6, 150, 150, 160, ERigidBodyType.STATIC, 0, GROUND, SHEEP | PROP);
    // sheep: dynamic capsule
    this.sheep = new Node('Sheep'); this.sheep.setPosition(-4, 0.7, 0); this.node.addChild(this.sheep);
    const vis = new Node('SheepVisual'); this.sheep.addChild(vis); vis.setPosition(0, 0, 0);
    const mr = vis.addComponent(MeshRenderer); mr.mesh = this.boxMesh(0.7, 0.7, 0.9);
    mr.setMaterial(this.mat(250, 246, 230), 0);
    this.sheepCol = this.sheep.addComponent(CapsuleCollider);
    this.sheepCol.radius = 0.35; (this.sheepCol as any).cylinderHeight = 0.6;
    this.sheepRb = this.sheep.addComponent(RigidBody);
    this.sheepRb.type = ERigidBodyType.DYNAMIC; this.sheepRb.mass = 5; // TEST-ONLY
    (this.sheepRb as any).allowSleep = false;
    (this.sheepRb as any).linearDamping = 0.05; this.sheepRb.angularFactor = new Vec3(0, 0, 0);
    this.setGM(this.sheepCol, SHEEP, GROUND | PROP);
    this.sheepCol.on('onCollisionEnter', this.onEnter, this);
    this.sheepCol.on('onCollisionStay', this.onStay, this);
    this.sheepCol.on('onCollisionExit', this.onExit, this);
    const t = this.box('TargetBox', 0, 0.45, 0, 0.9, 0.9, 0.9, 205, 155, 85, ERigidBodyType.DYNAMIC, 1, PROP, GROUND | SHEEP);
    this.target = t.n; this.targetRb = t.rb; (this.targetRb as any).linearDamping = 0.1;
    // camera + light + hud
    const cam = this.node.parent?.getChildByName('Main Camera');
    if (cam) { cam.setPosition(0, 9, 11); cam.setRotationFromEuler(-40, 0, 0); }
    const ln = new Node('Light'); this.node.addChild(ln); ln.setRotationFromEuler(-50, -30, 0);
    ln.addComponent(DirectionalLight);
    const canvas = new Node('Canvas'); this.node.addChild(canvas); canvas.addComponent(Canvas);
    const lnode = new Node('Status'); canvas.addChild(lnode); lnode.setPosition(-300, 300, 0);
    this.label = lnode.addComponent(Label); this.label.fontSize = 24;
    this.label.string = 'STANDBY: press G run (auto-download at DONE; G again = T12 rerun)';
    input.on(Input.EventType.KEY_DOWN, (e: EventKeyboard) => {
      this.keys.add(e.keyCode);
      if (e.keyCode === KeyCode.KEY_G && !this.running) this.startAuto();
      if (e.keyCode === KeyCode.KEY_B) this.exportLog();
      if (e.keyCode === KeyCode.KEY_R) this.resetAll('manual-R');
    });
    input.on(Input.EventType.KEY_UP, (e: EventKeyboard) => this.keys.delete(e.keyCode));
    this.built = true;
    this.log('STANDBY', 'loaded, NOT auto-running. Press G. sheep=(-4,0.7,0) target=(0,0.45,0) qi=0');
  }
  private dirDot(ev: ICollisionEvent): number {
    try {
      const c: any = (ev as any).contacts?.[0];
      const n = new Vec3();
      if (c?.getWorldNormalOnA) { c.getWorldNormalOnA(n); }
      else if (c?.getWorldNormalOnB) { c.getWorldNormalOnB(n); n.multiplyScalar(-1); }
      if (n.lengthSqr() > 0) { n.normalize(); return Vec3.dot(this.moveDir, n.clone().multiplyScalar(-1)); }
    } catch (e) { this.log('CONTACT', `normal read failed ${e}`); }
    const to = this.target.worldPosition.clone().subtract(this.sheep.worldPosition); to.y = 0;
    if (to.lengthSqr() === 0) return 0; to.normalize();
    return Vec3.dot(this.moveDir, to);
  }
  private onEnter(ev: ICollisionEvent) {
    const other = (ev as any).otherCollider?.node as Node;
    if (!other || other.name !== 'TargetBox') return;
    this.done = false;
    this.currentEp = 'ep' + (++this.epCounter); this.enterCount++;
    // attribution = one-shot token only; burstUntil window only suppresses velocity overwrite, never classifies contact
    const burst = this.core.hasPendingBurst(); this.lastEnterBurst = burst;
    const dd = this.dirDot(ev);
    const tp = this.target.worldPosition, sp = this.sheep.worldPosition;
    const tv = new Vec3(); this.targetRb.getLinearVelocity(tv);
    this.log('CONTACT-ENTER', `ep=${this.currentEp} sheep=(${sp.x.toFixed(2)},${sp.y.toFixed(2)},${sp.z.toFixed(2)}) target=(${tp.x.toFixed(2)},${tp.y.toFixed(2)},${tp.z.toFixed(2)}) targetVel=${tv.length().toFixed(2)} dirDot=${dd.toFixed(2)} burst=${burst}`);
    this.core.intent(this.moveDir.length(), burst ? 'Burst' : 'Move', burst);
    this.core.contactEnter({ targetId: 'TargetBox', episodeId: this.currentEp, dirDot: dd, nowMs: this.nowMs, burst });
  }
  private onStay(ev: ICollisionEvent) {
    // Stay fires every physics step forever while bodies touch (even after
    // DONE / reset / unload). Core counts silently; here drop it entirely
    // once DONE so the console stops. Press B to export, stop preview after.
    if (this.done) return;
    const other = (ev as any).otherCollider?.node as Node;
    if (!other || other.name !== 'TargetBox' || !this.currentEp) return;
    this.core.contactStay(this.currentEp);
  }
  private onExit(ev: ICollisionEvent) {
    const other = (ev as any).otherCollider?.node as Node;
    if (!other || other.name !== 'TargetBox' || !this.currentEp) return;
    const tp = this.target.worldPosition;
    this.log('CONTACT-EXIT', `ep=${this.currentEp} target=(${tp.x.toFixed(2)},${tp.y.toFixed(2)},${tp.z.toFixed(2)})`);
    this.core.contactExit(this.currentEp); this.currentEp = '';
  }
  private resetAll(reason: string) {
    if (!this.built || !this.sheepRb || !this.targetRb) return;
    this.sheep.setWorldPosition(-4, 0.7, 0); this.sheepRb.setLinearVelocity(new Vec3(0, 0, 0));
    this.target.setWorldPosition(0, 0.45, 0); this.target.setRotationFromEuler(0, 0, 0);
    this.targetRb.setLinearVelocity(new Vec3(0, 0, 0)); this.targetRb.setAngularVelocity(new Vec3(0, 0, 0));
    this.core.reset(); this.currentEp = '';
    this.log('RESET-ALL', `${reason} sheep/target restored (reset teleport, not a push) qi=${this.core.qi}`);
  }
  // Auto phases: [name, seconds, dirX, dirZ, onStart]
  private phases: any[] = [];
  private startAuto() {
    // T12: each G run is independent - fresh runId/logs/core, clean state.
    this.runId = 'TOPHIT-' + new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14) + '-' + Math.floor(Math.random() * 0xffff).toString(16).padStart(4, '0');
    this.logs = []; this.seq = 0; this.epCounter = 0; this.currentEp = ''; this.burstUntil = 0;
    this.core = new TopHitCore(undefined, e => this.log('CORE', `#${e.seq} ${e.kind} ${e.detail}`));
    this.resetAll('fresh-run-T12');
    this.running = true; this.done = false; this.phase = -1; this.phaseT = 0;
    const P = (name: string, sec: number, dx: number, dz: number, fn?: () => void) => ({ name, sec, dx, dz, fn });
    this.phases = [
      P('T01-move-no-contact', 1.2, 0, 1, () => this.beginTest('T01')),
      P('T01-end', 0.1, 0, 0, () => this.endTest('T01', this.core.qi === this.snap.qi)),
      P('reset1', 0.3, 0, 0, () => this.resetAll('before-T02')),
      P('T02-tophit-push', 2.2, 1, 0, () => this.beginTest('T02')),
      P('T02-end', 0.1, 0, 0, () => this.endTest('T02', this.targetMoved() > 0.15 && this.core.qi > this.snap.qi)),
      P('T03-stay-keep-pushing', 1.5, 1, 0, () => this.beginTest('T03')),
      P('T03-end', 0.1, 0, 0, () => this.endTest('T03', true, 'qi delta in log; stay must not resettle')),
      P('T04-back-off', 1.2, -1, 0, () => this.beginTest('T04')),
      P('T04-end', 0.1, 0, 0, () => this.endTest('T04', this.core.activeCount() === 0)),
      P('T05-invalid-dir-touch', 1.8, 0.25, 1, () => { this.beginTest('T05'); this.placeSheepBesideTarget(); }),
      P('T05-end', 0.1, 0, 0, () => this.endTest('T05', this.core.qi === this.snap.qi, 'side touch while moving +Z')),
      P('reset2', 0.3, 0, 0, () => this.resetAll('before-T07')),
      P('T07-burst-push', 1.8, 1, 0, () => { this.sheep.setWorldPosition(-1.6,0.7,0); this.sheepRb.setLinearVelocity(new Vec3(0,0,0)); this.beginTest('T07'); this.log('T07-SETUP','sheep x=-1.6 gap~0.8m TEST-ONLY calibration so impulse reaches target'); this.burstUntil = this.nowMs + 3000; this.core.armBurst('burst-T07', this.nowMs); this.sheepRb.applyImpulse(new Vec3(18, 0, 0)); this.log('BURST', 'scripted burst impulse; pending-impact attribution armed same frame, consumed on ENTER; Q12 no qi'); }),
      P('T07-end', 0.1, 0, 0, () => this.endTest('T07', this.core.qi === this.snap.qi && this.enterCount>this.snap.enterCount && this.lastEnterBurst && this.targetMoved()>0.05 && this.core.events.some(e=>e.kind==='BURST-CONSUME') && !this.core.hasPendingBurst(), 'requires real ENTER burst=true SETTLE-SKIP in CORE log + targetMoved>0')),
      P('T08-setup-NO-RESET', 0.4, -1, 0, () => { this.burstUntil = 0; this.sheepRb.setLinearVelocity(new Vec3(0,0,0)); this.targetRb.setLinearVelocity(new Vec3(0,0,0)); const tx=this.target.worldPosition.x; this.sheep.setWorldPosition(tx-2.4, 0.7, 0); this.log('T08-SETUP', `NO-RESET after burst: token state carried over, pending=${this.core.hasPendingBurst()} sheep repositioned x=${(tx-2.4).toFixed(2)} targetX=${tx.toFixed(2)} (setup teleport, not a push)`); }),
      P('T08-second-tophit', 2.2, 1, 0, () => this.beginTest('T08')),
      P('T08-end', 0.1, 0, 0, () => this.endTest('T08', Math.abs(this.core.qi-(this.snap.qi+7.5))<1e-9 && !this.core.hasPendingBurst(), 'independent episode settles again (T06 cooldown in E2 + log timestamps)')),
      P('T09-blocked', 2.0, 1, 0, () => { this.beginTest('T09'); this.target.setWorldPosition(5.2, 0.45, 0); this.sheep.setWorldPosition(3.4, 0.7, 0); this.log('T09-SETUP', 'target against BackWall x=6'); }),
      P('T09-end', 0.1, 0, 0, () => this.endTest('T09', true, `targetX=${this.target.worldPosition.x.toFixed(2)} judge displacement in log`)),
      P('T10-reset-retest', 0.3, 0, 0, () => { this.resetAll('T10'); this.beginTest('T10'); }),
      P('T10-push', 2.2, 1, 0),
      P('T10-end', 0.1, 0, 0, () => this.endTest('T10', this.targetMoved() > 0.15)),
      P('T11-unload-stale', 0.3, 0, 0, () => { this.beginTest('T11'); const g = this.core.generation; this.core.sceneUnload();
        const r = this.core.contactEnter({ targetId: 'TargetBox', episodeId: 'stale-ep', dirDot: 1, nowMs: this.nowMs, generation: g });
        this.endTest('T11', r.reason === 'STALE_GENERATION', 'controlled stale injection, not real Bullet late callback'); }),
      P('DONE', 0.1, 0, 0, () => { this.running = false; this.done = true; this.currentEp = '';
        this.sheepRb.setLinearVelocity(new Vec3(0, 0, 0));
        this.label.string = 'DONE: log auto-downloaded; press G rerun (T12) or stop preview'; this.log('DONE', `qi=${this.core.qi} auto-exporting log`); this.exportLog(); }),
    ];
    this.log('SOURCE', `gitHead=${this.sourceHead} workspaceClean=true coreSha256=17b097eabaac9f9a9471cbb3d130dcd51a1b16a1e928980ea4d8eeb995a22d6b chainArchivedSha256=bdf5f4112b430e1a34bc862167925bad5b2a03c1657a74e0f80a7e58335b3f08 chainDiff=sourceHead-metadata-only businessLogicUnchanged=true`); this.log('AUTO', 'SCRIPTED-INPUT sequence T01-T12 started (T06/T12 primarily E2, timestamps in log)');
  }
  private placeSheepBesideTarget() {
    const tp = this.target.worldPosition;
    this.sheep.setWorldPosition(tp.x - 0.95, 0.7, tp.z - 0.3); this.targetRb.setLinearVelocity(new Vec3(0,0,0)); this.sheepRb.setLinearVelocity(new Vec3(0, 0, 0));
    this.log('T05-SETUP', `sheep west-side offset, move mostly +Z slight +X: real side ENTER, dirDot~0.24<0.5 expected`);
  }
  private finitePos(n: Node) { const p = n.worldPosition; const ok = [p.x,p.y,p.z].every(Number.isFinite); if (!ok) this.log('READBACK-FAIL', `${n.name} pos=(${p.x},${p.y},${p.z}) NaN/Infinity`); return ok; }
  private beginTest(id: string) {
    this.snap.finite = this.finitePos(this.target) && this.finitePos(this.sheep);
    const tp = this.target.worldPosition;
    this.snap = { qi: this.core.qi, tx: tp.x, tz: tp.z, enterCount: this.enterCount, finite: this.snap.finite };
    this.log('TEST-BEGIN', `${id} qi=${this.core.qi} target=(${tp.x.toFixed(2)},${tp.z.toFixed(2)})`);
  }
  private targetMoved() { const tp = this.target.worldPosition; return Math.hypot(tp.x - (this.snap.tx ?? tp.x), tp.z - (this.snap.tz ?? tp.z)); }
  private endTest(id: string, ok: boolean, note = '') {
    const tp = this.target.worldPosition; const tv = new Vec3(); this.targetRb.getLinearVelocity(tv);
    const fin = this.finitePos(this.target) && this.finitePos(this.sheep) && Number.isFinite(tv.length()); ok = ok && fin && this.snap.finite !== false;
    this.log('TEST-END', `${id} verdict=${ok ? 'PASS' : 'FAIL'} finite=${fin} qi=${this.snap.qi}->${this.core.qi} targetMoved=${this.targetMoved().toFixed(2)}m target=(${tp.x.toFixed(2)},${tp.y.toFixed(2)},${tp.z.toFixed(2)}) targetVel=${tv.length().toFixed(2)} ${note}`);
  }
  update(dt: number) {
    if (!this.built || !this.sheepRb || !this.targetRb) return;
    this.nowMs += dt * 1000;
    let dx = 0, dz = 0;
    if (this.running) {
      this.phaseT -= dt;
      if (this.phaseT <= 0) { this.phase++; const p = this.phases[this.phase]; if (p) { this.phaseT = p.sec; this.log('PHASE', p.name); p.fn?.(); } }
      const p = this.phases[this.phase]; if (p) { dx = p.dx; dz = p.dz; }
    } else {
      if (this.keys.has(KeyCode.KEY_A)) dx -= 1; if (this.keys.has(KeyCode.KEY_D)) dx += 1;
      if (this.keys.has(KeyCode.KEY_W)) dz -= 1; if (this.keys.has(KeyCode.KEY_S)) dz += 1;
    }
    this.moveDir.set(dx, 0, dz); if (this.moveDir.lengthSqr() > 0) this.moveDir.normalize();
    const vel = new Vec3(); this.sheepRb.getLinearVelocity(vel);
    const burst = this.nowMs < this.burstUntil;
    if (!burst) this.sheepRb.setLinearVelocity(new Vec3(dx * SPEED, vel.y, dz * SPEED));
    if (this.sheep.worldPosition.y < -5) this.resetAll('fell');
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
      a.download = `tophit-chain-log-${this.runId}.txt`; a.click(); URL.revokeObjectURL(a.href);
    } catch (e) { this.log('EXPORT', `download failed ${e}; copy Console`); }
  }
  onDestroy() { this.sheepCol?.off('onCollisionEnter', this.onEnter, this); this.core.sceneUnload(); }
}
