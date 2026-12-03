"use client";

import Link from "@/components/stash/pending-link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  ChartNoAxesCombined,
  ChevronLeft,
  CircleHelp,
  Download,
  Eye,
  EyeOff,
  House,
  Layers,
  List,
  Menu,
  Plus,
  Search,
  Settings,
  Tag,
  Users,
  Wallet,
  X,
  RefreshCw,
} from "lucide-react";
import { usePreferences } from "./preferences";
import { DialogViewport } from "./dialog-viewport";
import { useDiscardGuard, hasUnsavedChanges } from "./use-discard-guard";
import { QueryForm } from "./query-form";
import { NavigationPending } from "./navigation-pending";

const destinations = [
  ["/", "Home", House],
  ["/transactions", "Transactions", List],
  ["/insights", "Insights", ChartNoAxesCombined],
  ["/people", "People", Users],
  ["/categories", "Categories", Tag],
  ["/reports", "Reports", Layers],
  ["/settings", "Settings", Settings],
  ["/telegram", "Telegram bot", BookOpen],
  ["/export", "Export data", Download],
  ["/help", "Help & guide", CircleHelp],
] as const;
const actions = [
  [
    "Personal expense",
    "Something you purchased",
    Wallet,
    "/add?kind=personal_add",
  ],
  ["Shared expense", "Split a bill with others", Users, "/add?kind=shared"],
  ["Lend money", "Someone owes you money", ArrowUpRight, "/add?kind=lend"],
  ["Borrow money", "You owe someone money", ArrowDownLeft, "/add?kind=borrow"],
  [
    "Settle up",
    "Record a repayment or explicit netting",
    Layers,
    "/add?kind=receive",
  ],
] as const;

