// 007 unified gate: one command, full raw evidence.
// Records command/cwd/node/baseline/HEAD, runs every test, writes
// per-test logs + unified log, archives the 006 final-HEAD SHA
// verification (--head --target=c05ff1aa, distinct from the 006
// --staged historical result), stages the scoped 007 change set,
// generates the 007 SHA manifest (baseline=c05ff1aa), verifies it
// (iteration 1 log), then regenerates the manifest covering that
// log and re-verifies (final verify printed to stdout; committed
// sha log is iteration 1, documented in 10号报告).
import { spawnSync, execFileSync } from 'node:child_process';
import { writeFileSync, readFileSync, mkdtempSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const BASELINE = 'c05ff1aa2c644fbe10e5466c4bc9bf76bf8e03c3'; // 006 final HEAD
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
say('007 UNIFIED GATE');
say(`command=node ${ev}run-007-gate.mjs`);
say(`cwd=${repo}`);
say(`node=${process.version} platform=${process.platform} arch=${process.arch}`);
say(`baselineHEAD=${BASELINE}`);
say(`execHEAD=${git('rev-parse', 'HEAD')}`);

// red on 006 baseline: LOG click test bypassed the input event
// chain (direct uiTap call + no-op engine input stub). Exit 1 here
// is the reproduced defect; the fixed test must show neither.
const tmp = mkdtempSync(join(tmpdir(), 'gate007-'));
writeFileSync(join(tmp, 'red.mjs'),
  `import {execFileSync} from 'node:child_process';\n` +
  `const show=f=>execFileSync('git',['show','${BASELINE}:'+f],{cwd:${JSON.stringify(repo)},encoding:'utf8'});\n` +
  `const diag=show('${ev}verify-production-diagnostic.mjs');\n` +
  `const stub=show('${ev}cc-stub.mjs');\n` +
  `const directUiTap=/comp\\.uiTap\\s*\\(/.test(diag);\n` +
  `const noopInput=stub.includes('export const input={on(){},off(){}}');\n` +
  `console.log('006 baseline directUiTap='+directUiTap+' noopInputStub='+noopInput);\n` +
  `console.log(directUiTap&&noopInput?'RED input event chain bypassed on baseline':'GREEN');\n` +
  `process.exit(directUiTap&&noopInput?1:0);\n`);
step('RED-BASELINE-INPUT-CHAIN', process.execPath, [join(tmp, 'red.mjs')], '007-red-baseline.log', 1);

step('PRODUCTION-DIAGNOSTIC', process.execPath,
  [ev + 'verify-production-diagnostic.mjs'], '007-production-diagnostic.log');
step('INPUT-EVENT-CHAIN', process.execPath,
  [ev + 'verify-input-event-chain.mjs'], '007-input-event-chain.log');
step('OLD-BEHAVIOR-13', process.execPath,
  [ev + 'verify-diagnostic-behavior.mjs'], '007-old-behavior.log');
step('LOG-EXPORT', process.execPath,
  ['reports/FORMAL-INTEGRATION-V14-001/tests-v14/log-export-e2-test.mjs'], '007-log-export.log');
step('E2-57', process.execPath,
  ['reports/FORMAL-INTEGRATION-V14-001/tests-v14/closure003-v3-e2-test.mjs'], '007-e2.log');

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
  '007-negative-injection.log');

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
writeFileSync(repo + ev + '007-isolation.log',
  `$ isolation checks (see run-007-gate.mjs)\ncwd=${repo}\n${iso.stdout || ''}${iso.stderr || ''}exit=${iso.status}\n`);

// B项: 006 final-HEAD SHA verification, archived as its own log.
// --head --target=c05ff1aa reads diff/list/manifest/blobs from the
// c05 commit object (43 changes / 42 hashes / 1 self-exclusion),
// so archiving this log in the 007 commit cannot break the
// verified commit's hash consistency, and anyone can rerun the
// exact command from any later HEAD. Distinct from the 006
// --staged historical result in 006-sha-verify.log.
step('FINAL-HEAD-SHA-006', process.execPath,
  [ev + 'verify-sha-manifest-006.mjs', '--head', '--target=' + BASELINE],
  '007-final-head-sha-verify.log');
