// PrepSceneInput — PREP 场景纯输入序列（不依赖 'cc'，Creator 适配器与 Node E2 共用同一份）
// FIX-001 H1：A-m5 第30步正向触发 Burst 锁定正向，第31步起反向摇杆，证明锁定不被反向改变。
export interface PrepSceneStepInput {
  move: { x: number; y: number };
  burst?: boolean;
  facing?: { x: number; y: number } | null;
}
export function prepAInput(s: number): PrepSceneStepInput {
  // 1-29 正向移动；30 正向触发 Burst（lockedDir=正向）；31-59 反向摇杆；60+ 恢复普通移动
  return { move: s <= 30 ? { x: 1, y: 0 } : s < 60 ? { x: -1, y: 0 } : { x: 0.5, y: 0 },
    burst: s === 30, facing: { x: 1, y: 0 } };
}
