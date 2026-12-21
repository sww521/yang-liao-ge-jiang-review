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
export type FormalScenario = '99-A1' | '99-A3' | 'M6b' | 'M6c' | 'M6d';
export const FORMAL_STEPS = 240;
// FIX-001：正式场景映射唯一清单（Creator 与 E2 共用）；99-A2 不在此列，保持 PROPOSED。
export const FORMAL_SCENARIO_IDS: FormalScenario[] = ['99-A1','99-A3','M6b','M6c','M6d'];
const M6: Record<string, { imp: {x:number;y:number}; res: {x:number;y:number} }> = {
  M6b: { imp: {x:1,y:0}, res: {x:-1,y:0} },
  M6c: { imp: {x:-1,y:0}, res: {x:1,y:0} },
  M6d: { imp: {x:0,y:1}, res: {x:0,y:-1} },
};
export function formalInput(sc: FormalScenario, s: number): PrepSceneStepInput {
  if (sc === '99-A1') // step30正向触发锁向，31起反向，35进Recover（burstMaxSteps=5）
    return { move: s <= 30 ? {x:1,y:0} : s < 60 ? {x:-1,y:0} : {x:0,y:0},
      burst: s === 30, facing: {x:1,y:0}, cooldownReady: true };
  if (sc === '99-A3') // 布尔冷却门控：30步未就绪应拒绝，60步就绪放行（非650ms计时）
    return { move: {x:1,y:0}, burst: s === 30 || s === 60, facing: {x:1,y:0},
      cooldownReady: s >= 60 };
  const m = M6[sc]; const held = s >= 30 && s <= 209; // 210松开，120冲量dv=3
  return { move: held ? { ...m.res } : {x:0,y:0}, braceHeld: held,
    braceDir: held ? { ...m.res } : null, facing: { ...m.res },
    impulse: s === 120 ? { dir: { ...m.imp }, dv: 3 } : null };
}
// 99-A2：报告99只写「跳跃升空后step定点请求Burst」未给具体步数——
// 以下仅为拟议补充方案（PROPOSED，待ChatGPT+用户批准），不得作为正式序列执行。
export const A2_PROPOSAL = { status: 'PROPOSED-pending-approval',
  jumpStep: 30, burstStep: 45, steps: 240,
  note: 'jumpVy=5.6升空，45步空中请求Burst应拒绝air-burst-forbidden，落地后接触恢复' };
export function a2ProposalInput(s: number): PrepSceneStepInput {
  return { move: {x:0,y:0}, jump: s === A2_PROPOSAL.jumpStep,
    burst: s === A2_PROPOSAL.burstStep, facing: {x:1,y:0}, cooldownReady: true };
}