writeFileSync(repo + ev + '007-final-head-sha-verify.log',
  `007 B项 final-HEAD SHA verification archive\n` +
  `verifiedCommit=${BASELINE} (006 final HEAD)\n` +
  `baseline006=32508191f856e538504a5d42ee8e3d02a2f13d43\n` +
  `node=${process.version} platform=${process.platform} arch=${process.arch}\n` +
  `note=--head result on the final commit object; distinct from the ` +
  `006 --staged historical result in 006-sha-verify.log. Rerun from ` +
  `any later HEAD with the command below; diff/list/manifest/blobs ` +
  `are read from the target commit, so this archive log (added in ` +
  `the 007 commit) does not alter the verified commit.\n` +
  readFileSync(repo + ev + '007-final-head-sha-verify.log', 'utf8'));

// stage scoped set, manifest + verify (two iterations, see header)
writeFileSync(repo + ev + '007-unified-gate.log', unified +
  `--- SHA verify iteration1 in 007-sha-verify.log; final verify after manifest regeneration printed to gate stdout\n`);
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
for (const f of ['007-changed-list.txt', '007-changed-files-sha256.txt', '007-sha-verify.log'])
  if (!existsSync(repo + ev + f)) writeFileSync(repo + ev + f, '');
execFileSync('git', ['add', '-A', '--', ev + '007-changed-list.txt', ev + '007-changed-files-sha256.txt', ev + '007-sha-verify.log'], { cwd: repo });
step('SHA-MANIFEST-GEN-1', process.execPath, [ev + 'make-sha-manifest.mjs', '--round=007'], null);
execFileSync('git', ['add', '-A', '--', ev + '007-changed-list.txt', ev + '007-changed-files-sha256.txt'], { cwd: repo });
const v1 = spawnSync(process.execPath, [ev + 'verify-sha-manifest-006.mjs', '--round=007', '--staged'],
  { cwd: repo, encoding: 'utf8' });
writeFileSync(repo + ev + '007-sha-verify.log',
  `$ node ${ev}verify-sha-manifest-006.mjs --round=007 --staged\ncwd=${repo}\niteration=1 (before this log itself is covered; final verify in gate stdout)\n${v1.stdout || ''}${v1.stderr || ''}exit=${v1.status}\n`);
console.log((v1.stdout || '').trimEnd(), 'iteration1 exit=' + v1.status);
if (v1.status !== 0) failures++;
execFileSync('git', ['add', '-A', '--', ev + '007-sha-verify.log'], { cwd: repo });
step('SHA-MANIFEST-GEN-2', process.execPath, [ev + 'make-sha-manifest.mjs', '--round=007'], null);
execFileSync('git', ['add', '-A', '--', ev + '007-changed-list.txt', ev + '007-changed-files-sha256.txt'], { cwd: repo });
for (const inj of ['--inject-drop', '--inject-duplicate', '--inject-badhash']) {
  const r = spawnSync(process.execPath, [ev + 'verify-sha-manifest-006.mjs', '--round=007', '--staged', inj],
    { cwd: repo, encoding: 'utf8' });
  console.log(`SHA-INJECT ${inj} exit=${r.status} expected=1`);
  console.log(((r.stdout || '') + (r.stderr || '')).trimEnd());
  if (r.status !== 1) failures++;
}
const v2 = spawnSync(process.execPath, [ev + 'verify-sha-manifest-006.mjs', '--round=007', '--staged'],
  { cwd: repo, encoding: 'utf8' });
console.log('SHA-VERIFY-FINAL', (v2.stdout || '').trimEnd(), 'exit=' + v2.status);
if (v2.status !== 0) failures++;
console.log(`007-GATE failures=${failures} skipped=0`);
process.exit(failures ? 1 : 0);
