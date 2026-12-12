import assert from 'assert';import {Sandbox} from './fi08-run/Sandbox.ts';
const sb=new Sandbox();sb.log=[];
sb.boxes=[{name:'crate',x:1.2,z:0,hx:0.6,hz:0.6,movable:true,node:{active:true,setPosition(){}}}];
sb.sheep.pos={x:0,z:0};const before=sb.boxes[0].x;
sb.tryTopHit({x:1,z:0},true);
console.log('FI08 before',before,'after',sb.boxes[0].x);
assert.strictEqual(sb.boxes[0].x,5.2,'FI08 box.x位移');
console.log('FI08 PASS');
