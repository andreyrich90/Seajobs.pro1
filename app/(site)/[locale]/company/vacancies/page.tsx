"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import { Plus, Trash2, Pencil, AlertCircle, X, Briefcase, ToggleLeft, ToggleRight, ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { supabase, notify } from "@/lib/supabase/client";
import { purgeVacancy } from "@/lib/purgeVacancy";
import { VACANCY_COLUMNS, type BrowserVacancy as Vacancy } from "@/lib/vacancyColumns";
import { TITLE_MAX } from "@/lib/vacancyTitle";
import PartnerInvite from "@/components/PartnerInvite";
import MarkdownEditor from "@/components/MarkdownEditor";
import { useT } from "@/components/DictProvider";
import { RANK_GROUPS } from "@/lib/ranks";
import { useLang } from "@/components/LangProvider";

import { money } from "@/lib/format";
import { CREW_OPTIONS, CREW_UI, cleanCrewPreference, crewLabel, crewPreferenceText } from "@/lib/crewPreference";

const VESSEL_TYPE_GROUPS = [
  { label: "Tankers", types: ["Oil Tanker (VLCC)", "Oil Tanker (Suezmax)", "Oil Tanker (Aframax)", "Oil Tanker (MR/Handysize)", "Chemical Tanker", "Product Tanker", "LNG Tanker", "LPG Tanker", "Crude Oil Tanker", "Bitumen Tanker"] },
  { label: "Dry Cargo", types: ["Bulk Carrier (Capesize)", "Bulk Carrier (Panamax)", "Bulk Carrier (Handymax)", "Bulk Carrier (Handysize)", "General Cargo", "Container (Feeder)", "Container (Panamax)", "Container (Post-Panamax)", "Reefer", "Heavy Lift / Project Cargo", "Coaster"] },
  { label: "RoRo / Passenger", types: ["RoRo (Pure Car Carrier)", "RoRo (PCTC)", "RoRo Cargo", "Cruise Ship", "Ferry (Passenger/Vehicle)", "High-Speed Craft", "River Cruise"] },
  { label: "Offshore", types: ["PSV (Platform Supply Vessel)", "AHTS (Anchor Handling Tug Supply)", "ERRV (Emergency Response)", "Construction Support Vessel", "Diving Support Vessel", "Crane Vessel", "Drill Ship", "Semi-Submersible", "Jack-Up Rig", "FPSO", "FSO", "FLNG", "Offshore Wind Installation Vessel", "CTV (Crew Transfer Vessel)"] },
  { label: "Specialized", types: ["Cable Layer", "Pipe Layer", "Dredger", "Hopper Dredger", "Research / Survey Vessel", "Icebreaker", "Tug", "Salvage Vessel", "Bunker Vessel", "Livestock Carrier", "Cement Carrier", "Wood Chip Carrier"] },
  { label: "Other", types: ["Fishing Vessel", "Training Vessel", "Patrol Vessel", "Navy / Military", "Yacht / Superyacht", "Other"] },
];

const CURRENCIES = ["USD", "EUR", "GBP"];

type VacancyForm = {
  title: string;
  rank: string;
  vessel_type: string;
  salary: string;
  salary_to: string;
  currency: string;
  contract_duration: string;
  joining_date: string;
  valid_through: string;
  country: string;
  region: string;
  city: string;
  postal_code: string;
  description: string;
  crew_preference: string[];
  is_active: boolean;
};

// Starter skeleton so company-posted vacancies follow the same structured
// layout as the imported ones. Every line must be safe to publish as-is —
// companies often leave the prefill untouched, so no instruction text here
// (guidance lives in the field placeholder instead). First line is left empty
// for the company's own intro.
const DESCRIPTION_TEMPLATE = `
## Requirements
-

## How to apply
Apply directly through SeaJobs.pro — your CV goes straight to our crewing team.`;

// Nudge companies to write a real description. Rough count of meaningful text:
// strips the prefilled skeleton (## headings, lone "-", the apply boilerplate)
// so an untouched template doesn't pass as a filled-in description.
function meaningfulDescLength(desc: string): number {
  return desc
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && l !== "-" && !l.startsWith("#") &&
      !/^Apply directly through SeaJobs\.pro/i.test(l))
    .join(" ")
    .length;
}

// A vacancy is only useful if seafarers can see whose it is and how to reach
// them, so the company profile must carry a name and at least one contact
// before anything goes live. Enforced for real by a database trigger
// (supabase/migrations/20260812000000_require_company_details.sql) — this is
// the friendly half that says so before the form is even opened.
const GATE_UI: Record<string, { title: string; needName: string; needContact: string; cta: string }> = {
  en: {
    title: "Complete your company profile to publish",
    needName: "company name",
    needContact: "an email or phone number",
    cta: "Go to company profile",
  },
  ru: {
    title: "Заполните профиль компании, чтобы публиковать вакансии",
    needName: "название компании",
    needContact: "email или телефон",
    cta: "Перейти в профиль компании",
  },
  ua: {
    title: "Заповніть профіль компанії, щоб публікувати вакансії",
    needName: "назву компанії",
    needContact: "email або телефон",
    cta: "Перейти до профілю компанії",
  },
  pl: {
    title: "Uzupełnij profil firmy, aby publikować oferty",
    needName: "nazwę firmy",
    needContact: "adres e-mail lub telefon",
    cta: "Przejdź do profilu firmy",
  },
  ro: {
    title: "Completează profilul companiei pentru a publica",
    needName: "numele companiei",
    needContact: "un e-mail sau un telefon",
    cta: "Mergi la profilul companiei",
  },
};

