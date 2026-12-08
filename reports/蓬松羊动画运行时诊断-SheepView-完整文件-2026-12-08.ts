// 羊的表现组件（由 GameBootstrap 挂到 Sheep 节点上）
// 蓄力反馈（策划书 §2.3）：轻拉微仰 / 中拉绳紧毛抖 / 重拉蹄滑表情认真
// 3D 骨架：没有立绘时用一个奶白球体当羊身（primitive-factory），正式 3D 模型
// 到了就把球体换成模型；Sprite 路径只留作兼容，球体和立绘不同时出现。
// 动画分镜见策划书 §8。
//
// 蓬松羊 V2.0 接入（独立测试版本，test 工作区）：
//  - 模型 GLB（assets/resources/sheep/fluffy-sheep-v2.glb）在 onLoad 时经
//    resources.load 动态加载，instantiate 后挂到 Sheep 节点下，替代白球；
//    加载失败（或模型上没有 SkeletalAnimation）时保持白球，不静默无羊。
//  - 骨骼动画只驱动模型内部的骨骼节点；原有节点级 tween 全部留在 Sheep 根节点上，
//    两者驱动的节点不同，不抢同一变换（冲突分析见接入报告 §6）。
//  - 5 个基础动作（idle/charge/sprint/landing/respawn_sheepish）+ 开局 intro，
//    调用点见接入报告 §4；intro 只播一次（关卡会话级静态标志），首次触摸打断。
//  - 本文件不碰物理、地图、检查点、GameFlow、相机——只改表现层。

import { _decorator, Component, instantiate, Node, Prefab, resources, SkeletalAnimation, Sprite, SpriteFrame, tween, Vec3, WrapMode } from 'cc';
import { ChargeFeedback } from '../core/game-state';
import { EffectKind } from '../core/effects';
import { SheepType, WoolForm } from '../core/types';
import { SHEEP_DEFS } from '../core/sheep-data';
import { PRIMITIVE_COLORS, sphereNode } from './primitive-factory';

const { ccclass, property } = _decorator;

/** 蓬松羊 V2.0 模型在 assets/resources 下的路径（不带扩展名） */
const SHEEP_MODEL_PATH = 'sheep/fluffy-sheep-runtime';
/** 模型节点缩放：视觉身体半径约 0.56 Blender 单位 → 34 / 0.56 ≈ 60.71（实测见接入报告 §5） */
const SHEEP_MODEL_SCALE = 60.71;
/** 运行时剪辑名（Creator 3.8.6 导入规则：GLB 动画名后带 .animation 后缀；
 *  State 名 = clip.name，必须用带后缀的真名查 State；纯名查不到且引擎静默无操作，
 *  是动画不播放的根因，见动画运行机制排查。GLB 内的动画名（glTF animations 数组）
 *  是不带后缀的 idle/charge/…，不要拿它当 State 名。 */
const CLIP_IDLE = 'idle.animation';
const CLIP_CHARGE = 'charge.animation';
const CLIP_SPRINT = 'sprint.animation';
const CLIP_LANDING = 'landing.animation';
const CLIP_RESPAWN = 'respawn_sheepish.animation';
const CLIP_INTRO = 'intro.animation';
/** 循环动作（idle/sprint 循环；其余动作播一次，播完由 FINISHED 处理回 idle/sprint） */
const LOOP_CLIPS = [CLIP_IDLE, CLIP_SPRINT];

@ccclass('SheepView')
export class SheepView extends Component {
    @property({ type: Sprite, tooltip: '羊的立绘（占位；正式版换 3D 模型）' })
    public sprite: Sprite | null = null;

    @property({ type: SpriteFrame, tooltip: '蓬松羊立绘' })
    public fluffyFrame: SpriteFrame | null = null;

    @property({ type: SpriteFrame, tooltip: '犟角羊立绘' })
    public hornedFrame: SpriteFrame | null = null;

    @property({ type: SpriteFrame, tooltip: '酷酷羊立绘' })
    public coolFrame: SpriteFrame | null = null;

    private type: SheepType = 'fluffy';
    private wool: WoolForm = 'fluffy';
    private shakeTime = 0;
    /** 羊节点的基准位置（逻辑坐标，GameFlow 同步 每帧同步）。
     * 蓄力抖动只在这个基准上加偏移，不直接改当前位置——旧代码每调一次就在
     * 当前坐标上累加 sin()*3，抖几十帧就漂走了（2.5D 方案 §3.4 发现的 bug）。 */
    private basePos = new Vec3(0, 0, 0);

