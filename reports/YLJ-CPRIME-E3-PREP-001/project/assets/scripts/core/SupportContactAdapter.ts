// SupportContactAdapter — 真实接触身份/平台注册/contactId 生命周期/SupportSnapshot
// （YLJ-CPRIME-M5M6-IMPLEMENT-001，规格报告102 BATCH-005~008；FIX-002 问题2/3/4；FIX-003 问题1）
// 平台组合身份 sceneId+sceneVersion+platformId；每 collider 独立 idSource，
// 只许 collider.uuid/node.uuid，node.name 禁作最终身份；几何候选禁冒充真实接触；
// 多平台歧义 ambiguous-support → supportValid=false、supportVel=(0,0)。
// 时序（FIX-002 问题2）：接触回调发生在物理求解中（callbackStep），pre-step 快照
// 读取此前（callbackStep < supportPhysicsStep）最近一次有效接触状态；Enter 前一物理步
// 下一 pre-step 可读，连续多步无新回调但未 Exit 仍有效（不误判 stale），Exit 后
// 下一 pre-step 清零。callbackStep 与 supportPhysicsStep 分离记录。
import type { Vec2 } from './MotionCPrime.ts';
import { checkGenerationIdentity, type GenerationIdentity } from './CallbackIdentityGate.ts';

export interface Vec3 { x: number; y: number; z: number }
export type IdSource = 'collider.uuid' | 'node.uuid';
export interface PlatformRegistry {
  sceneId: string; sceneVersion: string; registryVersion: string;
  platforms: { platformId: string; colliders: { colliderId: string; idSource: IdSource }[] }[];
}
export interface CoContact {
  contactId: string; colliderId: string; platformId: string; idSource: IdSource;
  contactNormal: Vec3 | null; contactPoint: Vec3 | null;
}
export interface SupportSnapshot {
  runId: string; epochId: string; configVersion: string; identitySchemaVersion: number;
  sceneId: string; sceneVersion: string; registryVersion: string;
  platformId: string | null; colliderId: string | null; idSource: IdSource | null;
  contactId: string | null; contactState: 'enter' | 'stay' | 'exit' | 'none';
  contactStartStep: number | null; physicsStep: number; supportPhysicsStep: number;
  contactNormal: Vec3 | null; contactPoint: Vec3 | null;
  platformVel: Vec2; supportVel: Vec2;
  supportValid: boolean; reason: string;
  coContactIds: string[]; coContacts: CoContact[];
  lastContactEventStep: number | null; lastContactEventKind: 'enter' | 'stay' | 'exit' | 'anomaly' | null;
}
export interface ContactEventRecord {
  seq: number; type: 'enter' | 'stay' | 'exit' | 'anomaly'; physicsStep: number; callbackStep: number;
  colliderId: string; idSource: string | null; platformId: string | null;
  contactId: string | null; normal: Vec3 | null; contactPoint: Vec3 | null; platformVel: Vec2 | null; reason: string;
  sceneId: string | null; sceneVersion: string | null; registryVersion: string | null; identitySchemaVersion: number;
  runId: string; epochId: string; configVersion: string;
}
interface ContactHistoryEntry {
  step: number; kind: 'enter' | 'stay' | 'exit';
  normal: Vec3 | null; contactPoint: Vec3 | null; platformVel: Vec2 | null;
}
interface ActiveContact {
  contactId: string; platformId: string; colliderId: string; idSource: IdSource;
  startStep: number; history: ContactHistoryEntry[];
}
export const IDENTITY_SCHEMA_VERSION = 1;
const finite2 = (v?: Vec2 | null): v is Vec2 => !!v && Number.isFinite(v.x) && Number.isFinite(v.y);
const finite3 = (v?: Vec3 | null): v is Vec3 => !!v && Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z);
const clone3 = (v?: Vec3 | null): Vec3 | null => finite3(v) ? { ...v } : null;
const clone2 = (v?: Vec2 | null): Vec2 | null => finite2(v) ? { ...v } : null;

