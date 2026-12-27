import type React from "react";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router";

/** Keeps the language and the title of the page the same as its texts. */
export const PageLanguage: React.FC = () => {
  const { t, i18n } = useTranslation(["common", "privacy"]);
  const { pathname } = useLocation();
  const language = i18n.language;
  const title =
    pathname === "/privacy" ? t("privacy:pageTitle") : t("common:pageTitle");

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = title;
  }, [language, title]);

  return null;
};
