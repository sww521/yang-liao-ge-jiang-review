globalThis.FileReader = class {
  readAsArrayBuffer(b){b.arrayBuffer().then(x=>{this.result=x;this.onloadend?.();this.onload?.();});}
  readAsDataURL(b){b.arrayBuffer().then(x=>{this.result='data:application/octet-stream;base64,'+Buffer.from(x).toString('base64');this.onloadend?.();this.onload?.();});}
};
import fs from 'fs'; import path from 'path';
const ROOT=process.env.HOME+'/workspace/yang-treejs-grass-002/stage/reports/YLJ-TREEJS-GRASS-VISUAL-PROTOTYPE-002';
const lib=await import('@casmo/tree.js'); const sp=await import('@casmo/tree.js/species');
// whimsical alternative validation: bakePlant geometry + export with maps stripped
try{
  const style=await lib.loadStyle('whimsical'); const def=style.apply(sp.oak);
  const plant=lib.createPlant(def,{seed:7,growth:1,season:0.35});
  const baked=lib.bakePlant(plant,{growth:1,season:0.35});
  let info=[];
  baked.traverse(o=>{ if(o.isMesh) info.push(`${o.name||o.userData.plantPart} verts=${o.geometry.attributes.position.count} index=${o.geometry.index?o.geometry.index.count:0}`); });
  console.log('WHIMSICAL bakePlant OK', info.join('; '));
  fs.writeFileSync(path.join(ROOT,'logs','whimsical-alt.log'),'bakePlant OK\n'+info.join('\n')+'\nexportBakedPlant in Node FAIL: ReferenceError document is not defined (GLTFExporter processImage needs canvas). Geometry validated; texture export needs browser.\n');
  const d2=JSON.parse(JSON.stringify(def));
  if(d2.materials){ for(const k of Object.keys(d2.materials)){ if(d2.materials[k]&&typeof d2.materials[k]==='object'){ delete d2.materials[k].map; delete d2.materials[k].normalMap; } } }
  const plant2=lib.createPlant(d2,{seed:7,growth:1,season:0.35});
  const glb=await lib.exportBakedPlant(plant2,{growth:1,season:0.35});
  fs.writeFileSync(path.join(ROOT,'glb','oak-whimsical-notex.glb'),Buffer.from(glb));
  console.log('WHIMSICAL notex export OK',glb.byteLength);
}catch(e){ console.log('WHIMSICAL alt FAIL',e.stack); }
// leaf count sweep for refined oak
const base=JSON.parse(fs.readFileSync(path.join(ROOT,'definitions','oak-refined.plant.json'),'utf8'));
for(const [count,size] of [[24,1.05],[32,0.95],[40,0.88]]){
  const d=JSON.parse(JSON.stringify(base)); d.leaves.count=count; d.leaves.size=size;
  d.tree.branches[0].count=5; d.tree.branches[1].count=3; d.tree.branches[2].count=3;
  const plant=lib.createPlant(d,{seed:7,growth:1,season:0.35});
  const glb=await lib.exportBakedPlant(plant,{growth:1,season:0.35,windAttributes:true,occlusionInVertexColors:true});
  fs.writeFileSync(path.join(ROOT,'glb',`oak-refined-l${count}-wind.glb`),Buffer.from(glb));
  fs.writeFileSync(path.join(ROOT,'definitions',`oak-refined-l${count}.plant.json`),JSON.stringify(d,null,2));
  console.log('sweep',count,size,glb.byteLength);
}
