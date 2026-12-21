// PrepSceneInput — PREP 场景纯输入序列（不依赖 'cc'，Creator 适配器与 Node E2 共用同一份）
// FIX-001 H1：A-m5 第30步正向触发 Burst 锁定正向，第31步起反向摇杆，证明锁定不被反向改变。
export interface PrepSceneStepInput {
  move: { x: number; y: number };
  burst?: boolean;
  braceHeld?: boolean;
  braceDir?: { x: number; y: number } | null;
  facing?: { x: number; y: number } | null;
  cooldownReady?: boolean;   // 布尔门控注入（非真实650ms计时）
  jump?: boolean;
  impulse?: { dir: { x: number; y: number }; dv: number } | null; // y:=世界z
}
export function prepAInput(s: number): PrepSceneStepInput {
  // 1-29 正向移动；30 正向触发 Burst（lockedDir=正向）；31-59 反向摇杆；60+ 恢复普通移动
  return { move: s <= 30 ? { x: 1, y: 0 } : s < 60 ? { x: -1, y: 0 } : { x: 0.5, y: 0 },
    burst: s === 30, facing: { x: 1, y: 0 } };
}

// ===== FIXTURE-001 统一正式输入（E2 与 Creator 共用同一函数；报告119冻结语义）=====
export type FormalScenario = '99-A1' | '99-A2' | '99-A3' | 'M6b' | 'M6c' | 'M6d';
export const FORMAL_STEPS = 240;
// 阶段A（YLJ-CPRIME-M5M6-CREATOR-E3-039）：99-A2 用户已批准纳入正式矩阵。
export const FORMAL_SCENARIO_IDS: FormalScenario[] = ['99-A1','99-A2','99-A3','M6b','M6c','M6d'];
const M6: Record<string, { imp: {x:number;y:number}; res: {x:number;y:number} }> = {
  M6b: { imp: {x:1,y:0}, res: {x:-1,y:0} },
  M6c: { imp: {x:-1,y:0}, res: {x:1,y:0} },
  M6d: { imp: {x:0,y:1}, res: {x:0,y:-1} },
};
export function formalInput(sc: FormalScenario, s: number): PrepSceneStepInput {
  if (sc === '99-A1') // step30正向触发锁向，31起反向，35进Recover（burstMaxSteps=5）
    return { move: s <= 30 ? {x:1,y:0} : s < 60 ? {x:-1,y:0} : {x:0,y:0},
      burst: s === 30, facing: {x:1,y:0}, cooldownReady: true };
  if (sc === '99-A2') // 用户批准：step30跳跃dv=5.6，step45空中请求Burst应拒绝air-burst-forbidden
    return { move: {x:0,y:0}, jump: s === 30, burst: s === 45,
      facing: {x:1,y:0}, cooldownReady: true };
  if (sc === '99-A3') // RETEST-009修正（报告124 §3）：move全程归零防跑出平台，
    // 只隔离冷却门控：30步未就绪拒绝cooldown，60步就绪放行（非650ms计时）
    return { move: {x:0,y:0}, burst: s === 30 || s === 60, facing: {x:1,y:0},
      cooldownReady: s >= 60 };
  const m = M6[sc]; const held = s >= 30 && s <= 209; // 210松开，120冲量dv=3
  return { move: held ? { ...m.res } : {x:0,y:0}, braceHeld: held,
    braceDir: held ? { ...m.res } : null, facing: { ...m.res },
    impulse: s === 120 ? { dir: { ...m.imp }, dv: 3 } : null };
}
// 99-A2 批准记录：原拟议 step30跳跃/step45空中Burst，用户2026-12-21正式批准纳入39轮矩阵。
export const A2_PROPOSAL = { status: 'APPROVED-user-2026-12-21',
  jumpStep: 30, burstStep: 45, steps: 240,
  note: 'jumpVy=5.6升空，45步空中请求Burst应拒绝air-burst-forbidden，落地后接触恢复' };
export function a2ProposalInput(s: number): PrepSceneStepInput {
  return { move: {x:0,y:0}, jump: s === A2_PROPOSAL.jumpStep,
    burst: s === A2_PROPOSAL.burstStep, facing: {x:1,y:0}, cooldownReady: true };
}

// ===== 阶段A 39轮正式队列（唯一清单，Creator 与 E2 共用；阶段B未授权不得启动）=====
export interface FormalRun { runId: string; scenario: FormalScenario | GapScenario | RemainingScenario;
  architecture: 'B' | 'CPrime'; trial: number; kind: 'formal' | 'extra-outlier' | 'retest009' | 'burstfix001' | 'gap-m5-01' | 'remaining-validation';
  steps: number; queueIndex: number }
