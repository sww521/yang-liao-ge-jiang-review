// YLJ-006 Stage B2b isolated Sprint/Charge probe. Independent scene only.
// No game controller, input, physics, or gameplay. UNVERIFIED until Creator E3.
import { _decorator, Component, Node, Vec3, resources, Prefab, instantiate,
  SkeletalAnimation, Animation, AnimationClip, MeshRenderer, utils, Material, Color } from 'cc';
const { ccclass } = _decorator;
const TAG = '[B2B-PROBE]';

@ccclass('AnimProbeB2b')
export class AnimProbeB2b extends Component {
  private anim: SkeletalAnimation | null = null;
  private sheep: Node | null = null;
  private phase = 'boot';
  private phaseT = 0;
  private sprintCycles = 0;
  private lastSprintTime = 0;
  private chargeFinished = false;
  private holdSamples: string[] = [];
  private posLogT = 0;
  private done = false;

  start() {
    this.makeGround();
    resources.load('sheep/fluffy-sheep-runtime', Prefab, (err, prefab) => {
      if (err || !prefab) { console.error(`${TAG} FAIL prefab-load err=${err}`); return; }
      try { this.mount(prefab); } catch (e) { console.error(`${TAG} FAIL mount ${e}`); }
    });
  }

  private makeGround() {
    const g = this.node.parent?.getChildByName('GroundReference');
    if (!g) { console.warn(`${TAG} WARN no GroundReference node`); return; }
    const u: any = utils as any;
    const fn = u?.MeshUtils?.createMesh ?? u?.createMesh;
    if (typeof fn !== 'function') { console.warn(`${TAG} WARN mesh API missing, ground skipped`); return; }
    const x = 3, y = 0.05, z = 3;
    const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
    const faces: [number[][], number[]][] = [
      [[[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]],[0,0,1]], [[[x,-y,-z],[-x,-y,-z],[-x,y,-z],[x,y,-z]],[0,0,-1]],
      [[[x,-y,z],[x,-y,-z],[x,y,-z],[x,y,z]],[1,0,0]], [[[-x,-y,-z],[-x,-y,z],[-x,y,z],[-x,y,-z]],[-1,0,0]],
      [[[-x,y,z],[x,y,z],[x,y,-z],[-x,y,-z]],[0,1,0]], [[[-x,-y,-z],[x,-y,-z],[x,-y,z],[-x,-y,z]],[0,-1,0]]];
    faces.forEach(([verts, n], f) => { verts.forEach(v => { pos.push(v[0], v[1], v[2]); nor.push(n[0], n[1], n[2]); });
      uv.push(0,0,1,0,1,1,0,1); const b = f * 4; idx.push(b, b+1, b+2, b, b+2, b+3); });
    const mr = g.addComponent(MeshRenderer);
    mr.mesh = fn.call(u?.MeshUtils ?? u, { positions: pos, normals: nor, uvs: uv, indices: idx,
      minPos: { x: -x, y: -y, z: -z }, maxPos: { x, y, z } });
    const m = new Material(); m.initialize({ effectName: 'builtin-standard' });
    m.setProperty('mainColor', new Color(120, 170, 110, 255));
    mr.setMaterial(m, 0);
  }

  private mount(prefab: Prefab) {
    const inst = instantiate(prefab);
    // Stage-A model calibration (B2 plan 12.1): scale=1, y=-0.65, yaw=180.
    // Do not override to suit the ground; ground top is aligned to feet y=-0.65.
    inst.setPosition(0, -0.65, 0);
    inst.setRotationFromEuler(0, 180, 0);
    inst.setScale(1, 1, 1);
    this.node.parent?.addChild(inst);
    this.sheep = inst;
    this.anim = inst.getComponent(SkeletalAnimation)
      ?? inst.getComponentInChildren(SkeletalAnimation);
    console.log(`${TAG} BEGIN mounted=${inst.name} animFound=${!!this.anim} worldPos=${inst.worldPosition}`);
    if (!this.anim) { console.error(`${TAG} FAIL no-SkeletalAnimation`); return; }
    for (const n of ['idle', 'sprint', 'charge']) {
      const s = this.anim.getState(n);
      console.log(`${TAG} STATE ${n} exists=${!!s} duration=${s?.duration ?? 'n/a'}`);
    }
    this.anim.on(Animation.EventType.FINISHED, this.onFinished, this);
    this.toPhase('idle1', () => this.playWrap('idle', AnimationClip.WrapMode.Loop));
  }

  private playWrap(name: string, wrap: AnimationClip.WrapMode): boolean {
    const s = this.anim?.getState(name);
    if (!this.anim || !s) { console.error(`${TAG} FAIL state-missing ${name}`); return false; }
    s.wrapMode = wrap; // set before play: changing wrapMode resets time
    this.anim.play(name);
    console.log(`${TAG} PLAY ${name} wrap=${wrap} duration=${s.duration} isPlaying=${s.isPlaying}`);
    return true;
  }

  private toPhase(p: string, enter?: () => void) {
    this.phase = p; this.phaseT = 0;
    console.log(`${TAG} PHASE ${p} worldPos=${this.sheep?.worldPosition}`);
    try { enter?.(); } catch (e) { console.error(`${TAG} FAIL phase ${p} ${e}`); }
  }