export function Shell({ children }: { children: React.ReactNode }) {
  useDiscardGuard(false);
  const pathname = usePathname();
  const router = useRouter();
  const { hidden, setHidden } = usePreferences();
  const [collapsed, setCollapsed] = useState(false);
  const [online, setOnline] = useState(true);
  const [refreshing, startRefresh] = useTransition();
  const [freshness, setFreshness] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  useEffect(() => {
    if (pathname === "/login") return;
    let disposed = false,
      timer: ReturnType<typeof setTimeout> | undefined;
    let checking = false,
      wantsRefresh = false;
    const hide = () => {
      const root = document.querySelector<HTMLElement>(".stash-shell");
      if (root) root.style.visibility = "hidden";
    };
    const pageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        hide();
        window.location.reload();
      }
    };
    async function verify(refresh = false) {
      wantsRefresh ||= refresh;
      if (document.visibilityState !== "visible") return;
      if (checking) return;
      checking = true;
      try {
        const response = await fetch("/api/stash/session", {
          cache: "no-store",
        });
        if (disposed) return;
        if (response.status === 401) {
          hide();
          window.location.replace("/login?expired=1");
          return;
        }
        if (!response.ok) {
          if (wantsRefresh)
            setFreshness(
              "Refresh unavailable. Check your connection and retry.",
            );
          return;
        }
        if (response.ok) {
          const session = await response.json();
          if (typeof session.expires_at === "number") {
            if (timer) clearTimeout(timer);
            timer = setTimeout(
              () => void verify(),
              Math.max(
                1000,
                Math.min(
                  2147480000,
                  session.expires_at * 1000 - Date.now() + 1000,
                ),
              ),
            );
          }
          if (wantsRefresh) {
            if (hasUnsavedChanges()) {
              setFreshness("Finish or discard your changes before refreshing.");
              return;
            }
            setFreshness("");
            startRefresh(() => router.refresh());
          }
        }
      } catch {
        /* Offline is displayed separately; never retry a financial write. */
        if (wantsRefresh && !disposed)
          setFreshness("Could not refresh. Check your connection and retry.");
      } finally {
        checking = false;
        wantsRefresh = false;
      }
    }
    const focus = () => void verify(true);
    const explicit = () => {
      setFreshness("Checking session…");
      void verify(true);
    };
    window.addEventListener("pagehide", hide);
    window.addEventListener("pageshow", pageShow);
    window.addEventListener("focus", focus);
    document.addEventListener("visibilitychange", focus);
    window.addEventListener("online", focus);
    window.addEventListener("popstate", focus);
    window.addEventListener("stash-refresh", explicit);
    void verify();
    return () => {
      disposed = true;
      if (timer) clearTimeout(timer);
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("pageshow", pageShow);
      window.removeEventListener("focus", focus);
      document.removeEventListener("visibilitychange", focus);
      window.removeEventListener("online", focus);
      window.removeEventListener("popstate", focus);
      window.removeEventListener("stash-refresh", explicit);
    };
  }, [pathname, router]);
  function openAdd() {
    opener.current = document.activeElement as HTMLElement;
    dialog.current?.showModal();
  }
  function closeAdd() {
    dialog.current?.close();
    opener.current?.focus();
  }
  if (pathname === "/login") return children;
  const destinationPath =
    pathname === "/notifications" ? "/settings" : pathname;
  const title =
    pathname === "/notifications"
      ? "Notifications"
      : (destinations.find(([url]) => url === pathname)?.[1] ?? "Stash");
  return (
    <div className={`stash-shell ${collapsed ? "sidebar-collapsed" : ""}`}>
      <DialogViewport />
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <aside className="sidebar" aria-label="Main navigation">
        <Link href="/" className="brand">
          <Image
            src="/stash-icon.svg"
            alt=""
            width={42}
            height={42}
            unoptimized
          />
          <span>Stash</span>
        </Link>
        <button
          className="icon-button collapse-button"
          onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <Menu /> : <ChevronLeft />}
        </button>
        <nav>
          {destinations.map(([url, label, Icon]) => (
            <Link
              key={url}
              href={url}
              title={collapsed ? label : undefined}
              className={`nav-link ${destinationPath === url ? "selected" : ""}`}
              aria-current={destinationPath === url ? "page" : undefined}
            >
              <Icon aria-hidden="true" size={21} />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
        <Link href="/settings" className="workspace">
          <span className="avatar">S</span>
          <span>
            Private workspace<small>Only you · INR</small>
          </span>
        </Link>
      </aside>
      <div className="workspace-content">
        <header className="topbar">
          <div>
            <p className="eyebrow mobile-brand">Stash</p>
            <h1>{title}</h1>
            <p className="page-subtitle">
              {pathname === "/"
                ? "Your financial overview at a glance"
                : "Your private expense workspace"}
            </p>
          </div>
          <QueryForm className="header-search" action="/search">
            <Search aria-hidden="true" size={21} />
            <label className="sr-only" htmlFor="global-search">
              Search transactions, people and notes
            </label>
            <input
              id="global-search"
              name="q"
              placeholder="Search transactions, people, notes…"
              maxLength={80}
            />
          </QueryForm>
          <button
            className="icon-button"
            aria-label="Refresh current page"
            aria-busy={refreshing}
            disabled={!online || refreshing}
            onClick={() => window.dispatchEvent(new Event("stash-refresh"))}
          >
            <RefreshCw size={19} />
          </button>
          <button
            className="icon-button"
            onClick={() => setHidden(!hidden)}
            aria-label={hidden ? "Show amounts" : "Hide amounts"}
            aria-pressed={hidden}
          >
            {hidden ? <EyeOff /> : <Eye />}
          </button>
          <Link
            className="icon-button calendar-link"
            href="/insights?view=calendar#calendar"
            aria-label="Open calendar"
          >
            <CalendarDays />
          </Link>
          <button className="primary desktop-add" onClick={openAdd}>
            <Plus size={19} aria-hidden="true" />
            Add transaction
          </button>
        </header>
        {(freshness || refreshing) && (
          <div className="freshness-controls" role="status">
            {refreshing ? "Refreshing current ledger…" : freshness}
          </div>
        )}
        {!online && (
          <div className="offline-banner" role="status">
            You’re offline. Financial changes need an internet connection.{" "}
            <button onClick={() => router.refresh()}>Retry</button>
          </div>
        )}
        <div id="main-content" className="page-content" tabIndex={-1}>
          <NavigationPending>{children}</NavigationPending>
        </div>
      </div>
      <nav className="mobile-nav" aria-label="Mobile navigation">
        {destinations
          .filter(([url]) => url === "/" || url === "/insights")
          .map(([url, label, Icon]) => (
            <Link
              key={url}
              href={url}
              aria-current={destinationPath === url ? "page" : undefined}
            >
              <Icon aria-hidden="true" size={21} />
              <span>{label}</span>
            </Link>
          ))}
        <button
          className="add-orb"
          onClick={openAdd}
          aria-label="Add transaction"
        >
          <Plus size={27} />
        </button>
        <Link
          href="/people"
          aria-current={pathname === "/people" ? "page" : undefined}
        >
          <Users aria-hidden="true" size={21} />
          <span>People</span>
        </Link>
        <Link
          href="/settings"
          aria-current={destinationPath === "/settings" ? "page" : undefined}
        >
          <Settings aria-hidden="true" size={21} />
          <span>Profile</span>
        </Link>
      </nav>
      <dialog
        ref={dialog}
        className="add-dialog"
        aria-labelledby="add-title"
        onClose={() => opener.current?.focus()}
        onClick={(e) => {
          if (e.target === e.currentTarget) closeAdd();
        }}
      >
        <header className="section-heading">
          <h2 id="add-title">Add transaction</h2>
          <button
            className="icon-button"
            onClick={closeAdd}
            aria-label="Close add transaction"
          >
            <X />
          </button>
        </header>
        <p className="muted">Choose what you’d like to record.</p>
        <div className="action-options">
          {actions.map(([label, explanation, Icon, href]) => (
            <Link
              key={label}
              href={href}
              className="action-option"
              onClick={closeAdd}
            >
              <span className="category-icon">
                <Icon size={23} />
              </span>
              <span>
                <strong>{label}</strong>
                <small>{explanation}</small>
              </span>
              <ChevronLeft className="rotate-180" size={18} />
            </Link>
          ))}
        </div>
      </dialog>
    </div>
  );
}
