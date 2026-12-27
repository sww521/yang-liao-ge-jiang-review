// 008 unified gate: one command, full raw evidence.
// A: archives the 007 final-HEAD SHA verification
// (--round=007 --head --target=07703bc0) as a persistent log,
// distinct from the 007 iteration1 --staged historical record.
// B: deleted-file original-object verification (006 four files)
// plus four negative injections, all through the real verifier.
// Regressions 12/15/12/57 and the 008 manifest (baseline=07703bc0)
// two-iteration verify close the gate.
import { spawnSync, execFileSync } from 'node:child_process';
import { writeFileSync, readFileSync, mkdtempSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const BASELINE = '07703bc04059e79fc847701c381df66ed6dfc0ad'; // 007 final HEAD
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
say('008 UNIFIED GATE');
say(`command=node ${ev}run-008-gate.mjs`);
say(`cwd=${repo}`);
say(`node=${process.version} platform=${process.platform} arch=${process.arch}`);
say(`baselineHEAD=${BASELINE}`);
say(`execHEAD=${git('rev-parse', 'HEAD')}`);

// red on 007 baseline: D entries skipped unconditionally and no
// persistent 007 final-HEAD verification log in the tree.
const tmp = mkdtempSync(join(tmpdir(), 'gate008-'));
writeFileSync(join(tmp, 'red.mjs'),
  `import {execFileSync} from 'node:child_process';\n` +
  `const show=f=>execFileSync('git',['show','${BASELINE}:'+f],{cwd:${JSON.stringify(repo)},encoding:'utf8'});\n` +
  `const ver=show('${ev}verify-sha-manifest-006.mjs');\n` +
  `const dSkip=ver.includes("e.status === 'D'")&&ver.includes('continue;')&&!ver.includes('DELETED-VERIFY');\n` +
  `let archiveMissing=false; try{show('${ev}008-final-head-007-sha-verify.log');}catch{archiveMissing=true;}\n` +
  `console.log('007 baseline deletedSkip='+dSkip+' finalHead007ArchiveMissing='+archiveMissing);\n` +
  `console.log(dSkip&&archiveMissing?'RED deleted-object skip + missing 007 final archive on baseline':'GREEN');\n` +
  `process.exit(dSkip&&archiveMissing?1:0);\n`);
step('RED-BASELINE-DELETED-SKIP', process.execPath, [join(tmp, 'red.mjs')], '008-red-baseline.log', 1);

step('PRODUCTION-DIAGNOSTIC', process.execPath,
  [ev + 'verify-production-diagnostic.mjs'], '008-production-diagnostic.log');
step('INPUT-EVENT-CHAIN', process.execPath,
  [ev + 'verify-input-event-chain.mjs'], '008-input-event-chain.log');
step('OLD-BEHAVIOR-13', process.execPath,
  [ev + 'verify-diagnostic-behavior.mjs'], '008-old-behavior.log');
step('LOG-EXPORT', process.execPath,
  ['reports/FORMAL-INTEGRATION-V14-001/tests-v14/log-export-e2-test.mjs'], '008-log-export.log');
step('E2-57', process.execPath,
  ['reports/FORMAL-INTEGRATION-V14-001/tests-v14/closure003-v3-e2-test.mjs'], '008-e2.log');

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
  '008-negative-injection.log');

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
writeFileSync(repo + ev + '008-isolation.log',
  `$ isolation checks (see run-008-gate.mjs)\ncwd=${repo}\n${iso.stdout || ''}${iso.stderr || ''}exit=${iso.status}\n`);

// B项: 006 final-HEAD SHA verification, archived as its own log.
// --head --target=c05ff1aa reads diff/list/manifest/blobs from the
// c05 commit object (43 changes / 42 hashes / 1 self-exclusion),
// so archiving this log in the 008 commit cannot break the
// verified commit's hash consistency, and anyone can rerun the
// exact command from any later HEAD. Distinct from the 006
// --staged historical result in 006-sha-verify.log.
step('FINAL-HEAD-SHA-007', process.execPath,
  [ev + 'verify-sha-manifest-006.mjs', '--round=007', '--head', '--target=' + BASELINE],
  '008-final-head-007-sha-verify.log');
writeFileSync(repo + ev + '008-final-head-007-sha-verify.log',
  `008 A项 007 final-HEAD SHA verification archive\n` +
  `verifiedCommit=${BASELINE} (007 final HEAD)\n` +
  `baseline007=c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3\n` +
  `node=${process.version} platform=${process.platform} arch=${process.arch}\n` +
  `note=--head result on the 007 final commit object; distinct from ` +
  `the 007 iteration1 --staged historical record in 007-sha-verify.log ` +
  `(retained, not disguised as final verification). Rerun from ` +
  `any later HEAD with the command below; diff/list/manifest/blobs ` +
  `are read from the target commit, so this archive log (added in ` +
  `the 008 commit) does not alter the verified commit.\n` +
  readFileSync(repo + ev + '008-final-head-007-sha-verify.log', 'utf8'));

