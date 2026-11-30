"use client";
import {useEffect,useRef,useTransition} from "react";
import {useRouter} from "next/navigation";
export function Search({value="",label="Search description, notes and people"}:{value?:string;label?:string}){
  const router=useRouter(),timer=useRef<ReturnType<typeof setTimeout>|null>(null),[pending,startTransition]=useTransition();
  useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);},[]);
  return <label>{label}<input name="q" defaultValue={value} maxLength={200} type="search" onChange={event=>{
    if(timer.current)clearTimeout(timer.current);const next=event.currentTarget.value;
    timer.current=setTimeout(()=>{const url=new URL(window.location.href);url.searchParams.set("q",next);url.searchParams.delete("page");url.searchParams.delete("detail");startTransition(()=>router.replace(url.pathname+url.search,{scroll:false}));},400);
  }}/>{pending&&<small role="status">Searching…</small>}</label>;
}
