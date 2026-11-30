import {randomUUID} from "node:crypto";
import {saveExpense} from "@/app/actions";
import {Button} from "@/components/ui/button";
import {NoteField} from "@/components/note-field";
import type {Entry} from "@/domain/stash";
export function PersonalForm({month,today,categories,row}:{month:string;today:string;categories:readonly {id:string;name:string;archived?:boolean}[];row?:Entry}){
  const amount=row?(BigInt(row.amount_paise)/100n).toString()+"."+(BigInt(row.amount_paise)%100n).toString().padStart(2,"0"):undefined;
  return <form action={saveExpense} className="form-grid">
    <input type="hidden" name="month" value={month}/>{row?<><input type="hidden" name="id" value={row.id}/><input type="hidden" name="version" value={row.version}/></>:<input type="hidden" name="request" value={randomUUID()}/>}
    <label className="full-width">Amount (₹)<input className="amount-input" name="amount" inputMode="decimal" pattern="[0-9]{1,10}(\.[0-9]{1,2})?" defaultValue={amount} placeholder="0.00" required/></label>
    <label className="full-width">Description<input name="description" defaultValue={row?.description} placeholder="e.g. Lunch, groceries" maxLength={200} required/></label>
    <label>Category<select name="category" defaultValue={row?.category??"Other"}>{[...new Set([...(row?.category?[row.category]:[]),...categories.filter(c=>!c.archived).map(c=>c.name)])].map(name=><option key={name}>{name}</option>)}</select></label>
    <label>Date<input name="occurred_on" type="date" defaultValue={row?.occurred_on??today} required/></label>
    <label className="full-width">Coverage (optional)<input name="coverage" defaultValue={row?.coverage??""} maxLength={120} placeholder="A label, not a recurring payment"/></label>
    <NoteField value={row?.note} wide/>
    <Button type="submit" name="action" value={row?"edit":"create"} className="full-width">{row?"Save changes":"Add expense"}</Button>
  </form>;
}
