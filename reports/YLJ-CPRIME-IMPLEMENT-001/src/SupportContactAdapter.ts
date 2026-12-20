// SupportContactAdapter — 真实接触身份/平台注册/contactId 生命周期/SupportSnapshot
// （YLJ-CPRIME-M5M6-IMPLEMENT-001，规格报告102 BATCH-005~008）
// 平台组合身份 sceneId+sceneVersion+platformId；每 collider 独立 idSource，
// 只许 collider.uuid/node.uuid，node.name 禁作最终身份；几何候选禁冒充真实接触；
// 多平台歧义 ambiguous-support → supportValid=false、supportVel=(0,0)。
import type { Vec2 } from './MotionCPrime.ts';

export interface Vec3 { x: number; y: number; z: number }
export type IdSource = 'collider.uuid' | 'node.uuid';
export interface PlatformRegistry {
  sceneId: string; sceneVersion: string; registryVersion: string;
  platforms: { platformId: string; colliders: { colliderId: string; idSource: IdSource }[] }[];
}
export interface SupportSnapshot {
  runId: string; epochId: string; configVersion: string; identitySchemaVersion: number;
  sceneId: string; sceneVersion: string; registryVersion: string;
  platformId: string | null; colliderId: string | null; idSource: IdSource | null;
  contactId: string | null; contactState: 'enter' | 'stay' | 'exit' | 'none';
  contactStartStep: number | null; physicsStep: number;
  contactNormal: Vec3 | null; platformVel: Vec2; supportVel: Vec2;
  supportValid: boolean; reason: string; coContactIds: string[];
}
export interface ContactEventRecord {
  seq: number; type: 'enter' | 'stay' | 'exit' | 'anomaly'; physicsStep: number;
  colliderId: string; idSource: string | null; platformId: string | null;
  contactId: string | null; normal: Vec3 | null; platformVel: Vec2 | null; reason: string;
  sceneId: string; sceneVersion: string; registryVersion: string; identitySchemaVersion: number;
  runId: string; epochId: string; configVersion: string;
}
interface ActiveContact {
  contactId: string; platformId: string; colliderId: string; idSource: IdSource;
  startStep: number; lastStep: number; state: 'enter' | 'stay';
  normal: Vec3 | null; platformVel: Vec2 | null;
}
export const IDENTITY_SCHEMA_VERSION = 1;
const finite2 = (v?: Vec2 | null): v is Vec2 => !!v && Number.isFinite(v.x) && Number.isFinite(v.y);
const finite3 = (v?: Vec3 | null): v is Vec3 => !!v && Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z);

