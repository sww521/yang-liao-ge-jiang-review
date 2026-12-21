// CallbackIdentityGate — 回调源头代次身份门（YLJ-CPRIME-ISOLATED-INTEGRATION-001，
// 报告134 §1.5/§1.10、135 §2.2）。纯逻辑无 'cc'：Creator 侧 CocosBulletCPrimeAdapter
// 用它包真实物理回调，Node E2 用同一份代码模拟注入。E2 通过 ≠ 真实回调链 E4 通过。
// 铁律顺序：active 检查 → 闭包捕获三字段完整+与当前代次完全匹配 → 才查 registered
// → 才读平台速度 → 组装带原始身份事件 → sink（SupportContactAdapter 再验）。
// 身份在 bindHandler 时捕获冻结；旧闭包迟到只能携带旧身份，调用方塞入的身份字段
// 一律被捕获值覆盖，禁止接收时用当前代次盖章、禁止缺失降级。
export interface GenerationIdentity {
  sceneId: string; sceneVersion: string; registryVersion: string;
}
// 计数语义（REVISE-001 问题二）：每计数只对应一个真实动作点。
// registeredQueries=实际 registered.get；platformVelReads=实际 readVel()。
// platformIdMappings 不在此层：真实映射在 SupportContactAdapter colliderMap 命中点。
export interface GateDiagnostics {
  registeredQueries: number; platformVelReads: number;
  accepted: number; rejected: number;
}
export type IdentityCheck = { ok: true } | { ok: false; reason: string };
const FIELDS = ['sceneId', 'sceneVersion', 'registryVersion'] as const;
// 三字段完整性+完全匹配（旧/未来/畸形/部分匹配一律不等即拒，不做版本大小比较）。
export function checkGenerationIdentity(captured: Partial<GenerationIdentity> | null | undefined,
  current: GenerationIdentity): IdentityCheck {
  for (const f of FIELDS) {
    const v = captured?.[f];
    if (typeof v !== 'string' || v.length === 0) return { ok: false, reason: 'identity-missing:' + f };
  }
  for (const f of FIELDS)
    if (captured![f] !== current[f]) return { ok: false, reason: 'identity-mismatch:' + f };
  return { ok: true };
}
export interface RegisteredPlatform<V> { platformId: string; readVel: () => V }
export class CallbackSourceGate<V> {
  readonly identity: Readonly<GenerationIdentity>;
  readonly diagnostics: GateDiagnostics = { registeredQueries: 0, platformVelReads: 0,
    accepted: 0, rejected: 0 };
  private registered = new Map<string, RegisteredPlatform<V>>();
  private activeFlag = false;
  constructor(identity: GenerationIdentity) {
    const chk = checkGenerationIdentity(identity, identity);
    if (!chk.ok) throw new Error('gate-identity-incomplete:' + chk.reason);
    this.identity = Object.freeze({ ...identity });
  }
  get active() { return this.activeFlag; }
  register(colliderId: string, entry: RegisteredPlatform<V>) {
    if (this.activeFlag) throw new Error('register-after-activate');
    if (this.registered.has(colliderId)) throw new Error('colliderId-duplicate:' + colliderId);
    this.registered.set(colliderId, entry);
  }
  activate() { this.activeFlag = true; }
  // 卸载：先 inactive 硬拦截（排队旧回调靠此+身份拒绝，不靠解绑假设），再清映射。
  deactivate() { this.activeFlag = false; this.registered.clear(); }
  // 绑定回调：捕获身份冻结进闭包。handler 入参事件的身份字段不可信，恒以捕获值为准。
  bindHandler<E extends object, R>(captured: GenerationIdentity,
    sink: (ev: E & GenerationIdentity & { platformVel: V;
      sourceDiagnosticsBefore: GateDiagnostics }) => R) {
    const frozen = Object.freeze({ ...captured });
    return (ev: E & { colliderId: string }):
      R | { ok: false; reason: string; contactId: null; platformId: null } =>
      this.dispatch(frozen, ev, sink);
  }
  dispatch<E extends object, R>(captured: Partial<GenerationIdentity> | null | undefined,
    ev: E & { colliderId: string },
    sink: (ev: E & GenerationIdentity & { platformVel: V;
      sourceDiagnosticsBefore: GateDiagnostics }) => R):
    R | { ok: false; reason: string; contactId: null; platformId: null } {
    const sourceDiagnosticsBefore = { ...this.diagnostics };
    const reject = (reason: string) => { this.diagnostics.rejected++;
      return { ok: false as const, reason, contactId: null, platformId: null }; };
    if (!this.activeFlag) return reject('adapter-inactive');
    const chk = checkGenerationIdentity(captured, this.identity);
    if (!chk.ok) return reject(chk.reason);
    // —— 身份通过后才允许以下动作 ——
    this.diagnostics.registeredQueries++;
    const reg = this.registered.get(ev.colliderId);
    if (!reg) return reject('collider-not-registered');
    this.diagnostics.platformVelReads++;
    const platformVel = reg.readVel();
    // accepted 只在接收端也接受后计；源头通过≠整链接受（REVISE-001 问题一）。
    const result = sink({ ...ev, sceneId: captured!.sceneId!, sceneVersion: captured!.sceneVersion!,
      registryVersion: captured!.registryVersion!, platformVel, sourceDiagnosticsBefore });
    if ((result as { ok?: boolean })?.ok) this.diagnostics.accepted++;
    else this.diagnostics.rejected++;
    return result;
  }
}
