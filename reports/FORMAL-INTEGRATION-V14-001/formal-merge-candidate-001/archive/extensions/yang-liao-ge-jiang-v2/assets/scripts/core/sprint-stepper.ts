// 冲刺步进器：唯一一份冲刺物理实现（2.5D 方案 §3.4）
// simulateSprint()（扫测用）和 GameController.update()（实时跑的）都调它，
// 不再各自实现一遍。纯 TypeScript，不依赖 Cocos，可独立测试。
// P1 步骤 4 阶段 1：单步执行顺序重写为 12 步（计划 §4 阶段 1）：
//   停稳条件只在第 7 步计算（布尔值，不提前结束本步）；检查点（第 8 步，两分支，
//   见 v8 K.2）、星星段（第 9 步）、终点（第 10 步）、坠落/越界/超时（第 11 步）
//   全部照常执行；最终结果在第 12 步按固定优先级统一确定；finish() 只在第 12 步调用。
// 落地唯一依据是 landingTop 跨帧交点；groundBelow 只做点查询，不判定落地。

import { LevelDef, SheepType, SprintResult, Vec2, WoolForm } from './types';
import { effectiveStats } from './sheep-data';
import {
    bounceVelocity, crateBreaks, launchVelocity, platePressed, reachedFlag,
    saltAttraction, springImpulse, starsForLaunches, stepVelocity, terrainFriction,
} from './physics';
import { floaterX, groundBelow, landingTop } from './level-ground';

export interface StepperOptions {
    level: LevelDef;
    sheep: SheepType;
    wool: WoolForm;
    /** 冲刺方向（单位向量，= 拖动方向取反） */
    dir: Vec2;
    /** 蓄力 0..1 */
    power: number;
    /** 最大模拟时长（秒），超时判负；默认 6 */
    maxTime?: number;
    /** 发射瞬间的 levelTime（默认 0）；stepper 内部 elapsed 从 0 起，绝对时间 = t0 + elapsed */
    t0?: number;
    /** 出发点（默认 level.start；第二次发射从第一次停稳位置开始时传入） */
    startPos?: Vec2;
    /** 本次发射是第几次（默认 1；用于评星） */
    totalLaunches?: number;
    /** attempt 级集合（不传时各建新的，旧行为不变） */
    brokenCrates?: Set<number>;
    pushedCrates?: Set<number>;
    /** 共享弹簧 Set（仅当 level.springRearm 为 true 时传入；不传时每发新建） */
    sharedSprings?: Set<number>;
    usedShearing?: Set<number>;
    pressedPlates?: Set<number>;
    /** 星星已收集（attempt 级）；为 true 时不再发 star 事件 */
    starCollected?: boolean;
}

/** 一帧步进的结果 */
export interface StepOutcome {
    /** 本帧是否分出胜负（win / lose）；否则 result.kind 为 'running' */
    done: boolean;
    result: SprintResult;
    pos: Vec2;
    vel: Vec2;
    /** 本帧累计时间（秒） */
    time: number;
    /** 当前羊毛形态（剪毛站可能在半路改过） */
    wool: WoolForm;
    /** 本帧新触发的事件，格式与合并前 simulateSprint 的 events 一致：
     *  spring:<x> / stone:<x> / crate-break:<x> / crate-push:<x> /
     *  shearing:<fluffy|slim> / plate:<targetId> /
     *  checkpoint:<index> / star */
    events: string[];
    /** 本帧落地冲击（|vy|）；本帧没落地为 0 */
    landImpact: number;
    /** 本帧速度大小（表现层画速度线用） */
    speed: number;
    /** 本发至今满足激活条件的检查点下标（最大者；未满足任何检查点为 -1） */
    reachedCheckpoint: number;
}

/**
 * 确定性冲刺步进器：2D 侧视物理平面，无随机数。
 * 每帧顺序（计划 §4 阶段 1，写死）：
 *  1 记录上一帧 → 2 计时 → 3 airborne（groundBelow）→ 4 速度积分+移位 →
 *  5 落地（landingTop 跨帧交点，仅 vel.y<0）→ 6 机关 → 7 停稳条件（只算布尔值）→
 *  8 检查点（两分支）→ 9 星星段 → 10 终点候选 → 11 坠落/越界/超时候选 →
 *  12 最终结果统一确定（唯一结束点，finish() 只在这里调用）。
 */
export class SprintStepper {
    private readonly level: LevelDef;
    private readonly sheep: SheepType;
    private readonly maxTime: number;
    private readonly platesRequired: boolean;
    private readonly t0: number;
    private readonly totalLaunches: number;
    private readonly levelWidth: number;

    private pos: Vec2;
    private vel: Vec2;
    private stats: ReturnType<typeof effectiveStats>;
    private wool: WoolForm;
    private time = 0;
    private sampleTimer = 0;
    private finished: SprintResult | null = null;
    private reachedCheckpoint = -1;
    private starFired = false;

