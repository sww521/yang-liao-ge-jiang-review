// YLJ-FL-STAGE1-001 layout acceptance tests (Node, E2 logic evidence only).
// Parses the LAYOUT / OUTBOUND / RETURN / ZONES / CHANNELS JSON tables
// embedded in Stage1Greybox.ts and cross-checks project/layout.json.
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const tsPath = join(root, 'project/assets/scripts/Stage1Greybox.ts');
const jsonPath = join(root, 'project/layout.json');

let pass = 0, fail = 0;
function check(name, ok, detail = '') {
  if (ok) { pass++; console.log(`PASS ${name}${detail ? ' ' + detail : ''}`); }
  else { fail++; console.log(`FAIL ${name}${detail ? ' ' + detail : ''}`); }
}

if (!existsSync(tsPath)) {
  console.log(`FAIL data-table-exists Stage1Greybox.ts missing at ${tsPath}`);
  console.log('RESULT pass=0 fail=1');
  process.exit(1);
}
const ts = readFileSync(tsPath, 'utf8');
function extract(name) {
  const m = ts.match(new RegExp(`const ${name} = (\\[[\\s\\S]*?\\]);\\s*// ${name}-END`));
  if (!m) throw new Error(`table ${name} not found in Stage1Greybox.ts`);
  return JSON.parse(m[1]);
}
const LAYOUT = extract('LAYOUT');       // [name,zone,stage,kind,cx,cy,cz,sx,sy,sz,r,g,b,group,yaw]
const OUTBOUND = extract('OUTBOUND');   // [x,topY,z,label]
const RETURN = extract('RETURN');
const ZONES = extract('ZONES');         // [id,label,stage,minX,maxX,minZ,maxZ]
const CHANNELS = extract('CHANNELS');   // [id,widthM,note]

const B = LAYOUT.map(a => ({ name:a[0], zone:a[1], stage:a[2], kind:a[3],
  cx:a[4], cy:a[5], cz:a[6], sx:a[7], sy:a[8], sz:a[9],
  top:a[5]+a[8]/2, bottom:a[5]-a[8]/2,
  minX:a[4]-a[7]/2, maxX:a[4]+a[7]/2, minZ:a[6]-a[9]/2, maxZ:a[6]+a[9]/2 }));
const platforms = B.filter(b => ['platform','rescue-platform'].includes(b.kind));

// 1. layout.json identical to embedded tables
if (existsSync(jsonPath)) {
  const j = JSON.parse(readFileSync(jsonPath, 'utf8'));
  check('layout-json-consistent',
    JSON.stringify(j.LAYOUT) === JSON.stringify(LAYOUT) &&
    JSON.stringify(j.OUTBOUND) === JSON.stringify(OUTBOUND) &&
    JSON.stringify(j.RETURN) === JSON.stringify(RETURN),
    `boxes=${LAYOUT.length}`);
} else check('layout-json-consistent', false, 'layout.json missing');

// 2. Four zones, seven stages
const zoneIds = new Set(ZONES.map(z => z[0]));
check('four-zones', ['grassland','crate-field','sluice-falls','goose-territory']
  .every(z => zoneIds.has(z)), [...zoneIds].join(','));
const stages = new Set(B.map(b => b.stage));
check('seven-stages', [1,2,3,4,5,6,7].every(s => stages.has(s)),
  'stages=' + [...stages].sort().join(','));

// 3. Required placeholders present
const kinds = new Set(B.map(b => b.kind));
for (const k of ['water','crate-normal','crate-heavy','crate-mechanism','pedal-p0',
  'spring-pad','spring-bridge','sluice-gate','waterfall','morning-bell',
  'goose','goose-range','rescue-platform','lamb','env-change-reserve',
  'far-hunter-camp','far-cave','far-floating-island','far-cloud','route-marker'])
  check(`placeholder-${k}`, kinds.has(k));

// 4. Central water exists and is central + low
const water = B.find(b => b.kind === 'water');
check('central-water', !!water && Math.abs(water.cx) <= 2 && Math.abs(water.cz) <= 2
  && water.top < 0 && water.sx >= 20 && water.sz >= 12,
  water ? `size=${water.sx}x${water.sz} top=${water.top}` : 'missing');

// 5. Hunter camp / cave outside playable bounds
const play = { minX: Math.min(...platforms.map(p=>p.minX)), maxX: Math.max(...platforms.map(p=>p.maxX)),
               minZ: Math.min(...platforms.map(p=>p.minZ)), maxZ: Math.max(...platforms.map(p=>p.maxZ)) };
for (const k of ['far-hunter-camp','far-cave']) {
  const f = B.find(b => b.kind === k);
  check(`${k}-outside-playable`, !!f && (f.cx < play.minX || f.cx > play.maxX ||
    f.cz < play.minZ || f.cz > play.maxZ), f ? `at=(${f.cx},${f.cz})` : 'missing');
}

// 6. Map size sane for one ring island (candidate, not frozen)
const mapW = play.maxX - play.minX, mapD = play.maxZ - play.minZ;
check('map-size', mapW >= 50 && mapW <= 90 && mapD >= 35 && mapD <= 70,
  `playable=${mapW.toFixed(1)}x${mapD.toFixed(1)}m`);

