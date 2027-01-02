export const retro = {
  stages: {
    warmup: {
      name: "Rozgrzewka",
      you: "Telewizor losuje minigrę, a potem gramy w nią wszyscy naraz.",
      facilitator: "Losuje program, naciska Start i przechodzi do retro.",
      tip: "Nie lubisz którejś gry? Skreśl ją w programie przed losowaniem.",
    },
    reflection: {
      name: "Refleksja",
      you: "Zapisz swoje obserwacje w kolumnach. Reszta zespołu widzi tylko ich liczbę.",
      facilitator:
        "Pilnuje czasu i przechodzi dalej, gdy pasek gotowości jest pełny.",
      tip: "Enter zapisuje kartę. Pomysły ze sprintu czekają we Wrzutkach.",
    },
    group: {
      name: "Grupowanie",
      you: "Połącz karty o tym samym temacie: przeciągnij jedną na drugą.",
      facilitator:
        "Może przestawiać karty całego zespołu i kolejność kolumn. Przyciskiem „Ułóż podobne” zbiera obok siebie karty, które wyglądają na ten sam temat.",
      tip: "Upuść kartę obok grupy, żeby ją z niej wyjąć.",
    },
    vote: {
      name: "Głosowanie",
      you: "Rozdaj swoje głosy na tematy, o których chcesz porozmawiać.",
      facilitator: "Ustala limit głosów przyciskiem z kciukiem w toolbarze.",
      tip: "Na jeden temat możesz oddać kilka głosów.",
    },
    discuss: {
      name: "Dyskusja",
      you: "Rozmawiamy o tematach od najwyżej ocenionych i zapisujemy action pointy.",
      facilitator: "Przełącza tematy strzałkami i kończy retro flagą.",
      tip: "Kliknij avatar na action poincie, żeby wybrać właściciela.",
    },
  },
  stageDial: "Etapy retrospektywy",
  stageHelp: {
    label: "Pomoc: {{stage}}",
    you: "Ty",
    facilitator: "Prowadzący",
    tip: "Wskazówka",
  },

  timer: {
    add: "Dodaj 30 sekund",
    clear: "Wyczyść timer",
    minutes: "Minuty",
    seconds: "Sekundy",
    set: "Ustaw timer",
  },

  invitation: {
    copy: "Skopiuj link z zaproszeniem",
    prepareError: "Nie udało się przygotować linku z zaproszeniem",
    copyError: "Nie udało się skopiować linku do schowka",
  },
  readyUser: "{{name}} (gotowy/a)",

  navigation: {
    previousStage: "Poprzedni etap",
    nextStage: "Następny etap",
    back: "Wróć: {{stage}}",
    backUnavailable: "Wróć: poprzedni etap",
    next: "Dalej: {{stage}}",
    previousTopic: "Poprzedni temat",
    nextTopic: "Następny temat",
  },
  toolbox: {
    openSlotMachine: "Otwórz losowanie",
    ready: "Oznacz jako gotowy",
    notReady: "Cofnij gotowość",
    setVotes: "Ustaw liczbę głosów",
    decreaseVotes: "Zmniejsz liczbę głosów",
    increaseVotes: "Zwiększ liczbę głosów",
    /** The number is in its own element above these texts. */
    votesLeft_one: "głos",
    votesLeft_few: "głosy",
    votesLeft_many: "głosów",
    votesLeft_other: "głosu",
    /** The number is in its own element below these texts. */
    votesPerPerson_one: "głos na osobę",
    votesPerPerson_few: "głosy na osobę",
    votesPerPerson_many: "głosów na osobę",
    votesPerPerson_other: "głosu na osobę",
    endRetro: "Zakończ retrospektywę",
    endRetroTitle: "Zakończenie retrospektywy",
    endRetroQuestion: "Czy na pewno chcesz zakończyć retrospektywę?",
  },
  reactions: {
    title: "Reakcje",
    wheelShortcut: "R celuje w kartkę pod kursorem",
    wheelAimed: "Klik trafi w zaznaczony cel",
    tomato: { name: "Pomidor", hint: "kliknij albo przeciągnij i rzuć" },
    rose: { name: "Róża", hint: "kliknij albo przeciągnij i rzuć" },
    plus: { name: "Plus jeden", hint: "klikaj szybko" },
    clap: { name: "Oklaski", hint: "przytrzymaj" },
    confetti: { name: "Konfetti", hint: "pociągnij i puść" },
    record: { name: "Zacięta płyta", hint: "zakręć w kółko" },
    /** On the face of the applause meter. */
    applause: "Oklaski",
    ovation: "Owacja na stojąco!",
    stuck: "Kręcimy się w kółko!",
  },
  notes: {
    title: "Wrzutki",
    open: "Otwórz wrzutki",
    openWithNumber: "Otwórz wrzutki ({{number}})",
    tooltip: "Twoje karty odłożone na później. Przeciągnij je na tablicę.",
    add: "Nowa wrzutka",
    empty:
      "Stwórz nową wrzutkę lub przeciągnij tu istniejącą kartę aby zapisać ją na później!",
    private:
      "Wrzutki widzisz tylko Ty — reszta zespołu zobaczy kartę dopiero, gdy przeciągniesz ją na tablicę.",
  },

  reflection: {
    deleteCard: "Usuń kartę",
  },
  group: {
    hint: "Przeciągnij kartę na inną, żeby połączyć je w jeden temat. Upuść ją obok grupy, żeby ją wyjąć. Z wciśniętym Shift grupa się rozsuwa.",
    suggestions: {
      find: "Ułóż podobne",
      searching: "Szukam…",
      skip: "Pomiń animację",
      clear: "Przywróć kolejność",
      none: "Nie widzę tu podobnych kart. Możecie połączyć je sami.",
      count_one: "{{count}} podobna",
      count_few: "{{count}} podobne",
      count_many: "{{count}} podobnych",
      count_other: "{{count}} podobnej",
      accept: "Połącz",
      reject: "To nie ten sam temat",
      searchingHint: "Szukam podobnych kart…",
      hint: "Te karty wyglądają na ten sam temat. Połączcie je albo odrzućcie propozycję. Kartę, która nie pasuje, przeciągnijcie obok.",
    },
    topicCards_one: "Temat · {{count}} karta",
    topicCards_few: "Temat · {{count}} karty",
    topicCards_many: "Temat · {{count}} kart",
    topicCards_other: "Temat · {{count}} karty",
  },
  vote: {
    pool: "Twoja pula głosów:",
    hint: "Na jeden temat możesz oddać kilka głosów.",
  },
  discuss: {
    upcoming: "Następne tematy",
    upcomingEmpty:
      "To ostatni temat. Po nim zostaje już tylko podsumowanie retro.",
    current: "Teraz omawiamy",
    topicNumber: "Temat {{number}}/{{total}}",
    voted: "zagłosowałeś/aś na ten temat",
    actionPoints: "Action pointy",
    newActionPoint: "Nowy action point...",
    newActionPointLabel: "Nowy action point, Enter zapisuje",
    deleteActionPoint: "Usuń action point",
  },

  create: {
    title: "Retrospektywa zespołu {{team}}",
    template: "Szablon",
    randomizeTemplate: "Losuj szablon",
    clearTemplate: "Wyczyść szablon",
    addColumn: "Nowa kolumna",
    start: "Rozpocznij retrospektywę",
    startHint: "(link zostanie skopiowany do schowka)",
    started: "Retro gotowe. Link do pokoju jest w schowku.",
    startedNotCopied: "Retro gotowe. Wyślij zespołowi link z paska adresu.",
    warmup: {
      title: "Rozgrzewka",
      none: "Bez rozgrzewki",
      noneHint: "Pomiń rozgrzewkę",
      random: "Losuj po starcie",
      randomHint: "Telewizor wylosuje minigrę dla całego zespołu",
      select: "Wybierz rozgrzewkę",
    },
  },
} as const;