    private readonly brokenCrates: Set<number>;
    private readonly pushedCrates: Set<number>;
    private readonly usedSprings: Set<number>;
    private readonly usedShearing: Set<number>;
    private readonly pressedPlates: Set<number>;
    private readonly landings: { x: number; impact: number }[] = [];

    /** 轨迹采样点（每 0.1 秒一个，simulateSprint 用它算速度线） */
    public readonly trail: Vec2[] = [];
    /** 全部事件（按触发顺序，simulateSprint 用它翻译特效） */
    public readonly events: string[] = [];

    constructor(opts: StepperOptions) {
        this.level = opts.level;
        this.sheep = opts.sheep;
        this.wool = opts.wool;
        this.maxTime = opts.maxTime ?? 6;
        this.platesRequired = opts.level.mechanisms.some((m) => m.kind === 'plate');
        this.t0 = opts.t0 ?? 0;
        this.totalLaunches = opts.totalLaunches ?? 1;
        this.levelWidth = opts.level.width ?? Math.max(...opts.level.terrains.map((t) => t.x1));
        this.pos = opts.startPos ? { ...opts.startPos } : { ...opts.level.start };
        this.vel = launchVelocity(opts.power, opts.dir, opts.sheep, opts.wool);
        this.stats = effectiveStats(opts.sheep, opts.wool);
        this.brokenCrates = opts.brokenCrates ?? new Set<number>();
        this.pushedCrates = opts.pushedCrates ?? new Set<number>();
        this.usedSprings = opts.sharedSprings ?? new Set<number>();
        this.usedShearing = opts.usedShearing ?? new Set<number>();
        this.pressedPlates = opts.pressedPlates ?? new Set<number>();
        this.starFired = opts.starCollected ?? false;
        this.trail.push({ ...this.pos });
    }

    public get currentPos(): Vec2 { return { ...this.pos }; }
    public get currentVel(): Vec2 { return { ...this.vel }; }
    public get currentWool(): WoolForm { return this.wool; }
    public get currentTime(): number { return this.time; }
    public get currentLandings(): { x: number; impact: number }[] { return [...this.landings]; }
    public get isFinished(): boolean { return this.finished !== null; }
    /** 本发至今满足激活条件的检查点下标（最大者；未满足任何检查点为 -1） */
    public get currentReachedCheckpoint(): number { return this.reachedCheckpoint; }

    private terrainAt(x: number) {
        for (const t of this.level.terrains) {
            if (x >= t.x0 && x <= t.x1) return t;
        }
        return this.level.terrains[0];
    }

    private plateOk(): boolean {
        return !this.platesRequired || this.pressedPlates.size > 0;
    }

    /** 点到线段的最近距离（星星段检测用；阶段 2 抽成纯函数 starSegmentHit 后改调它） */
    private pointSegmentDistance(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const lenSq = dx * dx + dy * dy;
        if (lenSq === 0) return Math.hypot(px - x1, py - y1);
        let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
        t = Math.max(0, Math.min(1, t));
        return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
    }

    private finish(result: SprintResult, frameEvents: string[], landImpact = 0): StepOutcome {
        this.finished = result;
        return {
            done: true,
            result,
            pos: { ...this.pos },
            vel: { ...this.vel },
            time: this.time,
            wool: this.wool,
            events: [...frameEvents],
            landImpact,
            speed: Math.hypot(this.vel.x, this.vel.y),
            reachedCheckpoint: this.reachedCheckpoint,
        };
    }

