// D1-PROTOTYPE-13 Creator 3.8.6 isolated physics verification.
// UNVERIFIED: authored on Linux without Creator; never compiled/run here.
// Attach this ONE component to an empty node in a new empty scene; it builds
// everything at runtime (no hand-written .scene/.meta, no protected assets).
// Character drive rule: Dynamic RigidBody + setLinearVelocity ONLY during tests.
// setPosition is used solely for test-fixture teleport/reset between cases,
// never per-frame, so logic displacement and Bullet never drive it together.
import { _decorator, Component, Node, Vec3, Quat, RigidBody, BoxCollider,
  CapsuleCollider, PhysicsSystem, ERigidBodyType, geometry, Label, Canvas,
  UITransform, Camera, DirectionalLight, MeshRenderer, primitives, Material,
  Color, input, Input, EventKeyboard, KeyCode } from 'cc';
import { DiagLog } from './DiagLog';
const { ccclass } = _decorator;

const FIXED = 1 / 60;
interface BoxRec { node: Node; rb: RigidBody; id: string; mass: number }

@ccclass('PhysicsTestScene')
export class PhysicsTestScene extends Component {
  private diag = new DiagLog();
  private sheep!: Node; private sheepRb!: RigidBody;
  private boxes: BoxRec[] = [];
  private platform!: Node; private platformRb!: RigidBody;
  private label: Label | null = null;
  private step = 0; private phase = 'boot'; private phaseStep = 0;
  private events: string[] = [];
  private brace = { active: false, joyX: 0, joyY: 0 }; // script-force test input
  private burst = { active: false, dirX: 1, dirZ: 0, hit: new Set<string>(),
    deferred: [] as string[], settledOrder: [] as string[], stepsLeft: 0 };
  private contactLedger = new Set<string>(); // continuous-contact dedup (test C)
  private startPos = new Vec3(); private boxStart = new Vec3();
  private braceCases: any[] = []; private braceIdx = 0;
  private keys = new Set<number>();

  onLoad() {
    const ps: any = PhysicsSystem.instance;
    this.diag.log('ENV', `PhysicsSystem exists=${!!ps} fixedTimeStep=${ps?.fixedTimeStep} ` +
      `sweepCapsule=${typeof ps?.sweepCapsule} sweepCastResults=${Array.isArray(ps?.sweepCastResults)}`);
    this.diag.log('ENV', 'Backend must be Bullet (Project Settings > Feature Cropping > Physics). ' +
      'If backend is builtin/cannon this run is INVALID for Bullet verdicts.');
    this.buildWorld();
    input.on(Input.EventType.KEY_DOWN, (e: EventKeyboard) => this.keys.add(e.keyCode), this);
    input.on(Input.EventType.KEY_UP, (e: EventKeyboard) => this.keys.delete(e.keyCode), this);
    this.setPhase('A-motor');
  }
  onDestroy() { input.off(Input.EventType.KEY_DOWN); input.off(Input.EventType.KEY_UP); }

