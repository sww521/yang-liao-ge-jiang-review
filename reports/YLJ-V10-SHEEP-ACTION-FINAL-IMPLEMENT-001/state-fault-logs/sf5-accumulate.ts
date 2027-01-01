import { _decorator, Component, Node, resources, Prefab, instantiate,
    AnimationClip, SkeletalAnimation, Animation, MeshRenderer,
    SkinnedMeshRenderer, Material, Color, primitives, utils,
    input, Input, EventKeyboard, KeyCode } from 'cc';
const { ccclass } = _decorator;

// YLJ-V10-SHEEP-ACTION-FINAL-IMPLEMENT-001 冻结动作参数（任务书裁定，不得自行修改）
const SQUASH_Y = 0.72;      // 蓄力压扁 Y 最低
const SQUASH_XZ = 1.12;     // 压扁 X/Z 最大
const STRETCH_Y = 1.08;     // 松开拉伸 Y 峰值，随后平滑恢复 1.00
const PIVOT_Y = 0.53;       // 翻转轴心高度（米，身体中心附近）
const FLY_DURATION = 1.15;  // 翻转时长（秒，新版现有值，不改）
const FLY_LIFT = 1.05;      // 翻转抬高（新版现有值，保证不穿地）

// 羊 V4 测试：打开场景点运行，羊自动出现并轮播 待机/走动/跳跃。
// 按 1=待机 2=走动 3=跳跃（按下后停止自动轮播），按 0 恢复自动轮播。
@ccclass('SheepV4Bootstrap')
export class SheepV4Bootstrap extends Component {
    private anim: any = null;
    private clips: Record<string, AnimationClip> = {};
    private order = ['idle', 'walk', 'jump'];
    private idx = 0;
    private auto = false;
    private timer = 0;
    private sheepNode: Node = null;
    private morphRenderers: any[] = [];
    private setMorph(w: number) { for (const r of this.morphRenderers) r.setWeights([w], 0); }
    private pivotNode: Node = null;
    private actT = 0;
    private actMode = 'breath'; // breath | squash | fly
    private charging = false;
    private charge = 0;

    start() {
        this.makeGround();
        resources.load('sheep-v4-animated/sheep-v4-animated', Prefab, (err: any, prefab: Prefab) => {
            if (err || !prefab) { console.error('[SheepV4] 羊模型加载失败', err); return; }
            const sheep = instantiate(prefab);
            sheep.name = 'SheepV4';
            // 旋转轴父节点：羊高约1.06，轴心放一半高0.53，羊身下移0.53，翻转绕身体中心不绕脚底
            const pivot = new Node('SheepPivot');
            pivot.setPosition(0, PIVOT_Y, 0);
            pivot.setRotationFromEuler(0, -12, 0);
            sheep.setPosition(0, -PIVOT_Y, 0);
            pivot.addChild(sheep);
            this.node.addChild(pivot);
            this.sheepNode = sheep;
            this.pivotNode = pivot;
            const first = sheep.getComponentInChildren(SkinnedMeshRenderer) || sheep.getComponentInChildren(MeshRenderer);
            if (first && typeof (first as any).setWeights === 'function') {
                (first as any).enableMorph = true; this.morphRenderers.push(first);
            }
            this.setMorph(0);
            console.log('[SheepV4] morphRenderers=' + this.morphRenderers.length);
            for (const mr of sheep.getComponentsInChildren(MeshRenderer)) {
                mr.receiveShadow = MeshRenderer.ShadowReceivingMode.OFF;
                mr.shadowCastingMode = MeshRenderer.ShadowCastingMode.ON;
            }
            this.tuneMaterials(sheep);
            // 照正式工程已验证的做法：只用导入器自动生成的动画组件。
            // 手动 addComponent 的 SkeletalAnimation 没有骨骼贴图，播了羊会消失，绝不那么干。
            this.anim = sheep.getComponent(SkeletalAnimation)
                     || sheep.getComponentInChildren(SkeletalAnimation)
                     || sheep.getComponentInChildren(Animation);
            if (!this.anim) {
                console.error('[SheepV4] 导入器没生成动画组件，羊保持静止可见，不强行播动画');
                return;
            }
            const existing: string[] = (this.anim.clips || []).map((c: any) => c && c.name);
            console.log('[SheepV4] 组件自带动画: ' + (existing.join('/') || '无'));
            let loaded = 0;
            for (const name of this.order) {
                resources.load('sheep-v4-animated/' + name, AnimationClip, (e2: any, clip: AnimationClip) => {
                    if (!e2 && clip) {
                        clip.wrapMode = AnimationClip.WrapMode.Loop;
                        this.clips[name] = clip;
                        if (existing.indexOf(name) < 0) {
                            try { this.anim.addClip(clip, name); } catch (e) { /* 已有同名 */ }
                        }
                    } else { console.error('[SheepV4] 动画加载失败 ' + name, e2); }
                    if (++loaded === this.order.length) this.play('idle');
                });
            }
            console.log('[SheepV4] 羊已就位：1=待机 2=走动 3=跳跃 0=自动轮播');
        });
        input.on(Input.EventType.KEY_DOWN, this.onKey, this);
        input.on(Input.EventType.KEY_UP, (e: EventKeyboard) => {
            if (e.keyCode === KeyCode.SPACE && this.charging) {
                this.charging = false;
                if (this.charge > 0.15) { this.actMode = 'fly'; this.actT = 0; }
                this.charge = 0;
            }
        }, this);
    }

