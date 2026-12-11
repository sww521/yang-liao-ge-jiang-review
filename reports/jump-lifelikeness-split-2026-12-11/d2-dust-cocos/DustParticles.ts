// DustParticles.ts —— 《羊了个犟》尘土 Cocos 运行时粒子参考实现（D2，2026-12-11，修订版 v2）
//
// 只做参考实现，不接入任何工程；本轮不推送、不发 Release；做完停下，等 ChatGPT 审核。
// 挂载与参数见 d2-dust-cocos-particle-plan.md；Blender → Cocos 逐项对照见
// dust-blender-to-cocos-mapping.md；视频逐项对照见 mapping §8。
//
// 修订 v2（2026-12-11，用户追加要求：逐项对照《羊羊大师》视频）：
//   拖尾从“爆发系统兼任（rateOverTime 120/60）”改为独立的第三个系统 DustTrail。
//   原因见 mapping §8 G1：视频里的拖尾是离散大 puff 串（约 0.5–0.8 倍羊身长、
//   间距约 0.5–0.9 倍羊身长），爆发系统的密小 puff（6–16 单位、每 7.5 单位一个）
//   会拖成连续烟柱，对不上视频。Trail 系统用 rateOverDistance 按距离布点，
//   每 45 单位一个 puff。爆发系统（Core/Halo）数值不动，只去掉拖尾职责。
//
// 节点树（新增，不改现有节点）：
//   Game
//   └── DustFx（普通 Node，挂本组件；位置 (0, 0, 0)）
//       ├── DustCore  （ParticleSystem，爆发核心）
//       ├── DustHalo  （ParticleSystem，爆发外围）
//       └── DustTrail （ParticleSystem，疾跑拖尾，视频对照）
//
// 接线示例（实施方在 GameFlow 里加 4 行，现有代码一行不改；
// 本文件不引用 GameFlow，避免反向依赖）：
//   private dust: DustParticles | null = null;   // onLoad 里 getComponent 取得
//   // 起跳：onTouchEnd 发射成立、sheep.onLaunch() 之后：
//   this.dust?.burstTakeoff(this.pos.x, this.pos.y);
//   // 落地：handleStepOutcome 里 out.landImpact > 0 分支，替换 fx.dust 调用：
//   this.dust?.burstLanding(out.pos.x, out.pos.y, Math.min(1, out.landImpact / 800));
//   // 推箱：crate-push 分支，替换 fx.dust(out.pos.x - 40, gy + 10, 0.8)：
//   this.dust?.burstLanding(this.pos.x, this.pos.y, 0.8);
//   // 拖尾：handleStepOutcome 每步末尾（speed-lines 块之后）：
//   this.dust?.setTrailActive(out.speed, out.pos.x, out.pos.y);
//   // 新一轮起跳前（burstTakeoff 内已顺带处理，见 burstTakeoff 注释）。
//
// 触发点只读核对来源（测试工程，未改任何文件）：
//   起跳 GameFlow.ts:256 onTouchEnd（onLaunch :306）；落地 GameFlow.ts:350 handleStepOutcome（:359-364）；
//   推箱 GameFlow.ts:385-387；速度线阈值 speed > 650（GameFlow.ts:356）；
//   落地/推箱 y 已用 groundBelow 查询（GameFlow.ts:361-364、:371，?? 60 只作兜底），不是写死 60。
//   StepOutcome 字段见 sprint-stepper.ts:49-70（无贴地标志，见 plan §3.3）。
//
// 换算口径（假设，待 Windows 真机验证，见 plan §1）：
//   K = 55.7 逻辑单位/米。羊高：V2.1 GLB 包围盒 Y 1.2213 m；Cocos 羊视觉高度 ≈
//   碰撞直径 68 单位（蓬松羊半径 34，sheep-data.ts:42）；K = 68 / 1.2213 ≈ 55.7。
//   若真机实测羊视觉高度不是 68，只改 DUST_SCALE_UNITS_PER_METER 一个常量。
//   注意：Blender 的“大小”是实例球半径，Cocos startSize 是广告牌整宽，故 ×2。

import { _decorator, Color, Component, CurveRange, CurveRangeMode, Gradient, Node, ParticleSystem, Texture2D, Vec3 } from 'cc';

const { ccclass, property } = _decorator;