export class SupportContactAdapter {
  readonly registry: PlatformRegistry;
  readonly runId: string; readonly epochId: string; readonly configVersion: string;
  events: ContactEventRecord[] = [];
  private seq = 0; private contactCounter = 0;
  private active = new Map<string, ActiveContact>(); // colliderId -> contact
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
    normal: Vec3 | null, platformVel: Vec2 | null, reason: string): void {
    this.events.push({ seq: ++this.seq, type, physicsStep: step, colliderId, idSource, platformId,
      contactId, normal: normal ? { ...normal } : null, platformVel: platformVel ? { ...platformVel } : null,
      reason, sceneId: this.registry.sceneId, sceneVersion: this.registry.sceneVersion,
      registryVersion: this.registry.registryVersion, identitySchemaVersion: IDENTITY_SCHEMA_VERSION,
      runId: this.runId, epochId: this.epochId, configVersion: this.configVersion });
  }
  contactEvent(e: { type: 'enter' | 'stay' | 'exit'; colliderId: string; idSource?: string;
    physicsStep: number; normal?: Vec3 | null; platformVel?: Vec2 | null;
    sceneId?: string; sceneVersion?: string; registryVersion?: string }): { ok: boolean; reason: string; contactId: string | null } {
    const step = e.physicsStep;
    const reg = this.colliderMap.get(e.colliderId);
    const anomaly = (reason: string, contactId: string | null = null) => {
      this.record('anomaly', step, e.colliderId, e.idSource ?? null, reg?.platformId ?? null,
        contactId, finite3(e.normal) ? e.normal : null, finite2(e.platformVel) ? e.platformVel : null, reason);
      return { ok: false, reason, contactId };
    };
    if (!Number.isInteger(step)) return anomaly('step-not-integer');
    if ((e.sceneId !== undefined && e.sceneId !== this.registry.sceneId)
      || (e.sceneVersion !== undefined && e.sceneVersion !== this.registry.sceneVersion)
      || (e.registryVersion !== undefined && e.registryVersion !== this.registry.registryVersion))
      return anomaly('scene-identity-mismatch');
    if (!reg) return anomaly('collider-not-registered');
    if (e.idSource !== undefined && e.idSource !== reg.idSource) return anomaly('idSource-mismatch');
    const cur = this.active.get(e.colliderId);
    if (e.type === 'enter') {
      if (cur) return anomaly('duplicate-enter', cur.contactId);
      const contactId = `${this.runId}:contact:${++this.contactCounter}`;
      this.active.set(e.colliderId, { contactId, platformId: reg.platformId, colliderId: e.colliderId,
        idSource: reg.idSource, startStep: step, lastStep: step, state: 'enter',
        normal: finite3(e.normal) ? { ...e.normal } : null,
        platformVel: finite2(e.platformVel) ? { ...e.platformVel } : null });
      this.record('enter', step, e.colliderId, reg.idSource, reg.platformId, contactId,
        finite3(e.normal) ? e.normal : null, finite2(e.platformVel) ? e.platformVel : null, 'ok');
      return { ok: true, reason: 'ok', contactId };
    }
    if (e.type === 'stay') {
      if (!cur) return anomaly('orphan-stay');
      cur.lastStep = step; cur.state = 'stay';
      cur.normal = finite3(e.normal) ? { ...e.normal } : null;
      cur.platformVel = finite2(e.platformVel) ? { ...e.platformVel } : null;
      this.record('stay', step, e.colliderId, reg.idSource, reg.platformId, cur.contactId,
        cur.normal, cur.platformVel, 'ok');
      return { ok: true, reason: 'ok', contactId: cur.contactId };
    }
    // exit
    if (!cur) return anomaly('orphan-exit');
    this.active.delete(e.colliderId); this.closed.add(cur.contactId);
    this.record('exit', step, e.colliderId, reg.idSource, reg.platformId, cur.contactId,
      finite3(e.normal) ? e.normal : null, finite2(e.platformVel) ? e.platformVel : null, 'ok');
    return { ok: true, reason: 'ok', contactId: cur.contactId };
  }
  snapshotFor(step: number): SupportSnapshot {
    const base: SupportSnapshot = {
      runId: this.runId, epochId: this.epochId, configVersion: this.configVersion,
      identitySchemaVersion: IDENTITY_SCHEMA_VERSION,
      sceneId: this.registry.sceneId, sceneVersion: this.registry.sceneVersion,
      registryVersion: this.registry.registryVersion,
      platformId: null, colliderId: null, idSource: null, contactId: null,
      contactState: 'none', contactStartStep: null, physicsStep: step,
      contactNormal: null, platformVel: { x: 0, y: 0 }, supportVel: { x: 0, y: 0 },
      supportValid: false, reason: 'no-real-contact', coContactIds: [],
    };
    const cands = [...this.active.values()];
    if (!cands.length) return Object.freeze(base);
    const fresh = cands.filter(c => c.lastStep === step);
    if (!fresh.length) return Object.freeze({ ...base, reason: 'stale-contact-data' });
    const platformIds = [...new Set(fresh.map(c => c.platformId))];
    if (platformIds.length > 1)
      return Object.freeze({ ...base, reason: 'ambiguous-support', coContactIds: fresh.map(c => c.contactId) });
    // 同平台多碰撞体：法线 y 最大，并列 colliderId 字典序（确定性，不依赖遍历顺序）
    const sorted = [...fresh].sort((a, b) =>
      ((b.normal?.y ?? -Infinity) - (a.normal?.y ?? -Infinity))
      || (a.colliderId < b.colliderId ? -1 : 1));
    const c = sorted[0];
    const snap: SupportSnapshot = { ...base, platformId: c.platformId, colliderId: c.colliderId,
      idSource: c.idSource, contactId: c.contactId, contactState: c.state,
      contactStartStep: c.startStep, contactNormal: c.normal ? { ...c.normal } : null,
      coContactIds: sorted.slice(1).map(x => x.contactId) };
    if (!c.normal || !(c.normal.y > 0)) return Object.freeze({ ...snap, reason: 'invalid-contact-normal' });
    if (!c.platformVel) return Object.freeze({ ...snap, reason: 'platform-vel-missing' });
    snap.platformVel = { ...c.platformVel }; snap.supportVel = { ...c.platformVel };
    snap.supportValid = true; snap.reason = 'ok';
    return Object.freeze(snap);
  }
}

