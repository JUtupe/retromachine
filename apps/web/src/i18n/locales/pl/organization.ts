export const organization = {
  create: {
    title: "Załóż organizację",
    description:
      "Organizacja zbiera zespoły i ich członków w jednym miejscu. Konto może być tylko w jednej. Twoje obecne zespoły zostaną poza nią, dopóki ich nie przeniesiesz.",
    submit: "Załóż organizację",
    done: "Organizację założono",
  },
  form: {
    name: "Nazwa organizacji",
    slug: "Adres",
    slugHint:
      "Pod tym adresem członkowie organizacji otwierają Retromachine. Jeśli go zmienisz, dotychczasowe linki mogą przestać działać.",
    slugReservedHint:
      "Ten adres jeszcze nie działa. Na razie rezerwujesz go dla swojej organizacji.",
    slugTooShort:
      "Adres musi mieć co najmniej {{min}} znaki: litery bez ogonków, cyfry lub myślniki",
    slugReserved: "Ten adres jest zarezerwowany",
    slugTaken: "Ten adres jest już zajęty",
    tooManyAttempts: "Za dużo prób. Spróbuj ponownie za minutę.",
  },
  home: {
    outside: "Poza organizacją",
    promoTitle: "Prowadzisz kilka zespołów?",
    promoDescription:
      "Zbierz je w organizacji i zarządzaj ich członkami w jednym miejscu.",
  },
  settings: {
    title: "Ustawienia organizacji",
    saved: "Zmiany zapisano",
    loadError: "Nie udało się wczytać członków i zespołów organizacji",
  },
  logo: {
    title: "Logo",
    hint: "PNG, JPG, WebP lub SVG, najlepiej kwadratowe. Zobaczą je członkowie organizacji i zaproszone osoby.",
    add: "Dodaj logo",
    change: "Zmień logo",
    remove: "Usuń logo",
    saved: "Logo zapisano",
    removed: "Logo usunięto",
    unreadable: "Nie udało się odczytać obrazka. Wybierz inny plik.",
    saveError: "Nie udało się zapisać logo",
  },
  members: {
    title: "Członkowie ({{count}})",
    you: "{{name}} (Ty)",
    role: "Rola: {{name}}",
    hint: "Nowe osoby dołączają do organizacji razem z jednym z jej zespołów.",
    remove: "Usuń z organizacji: {{name}}",
    removeQuestion: "Usunąć z organizacji: {{name}}?",
    removeWarning:
      "Ta osoba straci dostęp do wszystkich zespołów organizacji. Jeśli jest jedynym właścicielem zespołu, przejmie go inna osoba z tego zespołu.",
    removed: "Usunięto z organizacji: {{name}}",
    roleError: "Nie udało się zmienić roli",
    removeError: "Nie udało się usunąć osoby z organizacji",
  },
  teams: {
    title: "Zespoły ({{count}})",
    empty: "Organizacja nie ma jeszcze zespołów.",
    people_one: "{{count}} osoba",
    people_few: "{{count}} osoby",
    people_many: "{{count}} osób",
    people_other: "{{count}} osoby",
    notMember: "Nie należysz",
    move: "Przenieś istniejący zespół",
    delete: "Usuń zespół {{name}}",
    deleteQuestion: "Usunąć zespół {{name}}?",
    deleteWarning:
      "Zespół zniknie razem ze swoimi retrami i zadaniami. Tej operacji nie da się cofnąć.",
    deleted: "Usunięto zespół {{name}}",
    deleteError: "Nie udało się usunąć zespołu",
  },
  moving: {
    title: "Przenieś zespół do organizacji",
    team: "Zespół",
    open: "Przenieś do organizacji",
    description:
      "Wszyscy z zespołu od razu staną się członkami organizacji {{name}}. Jej administratorzy zobaczą ich na liście.",
    move: "Przenieś",
    done: "Przeniesiono zespół {{name}}",
    error: "Nie udało się przenieść zespołu",
    conflict: "Te osoby należą już do innej organizacji:",
    conflictHint:
      "Usuń je z zespołu albo poproś, żeby administrator tamtej organizacji je z niej usunął.",
  },
  leaving: {
    title: "Opuść organizację",
    question: "Opuścić organizację {{name}}?",
    warning:
      "Stracisz dostęp do wszystkich jej zespołów. Aby wrócić, potrzebujesz nowego zaproszenia.",
    done: "Nie należysz już do organizacji",
    lastOwner:
      "Organizacja musi mieć właściciela. Najpierw nadaj tę rolę innej osobie.",
  },
  deletion: {
    title: "Usuń organizację",
    hint: "Zespoły i ich retra zostaną, ale poza organizacją.",
    question: "Usunąć organizację {{name}}?",
    warning:
      "Zespoły, retra i zadania zostaną, ale poza organizacją. Tej operacji nie da się cofnąć.",
    done: "Organizację usunięto",
  },
  invite: {
    joins: "Dołączysz też do organizacji {{name}}.",
    blocked:
      "Ten zespół należy do organizacji {{invited}}, a Ty należysz już do organizacji {{own}}. Konto może być tylko w jednej.",
    switchAccount: "Zmień konto",
    backHome: "Wróć do swoich zespołów",
  },
} as const;