// B项: 006 four deleted files, original-object verification.
step('DELETED-OBJECTS-006', process.execPath,
  [ev + 'verify-sha-manifest-006.mjs', '--head',
   '--target=c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3'],
  '008-deleted-objects-verify.log');
writeFileSync(repo + ev + '008-deleted-objects-verify.log',
  `008 B项 deleted-file original-object verification\n` +
  `files=BuildIdentity.ts,BuildIdentity.ts.meta,DiagnosticSwitch.ts,DiagnosticSwitch.ts.meta\n` +
  `node=${process.version} platform=${process.platform} arch=${process.arch}\n` +
  readFileSync(repo + ev + '008-deleted-objects-verify.log', 'utf8'));
// B项 negative injections: each must exit 1.
{
  let injLog = '', injFail = 0;
  for (const inj of ['--inject-del-missing-origblob', '--inject-del-bad-origblob',
                     '--inject-del-bad-size', '--inject-del-unreadable']) {
    const r = spawnSync(process.execPath,
      [ev + 'verify-sha-manifest-006.mjs', '--head',
       '--target=c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3', inj],
      { cwd: repo, encoding: 'utf8' });
    injLog += `$ node ${ev}verify-sha-manifest-006.mjs --head --target=c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3 ${inj}\n` +
      ((r.stdout || '') + (r.stderr || '')) + `exit=${r.status} expected=1\n`;
    say(`--- DEL-INJECT ${inj} exit=${r.status} expected=1`);
    if (r.status !== 1) injFail++;
  }
  writeFileSync(repo + ev + '008-deleted-injection.log',
    `cwd=${repo}\nnode=${process.version}\n` + injLog);
  if (injFail) failures += injFail;
}

// stage scoped set, manifest + verify (two iterations, see header)
writeFileSync(repo + ev + '008-unified-gate.log', unified +
  `--- SHA verify iteration1 in 008-sha-verify.log; final verify after manifest regeneration printed to gate stdout\n`);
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
for (const f of ['008-changed-list.txt', '008-changed-files-sha256.txt', '008-sha-verify.log'])
  if (!existsSync(repo + ev + f)) writeFileSync(repo + ev + f, '');
execFileSync('git', ['add', '-A', '--', ev + '008-changed-list.txt', ev + '008-changed-files-sha256.txt', ev + '008-sha-verify.log'], { cwd: repo });
step('SHA-MANIFEST-GEN-1', process.execPath, [ev + 'make-sha-manifest.mjs', '--round=008'], null);
execFileSync('git', ['add', '-A', '--', ev + '008-changed-list.txt', ev + '008-changed-files-sha256.txt'], { cwd: repo });
const v1 = spawnSync(process.execPath, [ev + 'verify-sha-manifest-006.mjs', '--round=008', '--staged'],
  { cwd: repo, encoding: 'utf8' });
writeFileSync(repo + ev + '008-sha-verify.log',
  `$ node ${ev}verify-sha-manifest-006.mjs --round=008 --staged\ncwd=${repo}\niteration=1 (before this log itself is covered; final verify in gate stdout)\n${v1.stdout || ''}${v1.stderr || ''}exit=${v1.status}\n`);
console.log((v1.stdout || '').trimEnd(), 'iteration1 exit=' + v1.status);
if (v1.status !== 0) failures++;
execFileSync('git', ['add', '-A', '--', ev + '008-sha-verify.log'], { cwd: repo });
step('SHA-MANIFEST-GEN-2', process.execPath, [ev + 'make-sha-manifest.mjs', '--round=008'], null);
execFileSync('git', ['add', '-A', '--', ev + '008-changed-list.txt', ev + '008-changed-files-sha256.txt'], { cwd: repo });
for (const inj of ['--inject-drop', '--inject-duplicate', '--inject-badhash']) {
  const r = spawnSync(process.execPath, [ev + 'verify-sha-manifest-006.mjs', '--round=008', '--staged', inj],
    { cwd: repo, encoding: 'utf8' });
  console.log(`SHA-INJECT ${inj} exit=${r.status} expected=1`);
  console.log(((r.stdout || '') + (r.stderr || '')).trimEnd());
  if (r.status !== 1) failures++;
}
const v2 = spawnSync(process.execPath, [ev + 'verify-sha-manifest-006.mjs', '--round=008', '--staged'],
  { cwd: repo, encoding: 'utf8' });
console.log('SHA-VERIFY-FINAL', (v2.stdout || '').trimEnd(), 'exit=' + v2.status);
if (v2.status !== 0) failures++;
console.log(`008-GATE failures=${failures} skipped=0`);
process.exit(failures ? 1 : 0);
