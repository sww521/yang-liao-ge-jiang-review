// P1 步骤 3 FIRST_LEVEL_V2 数据扫测（v8 B 节 + K.2 + K.3）。
// 跑法：先 tsc -p tsconfig.json（输出到 tools/verify/dist），再 node tools/verify/sweep-v2-data.mjs
// 扫的是 first-level.ts 的 FIRST_LEVEL_V2 真实数据，不是手写测试关。
// 断言分七组：① 数据与 v8 B 节逐项一致（逐项打勾，含关卡名/ID/世界名、静止浮岛 period）；
// ② 地形连续与三处缺口；③ groundBelow 在真实数据上；④ 浮岛 B 的正弦运动（floaterX）；
// ⑤ landingTop 在真实数据上（含 B 跨帧落地按交点时刻算位置、x=2700 大缺口不误判）；
// ⑥ 检查点重生安全（K.2）；⑦ 金色星星（K.3）。
// 注意：本步骤不切换 GameFlow（审核决定），只验证数据；landingTop 本身不改，
// 这里只验证真实数据与地面接口一致，stepper 接入是步骤 4 的事。

import { FIRST_LEVEL, FIRST_LEVEL_V2 } from './dist/scripts/core/first-level.js';
import { groundBelow, floaterX, landingTop } from './dist/scripts/core/level-ground.js';

function close(a, b, tol) { return Math.abs(a - b) <= tol; }

let pass = 0;
let fail = 0;
function check(name, cond, extra = '') {
    if (cond) { pass++; console.log(`  PASS ${name}`); }
    else { fail++; console.log(`  FAIL ${name} ${extra}`); }
}

const L = FIRST_LEVEL_V2;
const T = (i) => L.terrains[i];
const M = (i) => L.mechanisms[i];
const F = (i) => L.floaters[i];
const C = (i) => L.checkpoints[i];

