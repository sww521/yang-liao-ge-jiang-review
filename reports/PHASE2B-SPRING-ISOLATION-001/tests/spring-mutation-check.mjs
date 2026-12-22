// Negative closure: mutate ACTUAL SpringCore target x 5 -> -5 in an
// isolated temp copy; E2 must FAIL. Restore bytes; hash matches; E2 PASS.
import { cpSync, mkdtempSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const evidence = join(root, 'evidence');
mkdirSync(evidence, { recursive: true });
const sha = b => createHash('sha256').update(b).digest('hex');
const tmp = mkdtempSync(join(tmpdir(), 'ylj-2b-spring-'));
cpSync(join(root, 'project'), join(tmp, 'project'), { recursive: true });
cpSync(join(root, 'tests'), join(tmp, 'tests'), { recursive: true });
const target = join(tmp, 'project/assets/scripts/SpringCore.ts');
const original = readFileSync(target);
const hashBefore = sha(original);
const mutated = Buffer.from(original.toString('utf8').replace(
  'target: { x: 5,', 'target: { x: -5,'));
if (mutated.equals(original)) throw new Error('mutation anchor not found');
writeFileSync(target, mutated);
const hashMutated = sha(readFileSync(target));
const run = () => spawnSync('node', [join(tmp, 'tests/test-spring-isolation.mjs')], { encoding: 'utf8' });
const failRun = run();
writeFileSync(join(evidence, 'mutation-e2-fail-output.txt'),
  `exit=${failRun.status}\n${failRun.stdout}${failRun.stderr}`);
writeFileSync(target, original);
const hashRestored = sha(readFileSync(target));
const passRun = run();
writeFileSync(join(evidence, 'mutation-e2-restored-pass-output.txt'),
  `exit=${passRun.status}\n${passRun.stdout}${passRun.stderr}`);
const record = { target: 'project/assets/scripts/SpringCore.ts (isolated temp copy)',
  field: 'target.x 5 -> -5', hashBefore, hashMutated, hashRestored,
  restoredMatchesBefore: hashRestored === hashBefore,
  mutatedE2Exit: failRun.status, restoredE2Exit: passRun.status,
  mutatedE2Result: (failRun.stdout.match(/E2 RESULT.*/) || [''])[0],
  restoredE2Result: (passRun.stdout.match(/E2 RESULT.*/) || [''])[0] };
writeFileSync(join(evidence, 'mutation-hashes.json'), JSON.stringify(record, null, 2) + '\n');
console.log(JSON.stringify(record, null, 2));
const ok = failRun.status !== 0 && passRun.status === 0 && record.restoredMatchesBefore
  && hashMutated !== hashBefore;
console.log(ok ? 'MUTATION CLOSURE PASS' : 'MUTATION CLOSURE FAIL');
process.exit(ok ? 0 : 1);
