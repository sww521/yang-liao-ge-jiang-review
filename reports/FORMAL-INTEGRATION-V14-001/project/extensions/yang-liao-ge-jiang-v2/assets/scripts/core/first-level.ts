// 第一关《第一次犟起来》——任务书 V1.0 的第一版范围（2026-12-03 用户拍板）
// 只做这一关、只用蓬松羊。注意：这和策划书 §7 的 L1 不一样——
// 策划书 §7 的 L1 是空旷草地（只教拖动）；任务书 V1.0 要求第一关就包含木箱 + 弹簧 + 终点旗，
// 所以这里单独定义 FIRST_LEVEL，不改 levels.ts 里的 L1（10 关数据原样保留在工程和备份里）。
// 场景元素（只保留这些）：草原浮岛、蓬松羊、木箱、弹簧、终点旗帜、摄像机、基础 UI。

import { LevelDef } from './types';

/**
 * 第一关 V1 数据（逻辑坐标：宽 960，高 640 侧视物理平面，与 levels.ts 同一套坐标系）。
 * 布局：出生点 120 → 木箱 450（1 血，可撞碎）→ 弹簧 600（80°、700，把羊送上弧线）→ 终点旗 830（插在小土坡上，y=200）。
 * 弹簧力度调参记录（2026-12-03，sweep-level1 实测）：
 *  - 500/80° 时旗子在地面：去掉弹簧也能赢（0.5–1.0），弹簧是摆设，不合格。
 *  - 改成旗子抬高到 y=200 + 弹簧 700/80°：贴地滚过去够不着旗子，必须踩弹簧弹起来才赢；
 *    弹簧 780 时又飞过头。700 是第一关的甜点。
 */
export const FIRST_LEVEL: LevelDef = {
    id: 1,
    name: '第 1 关 · 第一次犟起来',
    world: '咩咩草原',
    teaching: '按住蓬松羊往左拖，松手冲！撞碎木箱、踩弹簧弹起来，够到土坡上的终点旗子。',
    start: { x: 120, y: 60 },
    flag: { x: 830, y: 200 },
    flagRadius: 55,
    terrains: [{ kind: 'grass', x0: 0, x1: 960 }],
    mechanisms: [
        { kind: 'crate', x: 450, y: 60, hp: 1 },
        { kind: 'spring', x: 600, y: 40, angle: 80, power: 700 },
    ],
    killY: -80,
    parLaunches: 1,
};

/** 第一关只用蓬松羊（任务书 V1.0：第一位可操作角色）。 */
export const FIRST_LEVEL_SHEEP = 'fluffy' as const;

/**
 * 第一关 V2 数据（P1 步骤 3：按 v8 B 节重设计，地图 3960×640，四区）。
 * 布局：出生点 120 → 木箱1 450 → 石柱 620 → 木箱2 950 → 检查点 A 1260 → S1 1480
 * → 中岛 1600–1740 → 高台 1740–1980 → 远端地面 2000–2400 → 检查点 B 2340 → S2 2370
 * → 浮岛 A/B/C/D → 检查点 C 3050 → 区域四地面 3120–3520 → 守门木箱 3380 → S3 3480
 * → 小沟 3520–3600 → 旗丘 3600–3960 → 终点旗 3760。
 * 缺口三处：[1980,2000]、[2400,3120]（区域三无基线地面，只有浮岛）、[3520,3600]。
 * 金色星星 (1670,180) 在中岛上方，低路 Op3-low 落中岛时经过即收集（v8 K.3）。
 * 注意：GameFlow 暂不切换到 V2（P1 步骤 3 审核决定：stepper、LevelView、CameraRig
 * 与新关卡流程尚未适配，切换推迟到步骤 4 之后）；本数据只供 sweep-v2-data 验证。
 */
export const FIRST_LEVEL_V2: LevelDef = {
    id: 1,
    name: '第 1 关 · 第一次犟起来',
    world: '咩咩草原',
    teaching: '按住蓬松羊往左拖，松手冲！撞碎木箱、踩弹簧上高台，斜着跳上浮岛，够到终点旗子。',
    start: { x: 120, y: 60 },
    flag: { x: 3760, y: 240 },
    flagRadius: 55,
    terrains: [
        { kind: 'grass', x0: 0, x1: 1600, top: 60 },
        { kind: 'grass', x0: 1600, x1: 1740, top: 100 },
        { kind: 'grass', x0: 1740, x1: 1980, top: 220, thin: true },
        { kind: 'grass', x0: 1740, x1: 1980, top: 60 },
        { kind: 'grass', x0: 2000, x1: 2400, top: 60 },
        { kind: 'grass', x0: 3120, x1: 3520, top: 60 },
        { kind: 'grass', x0: 3600, x1: 3960, top: 240 },
    ],
    mechanisms: [
        { kind: 'crate', x: 450, y: 60, hp: 1 },
        { kind: 'stone', x: 620, y: 60 },
        { kind: 'crate', x: 950, y: 60, hp: 1 },
        { kind: 'spring', x: 1480, y: 40, angle: 80, power: 700 },
        { kind: 'crate', x: 1930, y: 220, hp: 1 },
        { kind: 'spring', x: 2370, y: 40, angle: 80, power: 700 },
        { kind: 'crate', x: 3380, y: 60, hp: 1 },
        { kind: 'spring', x: 3480, y: 40, angle: 75, power: 780 },
    ],
    killY: -80,
    parLaunches: 9,
    width: 3960,
    /** P1 步骤 4 阶段 1：V2 弹簧走共享 Set + 离开重武装（见计划 §4 阶段 1） */
    springRearm: true,
    checkpoints: [
        { x: 1260, y: 60, groundId: 'ground-1' },
        { x: 2340, y: 60, groundId: 'ground-2-far' },
        { x: 3050, y: 160, groundId: 'floater-D' },
    ],
    sheepHint: 'fluffy',
    floaters: [
        { x: 2540, y: 120, width: 160, amp: 0, period: 3 },
        { x: 2840, y: 220, width: 160, amp: 80, period: 3 },
        { x: 2840, y: 120, width: 160, amp: 0, period: 3 },
        { x: 3050, y: 160, width: 140, amp: 0, period: 3 },
    ],
    star: { x: 1670, y: 180, radius: 60 },
};
