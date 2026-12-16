// B2b probe E2 static checks. Run: node evidence/test-b2b-probe.js
// Proves data/file shape only; NOT Creator playback (E3 pending).
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
const ok = (name, cond) => { console.log(`${cond ? 'PASS' : 'FAIL'} ${name}`); cond ? pass++ : fail++; };
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const sha = p => crypto.createHash('sha256').update(fs.readFileSync(path.join(root, p))).digest('hex');

const scene = read('assets/scenes/B2bProbe.scene');
const ts = read('assets/scripts/AnimProbeB2b.ts');
ok('scene is B2bProbe', scene.includes('"B2bProbe"'));
ok('scene has camera+light+ground+probe node',
  ['cc.Camera', 'cc.DirectionalLight', 'GroundReference', 'B2bProbeNode'].every(s => scene.includes(s)));
ok('scene has no game controller/physics',
  !/GreyboxMain|SheepAnimController|RigidBody|Collider/.test(scene));
const meta = JSON.parse(read('assets/scripts/AnimProbeB2b.ts.meta'));
ok('script meta imported=false', meta.imported === false && !!meta.uuid);
ok('probe log prefix', ts.includes('[B2B-PROBE]'));
ok('sequence idle->sprint->idle->charge->hold->idle',
  ['idle1', 'sprint', 'idle2', 'charge', 'chargeHold', 'idle3'].every(s => ts.includes(`'${s}'`)));
ok('sprint Loop >=5 cycles counted', ts.includes('WrapMode.Loop') && ts.includes('sprintCycles >= 5'));
ok('charge Normal + FINISHED + pin pause',
  ts.includes('WrapMode.Normal') && ts.includes('EventType.FINISHED')
  && ts.includes('st.time = st.duration') && ts.includes('st.pause()'));
ok('crossFade back to idle', ts.includes("crossFade('idle', 0.2)"));
ok('world position logged', ts.includes('worldPos='));
ok('no physics/input/gameplay imports', !/RigidBody|Collider|PhysicsSystem|KeyCode/.test(ts) && !/\binput\b/.test(ts.split('\n').filter(l=>l.includes('from')).join(' ')));
ok('GLB hash matches stage-A baseline',
  sha('assets/resources/sheep/fluffy-sheep-v2.glb') === '96e75c594c38ae778f6a0aae687806dcdea12fda029620681d0ae64e868a316d');
ok('Prefab hash matches baseline',
  sha('assets/resources/sheep/fluffy-sheep-runtime.prefab') === 'dfe9b7bb365e71a61537636a97c0cef4482c61256a413d933589add19572c844');
const pkg = JSON.parse(read('package.json'));
ok('Creator 3.8.6', pkg.creator.version === '3.8.6');
// GLB animation static shape
const glb = fs.readFileSync(path.join(root, 'assets/resources/sheep/fluffy-sheep-v2.glb'));
const jsonLen = glb.readUInt32LE(12);
const gltf = JSON.parse(glb.slice(20, 20 + jsonLen).toString('utf8'));
const names = (gltf.animations || []).map(a => a.name);
ok('GLB has sprint+charge clips', names.includes('sprint') && names.includes('charge'));
for (const n of ['sprint', 'charge']) {
  const a = gltf.animations.find(x => x.name === n);
  ok(`${n} 27 channels`, a.channels.length === 27);
}

// --- Calibration checks (B2 plan 12.1: scale=1, y=-0.65, yaw=180) ---
ok('calibration y=-0.65 not overridden', ts.includes('inst.setPosition(0, -0.65, 0)') && !ts.includes('inst.setPosition(0, 0, 0)'));
ok('calibration scale=1', ts.includes('inst.setScale(1, 1, 1)'));
ok('calibration yaw=180', ts.includes('inst.setRotationFromEuler(0, 180, 0)'));
ok('no extra calibration writes on inst',
  (ts.match(/inst\.set(Position|Scale|RotationFromEuler)\(/g) || []).length === 3);
const sceneJson = JSON.parse(scene);
const ground = sceneJson.find(o => o && o._name === 'GroundReference');
ok('ground top aligns feet y=-0.65 (node -0.7 + half 0.05)',
  !!ground && Math.abs(ground._lpos.y + 0.05 - (-0.65)) < 1e-9 && ts.includes('const x = 3, y = 0.05, z = 3'));

console.log(`RESULT ${pass}/${pass + fail} PASS`);
process.exit(fail ? 1 : 0);
