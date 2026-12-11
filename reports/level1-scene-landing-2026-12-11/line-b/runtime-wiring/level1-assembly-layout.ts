// 第一关完整 3D 实景 · 运行时接线数据模块（线 B 提案，未接入）
// 文件：level1-assembly-layout.ts（拟放入 assets/scripts/core/，与 scene3d-layout.ts 同目录）
//
// 性质：纯数据 + 纯函数，不依赖 Cocos、不加载、不建节点、不碰物理，
// 与 scene3d-layout.ts 同一风格。`tsc --noEmit` 检查通过（见接线说明）。
// 未接入任何工程：须 ChatGPT 审核通过 + 用户明确批准后，才按接线说明
// （level1-assembly-wiring-2026-12-11.md）接入 scene3d-layout.ts 与 LevelView.ts。
// 本文件不改 first-level.ts / LevelView.ts / GameFlow.ts 的任何一行。
//
// 数据来源：level1-layout-v2-corrected.json（95 实例，SHA 31a543c9…）；机关道具的位置
// 以 first-level.ts FIRST_LEVEL_V2 为准（与 layout 一致）；背景与装饰的
// 逐项坐标直接取自 layout.json（静态表，改 layout 须重新生成本表）。
// 排除（永远不进本表）：浮岛 B（amp > 0，方案四，等 Bug1 结论，继续灰盒）、
// 羊 V2.1（未批准）、FX 预览件（运行时是 2D 贴图 + 粒子，不进 GLB）。

import { LevelDef } from './types';

/** 新增 21 个模型 Prefab 在 assets/resources 下的路径（不带扩展名）。
 * 与 scene3d-layout.ts 的 LEVEL1_MODEL_PATHS 同一做法：GLB 文件本身不能按路径
 * 当 Prefab 加载，路径指的是 Windows 编辑器里由 GLB 建出的独立 .prefab。 */
export const LEVEL1_PROP_PATHS = {
    stonePillarN1: 'level1/stone-pillar-n1',
    springN2: 'level1/spring-n2',
    finishFlagN3: 'level1/finish-flag-n3-v2',
    starN4: 'level1/star-n4',
    checkpointN5: 'level1/checkpoint-n5',
    mountainNear: 'level1/mountain-near',
    mountainMid: 'level1/mountain-mid',
    mountainFar: 'level1/mountain-far',
    cloudSmall: 'level1/cloud-small',
    cloudMedium: 'level1/cloud-medium',
    cloudLarge: 'level1/cloud-large',
    grassTuftA: 'level1/grass-tuft-a',
    grassTuftB: 'level1/grass-tuft-b',
    flowerDaisy: 'level1/flower-daisy',
    flowerYellow: 'level1/flower-yellow',
    clover: 'level1/clover',
    mushroom: 'level1/mushroom-v2',
    rockA: 'level1/rock-a',
    rockB: 'level1/rock-b',
    treeRound: 'level1/tree-round',
    treePine: 'level1/tree-pine',
} as const;

/** 一个新增模型实例的摆放位置（与 scene3d-layout.ts 的 ModelPlacement 对应，
 * 但 kind 扩为 prop / backdrop / decor；运行时由 LevelView.upgradeToModels
 * 的新增分支按同一模式加载）。 */
export interface AssemblyPlacement {
    /** 布局实例 id（与 level1-layout-v2-corrected.json 的 id 一致，供报告与测试定位） */
    id: string;
    /** Prefab 资源路径（LEVEL1_PROP_PATHS 之一） */
    path: string;
    /** 实例中心 x（逻辑坐标） */
    x: number;
    /** 实例底面 y（逻辑坐标；GLB 原点在底面中心）；星星例外：centerOrigin 为真时
     *  y 是中心高度（1670,180 与 LevelView 现有星星球心一致） */
    y: number;
    /** 实例进深 z（逻辑坐标；负值表示背景，远离相机） */
    depth: number;
    /** 实例缩放倍率（乘以 MODEL_SCALE 60.71 才是最终节点缩放；远山 0.4/0.45/0.5） */
    scale: number;
    /** 元素种类（供 LevelView 决定记入哪个引用映射） */
    kind: 'prop' | 'backdrop' | 'decor';
    /** 机关/道具细分（仅 kind 为 prop 时有值；backdrop / decor 为 null） */
    propKind: 'stone' | 'spring' | 'flag' | 'star' | 'checkpoint' | null;
    /** 星星为真：y 是中心高度，不是底面（见上） */
    centerOrigin: boolean;
    /** 对应的关卡元素（供报告与测试定位） */
    target: string;
}

