// 006 C项 / 007 B项: generate changed-list + SHA256 manifest from
// the actual Git diff (baseline..staged). The SHA manifest excludes
// ONLY itself (self-reference); every other changed file is
// covered, deletions record the original Git blob id.
// --round=006 (default, baseline 32508191) | --round=007
// (baseline c05ff1aa) | --round=008 (baseline 07703bc0)
// | --round=009 (baseline 2863b20f).
// 008: D entries record the original blob's real size+sha256.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const ROUND = (process.argv.find(a => a.startsWith('--round=')) || '--round=006').slice(8);
const BASELINES = { '006': '32508191f856e538504a5d42ee8e3d02a2f13d43',
  '007': 'c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3',
  '008': '07703bc04059e79fc847701c381df66ed6dfc0ad',
  '009': '2863b20f5560c4bf74d3e19a4bb18f1ea162b5d2' };
const BASELINE = BASELINES[ROUND];
if (!BASELINE) { console.error('unknown round ' + ROUND); process.exit(1); }
const repo = new URL('../../../../', import.meta.url).pathname;
const git = (...a) => execFileSync('git', a, { cwd: repo, encoding: 'utf8' });
const raw = git('diff', '--name-status', '-M', '-z', BASELINE, '--cached');
const parts = raw.split('\0').filter(Boolean);
const entries = [];
for (let i = 0; i < parts.length;) {
  const status = parts[i++];
  if (status.startsWith('R') || status.startsWith('C')) {
    const from = parts[i++], to = parts[i++];
    entries.push({ status: status[0], from, path: to });
  } else entries.push({ status, path: parts[i++] });
}
entries.sort((x, y) => x.path.localeCompare(y.path));
const ev = 'reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/';
const changedList = entries.map(e =>
  e.from ? `${e.status}\t${e.from} -> ${e.path}` : `${e.status}\t${e.path}`).join('\n') + '\n';
writeFileSync(repo + ev + ROUND + '-changed-list.txt', changedList);
const lines = [`# ${ROUND} SHA256 manifest baseline=${BASELINE} diff=baseline..staged`,
  `# self-reference exclusion: ${ev}${ROUND}-changed-files-sha256.txt (this file) only`];
for (const e of entries) {
  if (e.path === ev + ROUND + '-changed-files-sha256.txt') continue;
  if (e.status === 'D') {
    const blob = git('rev-parse', `${BASELINE}:${e.path}`).trim();
    const buf = execFileSync('git', ['cat-file', 'blob', blob], { cwd: repo });
    lines.push(`D ${buf.length} ${createHash('sha256').update(buf).digest('hex')} ${e.path} origBlob=${blob}`);
  } else {
    const buf = readFileSync(repo + e.path);
    lines.push(`${e.status} ${buf.length} ${createHash('sha256').update(buf).digest('hex')} ${e.path}` +
      (e.from ? ` renamedFrom=${e.from}` : ''));
  }
}
writeFileSync(repo + ev + ROUND + '-changed-files-sha256.txt', lines.join('\n') + '\n');
console.log(`SHA-MANIFEST-GENERATED gitDiff=${entries.length} manifestLines=${lines.length - 2} selfExcluded=1`);
