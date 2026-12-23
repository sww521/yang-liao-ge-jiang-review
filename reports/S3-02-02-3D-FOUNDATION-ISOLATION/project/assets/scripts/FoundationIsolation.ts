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
  WriteOwnership, requestD1Action, maxDrift, facingYawDeg } from './FoundationCore';
const { ccclass } = _decorator;
const GROUND = 1, SHEEP = 2, PROP = 4;
@ccclass('FoundationIsolation')
export class FoundationIsolation extends Component {
  private runId = 'FOUND-' + new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)
    + '-' + Math.floor(Math.random() * 0xffff).toString(16).padStart(4, '0');
  private logs: string[] = []; private seq = 0; private nowMs = 0;
  private ownership = new WriteOwnership();
  private physicsRoot!: Node; private visualRoot!: Node; private sheepRb!: RigidBody;
  private cube!: Node; private cubeHome = new Vec3(2.6, 0.55, 0.4);
  private label!: Label; private keys = new Set<number>();
  private contacts = new Set<string>(); private modelLoaded = false;
  private idlePlaying = false; private autoPhase = ''; private autoMs = 0;
  private autoInput = { x: 0, y: 0 }; private driftSamples: Vec3[] = [];
  private cubeStart = new Vec3(); private checks: Record<string, boolean> = {};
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
    rb.mass = type === ERigidBodyType.DYNAMIC ? 1 : 0;
    rb.useGravity = type === ERigidBodyType.DYNAMIC;
    (rb as any).allowSleep = false;
    try { col.setGroup(group); col.setMask(GROUND | SHEEP | PROP); } catch (e) { this.log('GM', `${e}`); }
    this.log('BUILD', `${name} type=${type} pos=(${p.x},${p.y},${p.z}) size=(${s.x},${s.y},${s.z}) TEST-ONLY`);
    return n;
  }
  onLoad() {
    const ps: any = PhysicsSystem.instance;
    try { if (ps) { ps.enable = true; ps.gravity = new Vec3(0, -C.gravity, 0);
      ps.fixedTimeStep = 1 / 60; ps.autoSimulation = true; } }
    catch (e) { this.log('ENV', `physics setup threw ${e}`); }
    this.log('ENV', `runId=${this.runId} engineVersion=${VERSION} creatorExpected=3.8.6 physicsEnable=${ps?.enable} physicsWorld=${ps?.physicsWorld?.constructor?.name} gravity=${ps?.gravity?.y} scene=FoundationIsolation packageHashRuntime=UNAVAILABLE runtimeHead=UNAVAILABLE`);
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
    // PhysicsRoot: sole physics transform writer = Bullet.
    this.physicsRoot = new Node('PhysicsRoot');
    this.physicsRoot.setPosition(C.home.x, C.home.y, C.home.z);
    this.node.addChild(this.physicsRoot);
    const cap = this.physicsRoot.addComponent(CapsuleCollider);
    cap.radius = C.capsuleRadius; (cap as any).cylinderHeight = C.capsuleCylinderHeight;
    const pm = new PhysicsMaterial(); pm.friction = 0.8; pm.restitution = 0; cap.material = pm;
    try { cap.setGroup(SHEEP); cap.setMask(GROUND | PROP); } catch (e) { this.log('GM', `${e}`); }
    this.sheepRb = this.physicsRoot.addComponent(RigidBody);
    this.sheepRb.type = ERigidBodyType.DYNAMIC; this.sheepRb.mass = C.mass;
    this.sheepRb.angularFactor = new Vec3(0, 0, 0);
    (this.sheepRb as any).allowSleep = false; (this.sheepRb as any).useCCD = true;
    cap.on('onCollisionEnter', (ev: any) => this.onContact('PhysicsRoot', ev), this);
    cap.on('onCollisionExit', (ev: any) => {
      const other = ev?.otherCollider?.node?.name ?? '?';
      this.log('CONTACT-EXIT', `PhysicsRoot vs ${other}`); }, this);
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
        const anim = inst.getComponentInChildren(SkeletalAnimation);
        const clips = (anim as any)?.clips?.map((c: any) => c?.name) ?? [];
        this.log('MODEL', `MODEL-MOUNTED scale=1 y=-0.65 yaw=180 clips=${clips.join(',') || 'UNAVAILABLE'}`);
        if (anim) {
          const idle = clips.find((n: string) => /idle/i.test(n ?? ''));
          try { anim.play(idle ?? undefined); this.idlePlaying = true;
            this.log('ANIM', `playing=${idle ?? 'default'} rootMotionWritesPhysicsRoot=false`); }
          catch (e) { this.log('ANIM', `play threw ${e}`); }
        } else this.log('ANIM', 'SkeletalAnimation NOT FOUND');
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
    const key = `${self}:${other}`;
    if (!this.contacts.has(key)) { this.contacts.add(key);
      this.log('CONTACT-ENTER', `${self} vs ${other} pos=${this.fmt(this.physicsRoot.worldPosition)}`); }
  }
  private fmt(p: Vec3) { return `(${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)})`; }
  private onKey(kc: KeyCode, down: boolean) {
    if (down && kc === KeyCode.KEY_B) { this.exportLog(); return; }
    if (down && kc === KeyCode.KEY_G && !this.autoPhase) { this.startAuto(); return; }
    if (down && kc === KeyCode.KEY_R) { this.resetAll('manual'); return; }
    if (down && kc === KeyCode.SPACE) {
      const r = requestD1Action('jump');
      this.log('D1-INTERFACE', `jump accepted=${r.accepted} reason=${r.reason}`); return; }
    if (down) this.keys.add(kc); else this.keys.delete(kc);
  }
  private resetAll(why: string) {
    const ps: any = PhysicsSystem.instance;
    this.sheepRb.setLinearVelocity(new Vec3(0,0,0));
    this.physicsRoot.setWorldPosition(C.home.x, C.home.y, C.home.z);
    const cubeRb = this.cube.getComponent(RigidBody)!;
    cubeRb.setLinearVelocity(new Vec3(0,0,0));
    this.cube.setWorldPosition(this.cubeHome.clone());
    this.cube.setRotationFromEuler(0,0,0);
    try { (this.sheepRb as any).wakeUp?.(); cubeRb.wakeUp?.(); ps?.syncSceneToPhysics?.(); } catch (e) { /* logged below */ }
    this.log('RESET', `why=${why} sheepHome=${this.fmt(this.physicsRoot.worldPosition)} cubeHome=${this.fmt(this.cube.worldPosition)}`);
  }
  private startAuto() {
    this.resetAll('auto-start'); this.contacts.clear(); this.checks = {};
    this.driftSamples = []; this.cubeStart = this.cube.worldPosition.clone();
    this.setPhase('idle-drift', { x: 0, y: 0 });
    this.label.string = 'AUTO running... do not touch keys';
    this.log('AUTO', 'SCRIPTED-INPUT start phases=idle-drift>forward-wall>right>forward-cube>stop>reset');
  }
  private setPhase(p: string, inp: { x: number; y: number }) {
    this.autoPhase = p; this.autoMs = 0; this.autoInput = inp;
    this.log('AUTO-PHASE', `${p} input=(${inp.x},${inp.y}) sheep=${this.fmt(this.physicsRoot.worldPosition)}`);
  }
  private finishAuto() {
    const cubeMoved = Vec3.distance(this.cube.worldPosition, this.cubeStart);
    this.checks['cubeMoved>0.2'] = cubeMoved > 0.2;
    this.resetAll('auto-end');
    const all = Object.entries(this.checks);
    const ok = all.length > 0 && all.every(([,v]) => v);
    this.log('AUTO-DONE', `verdict=${ok ? 'PASS' : 'FAIL'} checks=${all.map(([k,v]) => `${k}=${v}`).join(' ')} cubeMoved=${cubeMoved.toFixed(2)} modelLoaded=${this.modelLoaded} idlePlaying=${this.idlePlaying}`);
    this.label.string = ok ? 'DONE auto-check PASS: log auto-downloaded, send it back'
      : 'DONE auto-check FAIL: log auto-downloaded, send it back (do not retry-clean)';
    this.autoPhase = ''; this.autoInput = { x: 0, y: 0 };
    this.exportLog();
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
    // input vector (joystick stand-in)
    let inp = { x: 0, y: 0 };
    if (this.autoPhase) { inp = this.autoInput; this.autoMs += dt * 1000; this.tickAuto(); }
    else {
      if (this.keys.has(KeyCode.KEY_A) || this.keys.has(KeyCode.ARROW_LEFT)) inp.x -= 1;
      if (this.keys.has(KeyCode.KEY_D) || this.keys.has(KeyCode.ARROW_RIGHT)) inp.x += 1;
      if (this.keys.has(KeyCode.KEY_W) || this.keys.has(KeyCode.ARROW_UP)) inp.y += 1;
      if (this.keys.has(KeyCode.KEY_S) || this.keys.has(KeyCode.ARROW_DOWN)) inp.y -= 1;
    }
    // camera forward/right projected XZ: camera yaw 0, pitch -42 => fwd -Z, right +X
    const dir = mapInputToWorld(inp, { x: 0, z: -1 }, { x: 1, z: 0 });
    const v = this.sheepRb.linearVelocity;
    try { (this.sheepRb as any).wakeUp?.(); } catch (e) { /* best effort */ }
    this.sheepRb.setLinearVelocity(new Vec3(dir.x * C.moveSpeed, v.y, dir.z * C.moveSpeed));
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
  private tickAuto() {
    const p = this.physicsRoot.worldPosition;
    if (this.autoPhase === 'idle-drift') {
      this.driftSamples.push(p.clone());
      if (this.autoMs > 2000) {
        const d = maxDrift(this.driftSamples.slice(30)); // skip settle
        this.checks['groundContact'] = this.contacts.has('PhysicsRoot:Ground');
        this.checks['idleDrift<0.05'] = d < 0.05;
        this.log('CHECK', `idleDrift=${d.toFixed(3)} groundContact=${this.checks['groundContact']}`);
        this.setPhase('forward-wall', { x: 0, y: 1 });
      }
    } else if (this.autoPhase === 'forward-wall' && this.autoMs > 2600) {
      this.checks['obstacleContact'] = this.contacts.has('PhysicsRoot:ObstacleWall');
      this.checks['noTunnel z>-1.9'] = p.z > -1.9;
      this.log('CHECK', `obstacleContact=${this.checks['obstacleContact']} sheep=${this.fmt(p)}`);
      this.setPhase('back-right', { x: 1, y: -1 });
    } else if (this.autoPhase === 'back-right' && this.autoMs > 1400) {
      this.setPhase('forward-cube', { x: 0.35, y: 1 });
    } else if (this.autoPhase === 'forward-cube' && this.autoMs > 2600) {
      this.checks['cubeContact'] = this.contacts.has('PhysicsRoot:DynamicCube')
        || this.contacts.has('DynamicCube:PhysicsRoot');
      this.log('CHECK', `cubeContact=${this.checks['cubeContact']} sheep=${this.fmt(p)} cube=${this.fmt(this.cube.worldPosition)}`);
      this.setPhase('stop', { x: 0, y: 0 });
    } else if (this.autoPhase === 'stop' && this.autoMs > 1200) {
      const v = this.sheepRb.linearVelocity;
      this.checks['stopped'] = Math.hypot(v.x, v.z) < 0.2;
      this.checks['modelLoaded'] = this.modelLoaded;
      this.checks['idlePlaying'] = this.idlePlaying;
      this.finishAuto();
    }
  }
}
