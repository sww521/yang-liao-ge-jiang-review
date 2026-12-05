// P1 步骤 4 阶段 2 纯逻辑辅助函数扫测（v7 §4 阶段 2）。
// 跑法：先 tsc -p tsconfig.json（输出到 tools/verify/dist），再 node tools/verify/sweep-v2-flow-logic.mjs
// 扫的是 level-ground.ts 的纯函数（standingFloater / floaterCarryDx / checkCheckpoint /
// starSegmentHit / resolveCheckpoint / checkpointRespawnPoint）与 groundBelow 在浮岛上的行为，
// 不是 Cocos 编辑器运行。用 FIRST_LEVEL_V2 真实数据（另加一个合成关核对浮岛检查点配对）。
//
// 待决事项（本文件暂不含这两处，见阶段 2 实施报告第 5 节；不得把下面两项说成已验证）：
//   ⑤ cameraBounds：计划原文写法 screenPointToLogic(0, h/2, 0, screen, SCREEN_MAPPING)
//      通不过 tsc（TS2345：SCREEN_MAPPING 是 {cameraY, cameraZ, lookY, fovDeg}，
//      screenPointToLogic 第 5 个参数要求 CameraParams {y, z, lookY}，缺 y、z）。
//      函数未实现，⑤ 的 3 项测试（623.7/3336.3、480/480、camX 无关）暂缓，等裁决后再补。
//   ⑦ 第 2、3 项：计划原文断言 groundBelow(V2, 2840, 219, 0) === null 与
//      groundBelow(V2, 2760, 220, 0) === null，与真实 V2 数据不符——实测分别为 120 与 220
//      （(2840,219) 下方有浮岛 C 顶 120；2760 是浮岛 B 左缘本身，含在 [2760,2920] 内）。
//      这两项暂缓，等裁决后再按裁决值补；⑦ 其余 3 项（#1/#4/#5）与计划一致，已入内。

import { FIRST_LEVEL_V2 } from './dist/scripts/core/first-level.js';
import {
    groundBelow, floaterX,
    standingFloater, floaterCarryDx, checkCheckpoint,
    starSegmentHit, resolveCheckpoint, checkpointRespawnPoint,
} from './dist/scripts/core/level-ground.js';

function close(a, b, tol) { return Math.abs(a - b) <= tol; }

let pass = 0;
let fail = 0;
function check(name, cond, extra = '') {
    if (cond) { pass++; console.log(`  PASS ${name}`); }
    else { fail++; console.log(`  FAIL ${name} ${extra}`); }
}

const L = FIRST_LEVEL_V2;
const FLOATER_B = L.floaters[1]; // (2840,220) 宽 160、振幅 80、周期 3
const STAR = L.star; // (1670,180) r60

// 合成关（③ 浮岛检查点配对核对）：地形 [0,2000]@160、检查点 (1000,160) 配对浮岛 (1000,160) 宽 140
const SYNTH = {
    id: 998, name: '合成关', world: 'test', teaching: '',
    start: { x: 0, y: 160 }, flag: { x: 1900, y: 160 }, flagRadius: 55,
    terrains: [{ kind: 'grass', x0: 0, x1: 2000, top: 160 }],
    mechanisms: [], killY: -80, parLaunches: 9, width: 2000,
    checkpoints: [{ x: 1000, y: 160, groundId: 'synth' }],
    floaters: [{ x: 1000, y: 160, width: 140, amp: 0, period: 3 }],
};

// ---- ① standingFloater ----
{
    const b = standingFloater(L, 2840, 220, 0);
    check('① 站在浮岛 B 上返回 B', b !== null && b.x === 2840 && b.y === 220 && b === L.floaters[1], JSON.stringify(b));
    check('① 站在静态地面返回 null', standingFloater(L, 120, 60, 0) === null, String(standingFloater(L, 120, 60, 0)));
    check('① 站在高台（顶 220）返回 null（不是浮岛）', standingFloater(L, 1860, 220, 0) === null, String(standingFloater(L, 1860, 220, 0)));
    check('① 悬空返回 null', standingFloater(L, 120, 300, 0) === null, String(standingFloater(L, 120, 300, 0)));
    check('① x 在浮岛范围外返回 null', standingFloater(L, 2700, 220, 0) === null, String(standingFloater(L, 2700, 220, 0)));
}

