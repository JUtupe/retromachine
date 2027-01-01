import type { Language } from "shared/model/language";

type Localized = Record<Language, string>;

export interface Release {
  version: string;
  title: Localized;
  changes: Localized[];
}

// Newest first. Use stable major.minor.patch versions; see docs/changelog.md.
export const releases: Release[] = [
  {
    version: "1.37.0",
    title: { pl: "Organizacje", en: "Organizations" },
    changes: [
      {
        pl: "Możesz założyć organizację i zebrać w niej swoje zespoły — znajdziesz ją w menu konta",
        en: "You can create an organization and gather your teams in it — you will find it in the account menu",
      },
      {
        pl: "Każda organizacja ma własny adres, np. nazwa.retromachine.eu. Logujesz się raz, a dotychczasowe linki dalej działają",
        en: "Every organization has an address of its own, e.g. name.retromachine.eu. You sign in once, and the links you already have keep working",
      },
      {
        pl: "Właściciel i administratorzy zarządzają członkami i zespołami w jednym miejscu, ale nie widzą retrospektyw zespołów, do których nie należą",
        en: "The owner and admins manage members and teams in one place, but do not see the retrospectives of teams they are not in",
      },
      {
        pl: "Istniejący zespół przeniesiesz jednym przyciskiem razem z jego członkami. Konto może należeć tylko do jednej organizacji",
        en: "You can move an existing team with one button, together with its members. An account can belong to only one organization",
      },
    ],
  },
  {
    version: "1.36.0",
    title: {
      pl: "Zaproszenia do zespołów",
      en: "Team invitations",
    },
    changes: [
      {
        pl: "Nikt nie trafi już do zespołu bez swojej zgody — osoba dodana po adresie e-mail zobaczy zaproszenie na stronie głównej i sama zdecyduje, czy dołączyć",
        en: "Nobody ends up in a team without agreeing any more — a person added by e-mail sees an invitation on the home page and decides whether to join",
      },
      {
        pl: "Zaproszenia, które już czekały, też trzeba teraz przyjąć. Nie wysyłamy e-maili, więc daj znać osobom, które zapraszasz",
        en: "Invitations that were already waiting now have to be accepted too. We do not send e-mails, so let the people you invite know",
      },
      {
        pl: "W ustawieniach zespołu widać, kto jeszcze nie odpowiedział na zaproszenie. Dołączanie przez link działa jak dotąd",
        en: "The team settings show who has not answered an invitation yet. Joining with a link works as before",
      },
      {
        pl: "Przeciągane karty i grupy mają teraz mały, wyraźny podgląd, a przy grupie widać cały stos",
        en: "Dragged cards and groups now have a small, clear preview, and a group shows up as a whole stack",
      },
    ],
  },
  {
    version: "1.35.0",
    title: {
      pl: "Reakcje i angielska wersja",
      en: "Reactions and an English version",
    },
    changes: [
      {
        pl: "Podczas grupowania i dyskusji możesz reagować na żywo — pomidorem, różą, +1, oklaskami, konfetti albo zaciętą płytą, gdy rozmowa kręci się w kółko",
        en: "You can now react live during grouping and the discussion — with a tomato, a rose, +1, applause, confetti or a stuck record when the talk goes round in circles",
      },
      {
        pl: "Pomidorem i różą trafisz w konkretną kartę albo osobę — przeciągnij i rzuć lub wyceluj klawiszem R",
        en: "Tomatoes and roses can hit a specific card or person — drag and throw them, or aim with the R key",
      },
      {
        pl: "Gdy cały zespół w kilka sekund wybierze tę samą reakcję, efekt zajmie cały ekran",
        en: "When the whole team picks the same reaction within a few seconds, it takes over the whole screen",
      },
      {
        pl: "Reakcje możesz ukryć w ustawieniach",
        en: "You can hide the reactions in the settings",
      },
      {
        pl: "Aplikacja jest teraz dostępna także po angielsku — domyślnie używa języka przeglądarki, a zmienisz go w ustawieniach",
        en: "The app is now available in English too — it follows the language of your browser, and you can change it in the settings",
      },
    ],
  },
  {
    version: "1.34.0",
    title: { pl: "Rozgrzewki na telewizorze", en: "Warm-ups on TV" },
    changes: [
      {
        pl: "Rozgrzewki to teraz osiem minigier wbudowanych w retro — prowadzący losuje kanał, a cały zespół gra jednocześnie myszką, palcem albo na klawiaturze",
        en: "Warm-ups are now eight minigames built into the retro — the facilitator draws a channel and the whole team plays at once with a mouse, a finger or the keyboard",
      },
      {
        pl: "Swój głos możesz cofnąć także z karty, która trafiła do grupy",
        en: "You can now also take back your vote from a card that ended up in a group",
      },
      {
        pl: "Usunięcie głównej karty z grupy nie chowa już pozostałych, a zmiany nazw i kolejności kolumn nie giną",
        en: "Deleting the main card of a group no longer hides the others, and changes to the names and order of columns no longer get lost",
      },
      {
        pl: "Zadania na tablicy mają stałą kolejność — od najstarszego — i nie zmieniają miejsca po edycji",
        en: "Tasks on the board keep a fixed order — oldest first — and stay where they are after an edit",
      },
    ],
  },
  {
    version: "1.33.0",
    title: {
      pl: "Kasety w archiwum i nowy stół do Pokera",
      en: "Tapes in the archive and a new Poker table",
    },
    changes: [
      {
        pl: "Archiwum wygląda teraz jak kolekcja kaset — na każdej zobaczysz datę retro oraz liczbę kart, tematów i głosów",
        en: "The archive now looks like a collection of tapes — each one shows the date of the retro and the number of cards, topics and votes",
      },
      {
        pl: "Podsumowanie retro zachowuje karty i action pointy z chwili zakończenia, więc późniejsze zmiany na tablicy już go nie zmienią",
        en: "The retro summary keeps the cards and action points as they were when the retro ended, so later changes on the board no longer affect it",
      },
      {
        pl: "W podsumowaniu nowych retrospektyw sprawdzisz też, kto na nich był",
        en: "Summaries of new retrospectives also show who was there",
      },
      {
        pl: "W Pokerze siedzicie wokół stołu, a po odkryciu kart od razu widać najczęstszy wybór i rozrzut głosów, a w taliach liczbowych także średnią",
        en: "In Poker you now sit around a table, and once the cards are revealed you see the most common pick and the spread of votes right away, plus the average in decks with numbers",
      },
      { pl: "Wróciło animowane tło", en: "The animated background is back" },
    ],
  },
  {
    version: "1.30.0",
    title: { pl: "Własne talie w Pokerze", en: "Your own decks in Poker" },
    changes: [
      {
        pl: "Każdy zespół może dodać własną talię kart do Planning Pokera — wystarczy podać nazwę i karty oddzielone przecinkami",
        en: "Every team can add its own deck to Planning Poker — just enter a name and the cards, separated by commas",
      },
      {
        pl: "Talie zespołu można edytować i usuwać, a zmiany od razu widzą wszyscy przy stole",
        en: "Team decks can be edited and deleted, and everyone at the table sees the changes right away",
      },
      {
        pl: "Poker zapamiętuje ostatnio wybraną talię zespołu i używa jej przy kolejnych wejściach",
        en: "Poker remembers which of your team's decks was used last and starts with it next time",
      },
    ],
  },
  {
    version: "1.28.0",
    title: { pl: "Planning Poker", en: "Planning Poker" },
    changes: [
      {
        pl: "Dodaliśmy Planning Poker do zespołów — wybierz talię kart i głosuj na estymację",
        en: "We added Planning Poker to teams — pick a deck and vote on estimates",
      },
      {
        pl: "Karty uczestników są synchronizowane na żywo i można je wspólnie odkryć przy stole",
        en: "Everyone's cards are synced live and can be revealed together at the table",
      },
      {
        pl: "Odświeżyliśmy wygląd zespołów i retrospektyw",
        en: "We gave teams and retrospectives a fresh look",
      },
      {
        pl: "Retrospektywę możesz rozpocząć od opcjonalnej rozgrzewki — wybierz ją wcześniej lub wylosuj wspólnie z zespołem",
        en: "You can start a retrospective with an optional warm-up — pick one beforehand or draw it together with your team",
      },
    ],
  },
  {
    version: "1.27.0",
    title: { pl: "Edycja kolumn", en: "Editing columns" },
    changes: [
      {
        pl: "Kolumny możesz teraz edytować także podczas trwania retrospektywy",
        en: "You can now edit columns during a retrospective too",
      },
      {
        pl: "Gdy ktoś rozpocznie retrospektywę, pozostali członkowie zespołu zobaczą powiadomienie z możliwością szybkiego dołączenia",
        en: "When someone starts a retrospective, the rest of the team gets a notification with a quick way to join",
      },
    ],
  },
  {
    version: "1.26.0",
    title: { pl: "Co nowego?", en: "What's new?" },
    changes: [
      {
        pl: "Od teraz przy aktualizacjach zobaczysz co zmieniło się w retromachinie",
        en: "From now on, every update shows you what has changed in Retromachine",
      },
      {
        pl: "Aktywne retrospektywy są teraz odporne na restart usługi",
        en: "Active retrospectives now survive a restart of the service",
      },
    ],
  },
];

export function isNewerVersion(current: string, previous: string): boolean {
  if (!/^\d+\.\d+\.\d+$/.test(previous)) return false;
  const next = current.split(".").map(Number);
  const last = previous.split(".").map(Number);
  for (let index = 0; index < 3; index++) {
    if (next[index] !== last[index]) return next[index] > last[index];
  }
  return false;
}
