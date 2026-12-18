"use client";

import { useEffect, useState } from "react";
import { useRouter as useNextRouter } from "next/navigation";
import { Link, usePathname } from "@/i18n/navigation";
import {
  Anchor, LayoutDashboard, User, Award, Ship, FileText, LogOut, Menu, X, Globe, Send, Bookmark, Search, Star, ShieldCheck,
} from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { useLang } from "@/components/LangProvider";
import { useT } from "@/components/DictProvider";
import { LANGS } from "@/lib/langs";
import NotificationBell from "@/components/NotificationBell";
import ConsentBanner from "@/components/ConsentBanner";
import SeafarerGate, { GATE_FIELDS, gateMissing, type GateDraft } from "./SeafarerGate";

// Pages the short profile form never covers: leaving the account, paying,
// and the full CV editor (where an uploaded CV lands and fills these fields).
const GATE_FREE = ["/seafarer/privacy", "/seafarer/subscription", "/seafarer/cv/edit"];

type Gate =
  | { state: "unknown" }
  | { state: "open" }
  | { state: "need"; userId: string; draft: GateDraft; exists: boolean };

const NAV_KEYS = [
  { key: "cab_dashboard", href: "/seafarer/dashboard", icon: LayoutDashboard },
  { key: "dash_browse_jobs", href: "/jobs", icon: Search },
  { key: "cab_profile",   href: "/seafarer/profile",   icon: User },
  { key: "cab_certificates", href: "/seafarer/certificates", icon: Award },
  { key: "cab_experience",   href: "/seafarer/experience",   icon: Ship },
  { key: "cab_cv",           href: "/seafarer/cv",           icon: FileText },
  { key: "cab_applications", href: "/seafarer/applications", icon: Send },
  { key: "cab_subscription", href: "/seafarer/subscription", icon: Star },
  { key: "cab_saved",        href: "/seafarer/saved",        icon: Bookmark },
];

