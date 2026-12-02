"use client";
import Link from "./pending-link";
import {useState,useTransition} from "react";
import {useRouter} from "next/navigation";
import {confirmReadNavigation,announceReadNavigation} from "./use-discard-guard";
import { ArrowLeft, ArrowRight, CalendarDays } from "lucide-react";
import { changeMonth } from "@/domain/stash";
export function MonthPicker({
  month,
  action = "/",
  params = {},
}: {
  month: string;
  action?: string;
  params?: Record<string, string>;
}) {
  const router=useRouter(),[pending,start]=useTransition(),[requested,setRequested]=useState(month);
  const displayed=pending?requested:month;
  function navigate(next:string,guardedAnchor=false){
    if(pending||!/^\d{4}-(?:0[1-9]|1[0-2])$/u.test(next))return;
    if(!guardedAnchor&&!confirmReadNavigation())return;
    announceReadNavigation();
    setRequested(next);start(()=>router.push(action+"?"+new URLSearchParams({...params,month:next}),{scroll:false}));
  }
  const url = (direction: number) =>
    action +
    "?" +
    new URLSearchParams({ ...params, month: changeMonth(month, direction) });
  const label = new Intl.DateTimeFormat("en-IN", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(displayed + "-01T00:00:00Z"));
  return (
    <div className="month-picker" data-month={month} data-month-pending={pending||undefined} aria-busy={pending}>
      <Link className="month-arrow" aria-label="Previous month" aria-disabled={pending} href={url(-1)} onNavigate={event=>{event.preventDefault();navigate(changeMonth(month,-1),true);}}>
        <ArrowLeft size={18} />
      </Link>
      <form action={action} onSubmit={event=>{event.preventDefault();navigate(String(new FormData(event.currentTarget).get("month")));}}>
        {Object.entries(params).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
        <label>
          <CalendarDays aria-hidden="true" size={17} />
          <span>{label}</span>
          <input
            type="month"
            name="month"
            value={displayed}
            disabled={pending}
            aria-label="Reporting month"
            onChange={(e) => navigate(e.currentTarget.value)}
          />
        </label>
      </form>
      <Link className="month-arrow" aria-label="Next month" aria-disabled={pending} href={url(1)} onNavigate={event=>{event.preventDefault();navigate(changeMonth(month,1),true);}}>
        <ArrowRight size={18} />
      </Link>
      {pending&&<small className="local-navigation-status" role="status">Loading {label}…</small>}
    </div>
  );
}
