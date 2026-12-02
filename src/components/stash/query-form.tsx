"use client";
import {useTransition,type ComponentProps,type FormEvent} from "react";
import {useRouter} from "next/navigation";
import {confirmReadNavigation,announceReadNavigation} from "./use-discard-guard";
/** GET/read filters only. Never wraps a financial server action. */
export function QueryForm({action="",children,...props}:Omit<ComponentProps<"form">,"action"|"onSubmit"|"method">&{action?:string}){
 const router=useRouter(),[pending,start]=useTransition();
 function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(!confirmReadNavigation())return;
  announceReadNavigation();
  const url=new URL(action||location.pathname,location.href);
  url.search=new URLSearchParams([...new FormData(event.currentTarget)].map(([k,v])=>[k,String(v)])).toString();
  start(()=>router.push(url.pathname+url.search,{scroll:false}));
 }
 return <form {...props} action={action} method="get" onSubmit={submit} aria-busy={pending}>
  {children}{pending&&<small role="status">Updating results…</small>}
 </form>;
}
