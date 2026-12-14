// YLJ-006 Level1 ring-island greybox, stage 1.
// Sheep horizontal move + jump + ground collision + follow camera.
// World is built at runtime (no hand-written .scene/.meta).
// Greybox placeholder sheep = box body + head + ears, procedural
// squash/bob feedback only. NO skeletal model/animation assets exist
// in this project yet; nothing here claims skeletal animation works.
// Status: UNVERIFIED until run in Creator 3.8.6 + Bullet by the user.
import { _decorator, Component, Node, Vec3, RigidBody, BoxCollider,
  CapsuleCollider, PhysicsSystem, ERigidBodyType, Label, Canvas, Camera,
  DirectionalLight, MeshRenderer, utils, Material, Color, input, Input,
  EventKeyboard, KeyCode, EventTouch } from 'cc';
const { ccclass } = _decorator;

// Fixture candidates for stage-1 feel check, NOT frozen product values.
const MOVE_SPEED = 4.0;      // m/s horizontal
const JUMP_VY = 5.6;         // m/s initial vertical velocity
const GROUND = 1, SHEEP = 2, PROP = 4;
const CAM_OFFSET = new Vec3(0, 13, 11); // oblique top-down follow

@ccclass('GreyboxMain')
export class GreyboxMain extends Component {
  private runId = 'YLJ006-' + new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)
    + '-' + Math.floor(Math.random() * 0xffff).toString(16).padStart(4, '0');
  private sheep!: Node; private sheepRb!: RigidBody; private visual!: Node;
  private cam!: Node; private label!: Label;
  private keys = new Set<number>();
  private touchDir = new Vec3(); private touchJump = false;
  private groundedContacts = 0; private state = 'idle';
  private stateTime = 0; private landSquash = 0; private wasGrounded = false;
  private facing = 0; private logTick = 0;

  private log(tag: string, msg: string) {
    console.log(`[YLJ006][${tag}] runId=${this.runId} ${msg}`);
  }

  onLoad() {
    const ps: any = PhysicsSystem.instance;
    this.log('RUN-BEGIN', 'stage=1 sheep-move-jump-camera backendMustBe=Bullet builtinRun=INVALID');
    if (ps) { ps.autoSimulation = true; ps.fixedTimeStep = 1 / 60; ps.maxSubSteps = 4; }
    this.buildWorld();
    input.on(Input.EventType.KEY_DOWN, this.onKeyDown, this);
    input.on(Input.EventType.KEY_UP, this.onKeyUp, this);
    input.on(Input.EventType.TOUCH_START, this.onTouch, this);
    input.on(Input.EventType.TOUCH_MOVE, this.onTouch, this);
    input.on(Input.EventType.TOUCH_END, this.onTouchEnd, this);
    input.on(Input.EventType.TOUCH_CANCEL, this.onTouchEnd, this);
    this.log('READY', 'keys=WASD/arrows move, Space jump; touch=left/right half steer, quick tap jump');
  }
  onDestroy() {
    input.off(Input.EventType.KEY_DOWN, this.onKeyDown, this);
    input.off(Input.EventType.KEY_UP, this.onKeyUp, this);
    input.off(Input.EventType.TOUCH_START, this.onTouch, this);
    input.off(Input.EventType.TOUCH_MOVE, this.onTouch, this);
    input.off(Input.EventType.TOUCH_END, this.onTouchEnd, this);
    input.off(Input.EventType.TOUCH_CANCEL, this.onTouchEnd, this);
  }
  private onKeyDown(e: EventKeyboard) { this.keys.add(e.keyCode); }
  private onKeyUp(e: EventKeyboard) { this.keys.delete(e.keyCode); }
  private onTouch(e: EventTouch) {
    const p = e.getLocation(); const w = 1280; // design width reference
    this.touchDir.set(p.x < w / 2 ? -1 : 1, 0, 0);
  }
  private onTouchEnd() { this.touchDir.set(0, 0, 0); this.touchJump = true; }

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
  private makeStatic(id: string, pos: Vec3, size: Vec3, color: [number,number,number]) {
    const n = new Node(id); n.setPosition(pos); this.node.addChild(n);
    const mr = n.addComponent(MeshRenderer);
    mr.mesh = this.boxMesh(size.x, size.y, size.z); mr.setMaterial(this.mat(...color), 0);
    const col = n.addComponent(BoxCollider);
    col.size = new Vec3(size.x, size.y, size.z); // setter, never size.set()
    const rb = n.addComponent(RigidBody); rb.type = ERigidBodyType.STATIC; rb.useGravity = false;
    this.setGM(col, GROUND, SHEEP | PROP, id);
    return n;
  }
  private buildWorld() {
    this.cam = new Node('Camera'); this.node.addChild(this.cam);
    this.cam.addComponent(Camera);
    const light = new Node('Light'); light.setRotationFromEuler(-50, -30, 0);
    this.node.addChild(light); light.addComponent(DirectionalLight);
    // Greybox island: main ground + stepped platforms + a few props.
    this.makeStatic('ground', new Vec3(0, -0.5, 0), new Vec3(36, 1, 24), [96, 168, 92]);
    this.makeStatic('step1', new Vec3(6, 0.25, -4), new Vec3(4, 0.5, 4), [120, 180, 104]);
    this.makeStatic('step2', new Vec3(11, 0.75, -4), new Vec3(4, 1.5, 4), [132, 190, 112]);
    this.makeStatic('platform', new Vec3(11, 1.25, 3), new Vec3(5, 0.5, 5), [140, 198, 118]);
    this.makeStatic('crate-a', new Vec3(-5, 0.4, 3), new Vec3(0.8, 0.8, 0.8), [200, 150, 80]);
    this.makeStatic('crate-b', new Vec3(-5, 1.2, 3), new Vec3(0.8, 0.8, 0.8), [190, 140, 72]);
    this.makeStatic('pillar', new Vec3(-10, 1.5, -6), new Vec3(1, 3, 1), [170, 170, 178]);
    // Sheep: capsule physics root + procedural visual child.
    this.sheep = new Node('sheep'); this.sheep.setPosition(0, 1.2, 4); this.node.addChild(this.sheep);
    const cap = this.sheep.addComponent(CapsuleCollider);
    cap.radius = 0.35; cap.cylinderHeight = 0.6;
    this.sheepRb = this.sheep.addComponent(RigidBody);
    this.sheepRb.type = ERigidBodyType.DYNAMIC; this.sheepRb.mass = 5;
    this.sheepRb.useGravity = true; this.sheepRb.angularDamping = 0.99;
    (this.sheepRb as any).allowSleep = false;
    this.setGM(cap, SHEEP, GROUND | PROP, 'sheep');
    cap.on('onCollisionEnter', (e: any) => {
      if (e?.otherCollider?.node?.name !== 'sheep') this.groundedContacts++;
    }, this);
    cap.on('onCollisionExit', (e: any) => {
      if (e?.otherCollider?.node?.name !== 'sheep')
        this.groundedContacts = Math.max(0, this.groundedContacts - 1);
    }, this);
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
    this.log('BUILD', 'ground+steps+platform+crates+pillar+sheep(capsule r=0.35 cylH=0.6 mass=5)');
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
    const grounded = this.groundedContacts > 0 && vel.y <= 0.6;
    const dir = this.inputDir();
    const wantJump = this.keys.has(KeyCode.SPACE) || this.touchJump;
    this.touchJump = false;
    let vy = vel.y;
    if (wantJump && grounded) { vy = JUMP_VY; this.log('JUMP', `vy=${vy}`); }
    this.sheepRb.setLinearVelocity(new Vec3(dir.x * MOVE_SPEED, vy, dir.z * MOVE_SPEED));
    this.sheepRb.setAngularVelocity(new Vec3(0, 0, 0));
    // Facing + procedural feedback (placeholder, not skeletal animation).
    if (dir.lengthSqr() > 0) {
      const target = Math.atan2(dir.x, dir.z) * 180 / Math.PI + 180;
      let diff = ((target - this.facing + 540) % 360) - 180;
      this.facing += diff * Math.min(1, dt * 12);
    }
    this.visual.setRotationFromEuler(0, this.facing, 0);
    const moving = dir.lengthSqr() > 0;
    const next = !grounded ? (vel.y > 0.5 ? 'jump-up' : 'fall')
      : moving ? 'move' : 'idle';
    if (next !== this.state) {
      if (next === 'idle' || next === 'move') {
        if (!this.wasGrounded) { this.landSquash = 1; this.log('LAND', `pos=${this.sheep.worldPosition}`); }
      }
      this.state = next; this.stateTime = 0;
      this.log('STATE', `state=${next} grounded=${grounded} contacts=${this.groundedContacts}`);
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
    // Follow camera (oblique top-down), smoothed.
    const sp = this.sheep.worldPosition;
    const desired = new Vec3(sp.x + CAM_OFFSET.x, sp.y + CAM_OFFSET.y, sp.z + CAM_OFFSET.z);
    const cur = this.cam.worldPosition;
    const k = Math.min(1, dt * 5);
    this.cam.setWorldPosition(cur.x + (desired.x - cur.x) * k,
      cur.y + (desired.y - cur.y) * k, cur.z + (desired.z - cur.z) * k);
    this.cam.lookAt(new Vec3(sp.x, sp.y + 0.5, sp.z));
    if (++this.logTick % 120 === 0)
      this.log('TICK', `state=${this.state} pos=(${sp.x.toFixed(2)},${sp.y.toFixed(2)},${sp.z.toFixed(2)}) vel=(${vel.x.toFixed(2)},${vel.y.toFixed(2)},${vel.z.toFixed(2)}) grounded=${grounded}`);
    this.label.string = `YLJ-006 greybox  state=${this.state}  WASD move / Space jump`;
  }
}
