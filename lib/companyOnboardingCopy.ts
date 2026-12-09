// The company onboarding form, the "under review" notice and the review
// decision e-mail, in five languages. Read by CompanyShell (the cabinet) and
// by the admin route that sends the decision; kept out of lib/i18n.ts so the
// public dictionary does not carry it.

export type OnboardingCopy = {
  title: string;
  lede: string;
  seafarerQ: string;
  seafarerBtn: string;
  seafarerConfirm: string;
  name: string;
  country: string;
  countryPh: string;
  phone: string;
  contact: string;
  contactPh: string;
  oneOfTitle: string;
  website: string;
  registry: string;
  social: string;
  about: string;
  aboutPh: string;
  submit: string;
  saving: string;
  errRequired: string;
  errPhone: string;
  errAbout: string;
  errOneOf: string;
  errFailed: string;
  pendingTitle: string;
  pendingBody: string;
  pendingFaster: string;
  pendingFasterBtn: string;
  rejectedTitle: string;
  rejectedBody: string;
  reason: string;
  /** E-mail on the admin's decision. `{name}` is the company. */
  mailApprovedSubject: string;
  mailApprovedBody: string;
  mailRejectedSubject: string;
  mailRejectedBody: string;
  mailCta: string;
  /** Reminder to an account that never filled the form (Brevo, kind brevo_company_reminder). */
  remindSubject: string;
  remindBody: string;
  remindSeafarer: string;
  remindCta: string;
};

