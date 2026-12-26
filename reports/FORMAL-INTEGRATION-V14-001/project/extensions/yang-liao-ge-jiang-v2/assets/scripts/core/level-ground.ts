// 地面查询（P1 步骤 2，v8 G.5 唯一接口 + v1.2 跨帧落地检测）
// 纯 TypeScript，不依赖 Cocos 引擎，可独立编译、独立测试。
//
// v8 G.5 定死：
//   groundBelow(level, x, y, levelTime): number | null
//     —— x 处、顶面 ≤ y 的所有地面（含移动浮岛瞬时位置）中取最高顶面；无候选返回 null（沟壑）。
//   floaterX(f, levelTime): number
//     —— 浮岛中心 x 的纯函数：f.x + f.amp·sin(2π·levelTime / f.period)。
//     唯一时间源是 GameFlow.levelTime：有效模拟时间（只按实际模拟步推进，见计划 §5）；浮岛只水平移动。
// v1.2 新增：
//   landingTop(level, prevX, prevY, prevTime, newX, newY, newTime): { top, x } | null
//     —— 跨帧落地检测（线段相交法）：上一帧 (prevX, prevY, prevTime) 到当前帧
//     (newX, newY, newTime) 的线段跨越的最高顶面；无跨越返回 null。
//     v1.1 的"同一 x、同一 t 查 gPrev/gNew"不够：羊的 x 在变、浮岛的中心在变，
//     必须用两帧各自的 X、Y、Time。静态地形按 [x0,x1] 与交点 xCross 判定，
//     移动浮岛按交点时刻 tCross 的 floaterX(f, tCross) 判定。
// 物理简化（v8 G.5，沿用）：
//   1. 平台无下沿碰撞：羊从高台/浮岛下方升起时会穿过板体（groundBelow 只认"下方最高的顶面"）。
//   2. 浮岛只水平移动，不做上下浮动与旋转。

import { CheckpointDef, FloaterDef, LevelDef, Vec2 } from './types';

/** 浮岛中心 x 的纯函数（v8 L 节）：f.x + f.amp·sin(2π·levelTime / f.period) */
export function floaterX(f: FloaterDef, levelTime: number): number {
    return f.x + f.amp * Math.sin((2 * Math.PI * levelTime) / f.period);
}

/**
 * x 处、顶面 ≤ y 的所有地面（含移动浮岛瞬时位置）中取最高顶面；无候选返回 null（沟壑）。
 * 静态地形段 [x0,x1] 顶面 top（缺省 60），x ∈ [x0,x1] && top ≤ y 即候选；
 * 移动浮岛中心 floaterX(f, levelTime)、宽 width、顶面 y，
 * x ∈ [floaterX − width/2, floaterX + width/2] && f.y ≤ y 即候选。
 */
export function groundBelow(level: LevelDef, x: number, y: number, levelTime: number): number | null {
    let best: number | null = null;
    for (const seg of level.terrains) {
        const top = seg.top ?? 60;
        if (x >= seg.x0 && x <= seg.x1 && top <= y) {
            if (best === null || top > best) best = top;
        }
    }
    for (const f of level.floaters ?? []) {
        const cx = floaterX(f, levelTime);
        const half = (f.width ?? 160) / 2;
        if (x >= cx - half && x <= cx + half && f.y <= y) {
            if (best === null || f.y > best) best = f.y;
        }
    }
    return best;
}

/** landingTop 的返回值：跨越的顶面高度 + 交点 x */
export interface LandingTop {
    top: number;
    x: number;
}

/**
 * 跨帧落地检测（v1.2，线段相交法）。
 * 上一帧 (prevX, prevY, prevTime) → 当前帧 (newX, newY, newTime) 的线段，
 * 若在下落（prevY > newY）时跨越了某个顶面，返回其中最高的那个顶面与交点 x；
 * 无跨越（或无竖直位移、或上升）返回 null。
 *
 * 静态地形段 [x0,x1]、顶面 T：若 prevY >= T && newY <= T，算交点
 *   xCross = prevX + (newX − prevX) × (prevY − T) / (prevY − newY)；
 *   xCross ∈ [x0,x1] 即跨越。
 * 移动浮岛 f、顶面 T = f.y、宽 w：若 prevY >= T && newY <= T，算 xCross（同上）
 *   与交点时刻 tCross = prevTime + (newTime − prevTime) × (prevY − T) / (prevY − newY)；
 *   浮岛在交点时刻的中心为 floaterX(f, tCross)；
 *   xCross ∈ [floaterX(f, tCross) − w/2, floaterX(f, tCross) + w/2] 即跨越。
 * 在所有跨越的顶面中取最高者（下落时先碰到最高顶面）。
 * 注意：prevY == newY（无竖直位移）或上升时不做落地判定，直接返回 null。
 */
