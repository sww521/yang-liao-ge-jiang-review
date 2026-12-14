// C11/C12 minimal probe for scheme C' (collision separation + script push).
// ONLY C11 (group/mask four pairs) and C12 (adopted BoxEntity + BoxSense
// Trigger child-node structure; same-node dual Collider was measured FAIL
// 2026-12-14 and is eliminated, not retried). No C01-C10/C13-C18, no Motor.
// Attach this ONE component to an empty node in a new empty scene; everything
// is built at runtime (no hand-written .scene/.meta). Manual fixed step same
// skeleton as the verified A-E package: pre-step -> syncSceneToPhysics ->
// step(FIXED,FIXED,1) -> emitEvents -> post-step. UNVERIFIED until a real
// Windows Creator 3.8.6 + Bullet run; Node results never flip verdicts.
//
// Group plan (probe only, not final group table):
//   GROUND=1<<0, SHEEP=1<<1, BOX=1<<2, SENSE=1<<3
// Intended masks: ground:SHEEP|BOX  sheep:GROUND|SENSE (NOT box entity)
//   box:GROUND|BOX (NOT sheep)  sense(trigger child):SHEEP
// Detection rule (official): (GroupA & MaskB) && (GroupB & MaskA).
// Creator 3.8.6 removed the old collision-matrix APIs (measured undefined
// 2026-12-14); verdicts use only supported Group/Mask read-backs plus real
// collision/Trigger events. Previous round C11 BLOCKED stays historical:
// this revision must be re-run for a new verdict, never rewritten to PASS.
import { _decorator, Component, Node, Vec3, RigidBody, BoxCollider,
  CapsuleCollider, PhysicsSystem, ERigidBodyType, Label, Canvas, Camera,
  DirectionalLight, MeshRenderer, utils, Material, Color } from 'cc';
import { DiagLog } from './DiagLog';
const { ccclass } = _decorator;
const FIXED = 1 / 60; const MAX_SUB = 4;
const G = { GROUND: 1 << 0, SHEEP: 1 << 1, BOX: 1 << 2, SENSE: 1 << 3 };
interface Rec { node: Node; rb: RigidBody | null; col: any; id: string }

@ccclass('CollisionProbeScene')
export class CollisionProbeScene extends Component {
  private diag = new DiagLog();
  private simStep = 0; private phase = 'boot'; private phaseStep = 0;
  private accumulator = 0; private manualOk = false; private eventSeq = 0;
  private label: Label | null = null;
  private sheep!: Rec; private ground!: Rec;
  private box!: Rec; private sense!: Rec;          // C11 child-node structure
  private c12Box!: Rec; private c12Sense!: Rec; // C12 entity + trigger child
  private counts: Record<string, number> = {};
  // C12 ground-contact evidence (c12 box is built at t=0, so its FIRST
  // ground enter happens during C11; requiring a second enter in C12 is a
  // verdict defect measured 2026-12-14 rerun: C11 PASS, C12 FAIL with
  // box-groundEnter(C12)=0 while resting at y=0.400). Distinguish:
  // first-enter (C11) / sustained contact (stay, no exit) / new enter
  // after phase switch (informational only, NOT required) / resting-height
  // samples across all C12 steps (unconstrained box would fall under gravity).
  private c12GroundFirstEnterStep = -1;
  private c12YMin = Infinity; private c12YMax = -Infinity; private c12YSamples = 0;
  private boxStartX = 0; private c12StartX = 0;
  private c11: any = {}; private c12: any = {};
  // C11 parent-box controlled-displacement sync probe (within same 300 steps)
  private syncProbe: any = { done: false, moveStep: -1, trigAfterMove: 0,
    sheepXAtTrigAfterMove: NaN };

