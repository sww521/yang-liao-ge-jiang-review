// 006 C项 / 007 B项 verifier: Git diff set == changed-list set,
// and changed-list set minus the self-referential SHA manifest ==
// SHA manifest set; sizes/hashes recomputed. Any漏项/重复/路径/
// 大小/哈希错误 exit 1. Modes: --staged (pre-commit,
// baseline..index, working-tree files) or --head (post-commit,
// baseline..target, changed-list/manifest/blobs all read from the
// target commit object, so the result is reproducible from any
// later HEAD). --target=<sha> defaults to HEAD; 007 archives the
// 006 final-HEAD verification as --head --target=c05ff1aa... .
// --round=006 (default) | --round=007 (baseline = 006 final HEAD).
// Fault injection: --inject-drop|--inject-duplicate|--inject-badhash
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const ROUND = (process.argv.find(a => a.startsWith('--round=')) || '--round=006').slice(8);
const BASELINES = { '006': '32508191f856e538504a5d42ee8e3d02a2f13d43',
  '007': 'c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3' };
const BASELINE = BASELINES[ROUND];
if (!BASELINE) { console.error('unknown round ' + ROUND); process.exit(1); }
const TARGET = (process.argv.find(a => a.startsWith('--target=')) || '--target=HEAD').slice(9);
const repo = new URL('../../../../', import.meta.url).pathname;
const ev = 'reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/';
const mode = process.argv.includes('--head') ? 'head' : 'staged';
const inject = process.argv.find(a => a.startsWith('--inject-'));
const git = (...a) => execFileSync('git', a, { cwd: repo, encoding: 'utf8' });
const gitBuf = (...a) => execFileSync('git', a, { cwd: repo });

const raw = mode === 'head'
  ? git('diff', '--name-status', '-M', '-z', BASELINE, TARGET)
  : git('diff', '--name-status', '-M', '-z', BASELINE, '--cached');
const parts = raw.split('\0').filter(Boolean);
const gitEntries = new Map();
for (let i = 0; i < parts.length;) {
  const status = parts[i++];
  if (status.startsWith('R') || status.startsWith('C')) {
    const from = parts[i++], to = parts[i++];
    gitEntries.set(to, { status: status[0], from });
  } else gitEntries.set(parts[i++], { status });
}
let fail = 0;
const bad = m => { fail++; console.log('FAIL', m); };

// changed-list set
const readEv = f => mode === 'head'
  ? git('show', `${TARGET}:${ev}${f}`)
  : readFileSync(repo + ev + f, 'utf8');
const changedLines = readEv(ROUND + '-changed-list.txt')
  .trim().split('\n').filter(Boolean);
const changedSet = new Map();
for (const l of changedLines) {
  const [status, rest] = l.split('\t');
  const path = rest.includes(' -> ') ? rest.split(' -> ')[1] : rest;
  if (changedSet.has(path)) bad('changed-list duplicate ' + path);
  changedSet.set(path, status);
}
for (const p of gitEntries.keys()) if (!changedSet.has(p)) bad('changed-list missing git file ' + p);
for (const p of changedSet.keys()) if (!gitEntries.has(p)) bad('changed-list extra file ' + p);
for (const [p, e] of gitEntries)
  if (changedSet.get(p) !== e.status) bad(`status mismatch ${p} git=${e.status} list=${changedSet.get(p)}`);

// SHA manifest set
let shaLines = readEv(ROUND + '-changed-files-sha256.txt')
  .trim().split('\n').filter(l => l && !l.startsWith('#'));
if (inject === '--inject-drop') shaLines = shaLines.slice(1);
if (inject === '--inject-duplicate') shaLines = [...shaLines, shaLines[0]];
if (inject === '--inject-badhash')
  shaLines = shaLines.map((l, i) => i === 0 ? l.replace(/ [0-9a-f]{64} /, ' ' + '0'.repeat(64) + ' ') : l);
const shaSet = new Map();
for (const l of shaLines) {
  const m = l.match(/^([A-Z]) (\S+) (\S+) (.+?)( origBlob=\S+| renamedFrom=.+)?$/);
  if (!m) { bad('unparsable manifest line ' + l); continue; }
  const [, status, size, sha, path] = m;
  if (shaSet.has(path)) bad('manifest duplicate ' + path);
  shaSet.set(path, { status, size, sha });
}
const selfPath = ev + ROUND + '-changed-files-sha256.txt';
for (const p of changedSet.keys())
  if (p !== selfPath && !shaSet.has(p)) bad('manifest missing changed file ' + p);
for (const p of shaSet.keys())
  if (!changedSet.has(p)) bad('manifest extra file ' + p);
if (shaSet.has(selfPath)) bad('manifest must exclude itself');

for (const [path, e] of shaSet) {
  if (e.status === 'D') {
    if (gitEntries.get(path)?.status !== 'D') bad('deleted entry not deleted in git ' + path);
    continue;
  }
  const buf = mode === 'head' ? gitBuf('show', `${TARGET}:${path}`) : readFileSync(repo + path);
  const h = createHash('sha256').update(buf).digest('hex');
  if (h !== e.sha) bad('hash mismatch ' + path);
  if (buf.length !== Number(e.size)) bad('size mismatch ' + path);
}
console.log(`SHA-VERIFY round=${ROUND} mode=${mode} baseline=${BASELINE} target=${mode === 'head' ? TARGET : 'staged'} gitDiff=${gitEntries.size} changedList=${changedSet.size} manifest=${shaSet.size} selfExcluded=1 fail=${fail}${inject ? ' inject=' + inject : ''}`);
process.exit(fail ? 1 : 0);