    /** 模型实例节点（GLB 加载成功后挂在 Sheep 节点下，替代白球） */
    private modelNode: Node | null = null;
    /** 模型上的骨骼动画组件（GLB 导入时引擎自动挂在 Prefab 上） */
    private modelAnim: SkeletalAnimation | null = null;
    /** 模型是否已加载并接管表现（未加载时全部走白球原逻辑） */
    private modelReady = false;
    /** 用户是否已触摸过（intro 只在无人触摸时播；一旦触摸过就不再播） */
    private touched = false;
    /** 当前正在播的骨骼动作名（避免重复 crossFade 同一动作） */
    private currentClip: string | null = null;
    /** 开局亮相是否已播过（关卡会话级：重试/重生/场景重载都不重复播）。
     *  注意：本轮只保证同一会话内不重复；离开第一关时的清零点留给后续提案，
     *  不得为此改 GameFlow 或加本地存储。 */
    private static introPlayed = false;

    /** GameFlow 每帧调：同步基准位置（逻辑坐标 → 节点位置） */
    public setBasePosition(x: number, y: number): void {
        this.basePos.set(x, y, 0);
        this.node.setPosition(this.basePos);
    }

    onLoad(): void {
        this.ensure3DBody();
        this.loadModel();
    }

    /** 3D 骨架：没有立绘时给羊挂一个奶白球体当身体（半径 = 羊的逻辑半径，
     * 球心在节点上方一个半径处，球底正好贴地面）。已有立绘时不建球体，
     * 正式 3D 模型到了把这个方法整段删掉，改挂模型。 */
    private ensure3DBody(): void {
        if (this.sprite && this.sprite.spriteFrame) return;
        if (this.node.getChildByName('Sheep3DBody')) return;
        const radius = SHEEP_DEFS[this.type].radius;
        const body = sphereNode('Sheep3DBody', radius, PRIMITIVE_COLORS.sheepCream, 0, radius, 0);
        body.parent = this.node;
    }

    /** 动态加载蓬松羊模型（异步；失败时保持白球，不抛错、不静默无羊） */
    private loadModel(): void {
        resources.load(SHEEP_MODEL_PATH, Prefab, (err, asset) => {
            if (!this.node) return;
            const prefab = asset as Prefab | null;
            if (err || !prefab || !prefab.data) {
                console.warn('[SheepView] 蓬松羊模型加载失败，保持白球占位：', err ? String(err) : 'prefab 为空');
                return;
            }
            this.attachModel(prefab);
        });
    }

