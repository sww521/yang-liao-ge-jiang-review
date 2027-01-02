globalThis.FileReader = class {
  readAsArrayBuffer(b){b.arrayBuffer().then(x=>{this.result=x;this.onloadend?.();this.onload?.();});}
  readAsDataURL(b){b.arrayBuffer().then(x=>{this.result='data:application/octet-stream;base64,'+Buffer.from(x).toString('base64');this.onloadend?.();this.onload?.();});}
};
import fs from 'fs';
import path from 'path';
const ROOT = process.env.HOME + '/workspace/yang-treejs-grass-002/stage/reports/YLJ-TREEJS-GRASS-VISUAL-PROTOTYPE-002';
const lib = await import('@casmo/tree.js');
const sp = await import('@casmo/tree.js/species');
const log = [];
function L(s){ console.log(s); log.push(s); }
async function bake(name, def, seed, opts={}) {
  const t0 = Date.now();
  try {
    const plant = lib.createPlant(def, { seed, growth: 1, season: opts.season ?? 0.35 });
    const glb = await lib.exportBakedPlant(plant, { growth: 1, season: opts.season ?? 0.35, windAttributes: !!opts.wind, occlusionInVertexColors: true });
    const buf = Buffer.from(glb);
    fs.writeFileSync(path.join(ROOT,'glb',name+'.glb'), buf);
    L(`OK ${name} seed=${seed} bytes=${buf.length} ms=${Date.now()-t0} wind=${!!opts.wind}`);
    return true;
  } catch(e) {
    L(`FAIL ${name} seed=${seed} error=${e && e.stack ? e.stack.split('\n').slice(0,4).join(' | ') : e}`);
    return false;
  }
}
function saveDef(name, def){ fs.writeFileSync(path.join(ROOT,'definitions',name+'.plant.json'), JSON.stringify(def,null,2)); }

// 1) Seven styles, same species oak, same seed 7, same season
for (const styleName of lib.STYLE_NAMES) {
  const style = await lib.loadStyle(styleName);
  const def = style.apply(sp.oak);
  saveDef(`oak-${styleName}-original`, def);
  await bake(`oak-${styleName}`, def, 7);
}
// 2) Species x seeds, painterly (most promising for oblique camera per guide)
for (const [spName, species] of [['oak',sp.oak],['birch',sp.birch],['spruce',sp.spruce]]) {
  const style = await lib.loadStyle('painterly');
  const def = style.apply(species);
  saveDef(`${spName}-painterly-original`, def);
  for (const seed of [3,7,11]) await bake(`${spName}-painterly-seed${seed}`, def, seed);
  // stylized seed7 for candidate comparison
  const st = await lib.loadStyle('stylized');
  const def2 = st.apply(species);
  saveDef(`${spName}-stylized-original`, def2);
  await bake(`${spName}-stylized-seed7`, def2, 7);
}
// 3) Refined candidates (Tree Editor equivalent parameter + sculpt edits, recorded in report)
function refineOak(def){
  const d = JSON.parse(JSON.stringify(def));
  d.name = 'Oak-YangRefined';
  d.tree.trunk.length = 3.4;          // shorter trunk, crown lower & wider for game scale
  d.tree.trunk.radius = 0.62;         // thicker, readable silhouette
  d.tree.trunk.bend = 0.12;           // less lean
  d.tree.branches[0].count = 6;
  d.tree.branches[0].angle = 66;      // wider spreading limbs
  d.tree.branches[0].length = 0.95;
  d.tree.branches[0].bend = 0.18;
  d.tree.branches[0].gravity = 0.03;
  d.tree.branches[1].count = 4;
  d.tree.branches[1].angle = 52;
  d.tree.branches[2].count = 4;
  // crownOutline is in online guide but NOT in npm 1.1.0 (parseDefinition rejects) -> use lengthProfile
  d.tree.branches[0].lengthProfile = [{t:0.45,value:1.1},{t:0.75,value:1},{t:1,value:0.55}];
  d.leaves.count = 84;                // denser masses, smaller each -> less ball-clump read
  d.leaves.size = 0.72;
  d.leaves.sizeVariation = 0.35;
  if (d.fruit) d.fruit.count = 0;     // no brown dots competing at game distance
  d.materials.bark.color = '#9a7a56'; // warmer bark
  // brighter spring-green palette, keep saturation below hero sheep
  d.season.leafColor = [
    {t:0,value:'#b7d977'},{t:0.2,value:'#6fae4a'},{t:0.52,value:'#5da244'},
    {t:0.62,value:'#8fbf57'},{t:0.78,value:'#c9a24a'},{t:0.97,value:'#a8742f'},{t:1,value:'#b7d977'}];
  d.wind = { trunk: 0.05, branches: 0.35, leaves: 0.8, frequency: 0.9 };
  d.tree.sculpts = [
    { action:'leaves', seed:7, path:'0', coverage:1 },
  ];
  return d;
}
function refineSpruce(def){
  const d = JSON.parse(JSON.stringify(def));
  d.name = 'Spruce-YangRefined';
  d.tree.trunk.length = Math.max(3.2, (d.tree.trunk.length||6)*0.72);
  d.tree.trunk.radius = Math.max(0.34,(d.tree.trunk.radius||0.4)*1.25);
  d.tree.trunk.bend = 0.05;
  if (d.tree.branches[0]) { d.tree.branches[0].angle = 78; d.tree.branches[0].gravity = 0.18; }
  if (d.tree.branches[0]) d.tree.branches[0].lengthProfile = [{t:0,value:1.15},{t:0.5,value:0.75},{t:1,value:0.25}];
  d.leaves.count = Math.round((d.leaves.count||60)*1.25);
  d.leaves.size = (d.leaves.size||0.7)*0.88;
  if (d.fruit) d.fruit.count = 0;
  d.materials.bark.color = '#8a6a4c';
  d.season.leafColor = [
    {t:0,value:'#7fbf6a'},{t:0.25,value:'#3f7d4e'},{t:0.6,value:'#35704a'},
    {t:0.85,value:'#4c8a55'},{t:1,value:'#7fbf6a'}];
  d.wind = { trunk: 0.04, branches: 0.25, leaves: 0.6, frequency: 0.8 };
  d.tree.sculpts = [ { action:'leaves', seed:7, path:'0', coverage:1 } ];
  return d;
}
const painterly = await lib.loadStyle('painterly');
const oakRef = refineOak(painterly.apply(sp.oak));
const spruceRef = refineSpruce(painterly.apply(sp.spruce));
for (const [name,def] of [['oak-refined',oakRef],['spruce-refined',spruceRef]]) {
  try { lib.parseDefinition(JSON.stringify(def)); L(`parseDefinition OK ${name}`); }
  catch(e){ L(`parseDefinition FAIL ${name}: ${e.message} field=${e.field||''}`); }
  saveDef(name, def);
  await bake(name, def, 7, {season:0.35});
  await bake(name+'-wind', def, 7, {season:0.35, wind:true});
  await bake(name+'-spring', def, 7, {season:0.12});
}
fs.writeFileSync(path.join(ROOT,'logs','generate.log'), log.join('\n')+'\n');
L('DONE');
