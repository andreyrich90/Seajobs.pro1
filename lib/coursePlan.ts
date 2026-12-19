import type { Lang } from "@/lib/langs";
import type { L5 } from "@/lib/course";

// The maritime English course's plan, split by track (the owner's wish, 14
// December 2026): lessons for everyone (joining, the crewing call, numbers,
// safety), deck and engine — each for ratings, officers or both — tankers and
// offshore (18 December 2026), and the galley. A lesson row carries track + audience (course_lessons); the plan
// lists every lesson by slug, live or still to be written, so /english-courses-for-seafarers
// shows the whole course with "in preparation" where a slug has no live row.

export type Track = "common" | "deck" | "engine" | "tanker" | "offshore" | "galley";
export type Audience = "all" | "ratings" | "officers";

export const TRACKS: { key: Track; label: L5; desc: L5 }[] = [
  { key: "common", label: { en: "For everyone", ru: "Для всех", ua: "Для всіх", pl: "Dla wszystkich", ro: "Pentru toți" },
    desc: { en: "Joining, the crewing interview, numbers, safety on board", ru: "Посадка, собеседование с крюингом, числа, безопасность на борту", ua: "Посадка, співбесіда з крюїнгом, числа, безпека на борту", pl: "Zaokrętowanie, rozmowa z crewingiem, liczby, bezpieczeństwo", ro: "Îmbarcare, interviul cu crewingul, numere, siguranța la bord" } },
  { key: "deck", label: { en: "Deck", ru: "Палуба", ua: "Палуба", pl: "Pokład", ro: "Punte" },
    desc: { en: "From the helm and mooring to the bridge watch", ru: "От руля и швартовки до ходовой вахты", ua: "Від стерна й швартування до ходової вахти", pl: "Od steru i cumowania po wachtę na mostku", ro: "De la cârmă și legare la cartul de navigație" } },
  { key: "engine", label: { en: "Engine", ru: "Машина", ua: "Машина", pl: "Maszynownia", ro: "Mașini" },
    desc: { en: "From rounds and tools to watch handovers and breakdowns", ru: "От обходов и инструмента до сдачи вахты и неисправностей", ua: "Від обходів та інструменту до здачі вахти й несправностей", pl: "Od obchodów i narzędzi po przekazanie wachty i awarie", ro: "De la ronduri și scule la predarea cartului și avarii" } },
  { key: "tanker", label: { en: "Tankers", ru: "Танкеры", ua: "Танкери", pl: "Tankowce", ro: "Tancuri petroliere" },
    desc: { en: "The cargo watch: the checklist, ullages, inert gas, the emergency stop", ru: "Грузовая вахта: чек-лист, улляжи, инертный газ, аварийная остановка", ua: "Вантажна вахта: чек-лист, улляжі, інертний газ, аварійна зупинка", pl: "Wachta ładunkowa: lista kontrolna, ullage, gaz obojętny, zatrzymanie awaryjne", ro: "Cartul de marfă: lista de verificare, ulajele, gazul inert, oprirea de urgență" } },
  { key: "offshore", label: { en: "Offshore", ru: "Офшор", ua: "Офшор", pl: "Offshore", ro: "Offshore" },
    desc: { en: "Supply vessels and installations: the 500-metre zone, DP, crane work", ru: "Суда снабжения и установки: зона 500 метров, DP, работа с краном", ua: "Судна постачання та установки: зона 500 метрів, DP, робота з краном", pl: "Statki zaopatrzeniowe i instalacje: strefa 500 m, DP, praca z dźwigiem", ro: "Nave de aprovizionare și instalații: zona de 500 m, DP, lucrul cu macaraua" } },
  { key: "galley", label: { en: "Galley", ru: "Камбуз", ua: "Камбуз", pl: "Kambuz", ro: "Bucătărie" },
    desc: { en: "For Cook and Messman", ru: "Для Cook и Messman", ua: "Для Cook і Messman", pl: "Dla Cooka i Messmana", ro: "Pentru Cook și Messman" } },
];