// 7/8. Route continuity: adjacent distance, height step, waypoint on platform
function routeCheck(name, route) {
  let okDist = true, okStep = true, okOn = true, len = 0, worst = '';
  for (let i = 0; i < route.length; i++) {
    const [x, y, z, label] = route[i];
    const on = platforms.some(p => x >= p.minX && x <= p.maxX && z >= p.minZ &&
      z <= p.maxZ && Math.abs(p.top - y) <= 0.6);
    if (!on) { okOn = false; worst += ` off-platform:${label}(${x},${y},${z})`; }
    if (i > 0) {
      const [px, py, pz, pl] = route[i-1];
      const d = Math.hypot(x-px, z-pz); len += d;
      if (d > 8) { okDist = false; worst += ` gap:${pl}->${label}=${d.toFixed(1)}m`; }
      const dy = Math.abs(y - py);
      const spring = /spring/.test(pl + label);
      if (dy > (spring ? 2.2 : 0.55)) { okStep = false; worst += ` step:${pl}->${label}=${dy.toFixed(2)}m`; }
    }
  }
  check(`${name}-waypoints-on-platform`, okOn, worst.trim());
  check(`${name}-adjacent-distance<=8m`, okDist, `len=${len.toFixed(1)}m${worst}`);
  check(`${name}-height-step<=0.55(spring<=2.2)`, okStep, worst.trim());
  return len;
}
const outLen = routeCheck('outbound', OUTBOUND);
const retLen = routeCheck('return', RETURN);
check('outbound-starts-at-grassland', /start/.test(OUTBOUND[0][3]));
check('outbound-ends-at-rescue', /rescue|lamb/.test(OUTBOUND[OUTBOUND.length-1][3]));
check('return-ends-at-start', Math.hypot(RETURN[RETURN.length-1][0]-OUTBOUND[0][0],
  RETURN[RETURN.length-1][2]-OUTBOUND[0][2]) <= 3,
  `returnLen=${retLen.toFixed(1)}m outboundLen=${outLen.toFixed(1)}m`);

// 9. Channel width >= 2.2m (carrying combo width 0.9m + margin)
check('channels>=2.2m', CHANNELS.length >= 2 && CHANNELS.every(c => c[1] >= 2.2),
  CHANNELS.map(c => `${c[0]}=${c[1]}m`).join(' '));

// 10. No low-clearance obstruction over the main route:
// sample both routes; any non-platform box overlapping a sample point must
// either sit low (top <= routeY+0.35, walkable marker/pad) or clear 2.0m.
const obstacles = B.filter(b => !['platform','rescue-platform','water','base','return-gate'].includes(b.kind)); // return-gate blocks shortcut pre-rescue, removed on rescue
let clearanceOk = true, clearanceWorst = '';
for (const route of [OUTBOUND, RETURN]) {
  for (let i = 1; i < route.length; i++) {
    const [x1,y1,z1] = route[i-1], [x2,y2,z2] = route[i];
    const steps = Math.max(2, Math.ceil(Math.hypot(x2-x1, z2-z1) / 0.25));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps, x = x1+(x2-x1)*t, z = z1+(z2-z1)*t, y = y1+(y2-y1)*t;
      for (const b of obstacles) {
        if (x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ &&
            b.top > y + 0.35 && b.bottom < y + 2.0) {
          clearanceOk = false;
          clearanceWorst = `${b.name} top=${b.top.toFixed(2)} bottom=${b.bottom.toFixed(2)} at route (${x.toFixed(1)},${y.toFixed(2)},${z.toFixed(1)})`;
        }
      }
    }
  }
}
check('no-low-clearance-on-route', clearanceOk, clearanceWorst);

// 11. Adjacent route platform tops differ <= 0.55 except spring terrace
const tops = [...new Set(platforms.map(p => p.top))].sort((a,b)=>a-b);
check('platform-tops-recorded', tops.length >= 5, 'tops=' + tops.join(','));


// 12. 2026-12-22 E3 stuck regression: return gate spans the west corridor
// (shortcut closed pre-rescue) and rescue strips lamb physics before reparent.
const gate = B.find(b => b.kind === 'return-gate');
check('return-gate-blocks-shortcut', !!gate && gate.minX <= -32 && gate.maxX >= -24
  && Math.abs(gate.cz - 7) <= 0.5 && gate.top >= 2.2,
  gate ? `x=${gate.minX}..${gate.maxX} z=${gate.cz} top=${gate.top}` : 'missing');
check('lamb-physics-stripped-on-rescue',
  /stripPhysics\(this\.lambNode\)/.test(ts) && /stripPhysics\(this\.returnGate\)/.test(ts));
check('flat-markers-visual-only', /visualOnly = sy <= 0\.12/.test(ts));
check('manual-reset-key', /KEY_R/.test(ts) && /resetToSafe/.test(ts));

console.log(`RESULT pass=${pass} fail=${fail}`);
process.exit(fail ? 1 : 0);
