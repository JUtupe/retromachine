export const hero = {
  home: "Retromachine, strona główna",
  signIn: "Zaloguj się",
  startFree: "Zacznij za darmo",
  startRetro: "Zacznij retro za darmo",

  nav: {
    label: "Sekcje strony",
    howItWorks: "Jak to działa",
    features: "Funkcje",
    planningPoker: "Planning poker",
    faq: "FAQ",
  },

  stages: {
    label: "Etapy retrospektywy",
    warmup: "Rozgrzewka",
    reflection: "Refleksja",
    grouping: "Grupowanie",
    voting: "Głosowanie",
    votingNow: "Teraz: głosowanie",
    discussion: "Dyskusja",
  },

  intro: {
    eyebrow: "Narzędzie do retrospektyw po polsku",
    title: "Retrospektywy online, na które <em>zespół czeka</em>",
    lead: "Retromachine prowadzi zespół przez całe retro: od rozgrzewki, przez prywatną refleksję, grupowanie i głosowanie, aż po action pointy, które same trafiają na tablicę zadań. Działa w przeglądarce, bez instalacji.",
    seeHow: "Zobacz, jak to działa",
    signInNote: "Logujesz się kontem Google. Zespół zapraszasz jednym linkiem.",
    imageAlt:
      "Głosowanie w Retromachine: karty zespołu w czterech kolumnach szablonu Gorący balon, z licznikiem głosów przy każdym temacie",
    timeLeft: "Zostały 2 minuty 30 sekund",
  },

  strip: {
    browser: "Bez instalacji, w przeglądarce",
    facilitator: "Prowadzący steruje etapami na żywo",
    templates: "<num>21</num> gotowych szablonów retro",
    themes: "Tryb dzienny i nocny",
  },

  howItWorks: {
    kicker: "Krok po kroku",
    title: "Jak przebiega retrospektywa w Retromachine",
    lead: "Sześć etapów prowadzi zespół od luźnego startu do konkretnych zadań. Prowadzący przełącza etapy, a wszyscy widzą zmiany na żywo.",
    steps: {
      warmup:
        "Telewizor losuje minigrę na start, np. unikanie kokosów albo pompowanie balonu. Minuta zabawy rozluźnia atmosferę.",
      reflectionTitle: "Prywatna refleksja",
      reflection:
        "Każdy pisze swoje karty w spokoju. Zespół widzi tylko, ile kart powstało, więc nikt nie sugeruje się innymi.",
      grouping:
        "Podobne karty przeciągasz jedna na drugą. Trzy wersje „niestabilnych testów” stają się jednym tematem.",
      voting:
        "Każdy ma pulę głosów i rozdziela ją na tematy, które naprawdę bolą. Licznik pokazuje, ile głosów zostało.",
      discussion:
        "Tematy ustawiają się od najczęściej wybieranych. Zegar z przyciskiem <num>+30</num> pilnuje czasu rozmowy.",
      actionPointsTitle: "Action pointy",
      actionPoints:
        "Ustalenia zapisujecie od razu. Po zakończeniu retro trafiają na tablicę zadań zespołu.",
    },
    warmup: {
      title: "Minigry zamiast niezręcznej ciszy",
      text: "Osiem krótkich gier czeka w telewizorze z pokrętłem. Wybierz jedną przy tworzeniu retro albo wylosujcie ją wspólnie. Cały zespół gra naraz, na tym samym ekranie, bez zakładania pokoi i bez instalacji.",
      imageAlt:
        "Telewizor z rozgrzewką w Retromachine: sześcioro graczy ucieka na plaży przed spadającymi kokosami, obok pokrętło kanałów",
      caption: "Kanał 7: Kokosy. Kto ostatni na plaży, wygrywa.",
    },
    reflection: {
      title: "Prywatna refleksja, wspólne wnioski",
      text: "Podczas pisania widzisz tylko swoje karty i liczbę kart reszty zespołu. Treść odkrywa się dla wszystkich dopiero na etapie grupowania, więc każdy głos waży tyle samo.",
      columns: "Kolumny z jednego z <num>21</num> szablonów albo własne",
      ready: "Przełącznik „gotowe” pokazuje, kto już skończył",
      notes: "Wrzutki zapisane w trakcie sprintu przeciągasz prosto na tablicę",
      imageAlt:
        "Etap refleksji: własne karty uczestniczki w kolumnach Słoneczne niebo, Gorące powietrze, Worki z piaskiem i Burzowe chmury oraz liczniki kart zespołu",
      caption: "Marta widzi tylko swoje karty i liczniki kart całego zespołu.",
    },
    discussion: {
      title: "Rozmowa o tym, co naprawdę ważne",
      text: "Retromachine ustawia tematy według liczby głosów. Omawiany temat widzą wszyscy, a action pointy dopisujecie w panelu obok, zanim ktokolwiek zdąży zapomnieć, co ustaliliście.",
      imageAlt:
        "Etap dyskusji: omawiany temat o niestabilnych testach e2e z czterema głosami i trzy action pointy w panelu po prawej",
      caption: "Temat z największą liczbą głosów i trzy action pointy.",
    },
  },

  board: {
    kicker: "Po retro",
    title: "Action pointy, które nie giną w czeluściach Slacka",
    text: "Każde ustalenie z retrospektywy trafia na tablicę zadań zespołu. Na kolejnym retro od razu widać, co udało się domknąć, a co utknęło.",
    columns: "Kolumny tablicy nazywasz po swojemu",
    owner: "Każde zadanie ma właściciela",
    filter: "Filtr „Tylko moje” pokazuje Twoje zadania",
    imageAlt:
      "Tablica zadań zespołu z kolumnami Do zrobienia, W toku, Wstrzymane i Zrobione, z action pointami przypisanymi do Marty, Kuby i Oli",
    caption: "Tablica zadań zespołu Płatności po retrospektywie.",
  },

  features: {
    kicker: "Funkcje",
    title: "Więcej niż tablica z karteczkami",
    lead: "Wszystko, czego potrzebuje zespół zwinny między jednym sprintem a drugim, w jednym miejscu.",
    planningPoker: {
      tag: "Planning poker online",
      title: "Estymacja przy wspólnym stole",
      text: "Każdy wybiera kartę, a wyniki odkrywacie razem. Zespół może dodać własną talię, np. rozmiary koszulek albo ciąg Fibonacciego.",
      imageAlt:
        "Planning poker online w Retromachine: stół z kartami trzech osób i talia kart do estymacji",
    },
    slotMachine: {
      tag: "Losowanko",
      title: "Kto dziś prowadzi daily?",
      text: "Pociągasz za dźwignię, bębny się kręcą, a automat wskazuje jedną osobę z zespołu.",
      imageAlt:
        "Losowanko: automat z dźwignią, który wylosował osobę z zespołu",
    },
    gramophone: {
      tag: "Gramofon",
      title: "Muzyka do pisania kart",
      text: "Kładziesz płytę na gramofonie i w tle gra lo-fi, muzyka do skupienia albo melodia z windy.",
      imageAlt:
        "Gramofon w Retromachine z położoną płytą i trzema płytami do wyboru",
    },
    templates: {
      title: "Gotowych szablonów retro",
      text: "Start, Stop, Continue, 4L, KALM, Glad Sad Mad, Gorący balon i wiele innych. Możesz też ułożyć własne kolumny.",
    },
    notes: {
      tag: "Wrzutki",
      title: "Obserwacje zapisane w trakcie sprintu",
      text: "Wpadło Ci coś do głowy we wtorek? Zapisz wrzutkę. Widzisz ją tylko Ty, dopóki nie przeciągniesz jej na retro.",
    },
  },

  night: {
    kicker: "Tryb nocny",
    title: "Retro po godzinach w trybie nocnym",
    text: "Ciepłe, przygaszone kolory w stylu starego wzmacniacza. Retromachine dopasowuje motyw do ustawień systemu, a przełącznik masz zawsze w menu.",
    tryFree: "Wypróbuj za darmo",
    imageAlt:
      "Etap dyskusji w trybie nocnym: ciemne tło, karty zespołu i panel action pointów",
    caption: "Ten sam etap dyskusji w trybie nocnym.",
  },

  faq: {
    kicker: "FAQ",
    title: "Najczęstsze pytania",
    lead: "Nie ma tu odpowiedzi? Załóż zespół i sprawdź w praktyce, pierwsze retro zajmie Ci kilka minut przygotowań.",
    free: {
      question: "Czy Retromachine jest darmowe?",
      answer:
        "Tak. Zakładasz zespół, zapraszasz ludzi i prowadzicie retrospektywy online bez opłat.",
    },
    invite: {
      question: "Jak zaprosić zespół na retrospektywę online?",
      answer:
        "Prowadzący generuje link zaproszenia w ustawieniach zespołu i wysyła go np. na czacie. Osoba z linkiem loguje się kontem Google i od razu dołącza do zespołu.",
    },
    install: {
      question: "Czy uczestnicy muszą coś instalować?",
      answer:
        "Nie. Retromachine działa w przeglądarce na komputerze i na telefonie.",
    },
    cards: {
      question: "Czy inni widzą moje karty, zanim skończę pisać?",
      answer:
        "Nie. Podczas refleksji zespół widzi tylko liczbę Twoich kart. Ich treść pojawia się dla wszystkich dopiero na etapie grupowania.",
    },
    planningPoker: {
      question: "Czy mogę używać Retromachine do planning pokera?",
      answer:
        "Tak. Każdy zespół ma własny stół do planning pokera online z gotową talią kart i możliwością dodania własnych talii.",
    },
    actionPoints: {
      question: "Co dzieje się z action pointami po retrospektywie?",
      answer:
        "Trafiają na tablicę zadań zespołu. Możesz przypisać im właściciela, przesuwać je między kolumnami i rozliczyć na kolejnym retro.",
    },
    data: {
      question: "Jakie dane o mnie przechowujecie?",
      answer:
        "Do logowania potrzebujemy imienia, adresu e-mail i zdjęcia profilowego z konta Google. Szczegóły opisuje <privacy>polityka prywatności</privacy>.",
    },
  },

  final: {
    kicker: "Gotowi?",
    title: "Następne retro może być tym najlepszym",
    text: "Załóż zespół w minutę i wyślij link zaproszenia. Grę na rozgrzewkę wylosujecie już razem.",
    seePlanningPoker: "Zobacz planning poker",
  },

  footer: {
    about:
      "Narzędzie do retrospektyw online i planning pokera dla zespołów zwinnych.",
    product: "Produkt",
    planningPoker: "Planning poker online",
    account: "Konto",
    createTeam: "Załóż zespół",
    information: "Informacje",
    privacy: "Polityka prywatności",
  },
} as const;
