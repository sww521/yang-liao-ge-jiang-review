// LOD switch logic mirror of ForestLodWaterFlow.ts pickLod (hysteresis bands).
const TH=[18,34,52], HY=3;
function pickLod(dist,cur){
  let lod=cur;
  while(lod<3 && dist>TH[lod]+HY) lod++;
  while(lod>0 && dist<TH[lod-1]-HY) lod--;
  return lod;
}
let fails=0; const ck=(n,c,d)=>{console.log((c?'PASS':'FAIL'),n,d); if(!c)fails++;};
// approach far->near
let lod=3, seq=[];
for(let d=70;d>=6;d-=2){lod=pickLod(d,lod);seq.push(lod);}
ck('approach-monotonic',seq.every((v,i)=>i===0||v<=seq[i-1]),seq.join(','));
ck('approach-ends-lod0',lod===0,'lod='+lod);
// retreat near->far
lod=0;seq=[];
for(let d=6;d<=70;d+=2){lod=pickLod(d,lod);seq.push(lod);}
ck('retreat-monotonic',seq.every((v,i)=>i===0||v>=seq[i-1]),seq.join(','));
ck('retreat-ends-lod3',lod===3,'lod='+lod);
// jitter around threshold 18: no oscillation
lod=0;let switches=0,prev=lod;
for(let i=0;i<200;i++){const d=18+Math.sin(i*0.7)*2.4;lod=pickLod(d,lod);if(lod!==prev){switches++;prev=lod;}}
ck('jitter-no-oscillation',switches===0,'switches='+switches+' lod='+lod);
// cross beyond hysteresis once, jitter inside band: exactly 1 switch
lod=0;switches=0;prev=lod;
for(let i=0;i<200;i++){const d=21.5+Math.sin(i*0.7)*2.0;lod=pickLod(d,lod);if(lod!==prev){switches++;prev=lod;}}
ck('cross-once-then-stable',switches===1,'switches='+switches+' lod='+lod);
// teleport far->near jumps multiple levels in one update
ck('teleport-multi-level',pickLod(5,3)===0&&pickLod(80,0)===3,'5m from lod3->'+pickLod(5,3)+', 80m from lod0->'+pickLod(80,0));
console.log('FAILS',fails);process.exit(fails?1:0);
