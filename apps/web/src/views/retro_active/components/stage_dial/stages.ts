import {
  getNextStage,
  getPreviousStage,
  type RoomState,
} from "shared/model/retro/stages";

type StageInfo = {
  name: string;
  you: string;
  facilitator: string;
  tip: string;
};

/** Stage names and the help shown under the "?" of the stage dial. */
export const STAGE_INFO: Record<RoomState, StageInfo> = {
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
    facilitator: "Może przestawiać karty całego zespołu i kolejność kolumn.",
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
};

/** Tooltips of the toolbar arrows, e.g. "Dalej: Grupowanie". */
export function navigationLabels(roomState: RoomState) {
  if (roomState === "discuss") {
    return { next: "Następny temat", prev: "Poprzedni temat" };
  }
  const next = getNextStage(roomState);
  const previous = getPreviousStage(roomState, true);
  return {
    next: `Dalej: ${next ? STAGE_INFO[next].name : "następny etap"}`,
    prev: `Wróć: ${previous ? STAGE_INFO[previous].name : "poprzedni etap"}`,
  };
}
