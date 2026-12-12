import type { Lang } from "@/lib/langs";
import { slavic } from "@/lib/plural";

// SEO landing pages for the most-searched ranks, served at /jobs/rank/<slug>.
// Each page is server-rendered with a localized <title>/<h1>/intro plus the
// live vacancy list filtered to that rank. Slugs are clean, keyword-matching
// strings (they must stay stable once indexed). `rank` must match the canonical
// value in lib/ranks.ts / vacancies.rank exactly so filtering works.

export type RankLanding = {
  rank: string;
  slug: string;
  names: Record<Lang, string>;
  // One-sentence role description. en/ru/ua written; pl/ro fall back to the
  // localized template without this extra line until translated.
  blurb: Partial<Record<Lang, string>>;
};

export const RANK_LANDINGS: RankLanding[] = [
  {
    rank: "Master (Captain)", slug: "master",
    names: { en: "Master", ru: "Master", ua: "Master", pl: "Master", ro: "Master" },
    blurb: {
      en: "The Master has overall command of the vessel, its crew and safe navigation, and is legally responsible for the ship.",
      ru: "Master осуществляет общее командование судном и экипажем, отвечает за безопасное судовождение и несёт полную ответственность за судно.",
      ua: "Master здійснює загальне командування судном та екіпажем, відповідає за безпечне судноводіння й несе повну відповідальність за судно.",
      pl: "Master sprawuje ogólne dowództwo nad statkiem i załogą, odpowiada za bezpieczną nawigację i ponosi pełną odpowiedzialność za statek.",
      ro: "Master deține comanda generală a navei și a echipajului, răspunde de navigația în siguranță și este responsabil legal pentru navă.",
    },
  },
  {
    rank: "Chief Officer (Chief Mate)", slug: "chief-officer",
    names: { en: "Chief Officer", ru: "Chief Officer", ua: "Chief Officer", pl: "Chief Officer", ro: "Chief Officer" },
    blurb: {
      en: "The Chief Officer is second in command on deck, running cargo operations, stability and the deck crew.",
      ru: "Chief Officer — второй по старшинству на палубе: отвечает за грузовые операции, остойчивость и палубную команду.",
      ua: "Chief Officer — другий за старшинством на палубі: відповідає за вантажні операції, остійність і палубну команду.",
      pl: "Chief Officer jest drugim w hierarchii na pokładzie — odpowiada za operacje ładunkowe, stateczność i załogę pokładową.",
      ro: "Chief Officer este al doilea în comandă la punte — răspunde de operațiunile de marfă, stabilitate și echipajul de punte.",
    },
  },
  {
    rank: "2nd Officer", slug: "2nd-officer",
    names: { en: "Second Officer", ru: "Second Officer", ua: "Second Officer", pl: "Second Officer", ro: "Second Officer" },
    blurb: {
      en: "The Second Officer is the navigation officer, responsible for passage planning, charts and bridge watchkeeping.",
      ru: "Second Officer — штурман: отвечает за прокладку маршрута, карты и несение ходовой вахты на мостике.",
      ua: "Second Officer — штурман: відповідає за прокладання маршруту, карти й несення ходової вахти на містку.",
      pl: "Second Officer jest oficerem nawigacyjnym — odpowiada za planowanie podróży, mapy i wachtę na mostku.",
      ro: "Second Officer este ofițer de navigație — răspunde de planificarea voiajului, hărți și cartul pe puntea de comandă.",
    },
  },
  {
    rank: "3rd Officer", slug: "3rd-officer",
    names: { en: "Third Officer", ru: "Third Officer", ua: "Third Officer", pl: "Third Officer", ro: "Third Officer" },
    blurb: {
      en: "The Third Officer keeps a bridge watch and is usually responsible for the ship's safety and life-saving equipment.",
      ru: "Third Officer несёт вахту на мостике и обычно отвечает за спасательное и противопожарное оборудование судна.",
      ua: "Third Officer несе вахту на містку й зазвичай відповідає за рятувальне та протипожежне обладнання судна.",
      pl: "Third Officer pełni wachtę na mostku i zwykle odpowiada za sprzęt ratunkowy i przeciwpożarowy statku.",
      ro: "Third Officer ține cartul pe punte și răspunde de obicei de echipamentul de salvare și de stingere a incendiilor.",
    },
  },
  {
    rank: "Chief Engineer", slug: "chief-engineer",
    names: { en: "Chief Engineer", ru: "Chief Engineer", ua: "Chief Engineer", pl: "Chief Engineer", ro: "Chief Engineer" },
    blurb: {
      en: "The Chief Engineer heads the engine department and is responsible for the operation and maintenance of all machinery on board.",
      ru: "Chief Engineer возглавляет машинную команду и отвечает за работу и обслуживание всех судовых механизмов.",
      ua: "Chief Engineer очолює машинну команду й відповідає за роботу та обслуговування всіх суднових механізмів.",
      pl: "Chief Engineer kieruje działem maszynowym i odpowiada za pracę oraz konserwację wszystkich urządzeń na statku.",
      ro: "Chief Engineer conduce departamentul mașini și răspunde de funcționarea și întreținerea tuturor mașinilor de la bord.",
    },
  },
  {
    rank: "2nd Engineer", slug: "2nd-engineer",
    names: { en: "Second Engineer", ru: "Second Engineer", ua: "Second Engineer", pl: "Second Engineer", ro: "Second Engineer" },
    blurb: {
      en: "The Second Engineer is the senior watchkeeping engineer, deputising for the Chief and running day-to-day engine-room operations.",
      ru: "Second Engineer — старший вахтенный механик, замещает старшего механика и руководит повседневной работой машинного отделения.",
      ua: "Second Engineer — старший вахтовий механік, заміщає старшого механіка й керує щоденною роботою машинного відділення.",
      pl: "Second Engineer to starszy oficer wachtowy w maszynowni — zastępuje starszego mechanika i kieruje bieżącą pracą siłowni.",
      ro: "Second Engineer este ofițerul mecanic senior de cart — îl înlocuiește pe șeful mecanic și conduce operațiunile zilnice din compartimentul mașini.",
    },
  },
  {
    rank: "3rd Engineer", slug: "3rd-engineer",
    names: { en: "Third Engineer", ru: "Third Engineer", ua: "Third Engineer", pl: "Third Engineer", ro: "Third Engineer" },
    blurb: {
      en: "The Third Engineer keeps an engine-room watch and typically looks after generators, pumps and auxiliary machinery.",
      ru: "Third Engineer несёт вахту в машинном отделении и обычно обслуживает генераторы, насосы и вспомогательные механизмы.",
      ua: "Third Engineer несе вахту в машинному відділенні й зазвичай обслуговує генератори, насоси та допоміжні механізми.",
      pl: "Third Engineer pełni wachtę w maszynowni i zwykle obsługuje generatory, pompy i urządzenia pomocnicze.",
      ro: "Third Engineer ține cartul în compartimentul mașini și se ocupă de obicei de generatoare, pompe și mașini auxiliare.",
    },
  },
  {
    rank: "ETO (Electro-Technical Officer)", slug: "eto",
    names: { en: "ETO (Electro-Technical Officer)", ru: "ETO (Electro-Technical Officer)", ua: "ETO (Electro-Technical Officer)", pl: "ETO (Electro-Technical Officer)", ro: "ETO (Electro-Technical Officer)" },
    blurb: {
      en: "The Electro-Technical Officer maintains the vessel's electrical, electronic and automation systems.",
      ru: "ETO обслуживает электрические, электронные и автоматизированные системы судна.",
      ua: "ETO обслуговує електричні, електронні та автоматизовані системи судна.",
      pl: "ETO konserwuje systemy elektryczne, elektroniczne i automatyki statku.",
      ro: "ETO întreține sistemele electrice, electronice și de automatizare ale navei.",
    },
  },
  {
    rank: "Electrician", slug: "electrician",
    names: { en: "Electrician", ru: "Electrician", ua: "Electrician", pl: "Electrician", ro: "Electrician" },
    blurb: {
      en: "The ship's Electrician maintains and repairs electrical equipment and wiring throughout the vessel.",
      ru: "Electrician обслуживает и ремонтирует электрооборудование и проводку по всему судну.",
      ua: "Electrician обслуговує та ремонтує електрообладнання й проводку по всьому судну.",
      pl: "Electrician konserwuje i naprawia urządzenia elektryczne oraz instalacje na całym statku.",
      ro: "Electrician întreține și repară echipamentele electrice și cablajele de pe toată nava.",
    },
  },
  {
    rank: "Fitter", slug: "fitter",
    names: { en: "Fitter", ru: "Fitter", ua: "Fitter", pl: "Fitter", ro: "Fitter" },
    blurb: {
      en: "The Fitter carries out welding, machining and mechanical repairs for the engine department.",
      ru: "Fitter выполняет сварочные, токарные и механические ремонтные работы для машинной команды.",
      ua: "Fitter виконує зварювальні, токарні та механічні ремонтні роботи для машинної команди.",
      pl: "Fitter wykonuje prace spawalnicze, tokarskie i naprawy mechaniczne dla działu maszynowego.",
      ro: "Fitter execută lucrări de sudură, prelucrare și reparații mecanice pentru departamentul mașini.",
    },
  },
  {
    rank: "AB (Able Seaman)", slug: "able-seaman",
    names: { en: "Able Seaman (AB)", ru: "Able Seaman (AB)", ua: "Able Seaman (AB)", pl: "Able Seaman (AB)", ro: "Able Seaman (AB)" },
    blurb: {
      en: "The Able Seaman is an experienced deck rating handling watchkeeping, mooring, cargo work and vessel maintenance.",
      ru: "Able Seaman (AB) — опытный член палубной команды: вахта, швартовка, грузовые работы и обслуживание судна.",
      ua: "Able Seaman (AB) — досвідчений член палубної команди: вахта, швартування, вантажні роботи та обслуговування судна.",
      pl: "Able Seaman (AB) to doświadczony członek załogi pokładowej — wachta, cumowanie, prace ładunkowe i konserwacja statku.",
      ro: "Able Seaman (AB) este un membru cu experiență al echipajului de punte — cart, manevre de acostare, lucrări de marfă și întreținerea navei.",
    },
  },
  {
    rank: "OS (Ordinary Seaman)", slug: "ordinary-seaman",
    names: { en: "Ordinary Seaman (OS)", ru: "Ordinary Seaman (OS)", ua: "Ordinary Seaman (OS)", pl: "Ordinary Seaman (OS)", ro: "Ordinary Seaman (OS)" },
    blurb: {
      en: "The Ordinary Seaman is an entry-level deck rating who assists with maintenance, watchkeeping and general deck work.",
      ru: "Ordinary Seaman (OS) — начальная должность в палубной команде: помощь в обслуживании, вахте и палубных работах.",
      ua: "Ordinary Seaman (OS) — початкова посада в палубній команді: допомога в обслуговуванні, вахті та палубних роботах.",
      pl: "Ordinary Seaman (OS) to stanowisko początkowe na pokładzie — pomoc przy konserwacji, wachcie i pracach pokładowych.",
      ro: "Ordinary Seaman (OS) este un post de început pe punte — ajută la întreținere, cart și lucrări de punte.",
    },
  },
  {
    rank: "Bosun", slug: "bosun",
    names: { en: "Bosun", ru: "Bosun", ua: "Bosun", pl: "Bosun", ro: "Bosun" },
    blurb: {
      en: "The Bosun leads the deck ratings, organising maintenance, mooring and cargo work under the Chief Officer.",
      ru: "Bosun руководит палубной командой, организует обслуживание, швартовку и грузовые работы под началом старшего помощника.",
      ua: "Bosun керує палубною командою, організовує обслуговування, швартування та вантажні роботи під керівництвом старшого помічника.",
      pl: "Bosun kieruje marynarzami pokładowymi, organizuje konserwację, cumowanie i prace ładunkowe pod nadzorem starszego oficera.",
      ro: "Bosun coordonează marinarii de punte, organizează întreținerea, manevrele și lucrările de marfă sub comanda ofițerului secund.",
    },
  },
  {
    rank: "Motorman", slug: "motorman",
    names: { en: "Motorman", ru: "Motorman", ua: "Motorman", pl: "Motorman", ro: "Motorman" },
    blurb: {
      en: "The Motorman is an engine-room rating who assists the engineers with watchkeeping, maintenance and repairs.",
      ru: "Motorman — член машинной команды, помогает механикам нести вахту, обслуживать и ремонтировать механизмы.",
      ua: "Motorman — член машинної команди, допомагає механікам нести вахту, обслуговувати й ремонтувати механізми.",
      pl: "Motorman to członek załogi maszynowej — pomaga mechanikom w wachcie, konserwacji i naprawach.",
      ro: "Motorman este un membru al echipajului de mașini — îi ajută pe ofițerii mecanici la cart, întreținere și reparații.",
    },
  },
  {
    rank: "Oiler", slug: "oiler",
    names: { en: "Oiler", ru: "Oiler", ua: "Oiler", pl: "Oiler", ro: "Oiler" },
    blurb: {
      en: "The Oiler lubricates and monitors engine-room machinery and supports the engineers on watch.",
      ru: "Oiler смазывает и контролирует механизмы машинного отделения и помогает вахтенным механикам.",
      ua: "Oiler змащує й контролює механізми машинного відділення та допомагає вахтовим механікам.",
      pl: "Oiler smaruje i kontroluje maszyny w maszynowni oraz wspiera mechaników na wachcie.",
      ro: "Oiler unge și monitorizează mașinile din compartimentul mașini și îi sprijină pe mecanicii de cart.",
    },
  },
  {
    rank: "Chief Cook / Cook", slug: "cook",
    names: { en: "Ship Cook", ru: "Ship Cook", ua: "Ship Cook", pl: "Ship Cook", ro: "Ship Cook" },
    blurb: {
      en: "The Ship's Cook prepares meals for the whole crew and manages provisions and galley hygiene on board.",
      ru: "Ship Cook готовит питание для всего экипажа, ведёт учёт провизии и следит за гигиеной камбуза.",
      ua: "Ship Cook готує харчування для всього екіпажу, веде облік провізії та стежить за гігієною камбуза.",
      pl: "Ship Cook przygotowuje posiłki dla całej załogi oraz zarządza prowiantem i higieną kambuza.",
      ro: "Ship Cook pregătește mesele pentru tot echipajul și gestionează proviziile și igiena bucătăriei.",
    },
  },
  {
    rank: "Messman / Steward", slug: "messman",
    names: { en: "Messman / Steward", ru: "Messman / Steward", ua: "Messman / Steward", pl: "Messman / Steward", ro: "Messman / Steward" },
    blurb: {
      en: "The Messman assists the cook and keeps the galley, mess rooms and accommodation clean and stocked.",
      ru: "Messman помогает повару и поддерживает чистоту и порядок на камбузе, в столовых и жилых помещениях.",
      ua: "Messman допомагає кухарю та підтримує чистоту й порядок на камбузі, у їдальнях і житлових приміщеннях.",
      pl: "Messman pomaga kucharzowi i utrzymuje czystość oraz zaopatrzenie kambuza, mes i pomieszczeń mieszkalnych.",
      ro: "Messman îl ajută pe bucătar și menține curățenia și aprovizionarea în bucătărie, careuri și cabine.",
    },
  },
  {
    rank: "Deck Cadet", slug: "deck-cadet",
    names: { en: "Deck Cadet", ru: "Deck Cadet", ua: "Deck Cadet", pl: "Deck Cadet", ro: "Deck Cadet" },
    blurb: {
      en: "The Deck Cadet is a trainee deck officer gaining the sea-time and skills needed to qualify as an officer.",
      ru: "Deck Cadet — стажёр палубной команды, набирает морской стаж и навыки для получения офицерского диплома.",
      ua: "Deck Cadet — стажист палубної команди, набирає морський стаж і навички для отримання офіцерського диплома.",
      pl: "Deck Cadet to przyszły oficer pokładowy zdobywający staż morski i umiejętności do uzyskania dyplomu oficerskiego.",
      ro: "Deck Cadet este un viitor ofițer de punte care acumulează stagiul de îmbarcare și competențele necesare pentru brevet.",
    },
  },
  {
    rank: "Engine Cadet", slug: "engine-cadet",
    names: { en: "Engine Cadet", ru: "Engine Cadet", ua: "Engine Cadet", pl: "Engine Cadet", ro: "Engine Cadet" },
    blurb: {
      en: "The Engine Cadet is a trainee engineer gaining the sea-time and skills needed to qualify as an engineer officer.",
      ru: "Engine Cadet — стажёр машинной команды, набирает морской стаж и навыки для получения диплома механика.",
      ua: "Engine Cadet — стажист машинної команди, набирає морський стаж і навички для отримання диплома механіка.",
      pl: "Engine Cadet to przyszły mechanik zdobywający staż morski i umiejętności do uzyskania dyplomu oficera mechanika.",
      ro: "Engine Cadet este un viitor ofițer mecanic care acumulează stagiul de îmbarcare și competențele necesare pentru brevet.",
    },
  },
];

