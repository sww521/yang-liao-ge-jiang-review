// YLJ-006 Level1 ring-island greybox, stage 1 (revision: formal scene).
// Formal scene: assets/scenes/Level1RingIsland.scene contains GreyboxRoot
// with Ground/Step1/Step2/Platform/CrateA/CrateB/Pillar/Sheep nodes
// (position + scale=size authored in the scene file). This script adopts
// those scene nodes and attaches mesh/collider/rigidbody components at
// runtime; it does NOT invent a replacement layout. If a node is missing
// (temporary test scene), it creates it from the same table as fallback.
// Sheep placeholder = box body + head + ears, procedural squash/bob only.
// NO skeletal model / AnimationClip / SkeletalAnimation assets exist in
// this project; nothing here claims skeletal animation works.
// Status: UNVERIFIED (E1 static only) until run in Creator 3.8.6 + Bullet.
import { _decorator, Component, Node, Vec3, RigidBody, BoxCollider,
  CapsuleCollider, PhysicsSystem, ERigidBodyType, Label, Canvas, Camera,
  DirectionalLight, MeshRenderer, utils, Material, Color, input, Input,
  EventKeyboard, KeyCode, EventTouch, view, geometry, sys } from 'cc';
const { ccclass } = _decorator;

// Fixture candidates for stage-1 feel check, NOT frozen product values.
const MOVE_SPEED = 4.0;      // m/s horizontal
const JUMP_VY = 5.6;         // m/s initial vertical velocity
const MAX_FALL = -18;        // m/s terminal fall clamp
const GROUND = 1, SHEEP = 2, PROP = 4;
const CAM_OFFSET = new Vec3(0, 13, 11); // oblique top-down follow
const CAP_R = 0.35, CAP_H = 0.6;        // sheep capsule radius/cylinder
const GROUND_RAY = CAP_H / 2 + CAP_R + 0.18; // centre -> just below feet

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
  private cam!: Node; private label!: Label;
  private keys = new Set<number>();
  private touchDir = new Vec3(); private touchStartT = 0; private touchStartP = new Vec3();
  private jumpQueued = false;
  private state = 'idle'; private stateTime = 0; private landSquash = 0;
  private wasGrounded = false; private facing = 0; private logTick = 0;
  private rayOk: boolean | null = null;
  private runEndLogged = false;

  private log(tag: string, msg: string) {
    console.log(`[YLJ006][${tag}] runId=${this.runId} ${msg}`);
  }

  onLoad() {
    const ps: any = PhysicsSystem.instance;
    // YLJ006-RUN-END-PROBE-02B: read the previous preview round's
    // RUN-END record BEFORE this round's RUN-BEGIN, then clean it up
    // so it can never be mistaken for this round's end record.
    this.runEndProbeRead();
    this.log('RUN-BEGIN', 'stage=1 formalScene=Level1RingIsland backendMustBe=Bullet builtinRun=INVALID');
    this.storageProbe();
    if (ps) { ps.autoSimulation = true; ps.fixedTimeStep = 1 / 60; ps.maxSubSteps = 4; }
    this.buildWorld();
    input.on(Input.EventType.KEY_DOWN, this.onKeyDown, this);
    input.on(Input.EventType.KEY_UP, this.onKeyUp, this);
    input.on(Input.EventType.TOUCH_START, this.onTouchStart, this);
    input.on(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
    input.on(Input.EventType.TOUCH_END, this.onTouchEnd, this);
    input.on(Input.EventType.TOUCH_CANCEL, this.onTouchCancel, this);
    this.log('READY', 'keys=WASD/arrows move, Space jump (edge-triggered); touch=hold half to steer, quick tap jump');
  }
  // YLJ006-LOCALSTORAGE-PROBE-01: isolated diagnostic only. Uses the
  // Cocos Creator 3.8.6 sys.localStorage interface (not assumed browser
  // localStorage) with a dedicated key. Reads the previous preview
  // round's value first, then writes this round's unique probe id
  // (= runId). Every storage access is exception-isolated so a storage
  // failure cannot affect game logic, input unbinding, or lifecycle.
  // Does NOT touch emitRunEnd / RUN-BEGIN / runId / RUN-END logic.
  private storageProbe() {
    const key = 'YLJ006_STORAGE_PROBE';
    const probeId = this.runId;
    try {
      const raw = sys.localStorage.getItem(key);
      if (raw === null || raw === undefined || raw === '')
        console.log(`[STORAGE-PROBE] READ_EMPTY probeId=${probeId} key=${key} raw=${raw}`);
      else
        console.log(`[STORAGE-PROBE] READ_SUCCESS probeId=${probeId} key=${key} raw=${raw}`);
    } catch (e) {
      console.log(`[STORAGE-PROBE] READ_FAILED probeId=${probeId} key=${key} raw=null error=${e}`);
    }
    try {
      sys.localStorage.setItem(key, probeId);
      console.log(`[STORAGE-PROBE] WRITE_SUCCESS probeId=${probeId} key=${key} raw=${probeId}`);
    } catch (e) {
      console.log(`[STORAGE-PROBE] WRITE_FAILED probeId=${probeId} key=${key} raw=${probeId} error=${e}`);
    }
  }
  // YLJ006-RUN-END-PROBE-02B (scheme B diagnostic, NOT a claimed fix):
  // sys.localStorage cross-round persistence was proven by
  // YLJ006-LOCALSTORAGE-PROBE-01 (E3). emitRunEnd synchronously writes
  // this round's end record inside the lifecycle callback itself (no
  // timer / deferred / async), so the next preview round can tell
  // whether onDisable/onDestroy actually ran even if the RUN-END
  // console line was lost with the PreviewInEditor log channel.
  // First callback wins: a later callback never overwrites the first
  // reason. All storage access is exception-isolated.
  private runEndProbeRead() {
    const key = 'YLJ006_RUN_END_RECORD';
    let raw: string | null = null;
    try {
      raw = sys.localStorage.getItem(key);
    } catch (e) {
      console.log(`[RUN-END-PROBE] READ_FAILED runId=${this.runId} key=${key} raw=null error=${e}`);
      return;
    }
    if (raw === null || raw === undefined || raw === '') {
      console.log(`[RUN-END-PROBE] READ_EMPTY runId=${this.runId} key=${key} raw=${raw}`);
      return;
    }
    let prevRunId = '', prevReason = '', valid = false;
    try {
      const rec = JSON.parse(raw);
      prevRunId = String(rec?.runId ?? ''); prevReason = String(rec?.reason ?? '');
      valid = rec?.marker === 'YLJ006_RUN_END_RECORD_V1' && prevRunId !== ''
        && (prevReason === 'onDisable' || prevReason === 'onDestroy');
    } catch (e) { valid = false; }
    // Clean up after reading (valid or not) so a stale record is never
    // mistaken for a later round's end record.
    let cleaned = false;
    try { sys.localStorage.removeItem(key); cleaned = true; } catch (e) { cleaned = false; }
    if (valid)
      console.log(`[RUN-END-PROBE] READ_SUCCESS runId=${this.runId} prevRunId=${prevRunId} prevReason=${prevReason} key=${key} cleaned=${cleaned} raw=${raw}`);
    else
      console.log(`[RUN-END-PROBE] READ_FAILED runId=${this.runId} key=${key} cleaned=${cleaned} raw=${raw} error=invalid-record`);
  }
  private emitRunEnd(reason: string) {
    console.log(`[RUN-END-PROBE] CALLBACK_ENTER runId=${this.runId} reason=${reason}`);
    if (this.runEndLogged) {
      console.log(`[RUN-END-PROBE] CALLBACK_SKIP_DUPLICATE runId=${this.runId} reason=${reason}`);
      return;
    }
    this.runEndLogged = true;
    const key = 'YLJ006_RUN_END_RECORD';
    const record = JSON.stringify({ marker: 'YLJ006_RUN_END_RECORD_V1',
      runId: this.runId, reason, endedAt: new Date().toISOString() });
    try {
      sys.localStorage.setItem(key, record);
      console.log(`[RUN-END-PROBE] WRITE_SUCCESS runId=${this.runId} reason=${reason} key=${key} raw=${record}`);
    } catch (e) {
      console.log(`[RUN-END-PROBE] WRITE_FAILED runId=${this.runId} reason=${reason} key=${key} raw=${record} error=${e}`);
    }
    this.log('RUN-END', `stage=1 formalScene=Level1RingIsland previewStopped reason=${reason}`);
  }
  onDisable() { this.emitRunEnd('onDisable'); }
  onDestroy() {
    this.emitRunEnd('onDestroy');
    input.off(Input.EventType.KEY_DOWN, this.onKeyDown, this);
    input.off(Input.EventType.KEY_UP, this.onKeyUp, this);
    input.off(Input.EventType.TOUCH_START, this.onTouchStart, this);
    input.off(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
    input.off(Input.EventType.TOUCH_END, this.onTouchEnd, this);
    input.off(Input.EventType.TOUCH_CANCEL, this.onTouchCancel, this);
  }
  private onKeyDown(e: EventKeyboard) {
    if (e.keyCode === KeyCode.SPACE && !this.keys.has(KeyCode.SPACE)) this.jumpQueued = true;
    this.keys.add(e.keyCode);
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
    const body = new Node('body'); body.setPosition(0, 0.05, 0); this.visual.addChild(body);
    const bmr = body.addComponent(MeshRenderer);
    bmr.mesh = this.boxMesh(0.72, 0.62, 0.95); bmr.setMaterial(this.mat(250, 244, 230), 0);
    const head = new Node('head'); head.setPosition(0, 0.32, -0.58); this.visual.addChild(head);
    const hmr = head.addComponent(MeshRenderer);
    hmr.mesh = this.boxMesh(0.42, 0.42, 0.42); hmr.setMaterial(this.mat(70, 60, 58), 0);
    for (const sx of [-1, 1]) {
      const ear = new Node('ear'); ear.setPosition(0.3 * sx, 0.48, -0.5); this.visual.addChild(ear);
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
    this.visual.setRotationFromEuler(0, this.facing, 0);
    const moving = dir.lengthSqr() > 0;
    const next = !grounded ? (vel.y > 0.5 ? 'jump-up' : 'fall')
      : moving ? 'move' : 'idle';
    if (next !== this.state) {
      if ((next === 'idle' || next === 'move') && !this.wasGrounded) {
        this.landSquash = 1; this.log('LAND', `pos=${this.sheep.worldPosition}`);
      }
      this.state = next; this.stateTime = 0;
      this.log('STATE', `state=${next} grounded=${grounded} euler=(${this.sheep.eulerAngles.x.toFixed(1)},${this.sheep.eulerAngles.y.toFixed(1)},${this.sheep.eulerAngles.z.toFixed(1)})`);
    }
    this.wasGrounded = grounded;
    this.stateTime += dt;
    this.landSquash = Math.max(0, this.landSquash - dt * 6);
    const bob = this.state === 'move' ? Math.abs(Math.sin(this.stateTime * 10)) * 0.08
      : this.state === 'idle' ? Math.sin(this.stateTime * 2.2) * 0.02 : 0;
    const stretch = this.state === 'jump-up' ? 1.12 : this.state === 'fall' ? 0.96 : 1;
    const squash = 1 - this.landSquash * 0.25;
    this.visual.setPosition(0, bob, 0);
    this.visual.setScale(Math.min(1.25, 1 / Math.sqrt(squash)), stretch * squash, 1);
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
    this.label.string = `YLJ-006 greybox  state=${this.state}  WASD move / Space jump`;
  }
}
