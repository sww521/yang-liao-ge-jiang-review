// V1.3 negative closure: original 10 + S7-AIRBORNE widening + method-reference
// bind velocity/position + helper method-ref + scheduleOnce delayed write
// = 15 mutations in isolated temp copy,
// E2 must FAIL each; restore bytes, hash matches, E2 PASS.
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
const tmp = mkdtempSync(join(tmpdir(), 'ylj-2b-spring-final-'));
cpSync(join(root, 'project'), join(tmp, 'project'), { recursive: true });
cpSync(join(root, 'tests'), join(tmp, 'tests'), { recursive: true });
const run = () => spawnSync('node', [join(tmp, 'tests/test-spring-isolation.mjs')], { encoding: 'utf8' });
const cases = [
  { id: 'target', file: 'project/assets/scripts/SpringCore.ts',
    from: 'target: { x: 5,', to: 'target: { x: -5,' },
  { id: 'unconditional-velocity', file: 'project/assets/scripts/SpringIsolation.ts',
    from: "const rel = this.core.tick(dt, p.x, p.y, p.z);",
    to: "const rel = this.core.tick(dt, p.x, p.y, p.z); this.sheepRb.setLinearVelocity(new Vec3(9, 9, 0));" },
  { id: 'unconditional-position', file: 'project/assets/scripts/SpringIsolation.ts',
    from: "const rel = this.core.tick(dt, p.x, p.y, p.z);",
    to: "const rel = this.core.tick(dt, p.x, p.y, p.z); this.sheep.setWorldPosition(5, 1, 0);" },
  { id: 'airborne-force', file: 'project/assets/scripts/SpringIsolation.ts',
    from: "if (this.cur && this.core.state === 'AIRBORNE') this.cur.apexY = Math.max(this.cur.apexY, p.y);",
    to: "if (this.cur && this.core.state === 'AIRBORNE') { this.cur.apexY = Math.max(this.cur.apexY, p.y); this.sheepRb.applyForce(new Vec3(0, 50, 0)); }" },
  { id: 'ready-guard-weakened', file: 'project/assets/scripts/SpringIsolation.ts',
    from: "if (this.core.state === 'READY') {", to: "if (true) {" },
  { id: 'compressing-guard-weakened', file: 'project/assets/scripts/SpringIsolation.ts',
    from: "} else if (this.core.state === 'COMPRESSING') {", to: "} else if (true) {" },
  { id: 'manual-guard-weakened', file: 'project/assets/scripts/SpringIsolation.ts',
    from: "if (!this.running && this.core.state !== 'AIRBORNE' && this.core.state !== 'RELEASE') {",
    to: "if (!this.running) {" },
  { id: 'indirect-velocity-alias', file: 'project/assets/scripts/SpringIsolation.ts',
    from: "const rel = this.core.tick(dt, p.x, p.y, p.z);",
    to: "const rel = this.core.tick(dt, p.x, p.y, p.z); const rb = this.sheepRb; rb.setLinearVelocity(new Vec3(9, 9, 0));" },
  { id: 'indirect-position-alias', file: 'project/assets/scripts/SpringIsolation.ts',
    from: "const rel = this.core.tick(dt, p.x, p.y, p.z);",
    to: "const rel = this.core.tick(dt, p.x, p.y, p.z); const sh = this.sheep; sh.setWorldPosition(5, 1, 0);" },
  { id: 'timer-callback', file: 'project/assets/scripts/SpringIsolation.ts',
    from: "const rel = this.core.tick(dt, p.x, p.y, p.z);",
    to: "const rel = this.core.tick(dt, p.x, p.y, p.z); setTimeout(() => this.sheepRb.setLinearVelocity(new Vec3(9, 9, 0)), 10);" },
  { id: 's7-guard-airborne-widened', file: 'project/assets/scripts/SpringIsolation.ts',
    from: "if (this.core.state === 'READY' || this.core.state === 'COOLDOWN') {",
    to: "if (this.core.state === 'READY' || this.core.state === 'COOLDOWN' || this.core.state === 'AIRBORNE') {" },
  { id: 'method-ref-bind-velocity', file: 'project/assets/scripts/SpringIsolation.ts',
    from: "const rel = this.core.tick(dt, p.x, p.y, p.z);",
    to: "const rel = this.core.tick(dt, p.x, p.y, p.z); const setVel = this.sheepRb.setLinearVelocity.bind(this.sheepRb); setVel(new Vec3(9, 9, 0));" },
  { id: 'method-ref-bind-position', file: 'project/assets/scripts/SpringIsolation.ts',
    from: "const rel = this.core.tick(dt, p.x, p.y, p.z);",
    to: "const rel = this.core.tick(dt, p.x, p.y, p.z); const setPos = this.sheep.setWorldPosition.bind(this.sheep); setPos(5, 1, 0);" },
  { id: 'helper-method-ref', file: 'project/assets/scripts/SpringIsolation.ts',
    from: "const rel = this.core.tick(dt, p.x, p.y, p.z);",
    to: "const rel = this.core.tick(dt, p.x, p.y, p.z); const applyFn = (fn: any) => fn(new Vec3(9, 9, 0)); applyFn(this.sheepRb.setLinearVelocity.bind(this.sheepRb));" },
  { id: 'delayed-schedule-write', file: 'project/assets/scripts/SpringIsolation.ts',
    from: "const rel = this.core.tick(dt, p.x, p.y, p.z);",
    to: "const rel = this.core.tick(dt, p.x, p.y, p.z); this.scheduleOnce(() => this.sheepRb.setLinearVelocity(new Vec3(9, 9, 0)), 0);" },
];
const records = [];
for (const c of cases) {
  const target = join(tmp, c.file);
  const original = readFileSync(target);
  const hashBefore = sha(original);
  const mutated = Buffer.from(original.toString('utf8').replace(c.from, c.to));
  if (mutated.equals(original)) throw new Error(`mutation anchor not found: ${c.id}`);
  writeFileSync(target, mutated);
  const failRun = run();
  writeFileSync(join(evidence, `mutation-${c.id}-fail-output.txt`),
    `exit=${failRun.status}\n${failRun.stdout}${failRun.stderr}`);
  writeFileSync(target, original);
  const hashRestored = sha(readFileSync(target));
  records.push({ id: c.id, file: c.file, hashBefore, hashMutated: sha(mutated),
    hashRestored, restoredMatchesBefore: hashRestored === hashBefore,
    mutatedE2Exit: failRun.status,
    mutatedE2Result: (failRun.stdout.match(/E2 RESULT.*/) || [''])[0] });
}
const passRun = run();
writeFileSync(join(evidence, 'mutation-e2-restored-pass-output.txt'),
  `exit=${passRun.status}\n${passRun.stdout}${passRun.stderr}`);
const record = { cases: records, restoredE2Exit: passRun.status,
  restoredE2Result: (passRun.stdout.match(/E2 RESULT.*/) || [''])[0] };
writeFileSync(join(evidence, 'mutation-hashes.json'), JSON.stringify(record, null, 2) + '\n');
console.log(JSON.stringify(record, null, 2));
const ok = records.every(r => r.mutatedE2Exit !== 0 && r.restoredMatchesBefore
  && r.hashMutated !== r.hashBefore) && passRun.status === 0;
console.log(ok ? 'MUTATION CLOSURE PASS' : 'MUTATION CLOSURE FAIL');
process.exit(ok ? 0 : 1);