  // ---------- world construction (runtime, primitive meshes only) ----------
  private mat(r: number, g: number, b: number): Material {
    const m = new Material();
    m.initialize({ effectName: 'builtin-standard' });
    m.setProperty('mainColor', new Color(r, g, b, 255));
    return m;
  }
  private cube(name: string, pos: Vec3, size: Vec3, color: [number, number, number],
    type: ERigidBodyType, mass = 1): BoxRec {
    const n = new Node(name); n.setPosition(pos); this.node.addChild(n);
    const mr = n.addComponent(MeshRenderer);
    mr.mesh = primitives.createBox(size.x, size.y, size.z) as any;
    mr.setMaterial(this.mat(...color), 0);
    const col = n.addComponent(BoxCollider); col.size.set(size.x, size.y, size.z);
    const rb = n.addComponent(RigidBody); rb.type = type; rb.mass = mass;
    rb.useGravity = type === ERigidBodyType.DYNAMIC;
    this.watchContacts(n, name);
    return { node: n, rb, id: name, mass };
  }
  private watchContacts(n: Node, id: string) {
    const col = n.getComponent(BoxCollider) ?? n.getComponent(CapsuleCollider);
    if (!col) return;
    col.on('onCollisionEnter', (e: any) => this.onEvent('enter', id, e), this);
    col.on('onCollisionStay', (e: any) => this.onEvent('stay', id, e), this);
    col.on('onCollisionExit', (e: any) => this.onEvent('exit', id, e), this);
  }
  private onEvent(kind: string, id: string, e: any) {
    const other = e?.otherCollider?.node?.name ?? '?';
    const p = this.sheep?.worldPosition;
    const msg = `step=${this.step} ${kind} ${id}<->${other} sheepPos=(${p?.x.toFixed(3)},${p?.y.toFixed(3)},${p?.z.toFixed(3)})`;
    this.events.push(msg); this.diag.log('EVENT', msg);
    if (kind === 'exit') this.contactLedger.delete(other);
  }
  private buildWorld() {
    // camera + light so the run is observable / screenshot-able
    const cam = new Node('Camera'); cam.setPosition(0, 9, 13);
    cam.lookAt(new Vec3(0, 0.5, 0)); this.node.addChild(cam);
    cam.addComponent(Camera);
    const light = new Node('Light'); light.setRotationFromEuler(-50, -30, 0);
    this.node.addChild(light); light.addComponent(DirectionalLight);
    // ground (static) + slope (static, rotated 20 deg)
    this.cube('ground', new Vec3(0, -0.5, 0), new Vec3(40, 1, 20), [90, 160, 90], ERigidBodyType.STATIC);
    const slope = this.cube('slope', new Vec3(-8, 0.8, -4), new Vec3(6, 0.4, 4), [120, 180, 120], ERigidBodyType.STATIC);
    slope.node.setRotationFromEuler(0, 0, 20);
    // capsule character proxy: Dynamic body, motor = setLinearVelocity (no setPosition drive)
    this.sheep = new Node('sheep-proxy'); this.sheep.setPosition(-4, 1.2, 0);
    this.node.addChild(this.sheep);
    const mr = this.sheep.addComponent(MeshRenderer);
    mr.mesh = primitives.createCapsule(0.35, 0.6) as any;
    mr.setMaterial(this.mat(255, 240, 220), 0);
    const cap = this.sheep.addComponent(CapsuleCollider);
    cap.radius = 0.35; cap.cylinderHeight = 0.6;
    this.sheepRb = this.sheep.addComponent(RigidBody);
    this.sheepRb.type = ERigidBodyType.DYNAMIC; this.sheepRb.mass = 5;
    this.sheepRb.useGravity = true; this.sheepRb.linearDamping = 0.05;
    this.sheepRb.angularDamping = 0.9;
    this.watchContacts(this.sheep, 'sheep-proxy');
    // dynamic boxes: 2kg light, 8kg medium (adjudicated fixtures)
    this.boxes.push(this.cube('box2', new Vec3(2, 0.45, 0), new Vec3(0.8, 0.8, 0.8), [200, 150, 80], ERigidBodyType.DYNAMIC, 2));
    this.boxes.push(this.cube('box8', new Vec3(5, 0.45, 0), new Vec3(0.8, 0.8, 0.8), [160, 110, 60], ERigidBodyType.DYNAMIC, 8));
    for (let i = 0; i < 5; i++) // burst sweep targets, staggered thin boxes
      this.boxes.push(this.cube(`sweepT${i + 1}`, new Vec3(2 + i * 0.55, 0.45, 3 + (i % 2) * 0.25),
        new Vec3(0.25, 0.8, 0.8), [220, 90, 90], ERigidBodyType.DYNAMIC, 2));
    // kinematic platform (test D): moved by script velocity, real collider contact
    const plat = this.cube('kinematic-platform', new Vec3(0, 0.4, -4), new Vec3(3, 0.4, 2),
      [90, 120, 220], ERigidBodyType.KINEMATIC, 1);
    this.platform = plat.node; this.platformRb = plat.rb;
    // status label
    const canvas = new Node('Canvas'); this.node.addChild(canvas);
    canvas.addComponent(Canvas); canvas.addComponent(UITransform);
    const ln = new Node('StatusLabel'); canvas.addChild(ln);
    ln.setPosition(-520, 320, 0);
    this.label = ln.addComponent(Label); this.label.fontSize = 20;
    this.label.string = 'D1 physics test: UNVERIFIED (running...)';
    this.diag.log('BUILD', 'world built: ground/slope/sheep-capsule/box2/box8/sweepT1-5/kinematic-platform');
  }