/** 米 → Cocos 逻辑单位换算系数（见文件头；假设，待 Windows 真机验证）。 */
export const DUST_SCALE_UNITS_PER_METER = 55.7;

/** 羊身高（逻辑单位，碰撞直径 34 × 2），用于拖尾贴地门。 */
const SHEEP_HEIGHT_UNITS = 68;
/** 速度线沿用阈值（GameFlow.ts:356：speed > 650 才画速度线）。 */
const TRAIL_MIN_SPEED = 650;
/** 发射器 z（朝相机 2 单位，防广告牌与羊脚/地面同深度裁切；经验初值，待目视调整）。 */
const DUST_Z = 2;
/** 拖尾按距离布点：每 45 单位一个 puff（视频：间距约 0.5–0.9 倍羊身长，见 mapping §8）。 */
const TRAIL_RATE_PER_DISTANCE = 1 / 45;

export interface Range { min: number; max: number; }

/** 单层粒子参数（Core / Halo / Trail 共用结构）。 */
export interface DustLayerParams {
    /** 最大同时存活粒子数（capacity）。 */
    capacity: number;
    /** 寿命（秒）范围。 */
    lifetime: Range;
    /** 广告牌整宽（逻辑单位）范围。 */
    startSize: Range;
    /** 法向（上）初速（逻辑单位/秒）范围。 */
    startSpeed: Range;
    /** 径向（切向）初速（逻辑单位/秒），单值。 */
    radiusSpeed: number;
    /** 纵向下加速度（逻辑单位/秒²），负值向下。 */
    forceY: number;
    /** 限速模块 dampen（起始值 0.06，语义待核实，见假设 A6）。 */
    dampen: number;
    /** 不透明度年龄曲线：[年龄/寿命，alpha]，须按时间升序。 */
    alphaKeys: Array<readonly [number, number]>;
}

/** 爆发核心：浓白小团（配方 Dust_Takeoff_Core / Dust_Landing_Core 合并）。 */
export const DUST_CORE: DustLayerParams = {
    capacity: 1024,
    lifetime: { min: 1.3, max: 2.7 },      // 2.0 s ±35%
    startSize: { min: 2.7, max: 9.5 },     // 2 × 0.055 m × K = 6.1，±55%
    startSpeed: { min: 17, max: 50 },      // Normal 0.60 m/s × K = 33，±50%
    radiusSpeed: 111,                       // Tangent 2.0 m/s × K
    forceY: -55,                            // 重力权重 0.10 × 9.8 × K
    dampen: 0.06,
    alphaKeys: [[0, 0], [0.06, 0.62], [0.35, 0.53], [0.65, 0.28], [0.9, 0], [1, 0]],
};

/** 爆发外围：稀薄大团（配方 Dust_Takeoff_Halo / Dust_Landing_Halo 合并）。 */
export const DUST_HALO: DustLayerParams = {
    capacity: 512,
    lifetime: { min: 1.6, max: 3.4 },      // 2.5 s ±35%
    startSize: { min: 7.0, max: 24.2 },    // 2 × 0.14 m × K = 15.6，±55%
    startSpeed: { min: 11, max: 33 },      // Normal 0.40 m/s × K = 22，±50%
    radiusSpeed: 145,                       // Tangent 2.6 m/s × K
    forceY: -44,                            // 重力权重 0.08 × 9.8 × K
    dampen: 0.06,
    alphaKeys: [[0, 0], [0.06, 0.30], [0.35, 0.25], [0.65, 0.14], [0.9, 0], [1, 0]],
};

/** 疾跑拖尾：单层大 puff（视频对照，见 mapping §8；配方无拖尾，本项全新设计）。
 *  单个 puff 直径 45 单位 ≈ 0.66 倍羊身长（视频 8.0 s / 9.0 s 实测 0.5–0.8 倍）；
 *  每 45 单位布一个（视频间距 0.5–0.9 倍羊身长）；寿命 2.5 s（视频 10.0 s / 17.0 s
 *  证实：羊跑过后约 2–3 秒内散尽）；上飘初速只给 5（视频：尘土贴地，没有上飘）。 */
export const DUST_TRAIL: DustLayerParams = {
    capacity: 128,
    lifetime: { min: 1.6, max: 3.4 },      // 2.5 s ±35%
    startSize: { min: 20, max: 70 },       // 45 单位 ±55%
    startSpeed: { min: 3, max: 8 },        // 约 5 单位/s，基本贴地
    radiusSpeed: 15,                        // 轻微径向散开
    forceY: -44,
    dampen: 0.06,
    alphaKeys: [[0, 0], [0.06, 0.40], [0.35, 0.33], [0.65, 0.19], [0.9, 0], [1, 0]],
};

