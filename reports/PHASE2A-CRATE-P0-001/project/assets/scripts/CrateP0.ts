// YLJ-PHASE2A-CRATE-P0-001 isolated Creator E3 fixture (phase 2A).
// Real Bullet: Dynamic crate, Static stakes/walls, trigger P0 plate, door
// visual+collider sync, frozen latch rule via CrateP0Core, normal tophit
// via UNCHANGED TopHitCore copy (sha256 17b097ea...). Scripted input is
// labeled SCRIPTED-INPUT (TEST-ONLY, not formal joystick evidence).
// STANDBY on load: G runs T01-T15 auto sequence, DONE auto-downloads log,
// WASD manual, R reset, B export. All params TEST-ONLY, not production.
import { _decorator, Component, Node, Vec3, RigidBody, BoxCollider,
  CapsuleCollider, PhysicsSystem, ERigidBodyType, Label, Canvas,
  DirectionalLight, MeshRenderer, utils, Material, Color, input, Input,
  EventKeyboard, KeyCode, ICollisionEvent, ITriggerEvent, director, VERSION, PhysicsMaterial } from 'cc';
import { TopHitCore } from './TopHitCore';
import { CrateP0Core, qualifyPressure } from './CrateP0Core';
const { ccclass } = _decorator;
const GROUND = 1, SHEEP = 2, PROP = 4, PLATE = 8;
const SPEED = 4.5; // TEST-ONLY combined horizontal speed magnitude (R2.4: direction normalized before applying, see update)
const CRATE_HOME = new Vec3(-2, 0.45, 0), SHEEP_HOME = new Vec3(-4.2, 0.7, 0);
@ccclass('CrateP0')
export class CrateP0 extends Component {
  private sourceHead = 'd6f49e63c6548f3fa5fa68ef74880c3bbaa75616+PHASE2A-CRATE-P0-001-R2.5';
  private envLine = '';
  private runId = 'CRATEP0-' + new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)
    + '-' + Math.floor(Math.random() * 0xffff).toString(16).padStart(4, '0');
  private logs: string[] = []; private seq = 0; private nowMs = 0;
  private hit = new TopHitCore(undefined, e => this.log('CORE', `#${e.seq} ${e.kind} ${e.detail}`));
  private p0 = new CrateP0Core(e => this.log('P0CORE', `#${e.seq} ${e.kind} ${e.detail}`));
  private sheep!: Node; private sheepRb!: RigidBody; private sheepCol!: CapsuleCollider;
  private crate!: Node; private crateRb!: RigidBody;
  private plateVis!: Node; private door!: Node; private doorCol!: BoxCollider; private doorRb!: RigidBody;
  private plateTrigger!: Node; private plateTriggerCol!: BoxCollider;
  private supportNode!: Node; private supportCol!: BoxCollider; private supportRb!: RigidBody;
  private label!: Label; private keys = new Set<number>();
  private moveDir = new Vec3(); private epCounter = 0; private currentEp = '';
  private phase = -1; private phaseT = 0; private running = false; private done = false;
  private snap: any = {}; private built = false; private oob = false;
  private verdicts: string[] = []; private doorTargetY = 1;
  private crateCol!: BoxCollider; private supportContact = false; private qualified = false;
  private lastNormalY = 0; private sheepPlate = { enter: 0, stay: 0, exit: 0 };
  private stakeContacts = 0; private stakeStay = 0; private guideContacts = 0; private guideStay = 0; private lastContact = ''; private obstacleContacts: string[] = []; private trajT = 0; private reloadInitialClosed = false;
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
      r: number, g: number, b: number, type: ERigidBodyType, mass: number, group: number, mask: number) {
    const n = new Node(name); n.setPosition(x, y, z); this.node.addChild(n);
    const mr = n.addComponent(MeshRenderer); mr.mesh = this.boxMesh(sx, sy, sz);
    mr.setMaterial(this.mat(r, g, b), 0);
    const col = n.addComponent(BoxCollider); col.size = new Vec3(sx, sy, sz);
    const pm = new PhysicsMaterial(); pm.friction = 0.8; pm.restitution = 0; col.material = pm; // TEST-ONLY
    const rb = n.addComponent(RigidBody); rb.type = type; rb.mass = mass;
    if (type === ERigidBodyType.STATIC) rb.useGravity = false;
    (rb as any).allowSleep = false;
    this.setGM(col, group, mask);
    this.log('BUILD', `${name} type=${type} mass=${mass} pos=(${x},${y},${z}) size=(${sx},${sy},${sz}) group=${group} mask=${mask}`);
    return { n, rb, col };
  }
  onLoad() {
    const ps: any = PhysicsSystem.instance; try { if (ps) ps.enable = true; } catch (e) { this.log('ENV', `physics enable threw ${e}`); }
    this.envLine = `engineVersion=${VERSION} creatorExpected=3.8.6 physicsEnable=${ps?.enable} physicsWorld=${ps?.physicsWorld?.constructor?.name} fixedTimeStep=${ps?.fixedTimeStep} maxSubSteps=${ps?.maxSubSteps} gravity=${ps?.gravity?.y}`; this.log('ENV', this.envLine);
    this.box('Ground', 0, -0.5, 0, 34, 1, 16, 110, 190, 95, ERigidBodyType.STATIC, 0, GROUND, SHEEP | PROP);
    this.box('SouthWall', 0, 0.5, 3.4, 14, 1, 0.4, 150, 150, 160, ERigidBodyType.STATIC, 0, GROUND, SHEEP | PROP);
    this.box('NorthWall', 0, 0.5, -3.4, 14, 1, 0.4, 150, 150, 160, ERigidBodyType.STATIC, 0, GROUND, SHEEP | PROP);
    this.box('DoorWallS', 3.4, 1, 2.1, 0.4, 2, 2.6, 140, 140, 155, ERigidBodyType.STATIC, 0, GROUND, SHEEP | PROP);
    this.box('DoorWallN', 3.4, 1, -2.1, 0.4, 2, 2.6, 140, 140, 155, ERigidBodyType.STATIC, 0, GROUND, SHEEP | PROP);
    const door = this.box('Door', 3.4, 1, 0, 0.4, 2, 1.6, 190, 90, 70, ERigidBodyType.STATIC, 0, GROUND, SHEEP | PROP);
    this.door = door.n; this.doorCol = door.col; this.doorRb = door.rb;
    // R2.1 stakes: StakeB is T13 jam post (north lane); A/C moved to corners
    // out of all push lanes (R1 StakeA+Guide1 pocket wedged the crate).
    this.box('StakeA', -4.5, 0.5, -2.9, 0.35, 1, 0.35, 120, 85, 50, ERigidBodyType.STATIC, 0, GROUND, SHEEP | PROP);
    this.box('StakeB', -0.5, 0.5, -1.3, 0.35, 1, 0.35, 120, 85, 50, ERigidBodyType.STATIC, 0, GROUND, SHEEP | PROP);
    this.box('StakeC', -4.5, 0.5, 2.9, 0.35, 1, 0.35, 120, 85, 50, ERigidBodyType.STATIC, 0, GROUND, SHEEP | PROP);
    // R2.2 single continuous diagonal guide wall (R2.1 8 stepped blocks
    // wedged the crate at a step corner, stakeStay=418). One rotated box:
    // length 3.4, thickness 0.35, yaw +16.7deg so its north face line is
    // z ~= 1.43 - 0.3*(x-0.25): face recedes north as crate slides east,
    // no step corner / pocket to clamp against. Guide friction 0.2
    // TEST-ONLY 0 (was 0.8; 0.2 still self-locks via friction combine).
    const guide = this.box('GuideWall', 0.3, 0.5, 1.6, 3.4, 1, 0.35, 120, 85, 50, ERigidBodyType.STATIC, 0, GROUND, SHEEP | PROP);
    guide.n.setRotationFromEuler(0, 16.7, 0);
    const gm = new PhysicsMaterial(); gm.friction = 0; gm.restitution = 0; guide.col.material = gm; // TEST-ONLY
    this.log('BUILD', 'GuideWall yaw=16.7 friction=0 TEST-ONLY (Gemini: sqrt(0.8*0.2)=0.4>tan16.7=0.3 self-lock risk) northFace z=1.43-0.3(x-0.25)');
    // R1 P0 solid support face (top y=0.02, near-flush) + sensor trigger separated.
    // Sensor overlap NEVER triggers; only qualified support contact does.
    const sup = this.box('P0Support', 1.4, 0, 0, 1.4, 0.04, 1.4, 225, 185, 55, ERigidBodyType.STATIC, 0, GROUND, SHEEP | PROP);
    this.supportNode = sup.n; this.supportCol = sup.col; this.supportRb = sup.rb;
    sup.col.on('onCollisionEnter', this.onSupportEnter, this);
    sup.col.on('onCollisionStay', this.onSupportStay, this);
    sup.col.on('onCollisionExit', this.onSupportExit, this);
    // R2.1 gentle ramps (2.3deg) west/east so crate rolls/slides onto the
    // 2cm support top instead of hitting its vertical side wall (R1 FAIL).
    const rampW = this.box('P0RampW', 0.45, -0.01, 0, 0.51, 0.04, 1.4, 225, 185, 55, ERigidBodyType.STATIC, 0, GROUND, SHEEP | PROP);
    rampW.n.setRotationFromEuler(0, 0, 2.29);
    const rampE = this.box('P0RampE', 2.35, -0.01, 0, 0.51, 0.04, 1.4, 225, 185, 55, ERigidBodyType.STATIC, 0, GROUND, SHEEP | PROP);
    rampE.n.setRotationFromEuler(0, 0, -2.29);
    // P0 plate visual (sinks on latch) + sensor trigger volume
    this.plateVis = new Node('P0PlateVisual'); this.plateVis.setPosition(1.4, 0.03, 0); this.node.addChild(this.plateVis);
    const pmr = this.plateVis.addComponent(MeshRenderer); pmr.mesh = this.boxMesh(1.4, 0.06, 1.4);
    pmr.setMaterial(this.mat(240, 200, 60), 0);
    const plate = new Node('P0Plate'); plate.setPosition(1.4, 0.3, 0); this.node.addChild(plate);
    this.plateTrigger = plate;
    const pcol = plate.addComponent(BoxCollider); this.plateTriggerCol = pcol; pcol.size = new Vec3(1.4, 0.6, 1.4); pcol.isTrigger = true;
    this.setGM(pcol, PLATE, SHEEP | PROP);
    pcol.on('onTriggerEnter', this.onPlateEnter, this);
    pcol.on('onTriggerStay', this.onPlateStay, this);
    pcol.on('onTriggerExit', this.onPlateExit, this);
    this.log('BUILD', 'P0Plate trigger size=(1.4,0.6,1.4) pos=(1.4,0.3,0) group=8 mask=6');
    // sheep dynamic capsule
    this.sheep = new Node('Sheep'); this.sheep.setPosition(SHEEP_HOME); this.node.addChild(this.sheep);
    const vis = new Node('SheepVisual'); this.sheep.addChild(vis);
    const mr = vis.addComponent(MeshRenderer); mr.mesh = this.boxMesh(0.7, 0.7, 0.9);
    mr.setMaterial(this.mat(250, 246, 230), 0);
    this.sheepCol = this.sheep.addComponent(CapsuleCollider);
    this.sheepCol.radius = 0.35; (this.sheepCol as any).cylinderHeight = 0.6;
    this.sheepRb = this.sheep.addComponent(RigidBody);
    this.sheepRb.type = ERigidBodyType.DYNAMIC; this.sheepRb.mass = 5; // TEST-ONLY
    (this.sheepRb as any).allowSleep = false; (this.sheepRb as any).useCCD = true;
    (this.sheepRb as any).linearDamping = 0.05; this.sheepRb.angularFactor = new Vec3(0, 0, 0);
    this.setGM(this.sheepCol, SHEEP, GROUND | PROP | PLATE);
    this.sheepCol.on('onCollisionEnter', this.onEnter, this);
    this.sheepCol.on('onCollisionStay', this.onStay, this);
    this.sheepCol.on('onCollisionExit', this.onExit, this);
    // crate dynamic
    const c = this.box('Crate', CRATE_HOME.x, CRATE_HOME.y, CRATE_HOME.z, 0.9, 0.9, 0.9,
      205, 155, 85, ERigidBodyType.DYNAMIC, 2, PROP, GROUND | SHEEP | PLATE);
    this.crate = c.n; this.crateRb = c.rb; this.crateCol = c.col;
    (this.crateRb as any).linearDamping = 0.6; (this.crateRb as any).angularDamping = 0.5; // R1 TEST-ONLY natural stop
    this.crateCol.on('onCollisionEnter', this.onCrateEnter, this);
    this.crateCol.on('onCollisionStay', this.onCrateStay, this);
    this.crateCol.on('onCollisionExit', this.onCrateExit, this);
    (this.crateRb as any).useCCD = true;
    this.crateRb.angularFactor = new Vec3(0, 0, 0); // TEST-ONLY anti-tip calibration, production OPEN
    const cam = this.node.parent?.getChildByName('Main Camera');
    if (cam) { cam.setPosition(0, 10, 12); cam.setRotationFromEuler(-42, 0, 0); }
    const ln = new Node('Light'); this.node.addChild(ln); ln.setRotationFromEuler(-50, -30, 0);
    ln.addComponent(DirectionalLight);
    const canvas = new Node('Canvas'); this.node.addChild(canvas); canvas.addComponent(Canvas);
    const lnode = new Node('Status'); canvas.addChild(lnode); lnode.setPosition(-320, 300, 0);
    this.label = lnode.addComponent(Label); this.label.fontSize = 24;
    this.label.string = 'STANDBY: press G run T01-T15 (auto-download at DONE)';
    input.on(Input.EventType.KEY_DOWN, (e: EventKeyboard) => {
      this.keys.add(e.keyCode);
      if (e.keyCode === KeyCode.KEY_G && !this.running) this.startAuto();
      if (e.keyCode === KeyCode.KEY_B) this.exportLog();
      if (e.keyCode === KeyCode.KEY_R) this.resetAll('manual-R');
    });
    input.on(Input.EventType.KEY_UP, (e: EventKeyboard) => this.keys.delete(e.keyCode));
    this.built = true;
    this.log('STANDBY', 'loaded, NOT auto-running. Press G. sheep=(-4.2,0.7,0) crate=(-2,0.45,0) plate=(1.4,0) door=(3.4,0) latched=false');
    const saved = (globalThis as any).__crateP0Reload;
    if (saved) { delete (globalThis as any).__crateP0Reload;
      this.logs = saved.logs; this.seq = saved.seq; this.runId = saved.runId; this.verdicts = saved.verdicts;
      this.reloadInitialClosed = !this.p0.latched && this.doorCol.enabled && this.p0.triggerCount === 0;
      this.log('T15-RELOADED', `REAL scene reload done initialClosed=${this.reloadInitialClosed} latched=${this.p0.latched} doorColEnabled=${this.doorCol.enabled} staleOk=${saved.staleOk} now re-trigger by real push`);
      const P = (name: string, sec: number, dx: number, dz: number, fn?: () => void, until?: () => boolean, speed = 1) => ({ name, sec, dx, dz, fn, until, speed });
      this.snap = { staleOk: saved.staleOk, qi: this.hit.qi, settles: 0, finite: true };
      this.phases = [
        P('T15-retrigger-push', 6.0, 1, 0, undefined, () => this.p0.latched, 0.35),
        P('T15-end', 0.1, 0, 0, () => this.endTest('T15', this.reloadInitialClosed && this.snap.staleOk && this.p0.latched && this.p0.triggerCount === 1,
          'real director.loadScene reload + stale generation rejected + retrigger once')),
        this.donePhase(P),
      ];
      this.running = true; this.done = false; this.phase = -1; this.phaseT = 0;
    }
  }
  private syncDoor(reason: string) {
    const open = this.p0.doorOpen;
    this.doorCol.enabled = !open; this.doorTargetY = open ? -0.95 : 1;
    this.plateVis.setPosition(1.4, open ? -0.02 : 0.03, 0);
    this.log('DOOR-SYNC', `${reason} doorOpen=${open} doorColliderEnabled=${this.doorCol.enabled} plateSunk=${open}`);
    this.label.string = open ? 'P0 LATCHED: door open' : 'P0 closed';
  }
  // Normal ON OTHER collider (B): support(A)->crate(B) points UP when the
  // crate rests on the support top. Signed check only, never Math.abs.
  private getNormal(ev: ICollisionEvent): Vec3 {
    const n = new Vec3();
    try { const c: any = (ev as any).contacts?.[0];
      if (c?.getWorldNormalOnB) c.getWorldNormalOnB(n);
      else if (c?.getWorldNormalOnA) { c.getWorldNormalOnA(n); n.multiplyScalar(-1); }
      if (n.lengthSqr() > 0) n.normalize();
    } catch (e) { this.log('CONTACT', `normal read failed ${e}`); }
    return n;
  }
  private evalQualify(why: string) {
    const c = this.crate.worldPosition; const v = new Vec3(); this.crateRb.getLinearVelocity(v);
    const q = qualifyPressure({ kind: 'crate', supportContact: this.supportContact,
      normalY: this.lastNormalY, dx: c.x - 1.4, dz: c.z - 0,
      bottomGap: (c.y - 0.45) - 0.02, vy: v.y });
    if (q.qualified && !this.qualified) {
      this.qualified = true;
      this.log('P0-QUALIFIED', `${why} dx=${(c.x-1.4).toFixed(2)} dz=${c.z.toFixed(2)} bottomGap=${((c.y-0.45)-0.02).toFixed(3)} normalY=${this.lastNormalY.toFixed(2)} vy=${v.y.toFixed(2)}`);
      const r = this.p0.plateEnter({ id: 'Crate', kind: 'crate', generation: this.p0.generation, qualified: true });
      if (r.triggered) this.syncDoor('p0-trigger');
    } else if (!q.qualified && this.qualified) {
      this.qualified = false;
      this.log('P0-QUALIFY-LOST', `${why} reason=${q.reason} dx=${(c.x-1.4).toFixed(2)} dz=${c.z.toFixed(2)}`);
      this.p0.plateExit({ id: 'Crate', kind: 'crate', generation: this.p0.generation });
    }
    return q;
  }
  private onSupportEnter(ev: ICollisionEvent) {
    const other = (ev as any).otherCollider?.node as Node; if (!other) return;
    const n = this.getNormal(ev);
    this.log('SUPPORT-ENTER', `who=${other.name} normal=(${n.x.toFixed(2)},${n.y.toFixed(2)},${n.z.toFixed(2)})`);
    if (other.name === 'Crate') { this.supportContact = true; this.lastNormalY = n.y; this.evalQualify('support-enter'); }
    if (other.name === 'Sheep') this.log('SUPPORT-SHEEP', 'sheep on support face, no trigger by rule');
  }
  private onSupportStay(ev: ICollisionEvent) {
    const other = (ev as any).otherCollider?.node as Node; if (!other || other.name !== 'Crate') return;
    this.supportContact = true; const n = this.getNormal(ev); if (n.lengthSqr() > 0) this.lastNormalY = n.y;
    this.p0.plateStay('Crate', this.p0.generation);
  }
  private onSupportExit(ev: ICollisionEvent) {
    const other = (ev as any).otherCollider?.node as Node; if (!other) return;
    this.log('SUPPORT-EXIT', `who=${other.name} latched=${this.p0.latched}`);
    if (other.name === 'Crate') { this.supportContact = false; this.evalQualify('support-exit'); }
  }
  private onCrateEnter(ev: ICollisionEvent) {
    const other = (ev as any).otherCollider?.node as Node; if (!other) return;
    if (/Stake|Guide|Wall|Door|P0Support|P0Ramp/.test(other.name)) {
      if (!this.obstacleContacts.includes(other.name)) this.obstacleContacts.push(other.name);
      const n = this.getNormal(ev); const c = this.crate.worldPosition; const v = new Vec3(); this.crateRb.getLinearVelocity(v);
      if (/Stake/.test(other.name)) this.stakeContacts++;
      if (/Guide/.test(other.name)) this.guideContacts++;
      this.lastContact = other.name;
      this.log('CRATE-CONTACT-ENTER', `with=${other.name} crate=(${c.x.toFixed(2)},${c.y.toFixed(2)},${c.z.toFixed(2)}) vel=(${v.x.toFixed(2)},${v.z.toFixed(2)}) normal=(${n.x.toFixed(2)},${n.y.toFixed(2)},${n.z.toFixed(2)})`);
    }
  }
  private onCrateStay(ev: ICollisionEvent) {
    const other = (ev as any).otherCollider?.node as Node; if (!other) return;
    if (/Stake/.test(other.name)) this.stakeStay++;
    if (/Guide/.test(other.name)) this.guideStay++;
  }
  private onCrateExit(ev: ICollisionEvent) {
    const other = (ev as any).otherCollider?.node as Node; if (!other) return;
    if (/Stake|Guide|Wall|Door|P0Support|P0Ramp/.test(other.name)) this.log('CRATE-CONTACT-EXIT', `with=${other.name} stakeContacts=${this.stakeContacts} stakeStay=${this.stakeStay}`);
  }
  private onPlateEnter(ev: ITriggerEvent) {
    const other = (ev as any).otherCollider?.node as Node; if (!other) return;
    const p = other.worldPosition;
    this.log('PLATE-SENSOR-ENTER', `who=${other.name} pos=(${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}) sensorOnly=true`);
    if (other.name === 'Sheep') { this.sheepPlate.enter++; this.p0.plateEnter({ id: 'Sheep', kind: 'sheep', generation: this.p0.generation }); }
    if (other.name === 'Crate') this.log('PLATE-SENSOR-ONLY', 'crate sensor overlap does NOT trigger; waiting qualified support');
  }
  private onPlateStay(ev: ITriggerEvent) {
    if (this.done) return;
    const other = (ev as any).otherCollider?.node as Node; if (!other) return;
    if (other.name === 'Sheep') { this.sheepPlate.stay++; this.p0.plateStay('Sheep', this.p0.generation); }
  }
  private onPlateExit(ev: ITriggerEvent) {
    const other = (ev as any).otherCollider?.node as Node; if (!other) return;
    this.log('PLATE-SENSOR-EXIT', `who=${other.name} latched=${this.p0.latched}`);
    if (other.name === 'Sheep') { this.sheepPlate.exit++; this.p0.plateExit({ id: 'Sheep', kind: 'sheep', generation: this.p0.generation }); }
  }
  private dirDot(ev: ICollisionEvent): number {
    try {
      const c: any = (ev as any).contacts?.[0]; const n = new Vec3();
      if (c?.getWorldNormalOnA) c.getWorldNormalOnA(n);
      else if (c?.getWorldNormalOnB) { c.getWorldNormalOnB(n); n.multiplyScalar(-1); }
      if (n.lengthSqr() > 0) { n.normalize(); return Vec3.dot(this.moveDir, n.clone().multiplyScalar(-1)); }
    } catch (e) { this.log('CONTACT', `normal read failed ${e}`); }
    const to = this.crate.worldPosition.clone().subtract(this.sheep.worldPosition); to.y = 0;
    if (to.lengthSqr() === 0) return 0; to.normalize();
    return Vec3.dot(this.moveDir, to);
  }
  private onEnter(ev: ICollisionEvent) {
    const other = (ev as any).otherCollider?.node as Node;
    if (!other || other.name !== 'Crate') return;
    this.currentEp = 'ep' + (++this.epCounter);
    const dd = this.dirDot(ev); const cp = this.crate.worldPosition;
    this.log('CONTACT-ENTER', `ep=${this.currentEp} crate=(${cp.x.toFixed(2)},${cp.y.toFixed(2)},${cp.z.toFixed(2)}) dirDot=${dd.toFixed(2)}`);
    this.hit.intent(this.moveDir.length(), 'Move', false);
    this.hit.contactEnter({ targetId: 'Crate', episodeId: this.currentEp, dirDot: dd, nowMs: this.nowMs });
  }
  private onStay(ev: ICollisionEvent) {
    if (this.done) return;
    const other = (ev as any).otherCollider?.node as Node;
    if (!other || other.name !== 'Crate' || !this.currentEp) return;
    this.hit.contactStay(this.currentEp);
  }
  private onExit(ev: ICollisionEvent) {
    const other = (ev as any).otherCollider?.node as Node;
    if (!other || other.name !== 'Crate' || !this.currentEp) return;
    this.log('CONTACT-EXIT', `ep=${this.currentEp}`);
    this.hit.contactExit(this.currentEp); this.currentEp = '';
  }
  private place(n: Node, rb: RigidBody, x: number, y: number, z: number, why: string) {
    n.setWorldPosition(x, y, z); n.setRotationFromEuler(0, 0, 0);
    rb.setLinearVelocity(new Vec3(0, 0, 0)); rb.setAngularVelocity(new Vec3(0, 0, 0));
    try { (rb as any).wakeUp?.(); } catch (e) { /* wake best-effort */ }
    this.log('SETUP', `${why} ${n.name}->(${x},${y},${z}) setup teleport, not a push`);
  }
  private resetAll(reason: string) {
    if (!this.built || !this.sheepRb || !this.crateRb) return;
    this.place(this.sheep, this.sheepRb, SHEEP_HOME.x, SHEEP_HOME.y, SHEEP_HOME.z, reason);
    this.place(this.crate, this.crateRb, CRATE_HOME.x, CRATE_HOME.y, CRATE_HOME.z, reason);
    this.hit.reset(); this.p0.reset(); this.currentEp = ''; this.oob = false; this.supportContact = false; this.qualified = false; this.sheepPlate = { enter: 0, stay: 0, exit: 0 }; this.stakeContacts = 0; this.stakeStay = 0; this.guideContacts = 0; this.guideStay = 0; this.lastContact = ''; this.obstacleContacts = [];
    this.syncDoor('reset-' + reason); this.door.setPosition(3.4, 1, 0); // R2.3 reset: door visual immediately closed, not animation-lagged
    this.log('RESET-ALL', `${reason} crate/sheep/plate/door restored qi=${this.hit.qi} latched=${this.p0.latched}`);
  }
  private phases: any[] = [];
  private startAuto() {
    this.runId = 'CRATEP0-' + new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)
      + '-' + Math.floor(Math.random() * 0xffff).toString(16).padStart(4, '0');
    this.logs = []; this.seq = 0; this.epCounter = 0; this.currentEp = ''; this.verdicts = [];
    this.hit = new TopHitCore(undefined, e => this.log('CORE', `#${e.seq} ${e.kind} ${e.detail}`));
    this.p0 = new CrateP0Core(e => this.log('P0CORE', `#${e.seq} ${e.kind} ${e.detail}`));
    this.resetAll('fresh-run');
    this.running = true; this.done = false; this.phase = -1; this.phaseT = 0;
    const P = (name: string, sec: number, dx: number, dz: number, fn?: () => void, until?: () => boolean, speed = 1) => ({ name, sec, dx, dz, fn, until, speed });
    this.phases = [
      P('T01-no-contact', 1.2, 0, 1, () => this.beginTest('T01')),
      P('T01-end', 0.1, 0, 0, () => this.endTest('T01', this.hit.qi === this.snap.qi && !this.p0.latched && this.settleCount() === this.snap.settles)),
      P('reset-T02', 0.4, 0, 0, () => { this.resetAll('before-T02'); this.place(this.crate, this.crateRb, -3, 0.45, -2.2, 'T02 open north lane crate'); this.place(this.sheep, this.sheepRb, -4.4, 0.7, -2.2, 'T02 sheep'); }),
      P('T02-frontal-push', 1.2, 1, 0, () => this.beginTest('T02')),
      P('T02-release-stop', 3.0, 0, 0, () => { this.snap.releaseX = this.crate.worldPosition.x; this.snap.releaseZ = this.crate.worldPosition.z; this.log('T02-RELEASE', 'input released, natural stop observation, no velocity zeroing'); }),
      P('T02-stop-check', 1.0, 0, 0, () => { const v = new Vec3(); this.crateRb.getLinearVelocity(v); this.snap.stopSpeed = Math.hypot(v.x, v.z);
        this.snap.stopX = this.crate.worldPosition.x; this.snap.stopZ = this.crate.worldPosition.z;
        this.log('T02-STOP', `hSpeed=${this.snap.stopSpeed.toFixed(3)} threshold=0.10`); }),
      P('T02-repush', 0.9, 1, 0, () => { this.snap.drift = Math.hypot(this.crate.worldPosition.x - this.snap.stopX, this.crate.worldPosition.z - this.snap.stopZ);
        this.snap.repushX = this.crate.worldPosition.x; this.log('T02-REPUSH', `driftDuringHold=${this.snap.drift.toFixed(3)}`); }),
      P('T02-end', 0.1, 0, 0, () => this.endTest('T02', this.crateMoved() > 0.3 && this.hit.qi > this.snap.qi && this.snap.stopSpeed <= 0.10 && this.snap.drift <= 0.10 && this.crate.worldPosition.x > this.snap.repushX + 0.1,
        `naturalStop speed=${this.snap.stopSpeed?.toFixed(3)} drift=${this.snap.drift?.toFixed(3)} repushMoved=${(this.crate.worldPosition.x-this.snap.repushX).toFixed(2)}`)),
      P('reset-T03', 0.5, 0, 0, () => this.resetAll('before-T03-clean')),
      P('T03-stay-push', 2.0, 1, 0, () => this.beginTest('T03')),
      P('T03-end', 0.1, 0, 0, () => { const stays = this.hit.events.filter(e => e.kind === 'STAY').length;
        this.endTest('T03', this.settleCount() === this.snap.settles + 1 && stays > 0,
        `episodeSettles=${this.settleCount()-this.snap.settles} stayEvents=${stays} single-episode-only`); }),
      // R2.3 T04: north open area, diagonal SE push; route avoids GuideWall
      // (south z~1.4), P0Support (x0.7..2.1,z-0.7..0.7), StakeB (-0.5,-1.3),
      // door walls (x3.2). Criterion |finalZ-snapZ|>0.15 RETAINED unchanged.
      P('reset-T04', 0.4, 0, 0, () => { this.resetAll('before-T04'); this.place(this.crate, this.crateRb, -3, 0.45, -2.0, 'T04 TEST SETUP crate north open'); this.place(this.sheep, this.sheepRb, -4.1, 0.7, -2.75, 'T04 TEST SETUP sheep NW of crate'); this.snap.maxDx = 0; this.snap.maxDz = 0; this.snap.t04StartMs = this.nowMs; }),
      P('T04-diagonal-push', 0.35, 1, 1, () => { this.beginTest('T04'); const c = this.crate.worldPosition, sh = this.sheep.worldPosition;
        this.snap.t04PushStartMs = this.nowMs;
        this.log('T04-BEGIN', `crate=(${c.x.toFixed(2)},${c.y.toFixed(2)},${c.z.toFixed(2)}) sheep=(${sh.x.toFixed(2)},${sh.y.toFixed(2)},${sh.z.toFixed(2)}) rawDir=(1,1) normalizedDir=(0.707,0.707) appliedVel=(3.18,3.18) combinedSpeed=4.50 pushSec=0.35 settleSec=0.6 route=north-open avoid=P0RampW,GuideWall,P0Support,StakeB,Door,Wall criterion=|finalZ-snapZ|>0.15`); }),
      P('T04-settle-slide', 0.6, 0, 0, () => { const c = this.crate.worldPosition; const v = new Vec3(); this.crateRb.getLinearVelocity(v);
        this.log('T04-RELEASE', `pushEndedMs=${this.nowMs.toFixed(0)} crate=(${c.x.toFixed(2)},${c.y.toFixed(2)},${c.z.toFixed(2)}) crateVel=(${v.x.toFixed(2)},${v.z.toFixed(2)}) input released, inertia slide observation, no velocity zeroing`); }),
      P('T04-end', 0.1, 0, 0, () => { const c = this.crate.worldPosition, sh = this.sheep.worldPosition;
        const v = new Vec3(); this.crateRb.getLinearVelocity(v);
        const dx = c.x - this.snap.cx, dz = c.z - this.snap.cz;
        const bad = this.obstacleContacts.filter(n => /Guide|P0Support|P0Ramp|Door|Stake|Wall/.test(n));
        const ok = this.crateMoved() > 0.3 && dx > 0.15 && Math.abs(dz) > 0.15 && bad.length === 0;
        this.log('T04-RESULT', `startMs=${this.snap.t04StartMs?.toFixed(0)} endMs=${this.nowMs.toFixed(0)} crateFinal=(${c.x.toFixed(2)},${c.y.toFixed(2)},${c.z.toFixed(2)}) sheepFinal=(${sh.x.toFixed(2)},${sh.z.toFixed(2)}) dx=${dx.toFixed(2)} dz=${dz.toFixed(2)} maxDx=${(this.snap.maxDx??0).toFixed(2)} maxDz=${(this.snap.maxDz??0).toFixed(2)} hSpeed=${Math.hypot(v.x,v.z).toFixed(2)} obstacleContacts=[${this.obstacleContacts.join(',')}] forbiddenContacts=[${bad.join(',')}] criterion=|dz|>0.15 retained`);
        this.endTest('T04', ok, `dx=${dx.toFixed(2)} dz=${dz.toFixed(2)} forbiddenContacts=${bad.length}`); }),
      P('reset-T05', 0.4, 0, 0, () => { this.resetAll('before-T05'); this.place(this.crate, this.crateRb, -2, 0.45, 0.9, 'T05 crate'); this.place(this.sheep, this.sheepRb, -3.6, 0.7, 0.9, 'T05 sheep'); this.snap.maxZ = 0.9; }),
      P('T05-stake-guide', 6.0, 1, 0.25, () => this.beginTest('T05'), () => this.crate.worldPosition.x >= 0.9),
      P('T05-repush', 0.8, 1, 0.25, () => { this.snap.t05x = this.crate.worldPosition.x;
        this.log('T05-REPUSH', `after guide x=${this.snap.t05x.toFixed(2)} continue real push, must still move`); }),
      P('T05-end', 0.1, 0, 0, () => { const c = this.crate.worldPosition, sh = this.sheep.worldPosition;
        this.endTest('T05', this.guideContacts > 0 && c.x > this.snap.cx + 1.2 && c.z < 1.45 && c.z < (this.snap.maxZ ?? 99) - 0.05
          && Math.abs(sh.x) < 2.6 && sh.z < 2.6 && c.x > this.snap.t05x + 0.05,
        `guideContacts=${this.guideContacts} guideStay=${this.guideStay} stakeContacts=${this.stakeContacts} lastContact=${this.lastContact} maxZ=${(this.snap.maxZ??0).toFixed(2)} finalZ=${c.z.toFixed(2)} repushDx=${(c.x-this.snap.t05x).toFixed(2)} sheepNotCorner=true`); }),
      P('reset-T06', 0.4, 0, 0, () => { this.resetAll('before-T06'); this.place(this.crate, this.crateRb, -2, 0.45, 2.7, 'T06 crate at south wall'); this.place(this.sheep, this.sheepRb, -3.6, 0.7, 2.7, 'T06 sheep'); }),
      P('T06-wall-push', 2.0, 1, 0, () => this.beginTest('T06')),
      P('T06-end', 0.1, 0, 0, () => this.endTest('T06', this.crateMoved() > 0.4 && this.crate.worldPosition.z < 3.2)),
      P('reset-T08', 0.4, 0, 0, () => { this.resetAll('before-T08'); this.place(this.sheep, this.sheepRb, -0.2, 0.7, 0, 'T08 sheep west of plate'); this.place(this.crate, this.crateRb, -3.5, 0.45, -2.2, 'T08 crate parked away'); }),
      P('T08-sheep-enter', 0.55, 1, 0, () => this.beginTest('T08')),
      P('T08-hold', 0.9, 0, 0),
      P('T08-sheep-exit', 0.8, 1, 0),
      P('T08-end', 0.1, 0, 0, () => this.endTest('T08', !this.p0.latched && this.p0.triggerCount === 0 && this.doorCol.enabled && this.sheepPlate.enter > 0 && this.sheepPlate.stay > 0 && this.sheepPlate.exit > 0,
        `whole-window sheepEnter=${this.sheepPlate.enter} stay=${this.sheepPlate.stay} exit=${this.sheepPlate.exit} latched=false triggerCount=0`)),
      // T07->T09->T10 one continuous state chain, no reset/teleport between
      P('reset-T07', 0.5, 0, 0, () => this.resetAll('before-T07')),
      P('T07-push-crate-to-plate', 6.0, 1, 0, () => this.beginTest('T07'), () => this.p0.latched, 0.35),
      P('T07-release-back', 0.6, -1, 0, () => this.log('T07-RELEASE', 'sheep backs away, crate must stay qualified on plate')),
      P('T07-settle', 1.2, 0, 0),
      P('T07-end', 0.1, 0, 0, () => this.endTest('T07', this.p0.latched && this.p0.doorOpen && !this.doorCol.enabled && this.p0.triggerCount === 1 && this.qualified && this.p0.cratePressing,
        `qualified=${this.qualified} cratePressing=${this.p0.cratePressing} crateStillOnPlate=true`)),
      P('T09-sustained-press', 1.8, 0, 0, () => this.beginTest('T09')),
      P('T09-end', 0.1, 0, 0, () => this.endTest('T09', this.p0.triggerCount === 1 && this.p0.latched && this.qualified && this.p0.cratePressing,
        'same crate sustained >=1.5s, stay no retrigger, still on plate')),
      P('T10-push-crate-off', 3.0, 1, 0, () => this.beginTest('T10'), () => !this.p0.cratePressing && this.crate.worldPosition.x > 2.2),
      P('T10-end', 0.1, 0, 0, () => this.endTest('T10', !this.p0.cratePressing && !this.qualified && this.p0.latched && this.p0.doorOpen && !this.doorCol.enabled,
        'real push off after T09, latch door stays open')),
      P('T11-reset', 0.4, 0, 0, () => { this.beginTest('T11'); this.resetAll('T11'); }),
      P('T11-settle', 0.6, 0, 0),
      P('T11-end', 0.1, 0, 0, () => { const v = new Vec3(); this.crateRb.getLinearVelocity(v);
        this.endTest('T11', !this.p0.latched && !this.p0.doorOpen && this.doorCol.enabled && this.p0.triggerCount === 0 && Math.hypot(v.x,v.z) < 0.2); }),
      P('T12-setup', 0.3, 0, 0, () => { this.place(this.crate, this.crateRb, 15.8, 0.45, 0, 'T12 crate near ground edge'); this.place(this.sheep, this.sheepRb, 14.2, 0.7, 0, 'T12 sheep'); this.beginTest('T12'); }),
      P('T12-push-off-edge', 2.2, 1, 0),
      P('T12-wait-fall', 1.2, 0, 0),
      P('T12-reset-recover', 0.6, 0, 0, () => { this.snap.oobSeen = this.oob; const qiBefore = this.hit.qi; this.resetAll('T12-recover');
        // R2.3 full Reset snapshot BEFORE any TEST SETUP. Core contact sets are
        // private (frozen CrateP0Core, not modified): judged via public
        // cratePressing/sheepPressing getters + fixture contact state, NOT a
        // fabricated empty array. Qi reset rule OPEN: recorded, not frozen.
        const c = this.crate.worldPosition, sh = this.sheep.worldPosition;
        const v = new Vec3(), av = new Vec3(), sv = new Vec3(), sav = new Vec3();
        this.crateRb.getLinearVelocity(v); this.crateRb.getAngularVelocity(av);
        this.sheepRb.getLinearVelocity(sv); this.sheepRb.getAngularVelocity(sav);
        // R2.4 full 3D distances (R2.3 checked XZ for crate/sheep, Y only for plate/door)
        const crateDist = Math.hypot(c.x - CRATE_HOME.x, c.y - CRATE_HOME.y, c.z - CRATE_HOME.z);
        const sheepDist = Math.hypot(sh.x - SHEEP_HOME.x, sh.y - SHEEP_HOME.y, sh.z - SHEEP_HOME.z);
        const pp = this.plateVis.position, dp = this.door.position;
        const plateDist = Math.hypot(pp.x - 1.4, pp.y - 0.03, pp.z - 0);
        const doorDist = Math.hypot(dp.x - 3.4, dp.y - 1, dp.z - 0);
        const plateY = pp.y, doorY = dp.y;
        // R2.5: actual trigger node / support / visual distinguished; rotation
        // and rigidbody/collider enabled state read for every object.
        const tp = this.plateTrigger.position, sp = this.supportNode.position;
        const triggerDist = Math.hypot(tp.x - 1.4, tp.y - 0.3, tp.z - 0);
        const supportDist = Math.hypot(sp.x - 1.4, sp.y - 0, sp.z - 0);
        const rotDev = (n: Node) => { const e = n.eulerAngles; return Math.max(Math.abs(e.x), Math.abs(e.y), Math.abs(e.z)); };
        const rotOk = rotDev(this.crate) < 1 && rotDev(this.sheep) < 1 && rotDev(this.plateTrigger) < 1
          && rotDev(this.plateVis) < 1 && rotDev(this.door) < 1 && rotDev(this.supportNode) < 1;
        const rbOk = this.crateRb.enabled && this.sheepRb.enabled && this.doorRb.enabled && this.supportRb.enabled;
        const colOk = this.crateCol.enabled && this.sheepCol.enabled && this.doorCol.enabled
          && this.supportCol.enabled && this.plateTriggerCol.enabled && this.plateTriggerCol.isTrigger;
        this.snap.resetOk = crateDist < 0.05 && v.length() < 0.05 && av.length() < 0.05
          && sheepDist < 0.05 && sv.length() < 0.05 && sav.length() < 0.05
          && !this.p0.latched && this.p0.triggerCount === 0 && !this.p0.doorOpen
          && !this.p0.cratePressing && !this.p0.sheepPressing && !this.supportContact && !this.qualified
          && this.currentEp === '' && plateDist < 0.05 && doorDist < 0.05
          && triggerDist < 0.05 && supportDist < 0.05 && rotOk && rbOk && colOk;
        const eul = (n: Node) => { const e = n.eulerAngles; return `(${e.x.toFixed(1)},${e.y.toFixed(1)},${e.z.toFixed(1)})`; };
        this.log('T12-RESET-SNAPSHOT', `crate=(${c.x.toFixed(2)},${c.y.toFixed(2)},${c.z.toFixed(2)}) crateHomeDist3D=${crateDist.toFixed(3)} crateRot=${eul(this.crate)} crateVel=${v.length().toFixed(3)} crateAngVel=${av.length().toFixed(3)} crateRbEnabled=${this.crateRb.enabled} crateColEnabled=${this.crateCol.enabled} sheep=(${sh.x.toFixed(2)},${sh.y.toFixed(2)},${sh.z.toFixed(2)}) sheepHomeDist3D=${sheepDist.toFixed(3)} sheepRot=${eul(this.sheep)} sheepVel=${sv.length().toFixed(3)} sheepAngVel=${sav.length().toFixed(3)} sheepRbEnabled=${this.sheepRb.enabled} sheepColEnabled=${this.sheepCol.enabled} plateTrigger=(${tp.x.toFixed(2)},${tp.y.toFixed(2)},${tp.z.toFixed(2)}) triggerDist3D=${triggerDist.toFixed(3)} triggerRot=${eul(this.plateTrigger)} triggerColEnabled=${this.plateTriggerCol.enabled} isTrigger=${this.plateTriggerCol.isTrigger} triggerRb=NOT_APPLICABLE plateVisual=(${pp.x.toFixed(2)},${pp.y.toFixed(2)},${pp.z.toFixed(2)}) plateVisualDist3D=${plateDist.toFixed(3)} plateVisualRot=${eul(this.plateVis)} support=(${sp.x.toFixed(2)},${sp.y.toFixed(2)},${sp.z.toFixed(2)}) supportDist3D=${supportDist.toFixed(3)} supportRot=${eul(this.supportNode)} supportRbEnabled=${this.supportRb.enabled} supportColEnabled=${this.supportCol.enabled} latched=${this.p0.latched} triggerCount=${this.p0.triggerCount} cratePressing=${this.p0.cratePressing} sheepPressing=${this.p0.sheepPressing} supportContact=${this.supportContact} qualified=${this.qualified} currentEp='${this.currentEp}' contactSets=private-in-frozen-core-judged-via-getters door=(${dp.x.toFixed(2)},${dp.y.toFixed(2)},${dp.z.toFixed(2)}) doorDist3D=${doorDist.toFixed(3)} doorRot=${eul(this.door)} doorRbEnabled=${this.doorRb.enabled} doorOpen=${this.p0.doorOpen} doorColEnabled=${this.doorCol.enabled} rotOk=${rotOk} rbOk=${rbOk} colOk=${colOk} qiBefore=${qiBefore} qiAfter=${this.hit.qi} qiResetRule=OPEN-recorded-only snapshotBeforeSetup=true resetOk=${this.snap.resetOk}`); }),
      P('T12-setup-north-lane', 0.3, 0, 0, () => { this.place(this.crate, this.crateRb, -3, 0.45, -2.2, 'T12 TEST SETUP north lane crate (not reset evidence)');
        this.place(this.sheep, this.sheepRb, -4.4, 0.7, -2.2, 'T12 TEST SETUP sheep'); this.snap.repushX = -3; }),
      P('T12-repush', 1.2, 1, 0),
      P('T12-end', 0.1, 0, 0, () => this.endTest('T12', this.snap.oobSeen && this.snap.resetOk && !this.p0.latched && this.p0.triggerCount === 0
          && !this.p0.doorOpen && this.doorCol.enabled && this.crate.worldPosition.x > this.snap.repushX + 0.2,
        `oobSeen=${this.snap.oobSeen} resetSnapshotOk=${this.snap.resetOk} repushDx=${(this.crate.worldPosition.x-this.snap.repushX).toFixed(2)} northLaneAvoidsP0=true`)),
      P('reset-T13', 0.4, 0, 0, () => { this.resetAll('before-T13'); this.place(this.crate, this.crateRb, -1.5, 0.45, -1.3, 'T13 crate west of stakeB'); this.place(this.sheep, this.sheepRb, -2.9, 0.7, -1.3, 'T13 sheep'); }),
      P('T13-jam-into-stake', 1.2, 1, 0, () => this.beginTest('T13')),
      P('T13-jam-snap', 0.3, 0, 0, () => { this.snap.jamZ = this.crate.worldPosition.z; this.snap.jamX = this.crate.worldPosition.x;
        this.log('T13-JAMMED', `crate=(${this.snap.jamX.toFixed(2)},${this.snap.jamZ.toFixed(2)}) NO teleport from here, real walk-around`); }),
      P('T13-walk-west', 0.45, -1, 0),
      P('T13-walk-north', 0.4, 0, -1),
      P('T13-walk-east', 0.55, 1, 0),
      P('T13-push-south', 1.6, 0, 1),
      P('T13-end', 0.1, 0, 0, () => { const c = this.crate.worldPosition;
        this.endTest('T13', c.z > this.snap.jamZ + 0.3, `jamZ=${this.snap.jamZ.toFixed(2)} finalZ=${c.z.toFixed(2)} no-teleport-recovery`); }),
      P('reset-T14', 0.4, 0, 0, () => { this.resetAll('before-T14'); this.place(this.sheep, this.sheepRb, CRATE_HOME.x, 1.9, 0, 'T14 sheep above crate drop'); this.beginTest('T14'); }),
      P('T14-stand-on-crate', 1.6, 0, 0),
      P('T14-end', 0.1, 0, 0, () => { const s = this.sheep.worldPosition, c = this.crate.worldPosition;
        this.endTest('T14', s.y > 1.15 && Math.abs(s.x - c.x) < 0.7 && Math.abs(s.z - c.z) < 0.7, `sheepY=${s.y.toFixed(2)} crateTop~0.9`); }),
      // T15A controlled generation, then trigger latch and REAL director.loadScene reload
      P('reset-T15', 0.4, 0, 0, () => { this.resetAll('before-T15'); this.beginTest('T15');
        const g = this.p0.generation; this.p0.sceneUnload(); this.hit.sceneUnload();
        const r1 = this.p0.plateEnter({ id: 'Crate', kind: 'crate', generation: g, qualified: true });
        const r2 = this.p0.plateStay('Crate', g);
        const r3 = this.p0.plateExit({ id: 'Crate', kind: 'crate', generation: g });
        this.snap.staleOk = r1.reason === 'STALE_GENERATION' && r2.reason === 'STALE_GENERATION' && r3.reason === 'STALE_GENERATION' && !this.p0.latched;
        this.log('T15A-STALE', `enter=${r1.reason} stay=${r2.reason} exit=${r3.reason} staleOk=${this.snap.staleOk}`);
        this.hit = new TopHitCore(undefined, e => this.log('CORE', `#${e.seq} ${e.kind} ${e.detail}`));
        this.resetAll('T15-fresh-before-reload-trigger'); }),
      P('T15-trigger-before-reload', 6.0, 1, 0, undefined, () => this.p0.latched, 0.35),
      P('T15-real-reload', 0.5, 0, 0, () => { this.log('T15-RELOAD', `latched=${this.p0.latched} doorOpen=${this.p0.doorOpen} now director.loadScene(CrateP0) REAL scene reload`);
        (globalThis as any).__crateP0Reload = { logs: this.logs, seq: this.seq, runId: this.runId,
          verdicts: this.verdicts, staleOk: this.snap.staleOk };
        this.running = false; director.loadScene('CrateP0'); }),
      this.donePhase(P),
    ];
    this.log('ENV', this.envLine);
    this.log('SOURCE', `gitHeadBase=${this.sourceHead} note=hardcoded-base-not-runtime-head-see-manifest TopHitCoreSha256=17b097eabaac9f9a9471cbb3d130dcd51a1b16a1e928980ea4d8eeb995a22d6b`);
    this.log('AUTO', 'SCRIPTED-INPUT R2.5 T01-T15 started (T08 before T07 latch-clean; T07-T09-T10 continuous; T15 real loadScene reload)');
  }
  private donePhase(P: any) {
    return P('DONE', 0.1, 0, 0, () => { this.running = false; this.done = true; this.currentEp = '';
      this.sheepRb.setLinearVelocity(new Vec3(0, 0, 0));
      const pass = this.verdicts.filter(v => v.endsWith('PASS')).length;
      this.label.string = 'DONE: log auto-downloaded; stop preview';
      this.log('DONE', `verdicts ${pass}/${this.verdicts.length} [${this.verdicts.join(' ')}] qi=${this.hit.qi} auto-exporting`); this.exportLog(); });
  }
  private settleCount() { return this.hit.events.filter(e => e.kind === 'SETTLE').length; }
  private finite(n: Node) { const p = n.worldPosition; const ok = [p.x, p.y, p.z].every(Number.isFinite);
    if (!ok) this.log('READBACK-FAIL', `${n.name} pos=(${p.x},${p.y},${p.z})`); return ok; }
  private beginTest(id: string) {
    const c = this.crate.worldPosition;
    this.snap = { ...this.snap, qi: this.hit.qi, cx: c.x, cz: c.z, settles: this.settleCount(), finite: this.finite(this.crate) && this.finite(this.sheep) };
    this.log('TEST-BEGIN', `${id} qi=${this.hit.qi} crate=(${c.x.toFixed(2)},${c.y.toFixed(2)},${c.z.toFixed(2)}) latched=${this.p0.latched} triggerCount=${this.p0.triggerCount}`);
  }
  private crateMoved() { const c = this.crate.worldPosition; return Math.hypot(c.x - (this.snap.cx ?? c.x), c.z - (this.snap.cz ?? c.z)); }
  private endTest(id: string, ok: boolean, note = '') {
    const c = this.crate.worldPosition, s = this.sheep.worldPosition;
    const cv = new Vec3(); this.crateRb.getLinearVelocity(cv);
    const fin = (id === 'T12' ? this.finite(this.sheep) : this.finite(this.crate) && this.finite(this.sheep)) && Number.isFinite(cv.length());
    ok = ok && fin && this.snap.finite !== false;
    this.verdicts.push(`${id}:${ok ? 'PASS' : 'FAIL'}`);
    this.log('TEST-END', `${id} verdict=${ok ? 'PASS' : 'FAIL'} finite=${fin} qi=${this.snap.qi}->${this.hit.qi} crateMoved=${this.crateMoved().toFixed(2)}m crate=(${c.x.toFixed(2)},${c.y.toFixed(2)},${c.z.toFixed(2)}) crateVel=${cv.length().toFixed(2)} sheep=(${s.x.toFixed(2)},${s.y.toFixed(2)},${s.z.toFixed(2)}) latched=${this.p0.latched} triggerCount=${this.p0.triggerCount} doorOpen=${this.p0.doorOpen} doorColEnabled=${this.doorCol.enabled} qualified=${this.qualified} cratePressing=${this.p0.cratePressing} stakeContacts=${this.stakeContacts} ${note}`);
  }
  update(dt: number) {
    if (!this.built || !this.sheepRb || !this.crateRb) return;
    this.nowMs += dt * 1000;
    let dx = 0, dz = 0, speedFactor = 1;
    if (this.running) {
      this.phaseT -= dt;
      const cur = this.phases[this.phase];
      if (cur?.until && cur.until()) this.phaseT = Math.min(this.phaseT, 0);
      if (this.phaseT <= 0) { this.phase++; const p = this.phases[this.phase]; if (p) { this.phaseT = p.sec; this.log('PHASE', p.name); p.fn?.(); } }
      const p = this.phases[this.phase]; if (p) { dx = p.dx; dz = p.dz; speedFactor = p.speed ?? 1; }
      if (this.phases[this.phase]?.name?.startsWith('T04') && this.snap.cx !== undefined) { const cc = this.crate.worldPosition; this.snap.maxDx = Math.max(this.snap.maxDx ?? 0, cc.x - this.snap.cx); this.snap.maxDz = Math.max(this.snap.maxDz ?? 0, Math.abs(cc.z - this.snap.cz)); }
      this.trajT += dt;
      if (this.trajT >= 0.5) { this.trajT = 0; const c = this.crate.worldPosition, sh = this.sheep.worldPosition;
        const v = new Vec3(); this.crateRb.getLinearVelocity(v);
        if (c.z > (this.snap.maxZ ?? -99)) this.snap.maxZ = c.z;
        this.log('TRAJ', `phase=${p?.name} crate=(${c.x.toFixed(2)},${c.y.toFixed(2)},${c.z.toFixed(2)}) crateVel=(${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}) sheep=(${sh.x.toFixed(2)},${sh.z.toFixed(2)}) qualified=${this.qualified} latched=${this.p0.latched}`); }
    }
    if (this.supportContact || this.qualified) this.evalQualify('update');
    if (!this.running) {
      if (this.keys.has(KeyCode.KEY_A)) dx -= 1; if (this.keys.has(KeyCode.KEY_D)) dx += 1;
      if (this.keys.has(KeyCode.KEY_W)) dz -= 1; if (this.keys.has(KeyCode.KEY_S)) dz += 1;
    }
    // R2.4: SPEED is combined magnitude. Normalize direction first, then
    // apply SPEED*speedFactor. Axis pushes unchanged; diagonal (1,1) now
    // 3.18/axis (was 4.5/axis, combined 6.36, R2.3 T04 route overshoot).
    this.moveDir.set(dx, 0, dz); if (this.moveDir.lengthSqr() > 0) this.moveDir.normalize();
    const vel = new Vec3(); this.sheepRb.getLinearVelocity(vel);
    this.sheepRb.setLinearVelocity(new Vec3(this.moveDir.x * SPEED * speedFactor, vel.y, this.moveDir.z * SPEED * speedFactor));
    // door visual sink/rise toward target (visual only; collider already synced)
    const dy = this.door.position.y;
    if (Math.abs(dy - this.doorTargetY) > 0.01) this.door.setPosition(3.4, dy + (this.doorTargetY - dy) * Math.min(1, dt * 4), 0);
    if (this.crate.worldPosition.y < -2 && !this.oob) { this.oob = true; this.log('OUT-OF-BOUNDS', `crate y=${this.crate.worldPosition.y.toFixed(2)} detected`); }
    if (this.sheep.worldPosition.y < -5) this.place(this.sheep, this.sheepRb, SHEEP_HOME.x, SHEEP_HOME.y, SHEEP_HOME.z, 'sheep fell recovery');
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
      a.download = `crate-p0-log-${this.runId}.txt`; a.click(); URL.revokeObjectURL(a.href);
    } catch (e) { this.log('EXPORT', `download failed ${e}; copy Console`); }
  }
  onDestroy() { this.sheepCol?.off('onCollisionEnter', this.onEnter, this); this.hit.sceneUnload(); this.p0.sceneUnload(); }
}