  onLoad() {
    const ps: any = PhysicsSystem.instance;
    this.manualOk = !!ps && typeof ps.step === 'function' &&
      typeof ps.syncSceneToPhysics === 'function' && typeof ps.emitEvents === 'function';
    this.diag.log('ENV', `PhysicsSystem exists=${!!ps} ` +
      `resetConfiguration=${typeof ps?.resetConfiguration} ` +
      `step=${typeof ps?.step} sync=${typeof ps?.syncSceneToPhysics} emit=${typeof ps?.emitEvents} manualOk=${this.manualOk}`);
    this.diag.log('ENV', 'Backend must be Bullet (Project Settings > Feature Cropping > Physics); builtin run is INVALID.');
    if (ps) {
      ps.fixedTimeStep = FIXED; ps.maxSubSteps = MAX_SUB; ps.autoSimulation = false;
      if (typeof ps.resetAccumulator === 'function') ps.resetAccumulator(0);
    }
    this.buildWorld();
    this.readBackAll('after-build');
    if (!this.manualOk) { this.diag.log('ENV', 'BLOCKED manual step APIs missing; all UNVERIFIED'); this.finish(); return; }
    this.setPhase('C11');
  }

  private mat(r: number, g: number, b: number): Material {
    const m = new Material(); m.initialize({ effectName: 'builtin-standard' });
    m.setProperty('mainColor', new Color(r, g, b, 255)); return m;
  }
  private meshFrom(geo: any): any {
    const u: any = utils as any; const fn = u?.MeshUtils?.createMesh ?? u?.createMesh;
    if (typeof fn !== 'function') { this.diag.log('ENV', 'BLOCKED mesh API missing'); return null; }
    return fn.call(u?.MeshUtils ?? u, geo);
  }
  private boxMesh(sx: number, sy: number, sz: number): any {
    const x = sx/2, y = sy/2, z = sz/2;
    const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
    const faces: [number[][], number[]][] = [
      [[[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]],[0,0,1]],
      [[[x,-y,-z],[-x,-y,-z],[-x,y,-z],[x,y,-z]],[0,0,-1]],
      [[[x,-y,z],[x,-y,-z],[x,y,-z],[x,y,z]],[1,0,0]],
      [[[-x,-y,-z],[-x,-y,z],[-x,y,z],[-x,y,-z]],[-1,0,0]],
      [[[-x,y,z],[x,y,z],[x,y,-z],[-x,y,-z]],[0,1,0]],
      [[[-x,-y,-z],[x,-y,-z],[x,-y,z],[-x,-y,z]],[0,-1,0]]];
    faces.forEach(([verts, n], f) => {
      verts.forEach(v => { pos.push(v[0],v[1],v[2]); nor.push(n[0],n[1],n[2]); });
      uv.push(0,0,1,0,1,1,0,1); const b = f*4; idx.push(b,b+1,b+2,b,b+2,b+3);
    });
    return this.meshFrom({ positions: pos, normals: nor, uvs: uv, indices: idx,
      minPos: {x:-x,y:-y,z:-z}, maxPos: {x,y,z} });
  }
  private capsuleMesh(radius: number, cylH: number): any {
    const seg = 16, rings = 8;
    const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
    const prof: [number,number,number,number][] = [];
    for (let i = 0; i <= rings; i++) { const a = -Math.PI/2 + Math.PI*i/rings;
      prof.push([radius*Math.cos(a), -cylH/2 + radius*Math.sin(a), Math.cos(a), Math.sin(a)]); }
    for (let i = 1; i <= rings; i++) { const a = Math.PI*i/rings;
      prof.push([radius*Math.sin(a), cylH/2 + radius*Math.cos(a), Math.sin(a), Math.cos(a)]); }
    prof.forEach(([r,y,nr,ny], j) => {
      for (let i = 0; i <= seg; i++) { const t = 2*Math.PI*i/seg, c = Math.cos(t), sn = Math.sin(t);
        pos.push(r*c,y,r*sn); nor.push(nr*c,ny,nr*sn); uv.push(i/seg, j/(prof.length-1)); }
    });
    for (let j = 0; j < prof.length-1; j++) for (let i = 0; i < seg; i++) {
      const a = j*(seg+1)+i, b = a+seg+1; idx.push(a,b,a+1,b,b+1,a+1);
    }
    const h = cylH/2 + radius;
    return this.meshFrom({ positions: pos, normals: nor, uvs: uv, indices: idx,
      minPos: {x:-radius,y:-h,z:-radius}, maxPos: {x:radius,y:h,z:radius} });
  }

