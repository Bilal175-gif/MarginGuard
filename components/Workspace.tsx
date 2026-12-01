"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeftRight,
  ArrowRight,
  BarChart3,
  Bell,
  Box,
  Building2,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Compass,
  GitFork,
  House,
  LogOut,
  Menu,
  Moon,
  PlayCircle,
  ReceiptText,
  Search,
  Settings,
  ShieldCheck,
  Store,
  Sun,
  Truck,
  Upload,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useDemo } from "@/lib/demo";
import { PERSONAS, getPersonaMedia } from "@/lib/media";
import AiAssistant from "./AiAssistant";
import Brand from "./Brand";
import Dashboard from "./Dashboard";
import { DemoShowcase, SpotlightTour } from "./DemoTour";
import Login from "./Login";
import Workflows from "./Workflows";
import "./shell.css";
import "./assistant-demo.css";

const groups: Array<[string, Array<[string, string, LucideIcon]>]> = [
  [
    "Workspace",
    [
      ["dashboard", "Overview", House],
      ["demo", "How to use · Demo", PlayCircle],
      ["orders", "Orders", Box],
      ["settlements", "Courier settlements", Truck],
      ["reconciliation", "Reconciliation", ArrowLeftRight],
    ],
  ],
  [
    "Financial intelligence",
    [
      ["margin-guard", "Margin Guard", ShieldCheck],
      ["tax-ledger", "Tax ledger", ReceiptText],
      ["reports", "Reports", BarChart3],
    ],
  ],
  [
    "Administration",
    [
      ["audit-logs", "Audit logs", ClipboardList],
      ["settings", "Settings", Settings],
    ],
  ],
  ["Developer", [["architecture", "Architecture", GitFork]]],
];
const restricted = ["dashboard", "reports", "settings", "audit-logs", "tax-ledger"];

