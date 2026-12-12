import {
  _decorator, Component, Node, MeshRenderer, primitives, utils, Material, Color,
  Vec3, input, Input, EventTouch, Camera, Label, Canvas, UITransform, view, Layers,
} from 'cc';
import {
  Sheep, InputController, Vec, collideStep, contactTop,
} from './core';

const { ccclass } = _decorator;
interface Box {
  node: Node; x: number; z: number; hx: number; hz: number;
  movable: boolean; name: string;
}

@ccclass('Sandbox')
export class Sandbox extends Component {
  readonly ctrl = new InputController();
  get sheep(): Sheep { return this.ctrl.sheep; }
  // Compatibility accessors keep one authoritative state; never shadow ctrl.mode/burstMode.
  get mode(): 'single' | 'dual' { return this.ctrl.mode; }
  set mode(value: 'single' | 'dual') { this.ctrl.setMode(value); }
  get burstMode(): 'A' | 'B' { return this.ctrl.burstMode; }
  set burstMode(value: 'A' | 'B') { this.ctrl.burstMode = value; }

  private sheepNode: Node | null = null;
  private headNode: Node | null = null;
  private boxes: Box[] = [];
  private debug: Label | null = null;
  private burstBtn: Node | null = null;
  private burstBtnTransform: UITransform | null = null;
  private modeBtn: Node | null = null;
  private modeBtnTransform: UITransform | null = null;
  private modeBtnLabel: Label | null = null;
  private burstModeBtn: Node | null = null;
  private burstModeBtnTransform: UITransform | null = null;
  private burstModeBtnLabel: Label | null = null;
  private log: string[] = [];

  start() {
    this.setupCamera();
    this.buildScene();
    input.on(Input.EventType.TOUCH_START, this.onDown, this);
    input.on(Input.EventType.TOUCH_MOVE, this.onMove, this);
    input.on(Input.EventType.TOUCH_END, this.onUp, this);
    input.on(Input.EventType.TOUCH_CANCEL, this.onCancel, this);
    this.buildUI();
  }

  onDestroy() {
    input.off(Input.EventType.TOUCH_START, this.onDown, this);
    input.off(Input.EventType.TOUCH_MOVE, this.onMove, this);
    input.off(Input.EventType.TOUCH_END, this.onUp, this);
    input.off(Input.EventType.TOUCH_CANCEL, this.onCancel, this);
  }

  private setupCamera() {
    const cameraNode = new Node('Camera');
    cameraNode.setPosition(0, 28, 26);
    cameraNode.lookAt(new Vec3(0, 0, 0));
    const camera = cameraNode.addComponent(Camera);
    camera.fov = 50;
    camera.visibility = Layers.Enum.DEFAULT;
    camera.priority = 0;
    this.node.addChild(cameraNode);
  }

  private mat(color: Color) {
    const material = new Material();
    material.initialize({ effectName: 'builtin-standard' });
    material.setProperty('mainColor', color);
    return material;
  }

  private addBox(
    name: string, x: number, y: number, z: number,
    sx: number, sy: number, sz: number, color: Color,
    movable = false, sphere = false,
  ) {
    const node = new Node(name);
    node.setPosition(x, y, z);
    node.setScale(sx, sy, sz);
    const renderer = node.addComponent(MeshRenderer);
    renderer.mesh = utils.createMesh(sphere ? primitives.sphere() : primitives.box());
    renderer.material = this.mat(color);
    this.node.addChild(node);
    if (name !== 'ground' && name !== 'water') {
      this.boxes.push({ node, x, z, hx: sx / 2, hz: sz / 2, movable, name });
    }
    return node;
  }