  private setGM(col: any, group: number, mask: number, id: string) {
    const before = `group=${col.getGroup?.()} mask=${col.getMask?.()}`;
    try { col.setGroup(group); } catch (e) { this.diag.log('GM', `${id} setGroup threw ${e}`); }
    try { col.setMask(mask); } catch (e) { this.diag.log('GM', `${id} setMask threw ${e}`); }
    this.diag.log('GM', `${id} before(${before}) intended(group=${group} mask=${mask}) ` +
      `readBack(group=${col.getGroup?.()} mask=${col.getMask?.()}) ` +
      `match=${col.getGroup?.() === group && col.getMask?.() === mask}`);
  }
  private watch(col: any, id: string) {
    const kinds: [string, string][] = [
      ['onCollisionEnter','collision-enter'],['onCollisionStay','collision-stay'],
      ['onCollisionExit','collision-exit'],['onTriggerEnter','trigger-enter'],
      ['onTriggerStay','trigger-stay'],['onTriggerExit','trigger-exit']];
    kinds.forEach(([ev, kind]) => col.on(ev, (e: any) => this.onEvent(kind, id, e), this));
  }
  private onEvent(kind: string, id: string, e: any) {
    const other = e?.otherCollider?.node?.name ?? '?';
    const key = `${this.phase}|${kind}|${id}<->${other}`;
    if (this.phase === 'C11' && kind === 'trigger-enter' && this.syncProbe.done &&
        ((id === 'sheep' && other === 'box-sense') || (id === 'box-sense' && other === 'sheep'))) {
      this.syncProbe.trigAfterMove++;
      if (!isFinite(this.syncProbe.sheepXAtTrigAfterMove))
        this.syncProbe.sheepXAtTrigAfterMove = this.sheep.node.worldPosition.x;
    }
    if (kind === 'collision-enter' && this.c12GroundFirstEnterStep < 0 &&
        ((id === 'c12-box-entity' && other === 'ground') ||
         (id === 'ground' && other === 'c12-box-entity')))
      this.c12GroundFirstEnterStep = this.simStep;
    this.counts[key] = (this.counts[key] ?? 0) + 1;
    if (!kind.endsWith('stay') || this.counts[key] <= 2)
      this.diag.log('EVENT', `seq=${++this.eventSeq} simStep=${this.simStep} phase=${this.phase} ` +
        `${kind} ${id}(nodeId=${e?.selfCollider?.node?.uuid ?? '?'})<->${other}` +
        `(nodeId=${e?.otherCollider?.node?.uuid ?? '?'}) count=${this.counts[key]}`);
    else this.eventSeq++;
  }
  private count(phase: string, kind: string, a: string, b: string): number {
    return (this.counts[`${phase}|${kind}|${a}<->${b}`] ?? 0) +
           (this.counts[`${phase}|${kind}|${b}<->${a}`] ?? 0);
  }
  private makeBox(id: string, parent: Node, pos: Vec3, size: Vec3,
      color: [number,number,number], type: ERigidBodyType | null,
      group: number, mask: number, isTrigger = false, mass = 2): Rec {
    const n = new Node(id); n.setPosition(pos); parent.addChild(n);
    if (!isTrigger) {
      const mr = n.addComponent(MeshRenderer);
      mr.mesh = this.boxMesh(size.x, size.y, size.z); mr.setMaterial(this.mat(...color), 0);
    }
    const col = n.addComponent(BoxCollider);
    col.size = new Vec3(size.x, size.y, size.z); // setter, never size.set()
    col.isTrigger = isTrigger;
    let rb: RigidBody | null = null;
    if (type !== null) {
      rb = n.addComponent(RigidBody); rb.type = type; rb.mass = mass;
      rb.useGravity = type === ERigidBodyType.DYNAMIC;
    }
    this.setGM(col, group, mask, id);
    this.watch(col, id);
    this.diag.log('BUILD', `${id} nodeId=${n.uuid} pos=(${pos.x},${pos.y},${pos.z}) ` +
      `size=(${size.x},${size.y},${size.z}) isTrigger=${isTrigger} ` +
      `rigidBody=${type === null ? 'none' : ERigidBodyType[type]} parent=${parent.name}`);
    return { node: n, rb, col, id };
  }
  private buildWorld() {
    const cam = new Node('Camera'); cam.setPosition(0, 8, 12);
    cam.lookAt(new Vec3(0, 0.5, 0)); this.node.addChild(cam); cam.addComponent(Camera);
    const light = new Node('Light'); light.setRotationFromEuler(-50, -30, 0);
    this.node.addChild(light); light.addComponent(DirectionalLight);
    this.ground = this.makeBox('ground', this.node, new Vec3(0,-0.5,0),
      new Vec3(30,1,12), [90,160,90], ERigidBodyType.STATIC, G.GROUND, G.SHEEP|G.BOX);
    // sheep capsule Dynamic
    const sn = new Node('sheep'); sn.setPosition(-3, 1.0, 2); this.node.addChild(sn);
    const mr = sn.addComponent(MeshRenderer);
    mr.mesh = this.capsuleMesh(0.35, 0.6); mr.setMaterial(this.mat(255,240,220), 0);
    const cap = sn.addComponent(CapsuleCollider); cap.radius = 0.35; cap.cylinderHeight = 0.6;
    const srb = sn.addComponent(RigidBody); srb.type = ERigidBodyType.DYNAMIC;
    srb.mass = 5; srb.useGravity = true; srb.angularDamping = 0.9;
    this.setGM(cap, G.SHEEP, G.GROUND|G.SENSE, 'sheep');
    this.watch(cap, 'sheep');
    this.sheep = { node: sn, rb: srb, col: cap, id: 'sheep' };
    this.diag.log('BUILD', `sheep nodeId=${sn.uuid} capsule r=0.35 cylH=0.6 rigidBody=DYNAMIC`);
    // C11: box entity (Dynamic) + sense trigger CHILD node (no RigidBody)
    this.box = this.makeBox('box-entity', this.node, new Vec3(0,0.45,2),
      new Vec3(0.8,0.8,0.8), [200,150,80], ERigidBodyType.DYNAMIC, G.BOX, G.GROUND|G.BOX);
    this.sense = this.makeBox('box-sense', this.box.node, new Vec3(0,0,0),
      new Vec3(1.4,1.4,1.4), [255,255,0], null, G.SENSE, G.SHEEP, true);
    // C12: adopted structure, lane z=-2: BoxEntity node (Dynamic) +
    // BoxSense Trigger CHILD node (no RigidBody), mirroring C11.
    this.c12Box = this.makeBox('c12-box-entity', this.node, new Vec3(0,0.45,-2),
      new Vec3(0.8,0.8,0.8), [160,110,60], ERigidBodyType.DYNAMIC, G.BOX, G.GROUND|G.BOX);
    this.c12Sense = this.makeBox('c12-box-sense', this.c12Box.node, new Vec3(0,0,0),
      new Vec3(1.4,1.4,1.4), [255,255,0], null, G.SENSE, G.SHEEP, true);
    const canvas = new Node('Canvas'); this.node.addChild(canvas); canvas.addComponent(Canvas);
    const ln = new Node('StatusLabel'); canvas.addChild(ln); ln.setPosition(-520, 320, 0);
    this.label = ln.addComponent(Label); this.label.fontSize = 20;
    this.label.string = 'C11/C12 probe: UNVERIFIED (running...)';
  }
  private readBackAll(when: string) {
    const rows: [string, any][] = [['ground',this.ground.col],['sheep',this.sheep.col],
      ['box-entity',this.box.col],['box-sense(child)',this.sense.col],
      ['c12-box-entity',this.c12Box.col],['c12-box-sense(child)',this.c12Sense.col]];
    rows.forEach(([id, col]) => this.diag.log('GM-READBACK',
      `${when} ${id} group=${col?.getGroup?.()} mask=${col?.getMask?.()} isTrigger=${col?.isTrigger}`));
  }