const DESC_UI: Record<string, { hint: string; error: string }> = {
  en: {
    hint: "Describe the vessel, requirements and conditions — a fuller description gets more applications and ranks better in search.",
    error: "Please add a short description — vessel particulars, requirements or conditions. An empty description hurts applications and search visibility.",
  },
  ru: {
    hint: "Опишите судно, требования и условия — подробное описание даёт больше откликов и лучше ранжируется в поиске.",
    error: "Добавьте короткое описание — характеристики судна, требования или условия. Пустое описание снижает отклики и видимость в поиске.",
  },
  ua: {
    hint: "Опишіть судно, вимоги та умови — докладний опис дає більше відгуків і краще ранжується в пошуку.",
    error: "Додайте короткий опис — характеристики судна, вимоги чи умови. Порожній опис знижує відгуки та видимість у пошуку.",
  },
  pl: {
    hint: "Opisz statek, wymagania i warunki — pełniejszy opis daje więcej zgłoszeń i lepszą pozycję w wyszukiwarce.",
    error: "Dodaj krótki opis — dane statku, wymagania lub warunki. Pusty opis zmniejsza liczbę zgłoszeń i widoczność w wyszukiwarce.",
  },
  ro: {
    hint: "Descrie nava, cerințele și condițiile — o descriere mai completă aduce mai multe aplicări și un loc mai bun în căutare.",
    error: "Adaugă o descriere scurtă — detalii despre navă, cerințe sau condiții. O descriere goală reduce aplicările și vizibilitatea în căutare.",
  },
};

// The joining date is required to publish (owner's rule, 3 December 2026):
// a seafarer plans around it first. "ASAP" fills in today. The database
// trigger `vacancy_requires_joining_date` holds the same line for a hand-made
// REST call; imported vacancies are not affected.
// While a company on a free mailbox is under review (companies.access_status,
// 20261209000000_company_onboarding.sql) it may write vacancies but not
// publish them; the database refuses an active one with company_review_pending.
const REVIEW_UI: Record<string, string> = {
  en: "Your company is under review. You can write vacancies now — they are saved as drafts (inactive) and you switch them on once we approve the company, usually within one working day.",
  ru: "Компания на проверке. Вакансии можно подготовить уже сейчас — они сохраняются как черновики (неактивные), а включить их можно после одобрения компании, обычно в течение одного рабочего дня.",
  ua: "Компанія на перевірці. Вакансії можна підготувати вже зараз — вони зберігаються як чернетки (неактивні), а ввімкнути їх можна після схвалення компанії, зазвичай протягом одного робочого дня.",
  pl: "Firma jest weryfikowana. Oferty możesz przygotować już teraz — zapisują się jako szkice (nieaktywne), a włączysz je po zatwierdzeniu firmy, zwykle w ciągu jednego dnia roboczego.",
  ro: "Compania este în verificare. Poți pregăti posturile chiar acum — se salvează ca ciorne (inactive) și le activezi după aprobarea companiei, de obicei într-o zi lucrătoare.",
};