console.log('== 数据与 v8 B 节逐项一致 ==');
check('地图宽 3960', L.width === 3960, `得 ${L.width}`);
check('关卡 ID 1', L.id === 1, `得 ${L.id}`);
check('关卡名是《第一次犟起来》', L.name === '第 1 关 · 第一次犟起来', L.name);
check('世界名是咩咩草原', L.world === '咩咩草原', L.world);
check('出生点 (120,60)', L.start.x === 120 && L.start.y === 60, JSON.stringify(L.start));
check('终点旗 (3760,240) 半径 55', L.flag.x === 3760 && L.flag.y === 240 && L.flagRadius === 55, JSON.stringify(L.flag));
check('killY -80', L.killY === -80, `得 ${L.killY}`);
check('parLaunches 9', L.parLaunches === 9, `得 ${L.parLaunches}`);
check('教学文案是 v8 新文案', L.teaching === '按住蓬松羊往左拖，松手冲！撞碎木箱、踩弹簧上高台，斜着跳上浮岛，够到终点旗子。', L.teaching);
check('地形 7 段', L.terrains.length === 7, `得 ${L.terrains.length}`);
check('基线地面 [0,1600] 顶 60', T(0).x0 === 0 && T(0).x1 === 1600 && T(0).top === 60, JSON.stringify(T(0)));
check('中岛 [1600,1740] 顶 100', T(1).x0 === 1600 && T(1).x1 === 1740 && T(1).top === 100, JSON.stringify(T(1)));
check('高台 [1740,1980] 顶 220', T(2).x0 === 1740 && T(2).x1 === 1980 && T(2).top === 220, JSON.stringify(T(2)));
check('高台下方地面 [1740,1980] 顶 60', T(3).x0 === 1740 && T(3).x1 === 1980 && T(3).top === 60, JSON.stringify(T(3)));
check('远端地面 [2000,2400] 顶 60', T(4).x0 === 2000 && T(4).x1 === 2400 && T(4).top === 60, JSON.stringify(T(4)));
check('区域四地面 [3120,3520] 顶 60', T(5).x0 === 3120 && T(5).x1 === 3520 && T(5).top === 60, JSON.stringify(T(5)));
check('旗丘 [3600,3960] 顶 240', T(6).x0 === 3600 && T(6).x1 === 3960 && T(6).top === 240, JSON.stringify(T(6)));
check('机关 8 个', L.mechanisms.length === 8, `得 ${L.mechanisms.length}`);
check('木箱1 (450,60) hp=1', M(0).kind === 'crate' && M(0).x === 450 && M(0).y === 60 && M(0).hp === 1, JSON.stringify(M(0)));
check('石柱 (620,60)', M(1).kind === 'stone' && M(1).x === 620 && M(1).y === 60, JSON.stringify(M(1)));
check('木箱2 (950,60) hp=1', M(2).kind === 'crate' && M(2).x === 950 && M(2).y === 60 && M(2).hp === 1, JSON.stringify(M(2)));
check('S1 (1480,40) 80°/700', M(3).kind === 'spring' && M(3).x === 1480 && M(3).y === 40 && M(3).angle === 80 && M(3).power === 700, JSON.stringify(M(3)));
check('高台木箱 (1930,220) hp=1', M(4).kind === 'crate' && M(4).x === 1930 && M(4).y === 220 && M(4).hp === 1, JSON.stringify(M(4)));
check('S2 (2370,40) 80°/700', M(5).kind === 'spring' && M(5).x === 2370 && M(5).y === 40 && M(5).angle === 80 && M(5).power === 700, JSON.stringify(M(5)));
check('守门木箱 (3380,60) hp=1', M(6).kind === 'crate' && M(6).x === 3380 && M(6).y === 60 && M(6).hp === 1, JSON.stringify(M(6)));
check('S3 (3480,40) 75°/780', M(7).kind === 'spring' && M(7).x === 3480 && M(7).y === 40 && M(7).angle === 75 && M(7).power === 780, JSON.stringify(M(7)));
check('浮岛 4 座', L.floaters.length === 4, `得 ${L.floaters.length}`);
check('浮岛 A (2540,120) 宽 160 静止', F(0).x === 2540 && F(0).y === 120 && F(0).width === 160 && F(0).amp === 0, JSON.stringify(F(0)));
check('浮岛 A period=3（静止浮岛周期也写死）', F(0).period === 3, `得 ${F(0).period}`);
check('浮岛 B (2840,220) 宽 160 振幅 80 周期 3', F(1).x === 2840 && F(1).y === 220 && F(1).width === 160 && F(1).amp === 80 && F(1).period === 3, JSON.stringify(F(1)));
check('浮岛 C (2840,120) 宽 160 静止', F(2).x === 2840 && F(2).y === 120 && F(2).width === 160 && F(2).amp === 0, JSON.stringify(F(2)));
check('浮岛 C period=3（静止浮岛周期也写死）', F(2).period === 3, `得 ${F(2).period}`);
check('浮岛 D (3050,160) 宽 140 静止', F(3).x === 3050 && F(3).y === 160 && F(3).width === 140 && F(3).amp === 0, JSON.stringify(F(3)));
check('浮岛 D period=3（静止浮岛周期也写死）', F(3).period === 3, `得 ${F(3).period}`);
check('检查点 3 个', L.checkpoints.length === 3, `得 ${L.checkpoints.length}`);
check('检查点 A (1260,60) ground-1', C(0).x === 1260 && C(0).y === 60 && C(0).groundId === 'ground-1', JSON.stringify(C(0)));
check('检查点 B (2340,60) ground-2-far', C(1).x === 2340 && C(1).y === 60 && C(1).groundId === 'ground-2-far', JSON.stringify(C(1)));
check('检查点 C (3050,160) floater-D', C(2).x === 3050 && C(2).y === 160 && C(2).groundId === 'floater-D', JSON.stringify(C(2)));
check('金色星星 (1670,180) 半径 60', L.star && L.star.x === 1670 && L.star.y === 180 && L.star.radius === 60, JSON.stringify(L.star));
check('推荐羊 fluffy', L.sheepHint === 'fluffy', `得 ${L.sheepHint}`);
check('V2 与旧 FIRST_LEVEL 是两个不同对象', L !== FIRST_LEVEL && FIRST_LEVEL.terrains.length === 1 && FIRST_LEVEL.mechanisms.length === 2);

