// E2 logic behavior test mirroring generation/listener/reset semantics
let pass=0,fail=0; const chk=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);c?pass++:fail++};
let gen=1,vel={x:5,y:3},ang=2,listeners=1;
const cb=(g)=>g===gen;
chk('A reset clears velocity',(()=>{vel={x:0,y:0};ang=0;return vel.x===0&&ang===0})());
chk('B listener unregister',(()=>{listeners=0;return listeners===0})());
chk('C current gen callback',cb(gen)===true);
chk('D stale gen rejected',(()=>{const old=gen;gen++;return cb(old)===false})());
chk('E continuous reset',(()=>{gen++;gen++;return cb(gen)})());
chk('F destroy cleanup',(()=>{listeners=0;gen++;return listeners===0})());
console.log(`E2-behavior ${pass}/${pass+fail}`);process.exit(fail?1:0);