export function buildFormalQueue(): FormalRun[] {
  const q: FormalRun[] = [];
  const add = (scenario: FormalScenario, architecture: 'B'|'CPrime', trial: number,
    kind: 'formal'|'extra-outlier' = 'formal') => {
    const runId = kind === 'extra-outlier'
      ? `M5M6-${scenario}-${architecture}-extra-${String(trial).padStart(2,'0')}`
      : `M5M6-${scenario}-${architecture}-${String(trial).padStart(2,'0')}`;
    q.push({ runId, scenario, architecture, trial, kind,
      steps: FORMAL_STEPS, queueIndex: q.length + 1 });
  };
  for (const sc of ['99-A1','99-A2','99-A3'] as FormalScenario[])
    for (const arch of ['B','CPrime'] as const) for (let t = 1; t <= 3; t++) add(sc, arch, t);
  for (const sc of ['M6b','M6c','M6d'] as FormalScenario[]) {
    for (let t = 1; t <= 3; t++) add(sc, 'B', t);
    if (sc === 'M6c') for (let t = 1; t <= 3; t++) add(sc, 'B', t, 'extra-outlier');
    for (let t = 1; t <= 3; t++) add(sc, 'CPrime', t);
  }
  return q; // M5=18 + M6=21 = 39，每轮240步
}
export const FORMAL_QUEUE: FormalRun[] = buildFormalQueue();

// ===== 正式运行授权门（阶段A复审FIX-001）：默认未授权；阶段B已由用户2026-12-21
// 明确授权（YLJ-CPRIME-M5M6-CREATOR-E3-039-B），本包开启为 true，按 F 启动39轮正式队列。=====
export const FORMAL_RUN_AUTHORIZED = true;
export type FormalStartDecision = 'FORMAL-BLOCKED' | 'start' | 'ignore-started';
export function formalStartDecision(authorized: boolean, started: boolean): FormalStartDecision {
  if (started) return 'ignore-started';
  return authorized ? 'start' : 'FORMAL-BLOCKED';
}

// ===== RETEST-009 九轮定向补测队列（YLJ-CPRIME-M5M6-RECOVER-FIX-AND-RETEST-009）=====
// A1-Bx3 + A3-Bx3 + A3-CPrime x3，每轮240步；runId独立命名空间防覆盖原39轮。
export function buildRetest009Queue(): FormalRun[] {
  const q: FormalRun[] = [];
  const add = (scenario: FormalScenario, architecture: 'B'|'CPrime', trial: number) => {
    q.push({ runId: `M5M6-R009-${scenario}-${architecture}-${String(trial).padStart(2,'0')}`,
      scenario, architecture, trial, kind: 'retest009',
      steps: FORMAL_STEPS, queueIndex: q.length + 1 });
  };
  for (let t = 1; t <= 3; t++) add('99-A1', 'B', t);
  for (let t = 1; t <= 3; t++) add('99-A3', 'B', t);
  for (let t = 1; t <= 3; t++) add('99-A3', 'CPrime', t);
  return q;
}
export const RETEST009_QUEUE: FormalRun[] = buildRetest009Queue();

// ===== BURST-TARGET-FIX-001 三轮定向复测队列（99-A1 B x3，每轮240步）=====
// runId独立命名空间防覆盖原39轮与RETEST-009九轮；不重测A3、不追加轮次。
export function buildBurstFixQueue(): FormalRun[] {
  const q: FormalRun[] = [];
  for (let t = 1; t <= 3; t++)
    q.push({ runId: `M5M6-BF001-99-A1-B-${String(t).padStart(2,'0')}`,
      scenario: '99-A1', architecture: 'B', trial: t, kind: 'burstfix001',
      steps: FORMAL_STEPS, queueIndex: q.length + 1 });
  return q;
}
export const BURSTFIX_QUEUE: FormalRun[] = buildBurstFixQueue();

// ===== GAP-M5-01 正常Recover收敛专项（YLJ-CPRIME-GAP-M5-01-FIXTURE-001）=====
// 设计基线856f9eda；正常3轮静止起爆发（move全程归零，step30 burst靠facing回退，
// ActionManager.tryBurst: dir=joy??face，dirSource=facing）+反向1轮沿用99-A1输入证超阈计数恒0。
export type GapScenario = 'GAP-M5-01-NORMAL' | 'GAP-M5-01-REVERSE';
export function gapInput(sc: GapScenario, s: number): PrepSceneStepInput {
  if (sc === 'GAP-M5-01-NORMAL')
    return { move: {x:0,y:0}, burst: s === 30, facing: {x:1,y:0}, cooldownReady: true };
  return formalInput('99-A1', s); // 反向轮：1-30正向、30爆发、31-59反向、其后归零
}
export function buildGapM501Queue(): FormalRun[] {
  const q: FormalRun[] = [];
  for (let t = 1; t <= 3; t++)
    q.push({ runId: `GAP-M5-01-NORMAL-CPrime-${String(t).padStart(2,'0')}`,
      scenario: 'GAP-M5-01-NORMAL', architecture: 'CPrime', trial: t, kind: 'gap-m5-01',
      steps: FORMAL_STEPS, queueIndex: q.length + 1 });
  q.push({ runId: 'GAP-M5-01-REVERSE-CPrime-01', scenario: 'GAP-M5-01-REVERSE',
    architecture: 'CPrime', trial: 1, kind: 'gap-m5-01',
    steps: FORMAL_STEPS, queueIndex: q.length + 1 });
  return q; // 正常3+反向1=4轮，每轮240步，runId独立命名空间
}
export const GAP_M5_01_QUEUE: FormalRun[] = buildGapM501Queue();

