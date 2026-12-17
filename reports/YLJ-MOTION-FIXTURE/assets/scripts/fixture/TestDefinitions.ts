// T1-T10 definitions (plan 02 matrix). Every value is a fixture test
// condition, not a formal game parameter. Same definition object feeds
// A/B/C; repeats >= 3 (T5 = 5 for landing scatter).
import type { InputSequence } from '../input/FixtureInput';
import type { ForceEvent } from '../core/types';

export interface TestSetup {
  charPos: { x: number; y: number; z: number };
  box?: { mode: 'STATIC' | 'DYNAMIC'; mass: number; pos: { x: number; y: number; z: number } };
  wall?: { pos: { x: number; z: number }; size: { x: number; z: number }; yawDeg: number };
  platform?: { axis: 'x' | 'y'; distance: number; vmax: number; accel: number; dwellSec: number };
  stepBlock?: boolean;
  targetFps?: number; // T10 only
}
export interface TestDef {
  id: string; name: string; purpose: string;
  durationSteps: number; repeats: number;
  setup: TestSetup; input: InputSequence; forces: ForceEvent[];
  metrics: string[]; failureCriteria: string[];
}
const S = (sec: number): number => Math.round(sec * 60);
const seg = (a: number, b: number, x: number, z: number, brace = false) =>
  ({ fromStep: S(a), toStep: S(b), move: { x, z }, brace });
const imp = (id: string, atSec: number, x: number, z: number, dv: number): ForceEvent =>
  ({ id, kind: 'impulse', dir: { x, z }, dv, vy: 0, atStep: S(atSec), durationSteps: 1 });
const cont = (id: string, atSec: number, durSec: number, x: number, z: number, accel: number): ForceEvent =>
  ({ id, kind: 'continuous', dir: { x, z }, dv: accel, vy: 0, atStep: S(atSec), durationSteps: S(durSec) });
const impVy = (id: string, atSec: number, vy: number): ForceEvent =>
  ({ id, kind: 'impulse', dir: { x: 0, z: 0 }, dv: 0, vy, atStep: S(atSec), durationSteps: 1 });
const contVy = (id: string, atSec: number, durSec: number, accelY: number): ForceEvent =>
  ({ id, kind: 'continuous', dir: { x: 0, z: 0 }, dv: 0, vy: accelY, atStep: S(atSec), durationSteps: S(durSec) });

