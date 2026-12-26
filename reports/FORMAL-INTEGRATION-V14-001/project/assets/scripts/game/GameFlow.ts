// 游戏流程控制器（纯类，不是 Cocos 组件）
// 核心循环：observe → plan → charge → sprint → resolve
// 物理只有一份：SprintStepper（core/）。GameFlow 不算物理，只负责
// 收触摸 → 算蓄力 → 起 stepper → 每帧把 stepper 的位置/事件翻译成
// 表现层调用（羊动作、特效、HUD、相机）。
// 由 GameBootstrap 创建并驱动（start / update / destroy），
// 不挂在场景里、不靠 @property 拿引用——引用由 Bootstrap 在构造时注入，
// 场景文件里不再有 7 处交叉引用，从根上避开 UUID/引用手写错误的土壤。

import { EventTouch, Input, Vec2, input, view } from 'cc';
import { getLevel, validateLevels } from '../core/levels';
import { FIRST_LEVEL_V2 } from '../core/first-level';
import { chargeFeedback, computeReleaseInput } from '../core/game-state';
import { SprintStepper, StepOutcome } from '../core/sprint-stepper';
import { FixedStepRunner, MAX_FRAME_DT } from '../core/fixed-timestep';
import { screenDragToLogicVector, ScreenSize, DEFAULT_SCREEN_SIZE, CameraParams, SCREEN_MAPPING, cameraBounds } from '../core/screen-mapping';
import { floaterCarryDx, groundBelow, resolveCheckpoint, checkpointRespawnPoint, CheckpointRecord } from '../core/level-ground';
import { LevelDef, SheepType, WoolForm, GamePhase, Vec2 as CoreVec2 } from '../core/types';
import { SheepView } from '../components/SheepView';
import { LevelView } from '../components/LevelView';
import { HudView } from '../components/HudView';
import { EffectsView } from '../components/EffectsView';
import { CameraRig, CAMERA_X_MIN, CAMERA_X_MAX } from '../components/CameraRig';

/** GameFlow 的依赖：全部由 GameBootstrap 注入，不经过场景 @property */
export interface GameFlowDeps {
    sheep: SheepView;
    level: LevelView;
    hud: HudView;
    /** 特效可空：不填就不播占位特效 */
    fx: EffectsView | null;
    /** 相机可空：不填就按羊位置估算相机 X */
    camera: CameraRig | null;
}

export class GameFlow {
    private readonly sheep: SheepView;
    private readonly levelView: LevelView;
    private readonly hud: HudView;
    private readonly fx: EffectsView | null;
    private readonly camera: CameraRig | null;

    /** 最大拖动距离（逻辑单位），对应蓄力 1.0 */
    public maxPull = 260;
    /** 第一关专用场景：用 FIRST_LEVEL，不加载 levels.ts 的 L1 */
    public useFirstLevel = true;

    private phase: GamePhase = 'observe';
    private level: LevelDef = FIRST_LEVEL_V2;
    private sheepType: SheepType = 'fluffy'; // 首发主角：蓬松羊
    private wool: WoolForm = 'fluffy';
    private launches = 0;

    /** 有效模拟时间（§5.1：物理与浮岛显示共用的唯一时间线，不是墙钟时间） */
    private levelTime = 0;
    /** 发射瞬间的 levelTime（onTouchEnd 建 stepper 之前取值） */
    private sprintT0 = 0;
    /** GameFlow 钳制输入 dt 的丢弃（整关级，只计 (B) 类，见 §5.2） */
    private clampedTotal = 0;
    /** 已结束发射的累计模拟秒数（整关级实时统计的 closed 部分，见 §5.2） */
    private closedSimulated = 0;
    /** 已结束发射的累计丢弃秒数（整关级实时统计的 closed 部分，见 §5.2） */
    private closedDiscarded = 0;