const C: Record<string, OnboardingCopy> = {
  en: {
    title: "Tell us about your company",
    lede: "SeaJobs.pro is for crewing agencies and shipowners that hire seafarers. A few details take two minutes and keep the board free of fake accounts.",
    seafarerQ: "Are you a seafarer looking for work?",
    seafarerBtn: "I'm a seafarer — switch my account",
    seafarerConfirm: "Switch this account to a seafarer account? You will be taken to the seafarer cabinet.",
    name: "Company name",
    country: "Country",
    countryPh: "e.g. Ukraine, Odesa",
    phone: "Company phone",
    contact: "Contact person",
    contactPh: "Name and position",
    oneOfTitle: "At least one of these, so we can see the company exists:",
    website: "Website",
    registry: "Registration / licence number",
    social: "Company page (LinkedIn, Facebook…)",
    about: "What does the company do?",
    aboutPh: "Crewing agency for bulk carriers and tankers, crew for…",
    submit: "Save and open my cabinet",
    saving: "Saving…",
    errRequired: "Please fill in all the required fields.",
    errPhone: "Please enter a phone number with the country code.",
    errAbout: "Please write a sentence or two about the company.",
    errOneOf: "Please add a website, a registration number or a company page.",
    errFailed: "Could not save. Please try again.",
    pendingTitle: "Your company is under review",
    pendingBody: "You registered with a public e-mail (Gmail, Ukr.net…), so we check a new company before it can publish vacancies, search seafarers and message them — it protects seafarers from fake offers. You can already write vacancies — they are published once the company is approved. We usually check within one working day.",
    pendingFaster: "Want it faster? Send your licence for SeaJobs Partner — it also gives your vacancies the ✓ badge.",
    pendingFasterBtn: "Become a SeaJobs Partner",
    rejectedTitle: "We could not confirm your company",
    rejectedBody: "Seafarer search and messages stay closed. If this is a mistake, write to partners@seajobs.pro.",
    reason: "Reason",
    mailApprovedSubject: "Your company is approved on SeaJobs.pro",
    mailApprovedBody: "Good news: {name} is approved. Publishing vacancies, seafarer search and messages are open in your company cabinet.",
    mailRejectedSubject: "We could not confirm your company on SeaJobs.pro",
    mailRejectedBody: "We could not confirm {name}, so seafarer search and messages stay closed. If this is a mistake, reply to this e-mail.",
    mailCta: "Open my cabinet",
    remindSubject: "Finish your company registration on SeaJobs.pro",
    remindBody: "You created a company account on SeaJobs.pro but have not told us about the company yet. It takes two minutes — after that you can post vacancies and receive applications. Accounts left empty are removed after 30 days.",
    remindSeafarer: "Are you a seafarer, not a company? Sign in and press “I'm a seafarer” — your account switches in one click.",
    remindCta: "Finish registration",
  },
  ru: {
    title: "Расскажите о вашей компании",
    lede: "SeaJobs.pro — для крюинговых агентств и судовладельцев, которые нанимают моряков. Несколько полей займут две минуты и защищают сайт от фейковых аккаунтов.",
    seafarerQ: "Вы моряк и ищете работу?",
    seafarerBtn: "Я моряк — переключить аккаунт",
    seafarerConfirm: "Переключить этот аккаунт на аккаунт моряка? Вы перейдёте в кабинет моряка.",
    name: "Название компании",
    country: "Страна",
    countryPh: "например, Украина, Одесса",
    phone: "Телефон компании",
    contact: "Контактное лицо",
    contactPh: "Имя и должность",
    oneOfTitle: "Хотя бы одно из этого — чтобы мы видели, что компания существует:",
    website: "Сайт",
    registry: "Регистрационный номер / номер лицензии",
    social: "Страница компании (LinkedIn, Facebook…)",
    about: "Чем занимается компания?",
    aboutPh: "Крюинговое агентство, набираем экипажи на балкеры и танкеры…",
    submit: "Сохранить и открыть кабинет",
    saving: "Сохраняем…",
    errRequired: "Заполните, пожалуйста, все обязательные поля.",
    errPhone: "Укажите телефон с кодом страны.",
    errAbout: "Напишите пару предложений о компании.",
    errOneOf: "Добавьте сайт, регистрационный номер или страницу компании.",
    errFailed: "Не удалось сохранить. Попробуйте ещё раз.",
    pendingTitle: "Компания на проверке",
    pendingBody: "Вы зарегистрировались с публичной почтой (Gmail, Ukr.net…), поэтому мы проверяем новую компанию, прежде чем откроются публикация вакансий, поиск моряков и переписка с ними — это защищает моряков от фейковых предложений. Вакансии можно подготовить уже сейчас — опубликовать их можно после одобрения. Обычно проверяем в течение одного рабочего дня.",
    pendingFaster: "Хотите быстрее? Отправьте лицензию для SeaJobs Partner — заодно ваши вакансии получат значок ✓.",
    pendingFasterBtn: "Стать SeaJobs Partner",
    rejectedTitle: "Мы не смогли подтвердить компанию",
    rejectedBody: "Поиск моряков и переписка остаются закрыты. Если это ошибка, напишите на partners@seajobs.pro.",
    reason: "Причина",
    mailApprovedSubject: "Ваша компания одобрена на SeaJobs.pro",
    mailApprovedBody: "Хорошая новость: {name} одобрена. В кабинете компании открыты публикация вакансий, поиск моряков и переписка.",
    mailRejectedSubject: "Мы не смогли подтвердить вашу компанию на SeaJobs.pro",
    mailRejectedBody: "Мы не смогли подтвердить {name}, поэтому поиск моряков и переписка остаются закрыты. Если это ошибка, ответьте на это письмо.",
    mailCta: "Открыть кабинет",
    remindSubject: "Завершите регистрацию компании на SeaJobs.pro",
    remindBody: "Вы создали аккаунт компании на SeaJobs.pro, но ещё не рассказали о компании. Это две минуты — после этого можно размещать вакансии и получать отклики. Пустые аккаунты удаляются через 30 дней.",
    remindSeafarer: "Вы моряк, а не компания? Войдите и нажмите «Я моряк» — аккаунт переключится в один клик.",
    remindCta: "Завершить регистрацию",
  },
  ua: {
    title: "Розкажіть про вашу компанію",
    lede: "SeaJobs.pro — для крюїнгових агентств і судновласників, які наймають моряків. Кілька полів займуть дві хвилини й захищають сайт від фейкових акаунтів.",
    seafarerQ: "Ви моряк і шукаєте роботу?",
    seafarerBtn: "Я моряк — переключити акаунт",
    seafarerConfirm: "Переключити цей акаунт на акаунт моряка? Ви перейдете до кабінету моряка.",
    name: "Назва компанії",
    country: "Країна",
    countryPh: "наприклад, Україна, Одеса",
    phone: "Телефон компанії",
    contact: "Контактна особа",
    contactPh: "Ім'я та посада",
    oneOfTitle: "Хоча б одне з цього — щоб ми бачили, що компанія існує:",
    website: "Сайт",
    registry: "Реєстраційний номер / номер ліцензії",
    social: "Сторінка компанії (LinkedIn, Facebook…)",
    about: "Чим займається компанія?",
    aboutPh: "Крюїнгове агентство, набираємо екіпажі на балкери й танкери…",
    submit: "Зберегти й відкрити кабінет",
    saving: "Зберігаємо…",
    errRequired: "Заповніть, будь ласка, усі обов'язкові поля.",
    errPhone: "Вкажіть телефон із кодом країни.",
    errAbout: "Напишіть кілька речень про компанію.",
    errOneOf: "Додайте сайт, реєстраційний номер або сторінку компанії.",
    errFailed: "Не вдалося зберегти. Спробуйте ще раз.",
    pendingTitle: "Компанія на перевірці",
    pendingBody: "Ви зареєструвалися з публічною поштою (Gmail, Ukr.net…), тому ми перевіряємо нову компанію, перш ніж відкриються публікація вакансій, пошук моряків і листування з ними — це захищає моряків від фейкових пропозицій. Вакансії можна підготувати вже зараз — опублікувати їх можна після схвалення. Зазвичай перевіряємо протягом одного робочого дня.",
    pendingFaster: "Хочете швидше? Надішліть ліцензію для SeaJobs Partner — заразом ваші вакансії отримають значок ✓.",
    pendingFasterBtn: "Стати SeaJobs Partner",
    rejectedTitle: "Ми не змогли підтвердити компанію",
    rejectedBody: "Пошук моряків і листування залишаються закритими. Якщо це помилка, напишіть на partners@seajobs.pro.",
    reason: "Причина",
    mailApprovedSubject: "Вашу компанію схвалено на SeaJobs.pro",
    mailApprovedBody: "Гарна новина: {name} схвалено. У кабінеті компанії відкрито публікацію вакансій, пошук моряків і листування.",
    mailRejectedSubject: "Ми не змогли підтвердити вашу компанію на SeaJobs.pro",
    mailRejectedBody: "Ми не змогли підтвердити {name}, тому пошук моряків і листування залишаються закритими. Якщо це помилка, дайте відповідь на цей лист.",
    mailCta: "Відкрити кабінет",
    remindSubject: "Завершіть реєстрацію компанії на SeaJobs.pro",
    remindBody: "Ви створили акаунт компанії на SeaJobs.pro, але ще не розповіли про компанію. Це дві хвилини — після цього можна розміщувати вакансії та отримувати відгуки. Порожні акаунти видаляються через 30 днів.",
    remindSeafarer: "Ви моряк, а не компанія? Увійдіть і натисніть «Я моряк» — акаунт переключиться в один клік.",
    remindCta: "Завершити реєстрацію",
  },
  pl: {
    title: "Opowiedz nam o swojej firmie",
    lede: "SeaJobs.pro jest dla agencji crewingowych i armatorów zatrudniających marynarzy. Kilka pól zajmie dwie minuty i chroni serwis przed fałszywymi kontami.",
    seafarerQ: "Jesteś marynarzem i szukasz pracy?",
    seafarerBtn: "Jestem marynarzem — przełącz konto",
    seafarerConfirm: "Przełączyć to konto na konto marynarza? Przejdziesz do panelu marynarza.",
    name: "Nazwa firmy",
    country: "Kraj",
    countryPh: "np. Polska, Gdynia",
    phone: "Telefon firmy",
    contact: "Osoba kontaktowa",
    contactPh: "Imię i stanowisko",
    oneOfTitle: "Przynajmniej jedno z poniższych, abyśmy widzieli, że firma istnieje:",
    website: "Strona internetowa",
    registry: "Numer rejestrowy / numer licencji",
    social: "Strona firmy (LinkedIn, Facebook…)",
    about: "Czym zajmuje się firma?",
    aboutPh: "Agencja crewingowa, rekrutujemy załogi na masowce i tankowce…",
    submit: "Zapisz i otwórz panel",
    saving: "Zapisywanie…",
    errRequired: "Wypełnij wszystkie wymagane pola.",
    errPhone: "Podaj numer telefonu z kierunkowym kraju.",
    errAbout: "Napisz zdanie lub dwa o firmie.",
    errOneOf: "Dodaj stronę, numer rejestrowy lub stronę firmy.",
    errFailed: "Nie udało się zapisać. Spróbuj ponownie.",
    pendingTitle: "Firma jest weryfikowana",
    pendingBody: "Zarejestrowałeś się z publicznym adresem e-mail (Gmail, Ukr.net…), więc sprawdzamy nową firmę, zanim otworzy się publikacja ofert, wyszukiwarka marynarzy i korespondencja z nimi — to chroni marynarzy przed fałszywymi ofertami. Oferty możesz przygotować już teraz — opublikujesz je po zatwierdzeniu. Zwykle sprawdzamy w ciągu jednego dnia roboczego.",
    pendingFaster: "Chcesz szybciej? Wyślij licencję do SeaJobs Partner — przy okazji Twoje oferty dostaną oznaczenie ✓.",
    pendingFasterBtn: "Zostań SeaJobs Partner",
    rejectedTitle: "Nie udało się potwierdzić firmy",
    rejectedBody: "Wyszukiwarka marynarzy i wiadomości pozostają zamknięte. Jeśli to pomyłka, napisz na partners@seajobs.pro.",
    reason: "Powód",
    mailApprovedSubject: "Twoja firma została zatwierdzona w SeaJobs.pro",
    mailApprovedBody: "Dobra wiadomość: {name} została zatwierdzona. W panelu firmy otwarte są publikacja ofert, wyszukiwarka marynarzy i wiadomości.",
    mailRejectedSubject: "Nie udało się potwierdzić Twojej firmy w SeaJobs.pro",
    mailRejectedBody: "Nie udało się potwierdzić {name}, więc wyszukiwarka marynarzy i wiadomości pozostają zamknięte. Jeśli to pomyłka, odpowiedz na tego e-maila.",
    mailCta: "Otwórz panel",
    remindSubject: "Dokończ rejestrację firmy w SeaJobs.pro",
    remindBody: "Utworzyłeś konto firmy w SeaJobs.pro, ale nie opowiedziałeś jeszcze o firmie. To dwie minuty — potem możesz publikować oferty i otrzymywać aplikacje. Puste konta są usuwane po 30 dniach.",
    remindSeafarer: "Jesteś marynarzem, a nie firmą? Zaloguj się i naciśnij „Jestem marynarzem” — konto przełączy się jednym kliknięciem.",
    remindCta: "Dokończ rejestrację",
  },
  ro: {
    title: "Spune-ne despre compania ta",
    lede: "SeaJobs.pro este pentru agențiile de crewing și armatorii care angajează marinari. Câteva câmpuri durează două minute și protejează site-ul de conturi false.",
    seafarerQ: "Ești marinar și cauți de lucru?",
    seafarerBtn: "Sunt marinar — schimbă contul",
    seafarerConfirm: "Schimbi acest cont într-un cont de marinar? Vei fi dus în contul de marinar.",
    name: "Numele companiei",
    country: "Țara",
    countryPh: "de ex. România, Constanța",
    phone: "Telefonul companiei",
    contact: "Persoană de contact",
    contactPh: "Nume și funcție",
    oneOfTitle: "Cel puțin unul dintre acestea, ca să vedem că firma există:",
    website: "Site web",
    registry: "Număr de înregistrare / de licență",
    social: "Pagina companiei (LinkedIn, Facebook…)",
    about: "Cu ce se ocupă compania?",
    aboutPh: "Agenție de crewing, recrutăm echipaje pentru vrachiere și tancuri…",
    submit: "Salvează și deschide contul",
    saving: "Se salvează…",
    errRequired: "Completează toate câmpurile obligatorii.",
    errPhone: "Introdu un număr de telefon cu prefixul țării.",
    errAbout: "Scrie una-două propoziții despre companie.",
    errOneOf: "Adaugă un site, un număr de înregistrare sau pagina companiei.",
    errFailed: "Nu s-a putut salva. Încearcă din nou.",
    pendingTitle: "Compania este în verificare",
    pendingBody: "Te-ai înregistrat cu un e-mail public (Gmail, Ukr.net…), așa că verificăm o companie nouă înainte să se deschidă publicarea posturilor, căutarea de marinari și mesajele cu ei — asta îi protejează pe marinari de oferte false. Poți pregăti posturile chiar acum — le publici după aprobare. De obicei verificăm într-o zi lucrătoare.",
    pendingFaster: "Vrei mai repede? Trimite licența pentru SeaJobs Partner — în plus, posturile tale primesc insigna ✓.",
    pendingFasterBtn: "Devino SeaJobs Partner",
    rejectedTitle: "Nu am putut confirma compania",
    rejectedBody: "Căutarea de marinari și mesajele rămân închise. Dacă e o greșeală, scrie la partners@seajobs.pro.",
    reason: "Motiv",
    mailApprovedSubject: "Compania ta a fost aprobată pe SeaJobs.pro",
    mailApprovedBody: "Vești bune: {name} a fost aprobată. Publicarea posturilor, căutarea de marinari și mesajele sunt deschise în contul companiei.",
    mailRejectedSubject: "Nu am putut confirma compania ta pe SeaJobs.pro",
    mailRejectedBody: "Nu am putut confirma {name}, așa că căutarea de marinari și mesajele rămân închise. Dacă e o greșeală, răspunde la acest e-mail.",
    mailCta: "Deschide contul",
    remindSubject: "Finalizează înregistrarea companiei pe SeaJobs.pro",
    remindBody: "Ai creat un cont de companie pe SeaJobs.pro, dar nu ne-ai spus încă despre companie. Durează două minute — apoi poți publica posturi și primi aplicări. Conturile goale sunt șterse după 30 de zile.",
    remindSeafarer: "Ești marinar, nu companie? Autentifică-te și apasă „Sunt marinar” — contul se schimbă dintr-un clic.",
    remindCta: "Finalizează înregistrarea",
  },
};

export function onboardingCopy(lang: string): OnboardingCopy {
  return C[lang] ?? C.en;
}