export const TESTS: TestDef[] = [
  { id: 'T1', name: '基础移动', purpose: '起步/持续/停止/反向/斜向/模拟量响应',
    durationSteps: S(11), repeats: 3,
    setup: { charPos: { x: -12, y: 0.7, z: 0 } },
    input: { segments: [seg(0, 2, 1, 0), seg(3, 4, 1, 0), seg(4, 5, -1, 0),
      seg(6, 8, Math.SQRT1_2, Math.SQRT1_2), seg(9, 11, 0.5, 0)], triggers: [] },
    forces: [],
    metrics: ['达95%目标速度时间', '停止位移/时间', '反向过零时间', '斜向速度模长', '终点位置'],
    failureCriteria: ['持续抖动', '斜向超速', '松手残余漂移>0.05m/s持续>0.5s', '非预期vy微跃'] },
  { id: 'T2', name: '外部冲量', purpose: '冲量存活物理步数与衰减（A不预设上限）',
    durationSteps: S(8), repeats: 3,
    setup: { charPos: { x: -8, y: 0.7, z: 0 } },
    input: { segments: [seg(0, 8, 1, 0)], triggers: [] },
    forces: [imp('side2', 1, 0, 1, 2), imp('fwd6', 3, 1, 0, 6), imp('back6', 5.5, -1, 0, 6)],
    metrics: ['冲量存活物理步数+ms', '附加位移', '恢复输入控制步数', 'renderFrame/physicsStep对应与当帧子步数N'],
    failureCriteria: ['原地冻结>3物理步', '残余速度污染', '发散/NaN'] },
  { id: 'T3', name: '普通顶撞与动态箱', purpose: '推力传递/反作用；STATIC与DYNAMIC分开',
    durationSteps: S(5), repeats: 3,
    setup: { charPos: { x: -4, y: 0.7, z: 0 },
      box: { mode: 'DYNAMIC', mass: 5, pos: { x: -2, y: 0.45, z: 0 } } },
    input: { segments: [seg(0, 3, 1, 0)], triggers: [] },
    forces: [],
    metrics: ['箱位移/峰值速度', '角色速度损失与恢复', '接触时长', '箱翻滚/弹跳'],
    failureCriteria: ['穿箱', '箱被顶飞', '反弹震荡不衰减', '爬箱/挤入地面',
      'STATIC组推不动误报为动态通过（流程判据）'] },
  { id: 'T4', name: '撞墙与贴墙', purpose: '正面撞墙/斜向贴墙/压墙/脱离/穿透',
    durationSteps: S(8), repeats: 3,
    setup: { charPos: { x: -3, y: 0.7, z: 0 },
      wall: { pos: { x: 0.5, z: 0 }, size: { x: 1, z: 12 }, yawDeg: 0 } },
    input: { segments: [seg(0, 2, 1, 0), seg(2, 4, Math.SQRT1_2, Math.SQRT1_2), seg(4, 5, -1, 0)],
      triggers: [{ step: S(6), kind: 'burst', burstDir: { x: 1, z: 0 }, burstSpeed: 12 }] },
    forces: [],
    metrics: ['最大穿透深度mm+physicsStep', '贴墙速度比', '压墙抖动RMS', '脱离延迟', '线段跨越隧道检查'],
    failureCriteria: ['穿墙/隧道效应', '粘墙', '压墙高频抖动', '穿透>20mm'] },
  { id: 'T5', name: '爆发', purpose: '单次触发启动/持续/结束/改向/落点散布',
    durationSteps: S(4), repeats: 5,
    setup: { charPos: { x: -10, y: 0.7, z: 0 } },
    input: { segments: [seg(0, 0.75, 1, 0), seg(0.75, 2.5, 0, 1)],
      triggers: [{ step: 0, kind: 'burst', burstDir: { x: 1, z: 0 }, burstSpeed: 8 }] },
    forces: [],
    metrics: ['峰值速度', '总位移', '恢复输入控制时间', '改向响应', '落点散布标准差'],
    failureCriteria: ['爆发位移近乎不存在（如实记录A结构预期）', '残余高速失控', '落点不可预测', '穿透薄障碍'] },
  { id: 'T6', name: '犟住', purpose: '持续推力下抵抗/松开/恢复（规则OPEN，只测承载形态）',
    durationSteps: S(9), repeats: 3,
    setup: { charPos: { x: 0, y: 0.7, z: 0 } },
    input: { segments: [seg(2, 5, -1, 0, true), seg(5, 7, 0, 1, true), seg(7, 9, 1, 0)], triggers: [] },
    forces: [cont('push', 0, 7, 1, 0, 3)],
    metrics: ['抵抗期净位移/速度', '位置抖动RMS', '松开恢复延迟与速度突变', '与不抵抗对照(0-2s)比较'],
    failureCriteria: ['抵抗完全无效', '高频抖动/弹飞', '松开速度跳变失控'] },
  { id: 'T7', name: '机关推力与移动平台', purpose: '水平/竖直推力、Kinematic平台承载',
    durationSteps: S(14), repeats: 3,
    setup: { charPos: { x: 0, y: 1.2, z: 0 },
      platform: { axis: 'x', distance: 4, vmax: 1.2, accel: 1.2, dwellSec: 1 } },
    input: { segments: [seg(8, 10, 1, 0), seg(10, 11, -1, 0)],
      triggers: [{ step: S(9), kind: 'jump' }] },
    forces: [imp('side-on-platform', 12, 0, 1, 2)],
    metrics: ['相对平台滑动距离', '跟随率', '离台/落台速度连续性', '平台差分速度与角色速度对照'],
    failureCriteria: ['甩下/相对漂移累积', '穿台/弹跳', '落台速度突变'] },
  { id: 'T8', name: '空中控制', purpose: '起跳/空中转向/反向/台阶/落地衔接',
    durationSteps: S(8), repeats: 3,
    setup: { charPos: { x: -6, y: 0.7, z: 0 }, stepBlock: true },
    input: { segments: [seg(0, 2, 1, 0), seg(2, 3.5, -1, 0), seg(4.5, 8, 1, 0)],
      triggers: [{ step: S(0.5), kind: 'jump' }, { step: S(5), kind: 'jump' }] },
    forces: [],
    metrics: ['空中/地面横向加速度比', '落点位置', '落地速度连续性', '台阶边缘卡住'],
    failureCriteria: ['空中完全无控', '落地顿挫/滑出', '边缘微跃/卡边'] },
  { id: 'T9', name: '状态切换', purpose: '切换速度突变/残留冲量/控制权冲突；空中爆发仅门控观察',
    durationSteps: S(10), repeats: 3,
    setup: { charPos: { x: -8, y: 0.7, z: 0 } },
    input: { segments: [seg(0, 3, 1, 0), seg(4, 6, -1, 0, true), seg(7, 10, 1, 0)],
      triggers: [{ step: S(1), kind: 'burst', burstDir: { x: 1, z: 0 }, burstSpeed: 8 },
        { step: S(7.2), kind: 'jump' },
        { step: S(7.5), kind: 'burst', burstDir: { x: 1, z: 0 }, burstSpeed: 8 }] },
    forces: [imp('burst-side', 1.5, 0, 1, 3), imp('brace-hit', 5, 1, 0, 4)],
    metrics: ['切换前后速度差', '动量保留率', '状态转换延迟步+ms', '残留冲量时长', '空中爆发处理方式(拒绝/延迟/执行)'],
    failureCriteria: ['无来源速度跳变', '双通道叠加超速', '状态卡死', '残留污染'] },
  { id: 'T10', name: '帧率与物理步进', purpose: '30/60/120fps下一致性；A冲量存活分布',
    durationSteps: S(6), repeats: 3,
    setup: { charPos: { x: -10, y: 0.7, z: 0 }, targetFps: 60 },
    input: { segments: [seg(0, 6, 1, 0)],
      triggers: [{ step: S(3), kind: 'burst', burstDir: { x: 1, z: 0 }, burstSpeed: 8 }] },
    forces: [imp('fps-side', 1.5, 0, 1, 4)],
    metrics: ['实际渲染FPS均值/最低', '实际物理步频', '终点极差/方差', 'A冲量存活步数分布', '子步数N分布'],
    failureCriteria: ['低帧率穿透', '终点散布异常', '实际FPS偏差大使数据不可比(标注作废重跑)'] },
];
export const testById = (id: string): TestDef => {
  const t = TESTS.find(x => x.id === id);
  if (!t) throw new Error(`unknown test ${id}`);
  return t;
};