export class SupportContactAdapter {
  readonly registry: PlatformRegistry;
  readonly runId: string; readonly epochId: string; readonly configVersion: string;
  events: ContactEventRecord[] = [];
  // 四标志位证据（报告135/REVISE-001 问题二）：colliderMapQueries 在真实
  // colliderMap.get 点递增；platformIdMappings 在 colliderMap 命中、platformId
  // 真正用于接触归属点递增。身份拒绝路径两者均不触碰。
  readonly diagnostics = { colliderMapQueries: 0, platformIdMappings: 0, accepted: 0, rejected: 0 };
  private activeFlag = true;
  get active() { return this.activeFlag; }
  // 卸载失效：清 active/allContacts/closed，迟到事件入口拒绝（报告134 §1.7）。
  deactivate() { this.activeFlag = false; this.activeContacts.clear();
    this.allContacts = []; this.closed.clear(); }
  // 状态快照（报告135 不污染证据）：support* 为 step 步 pre-step 语义 snapshotFor(step)。
  stateSnapshot(step: number) { const snap = this.snapshotFor(step);
    const activeList: { contactId: string; colliderId: string; platformId: string }[] = [];
    this.activeContacts.forEach(c => activeList.push({ contactId: c.contactId,
      colliderId: c.colliderId, platformId: c.platformId }));
    return { active: activeList,
      allContacts: this.allContacts.map(c => ({ contactId: c.contactId,
        colliderId: c.colliderId, platformId: c.platformId })),
      supportValid: snap.supportValid, supportVel: { ...snap.supportVel },
      platformId: snap.platformId, registryVersion: this.registry.registryVersion,
      physicsStep: step }; }
  private seq = 0; private contactCounter = 0;
  private activeContacts = new Map<string, ActiveContact>(); // colliderId -> 当前生命周期
  private allContacts: ActiveContact[] = []; // 含已关闭，供 pre-step as-of 读取
  private closed = new Set<string>();
  private colliderMap = new Map<string, { platformId: string; idSource: IdSource }>();
  constructor(registry: PlatformRegistry, ids: { runId: string; epochId: string; configVersion: string }) {
    if (!registry?.sceneId || !registry.sceneVersion || !registry.registryVersion || !Array.isArray(registry.platforms))
      throw new Error('registry-identity-incomplete');
    const platformIds = new Set<string>();
    for (const p of registry.platforms) {
      if (!p.platformId || platformIds.has(p.platformId)) throw new Error('platformId-duplicate-or-missing:' + p.platformId);
      platformIds.add(p.platformId);
      for (const c of p.colliders ?? []) {
        if (!c.colliderId) throw new Error('colliderId-missing');
        if (c.idSource !== 'collider.uuid' && c.idSource !== 'node.uuid')
          throw new Error('idSource-not-allowed:' + c.idSource);
        if (this.colliderMap.has(c.colliderId)) throw new Error('colliderId-maps-multiple-platforms:' + c.colliderId);
        this.colliderMap.set(c.colliderId, { platformId: p.platformId, idSource: c.idSource });
      }
    }
    this.registry = JSON.parse(JSON.stringify(registry));
    this.runId = ids.runId; this.epochId = ids.epochId; this.configVersion = ids.configVersion;
  }
  private record(type: ContactEventRecord['type'], step: number, colliderId: string,
    idSource: string | null, platformId: string | null, contactId: string | null,
    normal: Vec3 | null, contactPoint: Vec3 | null, platformVel: Vec2 | null, reason: string,
    identity?: Partial<GenerationIdentity> | null): void {
    // 记录回调原始身份，禁止用当前 registry 盖章（报告134 §1.6/§1.10）。
    this.events.push({ seq: ++this.seq, type, physicsStep: step, callbackStep: step, colliderId, idSource, platformId,
      contactId, normal: clone3(normal), contactPoint: clone3(contactPoint), platformVel: clone2(platformVel),
      reason, sceneId: identity?.sceneId ?? null, sceneVersion: identity?.sceneVersion ?? null,
      registryVersion: identity?.registryVersion ?? null, identitySchemaVersion: IDENTITY_SCHEMA_VERSION,
      runId: this.runId, epochId: this.epochId, configVersion: this.configVersion });
  }
  contactEvent(e: { type: 'enter' | 'stay' | 'exit'; colliderId: string; idSource?: string;
    physicsStep: number; normal?: Vec3 | null; contactPoint?: Vec3 | null; platformVel?: Vec2 | null;
    sceneId: string; sceneVersion: string; registryVersion: string }):
    { ok: boolean; reason: string; contactId: string | null; platformId: string | null } {
    const step = e.physicsStep;
    const identity = { sceneId: e.sceneId, sceneVersion: e.sceneVersion,
      registryVersion: e.registryVersion };
    // 接收端顺序（报告134 §1.8/§1.10）：active→身份完整→完全匹配→才查 colliderMap。
    // 身份拒绝不产生 platformId 映射、不改 active/allContacts/support*。
    const anomaly = (reason: string, contactId: string | null = null,
      platformId: string | null = null) => {
      this.diagnostics.rejected++;
      this.record('anomaly', step, e.colliderId, e.idSource ?? null, platformId,
        contactId, e.normal ?? null, e.contactPoint ?? null, e.platformVel ?? null, reason, identity);
      return { ok: false, reason, contactId, platformId };
    };
    if (!this.activeFlag) return anomaly('adapter-inactive');
    const chk = checkGenerationIdentity(identity, this.registry);
    if (!chk.ok) return anomaly(chk.reason);
    if (!Number.isInteger(step)) return anomaly('step-not-integer');
    this.diagnostics.colliderMapQueries++;
    const reg = this.colliderMap.get(e.colliderId);
    if (!reg) return anomaly('collider-not-registered');
    this.diagnostics.platformIdMappings++; // 真实映射成功点（REVISE-001 问题二）
    if (e.idSource !== undefined && e.idSource !== reg.idSource) return anomaly('idSource-mismatch', null, reg.platformId);
    const cur = this.activeContacts.get(e.colliderId);
    if (e.type === 'enter') {
      if (cur) return anomaly('duplicate-enter', cur.contactId, reg.platformId);
      const contactId = `${this.runId}:contact:${++this.contactCounter}`;
      const contact: ActiveContact = { contactId, platformId: reg.platformId, colliderId: e.colliderId,
        idSource: reg.idSource, startStep: step,
        history: [{ step, kind: 'enter', normal: clone3(e.normal), contactPoint: clone3(e.contactPoint), platformVel: clone2(e.platformVel) }] };
      this.activeContacts.set(e.colliderId, contact); this.allContacts.push(contact);
      this.record('enter', step, e.colliderId, reg.idSource, reg.platformId, contactId,
        e.normal ?? null, e.contactPoint ?? null, e.platformVel ?? null, 'ok', identity);
      this.diagnostics.accepted++; return { ok: true, reason: 'ok', contactId, platformId: reg.platformId };
    }
    if (e.type === 'stay') {
      if (!cur) return anomaly('orphan-stay', null, reg.platformId);
      cur.history.push({ step, kind: 'stay', normal: clone3(e.normal), contactPoint: clone3(e.contactPoint), platformVel: clone2(e.platformVel) });
      this.record('stay', step, e.colliderId, reg.idSource, reg.platformId, cur.contactId,
        e.normal ?? null, e.contactPoint ?? null, e.platformVel ?? null, 'ok', identity);
      this.diagnostics.accepted++; return { ok: true, reason: 'ok', contactId: cur.contactId, platformId: reg.platformId };
    }
    // exit
    if (!cur) return anomaly('orphan-exit', null, reg.platformId);
    cur.history.push({ step, kind: 'exit', normal: clone3(e.normal), contactPoint: clone3(e.contactPoint), platformVel: clone2(e.platformVel) });
    this.activeContacts.delete(e.colliderId); this.closed.add(cur.contactId);
    this.record('exit', step, e.colliderId, reg.idSource, reg.platformId, cur.contactId,
      e.normal ?? null, e.contactPoint ?? null, e.platformVel ?? null, 'ok', identity);
    this.diagnostics.accepted++; return { ok: true, reason: 'ok', contactId: cur.contactId, platformId: reg.platformId };
  }
  // pre-step 快照：只读 callbackStep < step 的回调（此前最近有效接触状态）。
  snapshotFor(step: number): SupportSnapshot {
    const prior = this.events.filter(e => e.callbackStep < step);
    const last = prior.length ? prior[prior.length - 1] : null;
    const base: SupportSnapshot = {
      runId: this.runId, epochId: this.epochId, configVersion: this.configVersion,
      identitySchemaVersion: IDENTITY_SCHEMA_VERSION,
      sceneId: this.registry.sceneId, sceneVersion: this.registry.sceneVersion,
      registryVersion: this.registry.registryVersion,
      platformId: null, colliderId: null, idSource: null, contactId: null,
      contactState: 'none', contactStartStep: null, physicsStep: step, supportPhysicsStep: step,
      contactNormal: null, contactPoint: null, platformVel: { x: 0, y: 0 }, supportVel: { x: 0, y: 0 },
      supportValid: false, reason: 'no-real-contact', coContactIds: [], coContacts: [],
      lastContactEventStep: last ? last.callbackStep : null,
      lastContactEventKind: last ? last.type : null,
    };
    type Cand = { c: ActiveContact; h: ContactHistoryEntry };
    const cands: Cand[] = [];
    for (const c of this.allContacts) {
      const hist = c.history.filter(h => h.step < step);
      if (!hist.length) continue;
      const h = hist[hist.length - 1];
      if (h.kind === 'exit') continue; // Exit 后下一 pre-step 清零
      cands.push({ c, h });
    }
    if (!cands.length) return Object.freeze(base);
    const toCo = (x: Cand): CoContact => ({ contactId: x.c.contactId, colliderId: x.c.colliderId,
      platformId: x.c.platformId, idSource: x.c.idSource,
      contactNormal: clone3(x.h.normal), contactPoint: clone3(x.h.contactPoint) });
    const platformIds = [...new Set(cands.map(x => x.c.platformId))];
    if (platformIds.length > 1)
      return Object.freeze({ ...base, reason: 'ambiguous-support',
        coContactIds: cands.map(x => x.c.contactId), coContacts: cands.map(toCo) });
    // 同平台多碰撞体：法线 y 最大，并列 colliderId 字典序（确定性，不依赖遍历顺序）
    const sorted = [...cands].sort((a, b) =>
      ((b.h.normal?.y ?? -Infinity) - (a.h.normal?.y ?? -Infinity))
      || (a.c.colliderId < b.c.colliderId ? -1 : 1));
    const { c, h } = sorted[0];
    const snap: SupportSnapshot = { ...base, platformId: c.platformId, colliderId: c.colliderId,
      idSource: c.idSource, contactId: c.contactId, contactState: h.kind,
      contactStartStep: c.startStep, contactNormal: clone3(h.normal), contactPoint: clone3(h.contactPoint),
      coContactIds: sorted.slice(1).map(x => x.c.contactId), coContacts: sorted.slice(1).map(toCo) };
    if (!h.normal || !(h.normal.y > 0)) return Object.freeze({ ...snap, reason: 'invalid-contact-normal' });
    if (!h.platformVel) return Object.freeze({ ...snap, reason: 'platform-vel-missing' });
    snap.platformVel = { ...h.platformVel }; snap.supportVel = { ...h.platformVel };
    snap.supportValid = true; snap.reason = 'ok';
    return Object.freeze(snap);
  }
}