console.log('== 地形连续与三处缺口（groundBelow，y=1000 取最高顶面） ==');
check('基线 x=500 → 60', groundBelow(L, 500, 1000, 0) === 60, `得 ${groundBelow(L, 500, 1000, 0)}`);
check('中岛 x=1670 → 100', groundBelow(L, 1670, 1000, 0) === 100, `得 ${groundBelow(L, 1670, 1000, 0)}`);
check('高台 x=1800 → 220', groundBelow(L, 1800, 1000, 0) === 220, `得 ${groundBelow(L, 1800, 1000, 0)}`);
check('远端地面 x=2200 → 60', groundBelow(L, 2200, 1000, 0) === 60, `得 ${groundBelow(L, 2200, 1000, 0)}`);
check('区域四地面 x=3300 → 60', groundBelow(L, 3300, 1000, 0) === 60, `得 ${groundBelow(L, 3300, 1000, 0)}`);
check('旗丘 x=3800 → 240', groundBelow(L, 3800, 1000, 0) === 240, `得 ${groundBelow(L, 3800, 1000, 0)}`);
check('缺口1 [1980,2000]：x=1990 → null', groundBelow(L, 1990, 1000, 0) === null, `得 ${groundBelow(L, 1990, 1000, 0)}`);
check('缺口2 [2400,3120]：x=2420 → null（浮岛 A 之前）', groundBelow(L, 2420, 1000, 0) === null, `得 ${groundBelow(L, 2420, 1000, 0)}`);
check('缺口2 [2400,3120]：x=2700 → null（浮岛 A 与 C/B 之间）', groundBelow(L, 2700, 1000, 0) === null, `得 ${groundBelow(L, 2700, 1000, 0)}`);
check('缺口2 [2400,3120]：x=2950 → null（浮岛 B/C 与 D 之间）', groundBelow(L, 2950, 1000, 0) === null, `得 ${groundBelow(L, 2950, 1000, 0)}`);
check('缺口3 [3520,3600]：x=3560 → null', groundBelow(L, 3560, 1000, 0) === null, `得 ${groundBelow(L, 3560, 1000, 0)}`);

console.log('== groundBelow 在真实数据上：浮岛瞬时位置（t=0） ==');
check('浮岛 A t=0：x=2540、y=250 → 120', groundBelow(L, 2540, 250, 0) === 120, `得 ${groundBelow(L, 2540, 250, 0)}`);
check('浮岛 B t=0：x=2840、y=250 → 220（B 220 高于 C 120，取最高）', groundBelow(L, 2840, 250, 0) === 220, `得 ${groundBelow(L, 2840, 250, 0)}`);
check('浮岛 C：x=2840、y=150 → 120（B 顶 220 高于 y，不算"下方"）', groundBelow(L, 2840, 150, 0) === 120, `得 ${groundBelow(L, 2840, 150, 0)}`);
check('浮岛 D t=0：x=3050、y=250 → 160', groundBelow(L, 3050, 250, 0) === 160, `得 ${groundBelow(L, 3050, 250, 0)}`);
check('浮岛 A 上方 y=100 时不算"下方"：x=2540、y=100 → null', groundBelow(L, 2540, 100, 0) === null, `得 ${groundBelow(L, 2540, 100, 0)}`);

console.log('== 浮岛 B 的正弦运动（floaterX） ==');
check('浮岛 B t=0 在中心 2840', close(floaterX(F(1), 0), 2840, 1e-9), `得 ${floaterX(F(1), 0)}`);
check('浮岛 B t=0.75 移到右端 2920', close(floaterX(F(1), 0.75), 2920, 1e-9), `得 ${floaterX(F(1), 0.75)}`);
check('浮岛 B t=2.25 移到左端 2760', close(floaterX(F(1), 2.25), 2760, 1e-9), `得 ${floaterX(F(1), 2.25)}`);

// landingTop 简写：lt(prevX, prevY, prevTime, newX, newY, newTime)
function lt(px, py, pt, nx, ny, nt) {
    return landingTop(L, px, py, pt, nx, ny, nt);
}

