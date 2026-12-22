// R2.5 T05 real-config mutation closure: copy isolated fixture to a temp
// dir, modify the ACTUAL runtime GuideWall yaw in the copy, E2 must FAIL;
// restore original bytes, hash must match pre-mutation, E2 must PASS.
// Evidence (hashes + raw outputs) written to retest-r2.5/evidence/.
import { cpSync, mkdtempSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const evidence = join(root, 'retest-r2.5', 'evidence');
mkdirSync(evidence, { recursive: true });
const sha = b => createHash('sha256').update(b).digest('hex');
const tmp = mkdtempSync(join(tmpdir(), 'ylj-r25-t05-'));
cpSync(join(root, 'project'), join(tmp, 'project'), { recursive: true });
cpSync(join(root, 'tests'), join(tmp, 'tests'), { recursive: true });
const target = join(tmp, 'project/assets/scripts/CrateP0.ts');
const original = readFileSync(target);
const hashBefore = sha(original);
const mutated = Buffer.from(original.toString('utf8').replace(
  'guide.n.setRotationFromEuler(0, 16.7, 0)', 'guide.n.setRotationFromEuler(0, -16.7, 0)'));
if (mutated.equals(original)) throw new Error('mutation anchor not found');
writeFileSync(target, mutated);
const hashMutated = sha(readFileSync(target));
const run = () => spawnSync('node', [join(tmp, 'tests/test-crate-p0-core.mjs')],
  { encoding: 'utf8' });
const failRun = run();
writeFileSync(join(evidence, 't05-mutation-e2-fail-output.txt'),
  `exit=${failRun.status}\n${failRun.stdout}${failRun.stderr}`);
writeFileSync(target, original);
const hashRestored = sha(readFileSync(target));
const passRun = run();
writeFileSync(join(evidence, 't05-mutation-e2-restored-pass-output.txt'),
  `exit=${passRun.status}\n${passRun.stdout}${passRun.stderr}`);
const record = { target: 'project/assets/scripts/CrateP0.ts (isolated temp copy)',
  field: 'GuideWall yaw 16.7 -> -16.7', hashBefore, hashMutated, hashRestored,
  restoredMatchesBefore: hashRestored === hashBefore,
  mutatedE2Exit: failRun.status, restoredE2Exit: passRun.status,
  mutatedE2Result: (failRun.stdout.match(/E2 RESULT.*/) || [''])[0],
  restoredE2Result: (passRun.stdout.match(/E2 RESULT.*/) || [''])[0] };
writeFileSync(join(evidence, 't05-mutation-hashes.json'), JSON.stringify(record, null, 2) + '\n');
console.log(JSON.stringify(record, null, 2));
const ok = failRun.status !== 0 && passRun.status === 0 && record.restoredMatchesBefore
  && hashMutated !== hashBefore;
console.log(ok ? 'T05 MUTATION CLOSURE PASS' : 'T05 MUTATION CLOSURE FAIL');
process.exit(ok ? 0 : 1);
