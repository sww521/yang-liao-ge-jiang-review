// 011 SHA manifest verifier: git-diff set vs manifest set, no self-reference.
// Usage: node verify-011-sha-manifest.mjs --base=<sha> [--target=<sha>|worktree] [--inject=drop|duplicate|badhash]
// Manifest format per line: <sha256>  <bytes>  <path>. Manifest excludes itself.
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
const args = Object.fromEntries(process.argv.slice(2).map(a => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? 'true']; }));
const base = args.base, target = args.target || 'worktree';
const MANIFEST = 'reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/011-sha256-manifest.txt';
const git = (...a) => execFileSync('git', a, { encoding: 'buffer' });
let diff;
if (target === 'worktree') {
  const tracked = git('diff', '--name-only', '-z', base).toString().split('\0').filter(Boolean);
  const untracked = git('ls-files', '--others', '--exclude-standard', '-z').toString().split('\0').filter(Boolean);
  diff = [...new Set([...tracked, ...untracked])];
} else {
  diff = git('diff', '--name-only', '-z', base, target).toString().split('\0').filter(Boolean);
}
const EXCLUDE = new Set([MANIFEST,
  'reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/011-sha-verify.log',
  'reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/011-final-sha-verify.log']); // self-referential logs, identity by git commit object
const expected = diff.filter(p => !EXCLUDE.has(p)).sort();
let lines = (target === 'worktree' ? readFileSync(MANIFEST, 'utf8')
  : git('show', `${target}:${MANIFEST}`).toString()).trim().split('\n').filter(Boolean);
if (args.inject === 'drop') lines = lines.slice(1);
if (args.inject === 'duplicate') lines = [...lines, lines[0]];
if (args.inject === 'badhash') lines = lines.map((l, i) => i === 0 ? '0'.repeat(64) + l.slice(64) : l);
const entries = lines.map(l => { const m = l.match(/^([0-9a-f]{64})  (\d+)  (.+)$/); return m && { sha: m[1], bytes: +m[2], path: m[3] }; });
let fail = 0; const err = s => { console.log('FAIL ' + s); fail++; };
if (entries.some(e => !e)) err('malformed manifest line');
const paths = entries.filter(Boolean).map(e => e.path);
if (new Set(paths).size !== paths.length) err('duplicate manifest entries');
for (const p of expected) if (!paths.includes(p)) err('missing from manifest: ' + p);
for (const p of paths) if (!expected.includes(p)) err('extra in manifest: ' + p);
for (const e of entries.filter(Boolean)) {
  let data;
  try { data = target === 'worktree' ? readFileSync(e.path) : git('show', `${target}:${e.path}`); }
  catch { err('unreadable: ' + e.path); continue; }
  const sha = createHash('sha256').update(data).digest('hex');
  if (sha !== e.sha) err(`sha mismatch: ${e.path}`);
  if (data.length !== e.bytes) err(`bytes mismatch: ${e.path} manifest=${e.bytes} actual=${data.length}`);
}
console.log(`011-SHA-VERIFY base=${base} target=${target} gitDiff=${diff.length} expected=${expected.length} manifest=${paths.length} selfExcluded=${diff.length-expected.length} fail=${fail}`);
process.exit(fail ? 1 : 0);
