import assert from 'node:assert/strict';
import {parseFinancialIntent25} from '../src/domain/phase25-intents.ts';
import {allocateShares} from '../src/domain/splits.ts';

/** Disposable in-memory fixture only; never reads hosted configuration. */
export async function seedCategoryFixture(db,owner,today){
 const value=async(sql,args=[]) =>(await db.query(sql,args)).rows[0].v;
 const housing=await value("select id v from public.expense_categories where owner_id=$1 and builtin_key='Rent & Housing'",[owner]);
 await value("select public.phase25_category($1,'rename',$2,'Flat') v",[owner,housing]);
 const members=[];
 for(const name of ['Category Rahul','Category Karan','Category Asha','Category Neha']){
  const row=await db.query('insert into public.people(id,owner_id,display_name) values(gen_random_uuid(),$1,$2) returning id',[owner,name]);members.push(row.rows[0].id);
 }
 const group=await value("select public.save_expense_group(gen_random_uuid(),'W103',$1::uuid[],false) v",[members]);
 const context=await value('select public.phase25_context($1) v',[owner]);
 const result=parseFinancialIntent25('80 vim+scrubber split W103, flat: Stage261 category fixture',new Date(today+'T06:00:00Z'),context);
 assert.equal(result?.status,'valid');const intent=result.value;assert.equal(intent.kind,'shared');assert.equal(intent.category.name,'Flat');
 const entry=await value("select public.phase25_mutate($1,'stage261-category-fixture','shared',$2::jsonb) v",[owner,JSON.stringify({date:today,amount:intent.amount,description:intent.description,category:intent.category.name,payer:null,group,method:'equal',shares:[{person_id:null},...members.map(person_id=>({person_id}))],note:intent.note})]);
 assert.deepEqual(allocateShares(8000n,'equal',[1n,1n,1n,1n,1n]),[1600n,1600n,1600n,1600n,1600n]);
 return {scope:'isolated synthetic only',id:entry.id,group,month:today.slice(0,7),category:'Flat',amount:'8000',personal:'1600',cash:'-8000',receivable:'6400'};
}