    /** attempt 级状态（§4 阶段 4 第 2 条）：五组集合 + 已收集星星 + 检查点记录。
     * loadLevel/retry 全重置；检查点重生不重置其中任何一项。 */
    private brokenCrates = new Set<number>();
    private pushedCrates = new Set<number>();
    private usedShearing = new Set<number>();
    private pressedPlates = new Set<number>();
    /** 共享弹簧 Set（仅当 level.springRearm 为 true 时持有与传入；旧关不持有） */
    private sharedSprings = new Set<number>();
    private starCollected = false;
    private lastCheckpoint: CheckpointRecord | null = null;
    private lastCheckpointIndex = -1;

    private stepper: SprintStepper | null = null;
    private runner: FixedStepRunner | null = null;
    private pos: CoreVec2 = { x: 120, y: 60 };
    private riskWarned = false;
    private screenSize: ScreenSize = { ...DEFAULT_SCREEN_SIZE };

    private dragStart = new Vec2(0, 0);
    private dragging = false;
    private power = 0;
    private sprintTime = 0;
    private started = false;

    constructor(deps: GameFlowDeps) {
        this.sheep = deps.sheep;
        this.levelView = deps.level;
        this.hud = deps.hud;
        this.fx = deps.fx;
        this.camera = deps.camera;
    }

