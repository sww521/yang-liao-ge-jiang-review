import { readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert';
const root = new URL('../', import.meta.url).pathname;
const read = p => readFileSync(root + p, 'utf8');
let n = 0; const t = (name, fn) => { fn(); n++; console.log('PASS', name); };
const main = read('assets/scripts/ProbeMain.ts').split('\n').filter(l=>!l.trim().startsWith('//')).join('\n');
const core = read('assets/scripts/ProbeCore.ts');
t('core no cc import', () => assert.ok(!core.includes("from 'cc'")));
t('no private physics handles', () => assert.ok(
  !/impl|_physicsWorld|DynamicsWorld|syncAfterEvents\(\)/.test(main)));
t('no unverified APIs used', () => assert.ok(
  !/\.wakeUp\(|\.isAwake|\.clearState\(|syncPositionToPhysics/.test(main)));
t('no formal project refs', () => assert.ok(
  !/YLJ-001|YLJ-006|Greybox|SheepAnim|MotionA|MotionB|MotionC/.test(main + core)
    || /no YLJ-001/.test(main)));
t('standby gate', () => assert.ok(main.includes('STANDBY') && main.includes('KeyCode.ENTER')));
t('manual variants', () => assert.ok((main+core).includes('MANUAL-1') &&
  main.includes('syncSceneToPhysics') && main.includes('emitEvents') &&
  main.includes('ps.step(FIXED.fixedTimeStep, FIXED.fixedTimeStep, 1)')));
t('T0 T1 T2 sampling', () => assert.ok(main.includes('T0-before-step') &&
  main.includes('T1-immediately-after-step') && main.includes('T2-next-update')));
t('scalar snapshot sampling', () => assert.ok(main.includes('snap(this.body.worldPosition)')));
t('scene parses, 60 preset, no StaticLightSettings', () => {
  const s = JSON.parse(read('assets/scenes/MotionProbe.scene'));
  assert.equal(s.filter(o => o._name?.startsWith('PresetBody')).length, 60);
  assert.ok(!s.some(o => o.__type__ === 'cc.StaticLightSettings')); });
t('metas imported=false', () => { for (const p of ['assets/scripts/ProbeCore.ts.meta',
  'assets/scripts/ProbeMain.ts.meta', 'assets/scenes/MotionProbe.scene.meta'])
  assert.equal(JSON.parse(read(p)).imported, false); });
t('package creator 3.8.6', () =>
  assert.equal(JSON.parse(read('package.json')).creator.version, '3.8.6'));
t('files exist', () => assert.ok(existsSync(root + 'README.md')));
console.log(`STATIC ${n}/${n} PASS`);