    /** 把模型实例挂到 Sheep 节点下，替代白球；接管骨骼动画 */
    private attachModel(prefab: Prefab): void {
        const inst = instantiate(prefab);
        inst.name = 'FluffySheepModel';
        inst.setPosition(new Vec3(0, 0, 0));
        inst.setScale(new Vec3(SHEEP_MODEL_SCALE, SHEEP_MODEL_SCALE, SHEEP_MODEL_SCALE));
        inst.parent = this.node;
        // 摘掉白球：模型与球体不同时出现
        const ball = this.node.getChildByName('Sheep3DBody');
        if (ball) ball.destroy();
        this.modelNode = inst;
        this.modelAnim = inst.getComponent(SkeletalAnimation);
        // ---- 临时诊断（只读打印，验证完即删） ----
        const skel: any = this.modelAnim;
        console.log(
            '[Diag] modelAnim null?',
            !skel,
            '所在节点:',
            skel?.node?.name,
            'enabled:',
            skel?.enabled,
            'enabledInHierarchy:',
            skel?.enabledInHierarchy,
            'activeInHierarchy:',
            skel?.node?.activeInHierarchy
        );
        const clips: any[] = skel?.clips ?? [];
        console.log('[Diag] clips.length =', clips.length);
        clips.forEach((c, i) => {
            console.log(
                '[Diag] clips[' + i + ']:',
                c
                    ? ('name=' + JSON.stringify(c.name) + ' duration=' + c.duration)
                    : 'NULL'
            );
        });
        console.log(
            '[Diag] _nameToState keys =',
            JSON.stringify(Object.keys(skel?._nameToState ?? {}))
        );
        for (const n of [
            'idle',
            'charge',
            'sprint',
            'landing',
            'respawn_sheepish',
            'intro',
            'idle.animation',
            'charge.animation',
            'sprint.animation',
            'landing.animation',
            'respawn_sheepish.animation',
            'intro.animation'
        ]) {
            console.log(
                '[Diag] getState(' + JSON.stringify(n) + ') =',
                skel?.getState
                    ? (skel.getState(n) ? 'OK' : 'null')
                    : 'no getState'
            );
        }
        console.log(
            '[Diag] defaultClip =',
            skel?.defaultClip
                ? JSON.stringify(skel.defaultClip.name)
                : 'null'
        );
        // ---- 临时诊断结束 ----
        // 延迟 1 秒再打一次，排除初始化时序问题（只读，验证完即删）。
        // 桩声明与 mock 里没有 scheduleOnce，用 typeof 守卫：真机跑、静态测试跳过。
        if (typeof (this as any).scheduleOnce === 'function') {
            (this as any).scheduleOnce(() => {
                const skel2: any = this.modelAnim;
                const clips2: any[] = skel2?.clips ?? [];
                console.log('[Diag 1s] clips.length =', clips2.length);
                clips2.forEach((c, i) => {
                    console.log('[Diag 1s] clips[' + i + ']:', c ? ('name=' + JSON.stringify(c.name)) : 'NULL');
                });
                console.log('[Diag 1s] _nameToState keys =', JSON.stringify(Object.keys(skel2?._nameToState ?? {})));
            }, 1);
        }
        if (!this.modelAnim) {
            console.warn('[SheepView] 模型上没有 SkeletalAnimation 组件，保持白球占位');
            inst.destroy();
            this.modelNode = null;
            this.ensure3DBody();
            return;
        }
        this.modelReady = true;
        this.setupClipWrapModes();
        // 一次性动作播完后的归位（landing→sprint、respawn/intro→idle），见接入报告 §4。
        // FINISHED 是组件级事件，回调不依赖具体是哪个 state 结束，只看 currentClip——
        // 若播完前已被别的调用切走，守卫会拦住，不会错切。
        this.modelAnim.on(SkeletalAnimation.EventType.FINISHED, () => {
            if (this.currentClip === CLIP_LANDING) this.playClip(CLIP_SPRINT, 0.15);
            else if (this.currentClip === CLIP_RESPAWN || this.currentClip === CLIP_INTRO) this.playClip(CLIP_IDLE, 0.15);
        }, this);
        // 开局亮相：只在无人触摸、且本会话没播过时播一次
        if (!this.touched && !SheepView.introPlayed) {
            SheepView.introPlayed = true;
            this.playClip(CLIP_INTRO, 0);
        } else {
            this.playClip(CLIP_IDLE, 0);
        }
    }

    /** 导入的 clip 默认 wrapMode 不可靠（以编辑器导入面板为准）；运行时显式设置，
     *  不依赖导入默认值：待机/冲刺循环，其余一次。设置 wrapMode 会重置 time，
     *  因此必须在任何播放之前做（这里是 attach 时）。 */
    private setupClipWrapModes(): void {
        if (!this.modelAnim) return;
        for (const name of [CLIP_IDLE, CLIP_CHARGE, CLIP_SPRINT, CLIP_LANDING, CLIP_RESPAWN, CLIP_INTRO]) {
            const st = this.modelAnim.getState(name);
            if (st) st.wrapMode = LOOP_CLIPS.includes(name) ? WrapMode.Loop : WrapMode.Normal;
            else console.warn('[SheepView] 动画 State 不存在，循环模式未设置：', name);
        }
    }

    /** 切骨骼动作（模型未加载时什么都不做；同名不重复切）。
     *  对应旧 tween 的处理见接入报告 §6：模型分支里对应方法本身已不再起根节点
     *  scale/angle tween（只留骨骼调用），其余方法的根节点 tween 短暂且自回归，
     *  不在此处统一停掉——停掉会打断 onProud/onWin 的位置 tween 收尾。 */
    private playClip(name: string, fade = 0.2): void {
        if (!this.modelAnim) return;
        if (this.currentClip === name) return;
        // 先向引擎确认 State 存在再记账：3.8.6 里 crossFade/play 查不到 State 时静默无操作；
        // 若先记 currentClip，之后同名调用会被守卫拦住、失败也被掩盖（动画不播放的根因）。
        const st = this.modelAnim.getState(name);
        if (!st) {
            console.warn('[SheepView] 动画 State 不存在，无法播放：', name);
            return;
        }
        this.currentClip = name;
        if (fade > 0) this.modelAnim.crossFade(name, fade);
        else this.modelAnim.play(name);
    }