  // ---------- helpers ----------
  private setPhase(p: string) {
    this.phase = p; this.phaseStep = 0;
    this.diag.log('PHASE', `enter ${p} at step=${this.step}`);
    if (p === 'A-motor') this.teleport(new Vec3(-4, 1.2, 0));
    if (p === 'B-brace-script-force') {
      this.braceCases = [
        { name: 'no-brace', active: false, joyX: 0, joyY: 0, expectScale: 1 },
        { name: 'correct', active: true, joyX: -1, joyY: 0, expectScale: 0.2 },
        { name: 'opposite', active: true, joyX: 1, joyY: 0, expectScale: 1 },
        { name: 'perpendicular', active: true, joyX: 0, joyY: 1, expectScale: 1 },
        { name: 'no-direction', active: true, joyX: 0, joyY: 0, expectScale: 1 },
      ]; this.braceIdx = 0; this.setupBraceCase();
    }
    if (p === 'C-dynamic-box') {
      this.teleport(new Vec3(0.6, 1.0, 0));
      const b = this.boxes[0]; this.boxStart.set(b.node.worldPosition);
    }
    if (p === 'D-kinematic-platform') this.teleport(new Vec3(0, 1.4, -4));
    if (p === 'E-burst-sweep') {
      this.teleport(new Vec3(0.4, 1.0, 3.1));
      this.burst = { active: true, dirX: 1, dirZ: 0, hit: new Set(),
        deferred: [], settledOrder: [], stepsLeft: 36 };
    }
    if (p === 'done') this.finish();
  }
  private teleport(p: Vec3) { // fixture reset ONLY (documented exception)
    this.sheep.setPosition(p);
    this.sheepRb.setLinearVelocity(new Vec3(0, 0, 0));
    this.sheepRb.setAngularVelocity(new Vec3(0, 0, 0));
    this.startPos.set(p);
    this.diag.log('TELEPORT', `fixture reset to (${p.x},${p.y},${p.z}) - not a drive method`);
  }
  private vel(): Vec3 { const v = new Vec3(); this.sheepRb.getLinearVelocity(v); return v; }
  private motor(vx: number, vz: number) { // preserve vertical velocity (gravity/jump)
    const v = this.vel();
    this.sheepRb.setLinearVelocity(new Vec3(vx, v.y, vz));
    this.sheepRb.setAngularVelocity(new Vec3(0, 0, 0));
  }
  private setupBraceCase() {
    const c = this.braceCases[this.braceIdx];
    this.teleport(new Vec3(-4, 1.0, 2));
    this.brace = { active: c.active, joyX: c.joyX, joyY: c.joyY };
    this.diag.log('B', `case ${c.name}: brace=${c.active} joy=(${c.joyX},${c.joyY}) expectScale=${c.expectScale}`);
  }
  // Script-generated external force: judged BEFORE applying, applied exactly once.
  // Candidate params (threshold cos<=-0.5, scale 0.2) pending product calibration.
  private applyScriptForce(fx: number, fz: number) {
    const fm = Math.hypot(fx, fz), jm = Math.hypot(this.brace.joyX, this.brace.joyY);
    const cos = fm && jm >= 0.1 ? (fx * this.brace.joyX + fz * this.brace.joyY) / (fm * jm) : 1;
    const effective = this.brace.active && cos <= -0.5;
    const scale = effective ? 0.2 : 1;
    const before = this.vel();
    this.sheepRb.applyImpulse(new Vec3(fx * scale, 0, fz * scale));
    this.diag.log('B', `force=(${fx},${fz}) cos=${cos.toFixed(3)} effective=${effective} scale=${scale} ` +
      `velBefore=(${before.x.toFixed(3)},${before.z.toFixed(3)}) impulseAppliedOnce=true`);
    return scale;
  }
  private finish() {
    this.diag.log('DONE', this.diag.summary());
    console.log(this.diag.exportText());
    if (this.label) this.label.string = `D1 physics: ${this.diag.summary()}\nCopy console log + screenshot for review.`;
  }