console.log('== landingTop 在真实数据上 ==');
check('落中岛：(1670,150)→(1670,80) 落顶 100', (() => {
    const r = lt(1670, 150, 0, 1670, 80, 1 / 60);
    return r !== null && r.top === 100 && close(r.x, 1670, 1e-9);
})(), JSON.stringify(lt(1670, 150, 0, 1670, 80, 1 / 60)));
check('快落穿过高台顶与地面：(1800,250)→(1800,50) 落最高顶 220，不穿透到 60', (() => {
    const r = lt(1800, 250, 0, 1800, 50, 1 / 60);
    return r !== null && r.top === 220 && close(r.x, 1800, 1e-9);
})(), JSON.stringify(lt(1800, 250, 0, 1800, 50, 1 / 60)));
check('落旗丘：(3800,280)→(3800,200) 落顶 240', (() => {
    const r = lt(3800, 280, 0, 3800, 200, 1 / 60);
    return r !== null && r.top === 240 && close(r.x, 3800, 1e-9);
})(), JSON.stringify(lt(3800, 280, 0, 3800, 200, 1 / 60)));
check('掉进缺口1：(1990,100)→(1990,50) → null', lt(1990, 100, 0, 1990, 50, 1 / 60) === null, JSON.stringify(lt(1990, 100, 0, 1990, 50, 1 / 60)));
check('掉进缺口3：(3560,100)→(3560,50) → null', lt(3560, 100, 0, 3560, 50, 1 / 60) === null, JSON.stringify(lt(3560, 100, 0, 3560, 50, 1 / 60)));
check('大缺口 x=2700 不误判为落地：(2700,200)→(2700,50) → null', lt(2700, 200, 0, 2700, 50, 1 / 60) === null, JSON.stringify(lt(2700, 200, 0, 2700, 50, 1 / 60)));
check('大缺口斜落也不误判：(2680,200)→(2720,50) → null', lt(2680, 200, 0, 2720, 50, 1 / 60) === null, JSON.stringify(lt(2680, 200, 0, 2720, 50, 1 / 60)));
check('落浮岛 A：(2540,150)→(2540,110) 落顶 120', (() => {
    const r = lt(2540, 150, 0, 2540, 110, 1 / 60);
    return r !== null && r.top === 120 && close(r.x, 2540, 1e-9);
})(), JSON.stringify(lt(2540, 150, 0, 2540, 110, 1 / 60)));
check('落浮岛 D：(3050,200)→(3050,150) 落顶 160', (() => {
    const r = lt(3050, 200, 0, 3050, 150, 1 / 60);
    return r !== null && r.top === 160 && close(r.x, 3050, 1e-9);
})(), JSON.stringify(lt(3050, 200, 0, 3050, 150, 1 / 60)));
check('落浮岛 B：(2840,250)→(2840,210) 落顶 220', (() => {
    const r = lt(2840, 250, 0, 2840, 210, 1 / 60);
    return r !== null && r.top === 220 && close(r.x, 2840, 1e-9);
})(), JSON.stringify(lt(2840, 250, 0, 2840, 210, 1 / 60)));
check('浮岛 B 跨帧落地按交点时刻算位置：(2921,250)→(2921,210)，t=0→1/60，交点时刻 t=0.0125 时 B 中心≈2842.09、右缘≈2922.09，x=2921 在内落顶 220；若错用帧首 t=0 的位置，右缘=2920 会漏判', (() => {
    const r = lt(2921, 250, 0, 2921, 210, 1 / 60);
    return r !== null && r.top === 220 && close(r.x, 2921, 1e-9);
})(), JSON.stringify(lt(2921, 250, 0, 2921, 210, 1 / 60)));
check('中岛左缘 1600：(1590,110)→(1610,90) 交点 x=1600 落顶 100', (() => {
    const r = lt(1590, 110, 0, 1610, 90, 1 / 60);
    return r !== null && r.top === 100 && close(r.x, 1600, 1e-9);
})(), JSON.stringify(lt(1590, 110, 0, 1610, 90, 1 / 60)));
check('高台左缘 1740：(1730,230)→(1750,210) 交点 x=1740 落顶 220', (() => {
    const r = lt(1730, 230, 0, 1750, 210, 1 / 60);
    return r !== null && r.top === 220 && close(r.x, 1740, 1e-9);
})(), JSON.stringify(lt(1730, 230, 0, 1750, 210, 1 / 60)));
check('无竖直位移：(500,100)→(520,100) → null', lt(500, 100, 0, 520, 100, 1 / 60) === null, JSON.stringify(lt(500, 100, 0, 520, 100, 1 / 60)));
check('上升不落地：(500,50)→(500,100) → null', lt(500, 50, 0, 500, 100, 1 / 60) === null, JSON.stringify(lt(500, 50, 0, 500, 100, 1 / 60)));

console.log('== 检查点重生安全（v8 K.2：重生坐标处 groundBelow 非 null） ==');
check('检查点 A (1260,60) 下方是地面 60', groundBelow(L, 1260, 60, 0) === 60, `得 ${groundBelow(L, 1260, 60, 0)}`);
check('检查点 B (2340,60) 下方是地面 60', groundBelow(L, 2340, 60, 0) === 60, `得 ${groundBelow(L, 2340, 60, 0)}`);
check('检查点 C (3050,160) 下方是浮岛 D 顶 160', groundBelow(L, 3050, 160, 0) === 160, `得 ${groundBelow(L, 3050, 160, 0)}`);

console.log('== 金色星星（v8 K.3） ==');
check('星星下方是中岛顶 100：groundBelow(1670,180) === 100', groundBelow(L, 1670, 180, 0) === 100, `得 ${groundBelow(L, 1670, 180, 0)}`);
check('Op3-low 落中岛时羊中心 (1670,134) 距星星 46 < 60，必收集', (() => {
    const dx = 1670 - L.star.x;
    const dy = 134 - L.star.y;
    return Math.sqrt(dx * dx + dy * dy) < L.star.radius;
})(), `距 ${Math.sqrt((1670 - L.star.x) ** 2 + (134 - L.star.y) ** 2).toFixed(1)}`);

console.log(`\n第一关 V2 数据扫测：${pass} 通过，${fail} 失败`);
process.exit(fail === 0 ? 0 : 1);
