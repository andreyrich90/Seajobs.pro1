"use client";

import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useLang } from "@/components/LangProvider";
import type { Lang } from "@/lib/langs";

const TRANSLATIONS = {
  ro: {
    title: "Termeni și condiții",
    updated: "Ultima actualizare: 8 decembrie 2026",
    sections: [
      {
        title: "1. Acceptarea termenilor",
        body: "Prin accesarea sau utilizarea SeaJobs.pro, sunteți de acord să respectați acești Termeni și condiții. Dacă nu sunteți de acord cu acești termeni, vă rugăm să nu utilizați platforma. Acești termeni se aplică tuturor vizitatorilor, marinarilor și companiilor care utilizează platforma.",
      },
      {
        title: "2. Obiectul contractului",
        body: "Obiectul acestui contract este accesul la o resursă informativă și la instrumentele ei digitale, pe care utilizatorul le folosește singur (căutarea posturilor, profilul și generatorul de CV, contactele agențiilor, aplicarea prin portal, mesajele, alertele). În consecință:\n• informațiile despre posturi au caracter de referință;\n• utilizatorul decide singur dacă, când și cărui potențial angajator se adresează;\n• SeaJobs.pro nu face selecție de personal, nu caută individual un loc de muncă pentru un utilizator și nu trimite CV-urile utilizatorilor angajatorilor: un CV ajunge la o companie doar atunci când utilizatorul însuși îl trimite, cu instrumentele site-ului sau de pe e-mailul propriu, pentru un post ales de el;\n• SeaJobs.pro nu reprezintă interesele utilizatorilor în relațiile cu angajatorii;\n• SeaJobs.pro nu participă la încheierea contractelor de muncă;\n• plata nu depinde de angajarea utilizatorului și nu este o remunerație pentru angajare.",
      },
      {
        title: "3. Ce este SeaJobs.pro",
        body: "SeaJobs.pro este un serviciu informativ online despre piața muncii din domeniul maritim. Publicăm posturi vacante plasate de companii sau colectate din surse publice (de exemplu, canalele și site-urile publice ale agențiilor de crewing) și oferim instrumente: profil și generator de CV, căutare de posturi, contactele agențiilor, aplicare prin portal, mesaje și alerte de posturi. SeaJobs.pro nu este agenție de ocupare a forței de muncă, serviciu de recrutare și plasare a navigatorilor, agenție de crewing sau angajator. Nu selectăm și nu plasăm navigatori, nu negociem în numele nimănui și nu suntem parte la niciun contract de muncă sau contract de angajare încheiat între un navigator și o companie.",
      },
      {
        title: "4. Nu garantăm angajarea",
        body: "Nu garantăm angajarea, un contract, un interviu, un răspuns din partea unei companii sau anumite condiții de muncă (salariu, navă, data îmbarcării, durata contractului). Decizia de angajare și condițiile ei aparțin exclusiv companiei sau armatorului. Utilizarea platformei, inclusiv a serviciilor plătite, nu creează pentru SeaJobs.pro nicio obligație de a vă găsi un loc de muncă sau de a găsi echipaj pentru o companie.",
      },
      {
        title: "5. Posturi vacante și informații despre companii",
        body: "Posturile, salariile și datele companiilor provin de la companii sau din surse publice și sunt afișate așa cum au fost primite. Nu verificăm fiecare post și nu putem garanta că este exact, complet, încă disponibil sau legal. Înainte de a semna ceva, verificați singur compania și condițiile. Marcajul „Partener SeaJobs” înseamnă că, la momentul verificării, am văzut licența sau documentele de înregistrare ale companiei; nu este o garanție a conduitei ei sau a vreunui post al ei.",
      },
      {
        title: "6. Servicii plătite",
        body: "SeaJobs.pro vinde servicii informative și tehnice: un abonament care deschide aplicarea prin portal, contactele agențiilor și fișierele CV. Plata este pentru accesul la aceste instrumente și pentru lucrul cu documentele. Nu este o taxă pentru angajare sau plasare și nu garantează un contract. Ce include fiecare serviciu plătit și prețul lui sunt afișate pe pagina lui înainte de plată. Plata se face prin monobank (JSC Universal Bank), cu cardul, Apple Pay sau Google Pay, în euro, dolari americani sau grivne; abonamentul este o plată unică, fără reînnoire automată. SeaJobs.pro nu cere niciodată navigatorilor bani pentru un loc de muncă, un contract, un loc la bord, vizita medicală, certificate sau vize. Dacă cineva vă cere bani pentru un loc de muncă, este o fraudă: întrerupeți orice contact și scrieți-ne la partners@seajobs.pro.",
      },
      {
        title: "7. Conturile utilizatorilor",
        body: "Sunteți responsabil pentru păstrarea confidențialității datelor de acces ale contului dumneavoastră. Sunteți de acord să furnizați informații corecte, actuale și complete la înregistrare și să vă mențineți profilul actualizat. SeaJobs.pro își rezervă dreptul de a suspenda sau închide conturile care încalcă acești termeni.",
      },
      {
        title: "8. Profilurile marinarilor",
        body: "Când vă creați un profil de marinar, anumite informații pot fi vizibile companiilor de crewing înregistrate. Dumneavoastră controlați ce informații includeți în profil. SeaJobs.pro nu este responsabil pentru modul în care companiile utilizează informațiile afișate în profilul dumneavoastră public.",
      },
      {
        title: "9. Conturile companiilor",
        body: "Companiile trebuie să furnizeze informații corecte despre activitatea lor. Publicarea de anunțuri de angajare frauduloase sau colectarea de date personale în alte scopuri decât recrutarea legitimă este strict interzisă și poate duce la închiderea definitivă a contului. Fiecare companie răspunde singură de posturile sale, de deținerea licențelor necesare activității sale și de respectarea MLC 2006 și a legislației locale, inclusiv a regulii că navigatorilor nu li se percep taxe pentru recrutare.",
      },
      {
        title: "10. Proprietate intelectuală",
        body: "Întregul conținut de pe SeaJobs.pro, inclusiv logo-urile, designul și textele, este proprietatea SeaJobs.pro și este protejat de legislația aplicabilă privind proprietatea intelectuală. Nu puteți reproduce sau distribui niciun conținut fără permisiunea scrisă prealabilă.",
      },
      {
        title: "11. Limitarea răspunderii",
        body: "Platforma este oferită „ca atare” și „în măsura disponibilității”. În limitele permise de lege, SeaJobs.pro nu răspunde pentru: deciziile și acțiunile companiilor, armatorilor și altor utilizatori; exactitatea posturilor și a informațiilor furnizate de terți; rezultatul oricărei aplicări; înțelegerile, plățile și litigiile dintre utilizatori și companii, inclusiv fraudele comise de terți; întreruperile serviciului. Nimic din acești termeni nu limitează răspunderea care nu poate fi limitată conform legii aplicabile.",
      },
      {
        title: "12. Modificarea termenilor",
        body: "Ne rezervăm dreptul de a modifica acești Termeni și condiții în orice moment. Modificările intră în vigoare imediat după publicare. Continuarea utilizării platformei după modificări constituie acceptarea termenilor actualizați.",
      },
      {
        title: "13. Date personale",
        body: "Datele personale sunt prelucrate conform Politicii noastre de confidențialitate. Operatorul este proprietarul site-ului SeaJobs.pro, persoană fizică; contact: partners@seajobs.pro. La înregistrare îți confirmi consimțământul pentru prelucrarea datelor, iar marinarul este de acord și ca agențiile de crewing să-i vadă profilul și CV-ul. O companie care primește date ale marinarilor prin SeaJobs.pro — profiluri, CV-uri, contacte — răspunde de ele: le poate folosi doar pentru recrutarea echipajului, nu le poate transmite terților sau adăuga în liste de e-mail și trebuie să le șteargă când nu mai sunt necesare pentru recrutare. Încălcarea este motiv de închidere a contului.",
      },
    ],
  },
  en: {
    title: "Terms of Service",
    updated: "Last updated: 8 December 2026",
    sections: [
      {
        title: "1. Acceptance of Terms",
        body: "By accessing or using SeaJobs.pro, you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use the platform. These terms apply to all visitors, seafarers, and company users of the platform.",
      },
      {
        title: "2. Subject of the agreement",
        body: "The subject of this agreement is access to an information resource and to its self-service digital tools (vacancy search, the profile and CV builder, agencies' contacts, applying through the portal, messages, job alerts). Accordingly:\n• vacancy information is for reference only;\n• the user decides independently whether, when and to which potential employers to turn;\n• SeaJobs.pro does not recruit or select staff, does not search for work for an individual user and does not send users' CVs to employers: a CV reaches a company only when the user sends it themselves, with the site's tools or from their own mailbox, to a vacancy they have chosen;\n• SeaJobs.pro does not represent users in their relations with employers;\n• SeaJobs.pro takes no part in concluding employment contracts;\n• payment does not depend on whether the user is employed and is not a reward for employment.",
      },
      {
        title: "3. What SeaJobs.pro is",
        body: "SeaJobs.pro is an online information service about the maritime job market. We publish vacancies posted by companies or collected from public sources (for example, crewing agencies' public channels and websites) and provide tools: a profile and CV builder, vacancy search, agencies' contacts, applying through the portal, messages and job alerts. SeaJobs.pro is not an employment agency, a recruitment and placement service, a crewing agency or an employer. We do not select or place seafarers, do not negotiate on anyone's behalf and are not a party to any employment contract or seafarer employment agreement between a seafarer and a company.",
      },
      {
        title: "4. No guarantee of employment",
        body: "We do not guarantee employment, a contract, an interview, a reply from a company or any particular terms of work (salary, vessel, joining date, contract length). Whether to hire, and on what terms, is decided only by the company or the shipowner. Using the platform, including its paid services, creates no obligation for SeaJobs.pro to find you a job or to find crew for a company.",
      },
      {
        title: "5. Vacancies and company information",
        body: "Vacancies, salaries and company details come from the companies themselves or from public sources and are shown as received. We do not check every vacancy and cannot guarantee that it is accurate, complete, still open or lawful. Before you sign anything, check the company and the terms yourself. The “SeaJobs Partner” mark means that at the time of the check we saw the company's licence or registration documents; it is not a guarantee of the company's conduct or of any of its vacancies.",
      },
      {
        title: "6. Paid services",
        body: "SeaJobs.pro sells information and technical services: a subscription that opens applying through the portal, agencies' contacts and CV files. The payment is for access to these tools and for document work. It is not a fee for employment or placement, and it does not guarantee a contract. What each paid service includes, and its price, are shown on its page before payment. Payment is made through monobank (JSC Universal Bank) — by card, Apple Pay or Google Pay, in euro, US dollars or hryvnias; a subscription is a single payment with no auto-renewal. SeaJobs.pro never charges seafarers for a job, a contract, a place on board, a medical, certificates or visas. If anyone asks you to pay for a job, it is fraud: stop all contact and tell us at partners@seajobs.pro.",
      },
      {
        title: "7. User Accounts",
        body: "You are responsible for maintaining the confidentiality of your account credentials. You agree to provide accurate, current, and complete information during registration and to keep your profile updated. SeaJobs.pro reserves the right to suspend or terminate accounts that violate these terms.",
      },
      {
        title: "8. Seafarer Profiles",
        body: "When you create a seafarer profile, certain information may be visible to registered crewing companies. You control what information you include in your profile. SeaJobs.pro is not responsible for how companies use information displayed on your public profile.",
      },
      {
        title: "9. Company Accounts",
        body: "Companies must provide accurate information about their business. Posting fraudulent job listings or collecting personal data for purposes other than legitimate recruitment is strictly prohibited and may result in permanent account termination. Each company is solely responsible for its vacancies, for holding the licences its activity requires and for complying with the MLC 2006 and local law, including the rule that seafarers are not charged for recruitment.",
      },
      {
        title: "10. Intellectual Property",
        body: "All content on SeaJobs.pro, including logos, designs, and text, is the property of SeaJobs.pro and protected by applicable intellectual property laws. You may not reproduce or distribute any content without prior written permission.",
      },
      {
        title: "11. Limitation of liability",
        body: "The platform is provided “as is” and “as available”. To the extent permitted by law, SeaJobs.pro is not liable for: the decisions and actions of companies, shipowners and other users; the accuracy of vacancies and information provided by third parties; the outcome of any application; any arrangements, payments or disputes between users and companies, including fraud committed by third parties; or interruptions of the service. Nothing in these terms limits liability that cannot be limited under applicable law.",
      },
      {
        title: "12. Changes to Terms",
        body: "We reserve the right to modify these Terms of Service at any time. Changes will be effective immediately upon posting. Continued use of the platform after changes constitutes acceptance of the updated terms.",
      },
      {
        title: "13. Personal Data",
        body: "Personal data is processed under our Privacy Policy. The controller is the owner of the website SeaJobs.pro, a private individual; contact: partners@seajobs.pro. On registration you confirm your consent to the processing of your data, and a seafarer also agrees that crewing companies see their profile and CV. A company that receives seafarers' data through SeaJobs.pro — profiles, CVs, contacts — becomes responsible for it: it may use the data only to recruit crew, must not pass it to third parties or add it to mailing lists, and must delete it when it is no longer needed for recruitment. A breach is grounds for closing the account.",
      },
    ],
  },
  ua: {
    title: "Умови використання",
    updated: "Оновлено: 8 грудня 2026",
    sections: [
      {
        title: "1. Прийняття умов",
        body: "Користуючись платформою SeaJobs.pro, ви погоджуєтесь з цими Умовами використання. Якщо ви не згодні з цими умовами, будь ласка, не використовуйте платформу. Ці умови застосовуються до всіх відвідувачів, моряків і компаній-користувачів платформи.",
      },
      {
        title: "2. Предмет договору",
        body: "Предметом цього договору є надання доступу до інформаційного ресурсу та його цифрових інструментів, якими користувач користується самостійно (пошук вакансій, профіль і конструктор CV, контакти агенцій, відгук через портал, повідомлення, сповіщення). Відповідно:\n• інформація про вакансії має довідковий характер;\n• користувач самостійно вирішує, чи, коли й до яких потенційних роботодавців звертатися;\n• виконавець не здійснює підбір персоналу, індивідуальний пошук роботи і не надсилає резюме користувачів роботодавцям: резюме потрапляє до компанії лише тоді, коли користувач сам надсилає його інструментами сайту або зі своєї пошти на обрану ним вакансію;\n• виконавець не представляє інтереси користувачів у відносинах із роботодавцями;\n• виконавець не бере участі в укладенні трудових контрактів;\n• оплата не залежить від факту працевлаштування користувача і не є винагородою за працевлаштування.",
      },
      {
        title: "3. Що таке SeaJobs.pro",
        body: "SeaJobs.pro — інформаційний онлайн-сервіс про ринок праці в морській галузі. Ми публікуємо вакансії, які розміщують компанії або які зібрані з відкритих джерел (наприклад, публічних каналів і сайтів крюїнгових агенцій), і надаємо інструменти: профіль і конструктор CV, пошук вакансій, контакти агенцій, відгук через портал, повідомлення та сповіщення про вакансії. SeaJobs.pro не є кадровим агентством, службою найму та працевлаштування моряків, крюїнговою компанією чи роботодавцем. Ми не підбираємо і не працевлаштовуємо моряків, не ведемо переговорів від чийогось імені й не є стороною трудового договору чи контракту, який моряк укладає з компанією.",
      },
      {
        title: "4. Ми не гарантуємо працевлаштування",
        body: "Ми не гарантуємо працевлаштування, контракт, співбесіду, відповідь компанії чи будь-які умови роботи (зарплату, судно, дату посадки, тривалість контракту). Рішення про найм та його умови ухвалює лише компанія або судновласник. Використання платформи, зокрема платних послуг, не створює для SeaJobs.pro обов'язку знайти вам роботу чи знайти екіпаж для компанії.",
      },
      {
        title: "5. Вакансії та відомості про компанії",
        body: "Вакансії, зарплати та відомості про компанії надходять від самих компаній або з відкритих джерел і показуються в тому вигляді, в якому отримані. Ми не перевіряємо кожну вакансію і не можемо гарантувати, що вона точна, повна, ще відкрита чи законна. Перш ніж щось підписувати, перевірте компанію та умови самостійно. Позначка «Партнер SeaJobs» означає, що на момент перевірки ми бачили ліцензію або реєстраційні документи компанії; це не гарантія її добросовісності чи будь-якої її вакансії.",
      },
      {
        title: "6. Платні послуги",
        body: "SeaJobs.pro продає інформаційні та технічні послуги: підписку, яка відкриває відгук через портал, контакти агенцій і файли CV. Оплата вноситься за доступ до цих інструментів і за роботу з документами. Це не плата за працевлаштування чи посередництво в наймі, і вона не гарантує контракт. Що входить до кожної платної послуги та її ціну вказано на її сторінці до оплати. Оплата здійснюється через monobank (АТ «Універсал Банк») — карткою, Apple Pay або Google Pay, у євро, доларах США або гривнях; підписка — це разовий платіж без автопродовження. SeaJobs.pro ніколи не бере з моряків грошей за роботу, контракт, місце на судні, медкомісію, сертифікати чи візи. Якщо хтось просить у вас гроші за роботу — це шахрайство: припиніть спілкування та повідомте нам на partners@seajobs.pro.",
      },
      {
        title: "7. Облікові записи",
        body: "Ви несете відповідальність за збереження конфіденційності даних вашого облікового запису. Ви погоджуєтесь надавати точну, актуальну та повну інформацію під час реєстрації та підтримувати профіль в актуальному стані. SeaJobs.pro залишає за собою право призупинити або видалити облікові записи, що порушують ці умови.",
      },
      {
        title: "8. Профілі моряків",
        body: "Під час створення профілю моряка певна інформація може бути видима зареєстрованим крюїнговим компаніям. Ви контролюєте, яку інформацію включати до свого профілю. SeaJobs.pro не несе відповідальності за те, як компанії використовують інформацію з вашого публічного профілю.",
      },
      {
        title: "9. Акаунти компаній",
        body: "Компанії зобов'язані надавати достовірну інформацію про свій бізнес. Публікація фіктивних вакансій або збір персональних даних для цілей, відмінних від законного найму, суворо заборонені та можуть призвести до постійного видалення акаунту. Кожна компанія самостійно відповідає за свої вакансії, за наявність ліцензій, потрібних для її діяльності, і за дотримання MLC 2006 та місцевого законодавства, зокрема правила, що моряки не платять за працевлаштування.",
      },
      {
        title: "10. Інтелектуальна власність",
        body: "Весь контент на SeaJobs.pro, включаючи логотипи, дизайн та тексти, є власністю SeaJobs.pro і захищений відповідним законодавством про інтелектуальну власність. Ви не можете відтворювати або поширювати будь-який контент без попереднього письмового дозволу.",
      },
      {
        title: "11. Обмеження відповідальності",
        body: "Платформа надається «як є» і «в міру доступності». У межах, що допускає закон, SeaJobs.pro не відповідає: за рішення та дії компаній, судновласників та інших користувачів; за точність вакансій і відомостей, наданих третіми особами; за результат будь-якого відгуку; за домовленості, платежі та спори між користувачами й компаніями, зокрема за шахрайство третіх осіб; за перерви в роботі сервісу. Ніщо в цих умовах не обмежує відповідальність, яку не можна обмежити за чинним законом.",
      },
      {
        title: "12. Зміни умов",
        body: "Ми залишаємо за собою право вносити зміни до цих Умов використання в будь-який час. Зміни набирають чинності одразу після публікації. Продовження використання платформи після змін означає прийняття оновлених умов.",
      },
      {
        title: "13. Персональні дані",
        body: "Персональні дані обробляються відповідно до нашої Політики конфіденційності. Володілець — власник сайту SeaJobs.pro, приватна особа; контакт: partners@seajobs.pro. Під час реєстрації ви підтверджуєте згоду на обробку своїх даних, а моряк також погоджується, що крюїнгові компанії бачать його профіль і CV. Компанія, яка отримує дані моряків через SeaJobs.pro — профілі, CV, контакти, — несе за них відповідальність: вона може використовувати їх лише для підбору екіпажу, не повинна передавати їх третім особам чи додавати до розсилок і має видалити їх, коли вони більше не потрібні для підбору. Порушення є підставою для закриття акаунта.",
      },
    ],
  },
  pl: {
    title: "Regulamin",
    updated: "Ostatnia aktualizacja: 8 grudnia 2026",
    sections: [
      {
        title: "1. Akceptacja warunków",
        body: "Korzystając z SeaJobs.pro, wyrażasz zgodę na niniejszy Regulamin. Jeśli nie zgadzasz się z tymi warunkami, prosimy o nieużywanie platformy. Warunki dotyczą wszystkich odwiedzających, marynarzy i firm korzystających z platformy.",
      },
      {
        title: "2. Przedmiot umowy",
        body: "Przedmiotem tej umowy jest udostępnienie zasobu informacyjnego i jego narzędzi cyfrowych, z których użytkownik korzysta samodzielnie (wyszukiwarka ofert, profil i kreator CV, kontakty agencji, aplikowanie przez portal, wiadomości, powiadomienia). W związku z tym:\n• informacje o ofertach pracy mają charakter poglądowy;\n• użytkownik samodzielnie decyduje, czy, kiedy i do których potencjalnych pracodawców się zwrócić;\n• SeaJobs.pro nie prowadzi rekrutacji ani doboru personelu, nie szuka indywidualnie pracy dla użytkownika i nie przesyła CV użytkowników pracodawcom: CV trafia do firmy tylko wtedy, gdy użytkownik sam je wyśle narzędziami serwisu lub ze swojej poczty na wybraną przez siebie ofertę;\n• SeaJobs.pro nie reprezentuje interesów użytkowników w relacjach z pracodawcami;\n• SeaJobs.pro nie uczestniczy w zawieraniu umów o pracę;\n• opłata nie zależy od zatrudnienia użytkownika i nie jest wynagrodzeniem za zatrudnienie.",
      },
      {
        title: "3. Czym jest SeaJobs.pro",
        body: "SeaJobs.pro to internetowy serwis informacyjny o rynku pracy w branży morskiej. Publikujemy oferty pracy zamieszczane przez firmy lub zebrane z publicznych źródeł (na przykład publicznych kanałów i stron agencji crewingowych) oraz udostępniamy narzędzia: profil i kreator CV, wyszukiwarkę ofert, kontakty agencji, aplikowanie przez portal, wiadomości i powiadomienia o ofertach. SeaJobs.pro nie jest agencją zatrudnienia, agencją pośrednictwa pracy ani rekrutacji marynarzy, agencją crewingową ani pracodawcą. Nie wybieramy ani nie zatrudniamy marynarzy, nie prowadzimy negocjacji w niczyim imieniu i nie jesteśmy stroną umowy o pracę ani kontraktu, który marynarz zawiera z firmą.",
      },
      {
        title: "4. Nie gwarantujemy zatrudnienia",
        body: "Nie gwarantujemy zatrudnienia, kontraktu, rozmowy kwalifikacyjnej, odpowiedzi firmy ani żadnych warunków pracy (wynagrodzenia, statku, daty zaokrętowania, długości kontraktu). O zatrudnieniu i jego warunkach decyduje wyłącznie firma lub armator. Korzystanie z platformy, w tym z usług płatnych, nie tworzy po stronie SeaJobs.pro obowiązku znalezienia Ci pracy ani znalezienia załogi dla firmy.",
      },
      {
        title: "5. Oferty pracy i informacje o firmach",
        body: "Oferty, wynagrodzenia i dane firm pochodzą od samych firm lub z publicznych źródeł i są pokazywane w takiej postaci, w jakiej je otrzymaliśmy. Nie sprawdzamy każdej oferty i nie możemy zagwarantować, że jest dokładna, kompletna, nadal aktualna lub zgodna z prawem. Zanim cokolwiek podpiszesz, sprawdź firmę i warunki samodzielnie. Oznaczenie „Partner SeaJobs” oznacza, że w chwili weryfikacji widzieliśmy licencję lub dokumenty rejestrowe firmy; nie jest to gwarancja jej rzetelności ani żadnej z jej ofert.",
      },
      {
        title: "6. Usługi płatne",
        body: "SeaJobs.pro sprzedaje usługi informacyjne i techniczne: subskrypcję, która otwiera aplikowanie przez portal, kontakty agencji i pliki CV. Opłata jest za dostęp do tych narzędzi i za pracę z dokumentami. Nie jest to opłata za zatrudnienie ani pośrednictwo pracy i nie gwarantuje kontraktu. Co obejmuje każda usługa płatna i jej cena są podane na jej stronie przed zapłatą. Płatność odbywa się przez monobank (JSC Universal Bank) — kartą, Apple Pay lub Google Pay, w euro, dolarach amerykańskich lub hrywnach; subskrypcja to jednorazowa płatność bez automatycznego odnawiania. SeaJobs.pro nigdy nie pobiera od marynarzy pieniędzy za pracę, kontrakt, miejsce na statku, badania lekarskie, certyfikaty ani wizy. Jeśli ktoś żąda od Ciebie pieniędzy za pracę — to oszustwo: zerwij kontakt i napisz do nas na partners@seajobs.pro.",
      },
      {
        title: "7. Konta użytkowników",
        body: "Jesteś odpowiedzialny za zachowanie poufności danych logowania. Zgadzasz się podawać dokładne, aktualne i kompletne informacje podczas rejestracji oraz aktualizować swój profil. SeaJobs.pro zastrzega sobie prawo do zawieszenia lub usunięcia kont naruszających niniejszy regulamin.",
      },
      {
        title: "8. Profile marynarzy",
        body: "Po utworzeniu profilu marynarza pewne informacje mogą być widoczne dla zarejestrowanych firm crewingowych. Kontrolujesz, jakie informacje umieszczasz w swoim profilu. SeaJobs.pro nie ponosi odpowiedzialności za sposób, w jaki firmy wykorzystują informacje z Twojego publicznego profilu.",
      },
      {
        title: "9. Konta firm",
        body: "Firmy muszą podawać rzetelne informacje o swojej działalności. Zamieszczanie fałszywych ogłoszeń o pracę lub zbieranie danych osobowych w celach innych niż legalna rekrutacja jest surowo zabronione i może skutkować trwałym usunięciem konta. Każda firma samodzielnie odpowiada za swoje oferty, za posiadanie licencji wymaganych w jej działalności oraz za przestrzeganie MLC 2006 i prawa lokalnego, w tym zasady, że marynarze nie płacą za rekrutację.",
      },
      {
        title: "10. Własność intelektualna",
        body: "Wszelkie treści na SeaJobs.pro, w tym logo, projekty i teksty, są własnością SeaJobs.pro i chronione przepisami prawa własności intelektualnej. Nie możesz reprodukować ani rozpowszechniać żadnych treści bez uprzedniej pisemnej zgody.",
      },
      {
        title: "11. Ograniczenie odpowiedzialności",
        body: "Platforma jest udostępniana „tak, jak jest” i „w miarę dostępności”. W zakresie dozwolonym przez prawo SeaJobs.pro nie odpowiada za: decyzje i działania firm, armatorów i innych użytkowników; dokładność ofert i informacji przekazanych przez osoby trzecie; wynik jakiejkolwiek aplikacji; ustalenia, płatności i spory między użytkownikami a firmami, w tym oszustwa popełnione przez osoby trzecie; przerwy w działaniu serwisu. Nic w niniejszym regulaminie nie ogranicza odpowiedzialności, której nie można ograniczyć na mocy obowiązującego prawa.",
      },
      {
        title: "12. Zmiany warunków",
        body: "Zastrzegamy sobie prawo do modyfikacji niniejszego Regulaminu w dowolnym momencie. Zmiany wchodzą w życie natychmiast po opublikowaniu. Dalsze korzystanie z platformy po wprowadzeniu zmian oznacza akceptację zaktualizowanych warunków.",
      },
      {
        title: "13. Dane osobowe",
        body: "Dane osobowe są przetwarzane zgodnie z naszą Polityką prywatności. Administratorem jest właściciel serwisu SeaJobs.pro, osoba prywatna; kontakt: partners@seajobs.pro. Przy rejestracji potwierdzasz zgodę na przetwarzanie swoich danych, a marynarz zgadza się również, aby firmy crewingowe widziały jego profil i CV. Firma, która otrzymuje dane marynarzy przez SeaJobs.pro — profile, CV, kontakty — odpowiada za nie: może je wykorzystywać wyłącznie do rekrutacji załogi, nie może przekazywać ich osobom trzecim ani dodawać do list mailingowych i musi je usunąć, gdy przestaną być potrzebne do rekrutacji. Naruszenie jest podstawą do zamknięcia konta.",
      },
    ],
  },
  ru: {
    title: "Условия использования",
    updated: "Обновлено: 8 декабря 2026",
    sections: [
      {
        title: "1. Принятие условий",
        body: "Используя платформу SeaJobs.pro, вы соглашаетесь с настоящими Условиями использования. Если вы не согласны с этими условиями, пожалуйста, не используйте платформу. Условия распространяются на всех посетителей, моряков и компании-пользователи платформы.",
      },
      {
        title: "2. Предмет договора",
        body: "Предметом настоящего договора является предоставление доступа к информационному ресурсу и его цифровым инструментам, которыми пользователь пользуется самостоятельно (поиск вакансий, профиль и конструктор CV, контакты агентств, отклик через портал, сообщения, оповещения). Соответственно:\n• информация о вакансиях носит справочный характер;\n• пользователь самостоятельно принимает решение, обращаться ли, когда и к каким потенциальным работодателям;\n• исполнитель не осуществляет подбор персонала, индивидуальный поиск работы и не направляет резюме пользователей работодателям: резюме попадает в компанию только тогда, когда пользователь сам отправляет его инструментами сайта или со своей почты на выбранную им вакансию;\n• исполнитель не представляет интересы пользователей в отношениях с работодателями;\n• исполнитель не участвует в заключении трудовых контрактов;\n• оплата не зависит от факта трудоустройства пользователя и не является вознаграждением за трудоустройство.",
      },
      {
        title: "3. Что такое SeaJobs.pro",
        body: "SeaJobs.pro — информационный онлайн-сервис о рынке труда в морской отрасли. Мы публикуем вакансии, которые размещают компании или которые собраны из открытых источников (например, публичных каналов и сайтов крюинговых агентств), и даём инструменты: профиль и конструктор CV, поиск вакансий, контакты агентств, отклик через портал, сообщения и уведомления о вакансиях. SeaJobs.pro не является кадровым агентством, службой найма и трудоустройства моряков, крюинговой компанией или работодателем. Мы не подбираем и не трудоустраиваем моряков, не ведём переговоры от чьего-либо имени и не являемся стороной трудового договора или контракта, который моряк заключает с компанией.",
      },
      {
        title: "4. Мы не гарантируем трудоустройство",
        body: "Мы не гарантируем трудоустройство, контракт, собеседование, ответ компании или какие-либо условия работы (зарплату, судно, дату посадки, длительность контракта). Решение о найме и его условиях принимает только компания или судовладелец. Использование платформы, в том числе платных услуг, не создаёт у SeaJobs.pro обязанности найти вам работу или найти экипаж для компании.",
      },
      {
        title: "5. Вакансии и сведения о компаниях",
        body: "Вакансии, зарплаты и сведения о компаниях поступают от самих компаний или из открытых источников и показываются в том виде, в каком получены. Мы не проверяем каждую вакансию и не можем гарантировать, что она точна, полна, ещё открыта или законна. Прежде чем что-либо подписывать, проверьте компанию и условия самостоятельно. Отметка «Партнёр SeaJobs» означает, что на момент проверки мы видели лицензию или регистрационные документы компании; это не гарантия её добросовестности или какой-либо её вакансии.",
      },
      {
        title: "6. Платные услуги",
        body: "SeaJobs.pro продаёт информационные и технические услуги: подписку, которая открывает отклик через портал, контакты агентств и файлы CV. Оплата вносится за доступ к этим инструментам и за работу с документами. Это не плата за трудоустройство или посредничество в найме, и она не гарантирует контракт. Что входит в каждую платную услугу и её цена указаны на её странице до оплаты. Оплата производится через monobank (АО «Универсал Банк») — картой, Apple Pay или Google Pay, в евро, долларах США или гривнах; подписка — это разовый платёж без автопродления. SeaJobs.pro никогда не берёт с моряков денег за работу, контракт, место на судне, медкомиссию, сертификаты или визы. Если кто-то просит у вас деньги за работу — это мошенничество: прекратите общение и сообщите нам на partners@seajobs.pro.",
      },
      {
        title: "7. Учётные записи",
        body: "Вы несёте ответственность за сохранность данных вашей учётной записи. Вы обязуетесь предоставлять точную, актуальную и полную информацию при регистрации и поддерживать профиль в актуальном состоянии. SeaJobs.pro оставляет за собой право приостановить или удалить аккаунты, нарушающие настоящие условия.",
      },
      {
        title: "8. Профили моряков",
        body: "При создании профиля моряка определённая информация может быть видна зарегистрированным крюинговым компаниям. Вы контролируете, какую информацию включать в профиль. SeaJobs.pro не несёт ответственности за то, как компании используют информацию из вашего публичного профиля.",
      },
      {
        title: "9. Аккаунты компаний",
        body: "Компании обязаны предоставлять достоверную информацию о своём бизнесе. Публикация фиктивных вакансий или сбор персональных данных для целей, отличных от законного найма, строго запрещены и могут привести к постоянному удалению аккаунта. Каждая компания самостоятельно отвечает за свои вакансии, за наличие лицензий, необходимых для её деятельности, и за соблюдение MLC 2006 и местного законодательства, в том числе правила, что моряки не платят за трудоустройство.",
      },
      {
        title: "10. Интеллектуальная собственность",
        body: "Весь контент на SeaJobs.pro, включая логотипы, дизайн и тексты, является собственностью SeaJobs.pro и защищён законодательством об интеллектуальной собственности. Воспроизведение или распространение любого контента без предварительного письменного разрешения запрещено.",
      },
      {
        title: "11. Ограничение ответственности",
        body: "Платформа предоставляется «как есть» и «по мере доступности». В пределах, допускаемых законом, SeaJobs.pro не отвечает: за решения и действия компаний, судовладельцев и других пользователей; за точность вакансий и сведений, предоставленных третьими лицами; за результат любого отклика; за договорённости, платежи и споры между пользователями и компаниями, в том числе за мошенничество третьих лиц; за перерывы в работе сервиса. Ничто в этих условиях не ограничивает ответственность, которую нельзя ограничить по применимому закону.",
      },
      {
        title: "12. Изменение условий",
        body: "Мы оставляем за собой право вносить изменения в настоящие Условия использования в любое время. Изменения вступают в силу немедленно после публикации. Продолжение использования платформы после изменений означает принятие обновлённых условий.",
      },
      {
        title: "13. Персональные данные",
        body: "Персональные данные обрабатываются согласно нашей Политике конфиденциальности. Оператор — владелец сайта SeaJobs.pro, частное лицо; контакт: partners@seajobs.pro. При регистрации вы подтверждаете согласие на обработку своих данных, а моряк также соглашается, что крюинговые компании видят его профиль и CV. Компания, получающая данные моряков через SeaJobs.pro — профили, CV, контакты, — несёт за них ответственность: она может использовать их только для подбора экипажа, не должна передавать их третьим лицам или добавлять в рассылки и должна удалить их, когда они больше не нужны для подбора. Нарушение — основание для закрытия аккаунта.",
      },
    ],
  },
};

export default function TermsPage() {
  const { lang } = useLang();
  const t = TRANSLATIONS[lang] ?? TRANSLATIONS.en;

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1">
        <div className="mx-auto max-w-3xl px-5 py-16">
          <h1 className="font-display text-4xl font-semibold text-white">{t.title}</h1>
          <p className="mt-3 text-mist">{t.updated}</p>

          <div className="mt-10 flex flex-col gap-8">
            {t.sections.map((s) => (
              <div key={s.title}>
                <h2 className="font-display text-lg font-semibold text-white mb-3">{s.title}</h2>
                <p className="whitespace-pre-line text-mist leading-relaxed">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