    /** 按蓄力比采样 charge 姿势（3.x 正确写法：状态级 setTime + sample；
     *  组件上没有 sample(name)，也没有 setCurrentTime——见接入报告 §1）。 */
    private sampleCharge(power: number): void {
        if (!this.modelAnim) return;
        const st = this.modelAnim.getState(CLIP_CHARGE);
        if (!st) {
            console.warn('[SheepView] 动画 State 不存在，无法采样蓄力姿势：', CLIP_CHARGE);
            return;
        }
        if (this.currentClip !== CLIP_CHARGE) {
            this.modelAnim.play(CLIP_CHARGE);
            st.pause();
            this.currentClip = CLIP_CHARGE;
        }
        st.setTime(Math.min(1, Math.max(0, power)) * st.duration);
        st.sample();
    }

    /** 换羊 / 换羊毛形态：换立绘 + 体型缩放（瘦毛更窄） */
    public applySheep(type: SheepType, wool: WoolForm): void {
        this.type = type;
        this.wool = wool;
        const frame = type === 'fluffy' ? this.fluffyFrame : type === 'horned' ? this.hornedFrame : this.coolFrame;
        if (this.sprite && frame) this.sprite.spriteFrame = frame;
        const scale = wool === 'slim' ? 0.78 : 1.0;
        this.node.setScale(new Vec3(scale, scale, 1));
    }

    /** 蓄力反馈：后仰 + 羊毛抖动（缩放脉冲） */
    public applyCharge(fb: ChargeFeedback): void {
        this.touched = true;
        if (this.modelReady && this.modelAnim) {
            // 模型已接管：按蓄力比采样 charge 骨骼姿势；根节点的 angle/scale 直接赋值停用
            // （骨骼 Body 已有后仰+压低，再叠加根节点后仰会翻倍）；风险抖动是 position，
            // 与骨骼姿势不在同一变换上，保留。
            if (fb.power < 0.02) {
                this.playClip(CLIP_IDLE, 0.15);
            } else {
                this.sampleCharge(fb.power);
            }
            if (fb.risk) {
                this.node.setPosition(new Vec3(this.basePos.x + Math.sin(this.shakeTime * 40) * 3, this.basePos.y, 0));
            }
            return;
        }
        // 白球回退：原行为一字不动
        this.node.angle = -fb.leanBackDeg;
        const shake = 1 + fb.woolShake * 0.06 * Math.sin(this.shakeTime * 30);
        const base = this.wool === 'slim' ? 0.78 : 1.0;
        this.node.setScale(new Vec3(base * shake, base * (2 - shake), 1));
        if (fb.risk) {
            // 高风险区：蹄子打滑——在基准位置上左右小抖动，不累加
            this.node.setPosition(new Vec3(this.basePos.x + Math.sin(this.shakeTime * 40) * 3, this.basePos.y, 0));
        }
    }

    /** 松手冲刺：回正 + 拉伸 */
    public onLaunch(): void {
        if (this.modelReady) {
            // 模型已接管：根节点 scale 拉伸 tween 停用（骨骼 sprint 已有前倾拉伸，叠加会翻倍）；
            // 只回正角度（angle 与骨骼 rot_x 不在同一轴上，可共存），播 sprint 循环。
            this.node.angle = 0;
            this.playClip(CLIP_SPRINT, 0.15);
            return;
        }
        this.node.angle = 0;
        tween(this.node)
            .to(0.12, { scale: new Vec3(1.15, 0.85, 1) })
            .to(0.18, { scale: new Vec3(1, 1, 1) })
            .start();
    }

    /** 落地：压扁回弹（策划书 §8：落地动画） */
    public onLand(): void {
        if (this.modelReady) {
            this.playClip(CLIP_LANDING, 0.1);
            return;
        }
        tween(this.node)
            .to(0.08, { scale: new Vec3(1.2, 0.75, 1) })
            .to(0.16, { scale: new Vec3(1, 1, 1) })
            .start();
    }