  update(dt: number) {
    // Manual WASD override for observation (scripted phases remain the evidence).
    if (this.keys.size) {
      const vx = (this.keys.has(KeyCode.KEY_D) ? 4 : 0) - (this.keys.has(KeyCode.KEY_A) ? 4 : 0);
      const vz = (this.keys.has(KeyCode.KEY_S) ? 4 : 0) - (this.keys.has(KeyCode.KEY_W) ? 4 : 0);
      this.motor(vx, vz); return;
    }
    this.step++; this.phaseStep++;
    const p = this.sheep.worldPosition, v = this.vel();
    if (this.step % 30 === 0)
      this.diag.log('STATE', `phase=${this.phase} step=${this.step} pos=(${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}) ` +
        `vel=(${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}) rbType=${this.sheepRb.type}`);
    switch (this.phase) {
      case 'A-motor': { // drive +x 3s on flat, then stop; check displacement & settle
        if (this.phaseStep <= 180) this.motor(4, 0); else this.motor(0, 0);
        if (this.phaseStep === 240) {
          const dx = p.x - this.startPos.x;
          const ok = dx > 6 && Math.abs(v.x) < 1.5 && p.y > 0.3 && p.y < 1.6;
          this.diag.setVerdict('A-motor', ok ? 'PASS' : 'FAIL',
            `dx=${dx.toFixed(2)} finalVelX=${v.x.toFixed(2)} y=${p.y.toFixed(2)} slope=UNVERIFIED-separate-observation`);
          this.setPhase('B-brace-script-force');
        } break;
      }
      case 'B-brace-script-force': {
        if (this.phaseStep === 30) { // settled, then one script impulse +x (mass 5 => dv=impulse/5)
          const scale = this.applyScriptForce(10, 0);
          const c = this.braceCases[this.braceIdx];
          c.gotScale = scale;
        }
        if (this.phaseStep === 90) {
          const c = this.braceCases[this.braceIdx];
          const dx = p.x - this.startPos.x;
          this.diag.log('B', `case ${c.name} result scale=${c.gotScale} displacement=${dx.toFixed(3)} velX=${v.x.toFixed(3)}`);
          c.ok = c.gotScale === c.expectScale;
          this.braceIdx++;
          if (this.braceIdx < this.braceCases.length) { this.phaseStep = 0; this.setupBraceCase(); }
          else {
            const ok = this.braceCases.every((x: any) => x.ok);
            this.diag.setVerdict('B-brace-script-force', ok ? 'PASS' : 'FAIL',
              this.braceCases.map((x: any) => `${x.name}:${x.gotScale}`).join(','));
            this.setPhase('C-dynamic-box');
          }
        } break;
      }
      case 'C-dynamic-box': { // walk into box2, one script impulse on first contact only
        this.motor(3, 0);
        const b = this.boxes[0];
        const d = Math.hypot(b.node.worldPosition.x - p.x, b.node.worldPosition.z - p.z);
        if (d < 0.85 && !this.contactLedger.has(b.id)) {
          this.contactLedger.add(b.id);
          b.rb.applyImpulse(new Vec3(3, 0, 0)); // candidate impulse, once per contact round
          this.diag.log('C', `first contact ${b.id} mass=${b.mass} impulse=3 appliedOnce=true`);
        }
        if (this.phaseStep === 240) {
          const disp = b.node.worldPosition.x - this.boxStart.x;
          const ok = disp > 0.1;
          this.diag.setVerdict('C-dynamic-box', ok ? 'PASS' : 'FAIL',
            `box2 displacement=${disp.toFixed(3)} ledger=${[...this.contactLedger].join(',')}`);
          this.setPhase('D-kinematic-platform');
        } break;
      }
      case 'D-kinematic-platform': { // platform moves +x under sheep; record only, no intercept claim
        const pp = this.platform.worldPosition;
        if (this.phaseStep <= 180)
          this.platform.setPosition(pp.x + 1.2 * FIXED, pp.y, pp.z);
        if (this.phaseStep % 30 === 0)
          this.diag.log('D', `step=${this.step} platformX=${pp.x.toFixed(3)} sheep=(${p.x.toFixed(3)},${p.y.toFixed(3)}) ` +
            `vel=(${v.x.toFixed(3)},${v.y.toFixed(3)}) events=${this.events.length}`);
        if (this.phaseStep === 240) {
          const carried = p.x - this.startPos.x;
          this.diag.setVerdict('D-kinematic-platform', Math.abs(carried) > 0.05 ? 'PASS' : 'FAIL',
            `sheep carried dx=${carried.toFixed(3)} (observation only; pre-solve intercept NOT claimed)`);
          this.setPhase('E-burst-sweep');
        } break;
      }
      case 'E-burst-sweep': this.burstStep(p); break;
    }
    if (this.label) this.label.string =
      `D1 physics [${this.phase}] step=${this.step}\n${this.diag.summary()}`;
  }

