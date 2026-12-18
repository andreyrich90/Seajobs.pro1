// Copy for the short profile form a seafarer fills before the cabinet opens
// (SeafarerGate.tsx). Kept out of lib/i18n.ts so it rides only with the
// cabinet, and picked per language by `seafarerOnboardingCopy()`.

type Copy = {
  title: string; lede: string; why: string;
  first: string; last: string; rank: string; rankPh: string;
  nationality: string; nationalityPh: string; phone: string; phoneHint: string;
  submit: string; saving: string;
  errRequired: string; errPhone: string; errFailed: string;
  cvTitle: string; cvBtn: string;
};

const COPY: Record<string, Copy> = {
  en: {
    title: "Tell crewing agencies who you are",
    lede: "Five fields, one minute. An account without a name and rank tells an agency nothing, so the cabinet opens once these are filled in.",
    why: "Your name, rank and nationality are what a crewing manager reads first. The phone stays in your CV and reaches only the companies you apply to.",
    first: "First name", last: "Last name", rank: "Rank", rankPh: "e.g. Able Seaman, Chief Officer, Motorman",
    nationality: "Nationality", nationalityPh: "e.g. Ukraine, Philippines", phone: "Phone (with country code)", phoneHint: "WhatsApp or Viber works best.",
    submit: "Save and open the cabinet", saving: "Saving…",
    errRequired: "Please fill in every field.", errPhone: "Please enter a phone number with the country code, at least 7 digits.", errFailed: "Could not save. Please try again.",
    cvTitle: "Have a CV file?", cvBtn: "Upload it — AI fills the profile",
  },
  ru: {
    title: "Расскажите крюингам, кто вы",
    lede: "Пять полей, одна минута. Аккаунт без имени и должности ничего не говорит агентству, поэтому кабинет откроется, когда они заполнены.",
    why: "Имя, должность и гражданство — первое, что читает крюинг-менеджер. Телефон остаётся в вашем CV и попадает только к компаниям, куда вы откликнулись.",
    first: "Имя", last: "Фамилия", rank: "Должность (rank)", rankPh: "например, Able Seaman, Chief Officer, Motorman",
    nationality: "Гражданство", nationalityPh: "например, Ukraine, Philippines", phone: "Телефон (с кодом страны)", phoneHint: "Лучше номер с WhatsApp или Viber.",
    submit: "Сохранить и открыть кабинет", saving: "Сохраняем…",
    errRequired: "Заполните, пожалуйста, все поля.", errPhone: "Укажите телефон с кодом страны, не меньше 7 цифр.", errFailed: "Не удалось сохранить. Попробуйте ещё раз.",
    cvTitle: "Есть файл CV?", cvBtn: "Загрузите — ИИ заполнит профиль",
  },
  ua: {
    title: "Розкажіть крюїнгам, хто ви",
    lede: "П'ять полів, одна хвилина. Акаунт без імені та посади нічого не каже агентству, тому кабінет відкриється, щойно їх заповнено.",
    why: "Ім'я, посада та громадянство — перше, що читає крюїнг-менеджер. Телефон лишається у вашому CV і потрапляє лише до компаній, куди ви відгукнулися.",
    first: "Ім'я", last: "Прізвище", rank: "Посада (rank)", rankPh: "наприклад, Able Seaman, Chief Officer, Motorman",
    nationality: "Громадянство", nationalityPh: "наприклад, Ukraine, Philippines", phone: "Телефон (з кодом країни)", phoneHint: "Краще номер із WhatsApp або Viber.",
    submit: "Зберегти й відкрити кабінет", saving: "Зберігаємо…",
    errRequired: "Заповніть, будь ласка, усі поля.", errPhone: "Вкажіть телефон із кодом країни, щонайменше 7 цифр.", errFailed: "Не вдалося зберегти. Спробуйте ще раз.",
    cvTitle: "Є файл CV?", cvBtn: "Завантажте — ШІ заповнить профіль",
  },
  pl: {
    title: "Powiedz agencjom crewingowym, kim jesteś",
    lede: "Pięć pól, jedna minuta. Konto bez imienia i stanowiska nic nie mówi agencji, dlatego panel otworzy się po ich wypełnieniu.",
    why: "Imię, stanowisko i obywatelstwo to pierwsze, co czyta crewing manager. Telefon zostaje w Twoim CV i trafia tylko do firm, do których aplikujesz.",
    first: "Imię", last: "Nazwisko", rank: "Stanowisko (rank)", rankPh: "np. Able Seaman, Chief Officer, Motorman",
    nationality: "Obywatelstwo", nationalityPh: "np. Poland, Ukraine", phone: "Telefon (z kodem kraju)", phoneHint: "Najlepiej numer z WhatsApp lub Viber.",
    submit: "Zapisz i otwórz panel", saving: "Zapisywanie…",
    errRequired: "Wypełnij, proszę, wszystkie pola.", errPhone: "Podaj telefon z kodem kraju, co najmniej 7 cyfr.", errFailed: "Nie udało się zapisać. Spróbuj ponownie.",
    cvTitle: "Masz plik CV?", cvBtn: "Prześlij go — AI wypełni profil",
  },
  ro: {
    title: "Spune agențiilor de crewing cine ești",
    lede: "Cinci câmpuri, un minut. Un cont fără nume și funcție nu spune nimic agenției, așa că cabinetul se deschide după ce le completezi.",
    why: "Numele, funcția și cetățenia sunt primul lucru pe care îl citește un crewing manager. Telefonul rămâne în CV-ul tău și ajunge doar la companiile la care aplici.",
    first: "Prenume", last: "Nume", rank: "Funcție (rank)", rankPh: "de ex. Able Seaman, Chief Officer, Motorman",
    nationality: "Cetățenie", nationalityPh: "de ex. Romania, Ukraine", phone: "Telefon (cu prefixul țării)", phoneHint: "Cel mai bine un număr cu WhatsApp sau Viber.",
    submit: "Salvează și deschide cabinetul", saving: "Se salvează…",
    errRequired: "Te rugăm să completezi toate câmpurile.", errPhone: "Introdu un telefon cu prefixul țării, cel puțin 7 cifre.", errFailed: "Nu s-a putut salva. Încearcă din nou.",
    cvTitle: "Ai un fișier CV?", cvBtn: "Încarcă-l — AI completează profilul",
  },
};

export function seafarerOnboardingCopy(lang: string): Copy {
  return COPY[lang] ?? COPY.en;
}
