import test from 'node:test';
import assert from 'node:assert/strict';
import {sharedStatus} from '../src/domain/shared-status.ts';
test('shared settlement status preserves exact independent directions, settled/partial states and excludes untracked debts',()=>{
 const debt=(direction:string,original:string,remaining:string)=>({direction,original_paise:original,remaining_paise:remaining});
 assert.deepEqual(sharedStatus([]),{label:'No tracked balance',receivable:0n,payable:0n});
 assert.deepEqual(sharedStatus([debt('receivable','101','101'),debt('payable','201','201')]),{label:'Outstanding',receivable:101n,payable:201n});
 assert.equal(sharedStatus([debt('receivable','101','100')]).label,'Partially settled');
 assert.equal(sharedStatus([debt('receivable','101','0')]).label,'Settled');
 assert.equal(sharedStatus([debt('receivable','999999999999','999999999999'),debt('receivable','999999999999','999999999999')]).receivable,1999999999998n);
 for(const row of [debt('invalid','1','1'),debt('receivable','1','2'),debt('payable','1','-1')])assert.throws(()=>sharedStatus([row]));
});
