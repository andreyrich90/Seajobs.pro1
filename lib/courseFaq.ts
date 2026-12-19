import type { Lang } from "@/lib/langs";
import { SUB_FROM, subPrice } from "@/lib/subscription";

// The FAQ on /english-courses-for-seafarers (the owner's wish, 13 December
// 2026: questions Google can show under the page). The page renders it on the
// server in one language, as visible text and as FAQPage JSON-LD built from the
// same strings. {price} is the cheapest plan in that language, {n} the number of
// live lessons — never typed into the answers. Keep every answer true to how the
// course and the subscription really work.

export type CourseFaq = { title: string; items: { q: string; a: string }[] };

const FAQ: Record<Lang, CourseFaq> = {
  en: {
    title: "Questions about the course",
    items: [
      { q: "Is the English course for seafarers free?", a: "A short trial lesson is free and needs no sign-up. The other lessons come with the SeaJobs.pro subscription, from {price} a month, which also opens vacancy contacts, applying, your CV files and the full practice tests with answers. There is no auto-renewal, and the payment does not depend on getting a job." },
      { q: "In which languages are the translations and explanations?", a: "Only in the five languages of the site: English, Russian, Ukrainian, Polish and Romanian. The English you practise is the same for everyone; the meanings, the theory and the explanations under the answers are in your language. There is no translation into any other language." },
      { q: "Do I get a certificate? Is this the official Marlins test?", a: "No. The course gives no certificate, and it is not the official Marlins test or a Marlins product. It teaches the English used on board and in Marlins-style tests; you can check yourself with our free 10-question practice test." },
      { q: "Which ranks is the course for?", a: "For everyone from OS, Wiper and Cook to officers. Common lessons (joining the ship, the crewing interview, numbers, safety, drills, medical help, life on board, port State control) are for all; then deck and engine lessons, each marked for ratings or officers, lessons for tanker and offshore crews, and galley lessons for cooks and stewards." },
      { q: "What is in one lesson?", a: "24 words with British pronunciation and a recording, 12 whole phrases, a short theory part on what SOLAS, STCW, MARPOL or the ISM Code say, two dialogues voiced with real accents, two grammar points, 20 exercises and a 15-question test with explanations. The lesson is split into steps, so you can stop after any step and come back later." },
      { q: "Can I study on board, on a phone?", a: "Yes. The course works in the phone's browser, with no app to install. Tap any English word to hear it and see its meaning; the dialogue player rewinds and slows down to 0.8×. Recordings are short files that play on slow ship internet." },
      { q: "How many lessons are there?", a: "{n} lessons in six tracks: for everyone, deck, engine, tankers, offshore and galley. The full list is on this page, with the free lesson marked." },
    ],
  },
  ru: {
    title: "Вопросы о курсе",
    items: [
      { q: "Курс английского для моряков бесплатный?", a: "Пробный урок бесплатный и без регистрации. Остальные уроки входят в подписку SeaJobs.pro — от {price} в месяц; она же открывает контакты вакансий, отклики, файлы CV и полные пробные тесты с ответами. Автопродления нет, а оплата не зависит от трудоустройства." },
      { q: "На каких языках переводы и объяснения?", a: "Только на пяти языках сайта: английском, русском, украинском, польском и румынском. Английский, который вы тренируете, одинаков для всех; значения слов, теория и объяснения под ответами — на вашем языке. Перевода на другие языки нет." },
      { q: "Выдаётся ли сертификат? Это официальный тест Marlins?", a: "Нет. Курс не даёт сертификата и не является официальным тестом Marlins или продуктом Marlins. Он учит английскому, который нужен на борту и в тестах формата Marlins; проверить себя можно в нашем бесплатном пробном тесте из 10 вопросов." },
      { q: "Для каких должностей курс?", a: "Для всех — от OS, Wiper и Cook до офицеров. Общие уроки (приход на судно, собеседование в крюинге, цифры, безопасность, учения, медицинская помощь, жизнь на борту, Port State Control) — для всех; затем уроки палубы и машины, каждый с пометкой: для рядовых или для офицеров, уроки для экипажей танкеров и офшора и уроки камбуза для поваров и стюардов." },
      { q: "Что входит в один урок?", a: "24 слова с британским произношением и озвучкой, 12 готовых фраз, короткая теория о том, что говорят СОЛАС, ПДНВ, МАРПОЛ или МКУБ, два диалога с настоящими акцентами, две темы грамматики, 20 упражнений и тест из 15 вопросов с объяснениями. Урок разбит на шаги: можно остановиться после любого и вернуться позже." },
      { q: "Можно ли заниматься на судне, с телефона?", a: "Да. Курс работает в браузере телефона, ничего устанавливать не нужно. Нажмите любое английское слово — услышите его и увидите перевод; диалог можно перематывать и замедлять до 0,8×. Записи — короткие файлы, которые проигрываются и на медленном судовом интернете." },
      { q: "Сколько всего уроков?", a: "Всего уроков — {n}, в шести треках: для всех, палуба, машина, танкеры, офшор и камбуз. Полный список — на этой странице, бесплатный урок отмечен." },
    ],
  },
  ua: {
    title: "Питання про курс",
    items: [
      { q: "Курс англійської для моряків безкоштовний?", a: "Пробний урок безкоштовний і без реєстрації. Решта уроків входять у підписку SeaJobs.pro — від {price} на місяць; вона ж відкриває контакти вакансій, відгуки, файли CV і повні пробні тести з відповідями. Автопродовження немає, а оплата не залежить від працевлаштування." },
      { q: "Якими мовами переклади й пояснення?", a: "Лише п'ятьма мовами сайту: англійською, російською, українською, польською й румунською. Англійська, яку ви тренуєте, однакова для всіх; значення слів, теорія й пояснення під відповідями — вашою мовою. Перекладу іншими мовами немає." },
      { q: "Чи видається сертифікат? Це офіційний тест Marlins?", a: "Ні. Курс не дає сертифіката й не є офіційним тестом Marlins чи продуктом Marlins. Він учить англійської, потрібної на борту й у тестах формату Marlins; перевірити себе можна в нашому безкоштовному пробному тесті з 10 питань." },
      { q: "Для яких посад курс?", a: "Для всіх — від OS, Wiper і Cook до офіцерів. Спільні уроки (прихід на судно, співбесіда в крюїнгу, цифри, безпека, навчання, медична допомога, життя на борту, Port State Control) — для всіх; далі уроки палуби й машини, кожен із позначкою: для рядових чи для офіцерів, уроки для екіпажів танкерів і офшору і уроки камбуза для кухарів і стюардів." },
      { q: "Що входить в один урок?", a: "24 слова з британською вимовою й озвученням, 12 готових фраз, коротка теорія про те, що кажуть СОЛАС, ПДНВ, МАРПОЛ чи МКУБ, два діалоги зі справжніми акцентами, дві теми граматики, 20 вправ і тест із 15 питань із поясненнями. Урок розбитий на кроки: можна зупинитися після будь-якого й повернутися пізніше." },
      { q: "Чи можна займатися на судні, з телефона?", a: "Так. Курс працює в браузері телефона, нічого встановлювати не треба. Натисніть будь-яке англійське слово — почуєте його й побачите переклад; діалог можна перемотувати й сповільнювати до 0,8×. Записи — короткі файли, які програються й на повільному судновому інтернеті." },
      { q: "Скільки всього уроків?", a: "Усього уроків — {n}, у шести треках: для всіх, палуба, машина, танкери, офшор і камбуз. Повний список — на цій сторінці, безкоштовний урок позначено." },
    ],
  },
  pl: {
    title: "Pytania o kurs",
    items: [
      { q: "Czy kurs angielskiego dla marynarzy jest darmowy?", a: "Lekcja próbna jest darmowa i nie wymaga rejestracji. Pozostałe lekcje są w subskrypcji SeaJobs.pro — od {price} miesięcznie; otwiera ona też kontakty ofert, aplikowanie, pliki CV i pełne testy próbne z odpowiedziami. Nie ma automatycznego odnawiania, a płatność nie zależy od zatrudnienia." },
      { q: "W jakich językach są tłumaczenia i objaśnienia?", a: "Tylko w pięciu językach serwisu: angielskim, rosyjskim, ukraińskim, polskim i rumuńskim. Angielski, który ćwiczysz, jest dla wszystkich ten sam; znaczenia słów, teoria i objaśnienia pod odpowiedziami są w twoim języku. Tłumaczeń na inne języki nie ma." },
      { q: "Czy dostanę certyfikat? Czy to oficjalny test Marlins?", a: "Nie. Kurs nie daje certyfikatu i nie jest oficjalnym testem Marlins ani produktem Marlins. Uczy angielskiego potrzebnego na statku i w testach w formacie Marlins; możesz sprawdzić się w naszym darmowym teście próbnym z 10 pytań." },
      { q: "Dla jakich stanowisk jest kurs?", a: "Dla wszystkich — od OS, Wiper i Cook po oficerów. Lekcje wspólne (wejście na statek, rozmowa w agencji, liczby, bezpieczeństwo, ćwiczenia, pomoc medyczna, życie na statku, Port State Control) są dla wszystkich; dalej lekcje pokładu i maszynowni, każda oznaczona: dla załogi szeregowej lub dla oficerów, lekcje dla załóg tankowców i offshore oraz lekcje kambuza dla kucharzy i stewardów." },
      { q: "Co jest w jednej lekcji?", a: "24 słowa z brytyjską wymową i nagraniem, 12 gotowych zwrotów, krótka teoria o tym, co mówią SOLAS, STCW, MARPOL lub Kodeks ISM, dwa dialogi z prawdziwymi akcentami, dwa tematy gramatyczne, 20 ćwiczeń i test z 15 pytań z objaśnieniami. Lekcja jest podzielona na kroki: możesz przerwać po dowolnym i wrócić później." },
      { q: "Czy mogę uczyć się na statku, na telefonie?", a: "Tak. Kurs działa w przeglądarce telefonu, bez instalowania aplikacji. Dotknij dowolnego angielskiego słowa, by je usłyszeć i zobaczyć znaczenie; dialog można przewijać i zwalniać do 0,8×. Nagrania to krótkie pliki, które grają nawet przy wolnym internecie na statku." },
      { q: "Ile jest lekcji?", a: "Lekcji jest {n}, w sześciu ścieżkach: dla wszystkich, pokład, maszynownia, tankowce, offshore i kambuz. Pełna lista jest na tej stronie, z zaznaczoną darmową lekcją." },
    ],
  },
  ro: {
    title: "Întrebări despre curs",
    items: [
      { q: "Este gratuit cursul de engleză pentru marinari?", a: "Lecția de probă e gratuită și nu cere înregistrare. Celelalte lecții vin cu abonamentul SeaJobs.pro, de la {price} pe lună, care deschide și contactele posturilor, aplicarea, fișierele CV și testele de exersare complete cu răspunsuri. Nu există reînnoire automată, iar plata nu depinde de angajare." },
      { q: "În ce limbi sunt traducerile și explicațiile?", a: "Doar în cele cinci limbi ale site-ului: engleză, rusă, ucraineană, poloneză și română. Engleza pe care o exersezi e aceeași pentru toți; sensurile cuvintelor, teoria și explicațiile de sub răspunsuri sunt în limba ta. Nu există traducere în alte limbi." },
      { q: "Primesc un certificat? Este testul oficial Marlins?", a: "Nu. Cursul nu dă certificat și nu este testul oficial Marlins sau un produs Marlins. Te învață engleza folosită la bord și în testele de tip Marlins; te poți verifica în testul nostru gratuit de exersare cu 10 întrebări." },
      { q: "Pentru ce funcții este cursul?", a: "Pentru toți — de la OS, Wiper și Cook până la ofițeri. Lecțiile comune (îmbarcarea, interviul la agenție, cifrele, siguranța, exercițiile, ajutorul medical, viața la bord, Port State Control) sunt pentru toți; apoi lecțiile de punte și mașini, fiecare marcată pentru personal nebrevetat sau ofițeri, lecții pentru echipajele de tancuri și offshore și lecțiile de bucătărie pentru bucătari și stewarzi." },
      { q: "Ce conține o lecție?", a: "24 de cuvinte cu pronunție britanică și înregistrare, 12 expresii întregi, o scurtă teorie despre ce spun SOLAS, STCW, MARPOL sau Codul ISM, două dialoguri cu accente reale, două teme de gramatică, 20 de exerciții și un test de 15 întrebări cu explicații. Lecția e împărțită în pași: te poți opri după oricare și reveni mai târziu." },
      { q: "Pot învăța la bord, pe telefon?", a: "Da. Cursul merge în browserul telefonului, fără aplicație de instalat. Atinge orice cuvânt englezesc ca să-l auzi și să-i vezi sensul; dialogul se poate derula și încetini la 0,8×. Înregistrările sunt fișiere scurte care merg și pe internetul lent de la bord." },
      { q: "Câte lecții sunt?", a: "Numărul de lecții: {n}, în șase trasee: pentru toți, punte, mașini, tancuri, offshore și bucătărie. Lista completă e pe această pagină, cu lecția gratuită marcată." },
    ],
  },
};

/** The FAQ in one language, with the price and the number of live lessons filled in. */
export function courseFaq(lang: Lang, lessons: number): CourseFaq {
  const f = FAQ[lang] ?? FAQ.en;
  const price = subPrice(SUB_FROM, lang);
  const fill = (s: string) => s.split("{price}").join(price).split("{n}").join(String(lessons));
  // With no lessons read (a database hiccup), the "how many" answer is left out rather than saying 0.
  const items = f.items.filter((i) => lessons > 0 || !i.a.includes("{n}"));
  return { title: f.title, items: items.map((i) => ({ q: fill(i.q), a: fill(i.a) })) };
}