// 独立身份重放（FIX-002 问题3）：anomaly 不得静默跳过；orphan/重复 enter/contactId
// 复用或重复激活/Exit 不匹配/未注册/映射错/版本不一致/seq 与步号乱序一律拒绝完整通过。
export function validateContactLedger(events: ContactEventRecord[], registry: PlatformRegistry): { complete: boolean; reasons: string[] } {
  const reasons: string[] = [];
  if (!Array.isArray(events)) return { complete: false, reasons: ['events-not-array'] };
  const cmap = new Map<string, { platformId: string; idSource: string }>();
  for (const p of registry.platforms) for (const c of p.colliders) cmap.set(c.colliderId, { platformId: p.platformId, idSource: c.idSource });
  const active = new Map<string, string>(); const seenContact = new Set<string>(); const closed = new Set<string>();
  let prevSeq = 0; let prevStep: number | null = null;
  let refRun: string | null = null, refEpoch: string | null = null, refCfg: string | null = null, refSchema: number | null = null;
  for (const e of events) {
    if (!e || typeof e !== 'object') { reasons.push('event-malformed'); continue; }
    if (e.seq !== prevSeq + 1) reasons.push('eventSeq-gap-or-disorder@' + e.seq);
    if (Number.isInteger(e.seq)) prevSeq = e.seq;
    if (!Number.isInteger(e.physicsStep)) reasons.push('physicsStep-not-integer@' + e.seq);
    else {
      if (prevStep !== null && e.physicsStep < prevStep) reasons.push('physicsStep-disorder@' + e.seq);
      prevStep = e.physicsStep;
    }
    if (e.callbackStep !== undefined && e.callbackStep !== e.physicsStep) reasons.push('callbackStep-mismatch@' + e.seq);
    if (e.sceneId !== registry.sceneId || e.sceneVersion !== registry.sceneVersion || e.registryVersion !== registry.registryVersion)
      reasons.push('scene-identity-mismatch@' + e.seq);
    if (refRun === null) { refRun = e.runId; refEpoch = e.epochId; refCfg = e.configVersion; refSchema = e.identitySchemaVersion; }
    else {
      if (e.runId !== refRun) reasons.push('runId-mismatch@' + e.seq);
      if (e.epochId !== refEpoch) reasons.push('epochId-mismatch@' + e.seq);
      if (e.configVersion !== refCfg) reasons.push('configVersion-mismatch@' + e.seq);
      if (e.identitySchemaVersion !== refSchema) reasons.push('identitySchemaVersion-mismatch@' + e.seq);
    }
    if (e.type === 'anomaly') { reasons.push('anomaly:' + (e.reason ?? 'unknown') + '@' + e.seq); continue; }
    const reg = cmap.get(e.colliderId);
    if (!reg) { reasons.push('unregistered-collider@' + e.seq); continue; }
    if (e.platformId !== reg.platformId || e.idSource !== reg.idSource) reasons.push('identity-mismatch@' + e.seq);
    if (!e.contactId) { reasons.push('contactId-missing@' + e.seq); continue; }
    if (e.type === 'enter') {
      if (active.has(e.colliderId)) reasons.push('duplicate-enter@' + e.seq);
      if (seenContact.has(e.contactId)) reasons.push('contactId-reused-or-reactivated@' + e.seq);
      seenContact.add(e.contactId); active.set(e.colliderId, e.contactId);
    } else if (e.type === 'stay') {
      if (active.get(e.colliderId) !== e.contactId) reasons.push('orphan-or-mismatched-stay@' + e.seq);
      if (closed.has(e.contactId)) reasons.push('stay-after-exit@' + e.seq);
    } else if (e.type === 'exit') {
      if (active.get(e.colliderId) !== e.contactId) reasons.push('orphan-or-mismatched-exit@' + e.seq);
      active.delete(e.colliderId); closed.add(e.contactId);
    } else reasons.push('event-type-unknown@' + e.seq);
  }
  return { complete: reasons.length === 0, reasons };
}