const BY_SLUG = new Map(RANK_LANDINGS.map((r) => [r.slug, r]));
export const RANK_LANDING_SLUGS = RANK_LANDINGS.map((r) => r.slug);

export function rankLandingBySlug(slug: string): RankLanding | undefined {
  return BY_SLUG.get(slug);
}

export function rankName(r: RankLanding, lang: Lang): string {
  return r.names[lang] ?? r.names.en;
}

// The English term seafarers type whatever their language: Search Console
// shows "deck cadet вакансии", "cook вакансии", "eto vacancies" from Ukraine
// and "able seaman jobs poland", "oow jobs poland" from Poland. The local name
// alone in a <title> misses all of those.
const RANK_TERM: Record<string, string> = {
  "master": "Master", "chief-officer": "Chief Officer", "2nd-officer": "2nd Officer",
  "3rd-officer": "3rd Officer", "chief-engineer": "Chief Engineer", "2nd-engineer": "2nd Engineer",
  "3rd-engineer": "3rd Engineer", "eto": "ETO", "electrician": "Electrician", "fitter": "Fitter",
  "able-seaman": "AB", "ordinary-seaman": "OS", "bosun": "Bosun", "motorman": "Motorman",
  "oiler": "Oiler", "cook": "Cook", "messman": "Messman", "deck-cadet": "Deck Cadet",
  "engine-cadet": "Engine Cadet",
};