const JOIN_UI: Record<string, { asap: string; error: string; hint: string; autoNote: string; closes: string; renew: string; bumpYes: string; bumpNo: string; past: string }> = {
  en: {
    asap: "ASAP — today",
    error: "Set the joining date — a vacancy cannot be published without it. If the seafarer is needed right away, press “ASAP — today”.",
    hint: "Required. Seafarers look at this first.",
    autoNote: "The vacancy is taken off the board automatically 2 weeks after the joining date. To keep it running, open it, set a new date (or “ASAP — today”) and save — it stays up for another 2 weeks from the new date.",
    closes: "Auto-closes ≈ ",
    past: "The joining date cannot be in the past. Set today (“ASAP — today”) or a later date.",
    bumpYes: "Saving brings this vacancy to the top of the board. A vacancy can be raised once a day.",
    bumpNo: "Saved changes will not move this vacancy up: a vacancy can be raised once a day. Next time: {at}.",
    renew: "This vacancy was taken off the board because its joining date passed. Set a new date (or press “ASAP — today”) and save — it will run for another 2 weeks from that date.",
  },
  ru: {
    asap: "ASAP — сегодня",
    error: "Укажите дату посадки — без неё вакансию нельзя опубликовать. Если моряк нужен срочно, нажмите «ASAP — сегодня».",
    hint: "Обязательно. Моряки смотрят на неё в первую очередь.",
    autoNote: "Вакансия автоматически снимется с публикации через 2 недели после даты посадки. Чтобы продлить — откройте её, поставьте новую дату (или «ASAP — сегодня») и сохраните: она снова будет действовать ещё 2 недели от новой даты.",
    closes: "Автоснятие ≈ ",
    past: "Дата посадки не может быть в прошлом. Поставьте сегодняшнюю («ASAP — сегодня») или более позднюю.",
    bumpYes: "При сохранении вакансия поднимется наверх ленты. Поднимать вакансию можно раз в сутки.",
    bumpNo: "Изменения сохранятся, но наверх вакансия не поднимется: поднимать можно раз в сутки. Следующий раз: {at}.",
    renew: "Вакансия была снята, потому что дата посадки прошла. Поставьте новую дату (или нажмите «ASAP — сегодня») и сохраните — она будет действовать ещё 2 недели от этой даты.",
  },
  ua: {
    asap: "ASAP — сьогодні",
    error: "Вкажіть дату посадки — без неї вакансію не можна опублікувати. Якщо моряк потрібен терміново, натисніть «ASAP — сьогодні».",
    hint: "Обов’язково. Моряки дивляться на неї насамперед.",
    autoNote: "Вакансія автоматично зніметься з публікації через 2 тижні після дати посадки. Щоб продовжити — відкрийте її, поставте нову дату (або «ASAP — сьогодні») і збережіть: вона знову діятиме ще 2 тижні від нової дати.",
    closes: "Автозняття ≈ ",
    past: "Дата посадки не може бути в минулому. Поставте сьогоднішню («ASAP — сьогодні») або пізнішу.",
    bumpYes: "Після збереження вакансія підніметься на початок стрічки. Піднімати вакансію можна раз на добу.",
    bumpNo: "Зміни збережуться, але вакансія не підніметься: піднімати можна раз на добу. Наступного разу: {at}.",
    renew: "Вакансію знято, бо дата посадки минула. Поставте нову дату (або натисніть «ASAP — сьогодні») і збережіть — вона діятиме ще 2 тижні від цієї дати.",
  },
  pl: {
    asap: "ASAP — dziś",
    error: "Podaj datę zaokrętowania — bez niej oferty nie można opublikować. Jeśli marynarz jest potrzebny od razu, kliknij „ASAP — dziś”.",
    hint: "Wymagane. Marynarze patrzą na nią w pierwszej kolejności.",
    autoNote: "Oferta zostanie automatycznie zdjęta 2 tygodnie po dacie zaokrętowania. Aby ją przedłużyć, otwórz ją, ustaw nową datę (lub „ASAP — dziś”) i zapisz — będzie widoczna przez kolejne 2 tygodnie od nowej daty.",
    closes: "Automatyczne zdjęcie ≈ ",
    past: "Data zaokrętowania nie może być w przeszłości. Ustaw dzisiejszą („ASAP — dziś”) lub późniejszą.",
    bumpYes: "Po zapisaniu oferta trafi na górę listy. Ofertę można podbić raz na dobę.",
    bumpNo: "Zmiany zostaną zapisane, ale oferta nie trafi na górę: podbić można raz na dobę. Następnym razem: {at}.",
    renew: "Oferta została zdjęta, bo minęła data zaokrętowania. Ustaw nową datę (lub kliknij „ASAP — dziś”) i zapisz — będzie aktywna przez kolejne 2 tygodnie od tej daty.",
  },
  ro: {
    asap: "ASAP — azi",
    error: "Completează data îmbarcării — fără ea anunțul nu poate fi publicat. Dacă marinarul e necesar imediat, apasă „ASAP — azi”.",
    hint: "Obligatoriu. Marinarii se uită întâi la ea.",
    autoNote: "Anunțul se retrage automat la 2 săptămâni după data îmbarcării. Ca să-l prelungești, deschide-l, pune o dată nouă (sau „ASAP — azi”) și salvează — rămâne activ încă 2 săptămâni de la noua dată.",
    closes: "Retragere automată ≈ ",
    past: "Data îmbarcării nu poate fi în trecut. Pune data de azi („ASAP — azi”) sau una mai târzie.",
    bumpYes: "La salvare, anunțul urcă în capul listei. Un anunț poate fi ridicat o dată pe zi.",
    bumpNo: "Modificările se salvează, dar anunțul nu urcă: poate fi ridicat o dată pe zi. Data viitoare: {at}.",
    renew: "Anunțul a fost retras pentru că data îmbarcării a trecut. Pune o dată nouă (sau apasă „ASAP — azi”) și salvează — va fi activ încă 2 săptămâni de la acea dată.",
  },
};

