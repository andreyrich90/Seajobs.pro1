"use client";

export const dynamic = "force-dynamic";

import { useEffect, useMemo, useState } from "react";
import { ShieldOff, ShieldCheck, Trash2, Search, Anchor, Building2, MessageCircle, X } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { supabase } from "@/lib/supabase/client";
import { pageAll, MAX_USER_ROWS, type Page } from "@/lib/pageAll";
import { normalizeNationality, countryOf } from "@/lib/nationality";
import { companyCountry } from "@/lib/companyCountry";

type UserRow = {
  id: string;
  role: "seafarer" | "company";
  is_blocked: boolean;
  is_admin: boolean;
  created_at: string;
  name: string;
  email?: string;
  is_verified?: boolean;
  logo_url?: string | null;
  rank?: string | null;
  // A seafarer's nationality, or a company's country from its address or
  // e-mail domain. `flag` is a white flag when the text could not be placed;
  // `name` is then the text as written.
  country?: { flag: string; name: string } | null;
};

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" });
}

export default function AdminUsersPage() {
  const router = useRouter();
  const [users, setUsers]     = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter]   = useState<"all" | "seafarer" | "company" | "blocked">("all");
  const [query, setQuery]     = useState("");
  const [rankFilter, setRankFilter] = useState<string | null>(null);
  const [adminId, setAdminId] = useState<string | null>(null);
  const [messaging, setMessaging] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setAdminId(data.session?.user.id ?? null));
  }, []);

  useEffect(() => {
    async function load() {
      // Every table here is past PostgREST's 1000-row answer, so each is read
      // a page at a time — a single request showed "1000 total" and left the
      // names and ranks of the newer 600 seafarers blank (lib/pageAll.ts).
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;

      let profiles: { id: string; role: "seafarer" | "company"; is_blocked: boolean; is_admin: boolean; created_at: string }[];
      let seafarers: { id: string; first_name: string | null; last_name: string | null; rank: string | null; nationality: string | null }[];
      let companies: { id: string; name: string | null; is_verified: boolean | null; logo_url: string | null; location: string | null }[];
      let emailRes: { emails?: Record<string, string> };
      try {
        [profiles, seafarers, companies, emailRes] = await Promise.all([
          pageAll((a, b) =>
            supabase
              .from("profiles")
              .select("id, role, is_blocked, is_admin, created_at")
              .order("created_at", { ascending: false })
              .order("id")
              .range(a, b) as unknown as Page<(typeof profiles)[number]>,
            MAX_USER_ROWS,
          ),
          pageAll((a, b) =>
            supabase.from("seafarers").select("id, first_name, last_name, rank, nationality").order("id").range(a, b) as unknown as Page<(typeof seafarers)[number]>,
            MAX_USER_ROWS,
          ),
          pageAll((a, b) =>
            supabase.from("companies").select("id, name, is_verified, logo_url, location").order("id").range(a, b) as unknown as Page<(typeof companies)[number]>,
            MAX_USER_ROWS,
          ),
          // Emails live in auth.users — fetched via an admin-only server route.
          token
            ? fetch("/api/admin/user-emails", { headers: { Authorization: `Bearer ${token}` } })
                .then((r) => r.json())
                .catch(() => ({ emails: {} }))
            : Promise.resolve({ emails: {} }),
        ]);
      } catch (e) {
        console.error("[admin/users]", e);
        setLoading(false);
        return;
      }

      const sfMap: Record<string, string> = {};
      const rankMap: Record<string, string | null> = {};
      const sfCountry: Record<string, UserRow["country"]> = {};
      for (const s of seafarers) {
        sfMap[s.id] = [s.first_name, s.last_name].filter(Boolean).join(" ") || "(no name)";
        rankMap[s.id] = s.rank ?? null;
        const raw = (s.nationality ?? "").trim();
        const code = normalizeNationality(raw);
        sfCountry[s.id] = code ? { flag: countryOf(code).flag, name: countryOf(code).name } : raw ? { flag: "🏳️", name: raw } : null;
      }
      const emailMap: Record<string, string> = emailRes?.emails ?? {};
      const coMap: Record<string, { name: string; is_verified: boolean; logo_url: string | null; country: UserRow["country"] }> = {};
      for (const c of companies) {
        const place = companyCountry(c.location, emailMap[c.id]);
        coMap[c.id] = {
          name: c.name ?? "(no name)",
          is_verified: c.is_verified ?? false,
          logo_url: c.logo_url ?? null,
          country: place ? { flag: place.flag, name: place.name } : null,
        };
      }

      setUsers(profiles.map((p) => ({
        ...p,
        name: p.role === "seafarer" ? (sfMap[p.id] || "(no name)") : (coMap[p.id]?.name || "(no name)"),
        email: emailMap[p.id],
        is_verified: p.role === "company" ? (coMap[p.id]?.is_verified ?? false) : undefined,
        logo_url: p.role === "company" ? (coMap[p.id]?.logo_url ?? null) : undefined,
        rank: p.role === "seafarer" ? (rankMap[p.id] ?? null) : undefined,
        country: p.role === "seafarer" ? (sfCountry[p.id] ?? null) : (coMap[p.id]?.country ?? null),
      })));
      setLoading(false);
    }
    load();
  }, []);

  async function toggleVerified(user: UserRow) {
    if (user.role !== "company") return;
    const newVal = !user.is_verified;
    const { error } = await supabase
      .from("companies")
      .update({ is_verified: newVal })
      .eq("id", user.id);
    if (error) return;
    setUsers((prev) => prev.map((u) => u.id === user.id ? { ...u, is_verified: newVal } : u));
    // Refresh the cached pages the badge shows on (home Partners block, the
    // company's page and vacancies). Fire and forget: they catch up anyway.
    const { data: { session } } = await supabase.auth.getSession();
    if (session) {
      void fetch("/api/admin/company-verifications", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ action: "purge", companyId: user.id }),
      }).catch(() => {});
    }
  }

  async function toggleBlock(user: UserRow) {
    const { error } = await supabase
      .from("profiles")
      .update({ is_blocked: !user.is_blocked })
      .eq("id", user.id);
    if (!error) setUsers((prev) => prev.map((u) => u.id === user.id ? { ...u, is_blocked: !u.is_blocked } : u));
  }

  async function deleteUser(id: string) {
    if (!confirm("Delete this user and all their data? This cannot be undone.")) return;
    const { error } = await supabase.from("profiles").delete().eq("id", id);
    if (!error) setUsers((prev) => prev.filter((u) => u.id !== id));
  }

  // Open (or start) an admin↔user chat. The admin sits in the column opposite
  // the user's natural role, so the user sees the thread in their own Messages
  // page and can reply. One thread per user (unique company_id+seafarer_id).
  async function messageUser(user: UserRow) {
    if (!adminId || messaging) return;
    setMessaging(user.id);
    const company_id  = user.role === "seafarer" ? adminId : user.id;
    const seafarer_id = user.role === "seafarer" ? user.id : adminId;

    const { data: existing } = await supabase
      .from("conversations").select("id")
      .eq("company_id", company_id).eq("seafarer_id", seafarer_id).maybeSingle();

    let convoId = existing?.id ?? null;
    if (!convoId) {
      const { data: created, error } = await supabase
        .from("conversations").insert({ company_id, seafarer_id }).select("id").single();
      if (error) { alert(error.message); setMessaging(null); return; }
      convoId = created.id;
    }
    router.push(`/admin/chats?c=${convoId}`);
  }

  // Live count of seafarers per rank (the value comes from a fixed dropdown, so
  // exact-string counting is accurate). Sorted most-common first.
  const rankStats = useMemo(() => {
    const counts = new Map<string, number>();
    let unspecified = 0;
    let total = 0;
    for (const u of users) {
      if (u.role !== "seafarer") continue;
      total++;
      const r = (u.rank ?? "").trim();
      if (!r) { unspecified++; continue; }
      counts.set(r, (counts.get(r) ?? 0) + 1);
    }
    const list = [...counts.entries()]
      .map(([rank, count]) => ({ rank, count }))
      .sort((a, b) => b.count - a.count || a.rank.localeCompare(b.rank));
    return { list, total, unspecified };
  }, [users]);

  const filtered = users.filter((u) => {
    if (filter === "seafarer" && u.role !== "seafarer") return false;
    if (filter === "company"  && u.role !== "company")  return false;
    if (filter === "blocked"  && !u.is_blocked)          return false;
    if (rankFilter && (u.role !== "seafarer" || (u.rank ?? "") !== rankFilter)) return false;
    if (query) {
      const q = query.toLowerCase();
      if (!u.name.toLowerCase().includes(q) && !u.id.includes(query) && !(u.email ?? "").toLowerCase().includes(q) && !(u.rank ?? "").toLowerCase().includes(q) && !(u.country?.name ?? "").toLowerCase().includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="p-6 max-w-6xl">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-semibold text-white">Users</h1>
        <p className="mt-1 text-sm text-mist">{users.length} total registered users</p>
        {users.length >= MAX_USER_ROWS && (
          <p className="mt-1 text-sm text-coral">
            Only the first {MAX_USER_ROWS.toLocaleString("en-US")} are loaded — raise MAX_USER_ROWS in lib/pageAll.ts.
          </p>
        )}
      </div>

      {/* Seafarers-by-rank statistics */}
      {!loading && rankStats.total > 0 && (
        <div className="mb-6 rounded-2xl border border-white/10 bg-card p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-white">Seafarers by rank</h2>
            <span className="text-sm text-mist">{rankStats.total} seafarers · {rankStats.list.length} ranks</span>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {rankStats.list.map(({ rank, count }) => (
              <button
                key={rank}
                onClick={() => { setFilter("all"); setRankFilter(rankFilter === rank ? null : rank); }}
                title={`Show ${rank}`}
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-sm transition ${
                  rankFilter === rank ? "border-brass/40 bg-brass/15 text-brassInk" : "border-white/10 bg-white/5 text-foam hover:text-white"
                }`}
              >
                <span className="font-semibold">{rank}</span>
                <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-xs font-bold text-white">{count}</span>
              </button>
            ))}
            {rankStats.unspecified > 0 && (
              <span className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-sm text-mist">
                No rank set
                <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-xs font-bold text-white">{rankStats.unspecified}</span>
              </span>
            )}
          </div>
          {rankFilter && (
            <button onClick={() => setRankFilter(null)} className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brassInk hover:text-brass transition">
              <X size={12} /> Clear rank filter · {rankFilter}
            </button>
          )}
        </div>
      )}

      {/* Filters */}
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-mist" />
          <input
            type="text" value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder="Name, email or country..."
            className="rounded-xl border border-white/10 bg-card pl-9 pr-4 py-2.5 text-sm text-white outline-none focus:border-brass w-56"
          />
        </div>
        {(["all","seafarer","company","blocked"] as const).map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold capitalize transition ${filter === f ? "bg-brass/15 text-brassInk border border-brass/20" : "border border-white/10 text-mist hover:text-white"}`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* How many companies still have no logo. The per-row chip answers "does
          this one have a logo"; this answers "how many are left", which is what
          decides whether sending the reminder is worth a batch. */}
      {!loading && filter === "company" && (() => {
        const companies = users.filter((u) => u.role === "company");
        const missing = companies.filter((u) => !u.logo_url).length;
        return (
          <p className="mb-4 text-xs text-mist">
            {companies.length} companies ·{" "}
            <span className={missing > 0 ? "font-semibold text-coral" : "font-semibold text-teal"}>
              {missing} without a logo
            </span>
          </p>
        );
      })()}

      {loading ? (
        <div className="flex items-center justify-center h-48"><p className="text-mist text-sm">Loading...</p></div>
      ) : (
        <div className="rounded-2xl border border-white/10 overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-deep">
                <th className="px-4 py-3 text-left text-xs font-semibold text-mist uppercase">User</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-mist uppercase hidden md:table-cell">Email</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-mist uppercase hidden sm:table-cell">Role</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-mist uppercase hidden sm:table-cell">Rank</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-mist uppercase hidden md:table-cell">Registered</th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-mist uppercase">Status</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-mist uppercase">Actions</th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-mist uppercase hidden lg:table-cell">Verified</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filtered.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-10 text-center text-mist text-sm">No users found.</td></tr>
              ) : filtered.map((u) => (
                <tr key={u.id} className="bg-card hover:bg-white/[0.02] transition">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {/* The company's actual logo when it has one — the point
                          being to see at a glance who still hasn't uploaded
                          anything. A letter block means "no logo", and for
                          companies the "no logo" chip beside the name says so
                          in words, since a letter block on its own looks
                          deliberate. */}
                      {u.logo_url ? (
                        <img
                          src={u.logo_url}
                          alt=""
                          className="h-8 w-8 shrink-0 rounded-xl border border-white/10 bg-white object-contain p-0.5"
                        />
                      ) : (
                        <div className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-white/10 text-sm font-bold text-white">
                          {u.name[0]?.toUpperCase() ?? "?"}
                        </div>
                      )}
                      <div>
                        <div className="flex items-center gap-1.5">
                          {/* Where they are from: a seafarer's nationality, a
                              company's country from its address. Hover for the
                              name; a white flag means the text was not placed. */}
                          {u.country && (
                            <span title={u.country.name} aria-label={u.country.name} className="shrink-0 text-base leading-none">
                              {u.country.flag}
                            </span>
                          )}
                          <p className="font-semibold text-white">{u.name}</p>
                          {u.role === "company" && u.is_verified && (
                            <span title="Verified company" className="inline-flex">
                              <ShieldCheck size={13} className="text-teal" />
                            </span>
                          )}
                          {u.role === "company" && !u.logo_url && (
                            <span
                              title="This company has not uploaded a logo — its vacancy cards show a letter block"
                              className="shrink-0 rounded-full border border-coral/30 bg-coral/10 px-1.5 py-px text-[10px] font-bold uppercase tracking-wide text-coral"
                            >
                              no logo
                            </span>
                          )}
                        </div>
                        {/* On mobile the Email column is hidden, so show it here instead. */}
                        <div className="md:hidden">
                          {u.email ? (
                            <a href={`mailto:${u.email}`} className="text-xs text-mist hover:text-brassInk transition break-all">{u.email}</a>
                          ) : (
                            <p className="text-xs text-mist font-mono">{u.id.slice(0,8)}…</p>
                          )}
                        </div>
                        {/* Rank column is hidden below sm — show it under the name on phones. */}
                        {u.role === "seafarer" && u.rank && (
                          <p className="text-xs font-medium text-brassInk sm:hidden">{u.rank}</p>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell">
                    {u.email ? (
                      <a href={`mailto:${u.email}`} className="text-xs text-mist hover:text-brassInk transition break-all">{u.email}</a>
                    ) : (
                      <span className="text-xs text-mist/40 font-mono">{u.id.slice(0,8)}…</span>
                    )}
                  </td>
                  <td className="px-4 py-3 hidden sm:table-cell">
                    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      u.role === "seafarer" ? "border-teal/20 bg-teal/10 text-teal" : "border-brass/20 bg-brass/10 text-brassInk"
                    }`}>
                      {u.role === "seafarer" ? <Anchor size={10} /> : <Building2 size={10} />}
                      {u.role}
                    </span>
                    {u.is_admin && <span className="ml-1.5 inline-flex rounded-full border border-brass/30 bg-brass/10 px-2 py-0.5 text-xs font-bold text-brassInk">admin</span>}
                  </td>
                  <td className="px-4 py-3 hidden sm:table-cell text-xs">
                    {u.role === "seafarer"
                      ? (u.rank ? <span className="font-medium text-foam">{u.rank}</span> : <span className="text-mist/40">—</span>)
                      : <span className="text-mist/40">—</span>}
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell text-mist text-xs">{formatDate(u.created_at)}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      u.is_blocked ? "border-coral/20 bg-coral/10 text-coral" : "border-teal/20 bg-teal/10 text-teal"
                    }`}>
                      {u.is_blocked ? "Blocked" : "Active"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      {!u.is_admin && (
                        <button onClick={() => messageUser(u)} disabled={messaging === u.id || !adminId}
                          title="Message this user"
                          className="rounded-lg border border-brass/20 bg-brass/10 p-1.5 text-brassInk hover:bg-brass/20 transition disabled:opacity-30"
                        >
                          <MessageCircle size={14} />
                        </button>
                      )}
                      <button onClick={() => toggleBlock(u)} disabled={u.is_admin}
                        title={u.is_blocked ? "Unblock" : "Block"}
                        className={`rounded-lg border p-1.5 transition disabled:opacity-30 ${
                          u.is_blocked
                            ? "border-teal/20 bg-teal/10 text-teal hover:bg-teal/20"
                            : "border-coral/20 bg-coral/10 text-coral hover:bg-coral/20"
                        }`}
                      >
                        {u.is_blocked ? <ShieldCheck size={14} /> : <ShieldOff size={14} />}
                      </button>
                      <button onClick={() => deleteUser(u.id)} disabled={u.is_admin}
                        title="Delete user"
                        className="rounded-lg border border-coral/20 bg-coral/10 p-1.5 text-coral hover:bg-coral/20 transition disabled:opacity-30"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3 hidden lg:table-cell">
                    {u.role === "company" ? (
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => toggleVerified(u)}
                          title={u.is_verified ? "Remove verified status" : "Mark as verified"}
                          className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                            u.is_verified
                              ? "border-teal/30 bg-teal/10 text-teal hover:bg-teal/20"
                              : "border-white/10 bg-white/5 text-mist hover:text-white"
                          }`}
                        >
                          {u.is_verified ? <ShieldCheck size={12} /> : <ShieldOff size={12} />}
                          {u.is_verified ? "Verified" : "Unverified"}
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-mist/40">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