/** The rank name for titles. Since 13 December 2026 every language shows the
 *  English rank (the owner's rule: "a cadet is a cadet in every language"),
 *  so this only adds the search term where a name ever differs from it. */
export function rankSearchName(r: RankLanding, lang: Lang): string {
  const name = rankName(r, lang);
  const term = RANK_TERM[r.slug];
  if (lang === "en" || !term || name.toLowerCase().includes(term.toLowerCase())) return name;
  return `${name} / ${term}`;
}

/** Mirror of JobsClient's rank filter so the landing list matches the site. */
export function vacancyMatchesRank(vacancyRank: string | null, rank: string): boolean {
  if (!vacancyRank) return false;
  if (vacancyRank === rank) return true;
  if (rank === "AB (Able Seaman)" && vacancyRank.startsWith("AB ")) return true;
  if (rank === "OS (Ordinary Seaman)" && vacancyRank.startsWith("OS ")) return true;
  return false;
}

// ── Localized page copy (template woven with live data) ──────────────────────
type Copy = {
  home: string;
  jobsCrumb: string;
  metaTitle: (name: string) => string;
  metaDesc: (name: string) => string;
  h1: (name: string) => string;
  countLine: (n: number, name: string) => string;
  salaryLine: (min: string, max: string, cur: string) => string;
  vesselLine: (vessels: string) => string;
  requirements: string;
  relatedHeading: string;
  allJobs: string;
  noneYet: (name: string) => string;
};

