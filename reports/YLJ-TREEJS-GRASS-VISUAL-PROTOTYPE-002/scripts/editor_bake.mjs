globalThis.FileReader=class{readAsArrayBuffer(b){b.arrayBuffer().then(x=>{this.result=x;this.onloadend?.();this.onload?.();});}readAsDataURL(b){b.arrayBuffer().then(x=>{this.result='data:application/octet-stream;base64,'+Buffer.from(x).toString('base64');this.onloadend?.();this.onload?.();});}};
import fs from 'fs';import path from 'path';
const ROOT=process.env.HOME+'/workspace/yang-treejs-grass-002/stage/reports/YLJ-TREEJS-GRASS-VISUAL-PROTOTYPE-002';
const lib=await import('@casmo/tree.js');
const def=JSON.parse(fs.readFileSync(path.join(ROOT,'definitions','oak-editor-refined.plant.json'),'utf8'));
try{ lib.parseDefinition(JSON.stringify(def)); console.log('editor def parse OK in npm 1.1.0'); }
catch(e){ console.log('editor def parse FAIL in npm 1.1.0:',e.message); }
const d2=JSON.parse(JSON.stringify(def)); delete d2.tree.crownOutline;
fs.writeFileSync(path.join(ROOT,'definitions','oak-editor-refined-npm110.plant.json'),JSON.stringify(d2,null,2));
try{
 const plant=lib.createPlant(d2,{seed:7,growth:1,season:0.35});
 const glb=await lib.exportBakedPlant(plant,{growth:1,season:0.35,windAttributes:true,occlusionInVertexColors:true});
 fs.writeFileSync(path.join(ROOT,'glb','oak-editor-refined-wind.glb'),Buffer.from(glb));
 console.log('editor stripped bake OK',glb.byteLength);
}catch(e){ console.log('editor stripped bake FAIL',e.stack); }
