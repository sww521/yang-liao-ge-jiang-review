// R2.3 Creator E3 storage probe (E3-01..E3-07). Pure logic: the
// Creator adapter (sys.localStorage) is injected by FixtureMain (key W).
// Safety: history keys are only enumerated/read (hash snapshot), never
// written or deleted. All destructive checks run inside a dedicated
// namespace wrapper (underlying keys `e3store-<id>:fixture:...`), so
// cleanup/restore/eviction can only touch this probe's own keys.
// Fault injection and the in-memory artifact adapter are SIMULATED and
// labelled as such; they never prove Creator AUTO file capability.
// MANUAL file save/read-back happens outside Creator: this probe only
// emits the backup text + SHA256 for the human to save and return.
import { RunStore, sha256Hex, utf8Bytes } from '../core/Metrics';
import type { StorageAdapter, BackupArtifactAdapter } from '../core/Metrics';

export interface LsLike { getItem(k: string): string | null;
  setItem(k: string, v: string): void; removeItem(k: string): void;
  length?: number; key?(i: number): string | null }
export interface ProbeRow { item: string; verdict: 'PASS' | 'FAIL' | 'UNVERIFIED';
  evidence: Record<string, unknown> }
const err = (e: unknown) => { const x = e as { name?: string; message?: string };
  return x && (x.name || x.message) ? `${x.name ?? 'Error'}: ${x.message ?? ''}` : String(e); };

// M1: end-log summary derived ONLY from the E3-RESIDUAL-CLEANUP row
// evidence (removed/residual/unknown), never from residualKeys length
// relabelled as removed. Missing/invalid evidence stays UNVERIFIED
// with unknown counts, never compressed into 0/success.
export function storageE3EndSummary(rows: ProbeRow[]): string {
  const row = rows.find(r => r.item === 'E3-RESIDUAL-CLEANUP');
  const ev = (row?.evidence ?? {}) as Record<string, unknown>;
  const arr = (v: unknown) => Array.isArray(v) ? v.length : null;
  const removed = arr(ev.removed), residual = arr(ev.residual),
    unknown = arr(ev.unknown);
  if (!row || removed === null || residual === null || unknown === null)
    return 'cleanupVerdict=UNVERIFIED removed=unknown residual=unknown ' +
      'unknown=unknown residualOrUnknown=unknown ' +
      'enumerationError=missing-or-invalid-cleanup-evidence';
  const enumErr = typeof ev.enumerationError === 'string'
    ? ev.enumerationError : 'none';
  return `cleanupVerdict=${row.verdict} removed=${removed} ` +
    `residual=${residual} unknown=${unknown} ` +
    `residualOrUnknown=${residual + unknown} ` +
    `enumerationError=${JSON.stringify(enumErr)}`;
}

