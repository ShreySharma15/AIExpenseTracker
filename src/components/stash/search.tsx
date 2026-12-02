"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {confirmReadNavigation,announceReadNavigation} from "./use-discard-guard";
export function Search({
  value = "",
  label = "Search description, notes and people",
}: {
  value?: string;
  label?: string;
}) {
  const router = useRouter(),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null),
    [pending, startTransition] = useTransition();
  const [input, setInput] = useState(value),
    [seen, setSeen] = useState(value);
  if (seen !== value) {
    setSeen(value);
    setInput(value);
  }
  useEffect(() => {
    const cancel=()=>{
      if (timer.current) clearTimeout(timer.current);
      timer.current=null;
    };
    window.addEventListener("stash-read-navigation",cancel);
    return ()=>{cancel();window.removeEventListener("stash-read-navigation",cancel);};
  },[]);
  return (
    <label>
      {label}
      <input
        name="q"
        value={input}
        maxLength={200}
        type="search"
        onChange={(event) => {
          if (timer.current) clearTimeout(timer.current);
          const next = event.currentTarget.value;
          setInput(next);
          if ((event.nativeEvent as InputEvent).isComposing) return;
          const form = event.currentTarget.form;
          timer.current = setTimeout(() => {
            if(!confirmReadNavigation())return;
            const snapshot=form?new URLSearchParams([...new FormData(form)].map(([key,v])=>[key,String(v)])):null;
            const url = new URL(window.location.href);
            if (snapshot) url.search = snapshot.toString();
            url.searchParams.set("q", next);
            url.searchParams.delete("page");
            url.searchParams.delete("detail");
            announceReadNavigation();
            startTransition(() =>
              router.replace(url.pathname + url.search, { scroll: false }),
            );
          }, 400);
        }}
      />
      {pending && <small role="status">Searching…</small>}
    </label>
  );
}
