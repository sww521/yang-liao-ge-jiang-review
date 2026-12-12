// Core feel sandbox logic. Cocos-independent and testable with TypeScript/Node.
export interface Vec { x: number; z: number }
export const CFG = {
  pullMax: 260, deadZone: 24, holdMs: 350, topCooldownMs: 650,
  topImpulse: 6, burstImpulse: 16, burstMs: 600, friction: 2.2,
  maxSpeed: 18, qiMax: 100, fieldQiCap: 40,
};
export type Gesture = 'none' | 'pull' | 'top' | 'hold';

export class GestureJudge {
  private start = 0;
  private locked: Gesture = 'none';
  private lastMoveAt = 0;
  private lastDistance = 0;
  down(now: number) { this.start = now; this.locked = 'none'; }
  move(distance: number, now = Date.now()) {
    if (Math.abs(distance - this.lastDistance) > 2) { this.lastMoveAt = now; this.lastDistance = distance; }
    if (this.locked === 'none' && distance > CFG.deadZone) this.locked = 'pull';
    return this.locked;
  }
  tick(now: number) {
    if (this.locked === 'none' && now - this.start >= CFG.holdMs) this.locked = 'hold';
    // 单手：拉出方向后停住不动满holdMs，转入犟住并保留方向意图
    if (this.locked === 'pull' && now - this.lastMoveAt >= CFG.holdMs) this.locked = 'hold';
    return this.locked;
  }
  up(): Gesture { return this.locked === 'none' ? 'top' : this.locked; }
  cancel() { this.locked = 'none'; }
}

export class Qi {
  value = 0;
  private fieldGain = new Map<string, number>();
  private targetGain = new Map<string, number>();
  add(amount: number) { this.value = Math.min(CFG.qiMax, this.value + Math.max(0, amount)); }
  resist(field: string, active: boolean, dt: number, gainScale = 1) {
    if (!active || dt <= 0 || gainScale < 0.05) return 0;
    const used = this.fieldGain.get(field) ?? 0;
    const gain = Math.min(12 * dt * Math.min(1, gainScale), Math.max(0, CFG.fieldQiCap - used));
    if (gain <= 0) return 0;
    this.fieldGain.set(field, used + gain);
    this.add(gain);
    return gain;
  }
  topHit(target: string) {
    const used = this.targetGain.get(target) ?? 0;
    const gain = Math.max(0, 8 - used * 0.5);
    this.targetGain.set(target, used + 1);
    this.add(gain);
    return gain;
  }
  spendFull() {
    if (this.value < CFG.qiMax) return false;
    this.value = 0;
    return true;
  }
}

export class Sheep {
  pos: Vec = { x: 0, z: 0 };
  vel: Vec = { x: 0, z: 0 };
  y = 0;
  qi = new Qi();
  burstUntil = 0;
  lastTop = -1e9;
  pull(dir: Vec, power: number) {
    const p = Math.max(0, Math.min(1, power));
    this.vel.x += dir.x * p * 14;
    this.vel.z += dir.z * p * 14;
  }
  top(dir: Vec, now: number) {
    if (now - this.lastTop < CFG.topCooldownMs) return false;
    this.lastTop = now;
    this.vel.x += dir.x * CFG.topImpulse;
    this.vel.z += dir.z * CFG.topImpulse;
    return true;
  }
  burst(dir: Vec, now: number) {
    if (!this.qi.spendFull()) return false;
    this.vel.x = dir.x * CFG.burstImpulse;
    this.vel.z = dir.z * CFG.burstImpulse;
    this.burstUntil = now + CFG.burstMs;
    return true;
  }
  // Applies acceleration/friction only. Position is integrated exactly once by collideStep.
  step(dt: number, force: Vec = { x: 0, z: 0 }, resisting = false) {
    const forceScale = resisting ? 0.2 : 1;
    this.vel.x += force.x * forceScale * dt;
    this.vel.z += force.z * forceScale * dt;
    const friction = Math.exp(-CFG.friction * dt);
    this.vel.x *= friction;
    this.vel.z *= friction;
    const speed = Math.hypot(this.vel.x, this.vel.z);
    if (speed > CFG.maxSpeed) {
      this.vel.x *= CFG.maxSpeed / speed;
      this.vel.z *= CFG.maxSpeed / speed;
    }
    this.pos.x = Math.max(-30, Math.min(30, this.pos.x));
    this.pos.z = Math.max(-20, Math.min(20, this.pos.z));
  }
  heightAt(x: number, _z: number) { return x > 10 && x < 20 ? (x - 10) * 0.3 : 0; }
}