export function runStorageE3Probe(ls: LsLike, sessionId: string):
    { rows: ProbeRow[]; manualBackupText: string; residualKeys: string[] } {
  const rows: ProbeRow[] = [];
  const ns = `e3store-${sessionId}:`;
  const push = (item: string, verdict: ProbeRow['verdict'],
    evidence: Record<string, unknown>) => rows.push({ item, verdict, evidence });

  // History snapshot (read-only): fixture: keys + value hashes.
  // O1 audit: key(i) returning null/non-string inside [0,length) is an
  // enumeration anomaly (index+kind recorded, never history content);
  // any anomaly makes the snapshot incomplete -> UNVERIFIED downstream.
  interface EnumAnomaly { index: number; kind: string }
  const snapHistory = (): { keys: string[]; hashes: Record<string, string>;
      anomalies: EnumAnomaly[]; error?: string } => {
    const hashes: Record<string, string> = {}; const keys: string[] = [];
    const anomalies: EnumAnomaly[] = [];
    try {
      if (typeof ls.length !== 'number' || typeof ls.key !== 'function')
        return { keys, hashes, anomalies, error: 'length/key(i) unavailable' };
      for (let i = 0; i < ls.length; i++) { const k = ls.key(i);
        if (k === null) anomalies.push({ index: i, kind: 'null' });
        else if (typeof k !== 'string')
          anomalies.push({ index: i, kind: `non-string:${typeof k}` });
        else if (k.startsWith('fixture:')) keys.push(k); }
      keys.sort();
      for (const k of keys) { const v = ls.getItem(k);
        hashes[k] = typeof v === 'string' ? sha256Hex(v) : `non-string:${typeof v}`; }
    } catch (e) { return { keys, hashes, anomalies, error: err(e) }; }
    return { keys, hashes, anomalies };
  };
  const histBefore = snapHistory();

  // E3-01 localStorage API capability on a dedicated non-fixture key.
  {
    const k = `${ns}api-probe`; const val = `probe-${sessionId}-中文`;
    const ev: Record<string, unknown> = {
      getItem: typeof ls.getItem, setItem: typeof ls.setItem,
      removeItem: typeof ls.removeItem, length: typeof ls.length,
      key: typeof ls.key };
    let ok = true;
    try {
      ev.lengthBefore = ls.length;
      ls.setItem(k, val);
      ev.readBack = ls.getItem(k); ev.readBackType = typeof ls.getItem(k);
      ev.lengthAfterSet = ls.length;
      let found = false;
      if (typeof ls.length === 'number' && typeof ls.key === 'function')
        for (let i = 0; i < ls.length; i++) if (ls.key(i) === k) found = true;
      ev.keyEnumerationFound = found;
      ls.removeItem(k);
      ev.afterRemove = ls.getItem(k);
      ok = ev.readBack === val && found && ev.afterRemove === null
        && typeof ls.length === 'number';
    } catch (e) { ev.error = err(e); ok = false;
      try { ls.removeItem(k); } catch (e2) { ev.cleanupError = err(e2); } }
    push('E3-01', ok ? 'PASS' : 'FAIL', ev);
  }

  // Dedicated-namespace adapter: RunStore sees fixture: keys, the real
  // storage only ever sees e3store-<id>:fixture: keys.
  const mkAdapter = (fault: { failGetKey?: string; failRemoveKey?: string;
      removeNoopKey?: string; quotaKey?: string;
      failGetAfterRemoveKey?: string } = {}): StorageAdapter => {
    const removedKeys = new Set<string>();
    return {
    set: (k, v) => { if (fault.quotaKey === k)
        throw new Error('QuotaExceededError: simulated quota (dedicated keys only)');
      ls.setItem(ns + k, v); },
    get: (k) => { if (fault.failGetKey === k)
        throw new Error('simulated get failure (dedicated keys only)');
      if (fault.failGetAfterRemoveKey === k && removedKeys.has(k))
        throw new Error('simulated post-delete read-back failure (dedicated keys only)');
      return ls.getItem(ns + k); },
    remove: (k) => { if (fault.failRemoveKey === k) { ls.removeItem(ns + k);
        removedKeys.add(k);
        throw new Error('simulated remove threw after acting (dedicated keys only)'); }
      if (fault.removeNoopKey === k) return;
      ls.removeItem(ns + k); removedKeys.add(k); },
    keys: () => { const out: string[] = [];
      if (typeof ls.length !== 'number' || typeof ls.key !== 'function')
        throw new Error('length/key(i) unavailable');
      for (let i = 0; i < ls.length; i++) { const k = ls.key(i);
        if (typeof k === 'string' && k.startsWith(ns)) out.push(k.slice(ns.length)); }
      return out; },
    }; };
  const mkArtifacts = (): BackupArtifactAdapter & { files: Map<string, string> } => {
    const files = new Map<string, string>();
    return { files, write: (id, t) => { files.set(id, t); },
      read: (id) => files.get(id) ?? null };
  };
  const seed = (store: RunStore) => { store.save('e3a', 'alpha-中文');
    store.save('e3b', 'beta'); };
  // Dedicated-key cleanup with independent post-delete verification:
  // enumerate, remove, then re-enumerate + per-key read-back. Keys are
  // classified removed / residual / unknown; an exception is never
  // swallowed into a success claim.
  interface ClearResult { removed: string[]; residual: string[];
    unknown: string[]; errors: Record<string, string>;
    enumerationError?: string }
  const enumerateNs = (): { keys: string[]; error?: string;
      anomalyError?: string } => {
    if (typeof ls.length !== 'number' || typeof ls.key !== 'function')
      return { keys: [], error: 'length/key(i) unavailable' };
    const ks: string[] = []; const anomalies: string[] = [];
    try { for (let i = 0; i < ls.length; i++) { const k = ls.key(i);
        if (k === null) anomalies.push(`${i}:null`);
        else if (typeof k !== 'string') anomalies.push(`${i}:non-string:${typeof k}`);
        else if (k.startsWith(ns)) ks.push(k); } }
    catch (e) { return { keys: ks, error: err(e) }; }
    return { keys: ks.sort(),
      anomalyError: anomalies.length
        ? `enumeration anomalies at ${anomalies.join(',')}` : undefined };
  };
  const clearNsVerified = (): ClearResult => {
    const before = enumerateNs();
    const errors: Record<string, string> = {};
    if (before.error) return { removed: [], residual: [],
      unknown: before.keys, errors, enumerationError: before.error };
    for (const k of before.keys) {
      try { ls.removeItem(k); } catch (e) { errors[k] = err(e); } }
    const after = enumerateNs();
    const removed: string[] = []; const residual: string[] = [];
    const unknown: string[] = [];
    for (const k of before.keys) {
      let v: string | null;
      try { v = ls.getItem(k); }
      catch (e) { unknown.push(k); errors[k] = errors[k] ?? err(e); continue; }
      if (v === null && !after.keys.includes(k) && !after.error
        && !after.anomalyError) removed.push(k);
      else if (v !== null || after.keys.includes(k)) residual.push(k);
      else unknown.push(k); }
    return { removed, residual, unknown, errors,
      enumerationError: [before.anomalyError, after.anomalyError, after.error]
        .filter(Boolean).join('; ') || undefined };
  };
  const interCaseClearFailures: ClearResult[] = [];
  const clearNs = () => { const r = clearNsVerified();
    if (r.residual.length || r.unknown.length || r.enumerationError)
      interCaseClearFailures.push(r); };

  // E3-02 enumeration + per-key read-back (dedicated namespace), plus
  // read-only real-history enumeration evidence. Decoy non-fixture key
  // inside the namespace must be excluded by backupHistory().
  let manualBackupText = '';
  {
    const store = new RunStore(mkAdapter());
    seed(store);
    ls.setItem(`${ns}decoy-not-fixture`, 'decoy');
    const b = store.backupHistory();
    const keys = b.entries.map(e => e.key).sort();
    const ok = b.ok && keys.join() === 'fixture:e3a,fixture:e3b'
      && b.entries.every(e => e.bytes === utf8Bytes(e.value))
      && !b.backupText.includes('decoy');
    manualBackupText = b.ok ? b.backupText : '';
    push('E3-02', !ok ? 'FAIL'
      : histBefore.error || histBefore.anomalies.length ? 'UNVERIFIED' : 'PASS', {
      dedicatedBackupOk: b.ok, backupId: b.backupId ?? null,
      entries: b.entries.map(e => ({ key: e.key, bytes: e.bytes })),
      sha256: b.sha256 ?? null, decoyExcluded: !b.backupText.includes('decoy'),
      historyKeysEnumeratedReadOnly: histBefore.keys.length,
      historyEnumerationError: histBefore.error ?? null,
      historyEnumerationAnomalies: histBefore.anomalies });
    // E3-03 MANUAL: text emitted for human file save; in-Creator
    // read-back verification cannot be proven here.
    push('E3-03', 'UNVERIFIED', { mode: 'MANUAL',
      backupId: b.backupId ?? null, sha256: b.sha256 ?? null,
      bytes: b.bytes ?? null,
      note: 'save MANUAL-BACKUP text to a file, return file+log; ' +
        'external read-back SHA256 comparison required; cleanup inside ' +
        'Creator without fresh file read-back is forbidden' });
    // Decoy removal failure is not swallowed: the key stays in the
    // namespace and final E3-RESIDUAL-CLEANUP classifies it.
    try { ls.removeItem(`${ns}decoy-not-fixture`); } catch (e) { void e; }
  }

  clearNs();
  // E3-04 AUTO unavailable in Creator (no artifact adapter injected).
  {
    const store = new RunStore(mkAdapter()); seed(store);
    const b = store.backupHistory();
    const auto = b.backupId ? store.saveAndVerifyBackup(b.backupId, 'e3-auto-art')
      : { ok: false, reason: 'no backup' };
    const clean = store.cleanupHistory(b, { exported: true, sha256: b.sha256 });
    const remain = ls.getItem(`${ns}fixture:e3a`) !== null;
    push('E3-04', !auto.ok && !clean.ok && remain ? 'PASS' : 'FAIL', {
      autoOk: auto.ok, autoReason: auto.reason ?? null,
      cleanupWithoutArtifactOk: clean.ok, dedicatedKeysRemain: remain,
      note: 'localStorage itself is not an independent artifact store' });
  }

  clearNs();
  // E3-05 quota eviction protection (simulated quota, dedicated keys).
  {
    const ev: Record<string, unknown> = { simulatedQuota: true };
    // (a) unverified export + quota failure: zero eviction.
    const s1 = new RunStore(mkAdapter({ quotaKey: 'fixture:e3new' }));
    seed(s1); const text1 = s1.exportBatch();
    ev.unverifiedConfirm = s1.confirmExportSaved(sha256Hex(text1),
      s1.pendingExportBatchId ?? '');
    ev.quotaSave = s1.save('e3new', 'new-run');
    ev.oldKeysRemainAfterUnverified = ls.getItem(`${ns}fixture:e3a`) !== null
      && ls.getItem(`${ns}fixture:e3b`) !== null;
    // (b) simulated AUTO verified, artifact then deleted: no eviction.
    const art = mkArtifacts();
    const s2 = new RunStore(mkAdapter({ quotaKey: 'fixture:e3new2' }), art);
    s2.save('e3c', 'gamma'); s2.exportBatch();
    const bid = s2.pendingExportBatchId ?? '';
    ev.simulatedAutoVerify = s2.saveAndVerifyExport(bid, 'e3-export-art');
    ev.simulatedAutoConfirm = s2.confirmExportSaved(
      sha256Hex(art.files.get('e3-export-art') ?? ''), bid);
    art.files.delete('e3-export-art');
    ev.quotaSaveAfterArtifactDeleted = s2.save('e3new2', 'new2');
    ev.keyRemainsAfterArtifactDeleted = ls.getItem(`${ns}fixture:e3c`) !== null;
    const ok = ev.oldKeysRemainAfterUnverified === true
      && ev.keyRemainsAfterArtifactDeleted === true;
    push('E3-05', ok ? 'PASS' : 'FAIL', { ...ev,
      note: 'real Creator quota + real AUTO artifact path UNVERIFIED; ' +
        'simulated fault injection on dedicated keys only' });
  }

  clearNs();
  // E3-06 cleanup removed/notRemoved/unknown (simulated artifact +
  // dedicated fault injection; real-storage abnormal paths UNVERIFIED).
  {
    const cases: Record<string, unknown> = {}; let ok = true;
    const runCase = (name: string, fault: Parameters<typeof mkAdapter>[0],
        expect: string) => {
      clearNs();
      const art = mkArtifacts();
      const store = new RunStore(mkAdapter(fault), art);
      store.save('e3x', 'x-val'); store.save('e3y', 'y-val');
      const armed = { ...fault }; delete armed.failGetKey;
      const store2 = new RunStore(mkAdapter(armed), art);
      void store;
      store2.save('e3x', 'x-val'); store2.save('e3y', 'y-val');
      const b = store2.backupHistory();
      const v = b.backupId ? store2.saveAndVerifyBackup(b.backupId, `art-${name}`)
        : { ok: false };
      if (fault.failGetKey) armed.failGetKey = fault.failGetKey;
      const c = store2.cleanupHistory(b);
      const disjoint = new Set([...c.removed, ...c.notRemoved, ...c.unknown]).size
        === c.removed.length + c.notRemoved.length + c.unknown.length;
      const pass = v.ok && disjoint && (expect === 'unknown'
        ? c.unknown.length > 0 && !c.ok
        : expect === 'notRemoved' ? c.notRemoved.length > 0 && !c.ok
        : c.ok && c.removed.length === 2);
      ok = ok && pass;
      const remains = (k: string): boolean | null => {
        try { return ls.getItem(k) !== null; } catch (e) { void e; return null; } };
      cases[name] = { verifyOk: v.ok, result: c, disjoint, pass,
        xRemains: remains(`${ns}fixture:e3x`),
        yRemains: remains(`${ns}fixture:e3y`) };
      // restore dedicated keys for next case / final residual accounting
      ls.setItem(`${ns}fixture:e3x`, 'x-val'); ls.setItem(`${ns}fixture:e3y`, 'y-val');
    };
    runCase('normal', {}, 'removed');
    runCase('removeNoop', { removeNoopKey: 'fixture:e3x' }, 'notRemoved');
    runCase('removeThrewAfterActing', { failRemoveKey: 'fixture:e3x' }, 'removed');
    runCase('preReadFail', { failGetKey: 'fixture:e3y' }, 'unknown');
    // postDeleteReadFail: pre-delete read-back succeeds, remove acts,
    // post-delete read-back throws -> unknown, stop, whole batch fails.
    runCase('postDeleteReadFail',
      { failGetAfterRemoveKey: 'fixture:e3x' }, 'unknown');
    const pd = cases.postDeleteReadFail as { result: { ok: boolean;
        removed: string[]; notRemoved: string[]; unknown: string[] };
      xRemains: boolean; yRemains: boolean; pass: boolean };
    const pdOk = pd.result.ok === false
      && pd.result.unknown.join() === 'fixture:e3x'
      && pd.result.notRemoved.join() === 'fixture:e3y'
      && pd.result.removed.length === 0
      && pd.xRemains === false && pd.yRemains === true;
    pd.pass = pd.pass && pdOk; ok = ok && pdOk;
    (cases.postDeleteReadFail as Record<string, unknown>).stoppedAfterUnknown
      = pd.yRemains === true;
    push('E3-06', ok ? 'PASS' : 'FAIL', { cases, simulatedArtifact: true,
      note: 'unknown stops deletion; real Creator abnormal-storage ' +
        'paths that cannot be safely manufactured stay UNVERIFIED' });
  }

  clearNs();
  // E3-07 restore dedicated keys from verified (simulated) artifact.
  {
    const art = mkArtifacts();
    const store = new RunStore(mkAdapter(), art);
    seed(store);
    const b = store.backupHistory();
    const v = b.backupId ? store.saveAndVerifyBackup(b.backupId, 'art-restore')
      : { ok: false };
    ls.setItem(`${ns}fixture:e3a`, 'corrupted');
    const r = store.restoreHistory(b);
    const ok = v.ok && r.ok && ls.getItem(`${ns}fixture:e3a`) === 'alpha-中文'
      && ls.getItem(`${ns}fixture:e3b`) === 'beta';
    push('E3-07', ok ? 'PASS' : 'FAIL', { verifyOk: v.ok, restore: r,
      simulatedArtifact: true,
      note: 'MANUAL restore inside Creator UNVERIFIED (needs fresh file read-back)' });
  }

  // Residual dedicated keys: remove only this probe's own namespace
  // keys, then independently re-enumerate + per-key read-back and
  // classify removed / residual / unknown. Cleanup failure is never
  // reported as success.
  const finalClear = clearNsVerified();
  const residualKeys = [...finalClear.residual, ...finalClear.unknown];
  const clearOk = !finalClear.enumerationError
    && finalClear.residual.length === 0 && finalClear.unknown.length === 0
    && interCaseClearFailures.length === 0;
  push('E3-RESIDUAL-CLEANUP',
    clearOk ? 'PASS' : finalClear.unknown.length || finalClear.enumerationError
      || interCaseClearFailures.some(r => r.unknown.length || r.enumerationError)
      ? 'UNVERIFIED' : 'FAIL', {
      removed: finalClear.removed, residual: finalClear.residual,
      unknown: finalClear.unknown, errors: finalClear.errors,
      enumerationError: finalClear.enumerationError ?? null,
      interCaseClearFailures });
  const histAfter = snapHistory();
  const histUnchanged = !histBefore.error && !histAfter.error
    && histBefore.anomalies.length === 0 && histAfter.anomalies.length === 0
    && histBefore.keys.join() === histAfter.keys.join()
    && histBefore.keys.every(k => histBefore.hashes[k] === histAfter.hashes[k]);
  push('E3-HISTORY-UNCHANGED', histUnchanged ? 'PASS' : 'UNVERIFIED', {
    historyKeysBefore: histBefore.keys.length,
    historyKeysAfter: histAfter.keys.length,
    historyKeyHashesBefore: histBefore.hashes,
    historyKeyHashesAfter: histAfter.hashes,
    hashesEqual: histUnchanged,
    historyEnumerationAnomaliesBefore: histBefore.anomalies,
    historyEnumerationAnomaliesAfter: histAfter.anomalies,
    historySnapshotComplete: !histBefore.error && !histAfter.error
      && histBefore.anomalies.length === 0 && histAfter.anomalies.length === 0,
    residualDedicatedKeysRemoved: finalClear.removed,
    residualDedicatedKeysRemaining: residualKeys });
  return { rows, manualBackupText, residualKeys };
}