    /** 弹簧：先压扁（压缩），再拉长弹起（回弹）——表现层钩子，配 EffectsView 的弹簧特效 */
    public onSpring(): void {
        if (this.modelReady && this.currentClip !== CLIP_SPRINT) {
            // 弹簧把羊弹回空中：若当前不是冲刺步态（例如刚落地还在 landing 里），切回 sprint；
            // 根节点压扁/拉长 tween 按原方案保留（短暂 0.43s 的整体 accent，见报告 §6）。
            this.playClip(CLIP_SPRINT, 0.1);
        }
        tween(this.node)
            .to(0.1, { scale: new Vec3(1.25, 0.6, 1) })
            .to(0.18, { scale: new Vec3(0.85, 1.25, 1) })
            .to(0.15, { scale: new Vec3(1, 1, 1) })
            .start();
    }

    /** 碰撞：撞晕一下（后仰 + 抖），配头顶冒星特效 */
    public onCollide(): void {
        this.node.angle = -14;
        tween(this.node)
            .to(0.2, { angle: 0 } as unknown as Record<string, unknown>)
            .start();
    }

    /** 羊毛蓬一下：剪毛切换 / 重拉蓄力时毛炸开一圈 */
    public onWoolPuff(): void {
        const base = this.wool === 'slim' ? 0.78 : 1.0;
        tween(this.node)
            .to(0.1, { scale: new Vec3(base * 1.18, base * 1.18, 1) })
            .to(0.2, { scale: new Vec3(base, base, 1) })
            .start();
    }

    /** 特效分发：GameFlow 把 core 层的 EffectEvent 按种类转给羊做动作 */
    public playEffect(kind: EffectKind): void {
        if (kind === 'spring-compress' || kind === 'spring-rebound') this.onSpring();
        else if (kind === 'collision-stars') this.onCollide();
        else if (kind === 'wool-puff') this.onWoolPuff();
        else if (kind === 'land-squash') this.onLand();
    }

    /** 胜利：跳一下 */
    public onWin(): void {
        if (this.modelReady) {
            // 模型已接管：sprint 是循环动作，胜利后若不切走会一直循环冲刺步态；
            // 根节点跳跃 tween 保留（位置，与骨骼姿势不在同一变换上），骨骼切回 idle。
            this.playClip(CLIP_IDLE, 0.2);
        }
        tween(this.node)
            .by(0.25, { position: new Vec3(0, 60, 0) })
            .by(0.25, { position: new Vec3(0, -60, 0) })
            .start();
    }

    /** 失败：蔫了（缩小一点、倾斜） */
    public onLose(): void {
        if (this.modelReady) {
            // 失败/重生：根节点 angle/scale tween 停用（骨骼 respawn_sheepish 已有蔫→不服气全套），
            // 播一次，播完由 FINISHED 处理回 idle；根节点回正，骨骼 clip 自带低头/抬头。
            this.node.angle = 0;
            this.playClip(CLIP_RESPAWN, 0.15);
            return;
        }
        this.node.angle = -12;
        tween(this.node).to(0.3, { scale: new Vec3(0.9, 0.9, 1) }).start();
    }

    /** 停稳续拉：回正 + 轻轻蓬一下（纯视觉 tween，不碰 basePos 与物理） */
    public onStopResume(): void {
        if (this.modelReady) this.playClip(CLIP_IDLE, 0.2);
        this.node.angle = 0;
        const base = this.wool === 'slim' ? 0.78 : 1.0;
        tween(this.node)
            .to(0.12, { scale: new Vec3(base * 1.08, base * 1.08, 1) })
            .to(0.16, { scale: new Vec3(base, base, 1) })
            .start();
    }

    /** 得意：小跳一下（检查点激活 / 星星收集时，纯视觉 tween，不碰 basePos 与物理） */
    public onProud(): void {
        this.node.angle = 0;
        tween(this.node)
            .by(0.2, { position: new Vec3(0, 30, 0) })
            .by(0.2, { position: new Vec3(0, -30, 0) })
            .start();
    }

    update(dt: number): void {
        this.shakeTime += dt;
    }
}
