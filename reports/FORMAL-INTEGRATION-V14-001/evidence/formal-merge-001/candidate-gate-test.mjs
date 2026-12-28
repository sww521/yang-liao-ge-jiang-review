// YLJ-V14-FORMAL-INTEGRATION-001-R1 candidate gate.
// Run from repo root: node reports/FORMAL-INTEGRATION-V14-001/evidence/formal-merge-candidate-001/candidate-gate-test.mjs
// Exit 0 only when every check passes. Original 7 checks retained and extended
// with landscape, migration-table, meta-pairing, topHit and burst-rejection checks.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const CAND = process.env.CANDIDATE_ROOT
  ? path.resolve(process.env.CANDIDATE_ROOT)
  : path.resolve(here, '../../formal-merge-candidate-001');
const MIGRATION = process.env.MIGRATION_TABLE
  ? path.resolve(process.env.MIGRATION_TABLE)
  : path.join(here, '03-唯一文件迁移总表.md');
let pass = 0, fail = 0;
const ok = (n, c, extra = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n + (extra ? ' ' + extra : '')); c ? pass++ : fail++; };
const read = (rel) => fs.readFileSync(path.join(CAND, rel), 'utf8');
const exists = (rel) => fs.existsSync(path.join(CAND, rel));
function walk(dir, base = dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full, base, out);
    else out.push(path.relative(base, full).split(path.sep).join('/'));
  }
  return out.sort();
}

// 1. Landscape: template must be landscape and no config may override with portrait.
try {
  const game = JSON.parse(read('build-templates/wechatgame/game.json'));
  ok('landscape deviceOrientation in wechatgame template', game.deviceOrientation === 'landscape', `actual=${game.deviceOrientation}`);
} catch (e) { ok('landscape deviceOrientation in wechatgame template', false, 'parse-failed'); }
{
  const offenders = [];
  for (const rel of walk(CAND)) {
    if (rel.startsWith('archive/') || rel.startsWith('diagnostics/')) continue;
    if (!/\.(json|ts)$/.test(rel)) continue;
    const text = read(rel);
    if (/portrait/.test(text)) offenders.push(rel);
  }
  ok('no portrait override in candidate config/code', offenders.length === 0, offenders.join(','));
}

// 2. Diagnostic isolation (original checks).
const asm = read('assets/scripts/d1/ProductionAssembly.ts');
ok('formal assembly no DiagnosticEntry/LogExport/RobotCheck',
  !/DiagnosticEntry|LogExport|RobotCheck|LogBuffer|exportLog|runRobot/.test(asm));
ok('diagnostic trio only in diagnostics/',
  ['DiagnosticEntry.ts', 'LogExport.ts', 'RobotCheck.ts'].every((f) =>
    exists(`diagnostics/assets/scripts/d1/${f}`) && !exists(`assets/scripts/d1/${f}`)));
ok('old code archived outside assets',
  exists('archive/assets/scripts/core/physics.ts') && !exists('assets/scripts/core'));
ok('no library/temp cache in candidate', !exists('library') && !exists('temp'));

