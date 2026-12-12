import {Sandbox} from './Sandbox.ts';
import {InputController} from './core.ts';
function mk(){const sb=new Sandbox();sb.ctrl=new InputController();sb.log=[];
 sb.boxes=[{name:'crate',x:1.2,z:0,hx:0.6,hz:0.6,movable:true,node:{active:true,setPosition(x,y,z){this.p=[x,y,z]}}}];
 sb.sheep.pos={x:0,z:0};return sb;}
let sb=mk(); sb.tryTopHit({x:1,z:0},true);
console.log('A2 burst gain qi=',sb.sheep.qi.value,'box.x=',sb.boxes[0].x);
sb.tryTopHit({x:1,z:0},false);
console.log('C1 then normal qi=',sb.sheep.qi.value,'box.x=',sb.boxes[0].x);
let sb2=mk(); sb2.tryTopHit({x:1,z:0},false);
console.log('B1 normal qi=',sb2.sheep.qi.value,'box.x=',sb2.boxes[0].x);
let sb3=mk(); sb3.tryTopHit({x:1,z:0},true); sb3.boxes[0].x=1.2; sb3.tryTopHit({x:1,z:0},false);
console.log('C1 repositioned normal qi=',sb3.sheep.qi.value,'(expect 8)');