export function resistEffective(inputDir: Vec, force: Vec) {
  const forceLength = Math.hypot(force.x, force.z);
  const inputLength = Math.hypot(inputDir.x, inputDir.z);
  if (forceLength === 0 || inputLength === 0) return false;
  return (inputDir.x * force.x + inputDir.z * force.z) / (inputLength * forceLength) < -0.5;
}

export class TouchTracker {
  touches = new Map<number, { x: number; y: number; sx: number; sy: number; side: 'left' | 'right' }>();
  down(id: number, x: number, y: number, midX: number) {
    this.touches.set(id, { x, y, sx: x, sy: y, side: x < midX ? 'left' : 'right' });
  }
  move(id: number, x: number, y: number) {
    const touch = this.touches.get(id);
    if (touch) { touch.x = x; touch.y = y; }
  }
  up(id: number) { const touch = this.touches.get(id); this.touches.delete(id); return touch; }
  cancel(id: number) { this.touches.delete(id); }
}

export function collideStep(
  sheep: Sheep, dt: number,
  boxes: { x: number; z: number; hx: number; hz: number; name: string }[],
) {
  if (dt <= 0) return;
  const steps = Math.max(1, Math.ceil(Math.hypot(sheep.vel.x, sheep.vel.z) * dt / 0.3));
  for (let i = 0; i < steps; i++) {
    // Re-read velocity after each collision response; never keep integrating stale velocity.
    sheep.pos.x += sheep.vel.x * dt / steps;
    sheep.pos.z += sheep.vel.z * dt / steps;
    for (const box of boxes) {
      const dx = sheep.pos.x - box.x;
      const dz = sheep.pos.z - box.z;
      const px = box.hx + 0.7 - Math.abs(dx);
      const pz = box.hz + 0.7 - Math.abs(dz);
      if (px > 0 && pz > 0) {
        if (px < pz) {
          sheep.pos.x = box.x + Math.sign(dx || 1) * (box.hx + 0.7);
          if (Math.sign(sheep.vel.x) !== Math.sign(dx)) sheep.vel.x = 0;
        } else {
          sheep.pos.z = box.z + Math.sign(dz || 1) * (box.hz + 0.7);
          if (Math.sign(sheep.vel.z) !== Math.sign(dz)) sheep.vel.z = 0;
        }
      }
    }
  }
}

export function contactTop(
  sheep: Sheep, direction: Vec,
  boxes: { x: number; z: number; hx: number; hz: number; name: string }[],
) {
  for (const box of boxes) {
    const dx = box.x - sheep.pos.x;
    const dz = box.z - sheep.pos.z;
    const touching = Math.abs(dx) < box.hx + 0.75 && Math.abs(dz) < box.hz + 0.75;
    if (touching && dx * direction.x + dz * direction.z > 0) return box;
  }
  return null;
}

/** Tracks contact edges so one continuous overlap settles once, not once per frame. */
export class ContactSettler {
  private active = new Set<string>();
  trySettle(name: string, touching: boolean) {
    if (!touching) { this.active.delete(name); return false; }
    if (this.active.has(name)) return false;
    this.active.add(name);
    return true;
  }
  release(name: string) { this.active.delete(name); }
}