// 完整身份重放（FIX-002 问题4）：原始 CONTACT + 注册表 + 逐步 SupportSnapshot 独立重建
// 每步活跃接触/主支撑/coContacts/supportValid/supportVel/Exit 清零并逐项比对。
export function validateSupportReplay(events: ContactEventRecord[], registry: PlatformRegistry,
  snapshots: SupportSnapshot[]): { complete: boolean; reasons: string[] } {
  const reasons: string[] = [];
  const led = validateContactLedger(events, registry);
  if (!led.complete) reasons.push(...led.reasons.map(r => 'ledger:' + r));
  if (!Array.isArray(snapshots) || snapshots.length === 0) reasons.push('snapshots-empty');
  const cmap = new Map<string, { platformId: string; idSource: string }>();
  for (const p of registry.platforms) for (const c of p.colliders) cmap.set(c.colliderId, { platformId: p.platformId, idSource: c.idSource });
  const eq2 = (a: Vec2, b: Vec2) => !!a && !!b && Math.abs(a.x - b.x) <= 1e-12 && Math.abs(a.y - b.y) <= 1e-12;
  const eq3 = (a: Vec3 | null, b: Vec3 | null) => (a === null && b === null)
    || (!!a && !!b && Math.abs(a.x - b.x) <= 1e-12 && Math.abs(a.y - b.y) <= 1e-12 && Math.abs(a.z - b.z) <= 1e-12);
  let prevSnapStep: number | null = null;
  // FIX-003 问题1：run 身份以原始事件为据（无事件时以首快照为参照且须非空），
  // 逐快照核对实际值，不只查字段存在。
  const refEv = events.find(e => e && typeof e === 'object');
  const refSnap = (snapshots ?? []).find(x => x && typeof x === 'object');
  const refRun = refEv?.runId ?? refSnap?.runId;
  const refEpoch = refEv?.epochId ?? refSnap?.epochId;
  const refCfg = refEv?.configVersion ?? refSnap?.configVersion;
  const coEq = (got: any, exp: any[]) => Array.isArray(got) && got.length === exp.length
    && exp.every((c, j) => got[j] && got[j].contactId === c.contactId && got[j].colliderId === c.colliderId
      && got[j].platformId === c.platformId && got[j].idSource === c.idSource
      && eq3(got[j].contactNormal ?? null, c.normal) && eq3(got[j].contactPoint ?? null, c.contactPoint));
  for (const [i, snap] of (snapshots ?? []).entries()) {
    const tag = '@snap' + i;
    if (!snap || typeof snap !== 'object') { reasons.push('snapshot-malformed' + tag); continue; }
    if (!snap.runId || snap.runId !== refRun) reasons.push('snapshot-runId-mismatch' + tag);
    if (!snap.epochId || snap.epochId !== refEpoch) reasons.push('snapshot-epochId-mismatch' + tag);
    if (!snap.configVersion || snap.configVersion !== refCfg) reasons.push('snapshot-configVersion-mismatch' + tag);
    if (snap.supportPhysicsStep !== snap.physicsStep) reasons.push('supportPhysicsStep-mismatch' + tag);
    if (prevSnapStep !== null && snap.supportPhysicsStep <= prevSnapStep) reasons.push('snapshot-step-disorder' + tag);
    prevSnapStep = snap.supportPhysicsStep;
    if (snap.sceneId !== registry.sceneId || snap.sceneVersion !== registry.sceneVersion
      || snap.registryVersion !== registry.registryVersion) reasons.push('snapshot-scene-identity-mismatch' + tag);
    if (snap.identitySchemaVersion !== IDENTITY_SCHEMA_VERSION) reasons.push('snapshot-schema-mismatch' + tag);
    // 重建：callbackStep < supportPhysicsStep 的事件（pre-step 语义）
    type RC = { contactId: string; colliderId: string; platformId: string; idSource: string;
      startStep: number; kind: string; normal: Vec3 | null; contactPoint: Vec3 | null; platformVel: Vec2 | null };
    const byCollider = new Map<string, RC>();
    let lastEv: ContactEventRecord | null = null;
    for (const e of events) {
      if (e.callbackStep >= snap.supportPhysicsStep) continue;
      lastEv = e;
      if (e.type === 'anomaly' || !e.contactId) continue;
      const reg = cmap.get(e.colliderId); if (!reg) continue;
      if (e.type === 'enter') byCollider.set(e.colliderId, { contactId: e.contactId, colliderId: e.colliderId,
        platformId: reg.platformId, idSource: reg.idSource, startStep: e.callbackStep, kind: 'enter',
        normal: clone3(e.normal), contactPoint: clone3(e.contactPoint), platformVel: clone2(e.platformVel) });
      else if (e.type === 'stay') { const cur = byCollider.get(e.colliderId);
        if (cur && cur.contactId === e.contactId) { cur.kind = 'stay'; cur.normal = clone3(e.normal);
          cur.contactPoint = clone3(e.contactPoint); cur.platformVel = clone2(e.platformVel); } }
      else if (e.type === 'exit') { const cur = byCollider.get(e.colliderId);
        if (cur && cur.contactId === e.contactId) byCollider.delete(e.colliderId); }
    }
    const cands = [...byCollider.values()];
    const expLastStep = lastEv ? lastEv.callbackStep : null;
    const expLastKind = lastEv ? lastEv.type : null;
    if (snap.lastContactEventStep !== expLastStep || snap.lastContactEventKind !== expLastKind)
      reasons.push('lastContactEvent-mismatch' + tag);
    const platformIds = [...new Set(cands.map(c => c.platformId))];
    if (platformIds.length > 1) {
      if (snap.supportValid || snap.reason !== 'ambiguous-support' || !eq2(snap.supportVel, { x: 0, y: 0 })
        || !eq2(snap.platformVel, { x: 0, y: 0 })
        || snap.platformId !== null || snap.colliderId !== null || snap.contactId !== null
        || snap.idSource !== null || snap.contactStartStep !== null || snap.contactState !== 'none'
        || snap.contactNormal !== null || snap.contactPoint !== null)
        reasons.push('ambiguous-not-rejected' + tag);
      if (!coEq(snap.coContacts, cands)) reasons.push('coContacts-mismatch' + tag);
      if (JSON.stringify(snap.coContactIds ?? null) !== JSON.stringify(cands.map(c => c.contactId)))
        reasons.push('coContactIds-mismatch' + tag);
      continue;
    }
    if (!cands.length) {
      if (snap.supportValid || !eq2(snap.supportVel, { x: 0, y: 0 }) || !eq2(snap.platformVel, { x: 0, y: 0 })
        || snap.platformId !== null || snap.colliderId !== null || snap.contactId !== null
        || snap.idSource !== null || snap.contactStartStep !== null || snap.contactState !== 'none'
        || snap.contactNormal !== null || snap.contactPoint !== null
        || !Array.isArray(snap.coContacts) || snap.coContacts.length !== 0
        || !Array.isArray(snap.coContactIds) || snap.coContactIds.length !== 0)
        reasons.push('no-contact-but-support' + tag);
      continue;
    }
    const sorted = [...cands].sort((a, b) =>
      ((b.normal?.y ?? -Infinity) - (a.normal?.y ?? -Infinity))
      || (a.colliderId < b.colliderId ? -1 : 1));
    const main = sorted[0];
    if (snap.contactId !== main.contactId || snap.colliderId !== main.colliderId
      || snap.platformId !== main.platformId || snap.idSource !== main.idSource
      || snap.contactStartStep !== main.startStep || snap.contactState !== main.kind)
      reasons.push('main-support-identity-mismatch' + tag);
    if (!eq3(snap.contactNormal, main.normal)) reasons.push('contactNormal-mismatch' + tag);
    if (!eq3(snap.contactPoint, main.contactPoint)) reasons.push('contactPoint-mismatch' + tag);
    const expCo = sorted.slice(1);
    if (!coEq(snap.coContacts, expCo)) reasons.push('coContacts-mismatch' + tag);
    if (JSON.stringify(snap.coContactIds ?? null) !== JSON.stringify(expCo.map(c => c.contactId)))
      reasons.push('coContactIds-mismatch' + tag);
    const expValid = !!main.normal && main.normal.y > 0 && !!main.platformVel;
    if (snap.supportValid !== expValid) reasons.push('supportValid-mismatch' + tag);
    const expVel = expValid ? main.platformVel! : { x: 0, y: 0 };
    if (!eq2(snap.supportVel, expVel)) reasons.push('supportVel-mismatch' + tag);
    if (!eq2(snap.platformVel, expValid ? main.platformVel! : { x: 0, y: 0 })) reasons.push('platformVel-mismatch' + tag);
  }
  return { complete: reasons.length === 0, reasons };
}