/** 机关道具 → 模型实例（9 个）：石柱 1、弹簧 3、终点旗 1、星星 1、检查点 3。
 * 坐标全部取自关卡数据（first-level.ts FIRST_LEVEL_V2），不取 layout.json 的
 * 静态表——关卡数据变了这里跟着变，不会静默过期。弹簧底座埋入地面 20（y=40，
 * 地面顶 60）是关卡数据的固有几何，本函数不抬高（抬高即改关卡数据）。 */
export function propPlacements(level: LevelDef): AssemblyPlacement[] {
    const out: AssemblyPlacement[] = [];
    level.mechanisms.forEach((m, i) => {
        if (m.kind === 'stone') {
            out.push({
                id: 'stone-pillar', path: LEVEL1_PROP_PATHS.stonePillarN1,
                x: m.x, y: m.y, depth: 0, scale: 1,
                kind: 'prop', propKind: 'stone', centerOrigin: false,
                target: `stone[${i}] (${m.x},${m.y})`,
            });
        } else if (m.kind === 'spring') {
            out.push({
                id: 'spring-' + (out.filter((p) => p.propKind === 'spring').length + 1),
                path: LEVEL1_PROP_PATHS.springN2,
                x: m.x, y: m.y, depth: 0, scale: 1,
                kind: 'prop', propKind: 'spring', centerOrigin: false,
                target: `spring[${i}] (${m.x},${m.y}) angle=${m.angle ?? ''} power=${m.power ?? ''}`,
            });
        }
    });
    // 终点旗：立于旗丘顶（flag.y = 240）；纯红三角旗 v2 资产已由线 A 交付
    // （finish-flag-n3-v2.glb，376 tris），路径已同步为 level1/finish-flag-n3-v2；
    // 本函数只给位置，不裁决形状。
    out.push({
        id: 'finish-flag', path: LEVEL1_PROP_PATHS.finishFlagN3,
        x: level.flag.x, y: level.flag.y, depth: 0, scale: 1,
        kind: 'prop', propKind: 'flag', centerOrigin: false,
        target: `flag (${level.flag.x},${level.flag.y})`,
    });
    // 星星：中心原点（x, y 即中心），与 LevelView 现有星星球心一致。
    if (level.star) {
        out.push({
            id: 'star', path: LEVEL1_PROP_PATHS.starN4,
            x: level.star.x, y: level.star.y, depth: 0, scale: 1,
            kind: 'prop', propKind: 'star', centerOrigin: true,
            target: `star (${level.star.x},${level.star.y}) r=${level.star.radius}`,
        });
    }
    (level.checkpoints ?? []).forEach((c, i) => {
        out.push({
            id: 'checkpoint-' + String.fromCharCode(65 + i),
            path: LEVEL1_PROP_PATHS.checkpointN5,
            x: c.x, y: c.y, depth: 0, scale: 1,
            kind: 'prop', propKind: 'checkpoint', centerOrigin: false,
            target: `checkpoint[${i}] (${c.x},${c.y}) groundId=${c.groundId}`,
        });
    });
    return out;
}

/** 背景 → 模型实例（22 个）：远山 11、云 6、远景树 5。
 * 静态表，直接取自 level1-layout-v2-corrected.json（改 layout 须重新生成本表，不得手改坐标）。
 * 天空 3D 化与方案 §6.3（2D 视差）不一致：本表按任务书做 3D 版；如改回 2D，
 * 远山 11 + 云 6 共 17 行作废，只留远景树 5 行。 */
