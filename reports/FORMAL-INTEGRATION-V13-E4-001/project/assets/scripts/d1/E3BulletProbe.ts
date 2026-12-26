import { _decorator, Component, PhysicsSystem, RigidBody, Vec3, geometry, Node, BoxCollider } from 'cc';
import { BulletPhysicsPort } from './BulletPhysicsPort';
import { MotionSystem } from './MotionSystem';
const { ccclass } = _decorator;
// E3-TEST probe V1.7 (isolated scene only, never the production sheep root):
// verifies real Bullet behaviour AND the formal RESET chain
// MotionSystem.reset -> MotionCore.executeReset -> BulletPhysicsPort.
// The probe never calls the adapter reset directly. Every required result
// enters one results list; PASS is emitted only when every required check
// is present and true. Any failure, exception, duplicate or timeout = FAIL.
const REQUIRED = [
  'bullet','auto','fixed','bodies-created','raycast-initial-body',
  'vel-write-nonzero','raycast-new-body','raycast-old-not-body',
  'collision-enter','collision-enter-identity','collision-exit',
  'collision-exit-identity','recontact-enter','reset-before-vel-nonzero',
  'reset-before-angvel-nonzero','reset-ok','reset-chain-source-motion',
  'reset-pos-raycast-home','reset-old-not-body','reset-vel-zero',
  'reset-angvel-zero','reset-exit-after','reset-contact-cleaned',
  'bt-global','bt-api','impl-valid','bullet-read-finite',
  'node-bullet-diverge-before-sync','flag-valid-same-frame',
  'flag-survives-sync','bullet-sync-arrives','flag-invalid-next-frame',
  'reset-bullet-pos','reset-bullet-state-zero',
  'reset-fail-closed','reset-fail-safestop','reset-fail-action-rejected',
  'reset-fail-no-physicsfault-latch-recorded',
  'fault-event','fault-latched','fault-safestop','fault-action-rejected',
  'fault-not-auto-cleared',
];
@ccclass('E3BulletProbe')
export class E3BulletProbe extends Component {
  private started = false;
  start() {
    if (this.started) return;
    this.started = true;
    const runId = 'E3-' + Date.now() + '-' + Math.floor(Math.random() * 1e6);
    const log = (...a: any[]) => console.log('[E3]', runId, ...a);
    const results: any[] = [];
    let finalized = false;
    const check = (n: string, c: boolean) => {
      if (results.some((r: any) => r[0] === n)) {
        results.push([n + ':duplicate', false]);
        log('check', n, 'FAIL duplicate');
        return;
      }
      results.push([n, c === true]);
      log('check', n, c ? 'PASS' : 'FAIL');
    };
    const finalize = (why: string) => {
      if (finalized) return;
      finalized = true;
      const present = new Set(results.map((r: any) => r[0]));
      const missing = REQUIRED.filter((n) => !present.has(n));
      const pass = missing.length === 0 && results.every((r: any) => r[1] === true);
      log('finalize', why, 'missing', JSON.stringify(missing));
      log('E3-RESULT', pass ? 'PASS' : 'FAIL', JSON.stringify(results));
    };
    const phase = (name: string, fn: () => void) => () => {
      if (finalized) return;
      try { fn(); } catch (e) {
        // fixed reason only: never read or interpolate the exception object
        log('exception', name);
        check('exception-' + name, false);
        finalize('exception-' + name);
      }
    };
    try {
      const ps: any = PhysicsSystem.instance;
      log('probe-version', 'V1.7.1', 'engineId', ps?.physicsEngineId, 'auto', ps?.autoSimulation,
        'fixed', ps?.fixedTimeStep, 'world', ps?.physicsWorld?.constructor?.name);
      check('bullet', ps?.physicsWorld?.constructor?.name === 'BulletWorld'); // 3.8.6 has no physicsEngineId (run1 log: undefined, world=BulletWorld)
      check('auto', ps?.autoSimulation === true);
      check('fixed', Math.abs((ps?.fixedTimeStep || 0) - 1 / 60) < 0.001);
      const bt: any = (globalThis as any).Bullet;
      log('bt-global', !!bt, 'api',
        typeof bt?.CollisionObject_getWorldTransform,
        typeof bt?.Transform_getOrigin, !!bt?.HEAPF32);
      check('bt-global', !!bt);
      check('bt-api', typeof bt?.CollisionObject_getWorldTransform === 'function'
        && typeof bt?.Transform_getOrigin === 'function' && !!bt?.HEAPF32);

      const home = { x: 0, y: 2, z: 0 };
      const ground = new Node('E3Ground');
      ground.setWorldPosition(0, -0.5, 0);
      const gc = ground.addComponent(BoxCollider);
      gc.size = new Vec3(20, 1, 20);
      this.node.parent?.addChild(ground);
      const body = new Node('E3Body');
      body.setWorldPosition(home.x, home.y, home.z);
      const bc = body.addComponent(BoxCollider);
      bc.size = new Vec3(1, 1, 1);
      const rb = body.addComponent(RigidBody);
      rb.mass = 1;
      (rb as any).allowSleep = false; // probe body must not sleep through phases
      this.node.parent?.addChild(body);
      log('bodies-created', body.name, ground.name);
      check('bodies-created', !!rb && !!bc && !!gc);
      const impl = (rb as any).body?.impl;
      log('impl', impl);
      check('impl-valid', typeof impl === 'number' && Number.isFinite(impl) && impl > 0);
      // Independent static probe body for Node/Bullet divergence + flag
      // semantics; isolated from collision/RESET phases.
      const sNode = new Node('E3StaticProbe');
      sNode.setWorldPosition(5, 2, 5);
      const sc = sNode.addComponent(BoxCollider);
      sc.size = new Vec3(1, 1, 1);
      const sRb = sNode.addComponent(RigidBody);
      (sRb as any).type = 2; // ERigidBodyType.STATIC; mass=0 is rejected by 3.8.6
      this.node.parent?.addChild(sNode);

      const enterOthers: any[] = [];
      const exitOthers: any[] = [];
      bc.on('onCollisionEnter', (e: any) => {
        enterOthers.push(e?.otherCollider ?? null);
        log('collision-enter', e?.otherCollider?.node?.name, 'count', enterOthers.length);
      });
      bc.on('onCollisionExit', (e: any) => {
        exitOthers.push(e?.otherCollider ?? null);
        log('collision-exit', e?.otherCollider?.node?.name, 'count', exitOthers.length);
      });

      // Physical query by collider identity, not by node name or position.
      const rayCollider = (x: number, z: number): any => {
        const r = new geometry.Ray(x, 5, z, 0, -1, 0);
        const hit = ps.raycastClosest(r, 0xffffffff, 20, false);
        return hit ? (ps.raycastClosestResult?.collider ?? null) : null;
      };
      const linVel = () => { const v = new Vec3(); rb.getLinearVelocity(v); return v; };
      const angVel = () => { const v = new Vec3(); rb.getAngularVelocity(v); return v; };
      const mag = (v: Vec3) => Math.hypot(v.x, v.y, v.z);

      // Body joins the physics world after start; raycast on a later tick
      // at its then-current column (run1: same-frame raycast missed).
      this.scheduleOnce(phase('init-ray', () => {
        const p0 = body.worldPosition;
        log('raycast-initial-pos', p0.x, p0.y, p0.z);
        check('raycast-initial-body', rayCollider(p0.x, p0.z) === bc);
      }), 0.05);
      rb.setLinearVelocity(new Vec3(2, 0, 0));
      rb.setAngularVelocity(new Vec3(0, 3, 0));
      const vWrite = linVel();
      log('vel-after-write', vWrite.x, vWrite.y, vWrite.z);
      check('vel-write-nonzero', mag(vWrite) > 0.5);

      // Formal chain assembly. Probe-only neutral action params: gameplay
      // speeds/gains are zeroed so no adjudicated OPEN-14 value is enabled here and
      // nothing here is a production configuration. cooldownMs=650 is the
      // frozen D1 value. ProductionAssembly/ProductionConfig are untouched.
      const port = new BulletPhysicsPort(body, rb, (t: string, m: string) => log('port', t, m));
      const system = new MotionSystem({
        viewport: { w: 1280, h: 720 },
        physics: port,
        actionParams: {
          qiMax: 100, qiInitial: 0, topHitEnabled: false, topHitGains: [0], gainFloor: 0, burstCost: 40,
          braceDrainPerSec: 0, cooldownMs: 650, lightDirDotExclusive: 0,
          mediumDirDotMin: 0.5, mediumSpeedMin: 3.0, burstMs: 320, recoverMs: 400,
          moveSpeed: 0, jumpVel: 0, burstSpeed: 0,
        },
      });
      system.world.safePoint = { ...home };
      system.world.start = { ...home };
      log('chain-assembled', 'MotionSystem->MotionCore->BulletPhysicsPort',
        'paramsSource=e3-probe-only-not-production');

      const probePort = new BulletPhysicsPort(sNode, sRb,
        (t: string, m: string) => log('probe-port', t, m));
      const closeTo = (a: any, x: number, y: number, z: number) => !!a
        && Math.abs(a.x - x) < 0.05 && Math.abs(a.y - y) < 0.05 && Math.abs(a.z - z) < 0.05;
      // Phase S: independent Bullet read + real hasChangedFlags semantics.
      this.scheduleOnce(phase('S', () => {
        const before = probePort.readBulletPosition();
        log('bullet-read-before', JSON.stringify(before));
        check('bullet-read-finite', !!before
          && [before.x, before.y, before.z].every(Number.isFinite));
        sNode.setWorldPosition(7, 2, 5);
        const flagSameFrame = (sNode as any).hasChangedFlags;
        const diverged = probePort.readBulletPosition();
        log('node-pos', 7, 2, 5, 'bullet-before-sync', JSON.stringify(diverged),
          'flag', flagSameFrame);
        check('node-bullet-diverge-before-sync', !!diverged && Math.abs(diverged.x - 5) < 0.05 && Math.abs(diverged.z - 5) < 0.05);
        check('flag-valid-same-frame', !!flagSameFrame);
        ps.syncSceneToPhysics();
        const flagAfterSync = (sNode as any).hasChangedFlags;
        const arrived = probePort.readBulletPosition();
        log('bullet-after-sync', JSON.stringify(arrived), 'flag', flagAfterSync);
        check('flag-survives-sync', !!flagAfterSync);
        check('bullet-sync-arrives', closeTo(arrived, 7, 2, 5));
      }), 0.5);
      this.scheduleOnce(phase('S2', () => {
        const flagNext = (sNode as any).hasChangedFlags;
        log('flag-next-frame', flagNext);
        check('flag-invalid-next-frame', !flagNext);
      }), 0.9);

      let oldContact = { x: 0, z: 0 };
      let exitBeforeReset = 0;
      let enterBeforeLift = 0;

      // Phase A: body fell, slid, contacted ground. New position must hit
      // the target collider; the old (home) column must no longer hit it.
      this.scheduleOnce(phase('A', () => {
        const p = body.worldPosition;
        log('pos-phaseA', p.x, p.y, p.z, 'enter', enterOthers.length);
        check('raycast-new-body', rayCollider(p.x, p.z) === bc);
        check('raycast-old-not-body', p.x > 0.75 && rayCollider(home.x, home.z) !== bc);
        check('collision-enter', enterOthers.length >= 1);
        check('collision-enter-identity', enterOthers.includes(gc));
        enterBeforeLift = enterOthers.length;
        (rb as any).wakeUp?.();
        // Separate physically (upward velocity, no teleport) to force Exit,
        // then gravity brings it back for a second contact before RESET.
        rb.setLinearVelocity(new Vec3(0, 5, 0));
        rb.setAngularVelocity(new Vec3(0, 0, 0));
        log('probe-lift-velocity', 'vy=5');
      }), 1.2);

      // Phase B: Exit must have fired with the ground as otherCollider.
      this.scheduleOnce(phase('B', () => {
        log('phaseB', 'enter', enterOthers.length, 'exit', exitOthers.length);
        check('collision-exit', exitOthers.length >= 1);
        check('collision-exit-identity', exitOthers.includes(gc));
      }), 2.0);

      // Phase C: re-contact established; prove non-zero velocities, then
      // RESET only through the formal MotionSystem chain.
      this.scheduleOnce(phase('C', () => {
        const p = body.worldPosition;
        oldContact = { x: p.x, z: p.z };
        log('pos-phaseC', p.x, p.y, p.z, 'enter', enterOthers.length, 'exit', exitOthers.length);
        check('recontact-enter', enterOthers.length > enterBeforeLift && enterOthers[enterOthers.length - 1] === gc);
        exitBeforeReset = exitOthers.length;
        (rb as any).wakeUp?.();
        rb.setLinearVelocity(new Vec3(1.5, 0, 0));
        rb.setAngularVelocity(new Vec3(0, 2.5, 0));
        const vBefore = linVel();
        const aBefore = angVel();
        log('vel-before-reset', vBefore.x, vBefore.y, vBefore.z,
          'angvel-before-reset', aBefore.x, aBefore.y, aBefore.z);
        check('reset-before-vel-nonzero', mag(vBefore) > 0.5);
        check('reset-before-angvel-nonzero', mag(aBefore) > 0.5);
        port.syncPosition(); // refresh backup position before formal reset
        const res: any = system.reset('local');
        log('reset-result', JSON.stringify(res));
        check('reset-ok', !!res && res.ok === true);
        const chain = (port as any).writeLog as any[];
        const resetWrites = chain.filter((w: any) => w.op === 'hardReset');
        log('port-write-log', JSON.stringify(chain), 'violations', (port as any).violations);
        check('reset-chain-source-motion',
          resetWrites.length >= 1 && resetWrites.every((w: any) => w.source === 'Motion')
          && (port as any).violations === 0);
        // reset-pos-raycast-home is checked in phase D: same-frame raycast
        // after teleport misses before the next physics step (run1 evidence).
        check('reset-old-not-body', rayCollider(oldContact.x, oldContact.z) !== bc);
        const vAfter = linVel();
        const aAfter = angVel();
        log('vel-after-reset', vAfter.x, vAfter.y, vAfter.z,
          'angvel-after-reset', aAfter.x, aAfter.y, aAfter.z);
        check('reset-vel-zero', mag(vAfter) < 0.05);
        check('reset-angvel-zero', mag(aAfter) < 0.05);
        const bulletAfterReset = port.readBulletPosition();
        const snapAfterReset = port.snapshotState();
        log('bullet-after-reset', JSON.stringify(bulletAfterReset),
          'snap', JSON.stringify(snapAfterReset));
        check('reset-bullet-pos', closeTo(bulletAfterReset, home.x, home.y, home.z));
        check('reset-bullet-state-zero', !!snapAfterReset
          && Math.hypot(snapAfterReset.velocity.x, snapAfterReset.velocity.y,
            snapAfterReset.velocity.z) < 0.05
          && Math.hypot(snapAfterReset.angularVelocity.x,
            snapAfterReset.angularVelocity.y, snapAfterReset.angularVelocity.z) < 0.05);
      }), 3.4);

      // Phase D: old contact must be gone in the physics world: an Exit
      // against the ground after RESET, old column free of the target,
      // home column holding the target.
      this.scheduleOnce(phase('D', () => {
        const exitAfter = exitOthers.length > exitBeforeReset
          && exitOthers.slice(exitBeforeReset).includes(gc);
        const oldFree = rayCollider(oldContact.x, oldContact.z) !== bc;
        const homeHit = rayCollider(home.x, home.z) === bc;
        log('phaseD', 'exitBeforeReset', exitBeforeReset, 'exitNow', exitOthers.length,
          'exitAfter', exitAfter, 'oldFree', oldFree, 'homeHit', homeHit);
        check('reset-pos-raycast-home', homeHit);
        check('reset-exit-after', exitAfter);
        check('reset-contact-cleaned', exitAfter && oldFree && homeHit);
      }), 4.6);

      // Phase E: TEST-INJECT sync failure; formal reset must fail closed.
      this.scheduleOnce(phase('E', () => {
        const origSync = ps.syncSceneToPhysics.bind(ps);
        log('TEST-INJECT', 'syncSceneToPhysics-throw');
        ps.syncSceneToPhysics = () => { throw new Error('e3-test-inject'); };
        let resFail: any = null;
        try { resFail = system.reset('local'); } finally {
          ps.syncSceneToPhysics = origSync;
        }
        log('reset-fail-result', JSON.stringify(resFail),
          'mode', (system as any).am.mode, 'physicsFault', system.physicsFault);
        check('reset-fail-closed', !!resFail && resFail.ok === false);
        check('reset-fail-safestop', (system as any).am.mode === 'safeStop');
        const rej: any = (system as any).am.requestJump(system.stepCount, Date.now());
        log('reset-fail-action', JSON.stringify(rej));
        check('reset-fail-action-rejected', !!rej && rej.ok === false);
        // Honest record: this path does not latch physicsFault today.
        check('reset-fail-no-physicsfault-latch-recorded',
          system.physicsFault === false);
      }), 5.4);

      // Phase F: TEST-INJECT velocity read failure -> physicsFault latch.
      this.scheduleOnce(phase('F', () => {
        const origGet = rb.getLinearVelocity.bind(rb);
        log('TEST-INJECT', 'getLinearVelocity-throw-once');
        (rb as any).getLinearVelocity = () => { throw new Error('e3-test-inject'); };
        let events: any[] = [];
        try { events = system.step(16.7, Date.now()); } finally {
          (rb as any).getLinearVelocity = origGet;
        }
        log('fault-events', JSON.stringify(events),
          'physicsFault', system.physicsFault, 'mode', (system as any).am.mode);
        check('fault-event', events.some((e: any) => e.type === 'physics-read-failed'));
        check('fault-latched', system.physicsFault === true);
        check('fault-safestop', (system as any).am.mode === 'safeStop');
        const rej2: any = (system as any).am.requestJump(system.stepCount, Date.now());
        check('fault-action-rejected', !!rej2 && rej2.ok === false);
        system.onFocusLost('e3-probe');
        system.step(16.7, Date.now());
        log('fault-after-lifecycle', system.physicsFault);
        check('fault-not-auto-cleared', system.physicsFault === true);
        finalize('complete');
      }), 6.2);

      // Watchdog: anything missing by now is a FAIL, never a silent PASS.
      this.scheduleOnce(() => finalize('timeout'), 9.5);
    } catch (e) {
      log('exception', 'start');
      check('exception-start', false);
      finalize('exception-start');
    }
  }
}
