import { _decorator, Component, Node, SkeletalAnimation, input, Input, EventKeyboard, KeyCode, Label, Canvas, UITransform, Layers, Color, view, Camera, Vec3, resources, Prefab, instantiate, AnimationClip } from 'cc';
const { ccclass } = _decorator;
const NAMES = ['idle','charge','sprint','landing','respawn_sheepish','intro'];
@ccclass('AnimTest')
export class AnimTest extends Component {
  private anim: SkeletalAnimation | null = null;
  private label: Label | null = null;
  private loop = true;
  private current = '';
  private introEndHandler: (() => void) | null = null;
  private clearIntroListener() { if (this.introEndHandler) { this.anim?.off(SkeletalAnimation.EventType.FINISHED, this.introEndHandler); this.introEndHandler = null; } }
  start() {
    const camNode = new Node('Camera'); camNode.setPosition(0, 3, 8); camNode.lookAt(new Vec3(0,1,0));
    const sc = camNode.addComponent(Camera); sc.visibility = Layers.Enum.DEFAULT; sc.priority = 0; this.node.addChild(camNode);
    const canvasNode = new Node('Canvas'); canvasNode.addComponent(Canvas);
    const t = canvasNode.getComponent(UITransform); const vs = view.getVisibleSize();
    t?.setContentSize(vs.width, vs.height);
    const ln = new Node('info'); ln.setPosition(0, vs.height/2 - 60, 0);
    const lt = ln.addComponent(UITransform); lt.setContentSize(1000, 120);
    this.label = ln.addComponent(Label); this.label.useSystemFont = true;
    this.label.fontSize = 32; this.label.color = new Color(255,0,0,255);
    this.label.string = '加载羊模型中…';
    canvasNode.addChild(ln);
    const setLayer = (n: Node) => { n.layer = Layers.Enum.UI_2D; n.children.forEach(setLayer); };
    setLayer(canvasNode); this.node.addChild(canvasNode);
    const uiCamNode = new Node('UICamera'); const uiCam = uiCamNode.addComponent(Camera);
    uiCam.projection = Camera.ProjectionType.ORTHO; uiCam.visibility = Layers.Enum.UI_2D;
    uiCam.priority = 10; uiCam.clearFlags = Camera.ClearFlag.DEPTH_ONLY;
    uiCam.orthoHeight = vs.height; uiCam.near = 1; uiCam.far = 2000;
    uiCamNode.setPosition(0,0,100); this.node.addChild(uiCamNode);
    resources.load('sheep/fluffy-sheep-v2.1/fluffy-sheep-v2.1', Prefab, (err, prefab) => {
      if (err || !prefab) { console.error('[AnimTest] 模型加载失败', err); if (this.label) this.label.string = '模型加载失败看控制台'; return; }
      const sheep = instantiate(prefab); this.node.addChild(sheep);
      const walk = (n: Node, path: string) => {
        console.log('[AnimTest诊断]', path + '/' + n.name, 'active', n.active,
          'components', n.components.map(c => c.constructor.name).join(','));
        n.children.forEach(c => walk(c, path + '/' + n.name));
      };
      walk(sheep, '');
      this.anim = sheep.getComponent(SkeletalAnimation) ?? sheep.getComponentInChildren(SkeletalAnimation);
      if (!this.anim) { console.error('[AnimTest] 无SkeletalAnimation'); return; }
      const states = NAMES.map(n => `${n}:${this.anim!.getState(n) ? '有' : '无'}`).join(' ');
      console.log('[AnimTest] State枚举', states);
      if (this.label) this.label.string = `State ${states}\n按1-6播放 空格停止 L循环`;
    });
    input.on(Input.EventType.KEY_DOWN, this.onKey, this);
  }
  onDestroy() { this.clearIntroListener(); input.off(Input.EventType.KEY_DOWN, this.onKey, this); }
  private onKey(e: EventKeyboard) {
    const idx = [KeyCode.DIGIT_1,KeyCode.DIGIT_2,KeyCode.DIGIT_3,KeyCode.DIGIT_4,KeyCode.DIGIT_5,KeyCode.DIGIT_6].indexOf(e.keyCode);
    if (idx >= 0) this.play(NAMES[idx]);
    else if (e.keyCode === KeyCode.SPACE) { this.clearIntroListener(); this.anim?.stop(); this.show('已停止'); }
    else if (e.keyCode === KeyCode.KEY_L) { this.loop = !this.loop; this.show(`循环=${this.loop}`); if (this.current) this.play(this.current); }
  }
  private play(name: string) {
    if (!this.anim) return;
    const st = this.anim.getState(name);
    if (!st) { console.error('[AnimTest] State不存在', name); this.show(`失败 State不存在 ${name}`); return; }
    const isIntro = name === 'intro';
    this.clearIntroListener();
    st.wrapMode = (this.loop && !isIntro) ? AnimationClip.WrapMode.Loop : AnimationClip.WrapMode.Normal;
    this.anim.crossFade(name, 0.25); this.current = name;
    if (isIntro) {
      this.introEndHandler = () => {
        this.clearIntroListener();
        if (this.current === 'intro') this.play('idle');
      };
      this.anim.on(SkeletalAnimation.EventType.FINISHED, this.introEndHandler);
    }
    console.log('[AnimTest] 播放成功', name, '时长', st.duration, '循环', this.loop && !isIntro);
    this.show(`播放 ${name} 时长${st.duration.toFixed(2)}s 循环=${this.loop && !isIntro}`);
  }
  private show(s: string) { if (this.label) this.label.string = s + '\n按1-6播放 空格停止 L循环'; }
}