/** One authoritative input state for Sandbox. No parallel mode/burst-mode copies. */
export class InputController {
  readonly sheep = new Sheep();
  readonly tracker = new TouchTracker();
  mode: 'single' | 'dual' = 'single';
  burstMode: 'A' | 'B' = 'A';
  readonly settler = new ContactSettler();
  holding = false;
  armed = false;
  private singleId: number | null = null;
  private singleStart = { x: 0, y: 0 };
  private singleCur = { x: 0, y: 0 };
  private singleDownAt = 0;
  private singleJudge = new GestureJudge();
  private leftId: number | null = null;
  private leftStart = { x: 0, y: 0 };
  private leftCur = { x: 0, y: 0 };
  private leftJudge = new GestureJudge();
  private rightId: number | null = null;
  private rightStart = { x: 0, y: 0 };
  private rightCur = { x: 0, y: 0 };
  private rightDownAt = 0;
  private lastDirection: Vec = { x: 1, z: 0 };
  private hasDirectionIntent = false;
  private resistanceDirection: Vec = { x: 1, z: 0 }; // owned only by holding touch (single/right)
  private currentResistanceField: string | null = null;
  private fieldEntries = new Map<string, number>();
  private readonly midX = 640;

  private vector(start: { x: number; y: number }, cur: { x: number; y: number }) {
    const dx = cur.x - start.x;
    const dy = cur.y - start.y;
    const distance = Math.hypot(dx, dy);
    const direction = distance > 0.001 ? { x: dx / distance, z: -dy / distance } : this.lastDirection;
    return { direction, distance };
  }
  private rememberDirection(direction: Vec) {
    if (Math.hypot(direction.x, direction.z) > 0.001) {
      this.lastDirection = direction;
      this.resistanceDirection = direction;
      this.hasDirectionIntent = true;
    }
  }
  get actionDirection(): Vec { return { ...this.lastDirection }; }
  setMode(m:'single'|'dual'){ if(this.mode===m)return; this.mode=m; this.singleId=this.leftId=this.rightId=null; this.holding=false; this.armed=false; this.hasDirectionIntent=false; this.tracker.touches.clear(); this.currentResistanceField=null; this.singleJudge.cancel(); this.leftJudge.cancel(); }

  down(id: number, x: number, y: number, now: number, midX = this.midX) {
    this.tracker.down(id, x, y, midX);
    if (this.mode === 'single') {
      if (this.singleId !== null) return;
      this.singleId = id;
      this.singleStart = this.singleCur = { x, y };
      this.singleDownAt = now;
      this.singleJudge.down(now);
      this.holding = false; this.hasDirectionIntent = false;
      return;
    }
    const side = x < midX ? 'left' : 'right';
    if (side === 'left' && this.leftId === null) {
      this.leftId = id;
      this.leftStart = this.leftCur = { x, y };
      this.leftJudge.down(now);
    } else if (side === 'right' && this.rightId === null) {
      this.rightId = id;
      this.rightStart = this.rightCur = { x, y };
      this.rightDownAt = now;
      this.holding = false; this.hasDirectionIntent = false;
    }
  }

  move(id: number, x: number, y: number) {
    this.tracker.move(id, x, y);
    if (this.mode === 'single' && id === this.singleId) {
      this.singleCur = { x, y };
      const v = this.vector(this.singleStart, this.singleCur);
      this.singleJudge.move(v.distance);
      if (v.distance > CFG.deadZone) this.rememberDirection(v.direction);
      this.armed = this.burstMode === 'A' && this.sheep.qi.value >= CFG.qiMax && v.distance > CFG.pullMax;
      if (v.distance <= CFG.pullMax) this.armed = false;
      return;
    }
    if (this.mode === 'dual' && id === this.leftId) {
      this.leftCur = { x, y };
      const v = this.vector(this.leftStart, this.leftCur);
      this.leftJudge.move(v.distance);
      if (v.distance > CFG.deadZone) this.lastDirection = v.direction; // left pull does not grant resistance intent
      this.armed = this.burstMode === 'A' && this.sheep.qi.value >= CFG.qiMax && v.distance > CFG.pullMax;
      if (v.distance <= CFG.pullMax) this.armed = false;
      return;
    }
    if (this.mode === 'dual' && id === this.rightId) {
      this.rightCur = { x, y };
      const v = this.vector(this.rightStart, this.rightCur);
      if (v.distance > CFG.deadZone) this.rememberDirection(v.direction);
    }
  }

