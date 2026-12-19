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

// ---- First-layer (L1) pre-registered matrix, 2026-12-19; per-cell split
// 2026-12-19 (matrix fix): one row per cellId, no merged semantics.
// Architecture-agnostic definitions only: A/B cells, no C-prime fields,
// no C-prime implementation. Primary metric per module is pre-registered
// (validation matrix sec.5); auxMetrics are observation-only and never
// decide PASS/FAIL. Threshold classes: jia = hard line frozen now;
// yi = calibration value frozen after L1 acceptance; bing = distribution
// value frozen after pre-experiment, before formal comparison. No yi/bing
// numeric value is invented here. Validation cells use expectation
// 'validate' (tool/evidence capability), never disguised as motion cells;
// P1 still / P7 move keep their real motion expectation.
export interface L1MatrixRow {
  cellId: string; module: string;
  kind: 'compare' | 'validation' | 'calibration';
  expectation: 'move' | 'still' | 'reject' | 'decay' | 'validate' | 'calibrate';
  archs: string; repeats: number;
  primaryMetric: string; auxMetrics: string[];
  thresholdClass: 'jia' | 'yi' | 'bing';
  note: string;
}
export const L1_MATRIX: L1MatrixRow[] = [
  { cellId: 'L1-M1-001', module: 'M1', kind: 'compare', expectation: 'move',
    archs: 'A/B', repeats: 3, primaryMetric: '急停距离', auxMetrics: ['尾速', '到达步数', '反向过冲'],
    thresholdClass: 'bing', note: '无墙无箱；满幅格同口径，模拟量格只记录；尾速仅辅助观察' },
  { cellId: 'L1-M2-001', module: 'M2', kind: 'compare', expectation: 'move',
    archs: 'A/B', repeats: 3, primaryMetric: '落地步水平速度跳变', auxMetrics: ['vy曲线', 'grounded边沿'],
    thresholdClass: 'bing', note: 'vy写入权差异为混杂变量，报告须注明' },
  { cellId: 'L1-M3-001', module: 'M3', kind: 'compare', expectation: 'move',
    archs: 'A/B', repeats: 3, primaryMetric: '穿墙事件=0（步末穿透+segmentCrossesWall）',
    auxMetrics: ['箱位移', '贴墙抖动'], thresholdClass: 'jia',
    note: '步内穿透再弹回测不到，UNVERIFIED' },
  { cellId: 'L1-M4-001', module: 'M4', kind: 'compare', expectation: 'decay',
    archs: 'A/B', repeats: 3, primaryMetric: '注销后残留注入=0', auxMetrics: ['存活比例', '恢复步数'],
    thresholdClass: 'jia', note: '存活/恢复走丙类两层' },
  { cellId: 'L1-M5-001', module: 'M5', kind: 'compare', expectation: 'move',
    archs: 'A/B', repeats: 3, primaryMetric: '地面Burst单次触发且结束无残余叠加',
    auxMetrics: ['衰减曲线', '结束步速度连续性'], thresholdClass: 'bing',
    note: '地面单次触发为预期运动格，与空中拒绝格独立判定' },
  { cellId: 'L1-M5-002', module: 'M5', kind: 'compare', expectation: 'reject',
    archs: 'A/B', repeats: 3, primaryMetric: '空中Burst拒绝（FL-02）',
    auxMetrics: ['空中峰值速度阶跃'], thresholdClass: 'jia',
    note: '空中门控拒绝格，与地面触发格独立判定' },
  { cellId: 'L1-M6-001', module: 'M6', kind: 'compare', expectation: 'still',
    archs: 'A/B', repeats: 3, primaryMetric: '松开后恢复步数', auxMetrics: ['位移抑制量', '峰值位移'],
    thresholdClass: 'bing', note: 'A无Brace只作参照不判FAIL；650ms仅候选未冻结' },
  { cellId: 'L1-M7-001', module: 'M7', kind: 'compare', expectation: 'move',
    archs: 'A/B', repeats: 3, primaryMetric: '离地边沿步误差',
    auxMetrics: ['相对漂移', '相对平台位移', 'vy突变延迟'], thresholdClass: 'bing',
    note: '平台承载边缘格；相对漂移仅辅助观察，1.0m历史值保留为辅助参考（2026-12-19用户批准变更，不再单独判FAIL）；正式M7证据层仍UNVERIFIED' },
  { cellId: 'L1-M7-002', module: 'M7', kind: 'compare', expectation: 'move',
    archs: 'A/B', repeats: 3, primaryMetric: '离地边沿步误差',
    auxMetrics: ['相对漂移', '离台后速度连续性'], thresholdClass: 'bing',
    note: '承载中跳跃离台格：解除支撑不叠加，独立判定' },
  { cellId: 'L1-M7-003', module: 'M7', kind: 'compare', expectation: 'move',
    archs: 'A/B', repeats: 3, primaryMetric: '离地边沿步误差',
    auxMetrics: ['相对漂移', '三阶段支撑状态'], thresholdClass: 'bing',
    note: '支撑距离三阶段格：空中接近/落地承载/起跳，独立判定' },
  { cellId: 'L1-M8-001', module: 'M8', kind: 'compare', expectation: 'move',
    archs: 'A/B', repeats: 3, primaryMetric: '30/60/120判定一致性',
    auxMetrics: ['位移极差', '采样步号散布'], thresholdClass: 'bing',
    note: '位移极差只报告散布' },
  { cellId: 'L1-P1-001', module: 'P1', kind: 'validation', expectation: 'still',
    archs: 'A/B', repeats: 3, primaryMetric: '静止基线位移≈0且步进完整',
    auxMetrics: ['步号连续性'], thresholdClass: 'jia', note: '基础物理步进/静止基线，无输入无墙无箱' },
  { cellId: 'L1-P2-001', module: 'P2', kind: 'validation', expectation: 'validate',
    archs: 'A/B', repeats: 3, primaryMetric: 'FrameMap零/单/多子步归属完整',
    auxMetrics: ['renderFrame/physicsStep对应'], thresholdClass: 'jia',
    note: '时间线验证格，只验采样归属不判运动胜负' },
  { cellId: 'L1-P3-001', module: 'P3', kind: 'validation', expectation: 'validate',
    archs: 'A', repeats: 3, primaryMetric: 'S1读回与写入一致性',
    auxMetrics: ['读回来源标记'], thresholdClass: 'jia',
    note: 'S1读回验证格；读回不成立降级write-target标UNVERIFIED' },
  { cellId: 'L1-P4-001', module: 'P4', kind: 'validation', expectation: 'validate',
    archs: 'B', repeats: 3, primaryMetric: '力驱动采样字段完整（合力/dt/质量来源）',
    auxMetrics: ['理论Δv', '未分离合残差'], thresholdClass: 'jia',
    note: '力驱动采样验证格；理论量与残差分开命名不冒充冲量' },
  { cellId: 'L1-P5-001', module: 'P5', kind: 'validation', expectation: 'validate',
    archs: 'A/B', repeats: 3, primaryMetric: '已知撞墙回调步归属双证据',
    auxMetrics: ['eventSeq', '法向速度变化'], thresholdClass: 'jia',
    note: '回调归属验证格；单证据不足标UNVERIFIED' },
  { cellId: 'L1-P6-001', module: 'P6', kind: 'validation', expectation: 'validate',
    archs: 'B', repeats: 3, primaryMetric: 'Recorder三组轨迹一致性（预登记容差0.001）',
    auxMetrics: ['full/light/off完成记录'], thresholdClass: 'jia',
    note: 'Recorder对照验证格；不能区分影响标UNVERIFIED' },
  { cellId: 'L1-P7-001', module: 'P7', kind: 'validation', expectation: 'move',
    archs: 'A/B', repeats: 3, primaryMetric: '基础运动位移恢复',
    auxMetrics: ['终点位置'], thresholdClass: 'jia', note: '基础运动格M1同口径，无墙无箱' },
  { cellId: 'L1-P8-001', module: 'P8', kind: 'validation', expectation: 'validate',
    archs: 'A/B', repeats: 3, primaryMetric: '174复验sync单变量对照（syncON恢复/syncOFF负对照）',
    auxMetrics: ['每条件轮次完整性'], thresholdClass: 'jia',
    note: '174受控排查格；sync位置预登记，每条件>=3轮，不外推M3/M7' },
  { cellId: 'L1-P9-001', module: 'P9', kind: 'calibration', expectation: 'calibrate',
    archs: 'B', repeats: 3, primaryMetric: '乙类采集能力（摩擦/质量读回工具）',
    auxMetrics: ['读回成功率'], thresholdClass: 'yi',
    note: '标定格只验采集工具，乙类数值验收后标定冻结' },
];