export const RANK_COPY: Record<Lang, Copy> = {
  en: {
    home: "Home",
    jobsCrumb: "Vacancies",
    metaTitle: (n) => `${n} jobs at sea — maritime vacancies | SeaJobs.pro`,
    metaDesc: (n) => `Current ${n} vacancies from verified crewing agencies. Salary, vessel type and joining date for every posting. Apply free on SeaJobs.pro.`,
    h1: (n) => `${n} jobs`,
    countLine: (num, n) => num > 0
      ? `There ${num === 1 ? "is" : "are"} currently ${num} open ${n} ${num === 1 ? "vacancy" : "vacancies"} on SeaJobs.pro from verified crewing agencies.`
      : `New ${n} vacancies from verified crewing agencies are added to SeaJobs.pro regularly — check back soon or set a job alert.`,
    salaryLine: (min, max, cur) => `Salaries currently range from ${min} to ${max} ${cur} per month.`,
    vesselLine: (v) => `Most positions are on ${v}.`,
    requirements: "Applicants usually need valid STCW certificates, a seafarer's medical and relevant sea-time in rank. You can apply directly through SeaJobs.pro — your CV goes straight to the crewing manager.",
    relatedHeading: "Other ranks",
    allJobs: "All maritime vacancies",
    noneYet: (n) => `No open ${n} vacancies right now`,
  },
  ru: {
    home: "Главная",
    jobsCrumb: "Вакансии",
    metaTitle: (n) => `${n} — вакансии для моряков | SeaJobs.pro`,
    metaDesc: (n) => `${n}: актуальные вакансии от проверенных крюинговых агентств. Зарплата, тип судна и дата посадки в каждой вакансии. Отклик бесплатно на SeaJobs.pro.`,
    h1: (n) => `${n} — вакансии`,
    countLine: (num, n) => num > 0
      ? `${n}: сейчас на SeaJobs.pro ${slavic(num, "открыта", "открыто", "открыто")} ${num} ${slavic(num, "вакансия", "вакансии", "вакансий")} от проверенных крюинговых агентств.`
      : `${n}: новые вакансии от проверенных крюингов появляются на SeaJobs.pro регулярно — загляните позже или включите оповещения.`,
    salaryLine: (min, max, cur) => `Зарплата сейчас — от ${min} до ${max} ${cur} в месяц.`,
    vesselLine: (v) => `Чаще всего вакансии на ${v}.`,
    requirements: "Обычно требуются действующие сертификаты STCW, судовая медкомиссия и опыт работы в должности. Откликнуться можно прямо на SeaJobs.pro — ваша анкета уходит напрямую крюинг-менеджеру.",
    relatedHeading: "Другие должности",
    allJobs: "Все вакансии",
    noneYet: (n) => `${n}: сейчас открытых вакансий нет`,
  },
  ua: {
    home: "Головна",
    jobsCrumb: "Вакансії",
    metaTitle: (n) => `${n} — вакансії для моряків | SeaJobs.pro`,
    metaDesc: (n) => `${n}: актуальні вакансії від перевірених крюїнгових агентств. Зарплата, тип судна й дата посадки в кожній вакансії. Відгук безкоштовно на SeaJobs.pro.`,
    h1: (n) => `${n} — вакансії`,
    countLine: (num, n) => num > 0
      ? `${n}: зараз на SeaJobs.pro ${slavic(num, "відкрита", "відкрито", "відкрито")} ${num} ${slavic(num, "вакансія", "вакансії", "вакансій")} від перевірених крюїнгових агентств.`
      : `${n}: нові вакансії від перевірених крюїнгів з'являються на SeaJobs.pro регулярно — завітайте пізніше або увімкніть сповіщення.`,
    salaryLine: (min, max, cur) => `Зарплата зараз — від ${min} до ${max} ${cur} на місяць.`,
    vesselLine: (v) => `Найчастіше вакансії на ${v}.`,
    requirements: "Зазвичай потрібні чинні сертифікати STCW, суднова медкомісія та досвід роботи на посаді. Відгукнутися можна прямо на SeaJobs.pro — ваша анкета йде напряму крюїнг-менеджеру.",
    relatedHeading: "Інші посади",
    allJobs: "Усі вакансії",
    noneYet: (n) => `${n}: зараз відкритих вакансій немає`,
  },
  pl: {
    home: "Strona główna",
    jobsCrumb: "Oferty pracy",
    metaTitle: (n) => `${n} — praca na statku, oferty | SeaJobs.pro`,
    metaDesc: (n) => `${n}: aktualne oferty pracy od zweryfikowanych agencji crewingowych. Wynagrodzenie, typ statku i data zaokrętowania w każdej ofercie. Aplikuj za darmo na SeaJobs.pro.`,
    h1: (n) => `${n} — oferty pracy`,
    countLine: (num, n) => num > 0
      ? `${n}: obecnie na SeaJobs.pro ${num === 1 ? "jest 1 oferta" : `${slavic(num, "jest", "są", "jest")} ${num} ${slavic(num, "ofert", "oferty", "ofert")}`} pracy od zweryfikowanych agencji crewingowych.`
      : `${n}: nowe oferty pracy od zweryfikowanych agencji pojawiają się na SeaJobs.pro regularnie — zajrzyj później lub ustaw powiadomienia.`,
    salaryLine: (min, max, cur) => `Wynagrodzenie obecnie wynosi od ${min} do ${max} ${cur} miesięcznie.`,
    vesselLine: (v) => `Najwięcej ofert dotyczy jednostek typu ${v}.`,
    requirements: "Zwykle wymagane są ważne certyfikaty STCW, marynarskie badania lekarskie i doświadczenie na stanowisku. Możesz aplikować bezpośrednio przez SeaJobs.pro — Twoje CV trafia prosto do menedżera crewingu.",
    relatedHeading: "Inne stanowiska",
    allJobs: "Wszystkie oferty pracy",
    noneYet: (n) => `${n}: obecnie brak ofert pracy`,
  },
  ro: {
    home: "Acasă",
    jobsCrumb: "Posturi",
    metaTitle: (n) => `${n} — joburi pe navă, posturi maritime | SeaJobs.pro`,
    metaDesc: (n) => `Posturi ${n} actuale de la agenții de crewing verificate. Salariu, tipul navei și data îmbarcării pentru fiecare anunț. Aplică gratuit pe SeaJobs.pro.`,
    h1: (n) => `Joburi ${n}`,
    countLine: (num, n) => num > 0
      ? `În prezent, pe SeaJobs.pro sunt ${num} posturi ${n} deschise de la agenții de crewing verificate.`
      : `Posturi ${n} noi de la agenții verificate apar regulat pe SeaJobs.pro — revino mai târziu sau setează o alertă.`,
    salaryLine: (min, max, cur) => `Salariile variază în prezent între ${min} și ${max} ${cur} pe lună.`,
    vesselLine: (v) => `Majoritatea posturilor sunt pe ${v}.`,
    requirements: "De obicei sunt necesare certificate STCW valabile, aviz medical maritim și experiență în funcție. Poți aplica direct prin SeaJobs.pro — CV-ul tău ajunge direct la managerul de crewing.",
    relatedHeading: "Alte funcții",
    allJobs: "Toate posturile maritime",
    noneYet: (n) => `Momentan nu există posturi ${n} deschise`,
  },
};