    private play(name: string) {
        if (this.anim && this.clips[name]) {
            const speed: Record<string, number> = { idle: 1.0, walk: 0.7, jump: 0.8 };
            try {
                const st = this.anim.getState(name);
                if (st) st.speed = speed[name] || 1;
                this.anim.crossFade(name, 0.35);
            } catch (e) {
                this.anim.stop();
                this.anim.play(name);
            }
            console.log('[SheepV4] 播放动画 ' + name);
        }
    }

    private onKey(e: EventKeyboard) {
        if (e.keyCode === KeyCode.SPACE) { this.charging = true; return; }
        if (e.keyCode === KeyCode.DIGIT_1) { this.actMode = 'breath'; this.actT = 0; }
        if (e.keyCode === KeyCode.DIGIT_2) { this.actMode = 'squash'; this.actT = 0; }
        if (e.keyCode === KeyCode.DIGIT_3) { this.actMode = 'fly'; this.actT = 0; }
        const map: Record<number, string> = {
            [KeyCode.DIGIT_1]: 'idle', [KeyCode.DIGIT_2]: 'walk', [KeyCode.DIGIT_3]: 'jump' };
        if (e.keyCode === KeyCode.DIGIT_0) { this.auto = true; this.timer = 0; return; }
        const name = map[e.keyCode];
        if (name) { this.auto = false; this.idx = this.order.indexOf(name); this.play(name); }
    }

    update(dt: number) {
        this.codeAnim(dt);
        if (!this.auto || !this.anim) return;
        this.timer += dt;
        if (this.timer >= 4) {
            this.timer = 0;
            this.idx = (this.idx + 1) % this.order.length;
            this.play(this.order[this.idx]);
        }
    }

