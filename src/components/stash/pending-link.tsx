"use client";
import Link, { useLinkStatus } from "next/link";
import type { ComponentProps } from "react";
import {announceReadNavigation} from "./use-discard-guard";

function Feedback(){
  const {pending}=useLinkStatus();
  return pending ? <span className="navigation-feedback" role="status" aria-label="Loading destination"><span aria-hidden="true">•••</span></span> : null;
}
/** Keep Next's dynamic loading-boundary prefetch; no persistent private cache. */
export default function PendingLink({children,className="",...props}:ComponentProps<typeof Link>){
  return <Link {...props} onNavigate={event=>{announceReadNavigation();props.onNavigate?.(event);}} className={"pending-link "+className}>{children}<Feedback/></Link>;
}
