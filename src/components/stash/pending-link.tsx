"use client";
import Link, { useLinkStatus } from "next/link";
import { useEffect, useId, type ComponentProps } from "react";
import { announceReadNavigation } from "./use-discard-guard";
import { startDestination, endDestination } from "./navigation-pending";

function Feedback({ href }: { href: string }) {
  const { pending } = useLinkStatus();
  const id = useId();
  useEffect(() => {
    if (pending) startDestination(id, href);
    else endDestination(id);
    return () => endDestination(id);
  }, [pending, href, id]);
  return pending ? (
    <span
      className="navigation-feedback"
      role="status"
      aria-label="Loading destination"
    >
      <span aria-hidden="true">•••</span>
    </span>
  ) : null;
}
/** Keep Next's dynamic loading-boundary prefetch; no persistent private cache. */
export default function PendingLink({
  children,
  className = "",
  ...props
}: ComponentProps<typeof Link>) {
  const href =
    typeof props.href === "string" ? props.href : (props.href.pathname ?? "");
  return (
    <Link
      {...props}
      onNavigate={(event) => {
        announceReadNavigation();
        props.onNavigate?.(event);
      }}
      className={"pending-link " + className}
    >
      {children}
      <Feedback href={href} />
    </Link>
  );
}
