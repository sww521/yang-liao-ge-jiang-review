// Animation clip load gate (YLJ-FORMAL-INTEGRATION-V13-E3-CLOSURE-001).
// Pure logic, no 'cc' import: ProductionAssembly supplies the real
// resources.load calls; E2 tests drive this same code with fake loaders.
// Contract: the gate settles only after every requested clip load has
// finished (success or failure). A failure is recorded per clip with its
// stage and never folded into an all-ok result.
export const EXPECTED_CLIPS = [
  'idle', 'charge', 'sprint', 'landing', 'respawn_sheepish', 'intro',
] as const;

export interface ClipLoadResult {
  name: string;
  ok: boolean;
  clip?: unknown;
  stage?: string;
  reason?: string;
}

export interface ClipSetVerdict {
  ok: boolean;
  missing: string[];
  duplicates: string[];
}

export function verifyClipSet(names: readonly string[]): ClipSetVerdict {
  const counts = new Map<string, number>();
  for (const n of names) counts.set(n, (counts.get(n) ?? 0) + 1);
  const missing = EXPECTED_CLIPS.filter((n) => !counts.has(n));
  const duplicates = [...counts.entries()].filter(([, c]) => c > 1).map(([n]) => n);
  return { ok: missing.length === 0 && duplicates.length === 0, missing, duplicates };
}

// Load every requested clip, recording each outcome. Resolves only when
// all loads have finished; result order follows `names`, not completion
// order. Never rejects: a failed load is a recorded result, so one bad
// clip cannot hide the state of the other five.
export async function loadExpectedClips(
  names: readonly string[],
  loadOne: (name: string) => Promise<unknown>,
  onResult?: (r: ClipLoadResult) => void,
): Promise<ClipLoadResult[]> {
  const jobs = names.map(async (name): Promise<ClipLoadResult> => {
    let r: ClipLoadResult;
    try {
      const clip: any = await loadOne(name);
      if (!clip) {
        r = { name, ok: false, stage: 'empty-check', reason: 'null-clip' };
      } else if (clip.name !== name) {
        r = { name, ok: false, stage: 'name-check', reason: `clip-name=${String(clip.name)}` };
      } else {
        r = { name, ok: true, clip };
      }
    } catch (e) {
      r = { name, ok: false, stage: 'load', reason: 'load-exception' };
    }
    if (onResult) onResult(r);
    return r;
  });
  return Promise.all(jobs);
}

// Attach loaded clips that are not already present. Refuses to touch a
// component whose existing set already has duplicates, never adds the
// same clip twice, and records an addClip throw instead of swallowing it.
export function attachClipsOnce(
  existingNames: readonly string[],
  results: readonly ClipLoadResult[],
  addClip: (clip: any) => void,
): { ok: boolean; added: string[]; failures: ClipLoadResult[] } {
  const before = verifyClipSet(existingNames);
  if (before.duplicates.length > 0) {
    return {
      ok: false, added: [],
      failures: before.duplicates.map((name) => ({
        name, ok: false, stage: 'attach', reason: 'duplicate-existing',
      })),
    };
  }
  const present = new Set(existingNames);
  const added: string[] = [];
  const failures: ClipLoadResult[] = [];
  for (const r of results) {
    if (!r.ok || present.has(r.name)) continue;
    try {
      addClip(r.clip);
      present.add(r.name);
      added.push(r.name);
    } catch (e) {
      failures.push({ name: r.name, ok: false, stage: 'attach', reason: 'addClip-exception' });
    }
  }
  return { ok: failures.length === 0, added, failures };
}