export function backdropPlacements(): AssemblyPlacement[] {
    const rows: Array<{ id: string; path: string; x: number; y: number; depth: number; scale: number }> = [
    { id: 'mountain-far-1', path: LEVEL1_PROP_PATHS.mountainFar, x: 300, y: 0, depth: -1500, scale: 0.5 },
    { id: 'mountain-far-2', path: LEVEL1_PROP_PATHS.mountainFar, x: 1400, y: 0, depth: -1500, scale: 0.5 },
    { id: 'mountain-far-3', path: LEVEL1_PROP_PATHS.mountainFar, x: 2500, y: 0, depth: -1500, scale: 0.5 },
    { id: 'mountain-far-4', path: LEVEL1_PROP_PATHS.mountainFar, x: 3600, y: 0, depth: -1500, scale: 0.5 },
    { id: 'mountain-mid-1', path: LEVEL1_PROP_PATHS.mountainMid, x: 800, y: 0, depth: -1100, scale: 0.45 },
    { id: 'mountain-mid-2', path: LEVEL1_PROP_PATHS.mountainMid, x: 2000, y: 0, depth: -1100, scale: 0.45 },
    { id: 'mountain-mid-3', path: LEVEL1_PROP_PATHS.mountainMid, x: 3200, y: 0, depth: -1100, scale: 0.45 },
    { id: 'mountain-near-1', path: LEVEL1_PROP_PATHS.mountainNear, x: 500, y: 0, depth: -730, scale: 0.4 },
    { id: 'mountain-near-2', path: LEVEL1_PROP_PATHS.mountainNear, x: 1600, y: 0, depth: -730, scale: 0.4 },
    { id: 'mountain-near-3', path: LEVEL1_PROP_PATHS.mountainNear, x: 2800, y: 0, depth: -730, scale: 0.4 },
    { id: 'mountain-near-4', path: LEVEL1_PROP_PATHS.mountainNear, x: 3700, y: 0, depth: -730, scale: 0.4 },
    { id: 'cloud-1', path: LEVEL1_PROP_PATHS.cloudSmall, x: 500, y: 420, depth: -800, scale: 1.0 },
    { id: 'cloud-2', path: LEVEL1_PROP_PATHS.cloudMedium, x: 1200, y: 380, depth: -900, scale: 1.0 },
    { id: 'cloud-3', path: LEVEL1_PROP_PATHS.cloudLarge, x: 1900, y: 520, depth: -1000, scale: 1.0 },
    { id: 'cloud-4', path: LEVEL1_PROP_PATHS.cloudSmall, x: 2600, y: 480, depth: -800, scale: 1.0 },
    { id: 'cloud-5', path: LEVEL1_PROP_PATHS.cloudMedium, x: 3300, y: 450, depth: -900, scale: 1.0 },
    { id: 'cloud-6', path: LEVEL1_PROP_PATHS.cloudLarge, x: 3800, y: 400, depth: -1000, scale: 1.0 },
    { id: 'fartree-1', path: LEVEL1_PROP_PATHS.treeRound, x: 400, y: 60, depth: -300, scale: 1.0 },
    { id: 'fartree-2', path: LEVEL1_PROP_PATHS.treePine, x: 1200, y: 60, depth: -300, scale: 1.0 },
    { id: 'fartree-3', path: LEVEL1_PROP_PATHS.treeRound, x: 1800, y: 60, depth: -300, scale: 1.0 },
    { id: 'fartree-4', path: LEVEL1_PROP_PATHS.treePine, x: 2600, y: 0, depth: -300, scale: 1.0 },
    { id: 'fartree-5', path: LEVEL1_PROP_PATHS.treeRound, x: 3000, y: 0, depth: -300, scale: 1.0 },
    ];
    return rows.map((r) => ({
        id: r.id, path: r.path, x: r.x, y: r.y, depth: r.depth, scale: r.scale,
        kind: 'backdrop' as const, propKind: null, centerOrigin: false,
        target: `backdrop ${r.id} (${r.x},${r.y},${r.depth})`,
    }));
}

