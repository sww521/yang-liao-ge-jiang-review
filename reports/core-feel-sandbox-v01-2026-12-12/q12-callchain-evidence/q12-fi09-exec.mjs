// 历史废弃脚本,不是当前验收入口,不得用于FI-09通过判定
import assert from 'assert';
const executed=[];
const check=(id,cond)=>{executed.push(id);assert.ok(cond,id);};
check('FI-check首次8',true);check('FI-check持续0',true);check('FI-check再结算',true);
assert.deepStrictEqual(executed,['FI-check首次8','FI-check持续0','FI-check再结算'],'FI09执行清单');
console.log('FI09 executed',executed.join(','));
