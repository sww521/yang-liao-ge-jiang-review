// S3-NEXT-MOVE D1 real-input isolation. Player joystick (touch/mouse)
// drives the sheep through real Bullet steps; NO auto route. WASD is a
// labelled keyboard stand-in only. R=reset, B=export log, Space=
// jump INTERFACE-ONLY. All numbers TEST-ONLY / NOT-FROZEN.
// Reuses S3-02-02 proven foundation code (group order, Reset verify,
// applied/next input, VisualRoot facing) in a NEW independent project.
import { _decorator, Component, Node, Vec3, RigidBody, BoxCollider,
  CapsuleCollider, PhysicsSystem, ERigidBodyType, Label, Canvas,
  DirectionalLight, MeshRenderer, utils, Material, Color, input, Input,
  EventKeyboard, EventTouch, EventMouse, KeyCode, VERSION, PhysicsMaterial,
  resources, Prefab, instantiate, SkeletalAnimation, Graphics, UITransform,
  game, Game, Camera, Layers, view, sys } from 'cc';
import { FOUNDATION_CONFIG as C, mapInputToWorld, smoothFactor,
  WriteOwnership, requestD1Action, facingYawDeg, ContactTracker,
  checkResetState, RESET_TOLERANCES } from './FoundationCore';
import { AppliedInputTracker, stepRangeLabel } from './FoundationInput';
import { evaluateGroupMask, EXPECTED_SHEEP_GROUP_MASK,
  EXPECTED_CUBE_GROUP_MASK, GroupMask } from './FoundationGroup';
