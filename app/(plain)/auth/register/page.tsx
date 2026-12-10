"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Anchor, Anchor as AnchorIcon, Briefcase, Eye, EyeOff, AlertCircle, ChevronLeft, Mail } from "lucide-react";
import { supabase } from "@/lib/supabase/client";
import { captureRefParam, recordReferral } from "@/lib/referral";
import { useLang } from "@/components/LangProvider";
import { AUTH_T, passwordErrorText, localePath } from "@/lib/authI18n";
import { LANGS } from "@/lib/langs";
import { CONSENT_KINDS, OPTIONAL_KINDS, savePendingConsent } from "@/lib/consent";
import { consentCopy } from "@/lib/consentCopy";
import ConsentText from "@/components/ConsentText";
import { onboardingCopy } from "@/lib/companyOnboardingCopy";

// A company gives its details on this page (the owner's rule, 9 December
// 2026): they ride in the sign-up's user_metadata.company and
// api/company/onboarding saves them on the first cabinet visit, so the company
// goes straight to review. The checks match that route's formError().
type CompanyForm = { name: string; country: string; phone: string; contact: string; website: string; registry: string; social: string; about: string };
const EMPTY_COMPANY: CompanyForm = { name: "", country: "", phone: "", contact: "", website: "", registry: "", social: "", about: "" };
const coInput = "w-full rounded-xl border border-white/10 bg-navy2 px-4 py-3 text-sm text-white outline-none focus:border-brass disabled:opacity-50";

// A safe internal page to land on after sign-up (?redirect=, as on the login
// page) — e.g. the public plans page sends a new seafarer back to pay. The
// callback reads it again from its own URL.
function safeRedirect(): string {
  if (typeof window === "undefined") return "";
  const r = new URLSearchParams(window.location.search).get("redirect") ?? "";
  return r.startsWith("/") && !r.startsWith("//") ? r : "";
}
const callbackUrl = () => {
  const r = safeRedirect();
  return `${window.location.origin}/auth/callback${r ? `?redirect=${encodeURIComponent(r)}` : ""}`;
};

async function signUpWithGoogle(role?: string) {
  if (role) localStorage.setItem("oauth_role", role);
  await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: callbackUrl() },
  });
}

type Role = "seafarer" | "company";