// 身份账本结构版本兼容（BATCH-007/008）：只按 identitySchemaVersion 分流，
// configVersion 不参与结构判断；legacy 缺新字段本身不 FAIL，旧规则违规可 FAIL。
// FIX-002 问题4：空 records / 缺字段不得 identityReplay=PASS；字段齐全也不等于
// 身份链成立——新结构 PASS 必须经 validateSupportReplay 完整重放（replay 入参）。
const NEW_IDENTITY_FIELDS = ['sceneId', 'sceneVersion', 'registryVersion', 'platformId', 'contactId', 'colliderId', 'idSource'];
export function classifyIdentityRecords(input: {
  runHeader?: Record<string, unknown> | null;
  records: Record<string, unknown>[];
  oldRuleCheck?: (records: Record<string, unknown>[]) => 'PASS' | 'FAIL' | 'UNVERIFIED';
  replay?: { events: ContactEventRecord[]; registry: PlatformRegistry; snapshots: SupportSnapshot[] };
}): { classification: 'legacy/incomplete' | 'new' | 'schema-unknown';
  identityReplay: 'PASS' | 'UNVERIFIED' | 'REJECTED';
  legacyCheck: 'PASS' | 'FAIL' | 'UNVERIFIED' | null; reasons: string[] } {
  const reasons: string[] = [];
  const records = Array.isArray(input.records) ? input.records : [];
  const headerVer = input.runHeader?.identitySchemaVersion;
  const recVers = records.map(r => r.identitySchemaVersion);
  const anyNewField = records.some(r => NEW_IDENTITY_FIELDS.some(f => r[f] !== undefined && r[f] !== null));
  if (headerVer === undefined && recVers.every(v => v === undefined)) {
    if (anyNewField) return { classification: 'schema-unknown', identityReplay: 'REJECTED', legacyCheck: null,
      reasons: ['partial-new-fields-without-schema-version'] };
    const legacyCheck = input.oldRuleCheck ? input.oldRuleCheck(records) : 'UNVERIFIED';
    return { classification: 'legacy/incomplete', identityReplay: 'UNVERIFIED', legacyCheck,
      reasons: ['legacy-no-identity-fields'] };
  }
  if (headerVer !== IDENTITY_SCHEMA_VERSION || recVers.some(v => v !== headerVer))
    return { classification: 'schema-unknown', identityReplay: 'REJECTED', legacyCheck: null,
      reasons: ['identitySchemaVersion-unknown-or-inconsistent'] };
  if (records.length === 0) reasons.push('new-records-empty');
  for (const [i, r] of records.entries())
    for (const f of NEW_IDENTITY_FIELDS)
      if (r[f] === undefined || r[f] === null || r[f] === '') reasons.push(`new-record-missing-${f}@${i}`);
  if (!input.replay) reasons.push('identity-replay-evidence-missing');
  else {
    const v = validateSupportReplay(input.replay.events, input.replay.registry, input.replay.snapshots);
    if (!v.complete) reasons.push(...v.reasons.map(r => 'replay:' + r));
  }
  return { classification: 'new', identityReplay: reasons.length ? 'REJECTED' : 'PASS',
    legacyCheck: null, reasons };
}