/** 装饰 → 模型实例（40 个）：草丛 12、花 10、三叶草 6、蘑菇 4、石块 8。
 * 静态表，直接取自 level1-layout-v2-corrected.json（改 layout 须重新生成本表，不得手改坐标）。
 * 全部在地面顶面，不挡羊、不挡木箱、不挡浮岛、不挡抛物线；摆完后逐个目视，
 * 挡了只移装饰实例，不改关卡数据。蘑菇帽已由线 A 改为橙棕帽 v2
 * （mushroom-v2.glb），路径已同步为 level1/mushroom-v2；本表只给位置。 */
export function decorPlacements(): AssemblyPlacement[] {
    const rows: Array<{ id: string; path: string; x: number; y: number; depth: number; scale: number }> = [
    { id: 'decor-01', path: LEVEL1_PROP_PATHS.grassTuftA, x: 250, y: 60, depth: 0.0, scale: 1.0 },
    { id: 'decor-02', path: LEVEL1_PROP_PATHS.grassTuftB, x: 800, y: 60, depth: 0.0, scale: 1.0 },
    { id: 'decor-03', path: LEVEL1_PROP_PATHS.grassTuftA, x: 1100, y: 60, depth: 0.0, scale: 1.0 },
    { id: 'decor-04', path: LEVEL1_PROP_PATHS.grassTuftB, x: 1350, y: 60, depth: 0.0, scale: 1.0 },
    { id: 'decor-05', path: LEVEL1_PROP_PATHS.grassTuftA, x: 1700, y: 100, depth: 0.0, scale: 1.0 },
    { id: 'decor-06', path: LEVEL1_PROP_PATHS.grassTuftB, x: 1800, y: 220, depth: 0.0, scale: 1.0 },
    { id: 'decor-07', path: LEVEL1_PROP_PATHS.grassTuftA, x: 2100, y: 60, depth: 0.0, scale: 1.0 },
    { id: 'decor-08', path: LEVEL1_PROP_PATHS.grassTuftB, x: 2300, y: 60, depth: 0.0, scale: 1.0 },
    { id: 'decor-09', path: LEVEL1_PROP_PATHS.grassTuftA, x: 3200, y: 60, depth: 0.0, scale: 1.0 },
    { id: 'decor-10', path: LEVEL1_PROP_PATHS.grassTuftB, x: 3450, y: 60, depth: 0.0, scale: 1.0 },
    { id: 'decor-11', path: LEVEL1_PROP_PATHS.grassTuftA, x: 3650, y: 240, depth: 0.0, scale: 1.0 },
    { id: 'decor-12', path: LEVEL1_PROP_PATHS.grassTuftB, x: 3850, y: 240, depth: 0.0, scale: 1.0 },
    { id: 'decor-13', path: LEVEL1_PROP_PATHS.flowerDaisy, x: 300, y: 60, depth: 0.0, scale: 1.0 },
    { id: 'decor-14', path: LEVEL1_PROP_PATHS.flowerYellow, x: 700, y: 60, depth: 0.0, scale: 1.0 },
    { id: 'decor-15', path: LEVEL1_PROP_PATHS.flowerDaisy, x: 1000, y: 60, depth: 0.0, scale: 1.0 },
    { id: 'decor-16', path: LEVEL1_PROP_PATHS.flowerYellow, x: 1250, y: 60, depth: 0.0, scale: 1.0 },
    { id: 'decor-17', path: LEVEL1_PROP_PATHS.flowerDaisy, x: 1650, y: 100, depth: 0.0, scale: 1.0 },
    { id: 'decor-18', path: LEVEL1_PROP_PATHS.flowerYellow, x: 2050, y: 60, depth: 0.0, scale: 1.0 },
    { id: 'decor-19', path: LEVEL1_PROP_PATHS.flowerDaisy, x: 2250, y: 60, depth: 0.0, scale: 1.0 },
    { id: 'decor-20', path: LEVEL1_PROP_PATHS.flowerYellow, x: 3150, y: 60, depth: 0.0, scale: 1.0 },
    { id: 'decor-21', path: LEVEL1_PROP_PATHS.flowerDaisy, x: 3300, y: 60, depth: 0.0, scale: 1.0 },
    { id: 'decor-22', path: LEVEL1_PROP_PATHS.flowerYellow, x: 3700, y: 240, depth: 0.0, scale: 1.0 },
    { id: 'decor-23', path: LEVEL1_PROP_PATHS.clover, x: 200, y: 60, depth: 0.0, scale: 1.0 },
    { id: 'decor-24', path: LEVEL1_PROP_PATHS.clover, x: 600, y: 60, depth: 0.0, scale: 1.0 },
    { id: 'decor-25', path: LEVEL1_PROP_PATHS.clover, x: 900, y: 60, depth: 0.0, scale: 1.0 },
    { id: 'decor-26', path: LEVEL1_PROP_PATHS.clover, x: 1500, y: 60, depth: 0.0, scale: 1.0 },
    { id: 'decor-27', path: LEVEL1_PROP_PATHS.clover, x: 2200, y: 60, depth: 0.0, scale: 1.0 },
    { id: 'decor-28', path: LEVEL1_PROP_PATHS.clover, x: 3400, y: 60, depth: 0.0, scale: 1.0 },
    { id: 'decor-29', path: LEVEL1_PROP_PATHS.mushroom, x: 550, y: 60, depth: 0.0, scale: 1.0 },
    { id: 'decor-30', path: LEVEL1_PROP_PATHS.mushroom, x: 1150, y: 60, depth: 0.0, scale: 1.0 },
    { id: 'decor-31', path: LEVEL1_PROP_PATHS.mushroom, x: 2150, y: 60, depth: 0.0, scale: 1.0 },
    { id: 'decor-32', path: LEVEL1_PROP_PATHS.mushroom, x: 3250, y: 60, depth: 0.0, scale: 1.0 },
    { id: 'decor-33', path: LEVEL1_PROP_PATHS.rockA, x: 350, y: 60, depth: 0.0, scale: 1.0 },
    { id: 'decor-34', path: LEVEL1_PROP_PATHS.rockA, x: 850, y: 60, depth: 0.0, scale: 1.0 },
    { id: 'decor-35', path: LEVEL1_PROP_PATHS.rockA, x: 1300, y: 60, depth: 0.0, scale: 1.0 },
    { id: 'decor-36', path: LEVEL1_PROP_PATHS.rockA, x: 3150, y: 60, depth: 0.0, scale: 1.0 },
    { id: 'decor-37', path: LEVEL1_PROP_PATHS.rockB, x: 1780, y: 60, depth: 0.0, scale: 1.0 },
    { id: 'decor-38', path: LEVEL1_PROP_PATHS.rockB, x: 2050, y: 60, depth: 0.0, scale: 1.0 },
    { id: 'decor-39', path: LEVEL1_PROP_PATHS.rockB, x: 3350, y: 60, depth: 0.0, scale: 1.0 },
    { id: 'decor-40', path: LEVEL1_PROP_PATHS.rockB, x: 3900, y: 240, depth: 0.0, scale: 1.0 },
    ];
    return rows.map((r) => ({
        id: r.id, path: r.path, x: r.x, y: r.y, depth: r.depth, scale: r.scale,
        kind: 'decor' as const, propKind: null, centerOrigin: false,
        target: `decor ${r.id} (${r.x},${r.y},${r.depth})`,
    }));
}

/** 本模块的全部新增实例（机关道具 9 + 背景 22 + 装饰 40 = 71）。
 * 加上 scene3d-layout.ts 已有的 17 个（地形 10 + 静态浮岛 3 + 木箱 4），
 * 共 88 个，与扩展 layout.json 的运行时实例数一致。 */
export function assemblyPlacements(level: LevelDef): AssemblyPlacement[] {
    return [
        ...propPlacements(level),
        ...backdropPlacements(),
        ...decorPlacements(),
    ];
}

/** 各层实例数（供测试与报告核对；与扩展 layout.json 的分层计数一致）。 */
export const ASSEMBLY_COUNTS = {
    props: 9,
    backdrop: 22,
    decor: 40,
    totalNew: 71,
    existing: 17,
    total: 88,
} as const;