export default function Workspace({ page }: { page: string }) {
  const demo = useDemo(),
    router = useRouter(),
    session = demo.session;
  const [mobile, showMobile] = useState(false),
    [dark, theme] = useState(false),
    [panel, setPanel] = useState(""),
    [query, search] = useState("");
  const [aiOpen, setAiOpen] = useState(false),
    [aiPrompt, setAiPrompt] = useState("");
  const [tourActive, setTourActive] = useState(false),
    [tourStep, setTourStep] = useState(0);

  const home = page === "home",
    isDemo = page === "demo",
    isLogin = page === "login",
    clerk = session?.role === "Clerk",
    overview = home || page === "dashboard" || page === "clerk/dashboard";

  useEffect(() => {
    theme(localStorage.getItem("mg-theme") === "dark");
  }, []);
  useEffect(() => {
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
  }, [dark]);
  useEffect(() => {
    if (demo.ready && !home && !isDemo && !isLogin && !session)
      router.replace("/login?next=" + encodeURIComponent("/" + page));
  }, [demo.ready, home, isDemo, isLogin, session, router, page]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPanel("");
        showMobile(false);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  const title = overview
    ? "Overview"
    : groups.flatMap((g) => g[1]).find((n) => n[0] === page)?.[1] ?? "Workspace";

  const link = (s: string) =>
    s === "demo" || s === "architecture"
      ? "/" + s
      : s === "dashboard" && clerk
      ? "/clerk/dashboard"
      : !session
      ? "/login?next=" + encodeURIComponent("/" + s)
      : "/" + s;

  const navs = groups.map(
    ([g, items]) =>
      [g, items.filter(([key]) => !clerk || key === "dashboard" || !restricted.includes(key))] as const
  );

  function toggle(s: string) {
    setPanel(panel === s ? "" : s);
  }

  function startTour() {
    setPanel("");
    showMobile(false);
    setAiOpen(false);
    if (!overview) {
      router.push(session ? (clerk ? "/clerk/dashboard" : "/dashboard") : "/");
    }
    setTourStep(0);
    setTourActive(true);
  }

  function openAiWith(prompt?: string) {
    setPanel("");
    if (prompt) setAiPrompt(prompt);
    setAiOpen(true);
  }

  if (!demo.ready || (!home && !isDemo && !isLogin && !session))
    return (
      <main className="mg-skeleton" aria-busy="true" aria-label="Loading workspace">
        <Brand />
        <div />
        <div />
        <div />
      </main>
    );
  if (isLogin) return <Login />;

  const denied = (clerk && restricted.includes(page)) || (page === "clerk/dashboard" && !clerk);
  const persona = getPersonaMedia(session?.role);

  return (
    <div className={"mg-app " + (dark ? "dark " : "") + (mobile ? "open" : "")}>
      {mobile && <button className="mg-scrim" onClick={() => showMobile(false)} aria-label="Close menu" />}
      <aside className="mg-side">
        <Link href="/" className="mg-logo" aria-label="MarginGuard home">
          <Brand />
        </Link>
        <button data-tour="brand-org" className="mg-org" onClick={() => toggle("org")}>
          <Store size={19} />
          <span>{demo.policy.business}</span>
          <ChevronDown size={14} />
        </button>
        {panel === "org" && (
          <div className="mg-org-detail">
            <Building2 size={15} /> PKR · Demo workspace
          </div>
        )}
        <nav data-tour="nav-links">
          {navs.map(
            ([group, items]) =>
              items.length > 0 && (
                <section key={group}>
                  <small>{group}</small>
                  {items.map(([key, label, Icon]) => (
                    <Link
                      key={key}
                      title={label}
                      href={link(key)}
                      onClick={() => showMobile(false)}
                      className={page === key || (overview && key === "dashboard") ? "active" : ""}
                    >
                      <Icon size={18} />
                      <span>{label}</span>
                      {key === "demo" && <em className="mg-nav-pill" style={{ fontStyle: "normal" }}>Guide</em>}
                    </Link>
                  ))}
                </section>
              )
          )}
        </nav>

        <div className="mg-profile" data-tour="profile-avatar">
          <button
            type="button"
            className="mg-profile-btn"
            aria-label="Switch demo profile"
            onClick={() => toggle("roles")}
          >
            <span className="mg-avatar-wrap">
              <img src={persona.avatar} alt={persona.name} className="mg-avatar-img" />
              <span className="mg-avatar-dot" aria-hidden="true" />
            </span>
            <div>
              <b>{session?.name ?? "Ayesha Khan"}</b>
              <small>{session ? (clerk ? "Billing Clerk" : "Business Owner") : "Guest · Demo preview"}</small>
            </div>
          </button>
          {session ? (
            <button
              aria-label="Sign out"
              title="Sign out"
              onClick={async () => {
                await demo.logout();
                router.push("/login");
              }}
            >
              <LogOut size={16} />
            </button>
          ) : (
            <Link aria-label="Sign in" title="Sign in" href="/login">
              <ArrowRight size={16} />
            </Link>
          )}
        </div>
        {panel === "roles" && (
          <div className="mg-role-pop" role="dialog" aria-label="Switch demo persona">
            <small className="mg-role-label">Switch demo avatar</small>
            {(["Owner", "Clerk"] as const).map((role) => {
              const p = PERSONAS[role];
              const active = session?.role === role;
              return (
                <button
                  type="button"
                  key={role}
                  className={`mg-role-card ${active ? "active" : ""}`}
                  onClick={async () => {
                    await demo.login(role);
                    setPanel("");
                    router.push(role === "Clerk" ? "/clerk/dashboard" : "/dashboard");
                  }}
                >
                  <img src={p.avatar} alt={p.name} />
                  <div>
                    <b>{p.name}</b>
                    <span>{p.title}</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </aside>

      <section className="mg-main">
        <header className="mg-top">
          <button className="mg-collapse" aria-label="Toggle sidebar" onClick={() => showMobile(!mobile)}>
            <Menu size={18} />
          </button>
          <span className="mg-crumb">
            Workspace <i>/</i> <b>{title}</b>
          </span>
          <div className="mg-tools" data-tour="topbar-tools">
            <button
              type="button"
              className="mg-tour-btn"
              onClick={startTour}
              title="Start interactive guided tour"
            >
              <Compass size={15} />
              <span>Guided tour</span>
            </button>
            <span className="mg-demo">
              <i /> Demo mode
            </span>
            <button title="Search workspace" aria-label="Search workspace" onClick={() => toggle("search")}>
              <Search />
            </button>
            <button aria-label="Review notifications" onClick={() => toggle("alerts")}>
              <Bell />
            </button>
            <button
              aria-label="Switch theme"
              onClick={() => {
                theme(!dark);
                localStorage.setItem("mg-theme", dark ? "light" : "dark");
              }}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
            <Link className="mg-primary" href={link("orders?action=import")}>
              <Upload size={16} /> Import orders
            </Link>
          </div>
        </header>

        {panel === "search" && (
          <div className="mg-pop">
            <label>
              Search workspace
              <input
                autoFocus
                value={query}
                onChange={(e) => search(e.target.value)}
                placeholder="Find a page…"
              />
            </label>
            {navs
              .flatMap((g) => g[1])
              .filter((n) => n[1].toLowerCase().includes(query.toLowerCase()))
              .map(([k, l]) => (
                <Link href={link(k)} key={k} onClick={() => setPanel("")}>
                  {l}
                  <ChevronRight size={14} />
                </Link>
              ))}
            {!navs
              .flatMap((g) => g[1])
              .some((n) => n[1].toLowerCase().includes(query.toLowerCase())) && <p>No pages found.</p>}
          </div>
        )}
        {panel === "alerts" && (
          <div className="mg-pop">
            <b>Review queue</b>
            <Link href={link("reconciliation")} onClick={() => setPanel("")}>
              {demo.results.filter((r) => r.status.toLowerCase() !== "matched" && !demo.notes[r.key]?.resolved).length}{" "}
              open discrepancies <ChevronRight size={14} />
            </Link>
          </div>
        )}

        <main className="mg-content">
          {denied ? (
            <div className="mg-card">
              <ShieldCheck />
              <h1>Access denied</h1>
              <p>This page requires a different demo role.</p>
              <Link href={link("dashboard")}>Open my dashboard</Link>
            </div>
          ) : isDemo ? (
            <DemoShowcase link={link} onStartTour={startTour} onOpenAi={openAiWith} />
          ) : overview ? (
            <Dashboard clerk={clerk} link={link} onStartTour={startTour} onOpenAi={openAiWith} />
          ) : (
            <Workflows page={page} onOpenAi={openAiWith} />
          )}
        </main>
      </section>

      <AiAssistant
        page={page}
        link={link}
        open={aiOpen}
        setOpen={setAiOpen}
        pendingPrompt={aiPrompt}
        onClearPending={() => setAiPrompt("")}
        onStartTour={startTour}
      />
      <SpotlightTour
        active={tourActive}
        step={tourStep}
        onStep={setTourStep}
        onClose={() => setTourActive(false)}
        onGoOverview={() => router.push(session ? (clerk ? "/clerk/dashboard" : "/dashboard") : "/")}
      />
    </div>
  );
}