// 独立身份重放：从原始 CONTACT 事件流+注册表重建活跃表，拒绝 orphan/重复 enter/
// contactId 复用/关闭后供速/platformId 中途变/未登记/步号乱序。
export function validateContactLedger(events: ContactEventRecord[], registry: PlatformRegistry): { complete: boolean; reasons: string[] } {
  const reasons: string[] = [];
  const cmap = new Map<string, { platformId: string; idSource: string }>();
  for (const p of registry.platforms) for (const c of p.colliders) cmap.set(c.colliderId, { platformId: p.platformId, idSource: c.idSource });
  const active = new Map<string, string>(); const seenContact = new Set<string>(); const closed = new Set<string>();
  let prevSeq = 0;
  for (const e of events) {
    if (e.seq !== prevSeq + 1) reasons.push('eventSeq-gap@' + e.seq); prevSeq = e.seq;
    if (e.sceneId !== registry.sceneId || e.sceneVersion !== registry.sceneVersion || e.registryVersion !== registry.registryVersion)
      reasons.push('scene-identity-mismatch@' + e.seq);
    if (e.type === 'anomaly') continue;
    const reg = cmap.get(e.colliderId);
    if (!reg) { reasons.push('unregistered-collider@' + e.seq); continue; }
    if (e.platformId !== reg.platformId || e.idSource !== reg.idSource) reasons.push('identity-mismatch@' + e.seq);
    if (!e.contactId) { reasons.push('contactId-missing@' + e.seq); continue; }
    if (e.type === 'enter') {
      if (active.has(e.colliderId)) reasons.push('duplicate-enter@' + e.seq);
      if (seenContact.has(e.contactId)) reasons.push('contactId-reused@' + e.seq);
      seenContact.add(e.contactId); active.set(e.colliderId, e.contactId);
    } else if (e.type === 'stay') {
      if (active.get(e.colliderId) !== e.contactId) reasons.push('orphan-or-mismatched-stay@' + e.seq);
      if (closed.has(e.contactId)) reasons.push('stay-after-exit@' + e.seq);
    } else if (e.type === 'exit') {
      if (active.get(e.colliderId) !== e.contactId) reasons.push('orphan-or-mismatched-exit@' + e.seq);
      active.delete(e.colliderId); closed.add(e.contactId);
    }
  }
  return { complete: reasons.length === 0, reasons };
}

// 身份账本结构版本兼容（BATCH-007/008）：只按 identitySchemaVersion 分流，
// configVersion 不参与结构判断；legacy 缺新字段本身不 FAIL，旧规则违规可 FAIL。
const NEW_IDENTITY_FIELDS = ['sceneId', 'sceneVersion', 'registryVersion', 'platformId', 'contactId', 'colliderId', 'idSource'];
export function classifyIdentityRecords(input: {
  runHeader?: Record<string, unknown> | null;
  records: Record<string, unknown>[];
  oldRuleCheck?: (records: Record<string, unknown>[]) => 'PASS' | 'FAIL' | 'UNVERIFIED';
}): { classification: 'legacy/incomplete' | 'new' | 'schema-unknown';
  identityReplay: 'PASS' | 'UNVERIFIED' | 'REJECTED';
  legacyCheck: 'PASS' | 'FAIL' | 'UNVERIFIED' | null; reasons: string[] } {
  const reasons: string[] = [];
  const headerVer = input.runHeader?.identitySchemaVersion;
  const recVers = input.records.map(r => r.identitySchemaVersion);
  const anyNewField = input.records.some(r => NEW_IDENTITY_FIELDS.some(f => r[f] !== undefined && r[f] !== null));
  if (headerVer === undefined && recVers.every(v => v === undefined)) {
    if (anyNewField) return { classification: 'schema-unknown', identityReplay: 'REJECTED', legacyCheck: null,
      reasons: ['partial-new-fields-without-schema-version'] };
    const legacyCheck = input.oldRuleCheck ? input.oldRuleCheck(input.records) : 'UNVERIFIED';
    return { classification: 'legacy/incomplete', identityReplay: 'UNVERIFIED', legacyCheck,
      reasons: ['legacy-no-identity-fields'] };
  }
  if (headerVer !== IDENTITY_SCHEMA_VERSION || recVers.some(v => v !== headerVer))
    return { classification: 'schema-unknown', identityReplay: 'REJECTED', legacyCheck: null,
      reasons: ['identitySchemaVersion-unknown-or-inconsistent'] };
  for (const [i, r] of input.records.entries())
    for (const f of NEW_IDENTITY_FIELDS)
      if (r[f] === undefined || r[f] === null || r[f] === '') reasons.push(`new-record-missing-${f}@${i}`);
  return { classification: 'new', identityReplay: reasons.length ? 'REJECTED' : 'PASS',
    legacyCheck: null, reasons };
}
