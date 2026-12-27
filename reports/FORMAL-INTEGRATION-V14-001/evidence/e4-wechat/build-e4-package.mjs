// 006: build V14-E4-WX-v9-E4-ReleaseDiagnostic.zip from the formal
// project copy + E4 entry. Source chain:
// - project/ copied verbatim except extensions/ excluded (same as v8);
// - e4-entry/E4Assembly.ts installed to assets/scripts/d1/ with its
//   two import lines rewritten to package-local paths (asserted);
// - e4-entry/E4Assembly.ts.meta installed verbatim;
// - assets/E4Integration.scene generated from assets/Integration.scene
//   by deterministic transform: scene name Integration->E4Integration
//   and component type ProductionAssembly compressed-uuid ->
//   E4Assembly compressed-uuid; script asserts no other field differs.
// Build in Creator: open project, build wechatgame, scene
// E4Integration only, DEBUG=false, separation engine on.
import { cpSync, readFileSync, writeFileSync, rmSync, mkdtempSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = new URL('../../', import.meta.url).pathname; // FORMAL-INTEGRATION-V14-001/
const E4_UUID = 'e9d935da-2007-4abe-9027-b094ac34b9d5';
const SCENE_UUID = '4dc099c3-6ebd-4163-9098-1c0d0c7f9abc';
const BASE64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function compressUuid(uuid) {
  const hex = uuid.replaceAll('-', ''); let out = hex.slice(0, 5);
  for (let i = 5; i < 32; i += 3) { const v = parseInt(hex.slice(i, i + 3), 16);
    out += BASE64[v >> 6] + BASE64[v & 63]; }
  return out;
}
// algorithm self-check against the known ProductionAssembly pair
if (compressUuid('bb112437-0d42-4ab2-a12f-229e847246c1') !== 'bb112Q3DUJKsqEvIp6EckbB')
  throw new Error('compressUuid self-check failed');

const stage = mkdtempSync(join(tmpdir(), 'e4-v9-'));
cpSync(join(root, 'project'), join(stage, 'project'),
  { recursive: true, filter: src => !src.includes('/extensions') });

// install E4 entry with import rewrite (exactly two lines)
let e4 = readFileSync(join(root, 'evidence/e4-wechat/e4-entry/E4Assembly.ts'), 'utf8');
const before = e4;
e4 = e4.replace("from '../../../project/assets/scripts/d1/ProductionAssembly'", "from './ProductionAssembly'")
       .replace("from '../../../project/assets/scripts/d1/BuildGate'", "from './BuildGate'");
if (e4 === before || e4.includes('../../../')) throw new Error('E4 import rewrite failed');
writeFileSync(join(stage, 'project/assets/scripts/d1/E4Assembly.ts'), e4);
cpSync(join(root, 'evidence/e4-wechat/e4-entry/E4Assembly.ts.meta'),
       join(stage, 'project/assets/scripts/d1/E4Assembly.ts.meta'));

// generate E4 scene by deterministic transform + field-diff assertion
const sceneSrc = readFileSync(join(root, 'project/assets/Integration.scene'), 'utf8');
const a = JSON.parse(sceneSrc);
const b = JSON.parse(sceneSrc);
let nameChanges = 0, typeChanges = 0;
for (const obj of b) {
  if (obj._name === 'Integration') { obj._name = 'E4Integration'; nameChanges++; }
  if (obj.__type__ === 'bb112Q3DUJKsqEvIp6EckbB') { obj.__type__ = compressUuid(E4_UUID); typeChanges++; }
}
if (nameChanges !== 2 || typeChanges !== 1)
  throw new Error(`scene transform counts name=${nameChanges} type=${typeChanges}`);
// assert nothing else differs
const strip = arr => JSON.stringify(arr).replaceAll('E4Integration', 'Integration')
  .replaceAll(compressUuid(E4_UUID), 'bb112Q3DUJKsqEvIp6EckbB');
if (strip(b) !== JSON.stringify(a)) throw new Error('scene transform changed other fields');
writeFileSync(join(stage, 'project/assets/E4Integration.scene'), JSON.stringify(b));
writeFileSync(join(stage, 'project/assets/E4Integration.scene.meta'),
  JSON.stringify({ ver: '1.1.50', importer: 'scene', imported: false,
    uuid: SCENE_UUID, files: [], subMetas: {}, userData: {} }));

const out = join(root, 'V14-E4-WX-v9-E4-ReleaseDiagnostic.zip');
rmSync(out, { force: true });
execFileSync('zip', ['-qr', out, 'project'], { cwd: stage });
const buf = readFileSync(out);
console.log(`V9-PACKAGE file=V14-E4-WX-v9-E4-ReleaseDiagnostic.zip size=${buf.length} sha256=${createHash('sha256').update(buf).digest('hex')}`);
console.log(`V9-SCENE nameChanges=${nameChanges} typeChanges=${typeChanges} e4ComponentType=${compressUuid(E4_UUID)}`);
rmSync(stage, { recursive: true, force: true });
