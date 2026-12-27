import type { TFunction } from "i18next";
import type { RetroPerson } from "shared/model/retro/retro.response";

/** The nick is missing only when the account no longer exists. */
export const getPersonName = (person: RetroPerson, t: TFunction<"archive">) =>
  person.nick ?? t("summary.unknownPerson");