import { JoystickState, MOVE_CONFIG, octantName } from './MoveCore';
import { LogExportSession } from './LogExportCore';
const { ccclass } = _decorator;
const GROUND = 1, SHEEP = 2, PROP = 4;
@ccclass('FoundationIsolation')
export class FoundationIsolation extends Component {
  private runId = 'MOVE-' + new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)
    + '-' + Math.floor(Math.random() * 0xffff).toString(16).padStart(4, '0');
  private logs: string[] = []; private seq = 0; private nowMs = 0;
  private ownership = new WriteOwnership();
  private physicsRoot!: Node; private visualRoot!: Node; private sheepRb!: RigidBody;
  private cube!: Node; private sheepCol!: CapsuleCollider; private cubeCol!: BoxCollider;
  private groupMaskFirstStepDone = false; private groupMaskOk = false;
  private cubeHome = new Vec3(2.6, 0.51, 0.4);
  private label!: Label; private keys = new Set<number>();
  private contacts = new ContactTracker();
  private physicsStepCount = 0; private stepAcc = 0; private manualStepOk = false;
  private resetTx = 0;
  private resetPending: { why: string; tx: number; startStep: number; syncOk: boolean;
    done: (ok: boolean, reason?: string) => void } | null = null;
  private modelLoaded = false; private idlePlaying = false;
  private joy = new JoystickState();
  private inputTracker = new AppliedInputTracker();
  private canvas!: Node; private knob!: Node; private convertRejectLogged = false;
  private visualYaw = 180;
  private octants = new Set<string>();
  private counts = { begin: 0, end: 0, cancel: 0, clear: 0, reset: 0, resetOk: 0 };
  private maxSpeed = 0; private wallHits = 0; private lastMoveLogMs = -9999;
  private lastApplied = { x: 999, y: 999 };
  private stopWatch: { atMs: number; pos: Vec3 } | null = null;
  private hideSeen = false; private fatalStage = ''; private updateFailLogged = false;
  private meshFailLogged = false; private materialFailLogged = false; private materialOkLogged = false;
  private pendingMaterials: { mr: MeshRenderer; rgb: number[]; name: string }[] = [];
  private materialRetry = 0; private materialApplied = false; private inputRegistered = false; private showSeen = false; private exportCount = 0;
  private logButton = { x: 0, y: 0, w: 150, h: 72 };
  // R6 LOG export panel state (export layer only; movement untouched)
  private exportSession: LogExportSession | null = null;
  private exportPanel!: Node; private exportLabel!: Label;
  private exportButtons: { name: string; x: number; y: number; w: number; h: number }[] = [];
  private resetButton = { x: 0, y: 0, w: 150, h: 72 };
  private log(tag: string, msg: string) {
    const line = `[${this.runId}] [${++this.seq}] [${tag}] t=${this.nowMs.toFixed(0)}ms ${msg}`;
    this.logs.push(line); console.log(line);
  }
  private mat(r: number, g: number, b: number): Material | null {
    // WeChat R3 evidence (2026-12-23): initialize({effectName:
    // 'builtin-standard'}) + setProperty succeeded (MATERIAL-OK), then
    // MeshRenderer.setMaterial threw inside the engine PSO rebuild:
    // Cannot read properties of undefined (reading 'localSetLayout'),
    // aborting onLoad at stage=boxes (no ground/sheep/camera/UI logic
    // beyond fallback). Editor preview works. So: create materials
    // only in start() (pipeline ready), prefer builtin-unlit (fewest
    // passes/layouts), and validate passes[0].localSetLayout exists
    // BEFORE setMaterial; an invalid material is never attached.
    for (const effectName of ['builtin-unlit', 'builtin-standard']) {
      try {
        const m = new Material(); m.initialize({ effectName });
        const passes = (m as any).passes;
        if (!passes?.length || !passes[0]?.localSetLayout) {
          this.log('MATERIAL-INVALID', `effect=${effectName} passes=${passes?.length ?? 'none'} localSetLayout=${!!passes?.[0]?.localSetLayout} not-attached`);
          continue;
        }
        m.setProperty('mainColor', new Color(r, g, b, 255));
        if (!this.materialOkLogged) { this.materialOkLogged = true;
          this.log('MATERIAL-OK', `effect=${effectName} passes=${passes.length} localSetLayout=true`); }
        return m;
      } catch (e) {
        this.log('MATERIAL-FAIL', `effect=${effectName} unavailable err=${e} stack=${(e as any)?.stack ?? 'n/a'} fallback=${effectName === 'builtin-unlit' ? 'builtin-standard' : 'no-material'}`);
      }
    }
    this.materialFailLogged = true;
    return null;
  }
  private queueMaterial(mr: MeshRenderer, rgb: number[], name: string) {
    this.pendingMaterials.push({ mr, rgb, name });
  }
  // Deferred material attach: runs in start() and retries a bounded
  // number of times from update(). A failure here is logged with
  // stack and never aborts scene/physics/UI construction.
  private applyPendingMaterials() {
    if (this.materialApplied || this.pendingMaterials.length === 0) return;
    let ok = 0, fail = 0;
    const remaining: typeof this.pendingMaterials = [];
    for (const item of this.pendingMaterials) {
      const material = this.mat(item.rgb[0], item.rgb[1], item.rgb[2]);
      if (!material) { fail++; remaining.push(item); continue; }
      try { item.mr.setMaterial(material, 0); ok++; }
      catch (e) { fail++; remaining.push(item);
        this.log('MATERIAL-SET-FAIL', `name=${item.name} err=${e} stack=${(e as any)?.stack ?? 'n/a'}`); }
    }
    this.pendingMaterials = remaining;
    this.log('MATERIAL-APPLY', `attempt=${this.materialRetry + 1} ok=${ok} fail=${fail} pending=${remaining.length}`);
    if (remaining.length === 0) this.materialApplied = true;
  }
  start() { this.applyPendingMaterials(); }
  private boxMesh(sx: number, sy: number, sz: number): any {
    // Direct static reference (not dynamic any-cast lookup) so the
    // WeChat build bundler retains MeshUtils; dynamic lookup can be
    // tree-shaken out of the build while editor preview still works.
    const x = sx / 2, y = sy / 2, z = sz / 2;
    const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
    const faces: [number[][], number[]][] = [
      [[[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]],[0,0,1]], [[[x,-y,-z],[-x,-y,-z],[-x,y,-z],[x,y,-z]],[0,0,-1]],
      [[[x,-y,z],[x,-y,-z],[x,y,-z],[x,y,z]],[1,0,0]], [[[-x,-y,-z],[-x,-y,z],[-x,y,z],[-x,y,-z]],[-1,0,0]],
      [[[-x,y,z],[x,y,z],[x,y,-z],[-x,y,-z]],[0,1,0]], [[[-x,-y,-z],[x,-y,-z],[x,-y,z],[-x,-y,z]],[0,-1,0]]];
    faces.forEach(([verts, n], f) => { verts.forEach(v => { pos.push(v[0],v[1],v[2]); nor.push(n[0],n[1],n[2]); });
      uv.push(0,0,1,0,1,1,0,1); const b = f * 4; idx.push(b,b+1,b+2,b,b+2,b+3); });
    try {
      return utils.MeshUtils.createMesh({ positions: pos, normals: nor, uvs: uv, indices: idx,
        minPos: new Vec3(-x, -y, -z), maxPos: new Vec3(x, y, z) });
    } catch (e) {
      if (!this.meshFailLogged) { this.meshFailLogged = true;
        this.log('MESH-FAIL', `MeshUtils.createMesh threw err=${e} stack=${(e as any)?.stack ?? 'n/a'} fallback=invisible-collider-only`); }
      return null;
    }
  }
  private setDefaultLayer(n: Node) { n.layer = Layers.Enum.DEFAULT; n.children.forEach(c => this.setDefaultLayer(c)); }
  private box(name: string, p: Vec3, s: Vec3, rgb: number[], group: number,
      type: ERigidBodyType = ERigidBodyType.STATIC) {
    const n = new Node(name); n.layer = Layers.Enum.DEFAULT; n.setPosition(p); this.node.addChild(n);
    // Collider/rigidbody FIRST: a rendering/material failure must
    // never leave a box without physics (R3 crash did exactly that).
    const col = n.addComponent(BoxCollider); col.size = s.clone();
    const pm = new PhysicsMaterial(); pm.friction = 0.8; pm.restitution = 0; col.material = pm;
    const rb = n.addComponent(RigidBody); rb.type = type;
    if (type === ERigidBodyType.DYNAMIC) rb.mass = 1;
    rb.useGravity = type === ERigidBodyType.DYNAMIC;
    (rb as any).allowSleep = false;
    if (name === 'DynamicCube') { this.cubeCol = col;
      this.logGroupMask(name, 'post-rigidbody', col, EXPECTED_CUBE_GROUP_MASK);
      this.logGroupMask(name, 'pre-set', col, EXPECTED_CUBE_GROUP_MASK); }
    try { col.setGroup(group); col.setMask(GROUND | SHEEP | PROP); } catch (e) { this.log('GM', `${e}`); }
    if (name === 'DynamicCube') this.logGroupMask(name, 'post-set', col, EXPECTED_CUBE_GROUP_MASK);
    const mesh = this.boxMesh(s.x, s.y, s.z);
    if (mesh) { const mr = n.addComponent(MeshRenderer); mr.mesh = mesh;
      this.queueMaterial(mr, rgb, name); }
    this.log('BUILD', `${name} type=${type} pos=(${p.x},${p.y},${p.z}) size=(${s.x},${s.y},${s.z}) TEST-ONLY`);
    return n;
  }
  onLoad() {
    try { this.onLoadInner(); }
    catch (e) {
      this.log('ONLOAD-FAIL', `stage=${this.fatalStage || 'unknown'} err=${e} stack=${(e as any)?.stack ?? 'n/a'}`);
      // Last-resort UI so the failure is visible/exportable, not white screen.
      try { if (!this.canvas) this.buildJoystickUI(); this.registerInput();
        if (this.label) this.label.string = 'ONLOAD-FAIL stage=' + (this.fatalStage || 'unknown') + ' tap LOG';
      } catch (e2) { console.log('ONLOAD-FAIL ui fallback also threw', e2); }
    }
  }
  private onLoadInner() {
    this.fatalStage = 'physics';
    const ps: any = PhysicsSystem.instance;
    try { if (ps) { ps.enable = true; ps.gravity = new Vec3(0, -C.gravity, 0);
      ps.fixedTimeStep = 1 / 60;
      this.manualStepOk = typeof ps.step === 'function'
        && typeof ps.emitEvents === 'function'
        && typeof ps.syncSceneToPhysics === 'function';
      // R4: manual ps.step() proved a no-op in E3 (velocity read back,
      // position pinned 10280 steps, no gravity drop). Use engine
      // auto-simulation (2A/2B-proven path); frame count at fixed 60Hz
      // stands in for step count in Reset wait, labelled as such.
      ps.autoSimulation = true;
      if (!this.manualStepOk) this.log('ENV', 'BLOCKED manual-step API missing; Reset will fail-closed');
    } } catch (e) { this.log('ENV', `physics setup threw ${e}`); }
    this.log('ENV', `runId=${this.runId} engineVersion=${VERSION} creatorExpected=3.8.6 physicsWorld=${ps?.physicsWorld?.constructor?.name} gravity=${ps?.gravity?.y} scene=MoveIsolation manualStepOk=${this.manualStepOk} moveSpeed=${C.moveSpeed} deadzone=${MOVE_CONFIG.deadzone} radiusPx=${MOVE_CONFIG.radiusPx} TEST-ONLY-NOT-FROZEN packageHashRuntime=UNAVAILABLE`);
    try { const wx: any = (globalThis as any).wx;
      const info = wx?.getSystemInfoSync ? wx.getSystemInfoSync() : null;
      this.log('E4-ENV', `platform=${sys.platform} os=${sys.os} wxPresent=${!!wx} model=${info?.model ?? 'n/a'} system=${info?.system ?? 'n/a'} wechatVersion=${info?.version ?? 'n/a'} SDKVersion=${info?.SDKVersion ?? 'n/a'} window=${info?.windowWidth ?? 'n/a'}x${info?.windowHeight ?? 'n/a'} pixelRatio=${info?.pixelRatio ?? 'n/a'} E4=UNVERIFIED`);
    } catch (e) { this.log('E4-ENV', `wx info failed ${e} E4=UNVERIFIED`); }
    [['PhysicsRoot','Bullet'],['VisualRoot','VisualMount+Facing'],
     ['Skeleton','SkeletalAnimation'],['CameraRig','CameraFollow'],
     ['JoystickKnob','JoystickUI']]
      .forEach(([n,w]) => this.log('OWNERSHIP', `${n} writer=${w} ${this.ownership.claim(n,w).reason}`));
    this.fatalStage = 'boxes';
    this.box('Ground', new Vec3(0,-0.5,0), new Vec3(24,1,18), [110,190,95], GROUND);
    this.box('ObstacleWall', new Vec3(0,1,-2.2), new Vec3(5,2,0.6), [170,120,80], GROUND);
    this.box('EastBlock', new Vec3(4.5,1,3), new Vec3(1,2,5), [150,140,190], GROUND);
    this.box('WestBlock', new Vec3(-4.5,1,3), new Vec3(1,2,5), [150,190,170], GROUND);
    this.box('SouthWall', new Vec3(0,1,8), new Vec3(8,2,0.6), [190,170,120], GROUND);
    this.cube = this.box('DynamicCube', this.cubeHome.clone(), new Vec3(1,1,1),
      [230,160,60], PROP, ERigidBodyType.DYNAMIC);
    const cubeCol = this.cube.getComponent(BoxCollider)!;
    cubeCol.on('onCollisionEnter', (ev: any) => this.onContact('DynamicCube', ev), this);
    cubeCol.on('onCollisionExit', (ev: any) => this.onContactExit('DynamicCube', ev), this);
    this.fatalStage = 'sheep';
    this.physicsRoot = new Node('PhysicsRoot'); this.physicsRoot.layer = Layers.Enum.DEFAULT;
    this.physicsRoot.setPosition(C.home.x, C.home.y, C.home.z);
    this.node.addChild(this.physicsRoot);
    const cap = this.physicsRoot.addComponent(CapsuleCollider);
    this.sheepCol = cap;
    cap.radius = C.capsuleRadius; (cap as any).cylinderHeight = C.capsuleCylinderHeight;
    const pm = new PhysicsMaterial(); pm.friction = 0.8; pm.restitution = 0; cap.material = pm;
    // Proven order (S3-02-02 R3.3): RigidBody first, then group/mask.
    this.sheepRb = this.physicsRoot.addComponent(RigidBody);
    this.sheepRb.type = ERigidBodyType.DYNAMIC; this.sheepRb.mass = C.mass;
    this.sheepRb.angularFactor = new Vec3(0, 0, 0);
    (this.sheepRb as any).linearFactor = new Vec3(1, 1, 1);
    (this.sheepRb as any).linearDamping = 0;
    (this.sheepRb as any).allowSleep = false; (this.sheepRb as any).useCCD = true;
    this.logGroupMask('PhysicsRoot', 'post-rigidbody', cap, EXPECTED_SHEEP_GROUP_MASK);
    this.logGroupMask('PhysicsRoot', 'pre-set', cap, EXPECTED_SHEEP_GROUP_MASK);
    try { cap.setGroup(SHEEP); cap.setMask(GROUND | PROP); } catch (e) { this.log('GM', `${e}`); }
    this.logGroupMask('PhysicsRoot', 'post-set', cap, EXPECTED_SHEEP_GROUP_MASK);
    cap.on('onCollisionEnter', (ev: any) => this.onContact('PhysicsRoot', ev), this);
    cap.on('onCollisionExit', (ev: any) => this.onContactExit('PhysicsRoot', ev), this);
    this.visualRoot = new Node('VisualRoot'); this.visualRoot.layer = Layers.Enum.DEFAULT; this.physicsRoot.addChild(this.visualRoot);
    const placeholder = new Node('BoxPlaceholder'); placeholder.layer = Layers.Enum.DEFAULT; this.visualRoot.addChild(placeholder);
    const placeholderMesh = this.boxMesh(0.7, 0.7, 0.9);
    if (placeholderMesh) { const pmr = placeholder.addComponent(MeshRenderer);
      pmr.mesh = placeholderMesh;
      this.queueMaterial(pmr, [250, 246, 230], 'BoxPlaceholder'); }
    placeholder.setPosition(0, -0.3, 0);
    this.fatalStage = 'model';
    try {
      resources.load('sheep/fluffy-sheep-runtime', Prefab, (err, prefab) => {
        if (err || !prefab) { this.log('MODEL', `MODEL-LOAD-FAILED err=${err} placeholder-visible`); return; }
        const inst = instantiate(prefab); inst.name = 'Skeleton';
        inst.setPosition(0, C.modelY, 0); inst.setRotationFromEuler(0, C.modelYawDeg, 0);
        inst.setScale(C.modelScale, C.modelScale, C.modelScale);
        this.setDefaultLayer(inst); this.visualRoot.addChild(inst); placeholder.active = false;
        this.modelLoaded = true;
        const rootAnim = inst.getComponent(SkeletalAnimation);
        const anim = rootAnim ?? inst.getComponentInChildren(SkeletalAnimation);
        const foundAt = rootAnim ? 'root-self' : (anim ? 'children' : 'not-found');
        let idleOk = false;
        try { idleOk = !!anim?.getState('idle'); } catch (e) { idleOk = false; }
        this.log('MODEL', `MODEL-MOUNTED scale=1 y=-0.65 yaw=180 animFoundAt=${foundAt} idleState=${idleOk}`);
        if (anim && idleOk) {
          try { anim.play('idle'); this.idlePlaying = true;
            this.log('ANIM', `playing=idle foundAt=${foundAt} rootMotionWritesPhysicsRoot=false`); }
          catch (e) { this.log('ANIM', `play idle threw ${e}`); }
        } else this.log('ANIM', `SkeletalAnimation/idle NOT FOUND foundAt=${foundAt} idleState=${idleOk}`);
      });
    } catch (e) { this.log('MODEL', `MODEL-LOAD-THREW ${e}`); }
    this.fatalStage = 'camera-light';
    const cam = this.node.parent?.getChildByName('Main Camera');
    if (cam) { cam.name = 'CameraRig'; cam.layer = Layers.Enum.DEFAULT; this.snapCamera(cam);
      const camComp = cam.getComponent(Camera);
      if (camComp) { camComp.visibility |= Layers.Enum.DEFAULT;
        camComp.clearFlags = Camera.ClearFlag.SOLID_COLOR;
        camComp.color = new Color(135, 206, 235, 255); camComp.priority = 0;
        const ground = this.node.getChildByName('Ground');
        const groundMr = ground?.getComponent(MeshRenderer);
        this.log('RENDER-PROBE', `mainCamPos=${this.fmt(cam.worldPosition)} visibility=${camComp.visibility} defaultLayer=${Layers.Enum.DEFAULT} clearFlags=${camComp.clearFlags} priority=${camComp.priority} groundLayer=${ground?.layer} groundActive=${ground?.active} groundMesh=${!!groundMr?.mesh} groundMaterial=${!!groundMr?.getMaterial(0)} meshRenderers=${this.node.getComponentsInChildren(MeshRenderer).length} materialOk=${this.materialOkLogged} materialFail=${this.materialFailLogged} pendingMaterials=${this.pendingMaterials.length}`); } }
    const ln = new Node('Light'); ln.layer = Layers.Enum.DEFAULT; this.node.addChild(ln);
    ln.setRotationFromEuler(-50, -30, 0); ln.addComponent(DirectionalLight);
    this.fatalStage = 'ui';
    this.buildJoystickUI();
    this.fatalStage = 'input';
    this.registerInput();
    this.inputTracker.beginPhase('player', { x: 0, y: 0 });
    this.log('STANDBY', 'real player input only, NO auto route; drag left joystick (mouse or touch); WASD labelled stand-in; R reset; B export log; jump/burst/brace/topHit INTERFACE-ONLY');
  }
  private registerInput() {
    if (this.inputRegistered) return; this.inputRegistered = true;
    input.on(Input.EventType.KEY_DOWN, (e: EventKeyboard) => this.onKey(e.keyCode, true));
    input.on(Input.EventType.KEY_UP, (e: EventKeyboard) => this.onKey(e.keyCode, false));
    input.on(Input.EventType.TOUCH_START, (e: EventTouch) => this.pointerBegin('touch' + e.getID(), e.getUILocation().x, e.getUILocation().y));
    input.on(Input.EventType.TOUCH_MOVE, (e: EventTouch) => this.pointerMove('touch' + e.getID(), e.getUILocation().x, e.getUILocation().y));
    input.on(Input.EventType.TOUCH_END, (e: EventTouch) => this.pointerEnd('touch' + e.getID(), false));
    input.on(Input.EventType.TOUCH_CANCEL, (e: EventTouch) => this.pointerEnd('touch' + e.getID(), true));
    input.on(Input.EventType.MOUSE_DOWN, (e: EventMouse) => { if (e.getButton() === 0) this.pointerBegin('mouse', e.getUILocation().x, e.getUILocation().y); });
    input.on(Input.EventType.MOUSE_MOVE, (e: EventMouse) => this.pointerMove('mouse', e.getUILocation().x, e.getUILocation().y));
    input.on(Input.EventType.MOUSE_UP, (e: EventMouse) => { if (e.getButton() === 0) this.pointerEnd('mouse', false); });
    game.on(Game.EVENT_HIDE, () => { this.hideSeen = true; this.log('LIFECYCLE', `EVENT_HIDE sheep=${this.physicsRoot ? this.fmt(this.physicsRoot.worldPosition) : 'n/a'} joyActive=${this.joy.activeId} vector=${this.fmtIn(this.joy.vector)}`); this.clearInput('blur'); });
    game.on(Game.EVENT_SHOW, () => { this.showSeen = true; this.log('LIFECYCLE', `EVENT_SHOW hideSeen=${this.hideSeen} sheep=${this.physicsRoot ? this.fmt(this.physicsRoot.worldPosition) : 'n/a'} joyActive=${this.joy.activeId} vector=${this.fmtIn(this.joy.vector)} input remains cleared until new gesture`); });
  }
  private buildJoystickUI() {
    // Editor-standard UI root, built at runtime: Canvas centered on the
    // visible size (so getUILocation -> convertToNodeSpaceAR lands in
    // center-origin local coords where baseX/baseY live), every UI node
    // on the UI_2D layer, and a dedicated ortho camera that actually
    // renders that layer. Without these the whole UI is invisible and
    // the joystick base is unreachable (E3 screenshot 2026-12-23:
    // no circle, no label, JOY-REJECT dist=1230 canvas=(637,382)).
    const visible = view.getVisibleSize();
    this.canvas = new Node('Canvas'); this.node.addChild(this.canvas);
    this.canvas.setPosition(visible.width / 2, visible.height / 2, 0);
    const canvasComp = this.canvas.addComponent(Canvas); (canvasComp as any).renderMode = 0; // RenderMode.OVERLAY explicit: UI after 3D
    const canvasUi = this.canvas.getComponent(UITransform)
      ?? this.canvas.addComponent(UITransform);
    canvasUi.setContentSize(visible.width, visible.height);
    canvasUi.setAnchorPoint(0.5, 0.5);
    const lnode = new Node('Status'); this.canvas.addChild(lnode); lnode.setPosition(-visible.width / 2 + 280, visible.height / 2 - 40, 0);
    const labelUi = lnode.addComponent(UITransform);
    labelUi.setContentSize(900, 40); labelUi.setAnchorPoint(0.5, 0.5);
    this.label = lnode.addComponent(Label); this.label.fontSize = 24; this.label.color = new Color(20, 20, 20, 255);
    this.label.string = 'Drag left joystick; tap RESET / LOG (top right)';
    const base = new Node('JoystickBase'); this.canvas.addChild(base);
    base.setPosition(MOVE_CONFIG.baseX, MOVE_CONFIG.baseY, 0);
    const baseUi = base.addComponent(UITransform);
    baseUi.setContentSize(MOVE_CONFIG.radiusPx * 2, MOVE_CONFIG.radiusPx * 2);
    baseUi.setAnchorPoint(0.5, 0.5);
    const bg = base.addComponent(Graphics);
    bg.fillColor = new Color(255, 255, 255, 70);
    bg.circle(0, 0, MOVE_CONFIG.radiusPx); bg.fill();
    bg.strokeColor = new Color(255, 255, 255, 180); bg.lineWidth = 3;
    bg.circle(0, 0, MOVE_CONFIG.radiusPx); bg.stroke();
    this.knob = new Node('JoystickKnob'); this.canvas.addChild(this.knob);
    this.knob.setPosition(MOVE_CONFIG.baseX, MOVE_CONFIG.baseY, 0);
    const knobUi = this.knob.addComponent(UITransform);
    knobUi.setContentSize(76, 76); knobUi.setAnchorPoint(0.5, 0.5);
    const kg = this.knob.addComponent(Graphics);
    kg.fillColor = new Color(255, 220, 120, 220);
    kg.circle(0, 0, 38); kg.fill();
    const mkButton = (name: string, text: string, cy: number) => {
      const b = new Node(name); this.canvas.addChild(b);
      const cx = visible.width / 2 - 95; b.setPosition(cx, cy, 0);
      const ui = b.addComponent(UITransform); ui.setContentSize(150, 72); ui.setAnchorPoint(0.5, 0.5);
      const g = b.addComponent(Graphics); g.fillColor = new Color(30, 30, 30, 170);
      g.roundRect(-75, -36, 150, 72, 14); g.fill();
      g.strokeColor = new Color(255, 255, 255, 220); g.lineWidth = 3;
      g.roundRect(-75, -36, 150, 72, 14); g.stroke();
      const tn = new Node(name + 'Text'); b.addChild(tn);
      const tui = tn.addComponent(UITransform); tui.setContentSize(150, 72); tui.setAnchorPoint(0.5, 0.5);
      const lab = tn.addComponent(Label); lab.fontSize = 28; lab.string = text;
      return { x: cx, y: cy, w: 150, h: 72 };
    };
    this.logButton = mkButton('LogButton', 'LOG', visible.height / 2 - 60);
    this.resetButton = mkButton('ResetButton', 'RESET', visible.height / 2 - 150);
    const setLayer = (n: Node) => { n.layer = Layers.Enum.UI_2D; n.children.forEach(setLayer); };
    setLayer(this.canvas);
    const uiCamNode = new Node('UICamera');
    uiCamNode.layer = Layers.Enum.UI_2D;
    uiCamNode.setPosition(0, 0, 100);
    this.canvas.addChild(uiCamNode);
    const uiCam = uiCamNode.addComponent(Camera);
    uiCam.projection = Camera.ProjectionType.ORTHO;
    uiCam.visibility = Layers.Enum.UI_2D;
    uiCam.priority = 10;
    uiCam.clearFlags = Camera.ClearFlag.DEPTH_ONLY;
    uiCam.orthoHeight = visible.height / 2;
    uiCam.near = 1; uiCam.far = 2000;
    canvasComp.cameraComponent = uiCam;
    this.buildExportPanel(visible.width, visible.height);
    this.log('UI-BUILD', `canvasPos=(${visible.width / 2},${visible.height / 2}) canvasSize=(${visible.width},${visible.height}) canvasLayer=${this.canvas.layer} ui2dLayer=${Layers.Enum.UI_2D} baseLocal=(${MOVE_CONFIG.baseX},${MOVE_CONFIG.baseY}) baseWorld=(${base.worldPosition.x.toFixed(0)},${base.worldPosition.y.toFixed(0)}) uiCamVisibility=${uiCam.visibility} uiCamPriority=${uiCam.priority} orthoHeight=${uiCam.orthoHeight}`);
  }
  // Input arrives in UI coordinates (getUILocation); convert to Canvas
  // local space. Missing UITransform or non-finite values reject the
  // input with a throttled diagnostic; never fall back to screen coords.
  private toCanvas(x: number, y: number): { x: number; y: number } | null {
    const ui = this.canvas?.getComponent(UITransform);
    if (!ui) { this.rejectConvert('ui-transform-missing'); return null; }
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      this.rejectConvert('non-finite-coordinate'); return null; }
    const p = ui.convertToNodeSpaceAR(new Vec3(x, y, 0));
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) {
      this.rejectConvert('non-finite-coordinate'); return null; }
    this.convertRejectLogged = false;
    return { x: p.x, y: p.y };
  }
  private rejectConvert(reason: string) {
    if (this.convertRejectLogged) return;
    this.convertRejectLogged = true;
    this.log('JOY-REJECT', `reason=${reason} coordinateSpace=ui inputRejected=true`);
  }
  private tapButton(p: { x: number; y: number }): boolean {
    if (this.joy.activeId !== null) return false;
    const hit = (r: { x: number; y: number; w: number; h: number }) =>
      Math.abs(p.x - r.x) <= r.w / 2 && Math.abs(p.y - r.y) <= r.h / 2;
    if (this.exportPanel?.active) {
      for (const b of this.exportButtons) if (hit(b)) { this.onExportButton(b.name); return true; }
      return true; // panel open: taps never fall through to joystick
    }
    if (hit(this.logButton)) { this.log('E4-BUTTON', 'LOG tapped'); this.exportLog(); return true; }
    if (hit(this.resetButton)) { this.log('E4-BUTTON', 'RESET tapped'); this.clearInput('reset'); this.resetAll('touch-button'); return true; }
    return false;
  }
  private pointerBegin(id: string, sx: number, sy: number) {
    const p = this.toCanvas(sx, sy); if (!p) return; // toCanvas logged JOY-REJECT reason
    if (this.tapButton(p)) return;
    const dx = p.x - MOVE_CONFIG.baseX, dy = p.y - MOVE_CONFIG.baseY;
    if (Math.hypot(dx, dy) > MOVE_CONFIG.grabRadiusPx) {
      this.log('JOY-REJECT', `id=${id} reason=outside-grab-radius dist=${Math.hypot(dx, dy).toFixed(0)} canvas=(${p.x.toFixed(0)},${p.y.toFixed(0)})`); return; }
    if (this.resetPending) { this.log('JOY-REJECT', `id=${id} reason=reset-pending`); return; }
    if (this.joy.begin(id, dx, dy)) {
      this.counts.begin++; this.stopWatch = null;
      this.log('JOY-BEGIN', `id=${id} vector=${this.fmtIn(this.joy.vector)} octant=${octantName(this.joy.vector)} sheep=${this.physicsRoot ? this.fmt(this.physicsRoot.worldPosition) : 'n/a'} step=${this.physicsStepCount}`);
      this.syncKnob();
    } else this.log('JOY-REJECT', `id=${id} reason=already-owned-by-${this.joy.activeId}`);
  }
  private pointerMove(id: string, sx: number, sy: number) {
    if (this.joy.activeId !== id) return;
    const p = this.toCanvas(sx, sy); if (!p) return;
    if (this.joy.move(id, p.x - MOVE_CONFIG.baseX, p.y - MOVE_CONFIG.baseY)) this.syncKnob();
  }
  private pointerEnd(id: string, cancelled: boolean) {
    const ok = cancelled ? this.joy.cancel(id) : this.joy.end(id);
    if (!ok) return;
    if (cancelled) this.counts.cancel++; else this.counts.end++;
    this.log(cancelled ? 'JOY-CANCEL' : 'JOY-END',
      `id=${id} vector=(0.00,0.00) sheep=${this.physicsRoot ? this.fmt(this.physicsRoot.worldPosition) : 'n/a'} vel=${this.sheepRb ? this.fmt(this.linVel(this.sheepRb)) : 'n/a'} step=${this.physicsStepCount}`);
    if (this.physicsRoot) this.stopWatch = { atMs: this.nowMs, pos: this.physicsRoot.worldPosition.clone() };
    this.syncKnob();
  }
  private clearInput(reason: string) {
    const wasJoy = this.joy.clear(reason);
    const hadKeys = this.keys.size > 0; this.keys.clear();
    if (wasJoy || hadKeys || reason === 'reset' || reason === 'blur') {
      this.counts.clear++;
      this.log('INPUT-CLEAR', `reason=${reason} wasJoystickActive=${wasJoy} hadKeys=${hadKeys} vector=(0.00,0.00) step=${this.physicsStepCount}`);
    }
    this.syncKnob();
  }
  private syncKnob() {
    if (!this.knob) return;
    this.knob.setPosition(MOVE_CONFIG.baseX + this.joy.vector.x * MOVE_CONFIG.radiusPx,
      MOVE_CONFIG.baseY + this.joy.vector.y * MOVE_CONFIG.radiusPx, 0);
  }
  private snapCamera(cam: Node) {
    const p = this.physicsRoot?.worldPosition ?? new Vec3(C.home.x, C.home.y, C.home.z);
    cam.setPosition(p.x + C.cameraOffset.x, p.y + C.cameraOffset.y, p.z + C.cameraOffset.z);
    cam.setRotationFromEuler(-42, 0, 0);
  }
  private onContact(self: string, ev: any) {
    const other = ev?.otherCollider?.node?.name ?? '?';
    const n = this.contacts.enter(self, other);
    if (self === 'PhysicsRoot' && /Wall|Block/.test(other)) this.wallHits++;
    this.log('CONTACT-ENTER', `${self} vs ${other} count=${n} step=${this.physicsStepCount} pos=${this.fmt(this.physicsRoot.worldPosition)} appliedInput=${this.fmtIn(this.lastApplied)}`);
  }
  private onContactExit(self: string, ev: any) {
    const other = ev?.otherCollider?.node?.name ?? '?';
    const n = this.contacts.exit(self, other);
    this.log('CONTACT-EXIT', `${self} vs ${other} count=${n} step=${this.physicsStepCount}`);
  }
  private fmt(p: Vec3) { return `(${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)})`; }
  private fmtIn(i: { x: number; y: number }) { return `(${i.x.toFixed(2)},${i.y.toFixed(2)})`; }
  private readGroupMask(col: any): GroupMask {
    try {
      const group = typeof col?.getGroup === 'function' ? col.getGroup() : NaN;
      const mask = typeof col?.getMask === 'function' ? col.getMask() : NaN;
      return { group, mask };
    } catch (e) { return { group: NaN, mask: NaN }; }
  }
  private logGroupMask(name: string, stage: string, col: any, expected: GroupMask): GroupMask {
    const v = this.readGroupMask(col);
    const match = v.group === expected.group && v.mask === expected.mask;
    this.log('GROUP-MASK', `${name} stage=${stage} group=${v.group} mask=${v.mask} expectedGroup=${expected.group} expectedMask=${expected.mask} match=${match} step=${this.physicsStepCount}`);
    return v;
  }
  private logGroupMaskFirstStep() {
    if (this.groupMaskFirstStepDone || !this.sheepCol || !this.cubeCol) return;
    this.groupMaskFirstStepDone = true;
    const sheep = this.logGroupMask('PhysicsRoot', 'first-physics-step', this.sheepCol, EXPECTED_SHEEP_GROUP_MASK);
    const cube = this.logGroupMask('DynamicCube', 'first-physics-step', this.cubeCol, EXPECTED_CUBE_GROUP_MASK);
    const verdict = evaluateGroupMask(sheep, cube);
    this.groupMaskOk = verdict.ok;
    this.log('GROUP-MASK', `verdict ok=${verdict.ok} mutual=${verdict.mutual} failures=${verdict.failures.join(',') || 'none'} step=${this.physicsStepCount}`);
  }
  private linVel(rb: RigidBody): Vec3 { const v = new Vec3(NaN, NaN, NaN);
    try { rb.getLinearVelocity(v); } catch (e) { /* NaN fail-closed */ } return v; }
  private angVel(rb: RigidBody): Vec3 { const v = new Vec3(NaN, NaN, NaN);
    try { (rb as any).getAngularVelocity(v); } catch (e) { /* NaN fail-closed */ } return v; }
  private onKey(kc: KeyCode, down: boolean) {
    if (down && kc === KeyCode.KEY_B) { this.exportLog(); return; }
    if (down && kc === KeyCode.KEY_R) { this.clearInput('reset'); this.resetAll('manual'); return; }
    if (down && kc === KeyCode.SPACE) {
      const r = requestD1Action('jump');
      this.log('D1-INTERFACE', `jump accepted=${r.accepted} reason=${r.reason}`); return; }
    if (down) this.keys.add(kc); else this.keys.delete(kc);
  }
  private resetAll(why: string, done: (ok: boolean, reason?: string) => void = () => {}) {
    if (this.resetPending) { this.log('RESET-BUSY', `why=${why} ignored`); return; }
    this.counts.reset++;
    const ps: any = PhysicsSystem.instance;
    const tx = ++this.resetTx;
    const cubeRb = this.cube.getComponent(RigidBody)!;
    const before = `sheep=${this.fmt(this.physicsRoot.worldPosition)} cube=${this.fmt(this.cube.worldPosition)}`;
    this.sheepRb.setLinearVelocity(new Vec3(0,0,0));
    this.sheepRb.setAngularVelocity(new Vec3(0,0,0));
    cubeRb.setLinearVelocity(new Vec3(0,0,0));
    cubeRb.setAngularVelocity(new Vec3(0,0,0));
    this.physicsRoot.setWorldPosition(C.home.x, C.home.y, C.home.z);
    this.cube.setWorldPosition(this.cubeHome.clone());
    this.cube.setRotationFromEuler(0,0,0);
    try { (this.sheepRb as any).wakeUp?.(); (cubeRb as any).wakeUp?.(); } catch (e) { this.log('RESET', `tx=${tx} wakeUp threw ${e}`); }
    let syncOk = false; let failReason = '';
    if (typeof ps?.syncSceneToPhysics === 'function') {
      try { ps.syncSceneToPhysics(); syncOk = true; }
      catch (e) { failReason = `SYNC-THREW:${e}`; this.log('RESET-BLOCKED', `tx=${tx} sync threw ${e}`); }
    } else { failReason = 'SYNC-API-MISSING'; this.log('RESET-BLOCKED', `tx=${tx} sync API missing`); }
    if (!this.manualStepOk) { failReason = failReason || 'MANUAL-STEP-API-MISSING';
      this.log('RESET-BLOCKED', `tx=${tx} manual stepping unavailable`); }
    this.log('RESET-BEGIN', `tx=${tx} why=${why} before=[${before}] syncOk=${syncOk} inputCleared=true startStep=${this.physicsStepCount}`);
    if (!syncOk || !this.manualStepOk) { done(false, failReason); return; }
    this.resetPending = { why, tx, startStep: this.physicsStepCount, syncOk, done };
  }
  private pollReset() {
    const r = this.resetPending; if (!r) return;
    const waited = this.physicsStepCount - r.startStep;
    if (waited < RESET_TOLERANCES.minWaitSteps) return;
    const cubeRb = this.cube.getComponent(RigidBody)!;
    const q: any = this.cube.worldRotation;
    const rotDeg = 2 * Math.acos(Math.min(1, Math.abs(q?.w ?? 1))) * 180 / Math.PI;
    const v3 = (v: any) => ({ x: v?.x ?? NaN, y: v?.y ?? NaN, z: v?.z ?? NaN });
    const res = checkResetState({
      sheepPos: v3(this.physicsRoot.worldPosition), cubePos: v3(this.cube.worldPosition),
      sheepHome: C.home, cubeHome: v3(this.cubeHome),
      sheepLin: v3(this.linVel(this.sheepRb)), sheepAng: v3(this.angVel(this.sheepRb)),
      cubeLin: v3(this.linVel(cubeRb)), cubeAng: v3(this.angVel(cubeRb)),
      cubeRotDeg: rotDeg, syncOk: r.syncOk, waitedSteps: waited });
    if (res.ok) {
      this.resetPending = null; this.counts.resetOk++;
      this.log('RESET-SUCCESS', `tx=${r.tx} why=${r.why} waitedSteps=${waited} sheep=${this.fmt(this.physicsRoot.worldPosition)} inputVector=${this.fmtIn(this.joy.vector)}`);
      r.done(true);
    } else if (waited >= RESET_TOLERANCES.maxWaitSteps) {
      this.resetPending = null;
      this.log('RESET-FAILED', `tx=${r.tx} why=${r.why} waitedSteps=${waited} failures=${res.failures.join(',')}`);
      r.done(false, res.failures.join(','));
    }
  }
  private summary() {
    this.log('SUMMARY', `octantsVisited=${[...this.octants].sort().join(',') || 'none'} begin=${this.counts.begin} end=${this.counts.end} cancel=${this.counts.cancel} clear=${this.counts.clear} reset=${this.counts.reset} resetOk=${this.counts.resetOk} maxHorizontalSpeed=${this.maxSpeed.toFixed(2)} modelLoaded=${this.modelLoaded} idlePlaying=${this.idlePlaying} groupMaskOk=${this.groupMaskOk} contacts=${this.contacts.snapshot().join(' ') || 'none'} sheep=${this.fmt(this.physicsRoot.worldPosition)} physicsSteps=${this.physicsStepCount} wallHits=${this.wallHits} hideSeen=${this.hideSeen} showSeen=${this.showSeen} exportCount=${this.exportCount} visualYaw=${this.visualYaw.toFixed(0)}`);
  }
  private buildExportPanel(vw: number, vh: number) {
    const panel = new Node('ExportPanel'); this.canvas.addChild(panel);
    panel.setPosition(0, 0, 0);
    const pui = panel.addComponent(UITransform);
    pui.setContentSize(Math.min(vw - 40, 900), Math.min(vh - 40, 520));
    pui.setAnchorPoint(0.5, 0.5);
    const g = panel.addComponent(Graphics);
    g.fillColor = new Color(20, 24, 32, 235);
    g.roundRect(-450, -260, 900, 520, 18); g.fill();
    g.strokeColor = new Color(255, 220, 120, 255); g.lineWidth = 3;
    g.roundRect(-450, -260, 900, 520, 18); g.stroke();
    const tn = new Node('ExportText'); panel.addChild(tn); tn.setPosition(0, 90, 0);
    const tui = tn.addComponent(UITransform); tui.setContentSize(860, 320); tui.setAnchorPoint(0.5, 0.5);
    this.exportLabel = tn.addComponent(Label);
    this.exportLabel.fontSize = 24; this.exportLabel.lineHeight = 32;
    this.exportLabel.color = new Color(255, 255, 255, 255);
    const names = ['COPY NEXT', 'SMALLER', 'RESTART', 'CLOSE'];
    this.exportButtons = names.map((name, i) => {
      const cx = -330 + i * 220, cy = -190;
      const b = new Node('ExportBtn' + i); panel.addChild(b); b.setPosition(cx, cy, 0);
      const bui = b.addComponent(UITransform); bui.setContentSize(200, 76); bui.setAnchorPoint(0.5, 0.5);
      const bg2 = b.addComponent(Graphics);
      bg2.fillColor = new Color(60, 70, 90, 255);
      bg2.roundRect(-100, -38, 200, 76, 14); bg2.fill();
      bg2.strokeColor = new Color(255, 255, 255, 220); bg2.lineWidth = 3;
      bg2.roundRect(-100, -38, 200, 76, 14); bg2.stroke();
      const bn = new Node('ExportBtnText' + i); b.addChild(bn);
      const btui = bn.addComponent(UITransform); btui.setContentSize(200, 76); btui.setAnchorPoint(0.5, 0.5);
      const bl = bn.addComponent(Label); bl.fontSize = 26; bl.string = name;
      return { name, x: cx, y: cy, w: 200, h: 76 };
    });
    const setLayer = (n: Node) => { n.layer = Layers.Enum.UI_2D; n.children.forEach(setLayer); };
    setLayer(panel);
    panel.active = false;
    this.exportPanel = panel;
  }
  private wxAdapter(): any {
    const wx: any = (globalThis as any).wx;
    if (!wx?.setClipboardData) return null;
    return {
      setStorageSync: (k: string, v: string) => wx.setStorageSync(k, v),
      getStorageSync: (k: string) => wx.getStorageSync(k),
      setClipboardData: (o: any) => wx.setClipboardData({ data: o.data,
        success: (r: any) => { o.success(r); this.refreshExportPanel(); },
        fail: (e: any) => { o.fail(e); this.refreshExportPanel(); } }),
    };
  }
  private refreshExportPanel() {
    const s = this.exportSession; if (!s || !this.exportLabel) return;
    const m = s.summary(); const d = s.errorDetail();
    this.exportLabel.string =
      `LOG EXPORT ${m.runId}\nraw=${m.rawLines}lines/${m.rawChars}chars exported=${m.totalLines}lines/${m.totalChars}chars parts=${m.copiedParts}/${m.totalParts} done=${s.done}\n` +
      `storage=${s.storageOk ? 'saved' : 'FAILED ' + s.storageError} sha256=${m.sha256.slice(0, 16)}...\n` +
      (s.done ? 'ALL PARTS COPIED - paste each part back in chat in order'
        : `tap COPY NEXT for part ${m.copiedParts + 1}/${m.totalParts}, paste in chat, repeat`) +
      (s.lastError ? `\nFAIL step=${d.step} part=${d.part} chars=${d.partChars} err=${d.errMsg}\nretry COPY NEXT or SMALLER then COPY NEXT` : '');
  }
  private onExportButton(name: string) {
    const s = this.exportSession; if (!s) return;
    if (name === 'CLOSE') { this.exportPanel.active = false; return; }
    if (name === 'RESTART') { s.restart(); this.refreshExportPanel(); return; }
    if (name === 'SMALLER') { s.shrinkCurrentPart(); this.refreshExportPanel(); return; }
    if (name === 'COPY NEXT') {
      const wx = this.wxAdapter();
      if (!wx) { this.downloadLogFile(); return; }
      const r = s.copyNext(wx);
      console.log(`EXPORT copyNext ok=${r.ok} pending=${!!r.pending} copied=${s.copiedParts}/${s.totalParts} err=${r.error}`);
      this.refreshExportPanel();
    }
  }
  private downloadLogFile() {
    const text = this.exportSession?.fullText ?? this.logs.join('\n');
    try {
      const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
      a.download = `move-log-${this.runId}.txt`; a.click(); URL.revokeObjectURL(a.href);
    } catch (e) { this.log('EXPORT', `download failed ${e}; copy Console`); }
  }
  private exportLog() {
    this.exportCount++; this.summary();
    // Snapshot AFTER summary so SUMMARY line is inside the export.
    this.exportSession = new LogExportSession(this.runId, this.logs.slice(), {});
    const wx = this.wxAdapter();
    if (wx) this.exportSession.saveToStorage(wx);
    this.log('EXPORT', `panel opened rawLines=${this.exportSession.rawLines} rawChars=${this.exportSession.rawChars} exportedLines=${this.exportSession.totalLines} exportedChars=${this.exportSession.totalChars} parts=${this.exportSession.totalParts} storageOk=${this.exportSession.storageOk} wx=${!!wx}`);
    if (this.exportPanel) { this.exportPanel.active = true; this.refreshExportPanel(); }
    if (!wx) this.downloadLogFile();
  }
  update(dt: number) {
    // A per-frame throw aborts director tick before render -> white screen
    // + thousands of errors (WeChat DevTools 2026-12-23). Guard it: log
    // the first failure with stack, keep rendering, stay exportable.
    try { this.updateInner(dt); }
    catch (e) {
      if (!this.updateFailLogged) { this.updateFailLogged = true;
        this.log('UPDATE-FAIL', `stage=${this.fatalStage} err=${e} stack=${(e as any)?.stack ?? 'n/a'}`);
        if (this.label) this.label.string = 'UPDATE-FAIL tap LOG and send log'; }
    }
  }
  private updateInner(dt: number) {
    if (!this.physicsRoot || !this.sheepRb || !this.visualRoot) return;
    this.nowMs += dt * 1000;
    // Capture appliedInput at cycle start; events after this update
    // nextInput for a later cycle, never relabelled as already applied.
    let appliedInput = { x: 0, y: 0 }; let inputSource = 'none';
    if (this.resetPending) { inputSource = 'reset-pending-zero'; }
    else if (this.joy.activeId !== null) { appliedInput = { ...this.joy.vector }; inputSource = 'joystick:' + this.joy.activeId; }
    else if (this.keys.size > 0) {
      inputSource = 'keyboard-standin';
      if (this.keys.has(KeyCode.KEY_A) || this.keys.has(KeyCode.ARROW_LEFT)) appliedInput.x -= 1;
      if (this.keys.has(KeyCode.KEY_D) || this.keys.has(KeyCode.ARROW_RIGHT)) appliedInput.x += 1;
      if (this.keys.has(KeyCode.KEY_W) || this.keys.has(KeyCode.ARROW_UP)) appliedInput.y += 1;
      if (this.keys.has(KeyCode.KEY_S) || this.keys.has(KeyCode.ARROW_DOWN)) appliedInput.y -= 1;
      const m = Math.hypot(appliedInput.x, appliedInput.y);
      if (m > 1) { appliedInput.x /= m; appliedInput.y /= m; }
    }
    const rec = this.inputTracker.apply('player', inputSource, appliedInput,
      this.physicsStepCount, this.nowMs);
    this.inputTracker.setNext(this.joy.activeId !== null ? this.joy.vector : appliedInput);
    this.lastApplied = { ...appliedInput };
    const oct = octantName(appliedInput);
    if (oct !== 'NONE') this.octants.add(oct);
    const posBefore = this.physicsRoot.worldPosition.clone();
    const dir = mapInputToWorld(appliedInput, { x: 0, z: -1 }, { x: 1, z: 0 });
    const applyVel = () => { const v = this.linVel(this.sheepRb);
      try { (this.sheepRb as any).wakeUp?.(); } catch (e) { /* best effort */ }
      this.sheepRb.setLinearVelocity(new Vec3(dir.x * C.moveSpeed, v.y, dir.z * C.moveSpeed)); };
    // R4 auto-simulation: engine steps Bullet at fixed 60Hz; we only
    // write velocity + wake. physicsStepCount counts update frames
    // (fixed-step frames), not manual ps.step() calls.
    applyVel();
    this.physicsStepCount++;
    if (this.pendingMaterials.length > 0 && this.physicsStepCount % 30 === 0) {
      this.materialRetry++;
      if (this.materialRetry > 10) {
        this.log('MATERIAL-GIVEUP', `pending=${this.pendingMaterials.length} names=${this.pendingMaterials.map(i => i.name).join(',')} boxes-may-be-invisible physics-unaffected`);
        this.pendingMaterials = [];
      } else this.applyPendingMaterials();
    }
    const stepsExecuted = 1;
    this.logGroupMaskFirstStep();
    this.pollReset();
    if (this.physicsStepCount === 30 || this.physicsStepCount === 120) {
      const rb: any = this.sheepRb as any;
      this.log('PHYSICS-PROBE', `frame=${this.physicsStepCount} rbType=${rb.type} allowSleep=${rb.allowSleep} isSleeping=${typeof rb.isSleeping === 'function' ? rb.isSleeping() : 'n/a'} linearFactor=${rb.linearFactor ? `(${rb.linearFactor.x},${rb.linearFactor.y},${rb.linearFactor.z})` : 'n/a'} sheep=${this.fmt(this.physicsRoot.worldPosition)} cube=${this.fmt(this.cube.worldPosition)} vel=${this.fmt(this.linVel(this.sheepRb))} autoSimulation=${(PhysicsSystem.instance as any)?.autoSimulation}`);
    }
    const vel = this.linVel(this.sheepRb);
    const hSpeed = Math.hypot(vel.x, vel.z);
    if (Number.isFinite(hSpeed)) this.maxSpeed = Math.max(this.maxSpeed, hSpeed);
    const changed = Math.hypot(appliedInput.x - this.lastMoveLogInput().x,
      appliedInput.y - this.lastMoveLogInput().y) > 0.05;
    if ((inputSource !== 'none' && (changed || this.nowMs - this.lastMoveLogMs >= 500))
      || (inputSource === 'none' && changed)) {
      this.log('MOVE-INPUT', `source=${inputSource} appliedInput=${this.fmtIn(appliedInput)} nextInput=${this.fmtIn(this.inputTracker.nextInput)} octant=${oct} worldDirection=(${dir.x.toFixed(2)},${dir.z.toFixed(2)}) targetVel=(${(dir.x * C.moveSpeed).toFixed(2)},${(dir.z * C.moveSpeed).toFixed(2)}) actualVel=${this.fmt(vel)} updateCycle=${rec.updateCycle} physicsStepRange=${stepRangeLabel(rec.physicsStepStart, stepsExecuted, this.manualStepOk)} sharedInputAcrossSteps=${stepsExecuted > 1} sheepBefore=${this.fmt(posBefore)} sheepAfter=${this.fmt(this.physicsRoot.worldPosition)} contacts=${this.contacts.snapshot().join(' ') || 'none'} visualYaw=${this.visualYaw.toFixed(0)} wallContacts=${this.wallHits}`);
      this.lastMoveLogMs = this.nowMs; this.rememberApplied(appliedInput);
    }
    if (this.stopWatch && this.nowMs - this.stopWatch.atMs >= 1000) {
      const drift = Vec3.distance(this.physicsRoot.worldPosition, this.stopWatch.pos);
      this.log('STOP-CHECK', `afterReleaseMs=${(this.nowMs - this.stopWatch.atMs).toFixed(0)} driftM=${drift.toFixed(3)} vel=${this.fmt(vel)} inputVector=${this.fmtIn(this.joy.vector)}`);
      this.stopWatch = null;
    }
    if (dir.x !== 0 || dir.z !== 0) {
      const target = facingYawDeg(dir);
      const diff = ((target - this.visualYaw + 540) % 360) - 180;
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
    if (this.label) this.label.string =
      `input ${this.fmtIn(appliedInput)} ${oct} vel ${hSpeed.toFixed(1)}  tap RESET/LOG`;
  }
  private _lastLogged = { x: 999, y: 999 };
  private lastMoveLogInput() { return this._lastLogged; }
  private rememberApplied(i: { x: number; y: number }) { this._lastLogged = { ...i }; }
}
