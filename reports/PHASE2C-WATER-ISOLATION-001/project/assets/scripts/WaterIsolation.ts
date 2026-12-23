// YLJ-PHASE2C-WATER-ISOLATION-001 isolated Creator E3 fixture.
// Real Bullet. progress01 (WaterCore) is the only writable authority
// source; gate/water/platform/state/lock are derived read-only and the
// platform node Y is set every frame as a pure function of progress01
// (no incremental accumulation). Platform = KINEMATIC RigidBody moved
// by transform (official Cocos kinematic/elevator method), carrying the
// dynamic capsule by real Bullet contact friction only: no parenting,
// no sheep teleport, no sheep velocity writes for carrying (Reset
// recovery excepted and logged). WASD+Space = isolation test controls,
// NOT the formal joystick. STANDBY on load (never auto-runs):
// G = SCRIPTED-INPUT state-chain check, then manual boarding;
// T = Reset-on-platform cycle (five preconditions first), R = Reset,
// B = export log. All numbers TEST-ONLY from WATER_CONFIG.
import { _decorator, Component, Node, Vec3, RigidBody, BoxCollider,
  CapsuleCollider, PhysicsSystem, ERigidBodyType, Label, Canvas,
  DirectionalLight, MeshRenderer, utils, Material, Color, input, Input,
  EventKeyboard, KeyCode, ICollisionEvent, ITriggerEvent, VERSION,
  PhysicsMaterial, AudioSource, AudioClip, resources } from 'cc';
import { WaterCore, WATER_CONFIG, ResetSequencer, checkPlatformPreconditions, checkStableStand, checkResetSafety,
  ContactStepCounter, checkStuck, SampleGate, resetWaitDecision, GearSoundGate } from './WaterCore';