  private onFinished(...args: any[]) {
    const st = args[args.length - 1];
    console.log(`${TAG} FINISHED state=${st?.name} time=${st?.time} current=${st?.current} isPlaying=${st?.isPlaying}`);
    if (this.phase === 'charge' && st?.name === 'charge') {
      this.chargeFinished = true;
      try {
        st.time = st.duration; st.pause();
        console.log(`${TAG} CHARGE-HOLD pin time=${st.time} current=${st.current} isPaused=${st.isPaused} body=${this.bodyInfo()}`);
      } catch (e) { console.error(`${TAG} CHARGE-HOLD pause-failed ${e}`); }
      this.toPhase('chargeHold');
    }
  }

  private bodyInfo(): string {
    const b = this.findDeep(this.sheep, 'Body');
    if (!b) return 'Body-not-found';
    const s = b.scale, e = b.eulerAngles;
    return `scale=(${s.x.toFixed(3)},${s.y.toFixed(3)},${s.z.toFixed(3)}) euler=(${e.x.toFixed(1)},${e.y.toFixed(1)},${e.z.toFixed(1)})`;
  }
  private findDeep(n: Node | null, name: string): Node | null {
    if (!n) return null;
    if (n.name === name) return n;
    for (const c of n.children) { const r = this.findDeep(c, name); if (r) return r; }
    return null;
  }

  update(dt: number) {
    if (!this.anim || this.done) return;
    this.phaseT += dt; this.posLogT += dt;
    if (this.posLogT >= 1) {
      this.posLogT = 0;
      const s = this.anim.getState(this.phase.startsWith('sprint') ? 'sprint'
        : this.phase.startsWith('charge') ? 'charge' : 'idle');
      console.log(`${TAG} TICK phase=${this.phase} t=${this.phaseT.toFixed(1)} worldPos=${this.sheep?.worldPosition} stateTime=${s?.time?.toFixed(3)} isPlaying=${s?.isPlaying} isPaused=${s?.isPaused}`);
    }
    switch (this.phase) {
      case 'idle1':
        if (this.phaseT >= 2) this.toPhase('sprint', () => {
          this.sprintCycles = 0; this.lastSprintTime = 0;
          if (!this.playWrap('sprint', AnimationClip.WrapMode.Loop)) this.toPhase('idle2',
            () => this.playWrap('idle', AnimationClip.WrapMode.Loop));
        });
        break;
      case 'sprint': {
        const s = this.anim.getState('sprint');
        if (s && s.time < this.lastSprintTime - 0.5) {
          this.sprintCycles++;
          console.log(`${TAG} SPRINT-CYCLE ${this.sprintCycles} worldPos=${this.sheep?.worldPosition}`);
        }
        if (s) this.lastSprintTime = s.time;
        if (this.sprintCycles >= 5 || this.phaseT >= 8) {
          console.log(`${TAG} SPRINT-DONE cycles=${this.sprintCycles} timeout=${this.phaseT >= 8 && this.sprintCycles < 5}`);
          this.toPhase('idle2', () => this.playWrap('idle', AnimationClip.WrapMode.Loop));
        }
        break;
      }
      case 'idle2':
        if (this.phaseT >= 2) this.toPhase('charge', () => {
          this.chargeFinished = false;
          if (!this.playWrap('charge', AnimationClip.WrapMode.Normal)) this.finish('charge-missing');
        });
        break;
      case 'charge':
        if (this.phaseT >= 4 && !this.chargeFinished) {
          console.error(`${TAG} CHARGE-TIMEOUT no FINISHED in 4s body=${this.bodyInfo()}`);
          this.toPhase('chargeHold');
        }
        break;
      case 'chargeHold': {
        const s = this.anim.getState('charge');
        if (this.holdSamples.length < 5 && this.phaseT >= this.holdSamples.length * 0.5) {
          const sample = `t=${this.phaseT.toFixed(1)} time=${s?.time?.toFixed(3)} current=${s?.current?.toFixed(3)} isPaused=${s?.isPaused} ${this.bodyInfo()}`;
          this.holdSamples.push(sample);
          console.log(`${TAG} CHARGE-HOLD-SAMPLE ${sample}`);
        }
        if (this.phaseT >= 2) this.toPhase('idle3', () => {
          try { this.anim?.crossFade('idle', 0.2); console.log(`${TAG} CROSSFADE idle 0.2`); }
          catch (e) { console.error(`${TAG} FAIL crossFade ${e}`); this.playWrap('idle', AnimationClip.WrapMode.Loop); }
        });
        break;
      }
      case 'idle3':
        if (this.phaseT >= 2) this.finish('sequence-complete');
        break;
    }
  }

  private finish(reason: string) {
    if (this.done) return; this.done = true;
    console.log(`${TAG} RESULT reason=${reason} sprintCycles=${this.sprintCycles} chargeFinished=${this.chargeFinished} holdSamples=${this.holdSamples.length} worldPos=${this.sheep?.worldPosition} body=${this.bodyInfo()} candidate=PENDING-HUMAN-VISUAL`);
  }
  onDestroy() { this.anim?.off(Animation.EventType.FINISHED, this.onFinished, this); }
}