export default function RegisterPage() {
  const router = useRouter();
  const { lang, setLang } = useLang();
  const t = AUTH_T[lang];
  const cc = consentCopy(lang);
  const oc = onboardingCopy(lang);
  const [co, setCo] = useState<CompanyForm>(EMPTY_COMPANY);
  const setCoField = (k: keyof CompanyForm) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setCo((x) => ({ ...x, [k]: e.target.value }));
    setError(null);
  };

  function companyError(): string | null {
    const f = Object.fromEntries(Object.entries(co).map(([k, v]) => [k, v.trim()])) as CompanyForm;
    if (f.name.length < 2 || !f.country || !f.contact) return oc.errRequired;
    if ((f.phone.match(/\d/g) ?? []).length < 7) return oc.errPhone;
    if (f.about.length < 20) return oc.errAbout;
    if (!f.website && !f.registry && !f.social) return oc.errOneOf;
    return null;
  }
  const [step, setStep] = useState<1 | 2>(1);
  const [role, setRole] = useState<Role | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emailSent, setEmailSent] = useState(false);
  // The consent boxes for the chosen role (lib/consent.ts). Not ticked by
  // default; both ways to register wait for all of them. They are remembered
  // here and written by the cabinet banner once there is a session.
  const [ticked, setTicked] = useState<Record<string, boolean>>({});
  const kinds = role ? CONSENT_KINDS[role] : [];
  const optionalKinds = role ? OPTIONAL_KINDS[role] : [];
  const allTicked = kinds.length > 0 && kinds.every((k) => ticked[k]);

  function consentOk(): boolean {
    if (!role || !allTicked) {
      setError(cc.needAll);
      return false;
    }
    savePendingConsent(role, kinds, optionalKinds.length ? !!ticked.marketing : undefined);
    return true;
  }

  function handleRoleSelect(r: Role) {
    setRole(r);
    setStep(2);
  }

  // Allow deep-linking straight into a specific role's form, e.g. the
  // /for-companies CTA sends "?role=company" so crewing companies skip the
  // seafarer-or-company chooser entirely.
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("role");
    if (param === "company" || param === "seafarer") {
      setRole(param);
      setStep(2);
    }
    captureRefParam();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!role) {
      setError(t.err_select_role);
      return;
    }

    if (role === "company") {
      const bad = companyError();
      if (bad) { setError(bad); return; }
    }

    if (!consentOk()) return;

    if (password !== confirmPassword) {
      setError(t.err_pw_match);
      return;
    }

    if (password.length < 6) {
      setError(t.err_pw_short);
      return;
    }

    setLoading(true);

    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          // If email confirmation is on, the confirmation link routes through
          // the OAuth callback, which creates the profile from oauth_role.
          emailRedirectTo: callbackUrl(),
          ...(role === "company"
            ? { data: { company: Object.fromEntries(Object.entries(co).map(([k, v]) => [k, v.trim()])) } }
            : {}),
        },
      });

      if (signUpError) {
        setError(passwordErrorText(signUpError, t));
        return;
      }

      if (!data.user) {
        setError(t.err_signup_failed);
        return;
      }

      // Remember the chosen role so it can be applied once the account is
      // authenticated (now, or after email confirmation via the callback).
      if (typeof window !== "undefined") localStorage.setItem("oauth_role", role);

      // Email confirmation enabled → no session yet. Profile rows can't be
      // inserted under RLS without an authenticated session, so prompt the
      // user to confirm; the callback finishes setup after they click the link.
      if (!data.session) {
        setEmailSent(true);
        return;
      }

      // Auto-confirm enabled → we have a session, finish setup now.
      const { error: profileError } = await supabase
        .from("profiles")
        .insert({ id: data.user.id, role: role as "seafarer" | "company" });

      if (profileError) {
        setError("Failed to create profile: " + profileError.message);
        return;
      }

      await recordReferral(data.user.id);

      if (role === "seafarer") {
        const { error: seafarerError } = await supabase
          .from("seafarers")
          .insert({ id: data.user.id });

        if (seafarerError) {
          setError("Failed to create seafarer profile: " + seafarerError.message);
          return;
        }

        if (typeof window !== "undefined") localStorage.setItem("user_role", "seafarer");
        router.push(safeRedirect() || localePath("/seafarer/dashboard", lang));
      } else {
        if (typeof window !== "undefined") localStorage.setItem("user_role", "company");
        router.push(localePath("/company/dashboard", lang));
      }
    } catch {
      setError(t.err_unexpected);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-deep flex flex-col">
      {/* Minimal header */}
      <header className="flex items-center justify-between border-b border-white/10 bg-deep/80 backdrop-blur-md px-5 py-3">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-brass to-brass2 shadow-lg">
            <Anchor size={22} className="text-[#061523]" strokeWidth={2.4} />
          </div>
          <span className="font-display text-2xl font-bold text-white">
            SeaJobs<span className="text-brassInk">.pro</span>
          </span>
        </Link>
        {/* Language switcher — auth screens have no global Header. */}
        <div className="flex items-center gap-1">
          {LANGS.map((l) => (
            <button
              key={l.code}
              onClick={() => setLang(l.code)}
              title={l.label}
              className={`rounded-lg px-2 py-1 text-sm transition ${
                lang === l.code ? "bg-white/10 text-white" : "text-mist hover:text-white"
              }`}
            >
              {l.flag}
            </button>
          ))}
        </div>
      </header>

      {/* Main content */}
      <div className="flex flex-1 items-center justify-center px-5 py-12">
        <div className="w-full max-w-lg">

          {/* Step 1: Role selection */}
          {step === 1 && (
            <div>
              <div className="mb-8 text-center">
                <h1 className="font-display text-3xl font-semibold text-white">{t.reg_title}</h1>
                <p className="mt-2 text-sm text-mist">{t.reg_subtitle}</p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {/* Seafarer card */}
                <button
                  onClick={() => handleRoleSelect("seafarer")}
                  className="flex flex-col items-center gap-4 rounded-2xl border border-white/10 bg-card p-8 text-left transition hover:border-brass/50 hover:bg-navy2"
                >
                  <div className="grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-teal/20 to-teal/5 border border-teal/20">
                    <AnchorIcon size={32} className="text-teal" />
                  </div>
                  <div className="text-center">
                    <h2 className="font-display text-xl font-semibold text-white">{t.tab_seafarer}</h2>
                    <p className="mt-1.5 text-sm text-mist leading-relaxed">
                      {t.card_seafarer_desc}
                    </p>
                  </div>
                </button>

                {/* Company card */}
                <button
                  onClick={() => handleRoleSelect("company")}
                  className="flex flex-col items-center gap-4 rounded-2xl border border-white/10 bg-card p-8 text-left transition hover:border-brass/50 hover:bg-navy2"
                >
                  <div className="grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-brass/20 to-brass/5 border border-brass/20">
                    <Briefcase size={32} className="text-brassInk" />
                  </div>
                  <div className="text-center">
                    <h2 className="font-display text-xl font-semibold text-white">{t.card_company}</h2>
                    <p className="mt-1.5 text-sm text-mist leading-relaxed">
                      {t.card_company_desc}
                    </p>
                  </div>
                </button>
              </div>

              {/* Google sign-up */}
              <div className="mt-6">
                <div className="mb-4 flex items-center gap-3">
                  <div className="h-px flex-1 bg-white/10" />
                  <span className="text-xs text-mist">{t.or_signup}</span>
                  <div className="h-px flex-1 bg-white/10" />
                </div>
                <button
                  onClick={() => signUpWithGoogle()}
                  className="flex w-full items-center justify-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
                >
                  <svg width="18" height="18" viewBox="0 0 18 18">
                    <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 01-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"/>
                    <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 009 18z"/>
                    <path fill="#FBBC05" d="M3.964 10.706A5.41 5.41 0 013.682 9c0-.593.102-1.17.282-1.706V4.962H.957A8.996 8.996 0 000 9c0 1.452.348 2.827.957 4.038l3.007-2.332z"/>
                    <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 00.957 4.962L3.964 7.294C4.672 5.163 6.656 3.58 9 3.58z"/>
                  </svg>
                  {t.google_continue}
                </button>
                <p className="mt-3 text-center text-xs leading-relaxed text-mist">
                  <ConsentText text={cc.googleNotice} lang={lang} />
                </p>
              </div>

              <p className="mt-5 text-center text-sm text-mist">
                {t.have_account}{" "}
                <Link href="/auth/login" className="font-semibold text-brassInk hover:underline">
                  {t.signin_link}
                </Link>
              </p>
            </div>
          )}

          {/* Step 2: email confirmation sent */}
          {step === 2 && emailSent && (
            <div className="rounded-2xl border border-teal/30 bg-teal/10 p-8 text-center">
              <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-teal/15">
                <Mail size={26} className="text-teal" />
              </div>
              <h1 className="font-display text-2xl font-semibold text-white">{t.confirm_email}</h1>
              <p className="mt-2 text-sm text-foam/80">
                {t.confirm_sent_pre}{" "}
                <span className="font-semibold text-foam">{email}</span>. {t.confirm_sent_post}
              </p>
              <Link
                href="/auth/login"
                className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                {t.back_to_signin}
              </Link>
            </div>
          )}

          {/* Step 2: Registration form */}
          {step === 2 && !emailSent && (
            <div>
              <button
                onClick={() => { setStep(1); setError(null); }}
                className="mb-6 flex items-center gap-1.5 text-sm text-mist hover:text-white transition"
              >
                <ChevronLeft size={16} /> {t.back}
              </button>

              <div className="rounded-2xl border border-white/10 bg-card p-8">
                <div className="mb-8 text-center">
                  <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-brass/10 border border-brass/20 px-4 py-1.5">
                    {role === "seafarer" ? (
                      <AnchorIcon size={14} className="text-brassInk" />
                    ) : (
                      <Briefcase size={14} className="text-brassInk" />
                    )}
                    <span className="text-xs font-semibold text-brassInk">{role === "seafarer" ? t.tab_seafarer : t.card_company}</span>
                  </div>
                  <h1 className="font-display text-3xl font-semibold text-white">{t.create_account}</h1>
                  <p className="mt-2 text-sm text-mist">{t.fill_details}</p>
                </div>

                {error && (
                  <div className="mb-6 flex items-start gap-3 rounded-xl border border-coral/30 bg-coral/10 px-4 py-3">
                    <AlertCircle size={18} className="mt-0.5 shrink-0 text-coral" />
                    <p className="text-sm text-coral">{error}</p>
                  </div>
                )}

                <div className="mb-5 flex flex-col gap-3 rounded-xl border border-white/10 bg-navy2/60 p-4">
                  {[...kinds, ...optionalKinds].map((k) => (
                    <label key={k} className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-foam">
                      <input
                        type="checkbox"
                        checked={!!ticked[k]}
                        onChange={(e) => { setTicked((x) => ({ ...x, [k]: e.target.checked })); setError(null); }}
                        className="mt-1 h-4 w-4 shrink-0 accent-[#c9a227]"
                      />
                      <span><ConsentText text={cc.boxes[k]} lang={lang} /></span>
                    </label>
                  ))}
                </div>

                {/* Google first for seafarers — companies register with e-mail and their details. */}
                {role === "seafarer" && (<>
                <button
                  onClick={() => { setError(null); if (consentOk()) void signUpWithGoogle(role ?? undefined); }}
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/10 disabled:opacity-50"
                >
                  <svg width="18" height="18" viewBox="0 0 18 18">
                    <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 01-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"/>
                    <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 009 18z"/>
                    <path fill="#FBBC05" d="M3.964 10.706A5.41 5.41 0 013.682 9c0-.593.102-1.17.282-1.706V4.962H.957A8.996 8.996 0 000 9c0 1.452.348 2.827.957 4.038l3.007-2.332z"/>
                    <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 00.957 4.962L3.964 7.294C4.672 5.163 6.656 3.58 9 3.58z"/>
                  </svg>
                  {t.google_continue}
                </button>

                <div className="my-5 flex items-center gap-3">
                  <div className="h-px flex-1 bg-white/10" />
                  <span className="text-xs text-mist">{t.or}</span>
                  <div className="h-px flex-1 bg-white/10" />
                </div>

                </>)}

                <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                  {role === "company" && (
                    <div className="flex flex-col gap-4">
                      <div>
                        <h2 className="font-display text-lg font-semibold text-white">{oc.title}</h2>
                        <p className="mt-1 text-xs leading-relaxed text-mist">{oc.lede}</p>
                      </div>
                      <label className="flex flex-col gap-1.5 text-sm font-semibold text-foam">{oc.name} *
                        <input className={coInput} value={co.name} onChange={setCoField("name")} maxLength={120} required disabled={loading} />
                      </label>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="flex flex-col gap-1.5 text-sm font-semibold text-foam">{oc.country} *
                          <input className={coInput} value={co.country} onChange={setCoField("country")} placeholder={oc.countryPh} maxLength={120} required disabled={loading} />
                        </label>
                        <label className="flex flex-col gap-1.5 text-sm font-semibold text-foam">{oc.phone} *
                          <input className={coInput} value={co.phone} onChange={setCoField("phone")} placeholder="+380 …" inputMode="tel" maxLength={40} required disabled={loading} />
                        </label>
                      </div>
                      <label className="flex flex-col gap-1.5 text-sm font-semibold text-foam">{oc.contact} *
                        <input className={coInput} value={co.contact} onChange={setCoField("contact")} placeholder={oc.contactPh} maxLength={120} required disabled={loading} />
                      </label>
                      <div role="group" aria-labelledby="co-one-of" className="flex flex-col gap-3 rounded-xl border border-white/10 bg-navy2/60 p-4">
                        <p id="co-one-of" className="text-sm font-semibold leading-snug text-foam">{oc.oneOfTitle} *</p>
                        <label className="flex flex-col gap-1.5 text-xs font-semibold text-mist">{oc.website}
                          <input className={coInput} value={co.website} onChange={setCoField("website")} placeholder="https://" maxLength={200} disabled={loading} />
                        </label>
                        <label className="flex flex-col gap-1.5 text-xs font-semibold text-mist">{oc.registry}
                          <input className={coInput} value={co.registry} onChange={setCoField("registry")} maxLength={80} disabled={loading} />
                        </label>
                        <label className="flex flex-col gap-1.5 text-xs font-semibold text-mist">{oc.social}
                          <input className={coInput} value={co.social} onChange={setCoField("social")} placeholder="https://linkedin.com/company/…" maxLength={200} disabled={loading} />
                        </label>
                      </div>
                      <label className="flex flex-col gap-1.5 text-sm font-semibold text-foam">{oc.about} *
                        <textarea className={`${coInput} min-h-[96px]`} value={co.about} onChange={setCoField("about")} placeholder={oc.aboutPh} maxLength={2000} required disabled={loading} />
                      </label>
                      <div className="h-px bg-white/10" />
                    </div>
                  )}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-semibold text-foam">{t.email_address}</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="captain@example.com"
                      required
                      disabled={loading}
                      className="rounded-xl border border-white/10 bg-navy2 px-4 py-3 text-sm text-white outline-none focus:border-brass disabled:opacity-50"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-semibold text-foam">{t.password}</label>
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={t.password_ph6}
                        required
                        disabled={loading}
                        className="w-full rounded-xl border border-white/10 bg-navy2 px-4 py-3 pr-12 text-sm text-white outline-none focus:border-brass disabled:opacity-50"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-mist hover:text-white"
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-semibold text-foam">{t.confirm_password}</label>
                    <div className="relative">
                      <input
                        type={showConfirm ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder={t.confirm_password_ph}
                        required
                        disabled={loading}
                        className="w-full rounded-xl border border-white/10 bg-navy2 px-4 py-3 pr-12 text-sm text-white outline-none focus:border-brass disabled:opacity-50"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirm(!showConfirm)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-mist hover:text-white"
                      >
                        {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-brass to-brass2 px-5 py-3 text-sm font-bold text-[#061523] transition hover:-translate-y-0.5 disabled:opacity-50 disabled:translate-y-0"
                  >
                    {loading ? (
                      <span className="text-[#061523]/70">{t.creating}</span>
                    ) : (
                      t.create_account
                    )}
                  </button>
                </form>

                <p className="mt-6 text-center text-sm text-mist">
                  {t.have_account}{" "}
                  <Link href="/auth/login" className="font-semibold text-brassInk hover:underline">
                    {t.signin_link}
                  </Link>
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