    /** 启动：订阅输入、加载第一关。由 GameBootstrap.onLoad 调一次。 */
    public start(): void {
        if (this.started) return;
        this.started = true;
        validateLevels();
        this.refreshScreenSize();
        this.hud.bindRetry(() => this.retry());
        this.loadLevel(1);
        input.on(Input.EventType.TOUCH_START, this.onTouchStart, this);
        input.on(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
        input.on(Input.EventType.TOUCH_END, this.onTouchEnd, this);
        input.on(Input.EventType.TOUCH_CANCEL, this.onTouchCancel, this);
    }

    /** 停止：取消输入订阅。由 GameBootstrap.onDestroy 调。 */
    public destroy(): void {
        if (!this.started) return;
        this.started = false;
        input.off(Input.EventType.TOUCH_START, this.onTouchStart, this);
        input.off(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
        input.off(Input.EventType.TOUCH_END, this.onTouchEnd, this);
        input.off(Input.EventType.TOUCH_CANCEL, this.onTouchCancel, this);
    }

    /** 当前有效模拟时间（公开只读，供测试读） */
    public getLevelTime(): number {
        return this.levelTime;
    }

    /** GameFlow 钳制丢弃累计（整关级，只计 (B) 类） */
    public get totalClamped(): number {
        return this.clampedTotal;
    }

    /** 整关级累计模拟秒数（实时值 = 已结束发射累计 + 当前 runner 的 totalSimulated） */
    public get levelTotalSimulated(): number {
        return this.closedSimulated + (this.runner ? this.runner.totalSimulated : 0);
    }

    /** 整关级累计丢弃秒数（实时值 = 已结束发射累计 + 当前 runner 的 totalDiscarded） */
    public get levelTotalDiscarded(): number {
        return this.closedDiscarded + (this.runner ? this.runner.totalDiscarded : 0);
    }

    /** 当前 runner 累积器余量（无 runner 时为 0） */
    public get pendingAccumulator(): number {
        return this.runner ? this.runner.pendingTime : 0;
    }

    /** 换关；第一关专用场景用 FIRST_LEVEL_V2，不走 levels.ts */
    public loadLevel(id: number): void {
        this.level = this.useFirstLevel ? FIRST_LEVEL_V2 : getLevel(id);
        this.phase = 'observe';
        this.launches = 0;
        this.stepper = null;
        this.runner = null;
        // 时间与整关级审计计数全清零（§5.2 重置规则）
        this.levelTime = 0;
        this.sprintT0 = 0;
        this.clampedTotal = 0;
        this.closedSimulated = 0;
        this.closedDiscarded = 0;
        // attempt 级状态全重置
        this.brokenCrates.clear();
        this.pushedCrates.clear();
        this.usedShearing.clear();
        this.pressedPlates.clear();
        this.sharedSprings.clear();
        this.starCollected = false;
        this.lastCheckpoint = null;
        this.lastCheckpointIndex = -1;
        this.pos = { x: this.level.start.x, y: this.level.start.y };
        this.power = 0;
        this.riskWarned = false;
        this.levelView.build(this.level);
        this.hud.showLevel(this.level);
        // 羊毛状态也要同步：之前只在换毛时才写 WoolLabel，开局和重试后它一直显示
        // 编辑器里的占位文字（或空）。开局羊毛恒为当前 this.wool（默认蓬松）。
        this.hud.showWool(this.wool);
        this.syncSheepNode();
        // 相机边界按本关宽度与当前屏幕尺寸算（Node mock 里是 720×1280）
        const maxX1 = Math.max(...this.level.terrains.map((t) => t.x1));
        const { minX, maxX } = cameraBounds(this.level.width ?? maxX1, this.screenSize);
        this.camera?.setBounds(minX, maxX);
        this.camera?.snap();
    }

    /** 选羊（三只都有功能：蓬松跳跃 / 犟角突破 / 酷酷闯关） */
    public selectSheep(type: SheepType): void {
        this.sheepType = type;
        this.wool = 'fluffy';
        this.sheep.applySheep(type, this.wool);
        this.hud.showSheep(type);
    }

    /** 剪毛站切换羊毛形态（只能在指定位置切换，不能随时无限切） */
    public switchWool(wool: WoolForm): void {
        this.wool = wool;
        this.sheep.applySheep(this.sheepType, wool);
        this.hud.showWool(wool);
    }

    /** 触摸换算用的相机 X：有 CameraRig 就读它实际的位置，没有就按羊位置估算 */
    private currentCameraX(): number {
        if (this.camera) return this.camera.cameraX;
        return Math.max(CAMERA_X_MIN, Math.min(CAMERA_X_MAX, this.pos.x));
    }

    /** 拖动换算用的相机参数（Y/Z/lookY）：有 CameraRig 就读它实际的位置，
     * 总览/跟随两种模式都对；没有就用跟随镜头的默认值（与 SCREEN_MAPPING 一致）。
     * 相机拉远到总览后必须传实际值，否则换算仍按 (560,560) 算，拖动方向和蓄力全错。 */
    private currentCameraParams(): CameraParams {
        if (this.camera) {
            return { y: this.camera.cameraY, z: this.camera.cameraZ, lookY: this.camera.lookY };
        }
        return { y: SCREEN_MAPPING.cameraY, z: SCREEN_MAPPING.cameraZ, lookY: SCREEN_MAPPING.lookY };
    }

    /** 读运行时真实可见尺寸（点坐标，与 getLocation() 同一坐标系） */
    private refreshScreenSize(): void {
        try {
            const vs = view.getVisibleSize();
            if (vs && vs.width > 0 && vs.height > 0) {
                this.screenSize = { width: vs.width, height: vs.height };
            }
        } catch (e) {
            // view 在编辑器预览里一定存在；这里只防万一，失败就用默认值
        }
    }

    private onTouchStart(event: EventTouch): void {
        if (this.phase !== 'observe' && this.phase !== 'plan') {
            return;
        }
        this.refreshScreenSize();
        const loc = event.getLocation();
        this.dragStart.set(loc.x, loc.y);
        this.dragging = true;
        this.phase = 'charge';
    }

    private onTouchMove(event: EventTouch): void {
        if (!this.dragging || this.phase !== 'charge') {
            return;
        }
        const loc = event.getLocation();
        const drag = screenDragToLogicVector(this.dragStart.x, this.dragStart.y, loc.x, loc.y, this.currentCameraX(), this.screenSize, this.currentCameraParams());
        const pull = drag ? Math.hypot(drag.x, drag.y) : 0;
        const fb = chargeFeedback(pull, this.maxPull);
        this.power = fb.power;
        this.sheep.applyCharge(fb);
        this.hud.showCharge(fb);
        if (fb.risk && !this.riskWarned) {
            this.riskWarned = true;
            this.sheep.onWoolPuff();
            this.fx?.playEffect({ kind: 'charge-shake', x: this.pos.x, y: this.pos.y, intensity: 1, at: 0 });
        }
    }

    private onTouchEnd(event: EventTouch): void {
        if (!this.dragging || this.phase !== 'charge') {
            return;
        }
        this.dragging = false;
        const loc = event.getLocation();
        // 松手蓄力按最终触摸坐标重算，不用最后一次 TOUCH_MOVE 留下的旧 power
        const release = computeReleaseInput(
            this.dragStart.x, this.dragStart.y, loc.x, loc.y,
            this.currentCameraX(), this.screenSize, this.maxPull, this.currentCameraParams(),
        );
        if (!release || release.launch.pullLength < 24 || release.feedback.power < 0.05) {
            this.phase = 'plan';
            this.power = 0;
            this.sheep.applyCharge(chargeFeedback(0));
            this.hud.showCharge(chargeFeedback(0));
            return;
        }
        this.power = release.feedback.power;
        this.sheep.applyCharge(release.feedback);
        this.hud.showCharge(release.feedback);
        // 唯一计数点：有效松手才计数（§7.2）
        this.launches += 1;
        this.sprintT0 = this.levelTime;
        // 替换守卫（§5.2）：建新 runner 前若旧 runner 还在，先把它的两项计数转入 closed 再置空
        if (this.runner !== null) {
            this.closedSimulated += this.runner.totalSimulated;
            this.closedDiscarded += this.runner.totalDiscarded;
            this.runner = null;
        }
        this.stepper = new SprintStepper({
            level: this.level,
            sheep: this.sheepType,
            wool: this.wool,
            dir: release.launch.dir,
            power: release.feedback.power,
            startPos: this.pos,
            t0: this.levelTime,
            totalLaunches: this.launches,
            brokenCrates: this.brokenCrates,
            pushedCrates: this.pushedCrates,
            // 仅当 level.springRearm 为 true 时传共享 Set；旧关不传，每发新建（旧行为不变）
            sharedSprings: this.level.springRearm === true ? this.sharedSprings : undefined,
            usedShearing: this.usedShearing,
            pressedPlates: this.pressedPlates,
            starCollected: this.starCollected,
        });
        this.runner = new FixedStepRunner(this.stepper);
        this.phase = 'sprint';
        this.sprintTime = 0;
        this.sheep.onLaunch();
        this.hud.showSprint();
    }

    private onTouchCancel(): void {
        // 触摸取消 = 不发射：直接回待机，蓄力表现和 HUD 一并清零
        this.dragging = false;
        if (this.phase === 'charge') {
            this.phase = 'plan';
            this.power = 0;
            this.sheep.applyCharge(chargeFeedback(0));
            this.hud.showCharge(chargeFeedback(0));
        }
    }

    /** 每帧由 GameBootstrap.update 驱动；时间推进、承载、冲刺、浮岛显示都在这里按固定顺序执行 */
    public update(dt: number): void {
        const dtC = Math.min(Math.max(dt, 0), MAX_FRAME_DT);
        const prevLevelTime = this.levelTime;
        if (dt > MAX_FRAME_DT) this.clampedTotal += dt - MAX_FRAME_DT;
        if (this.phase === 'sprint' && this.stepper && this.runner) {
            // 冲刺阶段：逐条处理每个 StepOutcome，先同步到产生本结果的那一步的绝对模拟时间再处理
            for (const out of this.runner.frame(dtC)) {
                this.levelTime = this.sprintT0 + out.time;
                this.handleStepOutcome(out);
                if (out.done) break;
            }
        } else {
            // 非冲刺阶段（observe/plan/charge/resolve）：levelTime += dtC，全额推进
            this.levelTime += dtC;
            if (this.phase === 'plan' || this.phase === 'charge') {
                // 承载：只在 plan/charge 阶段；sprint 阶段绝不承载
                const dx = floaterCarryDx(this.level, this.pos.x, this.pos.y, prevLevelTime, this.levelTime);
                if (dx !== 0) {
                    this.pos.x += dx;
                    this.syncSheepNode();
                }
            }
        }
        // 每帧、每个阶段的最后一行：用与物理计算同一个时间值更新浮岛显示
        this.levelView.syncFloaters(this.levelTime);
    }

    /** 一步物理结果 → 表现层：位置、速度线、落地、机关事件、羊毛形态、分出胜负 */
    private handleStepOutcome(out: StepOutcome): void {
        // 此时 this.levelTime 已是产生本结果的那一步的绝对模拟时间；本函数内部所有时间参数一律用它
        this.pos = { ...out.pos };
        this.sprintTime = out.time;
        this.syncSheepNode();

        if (out.speed > 650) {
            this.fx?.playEffect({ kind: 'speed-lines', x: out.pos.x, y: out.pos.y, intensity: Math.min(1, out.speed / 900), at: out.time });
        }
        if (out.landImpact > 0) {
            this.sheep.onLand();
            // 落地尘土 y 取落地点顶面（groundBelow 点查询），不是写死的 60
            const groundY = groundBelow(this.level, out.pos.x, out.pos.y, this.levelTime) ?? 60;
            if (out.landImpact >= 120) this.fx?.dust(out.pos.x, groundY, Math.min(1, out.landImpact / 800));
        }
        // 事件循环：out.done 时仍先处理全部事件再分流（事件先于最终结果提交）
        for (const e of out.events) {
            const [kind, arg] = e.split(':');
            const x = Number(arg) || 0;
            // 机关特效落点 y 取该 x 的最高地面（groundBelow 点查询，y=1000 兜底全高）
            const gy = groundBelow(this.level, x, 1000, this.levelTime) ?? 60;
            if (kind === 'spring') {
                this.sheep.onSpring();
                this.fx?.spring(x, gy);
            } else if (kind === 'stone') {
                this.sheep.onCollide();
                this.fx?.stars(x, gy);
            } else if (kind === 'crate-break') {
                this.fx?.playEffect({ kind: 'crate-fragments', x, y: gy, intensity: 1, at: out.time });
                this.fx?.stars(x, gy, 0.6);
            } else if (kind === 'crate-push') {
                this.fx?.dust(x, gy, 0.8);
            } else if (kind === 'shearing') {
                this.sheep.onWoolPuff();
            } else if (kind === 'plate') {
                this.fx?.stars(out.pos.x, 90, 0.5);
            } else if (kind === 'checkpoint') {
                this.submitCheckpoint(x);
            } else if (kind === 'star') {
                this.submitStar();
            }
        }
        if (out.wool !== this.wool) this.switchWool(out.wool);

        if (out.done) {
            // 发射结束的整关级转移（每发恰好一次）：先把本发 runner 的两项计数一次性转入 closed，再置空
            if (this.runner) {
                this.closedSimulated += this.runner.totalSimulated;
                this.closedDiscarded += this.runner.totalDiscarded;
                this.runner = null;
            }
            if (out.result.kind === 'win') {
                this.resolve(true, out.result.stars);
                this.onWinHook();
            } else if (out.result.kind === 'lose') {
                if (out.result.reason === 'too-weak') {
                    // 停稳续拉：羊留在实际停稳位置，不回出生点；不调 onLose，不进 resolve
                    this.phase = 'plan';
                    this.sheep.onStopResume();
                    this.hud.clearResult();
                    // 失败飘字 A1：锚在停稳位置
                    this.fx?.failFloat('too-weak', false, this.pos.x, this.pos.y);
                } else if (out.result.reason === 'fell' || out.result.reason === 'timeout') {
                    this.respawnAfterFall(out.result.reason);
                } else if (out.result.reason === 'plate-missed') {
                    this.resolve(false, '门没开！先踩一下压力板');
                } else {
                    this.resolve(false, '没冲到终点，再拉一次！');
                }
            }
        }
    }

    /** 检查点激活提交（事件驱动）：身份与所属浮岛由检查点定义确定，不由羊停稳位置推断 */
    private submitCheckpoint(index: number): void {
        if (index <= this.lastCheckpointIndex) return;
        const record = resolveCheckpoint(this.level, index);
        if (!record) return;
        this.lastCheckpointIndex = index;
        this.lastCheckpoint = record;
        this.sheep.onProud();
        // 飘字坐标取记录的定义坐标：静态取 def.x/def.y，浮岛取当前重生点
        const p = record.kind === 'floater'
            ? checkpointRespawnPoint(this.level, record, this.levelTime)
            : { x: record.def.x, y: record.def.y };
        this.fx?.checkpoint(p.x, p.y);
    }

    /** 星星收集提交：一次尝试只收集一次 */
    private submitStar(): void {
        if (this.starCollected) return;
        this.starCollected = true;
        this.levelView.hideStar();
        const star = this.level.star;
        if (star) this.fx?.starCollected(star.x, star.y);
        this.sheep.onProud();
    }

    /** fell/timeout 后的检查点重生：重生不重置发射次数、机关状态、星星状态 */
    private respawnAfterFall(reason: 'fell' | 'timeout'): void {
        let respawn = { ...this.level.start };
        let fromCheckpoint = false;
        if (this.lastCheckpoint) {
            respawn = checkpointRespawnPoint(this.level, this.lastCheckpoint, this.levelTime);
            fromCheckpoint = true;
        }
        // 重生后重新确认地面归属：失败回退到出生点
        const g = groundBelow(this.level, respawn.x, respawn.y, this.levelTime);
        if (g === null || Math.abs(respawn.y - g) >= 1) {
            respawn = { ...this.level.start };
            fromCheckpoint = false;
        }
        this.pos = respawn;
        this.syncSheepNode();
        this.camera?.snap();
        this.phase = 'plan';
        this.sheep.onLose();
        // 失败飘字 A1（方案 a）：重生路径上用失败飘字替换原有的 fx.checkpoint，
        // 避免两段文字同坐标同帧重叠；文案按实际重生目标区分（检查点 / 出生点）。
        // 调用点在位置同步、相机复位、phase 回 plan 之后，即重生完成后（不等 0.3 秒蔫动作播完）。
        this.fx?.failFloat(reason, fromCheckpoint, respawn.x, respawn.y);
    }

    /** 胜负结算：星数只取 stepper 结果里的 stars，只算一次 */
    private resolve(win: boolean, arg?: number | string): void {
        this.phase = 'resolve';
        if (win) {
            const stars = typeof arg === 'number' ? arg : 0;
            this.hud.showWin(stars);
            this.sheep.onWin();
        } else {
            const reason = typeof arg === 'string' ? arg : '没冲到终点，再拉一次！';
            this.hud.showLose(reason);
            this.sheep.onLose();
        }
    }

    /** onWin 回调点（空钩子：阶段 4 不做界面、不加 HUD 按钮） */
    private onWinHook(): void {
        // 空钩子，留给后续阶段接通关流程
    }

    /** 重试：重新加载第一关，重建关卡、清零计数、复位相机与 HUD */
    public retry(): void {
        this.dragging = false;
        this.sprintTime = 0;
        this.loadLevel(1);
    }

    private syncSheepNode(): void {
        // 逻辑坐标 → 3D 斜俯视表现坐标：(x, y, 0)
        this.sheep.setBasePosition(this.pos.x, this.pos.y);
    }
}