// ---- ② floaterCarryDx ----
{
    const dx = floaterCarryDx(L, 2840, 220, 0, 1 / 60);
    check('② 站在 B 上 t=0→1/60 得中心差（约 +2.79）', close(dx, 80 * Math.sin((2 * Math.PI) / 180), 0.01), `得 ${dx}`);
    check('② 站在静止浮岛得 0', floaterCarryDx(L, 3050, 160, 0, 1 / 60) === 0, `得 ${floaterCarryDx(L, 3050, 160, 0, 1 / 60)}`);
    check('② 站在静态地面得 0', floaterCarryDx(L, 120, 60, 0, 1 / 60) === 0, `得 ${floaterCarryDx(L, 120, 60, 0, 1 / 60)}`);
    check('② 悬空得 0', floaterCarryDx(L, 120, 300, 0, 1 / 60) === 0, `得 ${floaterCarryDx(L, 120, 300, 0, 1 / 60)}`);
    const newX = 2840 + dx;
    const newCx = floaterX(FLOATER_B, 1 / 60);
    check('② 相对位置保持（新 x 与新中心偏移量与旧偏移量相等）', close(newX - newCx, 2840 - 2840, 1e-9), `新偏移 ${newX - newCx}`);
}

// ---- ③ checkCheckpoint ----
{
    check('③ 停在 A 附近返回 0', checkCheckpoint(L, 1260, 60, 0) === 0, `得 ${checkCheckpoint(L, 1260, 60, 0)}`);
    check('③ 越过 B 返回 1', checkCheckpoint(L, 2340, 60, 0) === 1, `得 ${checkCheckpoint(L, 2340, 60, 0)}`);
    check('③ 站在浮岛 D 上返回 2', checkCheckpoint(L, 3050, 160, 0) === 2, `得 ${checkCheckpoint(L, 3050, 160, 0)}`);
    check('③ 空中飞过返回 -1（未接地）', checkCheckpoint(L, 2000, 200, 0) === -1, `得 ${checkCheckpoint(L, 2000, 200, 0)}`);
    check('③ 同 x 不同高度返回 -1', checkCheckpoint(L, 1260, 100, 0) === -1, `得 ${checkCheckpoint(L, 1260, 100, 0)}`);
    // v7 两分支（与阶段 1 第 ⑫ 项同位置核对）
    check('③ D 左半部分（x=3000 < 3050）仍返回 2', checkCheckpoint(L, 3000, 160, 0) === 2, `得 ${checkCheckpoint(L, 3000, 160, 0)}`);
    check('③ D 右半部分（x=3100）返回 2', checkCheckpoint(L, 3100, 160, 0) === 2, `得 ${checkCheckpoint(L, 3100, 160, 0)}`);
    check('③ 合成关：同高度但不在配对浮岛上返回 -1', checkCheckpoint(SYNTH, 1200, 160, 0) === -1, `得 ${checkCheckpoint(SYNTH, 1200, 160, 0)}`);
    check('③ D 正上方空中经过返回 -1', checkCheckpoint(L, 3050, 200, 0) === -1, `得 ${checkCheckpoint(L, 3050, 200, 0)}`);
}

// ---- ④ starSegmentHit ----
{
    check('④ 慢速经过命中', starSegmentHit(STAR, 1650, 180, 1670, 180) === true, '应命中');
    check('④ 高速一帧飞越星星仍命中', starSegmentHit(STAR, 1600, 180, 1740, 180) === true, '应命中');
    const d0 = Math.hypot(STAR.x - 1600, STAR.y - 180);
    const d1 = Math.hypot(STAR.x - 1740, STAR.y - 180);
    check('④ 飞越构造有效：两端点距都 > 60', d0 > 60 && d1 > 60, `端点距 ${d0} / ${d1}`);
    check('④ 擦边不命中（段距 70 > 60）', starSegmentHit(STAR, 1600, 250, 1740, 250) === false, '应不命中');
    check('④ 线段退化为点时退化为点距（点距 70 > 60 不命中）', starSegmentHit(STAR, 1600, 180, 1600, 180) === false, '应不命中');
}

