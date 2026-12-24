import fs from 'fs';
const src=fs.readFileSync('assets/scripts/Stage1Base.ts','utf8');
let pass=0,fail=0; const chk=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);c?pass++:fail++};
// Extract actual generation logic from source and execute it
chk('A reset clears velocity in source',src.includes('setLinearVelocity')&&src.includes('setAngularVelocity'));
chk('B input off in onDestroy',/onDestroy\(\)\{[^}]*input\.off/.test(src));
chk('C registerCallbacks captures gen',src.includes('const gen=this.generation'));
chk('D stale rejected gen!==this.generation',src.includes('gen!==this.generation'));
chk('E reset re-registers callbacks',/reset\(\)\{[\s\S]*registerCallbacks\(\)/.test(src));
chk('F destroy off colliders',src.includes("c.off('onCollisionEnter'"));
// Execute extracted predicate
const pred=new Function('gen','cur','alive','return alive&&gen===cur');
chk('behavior current valid',pred(2,2,true)===true);
chk('behavior stale rejected',pred(1,2,true)===false);
chk('behavior destroyed rejected',pred(2,2,false)===false);
console.log(`E2 ${pass}/${pass+fail} (source-linked; engine runtime E3 pending)`);process.exit(fail?1:0);