/** 爆发数量（配方照抄；落地按 intensity 缩放，见 burstLanding）。 */
export const DUST_BURST_TAKEOFF = { core: 300, halo: 150 };
export const DUST_BURST_LANDING = { core: 350, halo: 180 };

@ccclass('DustParticles')
export class DustParticles extends Component {
    @property({ type: ParticleSystem, tooltip: '爆发核心粒子系统（DustCore）' })
    public core: ParticleSystem | null = null;

    @property({ type: ParticleSystem, tooltip: '爆发外围粒子系统（DustHalo）' })
    public halo: ParticleSystem | null = null;

    @property({ type: ParticleSystem, tooltip: '疾跑拖尾粒子系统（DustTrail）' })
    public trail: ParticleSystem | null = null;

    @property({ type: Texture2D, tooltip: '柔边圆盘贴图 dust-soft-disc.png（三系统共用）' })
    public dustTexture: Texture2D | null = null;

    /** 上一次实际触地高度（逻辑单位 y），用于拖尾贴地门；初值取出生点。 */
    private lastGroundY = 60;
    private trailOn = false;

    onLoad(): void {
        const problems = validateDustParams();
        for (const p of problems) console.warn(`[DustParticles] 参数自检：${p}`);
        if (this.core) { applyDustConfig(this.core, DUST_CORE, this.dustTexture); this.core.play(); }
        if (this.halo) { applyDustConfig(this.halo, DUST_HALO, this.dustTexture); this.halo.play(); }
        if (this.trail) {
            applyDustConfig(this.trail, DUST_TRAIL, this.dustTexture);
            this.trail.rateOverTime = 0;
            this.trail.rateOverDistance = 0;
            this.trail.play();
        }
        if (!this.core || !this.halo || !this.trail) {
            console.warn('[DustParticles] 有粒子系统未挂载（core/halo/trail 任一为空），对应触发将静默跳过。');
        }
    }

    /** 新一轮起跳前调用：重置贴地门基准（出生点/检查点高度）。 */
    public resetRun(startY: number): void {
        this.lastGroundY = startY;
        this.setTrailOff();
    }

    /** 起跳爆发：全量（Core 300 / Halo 150），在羊起跳接地点。 */
    public burstTakeoff(x: number, y: number): void {
        this.lastGroundY = y;
        this.setTrailOff();
        this.moveEmitterTo(x, y);
        this.emitBurst(this.core, DUST_BURST_TAKEOFF.core);
        this.emitBurst(this.halo, DUST_BURST_TAKEOFF.halo);
    }

    /** 落地爆发：在羊实际落点；intensity = min(1, landImpact / 800)，沿用现有公式。
     *  intensity <= 0 时不发射（沿用现有 landImpact >= 120 门限的等价行为）。 */
    public burstLanding(x: number, y: number, intensity: number): void {
        if (intensity <= 0) return;
        this.lastGroundY = y;
        this.moveEmitterTo(x, y);
        this.emitBurst(this.core, Math.round(DUST_BURST_LANDING.core * intensity));
        this.emitBurst(this.halo, Math.round(DUST_BURST_LANDING.halo * intensity));
    }

    /** 疾跑拖尾：每步调用。门：speed >= 650 且羊在上次触地高度 + 一个羊身以内。
     *  满足时发射器跟到羊脚下，Trail 系统按距离布点（1 个 / 45 单位）；否则停发。
     *  已发出的粒子留在世界坐标里（simulationSpace = WORLD），继续滞留消散。 */
    public setTrailActive(speed: number, x: number, y: number): void {
        const want = speed >= TRAIL_MIN_SPEED && y <= this.lastGroundY + SHEEP_HEIGHT_UNITS;
        if (want) {
            this.moveEmitterTo(x, y);
            if (!this.trailOn && this.trail) this.trail.rateOverDistance = TRAIL_RATE_PER_DISTANCE;
            this.trailOn = true;
        } else {
            this.setTrailOff();
        }
    }

    private setTrailOff(): void {
        if (this.trailOn && this.trail) this.trail.rateOverDistance = 0;
        this.trailOn = false;
    }

