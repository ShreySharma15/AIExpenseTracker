"use client";
import {useState,useTransition} from "react";
import {useRouter} from "next/navigation";
import Link from "./pending-link";
export function PeopleTabs({tab,month}:{tab:string;month:string}){
 const router=useRouter(),[pending,start]=useTransition(),[requested,setRequested]=useState(tab);
 const selected=pending?requested:tab;
 return <div className="people-view-navigation">
  <nav className="page-tabs" aria-label="People views" data-pending={pending||undefined} aria-busy={pending}>
   {["contacts","groups","activity"].map(t=><Link key={t} href={"/people?"+new URLSearchParams({tab:t,month})} aria-current={selected===t?"page":undefined}
    onNavigate={event=>{event.preventDefault();setRequested(t);start(()=>router.push("/people?"+new URLSearchParams({tab:t,month}),{scroll:false}));}}>{t[0].toUpperCase()+t.slice(1)}</Link>)}
  </nav>
  {pending&&<small role="status" className="local-navigation-status">Loading {selected}…</small>}
 </div>;
}