  private buildScene() {
    this.addBox('ground', 0, -0.5, 0, 60, 1, 40, new Color(120, 200, 120));
    // Deliberately retained graybox stepped slope. It is NOT a smooth ramp.
    for (let i = 0; i < 5; i++) {
      this.addBox(`slope${i}`, 11 + i * 2, (i + 1) * 0.3 - 0.5, 0,
        2, (i + 1) * 0.6, 20, new Color(150, 215, 135));
    }
    this.addBox('water', -15, 0.1, 10, 16, 0.2, 10, new Color(80, 160, 255));
    this.addBox('crate', 5, 0.5, -5, 1.4, 1.4, 1.4, new Color(180, 130, 70), true);
    this.addBox('crate2', -2, 0.5, -8, 1.4, 1.4, 1.4, new Color(180, 130, 70), true);
    this.addBox('fence', -5, 0.7, 0, 0.4, 1.4, 8, new Color(200, 170, 100));
    this.addBox('reinforced', 22, 1, -10, 2.4, 2.4, 2.4, new Color(110, 110, 125));
    this.sheepNode = this.addBox('sheep-body', 0, 0.7, 0, 1.6, 1.3, 1.2,
      new Color(255, 250, 240), false, true);
    this.boxes.pop();
    this.headNode = this.addBox('sheep-head', 0.9, 1.1, 0, 0.8, 0.8, 0.8,
      new Color(90, 70, 60), false, true);
    this.boxes.pop();
  }

  private buildUI() {
    const canvasNode = new Node('Canvas');
    canvasNode.addComponent(Canvas);
    const visibleSize = view.getVisibleSize();
    const canvasTransform = canvasNode.getComponent(UITransform) ?? canvasNode.addComponent(UITransform);
    canvasTransform.setContentSize(visibleSize.width, visibleSize.height);
    this.node.addChild(canvasNode);

    const debugNode = new Node('debug');
    debugNode.setPosition(0, visibleSize.height / 2 - 80, 0); const dt2 = debugNode.addComponent(UITransform); dt2.setContentSize(900, 160); dt2.setAnchorPoint(0.5, 0.5);
    this.debug = debugNode.addComponent(Label); this.debug.useSystemFont = true;
    this.debug.fontSize = 40; this.debug.color = new Color(255, 0, 0, 255);
    canvasNode.addChild(debugNode);

    this.burstBtn = new Node('burst-button');
    this.burstBtn.setPosition(visibleSize.width / 2 - 160, -visibleSize.height / 2 + 80, 0);
    this.burstBtnTransform = this.burstBtn.addComponent(UITransform);
    this.burstBtnTransform.setContentSize(180, 100);
    const buttonLabel = this.burstBtn.addComponent(Label); buttonLabel.useSystemFont = true;
    buttonLabel.string = '[爆发]';
    buttonLabel.fontSize = 36;
    this.burstBtn.active = false; // Only shown when independent-button burst mode B is selected.
    canvasNode.addChild(this.burstBtn);

    this.modeBtn = new Node('mode-button');
    this.modeBtn.setPosition(-visibleSize.width / 2 + 150, -visibleSize.height / 2 + 80, 0);
    this.modeBtnTransform = this.modeBtn.addComponent(UITransform);
    this.modeBtnTransform.setContentSize(220, 90);
    this.modeBtnLabel = this.modeBtn.addComponent(Label); this.modeBtnLabel.useSystemFont = true;
    this.modeBtnLabel.fontSize = 26;
    this.modeBtnLabel.string = '[操作：单手]';
    canvasNode.addChild(this.modeBtn);

    this.burstModeBtn = new Node('burst-mode-button');
    this.burstModeBtn.setPosition(visibleSize.width / 2 - 160, visibleSize.height / 2 - 70, 0);
    this.burstModeBtnTransform = this.burstModeBtn.addComponent(UITransform);
    this.burstModeBtnTransform.setContentSize(220, 90);
    this.burstModeBtnLabel = this.burstModeBtn.addComponent(Label); this.burstModeBtnLabel.useSystemFont = true;
    this.burstModeBtnLabel.fontSize = 26;
    this.burstModeBtnLabel.string = '[爆发：A′]';
    canvasNode.addChild(this.burstModeBtn);
    // UI节点必须在UI_2D层，否则Canvas不渲染（此前整个UI不可见的根因）
    const setLayer = (n: Node) => { n.layer = Layers.Enum.UI_2D; n.children.forEach(setLayer); };
    setLayer(canvasNode);
    // 独立UI正交相机渲染UI_2D层
    const uiCamNode = new Node('UICamera');
    const uiCam = uiCamNode.addComponent(Camera);
    uiCam.projection = Camera.ProjectionType.ORTHO;
    uiCam.visibility = Layers.Enum.UI_2D;
    uiCam.priority = 10;
    uiCam.clearFlags = Camera.ClearFlag.DEPTH_ONLY;
    uiCam.orthoHeight = visibleSize.height;
    uiCam.near = 1; uiCam.far = 2000; uiCamNode.setPosition(0, 0, 100);
    this.node.addChild(uiCamNode);
    console.log('[UI诊断] UICamera visibility', uiCam.visibility, 'UI_2D', Layers.Enum.UI_2D,
      'match', (uiCam.visibility & Layers.Enum.UI_2D) !== 0, 'priority', uiCam.priority);
    console.log('[UI诊断] Canvas层级已设UI_2D', canvasNode.layer, 'debug active', debugNode.active);
  }

