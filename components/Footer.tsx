"use client";

import { Link } from "@/i18n/navigation";
import NextLink from "next/link";
import { Anchor, Linkedin } from "lucide-react";
import { useLang } from "@/components/LangProvider";
import { useT } from "@/components/DictProvider";
import { GUIDES_UI, HANDBOOK_UI } from "@/lib/guidesUi";
import PopularJobLinks from "@/components/PopularJobLinks";
import NoPaymentWarning from "@/components/NoPaymentWarning";

const SOCIAL = [
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/seajobs-pro",
    icon: (
      <Linkedin size={18} />
    ),
  },
  {
    label: "Telegram",
    href: "https://t.me/seajobs_pro",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.894 8.221-1.97 9.28c-.145.658-.537.818-1.084.508l-3-2.21-1.447 1.394c-.16.16-.295.295-.605.295l.213-3.053 5.56-5.023c.242-.213-.054-.333-.373-.12L7.88 13.47l-2.96-.924c-.643-.204-.657-.643.136-.953l11.57-4.461c.537-.194 1.006.131.832.946-.001-.001-.001 0 0 0h-.664z"/>
      </svg>
    ),
  },
  {
    label: "Facebook",
    href: "https://facebook.com/seajobspro",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
      </svg>
    ),
  },
];

export default function Footer() {
  const { lang } = useLang();
  const t = useT();

  const howToApplyLabel = ({
    en: "How to apply",
    ru: "Как подать анкету",
    ua: "Як подати анкету",
    pl: "Jak aplikować",
    ro: "Cum aplici",
  } as Record<string, string>)[lang] ?? "How to apply";

  const testPrepLabel = ({
    en: "Marlins & CES practice",
    ru: "Тренажёр Marlins и CES",
    ua: "Тренажер Marlins і CES",
    pl: "Trening Marlins i CES",
    ro: "Antrenament Marlins și CES",
  } as Record<string, string>)[lang] ?? "Marlins & CES practice";

  const courseLabel = ({
    en: "English courses for seafarers",
    ru: "Курсы английского для моряков",
    ua: "Курси англійської для моряків",
    pl: "Kursy angielskiego dla marynarzy",
    ro: "Cursuri de engleză pentru marinari",
  } as Record<string, string>)[lang] ?? "English courses for seafarers";

  const PLATFORM = [
    { label: t.footer_vacancies, href: "/jobs" },
    { label: t.footer_forum, href: "/forum" },
    { label: t.footer_news, href: "/news" },
    { label: (GUIDES_UI[lang] ?? GUIDES_UI.en).nav, href: "/guides" },
    { label: (HANDBOOK_UI[lang] ?? HANDBOOK_UI.en).h1, href: "/handbook" },
    { label: howToApplyLabel, href: "/how-to-apply" },
    { label: t.nav_cv_builder, href: "/maritime-cv" },
    { label: testPrepLabel, href: "/test-prep" },
    { label: courseLabel, href: "/english-courses-for-seafarers" },
  ];

  const contactLabel = ({ en: "Contact", ru: "Контакты", ua: "Контакти", pl: "Kontakt", ro: "Contact" } as Record<string, string>)[lang] ?? "Contact";
  const COMPANY = [
    { label: t.footer_for_companies, href: "/for-companies" },
    { label: t.footer_about, href: "/about" },
    { label: contactLabel, href: "/contact" },
    { label: t.footer_terms, href: "/terms" },
    { label: t.footer_privacy, href: "/privacy" },
  ];

  const ACCOUNT = [
    { label: t.footer_reg_seafarer, href: "/auth/register?role=seafarer" },
    { label: t.footer_reg_company, href: "/auth/register?role=company" },
    { label: t.footer_signin, href: "/auth/login" },
  ];

  return (
    <footer className="border-t border-white/10 bg-deep">
      <div className="mx-auto max-w-7xl px-5 py-12">
        <div className="grid grid-cols-2 gap-10 md:grid-cols-4">

          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brass to-brass2 shadow-lg">
                <Anchor size={18} className="text-[#061523]" strokeWidth={2.4} />
              </div>
              <span className="font-display text-xl font-bold text-white">
                SeaJobs<span className="text-brassInk">.pro</span>
              </span>
            </Link>
            <p className="mt-3 text-sm text-mist leading-relaxed">
              {t.footer_tagline}
            </p>

            {/* Social links */}
            <div className="mt-5">
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-mist">
                {t.footer_follow}
              </p>
              <div className="flex gap-3">
                {SOCIAL.map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.label}
                    className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 bg-white/5 text-mist transition hover:border-brass/40 hover:text-brassInk"
                  >
                    {s.icon}
                  </a>
                ))}
              </div>
            </div>
          </div>

          {/* Platform */}
          <div>
            <h4 className="mb-4 text-xs font-bold uppercase tracking-wider text-mist">
              {t.footer_platform}
            </h4>
            <ul className="flex flex-col gap-2.5">
              {PLATFORM.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-sm text-mist transition hover:text-brassInk">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company */}
          <div>
            <h4 className="mb-4 text-xs font-bold uppercase tracking-wider text-mist">
              {t.footer_company_col}
            </h4>
            <ul className="flex flex-col gap-2.5">
              {COMPANY.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-sm text-mist transition hover:text-brassInk">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Account */}
          <div>
            <h4 className="mb-4 text-xs font-bold uppercase tracking-wider text-mist">
              {t.footer_get_started}
            </h4>
            <ul className="flex flex-col gap-2.5">
              {ACCOUNT.map((l) => (
                <li key={l.href}>
                  <NextLink href={l.href} className="text-sm text-mist transition hover:text-brassInk">
                    {l.label}
                  </NextLink>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <NoPaymentWarning className="mt-10" />

        <PopularJobLinks variant="footer" />

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 sm:flex-row">
          {/* UTC, like every other date here: on New Year's Eve `getFullYear()`
              gives the server one year and a reader west of Greenwich another,
              and the footer is on every page. */}
          <p className="text-xs text-mist">© {new Date().getUTCFullYear()} SeaJobs.pro. {t.footer_rights}</p>
          <p className="text-xs text-mist">{t.footer_built}</p>
        </div>
        {/* What the site is, in one line on every page: an information service,
            not an employment agency (see /terms, sections 2–5). */}
        {t.footer_disclaimer && (
          <p className="mt-4 text-center text-xs leading-relaxed text-mist sm:text-left">{t.footer_disclaimer}</p>
        )}
      </div>
    </footer>
  );
}