const AUD: Record<Audience, L5> = {
  all: { en: "Ratings and officers", ru: "Рядовые и офицеры", ua: "Рядові й офіцери", pl: "Szeregowi i oficerowie", ro: "Personal nebrevetat și ofițeri" },
  ratings: { en: "Ratings", ru: "Рядовые", ua: "Рядові", pl: "Szeregowi", ro: "Personal nebrevetat" },
  officers: { en: "Officers", ru: "Офицеры", ua: "Офіцери", pl: "Oficerowie", ro: "Ofițeri" },
};
/** The ranks a group is for, in English in every language (the owner's rule). */
const RANKS: Partial<Record<`${Track}:${Audience}`, string>> = {
  "deck:ratings": "OS, AB, Bosun",
  "deck:officers": "OOW, Chief Officer, Master",
  "engine:ratings": "Wiper, Motorman, Fitter",
  "engine:officers": "Engineers, ETO",
  "galley:all": "Cook, Messman",
};

const pick = (v: L5, lang: Lang) => v[lang as keyof L5] ?? v.en;
export const trackLabel = (t: string, lang: Lang) => pick((TRACKS.find((x) => x.key === t) ?? TRACKS[0]).label, lang);
export const audienceLabel = (a: string, lang: Lang) => pick(AUD[(a in AUD ? a : "all") as Audience], lang);
export const groupRanks = (t: string, a: string) => RANKS[`${t}:${a}` as `${Track}:${Audience}`] ?? null;

/** "Палуба · Рядовые и офицеры", or just "Для всех" for the common track. */
export function trackLine(track: string, audience: string, lang: Lang): string {
  if (track === "common") return trackLabel("common", lang);
  if (track === "galley") return `${trackLabel(track, lang)} · ${groupRanks(track, "all")}`;
  if (track === "tanker" || track === "offshore") return trackLabel(track, lang);
  return `${trackLabel(track, lang)} · ${audienceLabel(audience, lang)}`;
}

type PlanItem = { slug: string; title: L5 };
export type PlanGroup = { track: Track; audience: Audience; lessons: PlanItem[] };