export default function SeafarerShell({ children }: { children: React.ReactNode }) {
  const nextRouter = useNextRouter();
  const pathname = usePathname();
  const { lang, setLang } = useLang();
  const t = useT();
  const [checking, setChecking] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [gate, setGate] = useState<Gate>({ state: "unknown" });

  const currentLang = LANGS.find((l) => l.code === lang)!;

  useEffect(() => {
    async function checkAuth() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) { nextRouter.replace("/auth/login"); return; }
        setChecking(false);
        await checkProfile(session.user);
      } catch {
        nextRouter.replace("/auth/login");
      }
    }
    async function checkProfile(user: { id: string; user_metadata?: Record<string, unknown> }) {
      try {
        // Blocked status and the short profile, in one round of reads.
        const [{ data: prof }, { data: sf, error: sfErr }] = await Promise.all([
          supabase.from("profiles").select("is_blocked, is_admin").eq("id", user.id).maybeSingle(),
          supabase.from("seafarers").select(GATE_FIELDS.join(", ")).eq("id", user.id).maybeSingle(),
        ]);
        if (prof?.is_blocked) {
          supabase.auth.signOut().then(() => nextRouter.replace("/auth/login?blocked=1"));
          return;
        }
        const row = sf as unknown as Partial<GateDraft> | null;
        // An admin, or a read that failed, never locks the cabinet.
        if (prof?.is_admin || sfErr || !gateMissing(row)) { setGate({ state: "open" }); return; }
        const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
        const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
        const full = str(meta.full_name) || str(meta.name);
        const draft = Object.fromEntries(GATE_FIELDS.map((k) => [k, (row?.[k] ?? "").trim()])) as GateDraft;
        if (!draft.first_name) draft.first_name = str(meta.given_name) || full.split(" ")[0] || "";
        if (!draft.last_name) draft.last_name = str(meta.family_name) || full.split(" ").slice(1).join(" ");
        setGate({ state: "need", userId: user.id, draft, exists: !!row });
      } catch {
        setGate({ state: "open" });
      }
    }
    checkAuth();
  }, [nextRouter]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  async function handleLogout() {
    if (typeof window !== "undefined") localStorage.removeItem("user_role");
    await supabase.auth.signOut();
    nextRouter.push("/auth/login");
  }

  if (checking) {
    return (
      <div className="min-h-screen bg-deep flex items-center justify-center">
        <p className="text-mist text-sm">Loading...</p>
      </div>
    );
  }

  const sidebar = (
    <aside className="flex h-full w-64 flex-col bg-deep border-r border-white/10">
      <div className="px-5 py-4 border-b border-white/10">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brass to-brass2 shadow-lg">
            <Anchor size={18} className="text-[#061523]" strokeWidth={2.4} />
          </div>
          <span className="font-display text-xl font-bold text-white">
            SeaJobs<span className="text-brassInk">.pro</span>
          </span>
        </Link>
      </div>

      <nav className="px-3 py-4 flex flex-col gap-1">
        {NAV_KEYS.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                isActive
                  ? "bg-brass/15 text-brassInk border border-brass/20"
                  : "text-mist hover:bg-white/5 hover:text-white"
              }`}
            >
              <item.icon size={18} />
              {t[item.key]}
            </Link>
          );
        })}
      </nav>

      <div className="px-3 py-4 border-t border-white/10 flex flex-col gap-1 mt-1">
        {/* Notifications */}
        <div className="mb-1 flex items-center gap-3 px-3 py-1">
          <NotificationBell placement="up-left" />
          <span className="text-sm font-semibold text-mist">{t.cab_notifications}</span>
        </div>

        {/* Language switcher */}
        <div className="relative">
          <button
            onClick={() => setLangOpen((o) => !o)}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-mist transition hover:bg-white/5 hover:text-white"
          >
            <Globe size={18} />
            <span className="flex-1 text-left">{currentLang.flag} {currentLang.label}</span>
          </button>
          {langOpen && (
            <div className="absolute bottom-full mb-1 left-0 w-full rounded-xl border border-white/10 bg-navy2 p-1.5 shadow-2xl z-10">
              {LANGS.map((l) => (
                <button
                  key={l.code}
                  onClick={() => { setLang(l.code); setLangOpen(false); }}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold transition hover:bg-white/5 ${
                    lang === l.code ? "text-brassInk bg-brass/10" : "text-foam"
                  }`}
                >
                  <span className="text-base">{l.flag}</span> {l.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Apart from the menu above so it is easy to find: hiding the
            profile and deleting the account. */}
        <Link
          href="/seafarer/privacy"
          className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
            pathname === "/seafarer/privacy"
              ? "bg-brass/15 text-brassInk border border-brass/20"
              : "text-mist hover:bg-white/5 hover:text-white"
          }`}
        >
          <ShieldCheck size={18} />
          {t.cab_privacy}
        </Link>

        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-mist transition hover:bg-coral/10 hover:text-coral"
        >
          <LogOut size={18} />
          {t.cab_logout}
        </button>
      </div>
    </aside>
  );

  return (
    <div className="min-h-screen bg-navy flex">
      {/* Desktop sidebar */}
      <div className="hidden md:flex md:shrink-0 md:flex-col" style={{ width: 256 }}>
        {sidebar}
      </div>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Mobile sidebar drawer */}
      <div
        className={`fixed inset-y-0 left-0 z-50 flex flex-col transition-transform duration-200 md:hidden ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {sidebar}
      </div>

      {/* Main content */}
      <main className="flex-1 overflow-auto bg-navy">
        {/* Mobile topbar */}
        <div className="flex items-center gap-3 border-b border-white/10 bg-deep px-4 py-3 md:hidden">
          <button
            onClick={() => setSidebarOpen(true)}
            className="text-mist hover:text-white transition"
          >
            <Menu size={22} />
          </button>
          <Link href="/" className="font-display text-lg font-bold text-white">
            SeaJobs<span className="text-brassInk">.pro</span>
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <NotificationBell />
            {sidebarOpen && (
              <button
                onClick={() => setSidebarOpen(false)}
                className="text-mist hover:text-white transition"
              >
                <X size={22} />
              </button>
            )}
          </div>
        </div>

        <ConsentBanner />
        {gate.state === "need" && !GATE_FREE.some((p) => pathname.startsWith(p)) ? (
          <SeafarerGate
            lang={lang}
            userId={gate.userId}
            draft={gate.draft}
            exists={gate.exists}
            onDone={() => setGate({ state: "open" })}
          />
        ) : gate.state === "unknown" ? null : children}
      </main>
    </div>
  );
}