    private moveEmitterTo(x: number, y: number): void {
        this.node.setPosition(new Vec3(x, y, DUST_Z));
    }

    private emitBurst(ps: ParticleSystem | null, count: number): void {
        if (!ps || count <= 0) return;
        // 假设 A1：emit(count) 单发指定数量；若该 API 不存在，见 applyDustConfig 末尾的 fallback 说明。
        ps.emit(count);
    }
}

/** 参数自检（fail-closed：只报 warning，不抛错；数量超 capacity 会丢粒子，须在配置阶段发现）。 */
export function validateDustParams(): string[] {
    const problems: string[] = [];
    const check = (name: string, p: DustLayerParams, burstMax: number): void => {
        if (burstMax > p.capacity) problems.push(`${name}：爆发数 ${burstMax} 超过 capacity ${p.capacity}，会丢粒子。`);
        if (p.lifetime.min <= 0 || p.lifetime.max <= p.lifetime.min) problems.push(`${name}：寿命范围非法。`);
        if (p.startSize.min <= 0 || p.startSize.max <= p.startSize.min) problems.push(`${name}：大小范围非法。`);
        const keys = p.alphaKeys;
        for (let i = 1; i < keys.length; i++) {
            if (keys[i][0] <= keys[i - 1][0]) problems.push(`${name}：alpha 关键帧时间未升序。`);
        }
        if (keys.length === 0 || keys[0][0] !== 0 || keys[keys.length - 1][1] !== 0) {
            problems.push(`${name}：alpha 曲线须从 0 开始、以 0 结束。`);
        }
    };
    check('Core', DUST_CORE, DUST_BURST_LANDING.core);
    check('Halo', DUST_HALO, DUST_BURST_LANDING.halo);
    // Trail：按 900 单位/s 冲刺速度、寿命 2.5 s 估算同时存活 ≈ 900/45 × 2.5 = 50 < 128。
    check('Trail', DUST_TRAIL, 0);
    return problems;
}

// ============ 以下为按假设 A1–A11 写的配置写入（全部“待 T0 验证”）============
// 本机无 Creator 编辑器与引擎源码副本；属性名按 Creator 3.8 常规写法推断。
// Windows 上第一件事是逐项核对假设清单（plan §7）；任一项不符先改这里再测。
// 保险做法：Inspector 手填值与本文件常量一致（plan §2 表格），即使 applyDustConfig
// 的某行属性名写错，Inspector 值仍能兜底；反之亦然。
// startColor 不在代码里写（它是 GradientRange，不是 Gradient）：Inspector 里保持
// 默认白色即可；透明度只由 colorOvertime 控制。

function rangeCurve(min: number, max: number): CurveRange {
    const c = new CurveRange();
    c.mode = CurveRangeMode.TWO_CONSTANTS;
    c.constantMin = min;
    c.constantMax = max;
    return c;
}

function constCurve(value: number): CurveRange {
    const c = new CurveRange();
    c.mode = CurveRangeMode.CONSTANT;
    c.constant = value;
    return c;
}

function alphaGradient(keys: Array<readonly [number, number]>): Gradient {
    const g = new Gradient();
    g.colorKeys = [{ time: 0, color: new Color(255, 255, 255, 255) }];
    g.alphaKeys = keys.map(([time, alpha]) => ({ time, alpha }));
    return g;
}