const { ccclass } = _decorator;
const GROUND = 1, SHEEP = 2, PLATFORM = 4, TRIGGER = 8;
const HOME = new Vec3(WATER_CONFIG.home.x, WATER_CONFIG.home.y, WATER_CONFIG.home.z);
@ccclass('WaterIsolation')
export class WaterIsolation extends Component {
  private runId = 'WATER-' + new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)
    + '-' + Math.floor(Math.random() * 0xffff).toString(16).padStart(4, '0');
  private logs: string[] = []; private seq = 0; private nowMs = 0;
  private core = new WaterCore(WATER_CONFIG, s => this.log('CORE', s));
  private sheep!: Node; private sheepRb!: RigidBody; private sheepCol!: CapsuleCollider;
  private platform!: Node; private waterVis!: Node; private gateVis!: Node;
  private gearVis!: Node; private label!: Label; private stateLabel!: Label;
  private keys = new Set<number>(); private built = false;
  private inputOpen = true; private resetting = false; private resetHalted = false;
  private sequencer: ResetSequencer | null = null;
  private resetWaitActive = false; private resetWaitElapsed = 0; private resetReason = ''; private resetOldGen = 0;
  // R4: Reset settle wait bounded by physics steps (render frames only
  // as fallback if manual stepping unavailable), max 45 steps.
  private resetWaitStartStep = 0; private resetWaitMaxSteps = 45;
  private resetSeq = 0; private cycleCount = 0; private done = false;
  private autoActive = false; private autoPhase = ''; private autoPhaseMs = 0;
  private autoRepeatDone = false;
  private contactSeen = new Map<string, number>();
  private platformContactStartMs: number | null = null;
  // R2-1: consecutive contact counted ONLY per manual Bullet fixed step.
  private contactCounter = new ContactStepCounter();
  private platformContactFlag = false; private physicsAcc = 0;
  private physicsStepTotal = 0; private manualStepOk = true;
  private boardingSource = 'none'; private stableLogged = false;
  private marksCrossed = new Set<number>();
  private sampleGate = new SampleGate();
  private gearAudio: AudioSource | null = null; private gearClipLoaded = false;
  private gearSoundGate = new GearSoundGate(600);
  private resetTeleportRetries = 0; private resetTeleportChecked = false; private lastBlockedLogMs = 0; private jumpQueued = false;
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
      r: number, g: number, b: number, group: number, mask: number,
      type: ERigidBodyType = ERigidBodyType.STATIC, friction = 0.8) {
    const n = new Node(name); n.setPosition(x, y, z); this.node.addChild(n);
    const mr = n.addComponent(MeshRenderer); mr.mesh = this.boxMesh(sx, sy, sz);
    mr.setMaterial(this.mat(r, g, b), 0);
    const col = n.addComponent(BoxCollider); col.size = new Vec3(sx, sy, sz);
    const pm = new PhysicsMaterial(); pm.friction = friction; pm.restitution = 0; col.material = pm;
    const rb = n.addComponent(RigidBody); rb.type = type;
    rb.mass = type === ERigidBodyType.DYNAMIC ? 1 : 0; rb.useGravity = false;
    (rb as any).allowSleep = false; this.setGM(col, group, mask);
    this.log('BUILD', `${name} type=${type} pos=(${x},${y},${z}) size=(${sx},${sy},${sz}) friction=${friction} TEST-ONLY`);
    return { n, rb, col };
  }
  private visual(name: string, x: number, y: number, z: number, sx: number, sy: number, sz: number,
      r: number, g: number, b: number) {
    const n = new Node(name); n.setPosition(x, y, z); this.node.addChild(n);
    const mr = n.addComponent(MeshRenderer); mr.mesh = this.boxMesh(sx, sy, sz);
    mr.setMaterial(this.mat(r, g, b), 0);
    this.log('BUILD', `${name} VISUAL-ONLY no collider pos=(${x},${y},${z}) size=(${sx},${sy},${sz}) TEST-ONLY`);
    return n;
  }
  private logEnv(where: string) {
    const ps: any = PhysicsSystem.instance;
    const u = (x: any) => x === undefined || x === null ? 'UNAVAILABLE' : x;
    this.log('ENV', `where=${where} runId=${this.runId} engineVersion=${u(VERSION)} creatorExpected=3.8.6 physicsEnable=${u(ps?.enable)} physicsWorld=${u(ps?.physicsWorld?.constructor?.name)} fixedTimeStep=${u(ps?.fixedTimeStep)} maxSubSteps=${u(ps?.maxSubSteps)} autoSimulation=${u(ps?.autoSimulation)} gravity=${u(ps?.gravity?.y)} scene=WaterIsolation package=ylj-phase2c-water.zip packageHashRuntime=UNAVAILABLE packageHashRecordedIn=VERSION-MANIFEST+CURRENT-STATUS runtimeHead=UNAVAILABLE gitStatus=UNAVAILABLE`);
  }
  onLoad() {
    const ps: any = PhysicsSystem.instance;
    try { if (ps) { ps.enable = true; ps.gravity = new Vec3(0, -WATER_CONFIG.gravity, 0);
      // R2-1 manual fixed stepping: each ps.step(fixed) == one Bullet
      // physics step, counted exactly. Render frames never count.
      ps.fixedTimeStep = 1 / 60; ps.autoSimulation = false;
      // R3+R4: manual stepping pipeline syncSceneToPhysics -> step ->
      // emitEvents (contact dispatch). syncAfterEvents is NOT a public
      // Creator 3.8.6 PhysicsSystem API (repo reports 11/50 api-missing;
      // R3 E3 log syncAfterEvents=undefined blocked stepping entirely):
      // step() itself writes node transforms back, so syncAfterEvents
      // is OPTIONAL typeof-guarded only (old adapter precedent).
      // Missing a REQUIRED api => fail-closed fallback below.
      this.manualStepOk = typeof ps.step === 'function'
        && typeof ps.syncSceneToPhysics === 'function'
        && typeof ps.emitEvents === 'function';
      if (!this.manualStepOk) { ps.autoSimulation = true; }
    } }
    catch (e) { this.log('ENV', `physics setup threw ${e}`); }
    this.logEnv('onLoad');
    this.log('PHYSICS-STEP-MODE', this.manualStepOk
      ? 'manual fixed stepping autoSimulation=false fixedTimeStep=1/60 maxStepsPerFrame=3 pipeline=syncSceneToPhysics->step(fixed,fixed,1)->emitEvents->syncAfterEvents(optional,non-public) contactSteps counted per Bullet step only'
      : `BLOCKED manual-step API missing step=${typeof ps?.step} syncSceneToPhysics=${typeof ps?.syncSceneToPhysics} emitEvents=${typeof ps?.emitEvents} syncAfterEventsOptional=${typeof ps?.syncAfterEvents}: autoSimulation fallback, contactSteps will NOT count, stable判定 fail-closed`);
    const P = WATER_CONFIG.platform, G = WATER_CONFIG.gear;
    this.box('GroundSafety', 0, -0.5, 0, 24, 1, 10, 110, 190, 95, GROUND, SHEEP);
    this.box('StartPad', HOME.x, 0.01, 0, 2, 0.02, 2, 150, 200, 140, GROUND, SHEEP);
    this.box('DockStep', 2.2, 0.35, 0, 1.2, 0.7, 2.4, 170, 160, 130, GROUND, SHEEP);
    this.box('HighLedge', 7.4, 1.15, 0, 3.6, 2.3, 2.4, 140, 175, 120, GROUND, SHEEP);
    const plat = this.box('Platform', P.x, this.core.platformCenterY, P.z,
      P.halfX * 2, P.thickness, P.halfZ * 2, 90, 140, 220, PLATFORM, SHEEP,
      ERigidBodyType.KINEMATIC, 1.0);
    this.platform = plat.n;
    this.waterVis = this.visual('WaterSurface', 4.5, this.core.waterY - 0.05, 0, 7, 0.1, 4.4, 60, 140, 230);
    this.gateVis = this.visual('GatePanel', 9.4, 1.3, 0, 0.3, 2.6, 3, 120, 90, 60);
    this.visual('GatePostL', 9.4, 1.8, -1.7, 0.4, 3.6, 0.4, 100, 80, 55);
    this.visual('GatePostR', 9.4, 1.8, 1.7, 0.4, 3.6, 0.4, 100, 80, 55);
    this.gearVis = this.visual('GearWheel', G.visualX, G.visualY, G.visualZ, G.visualHalfX * 2, G.visualHalfY * 2, G.visualHalfZ * 2, 200, 160, 60);
    this.visual('GearPost', G.visualX, 0.4, G.visualZ, 0.25, 0.8, 0.25, 120, 100, 70);
    WATER_CONFIG.marksY.forEach((m, i) =>
      this.visual(`WaterMark${i + 1}`, 1.2, m, -2.6, 0.7, 0.08, 0.15, 240, 240, 240));
    this.visual('MarkPost', 1.2, 1.0, -2.7, 0.15, 2.2, 0.15, 90, 90, 90);
    const trig = new Node('GearTrigger'); trig.setPosition(G.x, 0.8, G.z); this.node.addChild(trig);
    const tcol = trig.addComponent(BoxCollider);
    tcol.size = new Vec3(G.triggerHalfX * 2, 1.6, G.triggerHalfZ * 2);
    tcol.isTrigger = true; this.setGM(tcol, TRIGGER, SHEEP);
    tcol.on('onTriggerEnter', this.onTrigEnter, this);
    tcol.on('onTriggerStay', this.onTrigStay, this);
    tcol.on('onTriggerExit', this.onTrigExit, this);
    this.log('BUILD', `GearTrigger size=(1.6,1.6,1.6) pos=(${G.x},0.8,${G.z}) GearWheel visual pos=(${G.visualX},${G.visualY},${G.visualZ}) size=(${G.visualHalfX * 2},${G.visualHalfY * 2},${G.visualHalfZ * 2}) ALIGNED centreXZ triggerHalf=(${G.triggerHalfX},${G.triggerHalfZ}) validHalf=(${G.validHalfX},${G.validHalfZ}) maxCenterY=${G.maxCenterY} TEST FIXTURE W1 progress01=0`);
    this.sheep = new Node('Sheep'); this.sheep.setPosition(HOME); this.node.addChild(this.sheep);
    const vis = new Node('SheepVisual'); this.sheep.addChild(vis);
    const mr = vis.addComponent(MeshRenderer); mr.mesh = this.boxMesh(0.7, 0.7, 0.9);
    mr.setMaterial(this.mat(250, 246, 230), 0);
    this.sheepCol = this.sheep.addComponent(CapsuleCollider);
    this.sheepCol.radius = WATER_CONFIG.capsuleRadius;
    (this.sheepCol as any).cylinderHeight = WATER_CONFIG.capsuleCylinderHeight;
    const spm = new PhysicsMaterial(); spm.friction = 0.8; spm.restitution = 0;
    this.sheepCol.material = spm;
    this.sheepRb = this.sheep.addComponent(RigidBody);
    this.sheepRb.type = ERigidBodyType.DYNAMIC; this.sheepRb.mass = WATER_CONFIG.mass;
    (this.sheepRb as any).allowSleep = false; (this.sheepRb as any).useCCD = true;
    (this.sheepRb as any).linearDamping = 0; this.sheepRb.angularFactor = new Vec3(0, 0, 0);
    this.setGM(this.sheepCol, SHEEP, GROUND | PLATFORM | TRIGGER);
    this.sheepCol.on('onCollisionEnter', this.onSheepCollision, this);
    this.sheepCol.on('onCollisionStay', this.onSheepCollision, this);
    this.sheepCol.on('onCollisionExit', this.onSheepCollisionExit, this);
    const cam = this.node.parent?.getChildByName('Main Camera');
    if (cam) { cam.setPosition(1, 11, 14); cam.setRotationFromEuler(-42, 0, 0); }
    const ln = new Node('Light'); this.node.addChild(ln); ln.setRotationFromEuler(-50, -30, 0);
    ln.addComponent(DirectionalLight);
    const canvas = new Node('Canvas'); this.node.addChild(canvas); canvas.addComponent(Canvas);
    const lnode = new Node('Status'); canvas.addChild(lnode); lnode.setPosition(-340, 300, 0);
    this.label = lnode.addComponent(Label); this.label.fontSize = 24;
    const snode = new Node('StateStatus'); canvas.addChild(snode); snode.setPosition(-340, 255, 0);
    this.stateLabel = snode.addComponent(Label); this.stateLabel.fontSize = 28;
    this.label.string = 'STANDBY: press G (scripted state chain), then manual board + T x3; WASD+Space; R reset; B log';
    input.on(Input.EventType.KEY_DOWN, (e: EventKeyboard) => this.onKeyDown(e));
    input.on(Input.EventType.KEY_UP, (e: EventKeyboard) => this.keys.delete(e.keyCode));
    // R6 gear mechanical sound: real clip from resources, loaded once.
    // Load failure is logged AUDIO-LOAD-FAIL and sound never claimed.
    const audioNode = new Node('GearAudio'); this.node.addChild(audioNode);
    this.gearAudio = audioNode.addComponent(AudioSource);
    this.gearAudio.loop = false; this.gearAudio.volume = 1;
    resources.load('audio/gear-mechanical', AudioClip, (err: any, clip: AudioClip) => {
      if (err || !clip) {
        this.gearClipLoaded = false;
        this.log('AUDIO-LOAD-FAIL', `path=audio/gear-mechanical err=${err?.message ?? err ?? 'null-clip'} mechanical sound NOT available, do not claim sound pass`);
        return;
      }
      if (this.gearAudio) this.gearAudio.clip = clip;
      this.gearClipLoaded = true;
      this.log('AUDIO-LOAD-OK', `path=audio/gear-mechanical durationSec=${(clip as any).getDuration?.() ?? 'UNAVAILABLE'} clipLoaded=true`);
    });
    this.built = true;
    this.log('STANDBY', `loaded, NOT auto-running. Press G. sheep=(${HOME.x},${HOME.y},0) gear=(${G.x},0) platform=(${P.x},0) topLow=${WATER_CONFIG.platformLowTopY} topHigh=${WATER_CONFIG.platformHighTopY} transitionSec=${WATER_CONFIG.transitionSec} TEST FIXTURE W1`);
  }
  private onKeyDown(e: EventKeyboard) {
    const kc = e.keyCode;
    if (kc === KeyCode.KEY_B) { this.exportLog(); return; }
    if (kc === KeyCode.KEY_G) { if (!this.autoActive && !this.resetting) this.startAuto(); return; }
    if (kc === KeyCode.KEY_R) {
      if (this.autoActive) { this.autoActive = false; this.log('AUTO-CANCEL', 'manual R cancelled scripted sequence'); }
      this.resetAll('manual-R'); return;
    }
    if (kc === KeyCode.KEY_T) { this.platformResetCycle(); return; }
    if (!this.inputOpen || this.resetHalted) {
      if (this.nowMs - this.lastBlockedLogMs > 500) {
        this.lastBlockedLogMs = this.nowMs;
        this.log('INPUT-BLOCKED', `key=${kc} inputOpen=${this.inputOpen} halted=${this.resetHalted} ignored`);
      }
      return;
    }
    this.keys.add(kc);
    if (kc === KeyCode.SPACE) this.jumpQueued = true;
  }
  // ---- gear trigger: contact only sends a request event ----
  private onTrigEnter(ev: ITriggerEvent) { this.gearEvaluate(ev, 'ENTER'); }
  private onTrigStay(ev: ITriggerEvent) { this.gearEvaluate(ev, 'STAY'); }
  private gearEvaluate(ev: ITriggerEvent, via: string) {
    const other = (ev as any).otherCollider?.node as Node;
    if (!other || other.name !== 'Sheep' || this.resetting) return;
    const p = this.sheep.worldPosition;
    const before = this.core.acceptedCount;
    const r = via === 'ENTER' ? this.core.enter(p.x, p.y, p.z) : this.core.stay(p.x, p.y, p.z);
    if (r.ok || via === 'ENTER') {
      this.log('TRIGGER-' + via, `sheep=(${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}) ok=${r.ok} reason=${r.reason} ${this.core.snapshot()}`);
    }
    if (this.core.acceptedCount > before) {
      // Minimal feedback (design 14 A-class): gear visual turns one notch
      // and locks, pure visual, no collider change, no push force.
      this.gearVis.setRotationFromEuler(0, 0, 30);
      this.log('TRIGGER-ACCEPTED', `gear visual locked 30deg (pure visual) ${this.core.snapshot()}`);
      this.playGearSound();
      this.label.string = 'Water rising: run east, dock step, jump onto platform, stand stable';
    }
  }
  // R6: called ONLY from the acceptedCount-increase branch of
  // gearEvaluate (valid ordinary contact accepted once). Graze,
  // repeat and TRANSITION requests never reach here. Gate prevents
  // overlap; unloaded clip logs skip, never fakes playback.
  private playGearSound() {
    const r = this.gearSoundGate.tryPlay(this.nowMs, this.gearClipLoaded && !!this.gearAudio?.clip);
    if (!r.ok) {
      this.log('AUDIO-SKIP', `reason=${r.reason} clipLoaded=${this.gearClipLoaded} plays=${this.gearSoundGate.plays} skipped=${this.gearSoundGate.skipped}`);
      return;
    }
    try {
      this.gearAudio!.playOneShot(this.gearAudio!.clip!, 1);
      this.log('AUDIO-PLAY', `gear mechanical one-shot acceptedCount=${this.core.acceptedCount} plays=${this.gearSoundGate.plays} clipLoaded=true (audible check is human-ear E3)`);
    } catch (e) {
      this.log('AUDIO-LOAD-FAIL', `playOneShot threw ${e} mechanical sound NOT played`);
    }
  }
  private onTrigExit(ev: ITriggerEvent) {
    const other = (ev as any).otherCollider?.node as Node;
    if (!other || other.name !== 'Sheep') return;
    this.core.exit();
    this.log('TRIGGER-EXIT', this.core.snapshot());
  }
  // ---- real Bullet contact tracking (carrying evidence) ----
  private onSheepCollision(ev: ICollisionEvent) {
    const other = (ev as any).otherCollider?.node as Node;
    if (!other) return;
    const first = !this.contactSeen.has(other.name)
      || this.nowMs - (this.contactSeen.get(other.name) ?? 0) > 200;
    this.contactSeen.set(other.name, this.nowMs);
    if (other.name === 'Platform') this.platformContactFlag = true;
    if (other.name === 'Platform' && first && !this.resetting) {
      this.platformContactStartMs = this.nowMs; this.contactCounter.clear();
      this.boardingSource = this.autoActive ? 'scripted' : 'manual';
      this.stableLogged = false;
      const p = this.sheep.worldPosition; const v = this.vel();
      this.log('CONTACT-BEGIN', `with=Platform source=${this.boardingSource} sheep=(${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}) vel=(${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}) platformTopY=${this.core.platformTopY.toFixed(3)} ${this.core.snapshot()}`);
    }
  }
  private onSheepCollisionExit(ev: ICollisionEvent) {
    const other = (ev as any).otherCollider?.node as Node;
    if (!other) return;
    this.contactSeen.delete(other.name);
    if (other.name === 'Platform') {
      this.platformContactFlag = false; this.contactCounter.clear();
    }
    if (other.name === 'Platform' && !this.resetting) {
      const dur = this.platformContactStartMs === null ? 0
        : (this.nowMs - this.platformContactStartMs) / 1000;
      this.log('CONTACT-END', `with=Platform contactSec=${dur.toFixed(2)} ${this.core.snapshot()}`);
      this.platformContactStartMs = null; this.contactCounter.clear(); this.boardingSource = 'none';
    }
  }
  private vel(): Vec3 { const v = new Vec3(); this.sheepRb.getLinearVelocity(v); return v; }
  private platformContactNow(): boolean {
    const seen = this.contactSeen.get('Platform');
    return seen !== undefined && this.nowMs - seen <= 150;
  }
  private platformContactSec(): number {
    return this.platformContactStartMs === null ? 0
      : (this.nowMs - this.platformContactStartMs) / 1000;
  }
  private grounded(): boolean {
    const p = this.sheep.worldPosition; const v = this.vel();
    const bottom = p.y - (WATER_CONFIG.capsuleCylinderHeight / 2 + WATER_CONFIG.capsuleRadius);
    const tops: Record<string, number> = { GroundSafety: 0, StartPad: 0.02,
      DockStep: 0.7, HighLedge: 2.3, Platform: this.core.platformTopY };
    for (const name of Object.keys(tops)) {
      const seen = this.contactSeen.get(name);
      if (seen !== undefined && this.nowMs - seen <= 150
        && bottom <= tops[name] + 0.15 && v.y <= 0.6) return true;
    }
    return false;
  }
  // Platform Y is a pure function of progress01 (derived), set directly;
  // no incremental accumulation, X/Z never change (no drift/rotation).
  private syncPlatformFromDerived() {
    this.platform.setWorldPosition(WATER_CONFIG.platform.x, this.core.platformCenterY, WATER_CONFIG.platform.z);
  }
  private syncDerivedVisuals() {
    this.syncPlatformFromDerived();
    this.waterVis.setPosition(4.5, this.core.waterY - 0.05, 0);
    this.gateVis.setPosition(9.4, 1.3 + this.core.gateOpen01 * 2.2, 0);
  }
  // ---- G scripted state-chain check (SCRIPTED-INPUT only) ----
  private startAuto() {
    if (this.core.progress01 > 0) {
      this.log('AUTO-REJECT', 'progress01>0, press R reset before G');
      this.label.string = 'Press R first, then G';
      return;
    }
    this.logEnv('startAuto');
    this.autoActive = true; this.autoRepeatDone = false;
    this.autoPhase = 'graze-out'; this.autoPhaseMs = this.nowMs;
    this.label.string = 'AUTO scripted: side-graze negative, then gear trigger; do not touch keys';
    this.log('AUTO', 'SCRIPTED-INPUT state chain started: graze negative (z=1.0 line) -> align -> gear trigger -> repeat-contact reject -> wait W2 -> manual boarding prompt. Script only injects WASD keys; physics/trigger are real.');
  }
  private scriptKeys(dx: number, dz: number) {
    const set = (kc: number, on: boolean) => { on ? this.keys.add(kc) : this.keys.delete(kc); };
    set(KeyCode.KEY_A, dx < 0); set(KeyCode.KEY_D, dx > 0);
    set(KeyCode.KEY_W, dz < 0); set(KeyCode.KEY_S, dz > 0);
  }
  private autoStep() {
    const p = this.sheep.worldPosition; const G = WATER_CONFIG.gear;
    const phaseAge = (this.nowMs - this.autoPhaseMs) / 1000;
    const goto = (phase: string) => {
      this.autoPhase = phase; this.autoPhaseMs = this.nowMs;
      this.log('AUTO-PHASE', `SCRIPTED-INPUT phase=${phase} sheep=(${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}) ${this.core.snapshot()}`);
    };
    if (phaseAge > 20 && this.autoPhase !== 'wait-w2') {
      this.autoActive = false; this.scriptKeys(0, 0);
      const tv = this.vel();
      this.log('AUTO-TIMEOUT', `phase=${this.autoPhase} age=${phaseAge.toFixed(1)}s sheep=(${p.x.toFixed(3)},${p.y.toFixed(3)},${p.z.toFixed(3)}) vel=(${tv.x.toFixed(3)},${tv.y.toFixed(3)},${tv.z.toFixed(3)}) physicsStepTotal=${this.physicsStepTotal} contactSteps=${this.contactCounter.steps} contacts=[${[...this.contactSeen.keys()].join(',')}] scripted sequence stopped, sample INVALID for auto chain; manual play still possible, press B to export`);
      this.label.string = 'AUTO timeout: press B export log and send back';
      return;
    }
    switch (this.autoPhase) {
      case 'graze-out': // z=1.0 line: capsule grazes trigger, centre outside valid zone
        if (p.z < 0.95 && p.x < G.x - 1.5) this.scriptKeys(0, 1);
        else if (p.x < G.x + 1.8) this.scriptKeys(1, p.z < 0.95 ? 1 : 0);
        else goto('graze-back');
        break;
      case 'graze-back':
        if (p.x > HOME.x + 0.5) this.scriptKeys(-1, 0);
        else goto('align');
        break;
      case 'align':
        if (p.z > 0.1) this.scriptKeys(0, -1);
        else goto('trigger');
        break;
      case 'trigger':
        this.scriptKeys(1, 0);
        if (this.core.progress01 > 0) goto('repeat-check');
        break;
      case 'repeat-check': // walk west out, east back into gear during TRANSITION
        if (!this.autoRepeatDone) {
          if (p.x > G.x - 1.6) this.scriptKeys(-1, 0);
          else { this.autoRepeatDone = true; this.log('AUTO-REPEAT', 'SCRIPTED-INPUT re-entering gear during TRANSITION, expect REPEAT reject'); }
        } else if (p.x < G.x + 0.2) this.scriptKeys(1, 0);
        else goto('park-west');
        break;
      case 'park-west': // R4: park outside trigger (no REPEAT flood,
        // stationary before AUTO-DONE / manual boarding)
        if (p.x > G.x - 1.6) this.scriptKeys(-1, 0);
        else goto('wait-w2');
        break;
      case 'wait-w2':
        this.scriptKeys(0, 0);
        if (this.core.state === 'W2') {
          this.autoActive = false;
          this.log('AUTO-DONE', `SCRIPTED-INPUT state chain finished ${this.core.snapshot()} accepted=${this.core.acceptedCount} rejected=[${this.core.rejected.join(',')}]`);
          this.label.string = 'AUTO done: MANUAL board platform (dock step + Space jump), stand stable, press T';
        }
        break;
    }
  }
  // ---- T: Reset-on-platform cycle with five preconditions ----
  private platformResetCycle() {
    if (this.resetting || this.resetHalted) {
      this.log('RESET-ON-PLATFORM-INVALID', `resetting=${this.resetting} halted=${this.resetHalted}`);
      return;
    }
    const p = this.sheep.worldPosition; const v = this.vel();
    const av = new Vec3(); this.sheepRb.getAngularVelocity(av);
    const bottom = p.y - (WATER_CONFIG.capsuleCylinderHeight / 2 + WATER_CONFIG.capsuleRadius);
    // Precondition (5): pre-Reset readings logged before judging.
    this.log('PRE-RESET-READINGS', `sheep=(${p.x.toFixed(3)},${p.y.toFixed(3)},${p.z.toFixed(3)}) vel=(${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}) angVel=(${av.x.toFixed(3)},${av.y.toFixed(3)},${av.z.toFixed(3)}) platformTopY=${this.core.platformTopY.toFixed(3)} contactNow=${this.platformContactNow()} contactSec=${this.platformContactSec().toFixed(2)} boardingSource=${this.boardingSource} ${this.core.snapshot()}`);
    const check = checkPlatformPreconditions({
      progress01: this.core.progress01,
      boardedNormally: this.boardingSource === 'manual',
      contactNow: this.platformContactNow(),
      contactSec: this.platformContactSec(), contactSteps: this.contactCounter.steps,
      playerVel: { x: v.x, y: v.y, z: v.z },
      platformVelY: this.core.riseSpeed,
      sheepBottomY: bottom, platformTopY: this.core.platformTopY,
      sheepX: p.x, sheepZ: p.z, readingsLogged: true,
    });
    this.log('PRECONDITIONS', `ok=${check.ok} invalid=[${check.invalidReasons.join(',') || 'none'}] stableSec>=${WATER_CONFIG.stableSec} contactSteps=${this.contactCounter.steps}>=${WATER_CONFIG.stableMinContactSteps} bottomGapRange=[${WATER_CONFIG.stableBottomGapMin},${WATER_CONFIG.stableBottomGapMax}] supportMargin=${WATER_CONFIG.stableSupportMargin} velTol=${WATER_CONFIG.stableVelTol} TEST-ONLY frozen`);
    if (!check.ok) {
      this.log('RESET-ON-PLATFORM-INVALID', `preconditions not met [${check.invalidReasons.join(',')}], sample INVALID not counted, Reset NOT executed; board manually, stand stable on raised platform, press T again`);
      this.label.string = 'INVALID: not stable on raised platform yet; board + stand stable, then T';
      return;
    }
    this.log('RESET-ON-PLATFORM-BEGIN', `cycle=${this.cycleCount + 1}/3 preconditions PASS, executing Reset nine steps`);
    this.resetAll('platform-T', true);
  }
  // R5: single teleport call site. Clear velocity, move node, wake,
  // then syncSceneToPhysics IMMEDIATELY in the same synchronous block
  // (R4 relied on next stepPhysics sync; 3rd cycle af82 the Bullet
  // body stayed on the platform x=4.414 and fell with it). Logs
  // posBefore/nodeAfter/sync so one log proves or refutes the sync.
  private teleportSheepHome(tag: string) {
    const before = this.sheep.worldPosition;
    const vBefore = this.vel();
    this.sheepRb.setLinearVelocity(new Vec3(0, 0, 0));
    this.sheepRb.setAngularVelocity(new Vec3(0, 0, 0));
    this.sheep.setWorldPosition(HOME.x, HOME.y, HOME.z);
    this.sheep.setRotationFromEuler(0, 0, 0);
    try { (this.sheepRb as any).wakeUp?.(); } catch (e) { /* best-effort */ }
    const ps: any = PhysicsSystem.instance;
    let sync = 'unavailable';
    if (this.manualStepOk && typeof ps?.syncSceneToPhysics === 'function') {
      ps.syncSceneToPhysics(); sync = 'called';
    }
    const after = this.sheep.worldPosition;
    this.log('RESET-TELEPORT-SYNC', `tag=${tag} posBefore=(${before.x.toFixed(3)},${before.y.toFixed(3)},${before.z.toFixed(3)}) velBefore=(${vBefore.x.toFixed(2)},${vBefore.y.toFixed(2)},${vBefore.z.toFixed(2)}) nodeAfter=(${after.x.toFixed(3)},${after.y.toFixed(3)},${after.z.toFixed(3)}) syncSceneToPhysics=${sync} physicsStepTotal=${this.physicsStepTotal} retries=${this.resetTeleportRetries}`);
  }
  // ---- Reset nine steps (design 16) ----
  private resetAll(reason: string, isPlatformCycle = false) {
    if (!this.built || this.resetting) return;
    if (this.resetHalted) { this.log('RESET-BLOCKED', 'previous Reset FAILED and halted; stop test, press B export'); return; }
    const resetId = ++this.resetSeq;
    const s = new ResetSequencer(); this.sequencer = s; s.begin();
    this.resetting = true; this.resetReason = reason;
    const step = (name: string, detail: string) => {
      const r = s.complete(name);
      this.log('RESET-STEP', `resetId=${resetId} step=${name} ok=${r.ok} ${detail}`);
      return r.ok;
    };
    this.log('RESET-BEGIN', `resetId=${resetId} reason=${reason} platformCycle=${isPlatformCycle} ${this.core.snapshot()}`);
    // 1 stop input
    this.inputOpen = false; this.autoActive = false;
    step('STOP-INPUT', 'player input closed until step 9');
    // 2 invalidate old timers/callbacks/transactions by generation
    this.resetOldGen = this.core.generation;
    this.core.bumpGeneration();
    step('INVALIDATE-OLD', `oldGen=${this.resetOldGen} newGen=${this.core.generation}`);
    // 3 clear residual input/action state; qi ledger untouched (OPEN)
    this.keys.clear(); this.jumpQueued = false;
    step('CLEAR-ACTION-STATE', 'keys/jump cleared; qi ledger untouched (qi economy OPEN, no ledger in fixture)');
    // 4 clear linear/angular velocity FIRST, then go home, same
    // synchronous block: no physics step runs between, so no residual
    // velocity can cross a Bullet simulation at the safe start.
    this.resetTeleportRetries = 0; this.resetTeleportChecked = false;
    this.teleportSheepHome('reset-step4');
    step('CLEAR-VELOCITY-GO-HOME', `cleared before move, RESET-TELEPORT to safe start (${HOME.x},${HOME.y},0) + immediate syncSceneToPhysics (R5), not carrying evidence`);
    // 5 single water write
    this.core.resetWriteZero();
    step('WRITE-PROGRESS-ZERO', this.core.snapshot());
    // 6 derived back to W1 (platform/water/gate follow progress01=0)
    this.syncDerivedVisuals();
    this.gearVis.setRotationFromEuler(0, 0, 0);
    this.marksCrossed.clear();
    this.platformContactStartMs = null; this.contactCounter.clear(); this.platformContactFlag = false; this.boardingSource = 'none';
    this.contactSeen.clear();
    step('DERIVED-TO-W1', `platformCenterY=${this.platform.worldPosition.y.toFixed(3)} derivedCenterY=${this.core.platformCenterY.toFixed(3)} waterY=${this.core.waterY.toFixed(3)} gateOpen01=${this.core.gateOpen01} RESET-SYNC platform to low (not carrying evidence)`);
    // 7 wait for Bullet sync + settle: sheep drops ~0.05m from HOME to
    // rest; judging on first ground contact caught vy=-0.667 and
    // RESET-FAILED a normal recovery (R3 E3). Poll until ground contact
    // AND velocities inside the SAME safety thresholds (not relaxed),
    // min 2 / max 45 physics steps; timeout still goes to safety判定
    // (fail-closed RESET-FAILED, never force-unlock).
    try { this.gearAudio?.stop(); } catch (e) { /* best-effort */ }
    this.gearSoundGate.clear();
    this.resetWaitActive = true; this.resetWaitElapsed = 0;
    this.resetWaitStartStep = this.physicsStepTotal;
    this.log('RESET-WAIT-SYNC', `resetId=${resetId} waiting settle min2/max${this.resetWaitMaxSteps} physicsSteps ground+linVel<0.35+vy>-0.5+angVel<0.35, input stays closed`);
  }
  private finishReset() {
    const s = this.sequencer; if (!s) return;
    const resetId = this.resetSeq;
    const step = (name: string, detail: string) => {
      const r = s.complete(name);
      this.log('RESET-STEP', `resetId=${resetId} step=${name} ok=${r.ok} ${detail}`);
      return r.ok;
    };
    step('WAIT-SYNC', `waitedFrames=${this.resetWaitElapsed} Bullet state synced`);
    // Fault-injection probe: a callback from the old generation must be
    // discarded and must not move progress01.
    const probe = this.core.tick(1, this.resetOldGen);
    this.log('STALE-PROBE', `FAULT-INJECTION-PROBE oldGen tick discarded=${probe.discarded} progress01=${this.core.progress01}`);
    // 8 safety check: EVERY item enters final判定 (R1 P0-03)
    const p = this.sheep.worldPosition; const v = this.vel();
    const av = new Vec3(); this.sheepRb.getAngularVelocity(av);
    const groundContact = ['GroundSafety', 'StartPad'].some(n => {
      const seen = this.contactSeen.get(n);
      return seen !== undefined && this.nowMs - seen <= 150;
    });
    const stuckCheck = checkStuck({ x: p.x, y: p.y, z: p.z },
      this.platform.worldPosition.y);
    const safety = checkResetSafety({
      playerPos: { x: p.x, y: p.y, z: p.z },
      playerVel: { x: v.x, y: v.y, z: v.z },
      playerAngVel: { x: av.x, y: av.y, z: av.z },
      groundContact,
      platformCenterY: this.platform.worldPosition.y,
      progress01: this.core.progress01, waterY: this.core.waterY,
      gateOpen01: this.core.gateOpen01, platformTopY: this.core.platformTopY,
      staleDiscarded: probe.discarded,
      generation: this.core.generation, oldGeneration: this.resetOldGen,
      inputOpen: this.inputOpen,
      stuck: stuckCheck.stuck, stuckDetail: stuckCheck.detail,
    });
    this.log('RESET-SAFETY', `resetId=${resetId} safe=${safety.safe} failed=[${safety.failedChecks.join(',') || 'none'}] sheep=(${p.x.toFixed(3)},${p.y.toFixed(3)},${p.z.toFixed(3)}) vel=(${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}) angVel=(${av.x.toFixed(3)},${av.y.toFixed(3)},${av.z.toFixed(3)}) groundContact=${groundContact} stuck=${stuckCheck.stuck} stuckDetail=${stuckCheck.detail} platformCenterY=${this.platform.worldPosition.y.toFixed(3)} inputOpen=${this.inputOpen}`);
    if (!safety.safe) {
      s.fail('SAFETY-CHECK', `failed=[${safety.failedChecks.join(',')}]`);
      this.resetting = false; this.resetHalted = true; this.inputOpen = false;
      this.log('RESET-FAILED', `resetId=${resetId} SAFETY-CHECK failed=[${safety.failedChecks.join(',')}] ${this.core.snapshot()} STOP TEST, input stays closed, press B export`);
      this.label.string = 'RESET FAILED: stop, press B export log and send back';
      return;
    }
    step('SAFETY-CHECK', `all checks pass failed=[] sheep=(${p.x.toFixed(3)},${p.y.toFixed(3)},${p.z.toFixed(3)}) groundContact=${groundContact} stuck=${stuckCheck.stuck} stuckDetail=${stuckCheck.detail} penetration/hover/fall checks in checkResetSafety`);
    // 9 open input
    step('OPEN-INPUT', 'input reopened, next W1->W2 round may start');
    this.resetting = false; this.inputOpen = true;
    const isCycle = this.resetReason === 'platform-T';
    if (isCycle) this.cycleCount++;
    this.log('RESET-COMPLETE', `resetId=${resetId} reason=${this.resetReason} cyclesDone=${this.cycleCount}/3 ${this.core.snapshot()}`);
    if (isCycle && this.cycleCount >= 3) {
      this.done = true;
      this.log('DONE', `Reset-on-platform 3/3 cycles complete, accepted=${this.core.acceptedCount} totalAccepted=${this.core.totalAccepted} rejected=[${this.core.rejected.join(',')}] exporting final log`);
      this.label.string = 'DONE 3/3 cycles: log auto-downloaded, send it back';
      this.exportLog();
    } else if (isCycle) {
      this.label.string = `Cycle ${this.cycleCount}/3 done: walk east hit gear, board platform, stand stable, press T`;
    } else {
      this.label.string = 'Reset done: walk east hit gear, board platform, stand stable, press T';
    }
  }
  private exportLog() {
    this.log('EXPORT', `lines=${this.logs.length} runId=${this.runId}`);
    try {
      const blob = new Blob([this.logs.join('\n')], { type: 'text/plain;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `water-log-${this.runId}.txt`; a.click(); URL.revokeObjectURL(a.href);
    } catch (e) { this.log('EXPORT', `download failed ${e}; copy Console`); }
  }
  // R2-1 + R3: manual Bullet fixed stepping, FULL pipeline per step.
  // Accumulator capped at 3 steps per render frame (spiral guard;
  // excess time dropped, logged in SAMPLE via physicsStepTotal).
  // Per step: core tick + derived platform Y -> syncSceneToPhysics
  // (pushes kinematic platform / Reset teleport transforms; sheep node
  // was written back by step() last step, so no stale drag)
  // -> step(fixed,fixed,1) exactly one Bullet step (writes node
  // transforms back) -> emitEvents (contact/trigger dispatch) ->
  // optional syncAfterEvents if present (non-public in 3.8.6, R4).
  // Omitting emitEvents was the 2026-12-23 E3 AUTO-TIMEOUT root cause;
  // requiring syncAfterEvents was the R3 E3 BLOCKED root cause.
  private stepPhysics(dt: number) {
    const ps: any = PhysicsSystem.instance;
    if (!this.manualStepOk || !ps) { if (!this.resetting) this.core.tick(dt); return; }
    const fixed = ps.fixedTimeStep > 0 ? ps.fixedTimeStep : 1 / 60;
    this.physicsAcc = Math.min(this.physicsAcc + dt, fixed * 3);
    while (this.physicsAcc >= fixed) {
      this.physicsAcc -= fixed;
      if (!this.resetting) this.core.tick(fixed);
      this.syncDerivedVisuals();
      ps.syncSceneToPhysics();
      ps.step(fixed, fixed, 1);
      ps.emitEvents();
      if (typeof ps.syncAfterEvents === 'function') ps.syncAfterEvents();
      this.physicsStepTotal++;
      this.contactCounter.onPhysicsStep(this.platformContactFlag && !this.resetting);
    }
  }
  update(dt: number) {
    if (!this.built) return;
    this.nowMs += dt * 1000;
    // R3 pre-step logic FIRST (script keys + movement velocity), then
    // manual physics steps consume them in the same frame.
    if (this.autoActive && !this.resetting) this.autoStep();
    // Player movement: isolation WASD. Horizontal velocity written only
    // when there is input (or to stop on ground); while standing on the
    // platform with no input, script writes NO velocity at all, so the
    // vertical carrying is purely Bullet contact. vy always preserved.
    if (this.inputOpen && !this.resetting) {
      let dx = 0, dz = 0;
      if (this.keys.has(KeyCode.KEY_A)) dx -= 1;
      if (this.keys.has(KeyCode.KEY_D)) dx += 1;
      if (this.keys.has(KeyCode.KEY_W)) dz -= 1;
      if (this.keys.has(KeyCode.KEY_S)) dz += 1;
      const v = this.vel();
      if (dx !== 0 || dz !== 0) {
        const len = Math.hypot(dx, dz);
        try { (this.sheepRb as any).wakeUp?.(); } catch (e) { /* best-effort */ }
        this.sheepRb.setLinearVelocity(new Vec3(
          dx / len * WATER_CONFIG.walkSpeed, v.y, dz / len * WATER_CONFIG.walkSpeed));
      } else if (this.grounded() && !this.platformContactNow()
        && (Math.abs(v.x) > 0.01 || Math.abs(v.z) > 0.01)) {
        this.sheepRb.setLinearVelocity(new Vec3(0, v.y, 0));
      }
      if (this.jumpQueued) {
        this.jumpQueued = false;
        if (this.grounded()) {
          const v2 = this.vel();
          try { (this.sheepRb as any).wakeUp?.(); } catch (e) { /* best-effort */ }
          this.sheepRb.setLinearVelocity(new Vec3(v2.x, WATER_CONFIG.jumpVel, v2.z));
          this.log('JUMP', `vy=${WATER_CONFIG.jumpVel} TEST-ONLY isolation control`);
        }
      }
    }
    this.stepPhysics(dt);
    this.syncDerivedVisuals();
    // R4 Reset settle poll AFTER physics steps (fresh readings):
    // finish only when ground contact + velocities inside safety
    // thresholds, or bounded wait expires (then safety判定 decides).
    if (this.resetWaitActive) {
      this.resetWaitElapsed++;
      const waitedSteps = this.manualStepOk
        ? this.physicsStepTotal - this.resetWaitStartStep
        : this.resetWaitElapsed;
      const groundSeen = ['GroundSafety', 'StartPad'].some(n => {
        const seen = this.contactSeen.get(n);
        return seen !== undefined && this.nowMs - seen <= 150;
      });
      const v = this.vel();
      const av = new Vec3(); this.sheepRb.getAngularVelocity(av);
      // R5: prove teleport reached Bullet on first steps; if body is
      // still far from HOME (af82 x=4.414), bounded retry re-teleport
      // + immediate sync inside the SAME 45-step wait (max 2, at
      // waitedSteps>=3 then >=10). Safety判定/thresholds unchanged:
      // still failing after retries => RESET-FAILED fail-closed.
      const tp = this.sheep.worldPosition;
      if (!this.resetTeleportChecked && waitedSteps >= 1) {
        this.resetTeleportChecked = true;
        this.log('RESET-TELEPORT-CHECK', `waitedSteps=${waitedSteps} sheep=(${tp.x.toFixed(3)},${tp.y.toFixed(3)},${tp.z.toFixed(3)}) home=(${HOME.x},${HOME.y},0) physicsStepTotal=${this.physicsStepTotal}`);
      }
      if (this.resetTeleportRetries < 2
        && waitedSteps >= 3 + this.resetTeleportRetries * 7
        && (Math.abs(tp.x - HOME.x) > 0.5 || Math.abs(tp.z - HOME.z) > 0.5)) {
        this.resetTeleportRetries++;
        this.log('RESET-TELEPORT-RETRY', `retry=${this.resetTeleportRetries}/2 waitedSteps=${waitedSteps} sheep=(${tp.x.toFixed(3)},${tp.y.toFixed(3)},${tp.z.toFixed(3)}) still far from HOME, re-teleport+sync`);
        this.contactSeen.clear();
        this.teleportSheepHome(`retry-${this.resetTeleportRetries}`);
      }
      const resetSettled = groundSeen
        && Math.hypot(v.x, v.y, v.z) < 0.35 && v.y > -0.5
        && Math.hypot(av.x, av.y, av.z) < 0.35;
      // R6: manual mode bound is real physics steps ONLY (render
      // frames at 120/240Hz must not finish early); frame fallback
      // only when manual stepping unavailable. Poll stays active
      // until the decision finishes (never stops with the counter).
      const waitDecision = resetWaitDecision({
        manualStepOk: this.manualStepOk, waitedSteps,
        waitedFrames: this.resetWaitElapsed, settled: resetSettled,
        minSteps: 2, maxSteps: this.resetWaitMaxSteps });
      if (waitDecision.finish) {
        this.log('RESET-WAIT-SETTLE', `waitedSteps=${waitedSteps} waitedFrames=${this.resetWaitElapsed} settled=${resetSettled} ground=${groundSeen} vel=(${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}) physicsStepTotal=${this.physicsStepTotal} manualStepOk=${this.manualStepOk} finishReason=${waitDecision.reason}`);
        this.resetWaitActive = false; this.finishReset();
      }
    }
    // Water marks crossing readout (environment signal vs progress01)
    WATER_CONFIG.marksY.forEach((m, i) => {
      if (!this.marksCrossed.has(i) && this.core.waterY >= m && this.core.progress01 > 0) {
        this.marksCrossed.add(i);
        this.log('MARK-CROSSED', `mark${i + 1} y=${m} waterY=${this.core.waterY.toFixed(3)} progress01=${this.core.progress01.toFixed(4)}`);
      }
    });
    // Stable-stand readout (once per boarding)
    if (this.platformContactNow() && !this.stableLogged
      && this.platformContactSec() >= WATER_CONFIG.stableSec) {
      const p = this.sheep.worldPosition; const v = this.vel();
      const bottom = p.y - (WATER_CONFIG.capsuleCylinderHeight / 2 + WATER_CONFIG.capsuleRadius);
      const stableCheck = checkStableStand({
        contactNow: true, contactSec: this.platformContactSec(),
        contactSteps: this.contactCounter.steps,
        playerVel: { x: v.x, y: v.y, z: v.z }, platformVelY: this.core.riseSpeed,
        sheepBottomY: bottom, platformTopY: this.core.platformTopY,
        sheepX: p.x, sheepZ: p.z });
      const stable = stableCheck.ok;
      if (stable) {
        this.stableLogged = true;
        this.log('STABLE-STAND', `contactSec=${this.platformContactSec().toFixed(2)} sheep=(${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}) vel=(${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}) platformVelY=${this.core.riseSpeed.toFixed(3)} bottomGap=${(bottom - this.core.platformTopY).toFixed(3)} contactSteps=${this.contactCounter.steps} physicsStepTotal=${this.physicsStepTotal} ${this.core.snapshot()}`);
        if (this.core.state === 'W2') this.label.string = 'Stable on raised platform: press T (Reset cycle)';
      }
    }
    // R5 SAMPLE gate: 0.5s while auto/transition/moving, 5s heartbeat
    // when stationary on raised platform (af82 flood), immediate on
    // state-key change, stopped when halted/done. Suppressed count in
    // each SAMPLE keeps evidence volume auditable.
    {
      const p = this.sheep.worldPosition; const v = this.vel();
      const stationary = this.core.state === 'W2' && this.platformContactNow()
        && Math.hypot(v.x, v.y, v.z) < 0.1;
      const sampleActive = this.autoActive || this.core.state === 'TRANSITION'
        || this.platformContactNow();
      const sampleKey = `${this.autoPhase || 'none'}|${this.core.state}|${this.platformContactNow()}|${this.stableLogged}|${stationary}`;
      if (this.sampleGate.shouldSample(this.nowMs, sampleKey, sampleActive,
        this.resetHalted || this.done, stationary ? 5000 : 500)) {
      const awake = (() => { try { return (this.sheepRb as any).isAwake?.(); }
        catch (e) { return 'ERR'; } })();
      this.log('SAMPLE', `sheep=(${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}) vel=(${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}) awake=${awake} autoPhase=${this.autoPhase || 'none'} platformNodeY=${this.platform.worldPosition.y.toFixed(3)} contact=${this.platformContactNow()} contactSec=${this.platformContactSec().toFixed(2)} contactSteps=${this.contactCounter.steps} physicsStepTotal=${this.physicsStepTotal} suppressedSamples=${this.sampleGate.suppressed} ${this.core.snapshot()}`);
      }
    }
    this.stateLabel.string = `STATE=${this.core.state} progress=${this.core.progress01.toFixed(2)} cycle=${this.cycleCount}/3`;
  }
}
