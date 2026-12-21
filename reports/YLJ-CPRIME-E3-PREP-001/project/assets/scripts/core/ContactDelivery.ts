// ContactDelivery — 接收端交付与拒绝终点（YLJ-CPRIME-ISOLATED-INTEGRATION-REVISE-001
// 问题一/三日志）。纯逻辑无 'cc'：Cocos 适配层与 Node E2 共用同一份。
// 铁律：源头门通过后接收端仍有权拒绝；拒绝即整链终点——本函数不持有
// registered 映射、拒绝分支不查任何平台注册表、不读速度、不产生 platformId，
// 只记双身份/四标志/前后快照。接受分支 platformId 只取接收端真实映射返回值。
import type { SupportContactAdapter } from './SupportContactAdapter.ts';
import type { GateDiagnostics } from './CallbackIdentityGate.ts';

export interface ContactDeliveryEvent {
  type: 'enter' | 'stay' | 'exit'; colliderId: string; idSource?: string;
  physicsStep: number; normal?: { x: number; y: number; z: number } | null;
  contactPoint?: { x: number; y: number; z: number } | null;
  platformVel: { x: number; y: number };
  sceneId: string; sceneVersion: string; registryVersion: string;
  sourceDiagnosticsBefore?: GateDiagnostics;
}
export function deliverContactEvent(support: SupportContactAdapter, ev: ContactDeliveryEvent,
  sourceDiagnosticsNow: () => GateDiagnostics) {
  const callbackIdentity = { sceneId: ev.sceneId ?? null, sceneVersion: ev.sceneVersion ?? null,
    registryVersion: ev.registryVersion ?? null };
  const currentIdentity = { sceneId: support.registry.sceneId,
    sceneVersion: support.registry.sceneVersion, registryVersion: support.registry.registryVersion };
  const snap = () => ({ ...support.stateSnapshot(ev.physicsStep + 1), physicsStep: ev.physicsStep });
  const stateBefore = snap();
  const cq0 = support.diagnostics.colliderMapQueries;
  const m0 = support.diagnostics.platformIdMappings;
  const result = support.contactEvent({ type: ev.type, colliderId: ev.colliderId,
    idSource: ev.idSource, physicsStep: ev.physicsStep, normal: ev.normal ?? null,
    contactPoint: ev.contactPoint ?? null, platformVel: ev.platformVel,
    sceneId: ev.sceneId, sceneVersion: ev.sceneVersion, registryVersion: ev.registryVersion });
  const stateAfter = snap();
  const srcBefore = ev.sourceDiagnosticsBefore;
  const srcNow = sourceDiagnosticsNow();
  const flags = {
    registeredQueried: srcBefore ? srcNow.registeredQueries > srcBefore.registeredQueries : null,
    platformVelRead: srcBefore ? srcNow.platformVelReads > srcBefore.platformVelReads : null,
    colliderMapQueried: support.diagnostics.colliderMapQueries > cq0,
    platformIdMapped: support.diagnostics.platformIdMappings > m0,
  };
  if (!result.ok) {
    // 拒绝终点：到此为止，不再访问任何平台归属数据。
    return { result, log: { t: 'CONTACT-REJECTED', kind: ev.type, step: ev.physicsStep,
      colliderId: ev.colliderId, platformId: result.platformId ?? null,
      callbackIdentity, currentIdentity, rejectReason: result.reason,
      flags, stateBefore, stateAfter, result } };
  }
  return { result, log: { t: 'CONTACT', kind: ev.type, step: ev.physicsStep,
    colliderId: ev.colliderId, platformId: result.platformId,
    normal: ev.normal ?? null, point: ev.contactPoint ?? null,
    platformVel: { x: ev.platformVel.x, z: ev.platformVel.y },
    callbackIdentity, currentIdentity, flags, stateBefore, stateAfter, result } };
}