    private codeAnim(dt: number) {
        const n = this.sheepNode;
        const p = this.pivotNode;
        if (!n || !p) return;
        this.actT += dt;
        const t = this.actT;
        // 蓄力压扁：Y最低0.72，X/Z最大1.12，脚底贴地（缩放原点在脚底）
        const squashScale = (c: number) => {
            n.setScale(1 + (SQUASH_XZ - 1) * c, 1 - (1 - SQUASH_Y) * c, 1 + (SQUASH_XZ - 1) * c);
        };
        if (this.charging) {
            this.charge = Math.min(1, this.charge + dt * 1.2);
            n.setScale(n.scale.x + 0.04 * this.charge, 1 - 0.10 * this.charge, 1 + 0.04 * this.charge); this.setMorph(0);
            // 低头前倾8度，绕前脚为轴：补偿轴心位置使前脚点不移；快满力轻抖
            const tilt = 8 * this.charge;
            const jit = this.charge > 0.85 ? Math.sin(t * 45) * 0.2 * ((this.charge - 0.85) / 0.15) : 0;
            const a = -(tilt + jit) * Math.PI / 180, zf = 0.35;
            const vy = -PIVOT_Y, vz = zf;
            const ry = vy * Math.cos(a) - vz * Math.sin(a), rz = vy * Math.sin(a) + vz * Math.cos(a);
            p.setPosition(0, 0 - ry, zf - rz);
            p.setRotationFromEuler(-(tilt + jit), -12, 0);
            return;
        }
        if (this.actMode === 'squash') {
            const ph = (t % 1.6) / 1.6;
            const c = Math.sin(ph * Math.PI);
            n.setScale(1, 1, 1); this.setMorph(c * c);
            p.setPosition(0, PIVOT_Y, 0);
            p.setRotationFromEuler(0, -12, 0);
        } else if (this.actMode === 'fly') {
            const dur = FLY_DURATION;
            const ph = Math.min(1, t / dur);
            // 松开先拉伸Y到1.08再回到1
            const stretch = ph < 0.18
                ? 1 + (STRETCH_Y - 1) * Math.sin(ph / 0.18 * Math.PI * 0.5)
                : 1 + (STRETCH_Y - 1) * Math.cos((ph - 0.18) / 0.82 * Math.PI * 0.5);
            this.setMorph(0); n.setScale(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));
            // 绕身体中心翻转，轴心抬高保证不穿地
            const y = PIVOT_Y + Math.sin(ph * Math.PI) * FLY_LIFT;
            p.setPosition(0, y, 0);
            p.setRotationFromEuler(-360 * ph, -12, 0);
            if (ph >= 1) { this.resetActionTransform(); this.actMode = 'breath'; this.actT = 0; }
        } else {
            // 待机呼吸：周期约3秒，Y 0.988~1.012，X/Z反向0.996~1.004，无摇摆倾斜，脚底固定
            const b = Math.sin(t * Math.PI * 2 / 3);
            this.setMorph(0); n.setScale(1 - 0.004 * b, 1 + 0.012 * b, 1 - 0.004 * b);
            p.setPosition(0, PIVOT_Y, 0);
            p.setRotationFromEuler(0, -12, 0);
        }
    }

    // 动作结束/中断/节点禁用时精确恢复基准变换，不残留缩放/旋转/位置偏差
    private resetActionTransform() {
        if (this.sheepNode) this.sheepNode.setScale(1, 1, 1);
        this.setMorph(0);
        if (this.pivotNode) {
            this.pivotNode.setPosition(0, PIVOT_Y, 0);
            this.pivotNode.setRotationFromEuler(0, -12, 0);
        }
    }

    onDisable() {
        this.charging = false;
        this.charge = 0;
        this.actMode = 'breath';
        this.actT = 0;
        this.resetActionTransform();
    }

    private tuneMaterials(root: Node) {
        // 沿用今晚调好的设置：羊身 standard 粗糙度0.9 金属0；铃铛金属0.3 金黄。
        const renderers: any[] = [];
        const walk = (n: Node) => {
            const r = n.getComponent(MeshRenderer) || n.getComponent(SkinnedMeshRenderer);
            if (r) renderers.push([n.name, r]);
            for (const c of n.children) walk(c);
        };
        walk(root);
        for (const [name, r] of renderers) {
            try { r.shadowCastingMode = 1; } catch (e) { /* 忽略 */ }
            try { r.receiveShadow = false; } catch (e) { /* 忽略 */ }
            try {
                const m = r.material;
                if (!m) continue;
                if (name === 'bell' || name.indexOf('Sphere') === 0) {
                    m.setProperty('metallic', 0.3);
                    m.setProperty('roughness', 0.35);
                    m.setProperty('albedo', new Color(255, 196, 64, 255));
                } else {
                    m.setProperty('roughness', 0.9);
                    m.setProperty('metallic', 0);
                }
            } catch (e) { console.warn('[SheepV4] 材质微调跳过 ' + name, e); }
        }
    }

    private makeGround() {
        try {
            const ground = new Node('Ground');
            const mr = ground.addComponent(MeshRenderer);
            mr.mesh = utils.createMesh(primitives.plane({}));
            const mat = new Material();
            mat.initialize({ effectName: 'builtin-standard' });
            mat.setProperty('albedo', new Color(126, 184, 96, 255));
            mat.setProperty('roughness', 1);
            mat.setProperty('metallic', 0);
            mr.material = mat;
            ground.setScale(14, 1, 14);
            ground.setPosition(0, -0.01, 0);
            this.node.addChild(ground);
        } catch (e) { console.warn('[SheepV4] 地面创建跳过', e); }
    }
}
