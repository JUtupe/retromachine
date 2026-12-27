export const archive = {
  title: "Archiwum",
  empty: {
    title: "Pusta skrzynka",
    description:
      "Po zakończeniu retro znajdziesz tu jego podsumowanie: karty, głosy i action pointy.",
  },

  /** One retro on the shelf. */
  tape: {
    finished: "Retro {{date}} {{time}}",
    running: "Retro w trakcie, {{date}}",
    recording: "Nagrywa",
    join: "Dołącz",
    /** Under the numbers, so without them. */
    stats: {
      cards: "karty",
      topics: "tematy",
      votes: "głosy",
    },
  },

  summary: {
    /** The date is empty until the retro is loaded. */
    title: "Retro {{date}}",
    loadError: "Nie udało się wczytać retro.",
    stillRunning: "To retro jeszcze trwa.",
    join: "Dołącz do retro",
    backToBoard: "Powrót do listy zadań",
    unknownPerson: "Nieznana osoba",

    attendance: {
      title: "Kto był",
      unknown:
        "Nie wiadomo. To retro odbyło się, zanim zaczęliśmy zapisywać obecność.",
      incomplete:
        "Lista może być niepełna: gdy to retro się zaczęło, nie zapisywaliśmy jeszcze obecności.",
      nobody: "Nikt nie wszedł na to retro.",
      cardAuthors: "Autorzy kart",
    },

    actionPoints: {
      title: "Action pointy",
      fromSnapshot:
        "Tak, jak je zapisano na koniec retro. Zmiany na tablicy ich nie ruszają.",
      fromBoard:
        "Przebieg tego retro się nie zachował. To zadania z niego, które są dziś na tablicy.",
      empty: "Brak action pointów.",
    },

    cards: {
      title: "Karty",
      noColumn: "Bez kolumny",
      empty: "Brak kart",
      inTopic_one: "{{count}} karta w temacie",
      inTopic_few: "{{count}} karty w temacie",
      inTopic_many: "{{count}} kart w temacie",
      inTopic_other: "{{count}} karty w temacie",
    },
  },
} as const;
