export const components = {
  loading: "Ładowanie",
  timer: "Timer {{time}}, ustaw czas",

  card: {
    editText: "Edytuj tekst",
    save: "Zapisz kartę",
    createdAt: "Stworzono:",
    updatedAt: "Zaktualizowano:",
    addVote: "Dodaj głos",
    removeVote: "Usuń głos",
  },

  column: {
    name: "Nazwa kolumny",
    description: "Opis",
    remove: "Usuń kolumnę",
    editText: "Edytuj tekst kolumny",
    addDescription: "Dodaj opis",
    tabs: "Kolumny",
    /** Stands in for a missing name. */
    numbered: "Kolumna {{number}}",
    suggestions_one: "{{count}} propozycja połączenia kart",
    suggestions_few: "{{count}} propozycje połączenia kart",
    suggestions_many: "{{count}} propozycji połączenia kart",
    suggestions_other: "{{count}} propozycji połączenia kart",
    addCard: "Dodaj kartę do kolumny {{name}}",
    addCardPlaceholder: "Zapisz obserwację…",
    someoneIsWriting: "ktoś pisze…",
    teamCards_one: "{{count}} kartka zespołu",
    teamCards_few: "{{count}} kartki zespołu",
    teamCards_many: "{{count}} kartek zespołu",
    teamCards_other: "{{count}} kartki zespołu",
  },

  sidebar: {
    title: "Panel boczny",
    description: "Panel boczny na małym ekranie.",
    toggle: "Pokaż lub ukryj panel boczny",
  },
} as const;