/** Today as YYYY-MM-DD in the browser's own calendar, for the date input. */
function todayLocal(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const EMPTY_FORM: VacancyForm = {
  title: "",
  rank: "",
  vessel_type: "",
  salary: "",
  salary_to: "",
  currency: "USD",
  contract_duration: "",
  joining_date: "",
  valid_through: "",
  country: "",
  region: "",
  city: "",
  postal_code: "",
  description: "",
  crew_preference: [],
  is_active: true,
};

/** A company may raise a vacancy once a day (trigger vacancy_bump_guard). */
const BUMP_EVERY_MS = 24 * 3600 * 1000;
function nextBumpAt(created: string | null | undefined): number {
  const c = created ? Date.parse(created) : NaN;
  return Number.isFinite(c) ? c + BUMP_EVERY_MS : 0;
}

/**
 * When the nightly close-expired-vacancies run will take this vacancy down:
 * the first night when its joining date is more than 14 days old and it was
 * posted more than 14 days ago. Approximate (the run is at 01:00 UTC).
 */
function autoCloseDate(joining: string | null, created: string | null): string | null {
  if (!joining) return null;
  const j = Date.parse(`${joining}T00:00:00Z`) + 15 * 864e5;
  const c = created ? Date.parse(created) + 15 * 864e5 : 0;
  const at = Math.max(j, c);
  return Number.isFinite(at) ? new Date(at).toISOString().slice(0, 10) : null;
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" });
}

export default function VacanciesPage() {
  const { lang } = useLang();
  const t = useT();
  const gate = GATE_UI[lang] ?? GATE_UI.en;
  const crew = CREW_UI[lang] ?? CREW_UI.en;
  const join = JOIN_UI[lang] ?? JOIN_UI.en;

  // The database trigger rejects a publish when the company profile is
  // incomplete; turn its error code into the same wording as the banner.
  function gateError(message: string | undefined): string | null {
    if (!message) return null;
    if (message.includes("company_name_required")) return `${gate.title}: ${gate.needName}`;
    if (message.includes("company_contact_required")) return `${gate.title}: ${gate.needContact}`;
    if (message.includes("vacancy_joining_date_required")) return join.error;
    if (message.includes("vacancy_joining_date_past")) return join.past;
    if (message.includes("company_review_pending")) return REVIEW_UI[lang] ?? REVIEW_UI.en;
    return null;
  }
  const [vacancies, setVacancies] = useState<Vacancy[]>([]);
  const [appCounts, setAppCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<VacancyForm>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  // null while unknown; otherwise what the company profile is still missing.
  const [gaps, setGaps] = useState<{ name: boolean; contact: boolean } | null>(null);
  // Not approved yet: vacancies are saved inactive (see REVIEW_UI).
  const [review, setReview] = useState(false);

  useEffect(() => {
    async function load() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      setUserId(session.user.id);

      const [{ data }, { data: company }] = await Promise.all([
        supabase
          .from("vacancies")
          .select(VACANCY_COLUMNS)
          .eq("company_id", session.user.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("companies")
          .select("name, emails, phones, access_status")
          .eq("id", session.user.id)
          .maybeSingle(),
      ]);

      setReview(!!company && company.access_status !== undefined && company.access_status !== "approved");
      const hasOne = (arr: string[] | null | undefined) => (arr ?? []).some((x) => x && x.trim());
      setGaps({
        name: !company?.name?.trim(),
        contact: !hasOne(company?.emails) && !hasOne(company?.phones),
      });

      setVacancies(data ?? []);

      // Fetch application counts per vacancy
      const ids = (data ?? []).map((v) => v.id);
      if (ids.length > 0) {
        const { data: appData } = await supabase
          .from("applications")
          .select("vacancy_id")
          .in("vacancy_id", ids);

        const counts: Record<string, number> = {};
        for (const a of appData ?? []) {
          counts[a.vacancy_id] = (counts[a.vacancy_id] ?? 0) + 1;
        }
        setAppCounts(counts);
      }

      setLoading(false);
    }
    load();
  }, []);

  function handleChange(field: keyof VacancyForm, value: string | boolean) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setError(null);
  }

  function toggleCrew(code: string) {
    setForm((prev) => ({
      ...prev,
      crew_preference: prev.crew_preference.includes(code)
        ? prev.crew_preference.filter((c) => c !== code)
        : [...prev.crew_preference, code],
    }));
    setError(null);
  }

  function openAdd() {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, description: DESCRIPTION_TEMPLATE, is_active: !review });
    setError(review ? REVIEW_UI[lang] ?? REVIEW_UI.en : null);
    setShowForm(true);
  }

  function openEdit(v: Vacancy) {
    setEditingId(v.id);
    setForm({
      title: v.title ?? "",
      rank: v.rank ?? "",
      vessel_type: v.vessel_type ?? "",
      salary: v.salary_from != null ? String(v.salary_from) : "",
      salary_to: v.salary_to != null ? String(v.salary_to) : "",
      currency: v.currency ?? "USD",
      contract_duration: v.contract_duration ?? "",
      joining_date: v.joining_date ?? "",
      valid_through: v.valid_through ?? "",
      country: v.country ?? "",
      region: v.region ?? "",
      city: v.city ?? "",
      postal_code: v.postal_code ?? "",
      description: v.description ?? "",
      crew_preference: cleanCrewPreference(v.crew_preference),
      is_active: v.is_active,
    });
    setError(null);
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!userId) return;
    if (!form.title.trim()) { setError(t.va_title_required); return; }
    if (review && form.is_active) { setError(REVIEW_UI[lang] ?? REVIEW_UI.en); return; }
    if (form.is_active && !form.joining_date) { setError(join.error); return; }
    if (form.is_active && form.joining_date < todayLocal()) { setError(join.past); return; }
    if (meaningfulDescLength(form.description) < 40) {
      setError((DESC_UI[lang] ?? DESC_UI.en).error);
      return;
    }
    setSubmitting(true);
    setError(null);

    const payload = {
      title: form.title.trim(),
      rank: form.rank || null,
      vessel_type: form.vessel_type || null,
      salary_from: form.salary ? parseInt(form.salary) : null,
      salary_to: form.salary_to ? parseInt(form.salary_to) : null,
      currency: form.currency,
      contract_duration: form.contract_duration || null,
      joining_date: form.joining_date || null,
      valid_through: form.valid_through || null,
      country: form.country.trim() || null,
      region: form.region.trim() || null,
      city: form.city.trim() || null,
      postal_code: form.postal_code.trim() || null,
      description: form.description || null,
      crew_preference: cleanCrewPreference(form.crew_preference),
      is_active: form.is_active,
      updated_at: new Date().toISOString(),
    };

    if (editingId) {
      // A company that updates a live vacancy brings it back to the top of the
      // board (owner's rule, 3 December 2026): the board sorts by created_at,
      // as the publish queue does when it releases a vacancy. It also restarts
      // the two-week floor of the nightly close-expired-vacancies sweep. Once a
      // day at most: the trigger vacancy_bump_guard keeps the old created_at
      // otherwise, and the form says so before saving.
      const editing = vacancies.find((v) => v.id === editingId);
      const bump = form.is_active && Date.now() >= nextBumpAt(editing?.created_at);
      const { data, error: updateError } = await supabase
        .from("vacancies")
        .update(bump ? { ...payload, created_at: new Date().toISOString() } : payload)
        .eq("id", editingId)
        .select(VACANCY_COLUMNS)
        .single();

      if (updateError) {
        setError(gateError(updateError.message) ?? t.va_update_failed + updateError.message);
      } else if (data) {
        // The page is cached for a day; drop it so the edit shows now.
        purgeVacancy(editingId, [vacancies.find((v) => v.id === editingId)?.title]);
        setVacancies((prev) => prev.map((v) => (v.id === editingId ? data : v)));
        closeForm();
      }
    } else {
      // Ensure company record exists (foreign key requirement)
      await supabase.from("companies").upsert({ id: userId }, { onConflict: "id" });

      const { data, error: insertError } = await supabase
        .from("vacancies")
        .insert({ ...payload, company_id: userId })
        .select(VACANCY_COLUMNS)
        .single();

      if (insertError) {
        setError(gateError(insertError.message) ?? t.va_post_failed + insertError.message);
      } else if (data) {
        setVacancies((prev) => [data, ...prev]);
        closeForm();
        // Notify subscribed seafarers (fire and forget)
        notify({ type: "new_vacancy", vacancyId: data.id });
      }
    }
    setSubmitting(false);
  }

  async function handleDelete(id: string) {
    if (!confirm(t.va_delete_confirm)) return;
    const title = vacancies.find((v) => v.id === id)?.title;
    const { error: deleteError } = await supabase.from("vacancies").delete().eq("id", id);
    if (!deleteError) {
      purgeVacancy(id, [title]);
      setVacancies((prev) => prev.filter((v) => v.id !== id));
    }
  }

  async function toggleActive(v: Vacancy) {
    if (review && !v.is_active) { setError(REVIEW_UI[lang] ?? REVIEW_UI.en); return; }
    // Switching on a vacancy with no joining date, or one whose date has
    // passed (the nightly run would take it down again): open it to set one.
    if (!v.is_active && (!v.joining_date || v.joining_date < todayLocal())) {
      openEdit(v);
      setForm((f) => ({ ...f, is_active: true }));
      setError(v.joining_date ? join.renew : join.error);
      return;
    }
    const { data, error: toggleError } = await supabase
      .from("vacancies")
      .update({ is_active: !v.is_active })
      .eq("id", v.id)
      .select(VACANCY_COLUMNS)
      .single();
    if (toggleError) { setError(gateError(toggleError.message) ?? toggleError.message); return; }
    if (data) setVacancies((prev) => prev.map((x) => (x.id === v.id ? data : x)));
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-mist text-sm">{t.va_loading}</p>
      </div>
    );
  }

  const blocked = !!gaps && (gaps.name || gaps.contact);
  const missing = [gaps?.name && gate.needName, gaps?.contact && gate.needContact].filter(Boolean).join(" · ");

  return (
    <div className="p-8 max-w-5xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-2xl font-semibold text-white">{t.va_title}</h1>
        <button
          onClick={openAdd}
          disabled={blocked}
          title={blocked ? gate.title : undefined}
          className="flex items-center gap-2 rounded-xl bg-gradient-to-br from-brass to-brass2 px-5 py-2.5 text-sm font-bold text-[#061523] transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0"
        >
          <Plus size={16} /> {t.va_post}
        </button>
      </div>

      {blocked && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-brass/30 bg-brass/10 px-5 py-4">
          <AlertCircle size={18} className="mt-0.5 shrink-0 text-brassInk" />
          <div>
            <p className="font-semibold text-foam">{gate.title}</p>
            <p className="mt-1 text-sm text-mist">{missing}</p>
            <Link
              href="/company/profile"
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brassInk transition hover:text-brass"
            >
              {gate.cta} <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      )}

      {/* Form */}
      {showForm && (
        <div className="rounded-2xl border border-white/10 bg-card p-6 mb-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-lg font-semibold text-white">
              {editingId ? t.va_edit : t.va_new}
            </h2>
            <button onClick={closeForm} className="text-mist hover:text-white transition">
              <X size={18} />
            </button>
          </div>

          {error && (
            <div className="mb-4 flex items-start gap-3 rounded-xl border border-coral/30 bg-coral/10 px-4 py-3">
              <AlertCircle size={18} className="mt-0.5 shrink-0 text-coral" />
              <p className="text-sm text-coral">{error}</p>
            </div>
          )}

          <PartnerInvite variant="banner" />

          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Title */}
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label className="text-sm font-semibold text-foam">{t.va_job_title}</label>
              <input
                type="text" value={form.title}
                onChange={(e) => handleChange("title", e.target.value)}
                placeholder={t.va_job_title_ph}
                maxLength={TITLE_MAX}
                required disabled={submitting}
                className="rounded-xl border border-white/10 bg-navy2 px-4 py-3 text-sm text-white outline-none focus:border-brass disabled:opacity-50"
              />
              {/* A title is the rank and the vessel, not the posting — see
                  lib/vacancyTitle.ts. The database enforces the same limit. */}
              <p className="flex justify-between gap-3 text-xs text-mist">
                <span>{t.va_title_hint}</span>
                <span className="shrink-0 tabular-nums">{form.title.length}/{TITLE_MAX}</span>
              </p>
            </div>

            {/* Rank */}
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-foam">{t.va_rank}</label>
              <select
                value={form.rank} onChange={(e) => handleChange("rank", e.target.value)}
                disabled={submitting}
                className="rounded-xl border border-white/10 bg-navy2 px-4 py-3 text-sm text-white outline-none focus:border-brass disabled:opacity-50"
              >
                <option value="">{t.va_select_rank}</option>
                {RANK_GROUPS.map((g) => (
                  <optgroup key={g.label} label={g.label}>
                    {g.ranks.map((r) => <option key={r} value={r}>{r}</option>)}
                  </optgroup>
                ))}
              </select>
            </div>

            {/* Vessel type */}
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-foam">{t.va_vessel}</label>
              <select
                value={form.vessel_type} onChange={(e) => handleChange("vessel_type", e.target.value)}
                disabled={submitting}
                className="rounded-xl border border-white/10 bg-navy2 px-4 py-3 text-sm text-white outline-none focus:border-brass disabled:opacity-50"
              >
                <option value="">{t.va_select_type}</option>
                {VESSEL_TYPE_GROUPS.map((g) => (
                  <optgroup key={g.label} label={g.label}>
                    {g.types.map((t) => <option key={t} value={t}>{t}</option>)}
                  </optgroup>
                ))}
              </select>
            </div>

            {/* Salary (from – to) */}
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-foam">{t.va_salary}</label>
              <div className="flex gap-2">
                <input
                  type="number" value={form.salary}
                  onChange={(e) => handleChange("salary", e.target.value)}
                  placeholder={t.va_salary_from_ph} min={0} disabled={submitting}
                  className="flex-1 rounded-xl border border-white/10 bg-navy2 px-4 py-3 text-sm text-white outline-none focus:border-brass disabled:opacity-50"
                />
                <input
                  type="number" value={form.salary_to}
                  onChange={(e) => handleChange("salary_to", e.target.value)}
                  placeholder={t.va_salary_to_ph} min={0} disabled={submitting}
                  className="flex-1 rounded-xl border border-white/10 bg-navy2 px-4 py-3 text-sm text-white outline-none focus:border-brass disabled:opacity-50"
                />
                <select
                  value={form.currency} onChange={(e) => handleChange("currency", e.target.value)}
                  disabled={submitting}
                  className="w-24 rounded-xl border border-white/10 bg-navy2 px-3 py-3 text-sm text-white outline-none focus:border-brass disabled:opacity-50"
                >
                  {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>

            {/* Contract duration */}
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-foam">{t.va_contract}</label>
              <input
                type="text" value={form.contract_duration}
                onChange={(e) => handleChange("contract_duration", e.target.value)}
                placeholder={t.va_contract_ph} disabled={submitting}
                className="rounded-xl border border-white/10 bg-navy2 px-4 py-3 text-sm text-white outline-none focus:border-brass disabled:opacity-50"
              />
            </div>

            {/* Joining date */}
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-foam">{t.va_joining} <span className="text-coral">*</span></label>
              <div className="flex gap-2">
                <input
                  type="date" value={form.joining_date}
                  onChange={(e) => handleChange("joining_date", e.target.value)}
                  disabled={submitting}
                  required={form.is_active}
                  min={todayLocal()}
                  className="min-w-0 flex-1 rounded-xl border border-white/10 bg-navy2 px-4 py-3 text-sm text-white outline-none focus:border-brass disabled:opacity-50"
                />
                <button
                  type="button"
                  onClick={() => handleChange("joining_date", todayLocal())}
                  disabled={submitting}
                  className="shrink-0 rounded-xl border border-brass/30 bg-brass/10 px-3 py-2 text-xs font-bold text-brassInk transition hover:bg-brass/20 disabled:opacity-50"
                >
                  {join.asap}
                </button>
              </div>
              <p className="text-xs text-mist">{join.hint}</p>
              <p className="text-xs leading-relaxed text-mist">{join.autoNote}</p>
              {editingId && form.is_active && (() => {
                const at = nextBumpAt(vacancies.find((v) => v.id === editingId)?.created_at);
                return Date.now() >= at
                  ? <p className="text-xs leading-relaxed text-teal">{join.bumpYes}</p>
                  : <p className="text-xs leading-relaxed text-brassInk">
                      {join.bumpNo.replace("{at}", new Date(at).toLocaleString(lang === "ua" ? "uk" : lang, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))}
                    </p>;
              })()}
            </div>

            {/* Valid through (application deadline) */}
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold text-foam">{t.va_valid_through}</label>
              <input
                type="date" value={form.valid_through}
                onChange={(e) => handleChange("valid_through", e.target.value)}
                disabled={submitting}
                className="rounded-xl border border-white/10 bg-navy2 px-4 py-3 text-sm text-white outline-none focus:border-brass disabled:opacity-50"
              />
            </div>

            {/* Preferred crew: a region or countries, none = any (lib/crewPreference.ts) */}
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label className="text-sm font-semibold text-foam">{crew.title}</label>
              <p className="-mt-0.5 text-xs text-mist">{crew.hint}</p>
              <div className="flex flex-wrap gap-2">
                {[null, ...CREW_OPTIONS].map((code) => {
                  const on = code === null ? form.crew_preference.length === 0 : form.crew_preference.includes(code);
                  return (
                    <button
                      key={code ?? "any"}
                      type="button"
                      disabled={submitting}
                      aria-pressed={on}
                      onClick={() => (code === null ? setForm((prev) => ({ ...prev, crew_preference: [] })) : toggleCrew(code))}
                      className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
                        on ? "border-brass bg-brass/15 text-brassInk" : "border-white/10 bg-navy2 text-mist hover:text-white"
                      }`}
                    >
                      {code === null ? crew.any : crewLabel(code, lang)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Location (for Google for Jobs structured data) */}
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label className="text-sm font-semibold text-foam">{t.va_location_section}</label>
              <p className="-mt-0.5 text-xs text-mist">{t.va_location_hint}</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text" value={form.country}
                  onChange={(e) => handleChange("country", e.target.value)}
                  placeholder={t.va_country_ph} disabled={submitting}
                  className="rounded-xl border border-white/10 bg-navy2 px-4 py-3 text-sm text-white outline-none focus:border-brass disabled:opacity-50"
                />
                <input
                  type="text" value={form.region}
                  onChange={(e) => handleChange("region", e.target.value)}
                  placeholder={t.va_region_ph} disabled={submitting}
                  className="rounded-xl border border-white/10 bg-navy2 px-4 py-3 text-sm text-white outline-none focus:border-brass disabled:opacity-50"
                />
                <input
                  type="text" value={form.city}
                  onChange={(e) => handleChange("city", e.target.value)}
                  placeholder={t.va_city_ph} disabled={submitting}
                  className="rounded-xl border border-white/10 bg-navy2 px-4 py-3 text-sm text-white outline-none focus:border-brass disabled:opacity-50"
                />
                <input
                  type="text" value={form.postal_code}
                  onChange={(e) => handleChange("postal_code", e.target.value)}
                  placeholder={t.va_postal_ph} disabled={submitting}
                  className="rounded-xl border border-white/10 bg-navy2 px-4 py-3 text-sm text-white outline-none focus:border-brass disabled:opacity-50"
                />
              </div>
            </div>

            {/* Description */}
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label className="text-sm font-semibold text-foam">{t.va_desc}</label>
              <MarkdownEditor
                value={form.description}
                onChange={(v) => handleChange("description", v)}
                placeholder={t.va_desc_ph}
                rows={6}
                disabled={submitting}
              />
              <p className="text-xs text-mist">{(DESC_UI[lang] ?? DESC_UI.en).hint}</p>
            </div>

            {/* Active toggle */}
            <div className="flex items-center gap-3 sm:col-span-2">
              <button
                type="button"
                onClick={() => handleChange("is_active", !form.is_active)}
                className="text-mist hover:text-white transition"
              >
                {form.is_active
                  ? <ToggleRight size={28} className="text-teal" />
                  : <ToggleLeft size={28} />
                }
              </button>
              <span className="text-sm font-semibold text-foam">
                {form.is_active ? t.va_active_visible : t.va_inactive_hidden}
              </span>
            </div>

            {/* Actions */}
            <div className="flex gap-3 sm:col-span-2">
              <button
                type="submit" disabled={submitting}
                className="rounded-xl bg-gradient-to-br from-brass to-brass2 px-5 py-2.5 text-sm font-bold text-[#061523] transition hover:-translate-y-0.5 disabled:opacity-50 disabled:translate-y-0"
              >
                {submitting ? t.va_saving : editingId ? t.va_update : t.va_post_btn}
              </button>
              <button
                type="button" onClick={closeForm}
                className="rounded-xl border border-white/10 px-5 py-2.5 text-sm font-semibold text-mist transition hover:bg-white/5"
              >
                {t.va_cancel}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* List */}
      {vacancies.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-card p-12 text-center">
          <p className="text-mist text-sm">{t.va_empty}</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {vacancies.map((v) => (
            <div key={v.id} className="rounded-2xl border border-white/10 bg-card p-5 flex items-start gap-4">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brass/10 mt-0.5">
                <Briefcase size={18} className="text-brassInk" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-white">{v.title}</h3>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      {v.rank && (
                        <span className="rounded-full bg-brass/10 border border-brass/20 px-2.5 py-0.5 text-xs font-semibold text-brassInk">
                          {v.rank}
                        </span>
                      )}
                      {v.vessel_type && (
                        <span className="rounded-full bg-teal/10 border border-teal/20 px-2.5 py-0.5 text-xs font-semibold text-teal">
                          {v.vessel_type}
                        </span>
                      )}
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold border ${
                        v.is_active
                          ? "bg-teal/10 border-teal/20 text-teal"
                          : "bg-white/5 border-white/10 text-mist"
                      }`}>
                        {v.is_active ? t.va_active : t.va_inactive}
                      </span>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    {v.salary_from && (
                      <p className="text-sm font-semibold text-white">
                        {money(v.salary_from)} {v.currency}
                      </p>
                    )}
                    {v.joining_date && (
                      <p className="text-xs text-mist mt-0.5">{t.va_joining_label}{formatDate(v.joining_date)}</p>
                    )}
                    {v.is_active && autoCloseDate(v.joining_date, v.created_at) && (
                      <p className="text-xs text-mist mt-0.5" title={join.autoNote}>
                        {join.closes}{formatDate(autoCloseDate(v.joining_date, v.created_at))}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-2 flex flex-wrap gap-4 text-xs text-mist">
                  {v.contract_duration && <span>{t.va_contract_label}{v.contract_duration}</span>}
                  {crewPreferenceText(v.crew_preference, lang) && (
                    <span>{crew.title}: {crewPreferenceText(v.crew_preference, lang)}</span>
                  )}
                  {v.description && (
                    <span className="line-clamp-1 max-w-sm">{v.description}</span>
                  )}
                </div>

                {/* Счётчик просмотров отсюда убран: он виден только администратору,
                    на /admin/vacancies. Отклики компания видит по-прежнему — это её
                    собственные заявки, а не статистика площадки. */}
                <div className="mt-2 flex flex-wrap gap-4 text-xs text-mist/60">
                  <span>{t.va_apps}{appCounts[v.id] ?? 0}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => toggleActive(v)}
                  title={v.is_active ? t.va_deactivate : t.va_activate}
                  className="rounded-lg bg-white/5 border border-white/10 p-1.5 text-mist hover:text-white hover:bg-white/10 transition"
                >
                  {v.is_active ? <ToggleRight size={14} className="text-teal" /> : <ToggleLeft size={14} />}
                </button>
                <button
                  onClick={() => openEdit(v)}
                  className="rounded-lg bg-white/5 border border-white/10 p-1.5 text-mist hover:text-white hover:bg-white/10 transition"
                >
                  <Pencil size={14} />
                </button>
                <button
                  onClick={() => handleDelete(v.id)}
                  className="rounded-lg bg-coral/10 border border-coral/20 p-1.5 text-coral hover:bg-coral/20 transition"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