  /** Hit test in Cocos UI coordinates, using the live viewport and each UITransform size. */
  private hitUiButton(node: Node | null, transform: UITransform | null, point: { x: number; y: number }) {
    if (!node || !transform) return false;
    const visibleSize = view.getVisibleSize();
    const centerX = visibleSize.width / 2 + node.position.x;
    const centerY = visibleSize.height / 2 + node.position.y;
    return Math.abs(point.x - centerX) <= transform.width * 0.75
      && Math.abs(point.y - centerY) <= transform.height * 0.75;
  }

  private onDown(event: EventTouch) {
    const point = event.getUILocation();
    // UI controls are consumed before the gameplay gesture controller sees this touch.
    if (this.hitUiButton(this.modeBtn, this.modeBtnTransform, point)) {
      if (this.ctrl.tracker.touches.size === 0) {
        this.ctrl.setMode(this.ctrl.mode === 'single' ? 'dual' : 'single');
        if (this.modeBtnLabel) this.modeBtnLabel.string = this.ctrl.mode === 'single' ? '[操作：单手]' : '[操作：双手]';
      } else this.log.push('mode switch blocked: active gameplay touch');
      return;
    }
    if (this.hitUiButton(this.burstModeBtn, this.burstModeBtnTransform, point)) {
      if (this.ctrl.tracker.touches.size === 0) {
        this.ctrl.burstMode = this.ctrl.burstMode === 'A' ? 'B' : 'A';
        if (this.burstModeBtnLabel) this.burstModeBtnLabel.string = this.ctrl.burstMode === 'A' ? '[爆发：A′]' : '[爆发：B]';
        if (this.burstBtn) this.burstBtn.active = this.ctrl.burstMode === 'B';
      } else this.log.push('burst mode switch blocked: active gameplay touch');
      return;
    }
    if (this.ctrl.burstMode === 'B' && this.hitUiButton(this.burstBtn, this.burstBtnTransform, point)) {
      const fired = this.ctrl.pressBurstButton();
      if (fired) {
        const speed = Math.hypot(this.sheep.vel.x, this.sheep.vel.z) || 1;
        this.tryTopHit({ x: this.sheep.vel.x / speed, z: this.sheep.vel.z / speed }, true);
      }
      this.log.push(fired ? 'B button fired' : 'B button rejected: qi not full');
      return;
    }
    this.ctrl.down(event.getID(), point.x, point.y, Date.now(), view.getVisibleSize().width / 2);
  }

  private onMove(event: EventTouch) {
    const point = event.getUILocation();
    this.ctrl.move(event.getID(), point.x, point.y);
  }

