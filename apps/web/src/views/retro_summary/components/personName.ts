import type { RetroPerson } from "shared/model/retro/retro.response";

/** The nick is missing only when the account no longer exists. */
export const getPersonName = (person: RetroPerson) =>
  person.nick ?? "Nieznana osoba";