export function landingTop(
    level: LevelDef,
    prevX: number,
    prevY: number,
    prevTime: number,
    newX: number,
    newY: number,
    newTime: number,
): LandingTop | null {
    // 无竖直位移或上升：不可能跨越顶面（落地只发生在下落时）
    if (prevY <= newY) return null;
    const dy = prevY - newY;
    const dt = newTime - prevTime;
    let best: LandingTop | null = null;

    for (const seg of level.terrains) {
        const top = seg.top ?? 60;
        if (prevY >= top && newY <= top) {
            const xCross = prevX + ((newX - prevX) * (prevY - top)) / dy;
            if (xCross >= seg.x0 && xCross <= seg.x1) {
                if (best === null || top > best.top) best = { top, x: xCross };
            }
        }
    }
    for (const f of level.floaters ?? []) {
        const top = f.y;
        if (prevY >= top && newY <= top) {
            const ratio = (prevY - top) / dy;
            const xCross = prevX + (newX - prevX) * ratio;
            const tCross = prevTime + dt * ratio;
            const cx = floaterX(f, tCross);
            const half = (f.width ?? 160) / 2;
            if (xCross >= cx - half && xCross <= cx + half) {
                if (best === null || top > best.top) best = { top, x: xCross };
            }
        }
    }
    return best;
}

// ---- P1 步骤 4 阶段 2：纯逻辑辅助函数（v7 §4 阶段 2；不改已有三个函数） ----

/** CheckpointRecord（运行时激活记录；全部字段由定义算出，不含羊的位置） */
export interface CheckpointRecord {
    /** checkpoints 数组下标 */
    index: number;
    /** 关卡数据里的检查点定义 */
    def: CheckpointDef;
    kind: 'static' | 'floater';
    /** kind==='floater' 时，floaters 数组下标 */
    floaterIndex?: number;
    /** kind==='floater' 时，def.x − floater.x（由定义算出，D 为 0） */
    offsetX?: number;
}

/**
 * 识别当前承载浮岛（阶段 2，§6.1）。
 * g = groundBelow(level, x, y, time)；g===null 或 |y−g|>=1 → null（没站在任何地面上）。
 * 否则在 level.floaters 里找 f.y===g 且 x ∈ [floaterX(f,time)−f.width/2, floaterX(f,time)+f.width/2] 的浮岛。
 * 浮岛优先于静态地面。时间参数必须是有效模拟时间（见计划 §5）。
 */
export function standingFloater(level: LevelDef, x: number, y: number, time: number): FloaterDef | null {
    const g = groundBelow(level, x, y, time);
    if (g === null || Math.abs(y - g) >= 1) return null;
    for (const f of level.floaters ?? []) {
        if (f.y === g) {
            const cx = floaterX(f, time);
            const half = f.width / 2;
            if (x >= cx - half && x <= cx + half) return f;
        }
    }
    return null;
}

/**
 * 承载位移（阶段 2，§6.1）。用上一帧的状态识别 standingFloater；无 → 0；
 * 返回 floaterX(f, newTime) − floaterX(f, prevTime)。只返回位移量，不碰速度；地面高度不变。
 */
export function floaterCarryDx(level: LevelDef, x: number, y: number, prevTime: number, newTime: number): number {
    const f = standingFloater(level, x, y, prevTime);
    if (f === null) return 0;
    return floaterX(f, newTime) - floaterX(f, prevTime);
}