  private onUp(event: EventTouch) {
    const previousTop = this.sheep.lastTop;
    const previousBurst = this.sheep.burstUntil;
    this.ctrl.up(event.getID(), Date.now());
    const direction = this.ctrl.actionDirection;
    if (this.sheep.burstUntil !== previousBurst) this.tryTopHit(direction, true);
    else if (this.sheep.lastTop !== previousTop) this.tryTopHit(direction, false);
  }

  private onCancel(event: EventTouch) {
    this.ctrl.cancel(event.getID());
  }

  private tryTopHit(direction: Vec, burst = false) {
    const activeBoxes = this.boxes.filter(box => box.node.active);
    const hit = contactTop(this.sheep, direction, activeBoxes);
    if (!hit) return;
    const box = this.boxes.find(item => item.name === hit.name);
    if (!box) return;
    const gain = burst ? 0 : this.ctrl.topContact(box.name, true);
    if (gain > 0) this.log.push(`topHit ${box.name} qi+${gain.toFixed(1)}`);
    if (box.movable) {
      const impulse = burst ? 4 : 1.5;
      box.x += direction.x * impulse;
      box.z += direction.z * impulse;
      box.node.setPosition(box.x, 0.5, box.z);
    } else if (burst && box.name === 'reinforced') {
      box.node.active = false;
      this.boxes.splice(this.boxes.indexOf(box), 1);
    }
  }

  private clearSeparatedContacts() {
    for (const box of this.boxes) {
      const dx = Math.abs(this.sheep.pos.x - box.x);
      const dz = Math.abs(this.sheep.pos.z - box.z);
      const touching = dx < box.hx + 0.75 && dz < box.hz + 0.75;
      if (!touching) this.ctrl.topContact(box.name, false);
    }
  }

  update(dt: number) {
    const now = Date.now();
    this.ctrl.tick(now);
    const inWater = this.sheep.pos.x < -7 && this.sheep.pos.x > -23
      && this.sheep.pos.z > 5 && this.sheep.pos.z < 15;
    const onSlope = this.sheep.pos.x > 10 && this.sheep.pos.x < 20;
    const force: Vec = inWater ? { x: -7, z: 0 }
      : onSlope ? { x: -4, z: 0 } : { x: 0, z: 0 };

    this.ctrl.resistTick(inWater ? 'water' : onSlope ? 'slope' : null, force, dt);
    const resisting = this.ctrl.isResisting(force);
    this.sheep.step(dt, force, resisting);
    collideStep(this.sheep, dt, this.boxes
      .filter(box => box.node.active && !box.name.startsWith('slope')));
    this.clearSeparatedContacts();

    this.sheep.y = this.sheep.heightAt(this.sheep.pos.x, this.sheep.pos.z);
    this.sheepNode?.setPosition(this.sheep.pos.x, 0.7 + this.sheep.y, this.sheep.pos.z);
    const speed = Math.hypot(this.sheep.vel.x, this.sheep.vel.z);
    if (speed > 0.1) {
      this.headNode?.setPosition(
        this.sheep.pos.x + this.sheep.vel.x / speed * 0.9,
        1.1 + this.sheep.y,
        this.sheep.pos.z + this.sheep.vel.z / speed * 0.9,
      );
    }
    if (this.debug) {
      const qi = this.sheep.qi.value;
      const bar = '█'.repeat(Math.round(qi / 5)) + '░'.repeat(20 - Math.round(qi / 5));
      this.debug.string = `犟气：${qi.toFixed(0)}/100 [${bar}]${qi >= 100 ? ' 满气！' : ''}\n`
        + `模式=${this.ctrl.mode === 'single' ? '单手' : '双手'} 爆发=${this.ctrl.burstMode} 犟住=${this.ctrl.holding ? '是' : '否'}`
        + ` pos=(${this.sheep.pos.x.toFixed(1)},${this.sheep.pos.z.toFixed(1)})`
        + ` vel=${speed.toFixed(1)} hold=${this.ctrl.holding}`
        + ` water=${inWater} log=${this.log.slice(-2).join('|')}`;
    }
  }
}
