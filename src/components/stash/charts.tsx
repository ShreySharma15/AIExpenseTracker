"use client";
import {useState} from "react";
import Link from "next/link";
import {ratio,type CategoryTotal,type ReadModel} from "@/domain/stash";
import {Money,usePreferences} from "./preferences";
import {CategoryIcon} from "./category-icon";
import {shiftCalendarDay} from "@/domain/reporting";

export function CategoryChart({categories,total,month,compact=false}:{categories:CategoryTotal[];total:string;month:string;compact?:boolean}){
  const [selected,select]=useState<string|null>(null),[mode,setMode]=useState("bubbles");const {hidden}=usePreferences();
  const sorted=[...categories].sort((a,b)=>BigInt(a.personal_paise)>BigInt(b.personal_paise)?-1:BigInt(a.personal_paise)<BigInt(b.personal_paise)?1:a.name.localeCompare(b.name));
  if(!sorted.length)return <div className="empty"><p>No spending in this period.</p><small>Category charts appear after you record an expense.</small></div>;
  const visible=sorted.slice(0,5),rest=sorted.slice(5),restTotal=rest.reduce((n,c)=>n+BigInt(c.personal_paise),0n);
  const bubbles=rest.length?[...visible,{category_id:null,name:`${rest.length} more categories`,personal_paise:restTotal.toString()}]:visible;
  const largest=Math.max(...bubbles.map(c=>ratio(c.personal_paise,total)));
  return <div className="category-chart">
    {!compact&&<div className="segmented" aria-label="Category chart style">{["bubbles","donut","bars"].map(view=><button key={view} onClick={()=>setMode(view)} aria-pressed={mode===view}>{view[0].toUpperCase()+view.slice(1)}</button>)}</div>}
    {mode==="bubbles"&&<div className="glass-bubbles" aria-label={hidden?"Spending chart hidden":"Category spending; bubble area represents personal spending"}>{bubbles.map((category,index)=>{
      const diameter=Math.sqrt(ratio(category.personal_paise,total)/largest)*188;
      return <button key={category.category_id??"more"} className={`glass-bubble bubble-${index} ${selected===category.category_id?"bubble-selected":""}`} style={{width:`${diameter}px`,height:`${diameter}px`}} onClick={()=>select(category.category_id)} aria-label={hidden?`${category.name}, amount hidden`:`${category.name}, ${(ratio(category.personal_paise,total)*100).toFixed(1)} percent`}><span className="bubble-content">{diameter>70&&<><span>{category.name}</span><strong>{hidden?"••••":`${(ratio(category.personal_paise,total)*100).toFixed(1)}%`}</strong></>}</span></button>;
    })}</div>}
    {mode==="donut"&&<div className="donut-wrap"><svg viewBox="0 0 200 200" role="img" aria-label={hidden?"Category proportions hidden":"Category proportions; full accessible values in list below"}><circle cx="100" cy="100" r="70" fill="none" stroke="var(--divider)" strokeWidth="30"/>{sorted.map((c,i)=>{const circumference=2*Math.PI*70,offset=sorted.slice(0,i).reduce((n,x)=>n+ratio(x.personal_paise,total),0);return <circle key={c.category_id??c.name} cx="100" cy="100" r="70" fill="none" stroke={`var(--chart-${i%6})`} strokeWidth="30" strokeDasharray={`${ratio(c.personal_paise,total)*circumference} ${circumference}`} strokeDashoffset={-offset*circumference} transform="rotate(-90 100 100)"/>;})}</svg><div><small>Personal spending</small><strong><Money value={total}/></strong></div></div>}
    <ul className="category-ranking">{(compact?sorted.slice(0,4):sorted).map(category=><li key={category.category_id??category.name}><CategoryIcon name={category.builtin_key??category.name} icon={category.style_icon} color={category.style_color}/><Link href={`/transactions?month=${month}&category=${category.category_id??""}`} className="category-rank-copy"><span>{category.name}</span><span className="rank-track"><span style={{width:`${ratio(category.personal_paise,total)*100}%`}}/></span></Link><div><strong><Money value={category.personal_paise}/></strong><small>{hidden?"Proportion hidden":`${(ratio(category.personal_paise,total)*100).toFixed(1)}%`}</small></div></li>)}</ul>
    {selected&&<Link className="text-link" href={`/transactions?month=${month}&category=${selected}`}>View selected category transactions →</Link>}
    {compact&&sorted.length>4&&<Link href={`/insights?month=${month}`} className="text-link">All {sorted.length} categories →</Link>}
  </div>;
}
export function DailyChart({data}:{data:ReadModel}){
  const {hidden}=usePreferences();const maximum=data.daily.reduce((n,d)=>BigInt(d.personal_paise)>n?BigInt(d.personal_paise):n,0n);
  if(!maximum)return <div className="empty">No daily spending to chart.</div>;
  const points:{day:string;personal_paise:string}[]=[];
  if(data.days<=366){for(let day=data.start;day<data.end;day=shiftCalendarDay(day,1))points.push({day,personal_paise:data.daily.find(d=>d.day===day)?.personal_paise??"0"});}
  else points.push(...data.daily);
  return <div><div className="daily-bars" aria-label={hidden?"Daily spending hidden":"Recorded daily personal spending; no forecast"}>{points.map((d,i)=><Link href={`/transactions?period=day&day=${d.day}`} key={d.day} className="daily-bar-column" aria-label={hidden?`${d.day}, amount hidden`:`${d.day}; view recorded spending`}><span style={{height:`${ratio(d.personal_paise,maximum)*100}%`}}/>{(i===0||i===points.length-1||i%7===0)&&<small>{d.day.slice(8)}</small>}</Link>)}</div><details><summary>Daily amounts</summary><ul className="data-list">{data.daily.map(d=><li key={d.day}><span>{d.day}</span><Money value={d.personal_paise}/></li>)}</ul></details></div>;
}
