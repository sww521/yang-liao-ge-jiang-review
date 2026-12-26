// 《羊了个犟》核心类型定义
// 依据：review-her-design/羊了个犟_游戏策划与开发说明.docx §2/§3/§4/§6
// 这一层是纯 TypeScript，不依赖 Cocos 引擎，可独立编译、独立测试。

/** 二维向量（物理层用侧视 2D 平面：x 为地面方向，y 为高度；3D 斜俯视只是表现层） */
export interface Vec2 {
    x: number;
    y: number;
}

/** 三只羊（海报上的三种风格，对应定死的三个角色立绘） */
export type SheepType = 'fluffy' | 'horned' | 'cool';

/** 羊毛形态（策划书 §3）：蓬松 / 瘦毛，只能在剪毛站切换 */
export type WoolForm = 'fluffy' | 'slim';

/** 地形（策划书 §6 首发四种） */
export type TerrainKind = 'grass' | 'mud' | 'ice' | 'slope';

/** 机关（策划书 §4；首发：木箱 / 石柱 / 弹簧 / 压力板 + 盐块 / 剪毛站） */
export type MechanismKind =
    | 'crate'      // 木箱：可破坏或推动
    | 'stone'      // 石柱：固定反弹体
    | 'spring'     // 弹簧垫：弹向高处或远处
    | 'plate'      // 压力板：压住触发门/平台
    | 'salt'       // 盐块：有范围的吸引，冲刺中不能瞬时转向
    | 'shearing'   // 剪毛站：切换蓬松/瘦毛
    | 'trap'       // 陷阱（后续关卡用，MVP 暂不启用）
    | 'portal';    // 传送门（后续关卡用，MVP 暂不启用）

/** 蓄力三档（策划书 §2.3） */
export type ChargeStage = 'light' | 'medium' | 'heavy';

/** 游戏流程状态机（策划书 §2 核心循环） */
export type GamePhase =
    | 'observe'   // 观察关卡
    | 'plan'      // 规划路线与机关（先摆已被她的设计去掉，见 README）
    | 'charge'    // 拖动牵引蓄力
    | 'sprint'    // 松手冲刺（期间不许直接转向）
    | 'resolve';  // 达成目标或失败 → 复盘重试

export type SprintResult =
    | { kind: 'win'; stars: number }
    | { kind: 'lose'; reason: 'fell' | 'trapped' | 'timeout' | 'too-weak' | 'plate-missed' }
    | { kind: 'running' };

/** 关卡里的一块地形 */
export interface TerrainSegment {
    kind: TerrainKind;
    /** 地面区间 [x0, x1]（逻辑单位，1 单位 ≈ 1cm 概念尺寸，数值只用于关卡内相对关系） */
    x0: number;
    x1: number;
    /** 顶面高度（P1：多高度地形；缺省 60，即原来唯一的地面高度） */
    top?: number;
    /** 薄板标记（P1 阶段 3：只用于表现层；thin 时盒子高 40、中心 top−20，缺省 false） */
    thin?: boolean;
    /** 斜坡才用：高度变化量（正为上坡） */
    heightDelta?: number;
    /** 斜坡才用：坡度角（度） */
    slopeAngle?: number;
}

/** 检查点（P1：固定重生坐标 + 所属地面/平台 id + 激活条件） */
export interface CheckpointDef {
    x: number;
    y: number;
    /** 所属地面/平台 id（逻辑标识，v8 K.2：A=`ground-1`、B=`ground-2-far`、C=`floater-D`；运行时不按 id 查表，激活与重生按坐标 + groundBelow 判定） */
    groundId: string;
}

/** 移动浮岛（P1：移动地形，不是触发机关，不进 MechanismKind） */
export interface FloaterDef {
    /** 基准中心 x */
    x: number;
    /** 顶面 y */
    y: number;
    /** 宽（默认 160） */
    width: number;
    /** 振幅（浮岛 B 为 80；静止浮岛为 0） */
    amp: number;
    /** 周期（秒；浮岛 B 为 3） */
    period: number;
}

/** 关卡里的一个机关 */
export interface MechanismDef {
    kind: MechanismKind;
    x: number;
    y: number;
    /** 木箱耐久（撞几次碎）；弹簧弹射方向（度，90 为正上方）；压力板目标门 id */
    hp?: number;
    angle?: number;
    power?: number;
    targetId?: string;
    radius?: number;
    /** 压力板才用：压住需要的体重（默认 1.0；轻板 0.9 三只羊都能压，重板只有蓬松羊压得住） */
    requiredMass?: number;
}

/** 一关的数据定义（数据驱动，见 levels.ts） */
export interface LevelDef {
    id: number;
    name: string;
    world: string;
    teaching: string;
    /** 出生点 */
    start: Vec2;
    /** 终点标记 */
    flag: Vec2;
    flagRadius: number;
    terrains: TerrainSegment[];
    mechanisms: MechanismDef[];
    /** 掉出下边界即失败 */
    killY: number;
    /** 建议完成用冲刺次数（用于评星） */
    parLaunches: number;
    /** 关卡总宽（P1；缺省取地形最大 x1，旧关 =960，边界 width+40=1000，与原来写死的 x>1000 完全一致） */
    width?: number;
    /** 检查点（P1；缺省 []，无检查点时重生回 level.start，即原来行为） */
    checkpoints?: CheckpointDef[];
    /** 推荐羊（P1；缺省 'fluffy'） */
    sheepHint?: SheepType;
    /** 允许出场的羊（P1；缺省三只全开） */
    allowedSheep?: SheepType[];
    /** 移动浮岛（P1；缺省 []；移动地形不是机关，不进 MechanismKind） */
    floaters?: FloaterDef[];
    /** 金色星星（P1；隐藏奖励，缺省无星星；不进 MechanismKind，见 v8 K.3/G.6） */
    star?: { x: number; y: number; radius: number };
    /** 弹簧重武装规则（P1 步骤 4 阶段 1；缺省 false：旧关走原有 usedSprings 单次触发；
     *  true 时走共享 Set + 离开（dist>90）重武装扫掠，见计划 §4 阶段 1） */
    springRearm?: boolean;
}