/** 把一层参数写进一个 ParticleSystem（假设 A2–A11）。 */
export function applyDustConfig(
    ps: ParticleSystem,
    p: DustLayerParams,
    texture: Texture2D | null,
): void {
    ps.duration = 3600;                 // 假设 A8：只播一次，避免 loop 重启清空粒子
    ps.loop = false;
    ps.prewarm = false;
    ps.simulationSpace = ParticleSystem.SimulationSpace.WORLD;
    ps.simulationSpeed = 1;
    ps.useGPU = false;                  // CPU 粒子：emit() 语义明确
    ps.capacity = p.capacity;
    ps.rateOverTime = 0;                // 爆发走 emit()，拖尾走 rateOverDistance
    ps.rateOverDistance = 0;
    ps.startLifetime = rangeCurve(p.lifetime.min, p.lifetime.max);
    ps.startSpeed = rangeCurve(p.startSpeed.min, p.startSpeed.max);
    ps.startSize = rangeCurve(p.startSize.min, p.startSize.max);
    ps.gravityModifier = 0;             // 重力改由 forceOvertime 给（plan §2.3）
    // 形状：平放圆盘，半径 25（0.45 m × K），全盘面均匀分布（假设 A4）。
    ps.shapeModule.shapeType = ParticleSystem.ShapeType.CIRCLE;
    ps.shapeModule.radius = 25;
    ps.shapeModule.radiusThickness = 1.0;
    ps.shapeModule.arc = 360;
    ps.shapeModule.emitFrom = ParticleSystem.EmitFrom.VOLUME;
    ps.shapeModule.alignToDirection = false;
    ps.shapeModule.randomDirection = false;
    ps.shapeModule.randomPosition = true;
    ps.shapeModule.radiusSpeed = p.radiusSpeed;
    // 纵向加速度（假设 A5）；横向无恒力。
    ps.forceOvertimeModule.x = constCurve(0);
    ps.forceOvertimeModule.y = constCurve(p.forceY);
    ps.forceOvertimeModule.z = constCurve(0);
    // 限速只作阻尼用，上限放宽到 500（假设 A6；limitX/Y/Z 为 CurveRange）。
    ps.limitVelocityOvertimeModule.limitX = constCurve(500);
    ps.limitVelocityOvertimeModule.limitY = constCurve(500);
    ps.limitVelocityOvertimeModule.limitZ = constCurve(500);
    ps.limitVelocityOvertimeModule.dampen = p.dampen;
    // 不透明度年龄曲线（假设 A10）。
    ps.colorOvertimeModule.color = alphaGradient(p.alphaKeys);
    // 渲染：广告牌 + 柔边圆盘贴图（假设 A9：材质须为透明混合、depthWrite 关）。
    ps.renderer.renderMode = ParticleSystem.RenderMode.BILLBOARD;
    if (texture) ps.renderer.mainTexture = texture;
    // 注意：mainMaterial 建议在 Inspector 里指定内置粒子材质（透明混合），
    // 代码不写死材质引用，避免材质资产路径假设。
    //
    // Fallback（假设 A1 不成立时）：若 emit(count) 不存在，改用
    //   ps.rateOverTime = count / 0.2; ps.play(); 0.2 秒后 ps.rateOverTime = 0;
    // 即 0.2 秒内按高速率发完一次爆发。须在 Windows 上先核实 emit 再决定。
}

// ============ API 假设清单（全部“待 T0 验证”，不是已确认事实）============
// A1：ParticleSystem.emit(count) 存在，可单发指定数量的粒子。
// A2：rateOverTime / rateOverDistance 是可写属性；loop=false + duration=3600 +
//     play() 一次后，改 rate 即生效，无需重播。
// A3：startLifetime / startSpeed / startSize 是 CurveRange，可用 mode =
//     TWO_CONSTANTS + constantMin/constantMax 表范围；CONSTANT + constant 表单值。
// A4：shapeModule 有 CIRCLE 类型与 radius / radiusThickness / arc / emitFrom /
//     alignToDirection / randomDirection / randomPosition / radiusSpeed；
//     radiusSpeed 是沿圆盘半径向外的速度分量。
// A5：粒子重力常量约为 (0, -9.8, 0) 单位/s²（故不用 gravityModifier 直抄值）；
//     forceOvertimeModule 有 x/y/z 三条 Curve，可给恒定加速度。
// A6：limitVelocityOvertimeModule.dampen 的语义未定（每帧比例 vs 每秒系数）；
//     plan §2.4 的 0.06 按“每帧比例”假设给出，须按量测目标调整。
// A7：capacity 超限时的丢弃策略未定（先发先丢/后发先丢/随机）。
// A8：duration = 3600 是否被编辑器接受未定；不接受时改 loop=true + duration=60。
// A9：内置粒子材质的混合模式、depthWrite、主贴图槽位（renderer.mainTexture /
//     mainMaterial）名称未定；须在 Inspector 里亲眼确认是透明混合，否则圆盘变硬方块。
// A10：colorOvertimeModule.color 是 Gradient，可用 colorKeys / alphaKeys 数组赋值；
//      simulationSpace = WORLD 时粒子不跟随节点移动。
// A11：rateOverDistance 按发射器节点的世界位移累计（节点每帧跟到羊脚下即产生
//      位移）；Trail 系统 play() 后 rateOverDistance 在 0 与 0.022 之间切换即生效。