  up(id: number, now: number) {
    this.tracker.up(id);
    if (this.mode === 'single' && id === this.singleId) {
      const gesture = this.singleJudge.up();
      const v = this.vector(this.singleStart, this.singleCur);
      this.rememberDirection(v.direction);
      if (gesture === 'pull') {
        if (this.armed) this.burst(v.direction);
        else this.sheep.pull(v.direction, Math.min(1, v.distance / CFG.pullMax));
      } else if (gesture === 'top') this.sheep.top(v.direction, now);
      this.singleId = null;
      this.holding = false; this.hasDirectionIntent = false;
      this.armed = false;
      return;
    }
    if (this.mode === 'dual' && id === this.leftId) {
      const gesture = this.leftJudge.up();
      const v = this.vector(this.leftStart, this.leftCur);
      this.lastDirection = v.direction; // left up must not grant resistance intent
      if (gesture === 'pull') {
        if (this.armed) this.burst(v.direction);
        else this.sheep.pull(v.direction, Math.min(1, v.distance / CFG.pullMax));
      }
      this.leftId = null;
      this.armed = false;
      return;
    }
    if (this.mode === 'dual' && id === this.rightId) {
      const v = this.vector(this.rightStart, this.rightCur);
      if (!this.holding) {
        this.rememberDirection(v.direction);
        this.sheep.top(v.direction, now);
      }
      this.rightId = null;
      this.holding = false; this.hasDirectionIntent = false;
    }
  }

  cancel(id: number) {
    this.tracker.cancel(id);
    if (id === this.singleId) {
      this.singleId = null; this.singleJudge.cancel(); this.holding = false; this.hasDirectionIntent = false; this.armed = false;
    }
    if (id === this.leftId) {
      this.leftId = null; this.leftJudge.cancel(); this.armed = false;
    }
    if (id === this.rightId) { this.rightId = null; this.holding = false; this.hasDirectionIntent = false; }
  }

  tick(now: number) {
    if (this.mode === 'single' && this.singleId !== null) {
      this.holding = this.singleJudge.tick(now) === 'hold';
    } else if (this.mode === 'dual' && this.rightId !== null) {
      this.holding = now - this.rightDownAt >= CFG.holdMs;
    } else this.holding = false;
  }

  isResisting(force: Vec) {
    return this.holding && this.hasDirectionIntent && resistEffective(this.resistanceDirection, force);
  }
  resistTick(field: string | null, force: Vec, dt: number) {
    if (field === null || Math.hypot(force.x, force.z) === 0) {
      this.currentResistanceField = null;
      return 0;
    }
    if (this.currentResistanceField !== field) {
      const entries = (this.fieldEntries.get(field) ?? 0) + 1;
      this.fieldEntries.set(field, entries);
      this.currentResistanceField = field;
    }
    if (!this.isResisting(force)) return 0;
    const entries = this.fieldEntries.get(field) ?? 1;
    const gainScale = Math.pow(0.5, entries - 1);
    return this.sheep.qi.resist(field, true, dt, gainScale);
  }
  pressBurstButton() {
    const speed = Math.hypot(this.sheep.vel.x, this.sheep.vel.z);
    const direction = speed > 0.1
      ? { x: this.sheep.vel.x / speed, z: this.sheep.vel.z / speed }
      : this.lastDirection;
    return this.burst(direction);
  }
  burst(direction: Vec) { return this.sheep.burst(direction, Date.now()); }
  topContact(name: string, touching: boolean) {
    if (!this.settler.trySettle(name, touching)) return 0;
    return this.sheep.qi.topHit(name);
  }
}