// 3. Frozen config: qi 30 / burst 60 / topHit null, OPEN-14 not called.
const cfgSrc = read('assets/scripts/production/ProductionConfig.ts');
ok('topHit null base config text', cfgSrc.includes('topHit: null') && cfgSrc.includes('qiInitial: 30') && cfgSrc.includes('burstCost: 60'));
ok('createOpen14ProductionConfig not called by assembly', !/createOpen14ProductionConfig\s*\(/.test(asm));

// 4. Scene <-> assembly meta UUID pairing (compressed uuid in scene).
{
  const scene = read('assets/Integration.scene');
  const meta = JSON.parse(read('assets/scripts/d1/ProductionAssembly.ts.meta'));
  ok('scene references assembly compressed uuid', scene.includes('bb112Q3DUJKsqEvIp6EckbB'));
  ok('assembly meta uuid matches scene component', meta.uuid === 'bb112437-0d42-4ab2-a12f-229e847246c1', meta.uuid);
}

// 5. Sheep GLB hash (formal + archive copies identical).
for (const rel of ['assets/resources/sheep/fluffy-sheep-v2.glb',
                   'archive/extensions/yang-liao-ge-jiang-v2/assets/resources/sheep/fluffy-sheep-v2.glb']) {
  const bytes = fs.readFileSync(path.join(CAND, rel));
  const sha = crypto.createHash('sha256').update(bytes).digest('hex');
  ok(`sheep glb hash ${rel}`, sha === '96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d', `${bytes.length} ${sha}`);
}

// 6. Meta pairing inside assets/: every asset file needing meta has one with uuid,
//    every .meta has its base file/dir, uuids unique within assets+diagnostics.
{
  const files = walk(CAND);
  const assetFiles = files.filter((f) => f.startsWith('assets/'));
  const missing = [], orphan = [], uuids = new Map(), dup = [];
  for (const rel of assetFiles) {
    if (rel.endsWith('.meta')) {
      const base = rel.slice(0, -5);
      if (!exists(base)) orphan.push(rel);
      try {
        const m = JSON.parse(read(rel));
        if (!m.uuid) missing.push(rel + ':no-uuid');
        else if (uuids.has(m.uuid)) dup.push(rel);
        else uuids.set(m.uuid, rel);
      } catch { missing.push(rel + ':unparseable'); }
    } else if (/\.(ts|scene|glb|png)$/.test(rel)) {
      if (!exists(rel + '.meta')) missing.push(rel + ':meta-missing');
    }
  }
  for (const rel of files.filter((f) => f.startsWith('diagnostics/') && f.endsWith('.meta'))) {
    try {
      const m = JSON.parse(read(rel));
      if (m.uuid && uuids.has(m.uuid)) dup.push(rel);
      else if (m.uuid) uuids.set(m.uuid, rel);
    } catch { missing.push(rel + ':unparseable'); }
  }
  ok('assets meta pairing complete', missing.length === 0, missing.join(','));
  ok('assets meta no orphan base', orphan.length === 0, orphan.join(','));
  ok('meta uuid unique in assets+diagnostics', dup.length === 0, dup.join(','));
}

// 7. Migration table: 185 rows, 12 fields each, counts, unique targets/modules.
{
  const text = fs.readFileSync(MIGRATION, 'utf8');
  const rows = text.split('\n').filter((l) => /^\|\s*\d+\s*\|/.test(l))
    .map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
  ok('migration rows = 185', rows.length === 185, `actual=${rows.length}`);
  const badFields = rows.filter((r) => r.length !== 12 || r.some((c) => c.length === 0));
  ok('migration every row 12 non-empty fields', badFields.length === 0, `bad=${badFields.length}`);
  const targets = rows.map((r) => r[5]);
  ok('migration targets unique', new Set(targets).size === targets.length);
  const count = (fn) => targets.filter(fn).length;
  ok('migration archive = 107', count((t) => t.startsWith('archive/')) === 107);
  ok('migration diagnostics = 7', count((t) => t.startsWith('diagnostics/')) === 7);
  ok('migration formal = 71', count((t) => !t.startsWith('archive/') && !t.startsWith('diagnostics/')) === 71);
  ok('migration assets formal = 43', count((t) => t.startsWith('assets/')) === 43);
  const modules = rows.map((r) => { const m = r[2].match(/^模块(\d+)\s/); return m ? Number(m[1]) : 0; });
  ok('migration module ids within 1..13', modules.every((m) => m >= 1 && m <= 13));
  ok('migration all 13 modules present', new Set(modules).size === 13, [...new Set(modules)].sort((a, b) => a - b).join(','));
  const byTarget = new Map(rows.map((r) => [r[5], r]));
  const modOf = (t) => { const r = byTarget.get(t); const m = r && r[2].match(/^模块(\d+)\s/); return m ? Number(m[1]) : 0; };
  ok('ProductionConfig.ts unique module 1', modOf('assets/scripts/production/ProductionConfig.ts') === 1);
  ok('DiagnosticEntry.ts unique module 10 in diagnostics',
    modOf('diagnostics/assets/scripts/d1/DiagnosticEntry.ts') === 10);
  ok('ProductionAssembly.ts unique module 13', modOf('assets/scripts/d1/ProductionAssembly.ts') === 13);
  // Meta pairing record: assets rows that need meta must record the .meta path.
  const metaBad = rows.filter((r) => r[5].startsWith('assets/') && /\.(ts|scene|glb|png)$/.test(r[5])
    && !r[7].includes(r[5] + '.meta'));
  ok('migration meta pairing records present for assets', metaBad.length === 0,
    metaBad.map((r) => r[5]).join(','));
  // Bytes + SHA in table must match actual candidate files.
  let shaBad = 0;
  for (const r of rows) {
    const full = path.join(CAND, r[5]);
    if (!fs.existsSync(full)) { shaBad++; continue; }
    const bytes = fs.readFileSync(full);
    const sha = crypto.createHash('sha256').update(bytes).digest('hex');
    if (Number(r[10]) !== bytes.length || r[11] !== sha) shaBad++;
  }
  ok('migration bytes+sha256 match actual files', shaBad === 0, `bad=${shaBad}`);
  const onDisk = walk(CAND);
  ok('migration targets equal candidate files on disk',
    onDisk.length === targets.length && onDisk.every((f) => byTarget.has(f)),
    `disk=${onDisk.length} table=${targets.length}`);
}

// 8. Burst rejection behaviour against the real candidate modules (E2 level):
//    qi 30 < cost 60 -> rejected insufficient-qi, qi unchanged, no impulse.
{
  const cfgMod = await import(pathToFileURL(path.join(CAND, 'assets/scripts/production/ProductionConfig.ts')).href);
  const { ActionManager } = await import(pathToFileURL(path.join(CAND, 'assets/scripts/d1/ActionManager.ts')).href);
  const cfg = cfgMod.createBaseProductionConfig();
  ok('base config topHit null qi30 burst60',
    cfg.topHit === null && cfg.base.qiInitial === 30 && cfg.base.burstCost === 60);
  let params;
  try { params = cfgMod.baseActionParams(cfg); }
  catch { ok('base action params topHit disabled', false, 'baseActionParams threw (topHit gate on?)');
    console.log(`CANDIDATE-GATE pass=${pass} fail=${fail}`); process.exit(1); }
  ok('base action params topHit disabled', params.topHitEnabled === false);
  const am = new ActionManager(params);
  am.setMoveVector(1, 0);
  const modeBefore = am.mode;
  const r = am.requestBurst(1, 1000);
  ok('burst rejected insufficient-qi at qi30', r && r.ok === false && r.reason === 'insufficient-qi',
    JSON.stringify(r));
  ok('burst rejection keeps qi=30', am.qi === 30, `qi=${am.qi}`);
  ok('burst rejection creates no impulse', am.pendingImpulse === null);
  ok('burst rejection keeps mode and move input',
    am.mode === modeBefore && am.move.x === 1 && am.move.y === 0,
    `mode=${am.mode} move=${am.move.x},${am.move.y}`);
}

console.log(`CANDIDATE-GATE pass=${pass} fail=${fail}`);
process.exit(fail ? 1 : 0);