/**
 * 接地时已满足激活条件的检查点下标（最大者），未满足返回 -1（阶段 2，§6.2；v7 两分支，与 stepper 第 8 步同一规则）。
 * 先算 grounded（groundBelow == y，容差 1）；未接地返回 -1。
 * 静态检查点：x >= cp.x 且 |y−cp.y| < 1；浮岛检查点：|y−cp.y| < 1 且 |x − floaterX(paired,time)| <= (paired.width ?? 160)/2，不要求 x >= cp.x。
 * 只做判定，不提交激活；不决定检查点的身份与所属浮岛（那是 resolveCheckpoint 的事）。
 */
export function checkCheckpoint(level: LevelDef, x: number, y: number, time: number): number {
    const g = groundBelow(level, x, y, time);
    if (g === null || Math.abs(y - g) >= 1) return -1;
    let best = -1;
    const cps = level.checkpoints ?? [];
    for (let i = 0; i < cps.length; i++) {
        const cp = cps[i];
        const paired = (level.floaters ?? []).find((f) => f.x === cp.x && f.y === cp.y);
        if (paired !== undefined) {
            if (Math.abs(y - cp.y) < 1 && Math.abs(x - floaterX(paired, time)) <= (paired.width ?? 160) / 2) {
                best = i;
            }
        } else {
            if (x >= cp.x && Math.abs(y - cp.y) < 1) {
                best = i;
            }
        }
    }
    return best;
}

/**
 * 星星线段最近点收集判定（阶段 2，§7.1）。点（星星中心）到线段（上一帧位置 → 当前位置）的最近点距离 < star.radius 即命中。
 * 线段退化为点时退化为点距。不用单帧点距，避免高速飞越漏收集。
 */
export function starSegmentHit(star: { x: number; y: number; radius: number }, prevX: number, prevY: number, newX: number, newY: number): boolean {
    const dx = newX - prevX;
    const dy = newY - prevY;
    const lenSq = dx * dx + dy * dy;
    let cx: number;
    let cy: number;
    if (lenSq === 0) {
        cx = prevX;
        cy = prevY;
    } else {
        let t = ((star.x - prevX) * dx + (star.y - prevY) * dy) / lenSq;
        t = Math.max(0, Math.min(1, t));
        cx = prevX + t * dx;
        cy = prevY + t * dy;
    }
    return Math.hypot(star.x - cx, star.y - cy) < star.radius;
}

/**
 * 按检查点定义解析身份与所属浮岛（阶段 2，§6.2）。只读定义，不读羊的位置；groundId 不参与查找。
 * def = (level.checkpoints ?? [])[index]，无定义返回 null；
 * floaterIndex = (level.floaters ?? []).findIndex(f => f.x === def.x && f.y === def.y)；
 * >= 0 → { index, def, kind: 'floater', floaterIndex, offsetX: def.x − f.x }，否则 → { index, def, kind: 'static' }。
 */
export function resolveCheckpoint(level: LevelDef, index: number): CheckpointRecord | null {
    const def = (level.checkpoints ?? [])[index];
    if (!def) return null;
    const floaters = level.floaters ?? [];
    const floaterIndex = floaters.findIndex((f) => f.x === def.x && f.y === def.y);
    if (floaterIndex >= 0) {
        return { index, def, kind: 'floater', floaterIndex, offsetX: def.x - floaters[floaterIndex].x };
    }
    return { index, def, kind: 'static' };
}

/**
 * 按记录与当前时间算重生坐标（阶段 2，§6.2）。static → { def.x, def.y }；
 * floater → { floaterX(f, time) + (record.offsetX ?? 0), f.y }，f = level.floaters[record.floaterIndex]，time 取当前有效模拟时间。
 * 注：计划原文 `f = level.floaters[record.floaterIndex]` 在 strict 下须处理可选字段；
 *   此处先判 kind/floaterIndex/f 存在，非法记录回退到定义坐标（resolveCheckpoint 产出的记录恒合法，不走回退）。
 */
export function checkpointRespawnPoint(level: LevelDef, record: CheckpointRecord, time: number): Vec2 {
    if (record.kind === 'floater' && record.floaterIndex !== undefined) {
        const f = (level.floaters ?? [])[record.floaterIndex];
        if (f) {
            return { x: floaterX(f, time) + (record.offsetX ?? 0), y: f.y };
        }
    }
    return { x: record.def.x, y: record.def.y };
}