// Variants (R1): single source used by FixtureMain queue AND E2 tests.
export interface VariantDef { label: string; mutate?: (t: TestDef) => TestDef }
export function variantDefs(test: TestDef): VariantDef[] {
  const variants: VariantDef[] = [{ label: 'base' }];
  if (test.id === 'T3') {
    variants.push({ label: 'box-STATIC', mutate: t => ({ ...t,
      setup: { ...t.setup, box: { ...t.setup.box!, mode: 'STATIC' as const } } }) });
    variants.push({ label: 'box-mass2', mutate: t => ({ ...t,
      setup: { ...t.setup, box: { ...t.setup.box!, mass: 2 } } }) });
    variants.push({ label: 'box-mass10', mutate: t => ({ ...t,
      setup: { ...t.setup, box: { ...t.setup.box!, mass: 10 } } }) });
  }
  if (test.id === 'T4') variants.push({ label: 'wall45', mutate: t => ({ ...t,
    setup: { ...t.setup, wall: { ...t.setup.wall!, yawDeg: 45 } } }) });
  if (test.id === 'T5') variants.push({ label: 'burst12', mutate: t => ({ ...t,
    input: { ...t.input, triggers: t.input.triggers.map(tr =>
      tr.kind === 'burst' ? { ...tr, burstSpeed: 12 } : tr) } }) });
  if (test.id === 'T7') variants.push({ label: 'platformY-vertical', mutate: t => ({ ...t,
    setup: { ...t.setup, charPos: { x: 0, y: 1.2, z: 0 },
      platform: { axis: 'y' as const, distance: 2, vmax: 0.8, accel: 0.8, dwellSec: 1 } },
    forces: [impVy('vy-impulse-on-platform', 12, 3), contVy('vy-continuous', 12.5, 0.5, 6)],
    metrics: [...t.metrics, '角色vy', '平台高度/速度', '相对平台位移', '承载结果(UNVERIFIED)'] }) });
  if (test.id === 'T10') for (const fps of [30, 120])
    variants.push({ label: `fps${fps}`, mutate: t => ({ ...t,
      setup: { ...t.setup, targetFps: fps } }) });
  return variants;
}