// ---- ⑥ resolveCheckpoint / checkpointRespawnPoint ----
{
    const r0 = resolveCheckpoint(L, 0);
    const r1 = resolveCheckpoint(L, 1);
    const r2 = resolveCheckpoint(L, 2);
    check('⑥ 下标 0（A）→ static', r0 !== null && r0.kind === 'static' && r0.index === 0, JSON.stringify(r0));
    check('⑥ 下标 1（B）→ static', r1 !== null && r1.kind === 'static' && r1.index === 1, JSON.stringify(r1));
    check('⑥ 下标 2（C）→ floater', r2 !== null && r2.kind === 'floater', JSON.stringify(r2));
    check('⑥ 下标 2（C）→ floater 下标 3（浮岛 D）', r2 !== null && r2.floaterIndex === 3, JSON.stringify(r2));
    check('⑥ 下标 2（C）→ offsetX 0', r2 !== null && r2.offsetX === 0, JSON.stringify(r2));
    check('⑥ 下标越界（3）返回 null', resolveCheckpoint(L, 3) === null, String(resolveCheckpoint(L, 3)));
    check('⑥ 下标越界（-1）返回 null', resolveCheckpoint(L, -1) === null, String(resolveCheckpoint(L, -1)));
    const pC0 = checkpointRespawnPoint(L, r2, 0);
    const pC075 = checkpointRespawnPoint(L, r2, 0.75);
    check('⑥ C 的重生点在 D 上恒为 (3050,160)（t=0）', pC0.x === 3050 && pC0.y === 160, JSON.stringify(pC0));
    check('⑥ C 的重生点在 D 上恒为 (3050,160)（t=0.75）', pC075.x === 3050 && pC075.y === 160, JSON.stringify(pC075));
    // 移动浮岛上的检查点重生（合成记录，浮岛 B）：重生 x = floaterX(B, t) + offsetX
    const recB = { index: 99, def: { x: 2840, y: 220, groundId: 'synth-B' }, kind: 'floater', floaterIndex: 1, offsetX: 0 };
    const pB0 = checkpointRespawnPoint(L, recB, 0);
    const pB075 = checkpointRespawnPoint(L, recB, 0.75);
    check('⑥ 浮岛 B 重生 x 在 t=0 为 floaterX(B,0)=2840', close(pB0.x, floaterX(FLOATER_B, 0), 1e-9) && pB0.y === 220, JSON.stringify(pB0));
    check('⑥ 浮岛 B 重生 x 在 t=0.75 为 floaterX(B,0.75)=2920', close(pB075.x, floaterX(FLOATER_B, 0.75), 1e-9) && pB075.y === 220, JSON.stringify(pB075));
    const pA = checkpointRespawnPoint(L, r0, 5);
    check('⑥ 静态检查点 A 重生点恒为定义坐标 (1260,60)', pA.x === 1260 && pA.y === 60, JSON.stringify(pA));
    const pairs = new Set(L.floaters.map((f) => `${f.x},${f.y}`));
    check('⑥ 浮岛 (x,y) 四组各不相同（配对无歧义）', pairs.size === 4, `得 ${pairs.size} 组`);
}

// ---- ⑦ groundBelow 在浮岛上的行为（§6.3；第 2、3 项暂缓，见文件头） ----
{
    check('⑦ (2840,220,0) === 220（浮岛 B 顶）', groundBelow(L, 2840, 220, 0) === 220, `得 ${groundBelow(L, 2840, 220, 0)}`);
    check('⑦ (2840,220,0.75) === 220（B 移到 2920，左缘仍含旧中心）', groundBelow(L, 2840, 220, 0.75) === 220, `得 ${groundBelow(L, 2840, 220, 0.75)}`);
    check('⑦ (2920,220,0.75) === 220（新中心处有地面）', groundBelow(L, 2920, 220, 0.75) === 220, `得 ${groundBelow(L, 2920, 220, 0.75)}`);
}

console.log(`\n纯逻辑辅助函数扫测：${pass} 通过，${fail} 失败`);
process.exit(fail === 0 ? 0 : 1);
