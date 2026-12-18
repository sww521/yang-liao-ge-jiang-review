// R2.1.6 Node E2 ONLY: minimal 'cc' mock so tests can import and execute
// the real ProbeMain.finishRun()/nextRun()/update() method bodies.
// This is a logic-wiring test double, NOT Creator/Bullet: no physics,
// no world-matrix sync, no lifecycle engine. Production syncEvidence
// stays null; mock sync evidence in tests is test-mock-only.
export class Vec3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  clone() { return new Vec3(this.x, this.y, this.z); }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  equals(o) { return !!o && this.x === o.x && this.y === o.y && this.z === o.z; }
}
export class Component { constructor() { this.node = null; } }
export class BoxCollider {
  constructor() { this.size = new Vec3(); this.center = new Vec3();
    this.enabled = true; this.friction = 0.5; this.restitution = 0;
    this._group = 0; this._mask = 0; this._handlers={}; }
  setGroup(g) { this._group = g; } setMask(m) { this._mask = m; }
  getGroup() { return this._group; } getMask() { return this._mask; }
  on(ev,fn){(this._handlers[ev]??=[]).push(fn);} emit(ev){for(const f of this._handlers[ev]??[])f();}
}
export class RigidBody {
  constructor() { this.type = 0; this.mass = 0; this.linearDamping = 0;
    this.angularDamping = 0; this.angularFactor = new Vec3();
    this.linearFactor = new Vec3(1, 1, 1); this.useGravity = true;
    this.enabled = true; this.allowSleep = true; this._vel = new Vec3(); }
  getLinearVelocity(v) { v.x = this._vel.x; v.y = this._vel.y; v.z = this._vel.z; }
  getAngularVelocity(v) { v.x = 0; v.y = 0; v.z = 0; }
  setLinearVelocity(v) { this._vel = new Vec3(v.x, v.y, v.z); }
  applyImpulse() {}
}
export class Node {
  constructor(name = '') {
    this.name = name; this.children = []; this.parent = null;
    this.active = true; this.destroyed = false; this.isValid = true;
    this.position = new Vec3(); this.worldPosition = new Vec3();
    this.rotation = { x: 0, y: 0, z: 0, w: 1 };
    this.scale = new Vec3(1, 1, 1); this.worldScale = new Vec3(1, 1, 1);
    this.eulerAngles = new Vec3(); this._components = new Map();
  }
  get activeInHierarchy() {
    return this.active && (!this.parent || this.parent.activeInHierarchy);
  }
  setPosition(x, y, z) { this.position.set(x, y, z);
    this.worldPosition.set(x, y, z); }
  setRotationFromEuler(x, y, z) { this.eulerAngles.set(x, y, z); }
  setScale(x, y, z) { this.scale.set(x, y, z); this.worldScale.set(x, y, z); }
  addComponent(cls) { const c = new cls(); c.node = this;
    this._components.set(cls, c); return c; }
  getComponent(cls) { return this._components.get(cls) ?? null; }
  addChild(child) { child.parent = this; this.children.push(child); }
  on() {}
  destroy() { this.destroyed = true; this.isValid = false;
    this.active = false; return true; }
}
export const PhysicsSystem = { instance: {
  autoSimulation: false, fixedTimeStep: 1 / 60, maxSubSteps: 1,
  gravity: new Vec3(0, -10, 0), physicsEngine: 'cc-mock-test-only',
  step() {}, syncSceneToPhysics() {}, emitEvents() {}, on() {}, off() {},
} };
export const ERigidBodyType = { DYNAMIC: 1, STATIC: 2, KINEMATIC: 4 };
export const _decorator = { ccclass: () => target => target,
  property: () => () => {} };
export const input = { on() {}, off() {} };
export const Input = { EventType: { KEY_DOWN: 'key-down' } };
export class EventKeyboard { constructor(keyCode = 0) { this.keyCode = keyCode; } }
export const KeyCode = { DIGIT_0: 48, DIGIT_1: 49, DIGIT_2: 50,
  DIGIT_3: 51, DIGIT_4: 52, ENTER: 13, KEY_X: 88, KEY_B: 66, KEY_M: 77, KEY_S: 83, KEY_C: 67, KEY_V: 86 };
// Real 3.8 constant VALUES (director_before_physics/director_after_physics)
// so tests prove ProbeMain subscribed the official constants. Registry is
// a test double only; emitting here is NOT Creator/Bullet evidence.
export const Director = { EVENT_BEFORE_PHYSICS: 'director_before_physics',
  EVENT_AFTER_PHYSICS: 'director_after_physics' };
export const director = { _handlers: new Map(),
  on(ev, fn, target) { if (!this._handlers.has(ev)) this._handlers.set(ev, []);
    this._handlers.get(ev).push({ fn, target }); },
  off(ev, fn, target) { const a = this._handlers.get(ev) ?? [];
    const b = a.filter(h => !(h.fn === fn && h.target === target));
    if (b.length) this._handlers.set(ev, b); else this._handlers.delete(ev); },
  emit(ev) { for (const h of [...(this._handlers.get(ev) ?? [])])
    h.fn.call(h.target); } };
export const sys = { localStorage: { setItem() {}, getItem() { return null; } } };
