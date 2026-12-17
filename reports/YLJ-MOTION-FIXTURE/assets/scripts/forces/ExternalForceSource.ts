// ExternalForceSource: produces and records force EVENTS only.
// It holds no rigidbody reference and never writes velocity or calls
// applyImpulse/applyForce/setLinearVelocity (plan 01 unique-writer rule).
// The active MotionA/B/C is the sole motion owner that handles events.
import type { ForceEvent } from '../core/types';

export interface ForceEventRecord {
  event: ForceEvent; firedAtStep: number; firedAtRenderFrame: number;
  handledBy: string; velBefore: string; velAfter: string;
}

export class ExternalForceSource {
  private events: ForceEvent[];
  readonly records: ForceEventRecord[] = [];
  constructor(events: ForceEvent[]) {
    this.events = [...events].sort((a, b) => a.atStep - b.atStep);
  }
  // Events starting at this physicsStep (impulse + continuous start).
  dueAt(step: number): ForceEvent[] {
    return this.events.filter(e => e.atStep === step);
  }
  // Continuous events active during this step.
  activeAt(step: number): ForceEvent[] {
    return this.events.filter(e => e.kind === 'continuous'
      && step >= e.atStep && step < e.atStep + e.durationSteps);
  }
  record(r: ForceEventRecord): void { this.records.push(r); }
  all(): ForceEvent[] { return [...this.events]; }
}
