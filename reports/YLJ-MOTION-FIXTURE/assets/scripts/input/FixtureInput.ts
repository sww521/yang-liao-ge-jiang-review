// Scripted input sequences: identical for A/B/C. Time is physicsStep.
// A segment holds move/brace over [fromStep, toStep); signals fire once.
import { idleInput } from '../core/types';
import type { InputSignal, Vec2 } from '../core/types';

export interface InputSegment {
  fromStep: number; toStep: number; move: Vec2; brace?: boolean;
}
export interface InputTrigger {
  step: number; kind: 'jump' | 'burst';
  burstDir?: Vec2; burstSpeed?: number;
}
export interface InputSequence {
  segments: InputSegment[]; triggers: InputTrigger[];
}

export class FixtureInput {
  private seq: InputSequence;
  constructor(seq: InputSequence) { this.seq = seq; }
  sample(step: number): InputSignal {
    const s = idleInput();
    for (const seg of this.seq.segments) {
      if (step >= seg.fromStep && step < seg.toStep) {
        s.move = { x: seg.move.x, z: seg.move.z };
        s.brace = !!seg.brace;
      }
    }
    for (const t of this.seq.triggers) {
      if (t.step !== step) continue;
      if (t.kind === 'jump') s.jump = true;
      if (t.kind === 'burst') {
        s.burst = true;
        s.burstDir = t.burstDir ? { x: t.burstDir.x, z: t.burstDir.z } : { x: 1, z: 0 };
        s.burstSpeed = t.burstSpeed ?? 8;
      }
    }
    return s;
  }
  validate(): string[] {
    const errs: string[] = [];
    for (const seg of this.seq.segments) {
      if (seg.toStep <= seg.fromStep) errs.push(`segment ${seg.fromStep}-${seg.toStep} empty`);
      const m = Math.hypot(seg.move.x, seg.move.z);
      if (m > 1.0001) errs.push(`segment ${seg.fromStep} move magnitude ${m} > 1`);
    }
    const seen = new Set<string>();
    for (const t of this.seq.triggers) {
      const k = `${t.step}:${t.kind}`;
      if (seen.has(k)) errs.push(`duplicate trigger ${k}`);
      seen.add(k);
      if (t.kind === 'burst' && !(t.burstSpeed && t.burstSpeed > 0))
        errs.push(`burst at ${t.step} missing positive burstSpeed档位`);
    }
    return errs;
  }
}
