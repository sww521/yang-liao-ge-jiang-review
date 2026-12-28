// YLJ-V14-FORMAL-INTEGRATION-001-R1 six negative gate tests.
// Each case mutates the real candidate/migration table, runs the candidate
// gate (must FAIL with exit 1), then restores the original bytes and verifies
// the SHA256 is back to the pre-mutation value. Run from repo root:
// node reports/FORMAL-INTEGRATION-V14-001/evidence/formal-candidate-001/negative-gate-tests.mjs
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const CAND = '/home/hatch/workspace/yang-formal-candidate-r1/stage/reports/FORMAL-INTEGRATION-V14-001/formal-candidate-002';
const GATE = '/home/hatch/workspace/yang-formal-candidate-r1/stage/reports/FORMAL-INTEGRATION-V14-001/evidence/formal-candidate-001/candidate-gate-test.mjs';
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
let caught = 0;

function runGate(label) {
  const cmd = `node ${path.relative(process.cwd(), GATE)}`;
  console.log(`$ ${cmd}   # ${label}`);
  const r = spawnSync(process.execPath, [GATE], { encoding: 'utf8' });
  process.stdout.write(r.stdout || '');
  process.stderr.write(r.stderr || '');
  console.log(`exit=${r.status}`);
  return r.status;
}
function mutateFile(abs, transform, label, expectFailLines) {
  const original = fs.readFileSync(abs);
  const before = sha(original);
  console.log(`\n=== NEGATIVE ${label} ===`);
  console.log(`file=${path.relative(process.cwd(), abs)} sha256-before=${before}`);
  try {
    fs.writeFileSync(abs, transform(original));
    const status = runGate(label);
    const okFail = status === 1;
    console.log(`negative-result ${label}: gate-exit=${status} expected=1 ${okFail ? 'CAUGHT' : 'NOT-CAUGHT'}`);
    if (okFail) caught++;
  } finally {
    fs.writeFileSync(abs, original);
    const after = sha(fs.readFileSync(abs));
    console.log(`restored sha256-after=${after} match=${after === before}`);
    if (after !== before) { console.log('RESTORE-FAILED'); process.exit(2); }
  }
}

// 1. portrait must fail landscape gate.
mutateFile(path.join(CAND, 'build-templates/wechatgame/game.json'),
  (b) => Buffer.from(b.toString('utf8').replace('landscape', 'portrait')), '1-portrait');
// 2. diagnostic file copied into assets must fail isolation gate.
{
  const label = '2-diagnostic-in-assets';
  const dest = path.join(CAND, 'assets/scripts/d1/DiagnosticEntry.ts');
  console.log(`\n=== NEGATIVE ${label} ===`);
  console.log(`copy diagnostics/assets/scripts/d1/DiagnosticEntry.ts -> assets/scripts/d1/DiagnosticEntry.ts`);
  try {
    fs.copyFileSync(path.join(CAND, 'diagnostics/assets/scripts/d1/DiagnosticEntry.ts'), dest);
    const status = runGate(label);
    console.log(`negative-result ${label}: gate-exit=${status} expected=1 ${status === 1 ? 'CAUGHT' : 'NOT-CAUGHT'}`);
    if (status === 1) caught++;
  } finally {
    fs.rmSync(dest, { force: true });
    console.log(`restored exists=${fs.existsSync(dest)}`);
  }
}
// 3. deleting a required meta pairing record from migration table must fail.
mutateFile('/home/hatch/workspace/yang-formal-candidate-r1/stage/reports/FORMAL-INTEGRATION-V14-001/evidence/e3-prep-001-r1/03-迁移表-002更新版.md',
  (b) => Buffer.from(b.toString('utf8').replace(
    'assets/scripts/d1/ProductionAssembly.ts.meta uuid=bb112437-0d42-4ab2-a12f-229e847246c1', '无')),
  '3-meta-pairing-record-deleted');
// 4. deleting a required migration field (blank dependency cell) must fail.
mutateFile('/home/hatch/workspace/yang-formal-candidate-r1/stage/reports/FORMAL-INTEGRATION-V14-001/evidence/e3-prep-001-r1/03-迁移表-002更新版.md',
  (b) => {
    const lines = b.toString('utf8').split('\n');
    const i = lines.findIndex((l) => l.includes('| assets/Integration.scene |'));
    const cells = lines[i].split('|');
    cells[7] = ' ';
    lines[i] = cells.join('|');
    return Buffer.from(lines.join('\n'));
  }, '4-migration-field-deleted');
// 5. turning topHit gate on (topHit null -> object in base config) must fail.
mutateFile(path.join(CAND, 'assets/scripts/production/ProductionConfig.ts'),
  (b) => Buffer.from(b.toString('utf8').replace(
    '    topHit: null, crate: null, spring: null,\n    base: Object.freeze({',
    '    topHit: { cooldownMs: 650 }, crate: null, spring: null,\n    base: Object.freeze({')),
  '5-tophit-gate-on');
// 6. burst allowed despite insufficient qi (remove qi check) must fail.
mutateFile(path.join(CAND, 'assets/scripts/d1/ActionManager.ts'),
  (b) => Buffer.from(b.toString('utf8').replace(
    "if(this.qi<this.params.burstCost)return this.reject('burst','insufficient-qi');",
    '/* negative-test: qi check removed */')),
  '6-burst-allowed-insufficient-qi');

console.log(`\nNEGATIVE-TESTS caught=${caught}/6`);
process.exit(caught === 6 ? 0 : 1);