  // Burst: real sweepCapsule per fixed step if present (3.8+ API, signature:
  // sweepCapsule(worldRay, radius, height, orientation, mask, maxDistance, queryTrigger),
  // results in PhysicsSystem.instance.sweepCastResults, invalid after next query).
  // Fallback if absent: segment-vs-AABB analytic probe, labelled NOT physics sweep.
  private burstStep(p: Vec3) {
    if (!this.burst.active) return;
    this.motor(this.burst.dirX * 16, this.burst.dirZ * 16);
    const ps: any = PhysicsSystem.instance;
    let found: { id: string; travel: number }[] = [];
    let source = 'analytic-fallback(NOT-physics)';
    if (ps && typeof ps.sweepCapsule === 'function') {
      const ray = new geometry.Ray(p.x, p.y, p.z, this.burst.dirX, 0, this.burst.dirZ);
      const hit = ps.sweepCapsule(ray, 0.35, 0.6, Quat.IDENTITY, 0xffffffff, 16 * FIXED + 0.4, false);
      const results = hit ? [...(ps.sweepCastResults ?? [])] : [];
      source = 'sweepCapsule';
      found = results.map((r: any) => {
        const hp = r.hitPoint ?? p;
        const travel = (hp.x - p.x) * this.burst.dirX + (hp.z - p.z) * this.burst.dirZ;
        this.diag.log('E', `sweep raw ${r.collider?.node?.name} distance=${r.distance} computedTravel=${travel.toFixed(4)}`);
        return { id: r.collider?.node?.name ?? '?', travel };
      }).filter(t => t.id.startsWith('sweepT'));
    } else {
      for (const b of this.boxes.filter(b => b.id.startsWith('sweepT'))) {
        const bp = b.node.worldPosition;
        const along = (bp.x - p.x) * this.burst.dirX + (bp.z - p.z) * this.burst.dirZ;
        const side = Math.abs((bp.x - p.x) * this.burst.dirZ - (bp.z - p.z) * this.burst.dirX);
        if (along > 0 && along < 16 * FIXED + 0.5 && side < 0.75)
          found.push({ id: b.id, travel: along });
      }
    }
    found.sort((a, b) => a.travel - b.travel || a.id.localeCompare(b.id));
    let settled = 0;
    for (const t of found) {
      if (this.burst.hit.has(t.id)) continue; // dedup within one burst
      if (settled >= 3) { if (!this.burst.deferred.includes(t.id)) this.burst.deferred.push(t.id); continue; }
      this.burst.hit.add(t.id); this.burst.settledOrder.push(t.id); settled++;
      const b = this.boxes.find(x => x.id === t.id);
      if (b) b.rb.applyImpulse(new Vec3(4, 0, 0));
      this.diag.log('E', `settled ${t.id} travel=${t.travel.toFixed(3)} source=${source} step=${this.step}`);
    }
    if (this.burst.deferred.length)
      this.diag.log('E', `deferred to next step: ${this.burst.deferred.join(',')}`);
    this.burst.deferred = [];
    if (--this.burst.stepsLeft <= 0) {
      this.burst.active = false; this.motor(0, 0);
      const ok = this.burst.settledOrder.length >= 3 && source === 'sweepCapsule';
      this.diag.setVerdict('E-burst-sweep', source !== 'sweepCapsule' ? 'UNVERIFIED' : (ok ? 'PASS' : 'FAIL'),
        `source=${source} order=${this.burst.settledOrder.join('>')} dedupSize=${this.burst.hit.size}`);
      this.setPhase('done');
    }
  }
}