  private rbDesc(col: any): string {
    const rb = col?.attachedRigidBody;
    if (!rb) return 'attachedRigidBody=null';
    return `attachedRigidBody(node=${rb.node?.name} nodeId=${rb.node?.uuid} ` +
      `type=${ERigidBodyType[rb.type] ?? rb.type} isParentBox=${rb === this.box?.rb})`;
  }
  private fmtV(v: Vec3): string { return `(${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)})`; }
  // Controlled displacement: at C11 step 30 (sheep still ~2m away, no trigger
  // yet) move parent Dynamic box +1.0m in x via node position + physics sync
  // in the normal pre-step sequence; velocity zeroed so displacement is the
  // controlled amount only. Child node transform following is NOT sufficient
  // evidence: verdict also requires a trigger-enter at the NEW location
  // (sheep x at first post-move trigger distinguishes new vs stale shape).
  private controlledBoxMove() {
    const bp0 = this.box.node.worldPosition.clone();
    const cp0 = this.sense.node.worldPosition.clone();
    const trigBefore = this.count('C11','trigger-enter','sheep','box-sense');
    this.diag.log('SYNC-PROBE', `before simStep=${this.simStep} phaseStep=${this.phaseStep} ` +
      `parent=${this.box.node.name}(nodeId=${this.box.node.uuid}) parentWorld=${this.fmtV(bp0)} ` +
      `child=${this.sense.node.name}(nodeId=${this.sense.node.uuid}) childWorld=${this.fmtV(cp0)} ` +
      `senseCollider ${this.rbDesc(this.sense.col)} boxCollider ${this.rbDesc(this.box.col)} ` +
      `triggerEnterBeforeMove=${trigBefore}`);
    this.box.node.setPosition(bp0.x + 1.0, bp0.y, bp0.z);
    this.box.rb!.setLinearVelocity(new Vec3(0,0,0));
    this.box.rb!.setAngularVelocity(new Vec3(0,0,0));
    const bp1 = this.box.node.worldPosition.clone();
    const cp1 = this.sense.node.worldPosition.clone();
    this.syncProbe = { done: true, moveStep: this.simStep, trigAfterMove: 0,
      sheepXAtTrigAfterMove: NaN, parentBefore: bp0, childBefore: cp0,
      parentAfter: bp1, childAfter: cp1, trigBefore,
      parentDeltaX: bp1.x - bp0.x, childDeltaX: cp1.x - cp0.x,
      syncDeviation: Math.hypot((cp1.x-cp0.x)-(bp1.x-bp0.x),
        (cp1.y-cp0.y)-(bp1.y-bp0.y), (cp1.z-cp0.z)-(bp1.z-bp0.z)),
      childParentOffsetAfter: Math.hypot(cp1.x-bp1.x, cp1.y-bp1.y, cp1.z-bp1.z) };
    this.diag.log('SYNC-PROBE', `after controlled +1.0x simStep=${this.simStep} ` +
      `parentWorld=${this.fmtV(bp1)} childWorld=${this.fmtV(cp1)} ` +
      `parentDeltaX=${this.syncProbe.parentDeltaX.toFixed(4)} childDeltaX=${this.syncProbe.childDeltaX.toFixed(4)} ` +
      `syncDeviation=${this.syncProbe.syncDeviation.toFixed(4)} ` +
      `childParentOffset=${this.syncProbe.childParentOffsetAfter.toFixed(4)} ` +
      `senseCollider ${this.rbDesc(this.sense.col)}`);
  }
  private teleportSheep(p: Vec3) {
    this.sheep.node.setPosition(p);
    this.sheep.rb!.setLinearVelocity(new Vec3(0,0,0));
    this.sheep.rb!.setAngularVelocity(new Vec3(0,0,0));
    const ps: any = PhysicsSystem.instance;
    ps?.syncSceneToPhysics?.();
    this.diag.log('TELEPORT', `fixture reset sheep to (${p.x},${p.y},${p.z})`);
  }
  private setPhase(p: string) {
    this.phase = p; this.phaseStep = 0;
    this.diag.log('PHASE', `enter ${p} at simStep=${this.simStep}`);
    if (p === 'C11') { this.boxStartX = this.box.node.worldPosition.x; this.teleportSheep(new Vec3(-3,1.0,2)); }
    if (p === 'C12') { this.c12StartX = this.c12Box.node.worldPosition.x; this.teleportSheep(new Vec3(-3,1.0,-2)); }
  }
  update(dt: number) {
    if (!this.manualOk || this.phase === 'done' || this.phase === 'boot') return;
    this.accumulator += Math.min(dt, 0.25);
    let sub = 0;
    while (this.accumulator >= FIXED && sub < MAX_SUB) {
      this.runSimStep(); this.accumulator -= FIXED; sub++;
      if (this.phase === 'done') break;
    }
    if (this.accumulator >= FIXED) this.accumulator = 0; // probe only, logged in DONE steps
  }
  private runSimStep() {
    const ps: any = PhysicsSystem.instance;
    // pre-step: drive sheep +x at 2 m/s (preserve vy), no Motor clamp (not in scope)
    if (this.phase === 'C11' && this.phaseStep === 30 && !this.syncProbe.done)
      this.controlledBoxMove();
    if (this.phase === 'C11' || this.phase === 'C12') {
      const v = new Vec3(); this.sheep.rb!.getLinearVelocity(v);
      this.sheep.rb!.setLinearVelocity(new Vec3(2, v.y, 0));
      this.sheep.rb!.setAngularVelocity(new Vec3(0,0,0));
    }
    ps.syncSceneToPhysics(); ps.step(FIXED, FIXED, 1); ps.emitEvents();
    this.simStep++; this.phaseStep++;
    if (this.phase === 'C12') { // resting-height sample every C12 step
      const y = this.c12Box.node.worldPosition.y;
      if (y < this.c12YMin) this.c12YMin = y;
      if (y > this.c12YMax) this.c12YMax = y;
      this.c12YSamples++;
    }
    if (this.phaseStep % 60 === 0) {
      const sp = this.sheep.node.worldPosition, bp = this.box.node.worldPosition;
      const sep = this.sense.node.worldPosition;
      this.diag.log('STATE', `phase=${this.phase} simStep=${this.simStep} sheep=(${sp.x.toFixed(3)},${sp.y.toFixed(3)},${sp.z.toFixed(3)}) ` +
        `box=(${bp.x.toFixed(3)},${bp.y.toFixed(3)},${bp.z.toFixed(3)}) senseWorld=(${sep.x.toFixed(3)},${sep.y.toFixed(3)},${sep.z.toFixed(3)}) ` +
        `senseParentDelta=${Math.hypot(sep.x-bp.x,sep.y-bp.y,sep.z-bp.z).toFixed(4)} c12Box=(${this.c12Box.node.worldPosition.x.toFixed(3)},${this.c12Box.node.worldPosition.y.toFixed(3)},${this.c12Box.node.worldPosition.z.toFixed(3)}) c12SenseParentDelta=${Math.hypot(this.c12Sense.node.worldPosition.x-this.c12Box.node.worldPosition.x,this.c12Sense.node.worldPosition.y-this.c12Box.node.worldPosition.y,this.c12Sense.node.worldPosition.z-this.c12Box.node.worldPosition.z).toFixed(4)}`);
    }
    if (this.phase === 'C11' && this.phaseStep >= 300) { this.verdictC11(); this.setPhase('C12'); }
    else if (this.phase === 'C12' && this.phaseStep >= 300) { this.verdictC12(); this.finish(); }
  }
  private exactGM(col: any, g: number, m: number): boolean {
    return col?.getGroup?.() === g && col?.getMask?.() === m;
  }
  private gmStr(col: any): string { return `group=${col?.getGroup?.()} mask=${col?.getMask?.()}`; }
  private verdictC11() {
    const sheepBox = this.count('C11','collision-enter','sheep','box-entity');
    const sheepGround = this.count('C11','collision-enter','sheep','ground');
    const boxGround = this.count('C11','collision-enter','box-entity','ground');
    const trig = this.count('C11','trigger-enter','sheep','box-sense');
    const sheepX = this.sheep.node.worldPosition.x;
    const boxDeltaX = this.box.node.worldPosition.x - this.boxStartX; // signed: wrong-direction move must not pass
    const gmExact = this.exactGM(this.ground.col,1,6) && this.exactGM(this.sheep.col,2,9) &&
      this.exactGM(this.box.col,4,5) && this.exactGM(this.sense.col,8,2);
    // Box displacement includes controlled +1.0m; signed deviation required:
    // Math.abs(boxDeltaX - 1.0) < 0.05 (a -1.0m move gives 2.0, FAIL).
    const boxDispDeviation = Math.abs(boxDeltaX - 1.0);
    const sp = this.syncProbe;
    const bpEnd = this.box.node.worldPosition, cpEnd = this.sense.node.worldPosition;
    const endOffset = Math.hypot(cpEnd.x-bpEnd.x, cpEnd.y-bpEnd.y, cpEnd.z-bpEnd.z);
    const syncOk = sp.done && sp.trigBefore === 0 &&
      Math.abs(sp.parentDeltaX - 1.0) <= 0.05 && Math.abs(sp.childDeltaX - 1.0) <= 0.05 &&
      sp.syncDeviation <= 0.02 && sp.childParentOffsetAfter <= 0.02 && endOffset <= 0.02 &&
      sp.trigAfterMove >= 1 && sp.sheepXAtTrigAfterMove > -0.5;
    const physical = sheepBox === 0 && sheepGround >= 1 && boxGround >= 1 && trig >= 1 &&
      sheepX > 0.8 && boxDispDeviation < 0.05 && syncOk;
    this.c11 = { sheepBox, sheepGround, boxGround, trig, sheepX, boxDeltaX, boxDispDeviation, syncOk, gmExact };
    // Strict: PASS requires exact supported Group/Mask read-backs AND all
    // physical phenomena (incl. parent-child sync). No removed-API gate.
    const verdict = gmExact && physical ? 'PASS' : 'FAIL';
    this.diag.setVerdict('C11-group-mask', verdict,
      `gmExact=${gmExact} ` +
      `ground(${this.gmStr(this.ground.col)} expect 1/6) sheep(${this.gmStr(this.sheep.col)} expect 2/9) ` +
      `box-entity(${this.gmStr(this.box.col)} expect 4/5) box-sense(${this.gmStr(this.sense.col)} expect 8/2) ` +
      `sheep-boxEntityEnter=${sheepBox}(expect0) sheep-groundEnter=${sheepGround}(expect>=1) ` +
      `box-groundEnter=${boxGround}(expect>=1) sheep-senseTriggerEnter=${trig}(expect>=1) ` +
      `sheepEndX=${sheepX.toFixed(3)}(expect>0.8 pass-through) boxDeltaX=${boxDeltaX.toFixed(4)}(signed, expect~+1.0) ` +
      `boxDispDeviationFromControlled1.0=${boxDispDeviation.toFixed(4)}(=|boxDeltaX-1.0| expect<0.05 no entity push) ` +
      `syncOk=${syncOk} syncProbe(done=${sp.done} moveStep=${sp.moveStep} trigBeforeMove=${sp.trigBefore}(expect0) ` +
      `parentDeltaX=${sp.parentDeltaX?.toFixed(4)} childDeltaX=${sp.childDeltaX?.toFixed(4)} ` +
      `syncDeviation=${sp.syncDeviation?.toFixed(4)}(expect<=0.02) offsetAfter=${sp.childParentOffsetAfter?.toFixed(4)} endOffset=${endOffset.toFixed(4)}(expect<=0.02) ` +
      `trigAfterMove=${sp.trigAfterMove}(expect>=1) sheepXAtTrigAfterMove=${sp.sheepXAtTrigAfterMove?.toFixed(3)}(expect>-0.5 new-location shape) ` +
      `parentId=${this.box.node.uuid} childId=${this.sense.node.uuid} senseCollider ${this.rbDesc(this.sense.col)})`);
    this.readBackAll('after-C11');
  }
  private verdictC12() {
    // Adopted structure only: entity node + Trigger child node. Same-node
    // dual Collider is eliminated (measured shared group/mask, FAIL).
    const gmExact = this.exactGM(this.c12Box.col,4,5) && this.exactGM(this.c12Sense.col,8,2);
    const sheepBox = this.count('C12','collision-enter','sheep','c12-box-entity');
    // Ground contact, three distinct things (counts are bidirectional
    // callbacks, so one contact typically counts 2):
    // 1) FIRST enter: c12 box exists from t=0, first ground enter is in C11.
    // 2) SUSTAINED contact: stay events (C11 and/or C12; a sleeping resting
    //    body may stop emitting stay, so stay alone is not the proof) and
    //    ZERO ground exit across C11+C12 (exit would mean contact was lost).
    // 3) NEW enter after phase switch: recorded only, NOT required -- a box
    //    already resting on the ground must not need a second enter.
    // Plus position proof: every C12 step sampled, box centre must stay at
    // resting contact height y=0.400 (ground top y=0 + box half 0.4) within
    // 0.02 for all 300 steps; without ground constraint gravity would drop
    // it far below. End vertical velocity must also be ~0.
    const firstEnterC11 = this.count('C11','collision-enter','c12-box-entity','ground');
    const newEnterC12 = this.count('C12','collision-enter','c12-box-entity','ground');
    const stayC11 = this.count('C11','collision-stay','c12-box-entity','ground');
    const stayC12 = this.count('C12','collision-stay','c12-box-entity','ground');
    const exitTotal = this.count('C11','collision-exit','c12-box-entity','ground') +
      this.count('C12','collision-exit','c12-box-entity','ground');
    const vel = new Vec3(); this.c12Box.rb?.getLinearVelocity(vel);
    const restYOk = this.c12YSamples >= 300 &&
      Math.abs(this.c12YMin - 0.4) <= 0.02 && Math.abs(this.c12YMax - 0.4) <= 0.02;
    const groundContactOk = firstEnterC11 >= 1 && this.c12GroundFirstEnterStep >= 0 &&
      (stayC11 + stayC12) >= 1 && exitTotal === 0 && restYOk && Math.abs(vel.y) <= 0.1;
    const trig = this.count('C12','trigger-enter','sheep','c12-box-sense');
    const sheepX = this.sheep.node.worldPosition.x;
    const boxDisp = Math.abs(this.c12Box.node.worldPosition.x - this.c12StartX);
    const bp = this.c12Box.node.worldPosition, cp = this.c12Sense.node.worldPosition;
    const endOffset = Math.hypot(cp.x-bp.x, cp.y-bp.y, cp.z-bp.z);
    const passed = gmExact && sheepBox === 0 && groundContactOk && trig >= 1 &&
      sheepX > 0.8 && boxDisp < 0.05 && endOffset <= 0.02;
    this.c12 = { gmExact, sheepBox, firstEnterC11, newEnterC12, stayC11, stayC12,
      exitTotal, groundContactOk, trig, sheepX, boxDisp, endOffset };
    this.diag.setVerdict('C12-child-structure', passed ? 'PASS' : 'FAIL',
      `structure=BoxEntity+BoxSenseChild gmExact=${gmExact} ` +
      `entity(${this.gmStr(this.c12Box.col)} expect 4/5) senseChild(${this.gmStr(this.c12Sense.col)} expect 8/2) ` +
      `sheep-entityEnter=${sheepBox}(expect0) ` +
      `groundContactOk=${groundContactOk}(firstEnterC11=${firstEnterC11}(expect>=1) firstEnterStep=${this.c12GroundFirstEnterStep} ` +
      `stayC11=${stayC11} stayC12=${stayC12}(expect sum>=1) exitC11+C12=${exitTotal}(expect0) ` +
      `newEnterC12=${newEnterC12}(informational,notRequired) ` +
      `restY samples=${this.c12YSamples}(expect>=300) yMin=${this.c12YMin.toFixed(4)} yMax=${this.c12YMax.toFixed(4)}(expect 0.400+-0.02) endVy=${vel.y.toFixed(4)}(expect|vy|<=0.1)) ` +
      `triggerEnter=${trig}(expect>=1) sheepEndX=${sheepX.toFixed(3)}(expect>0.8) ` +
      `boxDispX=${boxDisp.toFixed(4)}(expect<0.05) endChildParentOffset=${endOffset.toFixed(4)}(expect<=0.02) ` +
      `parentId=${this.c12Box.node.uuid} childId=${this.c12Sense.node.uuid} ` +
      `senseCollider ${this.rbDesc(this.c12Sense.col)} entityCollider ${this.rbDesc(this.c12Box.col)}`);
    this.readBackAll('after-C12');
  }
  private finish() {
    this.phase = 'done';
    this.diag.log('DONE', `${this.diag.summary()} simSteps=${this.simStep} events=${this.eventSeq}`);
    console.log(this.diag.exportText());
    if (this.label) this.label.string = `C11/C12: ${this.diag.summary()}\nCopy console log + screenshot for review.`;
  }
}