export const COURSE_PLAN: PlanGroup[] = [
  { track: "common", audience: "all", lessons: [
    { slug: "trial-lesson", title: { en: "Trial lesson: maritime English in 10 minutes" } },
    { slug: "joining-the-ship", title: { en: "Joining the ship: your first hour on board" } },
    { slug: "crewing-interview", title: { en: "The crewing interview" } },
    { slug: "numbers-by-ear", title: { en: "Numbers by ear" } },
    { slug: "safety-familiarization", title: { en: "Alarms and muster: the safety familiarization", ru: "Тревоги и сбор: ознакомление по безопасности", ua: "Тривоги та збір: ознайомлення з безпеки", pl: "Alarmy i zbiórka: szkolenie zapoznawcze", ro: "Alarme și adunare: instructajul de siguranță" } },
    { slug: "drills", title: { en: "Fire, abandon ship and man overboard drills", ru: "Учения: пожар, оставление судна, человек за бортом", ua: "Навчання: пожежа, залишення судна, людина за бортом", pl: "Ćwiczenia: pożar, opuszczenie statku, człowiek za burtą", ro: "Exerciții: incendiu, abandonarea navei, om la apă" } },
    { slug: "permits-ppe", title: { en: "PPE and work permits: hot work, enclosed spaces, working aloft", ru: "СИЗ и допуски: огневые работы, закрытые помещения, работа на высоте", ua: "ЗІЗ і допуски: вогневі роботи, закриті приміщення, робота на висоті", pl: "ŚOI i zezwolenia: prace gorące, przestrzenie zamknięte, praca na wysokości", ro: "EIP și permise: lucru la cald, spații închise, lucru la înălțime" } },
    { slug: "medical-emergency", title: { en: "Injuries and medical help by radio", ru: "Травмы и медицинская помощь по радио", ua: "Травми та медична допомога по радіо", pl: "Urazy i pomoc medyczna przez radio", ro: "Răniri și asistență medicală prin radio" } },
    { slug: "life-on-board", title: { en: "Life on board: cabin, mess, shore leave and complaints", ru: "Жизнь на борту: каюта, столовая, увольнение на берег, жалобы", ua: "Життя на борту: каюта, їдальня, звільнення на берег, скарги", pl: "Życie na statku: kabina, mesa, przepustka na ląd, skargi", ro: "Viața la bord: cabina, sala de mese, permisia la țărm, reclamații" } },
    { slug: "psc-inspection", title: { en: "Port State Control: answering an inspector", ru: "Port State Control: как отвечать инспектору", ua: "Port State Control: як відповідати інспектору", pl: "Port State Control: jak odpowiadać inspektorowi", ro: "Port State Control: cum răspundeți inspectorului" } },
  ] },
  { track: "deck", audience: "all", lessons: [
    { slug: "pilot-on-board", title: { en: "The pilot on board: helm and engine orders" } },
  ] },
  { track: "deck", audience: "ratings", lessons: [
    { slug: "mooring-stations", title: { en: "Mooring stations: lines, winches and snap-back", ru: "Швартовка: концы, лебёдки и отдача троса", ua: "Швартування: кінці, лебідки та віддача троса", pl: "Cumowanie: liny, windy i odbicie liny", ro: "Manevra de legare: parâme, vinciuri și reculul parâmei" } },
    { slug: "gangway-watch", title: { en: "Gangway watch and ship security (ISPS)", ru: "Вахта у трапа и охрана судна (ISPS)", ua: "Вахта біля трапа та охорона судна (ISPS)", pl: "Wachta przy trapie i ochrona statku (ISPS)", ro: "Cartul la pasarelă și securitatea navei (ISPS)" } },
    { slug: "deck-maintenance", title: { en: "Deck maintenance: tools, chipping and painting", ru: "Палубные работы: инструмент, обивка ржавчины, покраска", ua: "Палубні роботи: інструмент, обивання іржі, фарбування", pl: "Prace pokładowe: narzędzia, skuwanie i malowanie", ro: "Întreținerea punții: scule, ciocănire și vopsire" } },
    { slug: "cargo-hatches", title: { en: "Hatch covers, lashing and cargo checks", ru: "Крышки трюмов, крепление груза и проверки", ua: "Кришки трюмів, кріплення вантажу й перевірки", pl: "Pokrywy luków, mocowanie ładunku i kontrole", ro: "Capace de magazie, amarare și verificarea mărfii" } },
  ] },
  { track: "deck", audience: "officers", lessons: [
    { slug: "vhf-reporting", title: { en: "VHF reporting: VTS, port control and other ships", ru: "Связь по УКВ: VTS, портовый контроль и другие суда", ua: "Зв'язок по УКХ: VTS, портовий контроль та інші судна", pl: "Łączność UKF: VTS, kapitanat i inne statki", ro: "Comunicații VHF: VTS, căpitănia și alte nave" } },
    { slug: "bridge-handover", title: { en: "Bridge watch handover", ru: "Сдача и приём ходовой вахты", ua: "Здача й приймання ходової вахти", pl: "Przekazanie wachty nawigacyjnej", ro: "Predarea cartului de navigație" } },
    { slug: "colreg-vhf", title: { en: "Collision avoidance on VHF: overtaking and crossing", ru: "Расхождение по УКВ: обгон и пересечение курсов", ua: "Розходження по УКХ: обгін і перетин курсів", pl: "Unikanie kolizji przez UKF: wyprzedzanie i przecinanie kursów", ro: "Evitarea coliziunii pe VHF: depășire și traversare" } },
    { slug: "cargo-terminal", title: { en: "Cargo operations with the terminal", ru: "Грузовые операции с терминалом", ua: "Вантажні операції з терміналом", pl: "Operacje ładunkowe z terminalem", ro: "Operațiuni de marfă cu terminalul" } },
    { slug: "weather-warnings", title: { en: "Weather reports and navigational warnings", ru: "Прогнозы погоды и навигационные предупреждения", ua: "Прогнози погоди та навігаційні попередження", pl: "Prognozy pogody i ostrzeżenia nawigacyjne", ro: "Prognoze meteo și avertismente de navigație" } },
  ] },
  { track: "engine", audience: "ratings", lessons: [
    { slug: "engine-rounds", title: { en: "Engine room rounds: reporting what you see", ru: "Обход машинного отделения: как доложить, что видишь", ua: "Обхід машинного відділення: як доповісти, що бачиш", pl: "Obchód maszynowni: jak zameldować, co widzisz", ro: "Rondul în compartimentul mașini: cum raportezi ce vezi" } },
    { slug: "workshop-tools", title: { en: "Tools and spare parts in the workshop", ru: "Инструмент и запчасти в мастерской", ua: "Інструмент і запчастини в майстерні", pl: "Narzędzia i części zamienne w warsztacie", ro: "Scule și piese de schimb în atelier" } },
    { slug: "bunkering", title: { en: "Bunkering: soundings and talking to the barge", ru: "Бункеровка: замеры и связь с баржей", ua: "Бункерування: заміри та зв'язок з баржею", pl: "Bunkrowanie: sondowania i łączność z barką", ro: "Bunkerare: sondaje și comunicarea cu barja" } },
    { slug: "hot-work", title: { en: "Welding and hot work permits", ru: "Сварка и допуск на огневые работы", ua: "Зварювання й допуск на вогневі роботи", pl: "Spawanie i zezwolenie na prace gorące", ro: "Sudura și permisul de lucru la cald" } },
  ] },
  { track: "engine", audience: "officers", lessons: [
    { slug: "er-handover", title: { en: "Engine room watch handover", ru: "Сдача и приём вахты в машине", ua: "Здача й приймання вахти в машині", pl: "Przekazanie wachty w maszynowni", ro: "Predarea cartului în compartimentul mașini" } },
    { slug: "breakdown-report", title: { en: "Reporting a breakdown to the Chief Engineer and the bridge", ru: "Доклад о неисправности Chief Engineer и на мостик", ua: "Доповідь про несправність Chief Engineer і на місток", pl: "Meldunek o awarii do Chief Engineera i na mostek", ro: "Raportarea unei avarii către Chief Engineer și pe punte" } },
    { slug: "maintenance-spares", title: { en: "Planned maintenance and ordering spares", ru: "Плановое обслуживание и заказ запчастей", ua: "Планове обслуговування й замовлення запчастин", pl: "Planowa konserwacja i zamawianie części", ro: "Întreținere planificată și comanda de piese" } },
    { slug: "blackout", title: { en: "Blackout and the emergency generator", ru: "Блэкаут и аварийный генератор", ua: "Блекаут і аварійний генератор", pl: "Blackout i generator awaryjny", ro: "Blackout și generatorul de avarie" } },
  ] },
  { track: "tanker", audience: "all", lessons: [
    { slug: "tanker-cargo-watch", title: { en: "Tanker cargo watch: the checklist, ullages and the emergency stop", ru: "Грузовая вахта на танкере: чек-лист, улляжи и аварийная остановка", ua: "Вантажна вахта на танкері: чек-лист, улляжі й аварійна зупинка", pl: "Wachta ładunkowa na tankowcu: lista kontrolna, ullage i zatrzymanie awaryjne", ro: "Cartul de marfă pe tanc: lista de verificare, ulajele și oprirea de urgență" } },
  ] },
  { track: "offshore", audience: "all", lessons: [
    { slug: "offshore-500m-zone", title: { en: "Offshore: the 500-metre zone, DP and crane work", ru: "Офшор: зона 500 метров, DP и работа с краном", ua: "Офшор: зона 500 метрів, DP і робота з краном", pl: "Offshore: strefa 500 metrów, DP i praca z dźwigiem", ro: "Offshore: zona de 500 de metri, DP și lucrul cu macaraua" } },
  ] },
  { track: "galley", audience: "all", lessons: [
    { slug: "galley-provisions", title: { en: "Provisions and stores: ordering and checking", ru: "Провизия и запасы: заказ и приёмка", ua: "Провізія та запаси: замовлення й приймання", pl: "Prowiant i zapasy: zamawianie i odbiór", ro: "Provizii: comandă și recepție" } },
    { slug: "galley-hygiene", title: { en: "Galley hygiene and the inspector's questions", ru: "Гигиена на камбузе и вопросы инспектора", ua: "Гігієна на камбузі та питання інспектора", pl: "Higiena w kambuzie i pytania inspektora", ro: "Igiena în bucătărie și întrebările inspectorului" } },
    { slug: "galley-menu-diets", title: { en: "Menu for a mixed crew: diets, religion and allergies", ru: "Меню для смешанного экипажа: диеты, вера и аллергии", ua: "Меню для змішаного екіпажу: дієти, віра й алергії", pl: "Jadłospis dla mieszanej załogi: diety, religia i alergie", ro: "Meniul pentru un echipaj mixt: regimuri, religie și alergii" } },
  ] },
];

export const planTitle = (v: L5, lang: Lang) => pick(v, lang);