    /** 推进一帧。已分出胜负后再次调用会直接返回上次的结果，不再推进。 */
    public step(dt: number): StepOutcome {
        if (this.finished) {
            return {
                done: true,
                result: this.finished,
                pos: { ...this.pos },
                vel: { ...this.vel },
                time: this.time,
                wool: this.wool,
                events: [],
                landImpact: 0,
                speed: Math.hypot(this.vel.x, this.vel.y),
                reachedCheckpoint: this.reachedCheckpoint,
            };
        }

        const events: string[] = [];
        let landImpact = 0;

        // 1. 记录上一帧
        const prevX = this.pos.x;
        const prevY = this.pos.y;
        const prevTime = this.t0 + this.time;
        // 2. 计时
        this.time += dt;
        const newTime = this.t0 + this.time;
        this.sampleTimer += dt;

        // 3. airborne 判定（积分前，用上一帧位置 + prevTime）。
        // 修法（ChatGPT 阶段 1 审核裁决 ①，2026-12-05）：airborne 增加 vel.y > 0 一项。
        // 原公式 g0 === null || prevY > g0 的缺陷：羊落地反弹后 prevY === 顶面且
        // vel.y > 0，下一帧被错判为 grounded，向上运动时不施加重力，凭空注入能量，
        // 反弹收敛到极限环、6 秒内停不下来。vel.y > 0 时羊一定在上升，必然在空中，
        // 故判 airborne、正常施加重力；反弹逐次衰减、最终停稳。只改这一行判定，
        // 不改重力、restitution、摩擦等任何物理参数。旧注释"按计划原文实现、不单
        // 方面改物理"已随本次裁决作废。
        const g0 = groundBelow(this.level, prevX, prevY, prevTime);
        const airborne = g0 === null || prevY > g0 || this.vel.y > 0;

        // 4. 速度积分 + 移位（摩擦地形取起跳点地形，保持旧行为）
        const terrain = this.terrainAt(prevX);
        this.vel = stepVelocity(this.vel, dt, terrain.kind, terrain.slopeAngle ?? 0, airborne, 1 - this.stats.slip);
        this.pos.x += this.vel.x * dt;
        this.pos.y += this.vel.y * dt;
        if (this.sampleTimer >= 0.1) {
            this.sampleTimer = 0;
            this.trail.push({ ...this.pos });
        }

        // 5. 落地检测（仅当 vel.y < 0；唯一依据是 landingTop 跨帧交点）
        let landedTop: number | null = null;
        if (this.vel.y < 0) {
            const hit = landingTop(this.level, prevX, prevY, prevTime, this.pos.x, this.pos.y, newTime);
            if (hit) {
                landedTop = hit.top;
                landImpact = -this.vel.y;
                if (landImpact >= 120) this.landings.push({ x: hit.x, impact: landImpact });
                this.pos = { x: hit.x, y: hit.top };
                this.vel.y = -this.vel.y * this.stats.restitution;
                if (Math.abs(this.vel.y) < 60) this.vel.y = 0;
                // 落地摩擦取落地点地形（物理上正确：摩擦来自落上去的那块地；
                // 若回归失败，退回起跳点地形，见计划 §4 阶段 1 第 5 步与 §9 风险 2）
                const landTerrain = this.terrainAt(hit.x);
                this.vel.x *= Math.max(0, 1 - terrainFriction(landTerrain.kind) * (1 - this.stats.slip) * dt * 4);
            }
        }

        // 6. 机关（顺序与原来一致：弹簧 / 石柱 / 木箱 / 盐块 / 剪毛站 / 压力板）
        this.level.mechanisms.forEach((m, i) => {
            const dx = this.pos.x - m.x;
            const dy = this.pos.y - m.y;
            const dist = Math.hypot(dx, dy);
            if (m.kind === 'spring' && !this.usedSprings.has(i) && dist < 70 && this.vel.y <= 0) {
                this.usedSprings.add(i);
                const imp = springImpulse(m.angle ?? 90, m.power ?? 700);
                this.vel.x += imp.x;
                this.vel.y = Math.max(this.vel.y, imp.y);
                events.push(`spring:${m.x}`);
            } else if (m.kind === 'stone' && dist < this.stats.radius + 30 && this.vel.x > 0) {
                this.vel = bounceVelocity(this.vel, { x: -1, y: 0 }, this.stats.restitution);
                this.pos.x = m.x - this.stats.radius - 30;
                events.push(`stone:${m.x}`);
            } else if (m.kind === 'crate' && !this.brokenCrates.has(i) && !this.pushedCrates.has(i) && dist < this.stats.radius + 34) {
                const impact = Math.hypot(this.vel.x, this.vel.y);
                if (crateBreaks(impact, this.stats.mass, m.hp ?? 1)) {
                    this.brokenCrates.add(i);
                    events.push(`crate-break:${m.x}`);
                } else {
                    // 木箱可破坏“或推动”——撞不碎就把它推开，代价是损失 30% 速度
                    this.pushedCrates.add(i);
                    this.vel.x *= 0.7;
                    this.vel.y *= 0.7;
                    events.push(`crate-push:${m.x}`);
                }
            } else if (m.kind === 'salt' && dist < (m.radius ?? 160)) {
                this.vel = saltAttraction(this.vel, { x: m.x - this.pos.x, y: m.y - this.pos.y }, dist, m.radius ?? 160, dt);
            } else if (m.kind === 'shearing' && !this.usedShearing.has(i) && dist < 60) {
                this.usedShearing.add(i);
                // 剪毛站切形态后数值要跟着变（之前是 const，woolNow 变了 stats 还停在蓬松羊，
                // 瘦毛的速度/体型/滑行加成全没生效，L9“剪毛才能过”在模拟里是假的）。
                this.wool = this.wool === 'fluffy' ? 'slim' : 'fluffy';
                this.stats = effectiveStats(this.sheep, this.wool);
                events.push(`shearing:${this.wool}`);
            } else if (m.kind === 'plate' && !this.pressedPlates.has(i) && dist < 70 && this.pos.y <= 70) {
                if (platePressed(this.stats.mass, m.requiredMass ?? 1.0)) {
                    this.pressedPlates.add(i);
                    events.push(`plate:${m.targetId ?? ''}`);
                }
            }
        });

        // 弹簧重武装扫掠（只在 level.springRearm === true 时执行，机关循环之后、停稳条件计算之前）：
        // 对每根弹簧算 dist，若 dist > 90 则 usedSprings.delete(i)（离场再进才可重触发）。
        if (this.level.springRearm === true) {
            this.level.mechanisms.forEach((m, i) => {
                if (m.kind !== 'spring') return;
                const dist = Math.hypot(this.pos.x - m.x, this.pos.y - m.y);
                if (dist > 90) this.usedSprings.delete(i);
            });
        }

        // 7. 计算停稳条件（只计算，不结束本步）
        let grounded: boolean;
        if (landedTop !== null) {
            // 本帧刚落地：grounded 直接取交点顶面，不再用 newTime 的 groundBelow 重算，
            // 避免移动浮岛每帧 ≤2.8 单位位移导致的边缘 flicker（见计划 §6.3）
            grounded = true;
        } else {
            const g1 = groundBelow(this.level, this.pos.x, this.pos.y, newTime);
            grounded = g1 !== null && Math.abs(this.pos.y - g1) < 1;
        }
        const stopCandidate = grounded && this.vel.y === 0 && Math.abs(this.vel.x) < 20;
        // 本步不返回、不结束——第 8–11 步全部照常执行。

        // 8. 检查点检测（只记录 + 发事件，不提交激活到 GameFlow；v7 两分支规则，见 v8 K.2）
        if (grounded) {
            const newly: number[] = [];
            (this.level.checkpoints ?? []).forEach((cp, i) => {
                if (i <= this.reachedCheckpoint) return;
                const paired = (this.level.floaters ?? []).find((f) => f.x === cp.x && f.y === cp.y);
                let hit: boolean;
                if (paired) {
                    // 浮岛检查点：接地且实际站在配对浮岛上，不要求 pos.x >= cp.x
                    hit = Math.abs(this.pos.y - cp.y) < 1
                        && Math.abs(this.pos.x - floaterX(paired, newTime)) <= (paired.width ?? 160) / 2;
                } else {
                    // 静态检查点：接地越过定义 x
                    hit = this.pos.x >= cp.x && Math.abs(this.pos.y - cp.y) < 1;
                }
                if (hit) newly.push(i);
            });
            for (const i of newly) {
                this.reachedCheckpoint = i;
                events.push(`checkpoint:${i}`);
            }
        }

        // 9. 星星段检测：本帧位移段与星星的最近点距离 < radius 即命中；每发只发一次
        const star = this.level.star;
        if (star && !this.starFired) {
            const d = this.pointSegmentDistance(star.x, star.y, prevX, prevY, this.pos.x, this.pos.y);
            if (d < star.radius) {
                this.starFired = true;
                events.push('star');
            }
        }

        // 10. 终点检测（只计算候选，不结束本步）
        const flagReached = reachedFlag(this.pos, this.level.flag, this.level.flagRadius);
        const plateOk = this.plateOk();

        // 11. 坠落/越界/超时候选（只计算布尔值，不结束本步）
        const fellCandidate = this.pos.y < this.level.killY
            || this.pos.x > this.levelWidth + 40
            || this.pos.x < -60;
        const timeoutCandidate = this.time >= this.maxTime;

        // 12. 最终结果统一确定（本步唯一结束点，优先级写死）
        this.events.push(...events);
        if (flagReached && plateOk) {
            return this.finish({ kind: 'win', stars: starsForLaunches(this.totalLaunches, this.level.parLaunches) }, events, landImpact);
        }
        if (stopCandidate && flagReached && !plateOk) {
            return this.finish({ kind: 'lose', reason: 'plate-missed' }, events, landImpact);
        }
        if (stopCandidate) {
            return this.finish({ kind: 'lose', reason: 'too-weak' }, events, landImpact);
        }
        if (fellCandidate) {
            return this.finish({ kind: 'lose', reason: 'fell' }, events, landImpact);
        }
        if (timeoutCandidate) {
            return this.finish({ kind: 'lose', reason: 'timeout' }, events, landImpact);
        }

        return {
            done: false,
            result: { kind: 'running' },
            pos: { ...this.pos },
            vel: { ...this.vel },
            time: this.time,
            wool: this.wool,
            events,
            landImpact,
            speed: Math.hypot(this.vel.x, this.vel.y),
            reachedCheckpoint: this.reachedCheckpoint,
        };
    }
}
