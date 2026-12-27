export const team = {
  home: {
    emptyTitle: "Cisza w eterze",
    emptyDescription:
      "Nie należysz jeszcze do żadnego zespołu. Załóż własny albo poproś kogoś o link z zaproszeniem.",
    createTeam: "Stwórz zespół",
  },
  card: {
    archive: "Archiwum",
    notes: "Wrzutki",
    drawPerson: "Wylosuj osobę",
    drawPersonShort: "Losuj",
    onAir: "Na antenie",
    retroInProgress: "Retro w trakcie",
    newRetro: "Nowe retro",
    taskList: "Lista zadań",
    planningPoker: "Planning Poker",
  },
  draw: {
    title: "Losowanie",
    description:
      "Wybierz losowego członka zespołu, wystarczy pociągnąć za dźwignię",
    settings: "Ustawienia losowania",
    settingsHint: "wybierz kto jest brany pod uwagę w losowaniu",
  },
  form: {
    createTitle: "Stwórz nowy zespół",
    editTitle: "Zarządzanie zespołem",
    name: "Nazwa zespołu",
    unsavedLinkHint: "Link zacznie działać po zapisaniu zespołu.",
    members: "Członkowie",
    dangerZone: "Strefa niebezpieczna",
    dangerZoneHint: "Tej operacji nie da się cofnąć.",
    delete: "Usuń zespół",
  },
  deletion: {
    title: "Usunięcie zespołu",
    question: "Czy na pewno chcesz usunąć zespół {{name}}?",
  },
  toasts: {
    created: "Zespół stworzono",
    saved: "Zmiany zapisano",
    deleted: "Zespół usunięto",
  },
  inviteLink: {
    title: "Link do zaproszenia",
    copy: "Skopiuj",
    generate: "Wygeneruj",
    regenerateQuestion: "Czy na pewno chcesz wygenerować nowy link?",
    regenerateWarning: "Stary link z zaproszeniem przestanie być ważny",
    deleteQuestion: "Czy na pewno chcesz usunąć link?",
    deleteWarning: "Zaproszenie nie będzie już dostępne",
  },
  members: {
    emailPlaceholder: "Podaj adres email...",
    clearEmail: "Wyczyść email",
    remove: "Usuń członka",
    role: "Rola",
    alreadyExists: "Użytkownik o podanym adresie email już istnieje",
    addError: "Wystąpił błąd podczas dodawania użytkownika",
    roleError: "Wystąpił błąd podczas zmiany roli użytkownika",
    removeError: "Wystąpił błąd podczas usuwania użytkownika",
  },
  roles: {
    OWNER: "Właściciel",
    ADMIN: "Administrator",
    USER: "Użytkownik",
  },
} as const;
