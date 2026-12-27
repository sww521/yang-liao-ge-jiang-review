// 009 unified gate: one command, full raw evidence.
// A: deleted-object cat-file-unreadable true-branch injection
// (identity correct) + the other three anomalies, each distinct.
// B: 008 final-HEAD SHA verification and its three manifest
// injections archived persistently; this round's final verify
// result is written into 009-sha-verify.log (not stdout only),
// with log/manifest generation order avoiding self-reference.
// Regressions 12/15/12/57, 009 manifest baseline=2863b20f.
import { spawnSync, execFileSync } from 'node:child_process';
import { writeFileSync, readFileSync, mkdtempSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const BASELINE = '2863b20f5560c4bf74d3e19a4bb18f1ea162b5d2'; // 008 final HEAD
const repo = new URL('../../../../', import.meta.url).pathname;
const ev = 'reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat/';
const git = (...a) => execFileSync('git', a, { cwd: repo, encoding: 'utf8' }).trim();
let unified = '', failures = 0;
const say = s => { unified += s + '\n'; console.log(s); };
function step(name, cmd, args, logFile, expectExit = 0) {
  const r = spawnSync(cmd, args, { cwd: repo, encoding: 'utf8' });
  const out = (r.stdout || '') + (r.stderr || '');
  if (logFile) writeFileSync(repo + ev + logFile,
    `$ ${cmd} ${args.join(' ')}\ncwd=${repo}\n${out}exit=${r.status}\n`);
  say(`--- ${name}: $ ${cmd} ${args.join(' ')}`);
  say(out.trimEnd());
  say(`--- ${name} exit=${r.status} expected=${expectExit}`);
  if (r.status !== expectExit) failures++;
  return r;
}
say('009 UNIFIED GATE');
say(`command=node ${ev}run-009-gate.mjs`);
say(`cwd=${repo}`);
say(`node=${process.version} platform=${process.platform} arch=${process.arch}`);
say(`baselineHEAD=${BASELINE}`);
say(`execHEAD=${git('rev-parse', 'HEAD')}`);

// red on 008 baseline: --inject-del-unreadable was identity
// mismatch in disguise (never hit the unreadable branch), and no
// persistent 008 final-HEAD verification archive in the tree.
const tmp = mkdtempSync(join(tmpdir(), 'gate009-'));
writeFileSync(join(tmp, 'red.mjs'),
  `import {execFileSync,spawnSync} from 'node:child_process';\n` +
  `import {writeFileSync} from 'node:fs';\n` +
  `const baseVer=execFileSync('git',['show','${BASELINE}:${ev}verify-sha-manifest-006.mjs'],{cwd:${JSON.stringify(repo)},encoding:'utf8'});\n` +
  `writeFileSync(${JSON.stringify(repo)}+'${ev}.baseline-verifier-tmp.mjs',baseVer);\n` +
  `const r=spawnSync(process.execPath,['${ev}.baseline-verifier-tmp.mjs','--head','--target=c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3','--inject-del-unreadable'],{cwd:${JSON.stringify(repo)},encoding:'utf8'});\n` +
  `execFileSync('rm',['-f',${JSON.stringify(repo)}+'${ev}.baseline-verifier-tmp.mjs']);\n` +
  `const out=(r.stdout||'')+(r.stderr||'');\n` +
  `const disguised=out.includes('origBlob mismatch')&&!out.includes('object unreadable');\n` +
  `let archiveMissing=false; try{execFileSync('git',['show','${BASELINE}:${ev}009-final-head-008-sha-verify.log'],{cwd:${JSON.stringify(repo)}});}catch{archiveMissing=true;}\n` +
  `console.log('008 baseline unreadableDisguisedAsMismatch='+disguised+' finalHead008ArchiveMissing='+archiveMissing);\n` +
  `console.log(disguised&&archiveMissing?'RED unreadable branch never hit + 008 final archive missing':'GREEN');\n` +
  `process.exit(disguised&&archiveMissing?1:0);\n`);
step('RED-BASELINE-UNREADABLE-DISGUISE', process.execPath, [join(tmp, 'red.mjs')], '009-red-baseline.log', 1);

step('PRODUCTION-DIAGNOSTIC', process.execPath,
  [ev + 'verify-production-diagnostic.mjs'], '009-production-diagnostic.log');
step('INPUT-EVENT-CHAIN', process.execPath,
  [ev + 'verify-input-event-chain.mjs'], '009-input-event-chain.log');
step('OLD-BEHAVIOR-13', process.execPath,
  [ev + 'verify-diagnostic-behavior.mjs'], '009-old-behavior.log');
step('LOG-EXPORT', process.execPath,
  ['reports/FORMAL-INTEGRATION-V14-001/tests-v14/log-export-e2-test.mjs'], '009-log-export.log');
step('E2-57', process.execPath,
  ['reports/FORMAL-INTEGRATION-V14-001/tests-v14/closure003-v3-e2-test.mjs'], '009-e2.log');

// mutation / fault injection: removing a gate check must flip result
const gateSrc = readFileSync(repo + 'reports/FORMAL-INTEGRATION-V14-001/project/assets/scripts/d1/BuildGate.ts', 'utf8');
writeFileSync(join(tmp, 'BuildGate-mutant.ts'),
  gateSrc.replace("if(actualTarget!=='wechatgame')", "if(false)"));
writeFileSync(join(tmp, 'mutant.mjs'),
  `const {resolveBuildGate}=await import(${JSON.stringify(join(tmp, 'BuildGate-mutant.ts'))});\n` +
  `const r=resolveBuildGate('E4-ReleaseDiagnostic',{target:'E4-ReleaseDiagnostic',diagnostic:true},'web');\n` +
  `console.log('mutant(no target check) E4+web diagnostic='+r.diagnostic);\n` +
  `process.exit(r.diagnostic?0:1);\n`);
step('MUTATION-TARGET-CHECK-REMOVED', process.execPath, [join(tmp, 'mutant.mjs')],
  '009-negative-injection.log');

// formal isolation + frozen config checks
const iso = spawnSync('bash', ['-c',
  `set -e; cd ${repo}reports/FORMAL-INTEGRATION-V14-001; ` +
  `test ! -e project/assets/scripts/d1/E4Assembly.ts; ` +
  `test ! -e project/assets/scripts/d1/BuildIdentity.ts; ` +
  `test ! -e project/assets/scripts/d1/DiagnosticSwitch.ts; ` +
  `! grep -q "BuildIdentity\\|DiagnosticSwitch" project/assets/scripts/d1/ProductionAssembly.ts; ` +
  `grep -q "entryIdentity():unknown{return 'formal';}" project/assets/scripts/d1/ProductionAssembly.ts; ` +
  `grep -rq "topHit:null" project/assets/scripts/production/ project/assets/scripts/d1/ProductionAssembly.ts; ` +
  `unzip -l V14-E4-WX-v9-E4-ReleaseDiagnostic.zip | grep -q E4Integration.scene; ` +
  `unzip -l V14-E4-WX-v9-E4-ReleaseDiagnostic.zip | grep -q E4Assembly.ts; ` +
  `! unzip -l V14-E4-WX-v9-E4-ReleaseDiagnostic.zip | grep -q "BuildIdentity\\|DiagnosticSwitch"; ` +
  `! grep -q 'comp\.uiTap' evidence/e4-wechat/verify-production-diagnostic.mjs evidence/e4-wechat/verify-input-event-chain.mjs; ` +
  `echo ISOLATION-OK; sha256sum V14-E4-WX-v7-E4-ReleaseDiagnostic.zip V14-E4-WX-v8-E4-ReleaseDiagnostic.zip V14-E4-WX-v9-E4-ReleaseDiagnostic.zip; ls -l V14-E4-WX-v9-E4-ReleaseDiagnostic.zip`],
  { encoding: 'utf8' });
say('--- ISOLATION'); say(((iso.stdout || '') + (iso.stderr || '')).trimEnd());
say(`--- ISOLATION exit=${iso.status} expected=0`);
if (iso.status !== 0) failures++;
writeFileSync(repo + ev + '009-isolation.log',
  `$ isolation checks (see run-009-gate.mjs)\ncwd=${repo}\n${iso.stdout || ''}${iso.stderr || ''}exit=${iso.status}\n`);

// B项: 006 final-HEAD SHA verification, archived as its own log.
// --head --target=c05ff1aa reads diff/list/manifest/blobs from the
// c05 commit object (43 changes / 42 hashes / 1 self-exclusion),
// so archiving this log in the 009 commit cannot break the
// verified commit's hash consistency, and anyone can rerun the
// exact command from any later HEAD. Distinct from the 006
// --staged historical result in 006-sha-verify.log.
step('FINAL-HEAD-SHA-008', process.execPath,
  [ev + 'verify-sha-manifest-006.mjs', '--round=008', '--head', '--target=' + BASELINE],
  '009-final-head-008-sha-verify.log');
writeFileSync(repo + ev + '009-final-head-008-sha-verify.log',
  `009 B项 008 final-HEAD SHA verification archive\n` +
  `verifiedCommit=${BASELINE} (008 final HEAD)\n` +
  `baseline008=07703bc04059e79fc847701c381df66ed6dfc0ad\n` +
  `node=${process.version} platform=${process.platform} arch=${process.arch}\n` +
  `note=--head result on the 008 final commit object, archived in ` +
  `009 (008's own final verify previously existed only in terminal/` +
  `delivery output). Rerun from ` +
  `any later HEAD with the command below; diff/list/manifest/blobs ` +
  `are read from the target commit, so this archive log (added in ` +
  `the 009 commit) does not alter the verified commit.\n` +
  readFileSync(repo + ev + '009-final-head-008-sha-verify.log', 'utf8'));

// regression: 006 four deleted files, original-object verification.
step('DELETED-OBJECTS-006', process.execPath,
  [ev + 'verify-sha-manifest-006.mjs', '--head',
   '--target=c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3'],
  '009-deleted-objects-verify.log');
writeFileSync(repo + ev + '009-deleted-objects-verify.log',
  `009 regression deleted-file original-object verification (006 four files)\n` +
  `files=BuildIdentity.ts,BuildIdentity.ts.meta,DiagnosticSwitch.ts,DiagnosticSwitch.ts.meta\n` +
  `node=${process.version} platform=${process.platform} arch=${process.arch}\n` +
  readFileSync(repo + ev + '009-deleted-objects-verify.log', 'utf8'));
// A项 four distinct deleted-object anomalies: each exit 1.
{
  let injLog = '', injFail = 0;
  for (const inj of ['--inject-del-missing-origblob', '--inject-del-bad-origblob',
                     '--inject-del-bad-size', '--inject-del-catfile-unreadable']) {
    const r = spawnSync(process.execPath,
      [ev + 'verify-sha-manifest-006.mjs', '--head',
       '--target=c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3', inj],
      { cwd: repo, encoding: 'utf8' });
    injLog += `$ node ${ev}verify-sha-manifest-006.mjs --head --target=c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3 ${inj}\n` +
      ((r.stdout || '') + (r.stderr || '')) + `exit=${r.status} expected=1\n`;
    say(`--- DEL-INJECT ${inj} exit=${r.status} expected=1`);
    if (r.status !== 1) injFail++;
  }
  writeFileSync(repo + ev + '009-deleted-injection.log',
    `cwd=${repo}\nnode=${process.version}\n` + injLog);
  if (injFail) failures += injFail;
}

// A项 independent unreadable-branch log (full context).
{
  const r = spawnSync(process.execPath,
    [ev + 'verify-sha-manifest-006.mjs', '--head',
     '--target=c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3',
     '--inject-del-catfile-unreadable'], { cwd: repo, encoding: 'utf8' });
  writeFileSync(repo + ev + '009-deleted-unreadable.log',
    `009 A项 deleted-object cat-file unreadable true-branch injection\n` +
    `note=origBlob identity kept correct (=baseline blob); failure ` +
    `simulated at cat-file read stage (test-only). Branch hit must ` +
    `be 'deleted origBlob object unreadable', not identity mismatch.\n` +
    `$ node ${ev}verify-sha-manifest-006.mjs --head --target=c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3 --inject-del-catfile-unreadable\n` +
    `cwd=${repo}\nnode=${process.version} platform=${process.platform} arch=${process.arch}\n` +
    ((r.stdout || '') + (r.stderr || '')) + `exit=${r.status} expected=1\n`);
  say(`--- DEL-UNREADABLE-BRANCH exit=${r.status} expected=1`);
  if (r.status !== 1 || !(r.stdout || '').includes('deleted origBlob object unreadable')) failures++;
}
// B项: three 008 manifest negative injections, archived.
{
  let log = '', bad = 0;
  for (const inj of ['--inject-drop', '--inject-duplicate', '--inject-badhash']) {
    const r = spawnSync(process.execPath,
      [ev + 'verify-sha-manifest-006.mjs', '--round=008', '--head',
       '--target=' + BASELINE, inj], { cwd: repo, encoding: 'utf8' });
    log += `$ node ${ev}verify-sha-manifest-006.mjs --round=008 --head --target=${BASELINE} ${inj}\n` +
      ((r.stdout || '') + (r.stderr || '')) + `exit=${r.status} expected=1\n`;
    say(`--- MANIFEST008-INJECT ${inj} exit=${r.status} expected=1`);
    if (r.status !== 1) bad++;
  }
  writeFileSync(repo + ev + '009-manifest008-injection.log',
    `009 B项 008 manifest negative injections archive\ncwd=${repo}\nnode=${process.version}\n` + log);
  if (bad) failures += bad;
}

// stage scoped set, manifest + verify (two iterations, see header)
writeFileSync(repo + ev + '009-unified-gate.log', unified +
  `--- SHA verify iteration1 + final verify archived in 009-sha-verify.log\n`);
const scoped = ['CURRENT-STATUS.md',
  'reports/FORMAL-INTEGRATION-V14-001/10-E4微信验证准备与操作说明.md',
  'reports/FORMAL-INTEGRATION-V14-001/project/assets/scripts/d1',
  'reports/FORMAL-INTEGRATION-V14-001/tests-v14/log-export-e2-test.mjs',
  'reports/FORMAL-INTEGRATION-V14-001/tests-v14/closure003-v3-e2-test.mjs',
  'reports/FORMAL-INTEGRATION-V14-001/evidence/e4-wechat'];
execFileSync('git', ['add', '-A', '--', ...scoped], { cwd: repo });
// manifest files must exist+be staged before generation so the git
// diff they describe includes themselves (sha manifest self-excluded
// from hashing only, still listed in changed-list)
for (const f of ['009-changed-list.txt', '009-changed-files-sha256.txt', '009-sha-verify.log', '009-deleted-unreadable.log', '009-manifest008-injection.log'])
  if (!existsSync(repo + ev + f)) writeFileSync(repo + ev + f, '');
execFileSync('git', ['add', '-A', '--', ev + '009-changed-list.txt', ev + '009-changed-files-sha256.txt', ev + '009-sha-verify.log'], { cwd: repo });
step('SHA-MANIFEST-GEN-1', process.execPath, [ev + 'make-sha-manifest.mjs', '--round=009'], null);
execFileSync('git', ['add', '-A', '--', ev + '009-changed-list.txt', ev + '009-changed-files-sha256.txt'], { cwd: repo });
const v1 = spawnSync(process.execPath, [ev + 'verify-sha-manifest-006.mjs', '--round=009', '--staged'],
  { cwd: repo, encoding: 'utf8' });
writeFileSync(repo + ev + '009-sha-verify.log',
  `$ node ${ev}verify-sha-manifest-006.mjs --round=009 --staged\ncwd=${repo}\nnode=${process.version}\niteration=1\n${v1.stdout || ''}${v1.stderr || ''}exit=${v1.status}\n`);
console.log((v1.stdout || '').trimEnd(), 'iteration1 exit=' + v1.status);
if (v1.status !== 0) failures++;
execFileSync('git', ['add', '-A', '--', ev + '009-sha-verify.log'], { cwd: repo });
step('SHA-MANIFEST-GEN-2', process.execPath, [ev + 'make-sha-manifest.mjs', '--round=009'], null);
execFileSync('git', ['add', '-A', '--', ev + '009-changed-list.txt', ev + '009-changed-files-sha256.txt'], { cwd: repo });
for (const inj of ['--inject-drop', '--inject-duplicate', '--inject-badhash']) {
  const r = spawnSync(process.execPath, [ev + 'verify-sha-manifest-006.mjs', '--round=009', '--staged', inj],
    { cwd: repo, encoding: 'utf8' });
  console.log(`SHA-INJECT ${inj} exit=${r.status} expected=1`);
  console.log(((r.stdout || '') + (r.stderr || '')).trimEnd());
  if (r.status !== 1) failures++;
}
const v2 = spawnSync(process.execPath, [ev + 'verify-sha-manifest-006.mjs', '--round=009', '--staged'],
  { cwd: repo, encoding: 'utf8' });
console.log('SHA-VERIFY-FINAL', (v2.stdout || '').trimEnd(), 'exit=' + v2.status);
if (v2.status !== 0) failures++;
// B项: final verify result persisted into the archive log, then
// manifest regenerated so the log itself is covered; counts are
// unchanged by archiving (only this log's hash), and a last
// verify confirms the regenerated manifest.
{
  const prev = readFileSync(repo + ev + '009-sha-verify.log', 'utf8');
  writeFileSync(repo + ev + '009-sha-verify.log', prev +
    `final verify (archived, not stdout-only):\n` +
    `$ node ${ev}verify-sha-manifest-006.mjs --round=009 --staged\n` +
    `${v2.stdout || ''}${v2.stderr || ''}exit=${v2.status}\n` +
    `note=after writing this log the manifest is regenerated to ` +
    `cover it; gitDiff/changedList/manifest counts unchanged, ` +
    `only this log's hash entry updates. Post-push check: ` +
    `--round=009 --head --target=<009 final HEAD>.\n`);
  git('add', '--', ev + '009-sha-verify.log');
  const g3 = spawnSync(process.execPath, [ev + 'make-sha-manifest.mjs', '--round=009'],
    { cwd: repo, encoding: 'utf8' });
  if (g3.status !== 0) failures++;
  git('add', '--', ev + '009-changed-list.txt', ev + '009-changed-files-sha256.txt');
  const v3 = spawnSync(process.execPath, [ev + 'verify-sha-manifest-006.mjs', '--round=009', '--staged'],
    { cwd: repo, encoding: 'utf8' });
  console.log('SHA-VERIFY-POST-ARCHIVE', (v3.stdout || '').trimEnd(), 'exit=' + v3.status);
  if (v3.status !== 0) failures++;
}
console.log(`009-GATE failures=${failures} skipped=0`);
process.exit(failures ? 1 : 0);
