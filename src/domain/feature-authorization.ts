const phase2Actions=new Set(['shared','shared_metadata','lend','borrow','receive','repay','net','void','note','person_add','person_edit','person_archive','alias_add','alias_remove','group','group_archive']);
const phase25Actions=new Set(['personal_add','personal_edit','personal_void','category_add','category_rename','category_archive','category_alias','forget']);
export function actionAllowed25(action:string|undefined,payload:Record<string,unknown>|undefined,flags:{phase2:boolean;phase25:boolean}){
  if(!flags.phase25)return false;
  if(phase2Actions.has(action??''))return flags.phase2;
  if(action==='controls')return payload?.entity==='personal'||flags.phase2;
  if(action==='flow')return payload?.kind==='nav'||flags.phase2;
  return phase25Actions.has(action??'');
}
