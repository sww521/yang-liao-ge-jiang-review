// 006 C项 verifier: Git diff set == changed-list set, and
// changed-list set minus the self-referential SHA manifest ==
// SHA manifest set; sizes/hashes recomputed. Any漏项/重复/路径/
// 大小/哈希错误 exit 1. Modes: --staged (pre-commit, baseline..index)
// or --head (post-commit, baseline..HEAD, hashes from HEAD blobs).
// Fault injection: --inject-drop|--inject-duplicate|--inject-badhash
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const BASELINE = '32508191f856e538504a5d42ee8e3d02a2f13d43';
const repo = new URL('../../../../', import.meta.url).pathname;
const ev = 'reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/';
const mode = process.argv.includes('--head') ? 'head' : 'staged';
const inject = process.argv.find(a => a.startsWith('--inject-'));
const git = (...a) => execFileSync('git', a, { cwd: repo, encoding: 'utf8' });
const gitBuf = (...a) => execFileSync('git', a, { cwd: repo });

const raw = mode === 'head'
  ? git('diff', '--name-status', '-M', '-z', BASELINE, 'HEAD')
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
const changedLines = readFileSync(repo + ev + '006-changed-list.txt', 'utf8')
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
let shaLines = readFileSync(repo + ev + '006-changed-files-sha256.txt', 'utf8')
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
const selfPath = ev + '006-changed-files-sha256.txt';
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
  const buf = mode === 'head' ? gitBuf('show', `HEAD:${path}`) : readFileSync(repo + path);
  const h = createHash('sha256').update(buf).digest('hex');
  if (h !== e.sha) bad('hash mismatch ' + path);
  if (buf.length !== Number(e.size)) bad('size mismatch ' + path);
}
console.log(`SHA-VERIFY mode=${mode} gitDiff=${gitEntries.size} changedList=${changedSet.size} manifest=${shaSet.size} selfExcluded=1 fail=${fail}${inject ? ' inject=' + inject : ''}`);
process.exit(fail ? 1 : 0);