// ===== REMAINING-VALIDATION-001 剩余9轮（YLJ-CPrime-REMAINING-VALIDATION-001）=====
// C′首选候选剩余验证：真实650ms冷却x3 + 移动平台支撑Recover x3 + 接触解除清零x3，
// 每轮240步；UUID/持久化2流程由适配器F写入+H重启读回。B停新增。
export type RemainingScenario = 'RV-COOLDOWN650' | 'RV-MOVING-RECOVER' | 'RV-CONTACT-CLEAR';
// 20事件探针表（预登记）：offsetMs为相对首个接受事件的真实单调时间目标；
// 600ms拒绝/700ms放行留余量，判定以实际elapsed为准（<650拒绝、>=650放行）。
// 接受事件后Burst5+Recover<=10步，探针步均落在Move态；方向交替防跑出平台。
export const COOLDOWN650_EVENTS = [
  { id:'E01', step:30, offsetMs:0, expect:'accept' },
  { id:'E02', step:46, offsetMs:100, expect:'cooldown' },
  { id:'E03', step:47, offsetMs:200, expect:'cooldown' },
  { id:'E04', step:48, offsetMs:300, expect:'cooldown' },
  { id:'E05', step:49, offsetMs:400, expect:'cooldown' },
  { id:'E06', step:50, offsetMs:500, expect:'cooldown' },
  { id:'E07', step:51, offsetMs:600, expect:'cooldown' },
  { id:'E08', step:52, offsetMs:700, expect:'accept' },
  { id:'E09', step:68, offsetMs:800, expect:'cooldown' },
  { id:'E10', step:69, offsetMs:900, expect:'cooldown' },
  { id:'E11', step:70, offsetMs:1000, expect:'cooldown' },
  { id:'E12', step:71, offsetMs:1100, expect:'cooldown' },
  { id:'E13', step:72, offsetMs:1200, expect:'cooldown' },
  { id:'E14', step:73, offsetMs:1300, expect:'cooldown' },
  { id:'E15', step:74, offsetMs:1400, expect:'accept' },
  { id:'E16', step:90, offsetMs:1500, expect:'cooldown' },
  { id:'E17', step:91, offsetMs:1600, expect:'cooldown' },
  { id:'E18', step:92, offsetMs:1700, expect:'cooldown' },
  { id:'E19', step:93, offsetMs:1800, expect:'cooldown' },
  { id:'E20', step:94, offsetMs:1900, expect:'cooldown' },
] as const;
export class Cooldown650Tracker {
  lastAcceptedMs: number | null = null;
  ready(nowMs: number): boolean {
    return this.lastAcceptedMs === null || nowMs - this.lastAcceptedMs >= 650; }
  elapsedSinceAccept(nowMs: number): number | null {
    return this.lastAcceptedMs === null ? null : nowMs - this.lastAcceptedMs; }
  noteAccepted(nowMs: number): void { this.lastAcceptedMs = nowMs; }
}
export function remainingInput(sc: RemainingScenario, s: number): PrepSceneStepInput {
  if (sc === 'RV-COOLDOWN650') {
    const ev = COOLDOWN650_EVENTS.find(e => e.step === s);
    const cycle = s < 52 ? 1 : s < 74 ? -1 : 1; // 接受方向交替，防离台
    return { move: {x:0,y:0}, burst: !!ev, facing: {x:cycle,y:0} };
    // cooldownReady由适配器真实单调计时注入，不在此写死
  }
  if (sc === 'RV-MOVING-RECOVER') // 平台恒速1m/s由适配器驱动；静止(相对平台)起爆发
    return { move: {x:0,y:0}, burst: s === 30, facing: {x:1,y:0}, cooldownReady: true };
  // RV-CONTACT-CLEAR：平台恒速1m/s随行，step60真实跳跃离台，验支撑清零无幽灵残留
  return { move: {x:0,y:0}, jump: s === 60, facing: {x:1,y:0}, cooldownReady: true };
}
export function buildRemainingQueue(): FormalRun[] {
  const q: FormalRun[] = [];
  for (const sc of ['RV-COOLDOWN650','RV-MOVING-RECOVER','RV-CONTACT-CLEAR'] as RemainingScenario[])
    for (let t = 1; t <= 3; t++)
      q.push({ runId: `RV001-${sc}-CPrime-${String(t).padStart(2,'0')}`,
        scenario: sc as never, architecture: 'CPrime', trial: t,
        kind: 'remaining-validation', steps: FORMAL_STEPS, queueIndex: q.length + 1 });
  return q; // 9轮，每轮240步
}
export const REMAINING_QUEUE: FormalRun[] = buildRemainingQueue();
