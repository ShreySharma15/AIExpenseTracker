/** Owner-tracked obligations only; debts between other participants are excluded. */
export function sharedStatus(obligations:readonly {direction:string;original_paise:string;remaining_paise:string}[]){
 let receivable=0n,payable=0n,partiallyPaid=false;
 for(const o of obligations){
  const original=BigInt(o.original_paise),remaining=BigInt(o.remaining_paise);
  if(original<0n||remaining<0n||remaining>original||!['receivable','payable'].includes(o.direction))throw Error('Shared obligations are inconsistent');
  if(o.direction==='receivable')receivable+=remaining;else payable+=remaining;
  partiallyPaid ||= remaining<original;
 }
 return {label:!obligations.length?'No tracked balance':receivable+payable===0n?'Settled':partiallyPaid?'Partially settled':'Outstanding',receivable,payable};
}
