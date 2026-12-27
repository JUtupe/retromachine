export const auth = {
  signIn: {
    title: "Zaloguj się",
    description:
      "Wystarczy konto Google. Zespół zaprosisz potem jednym linkiem.",
    google: "Zaloguj się przez Google",
    terms: "Logując się, akceptujesz <privacy>politykę prywatności</privacy>.",
    error: "Nie udało się zalogować. Spróbuj ponownie.",
  },
  notFound: {
    title: "Zgubiony rowek",
    description:
      "Tej strony nie ma albo zmieniła adres. Wróćmy do początku płyty.",
    backHome: "Powrót na stronę główną",
  },
  invite: {
    title: "Zaproszenie do zespołu",
    joining: "Dołączasz do zespołu",
    description:
      "Po dołączeniu zobaczysz tablicę zadań zespołu, a jeśli trwa retro, od razu do niego trafisz.",
    join: "Dołącz do zespołu",
    joinError: "Nie udało się dołączyć do zespołu",
    alreadyMember: "Jesteś już członkiem tego zespołu",
  },
} as const;
