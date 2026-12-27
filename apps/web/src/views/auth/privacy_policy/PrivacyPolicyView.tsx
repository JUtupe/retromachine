/** biome-ignore-all lint: ignore everything on privacy policy */
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router";
import { CookieSettingsButton } from "@/components/organisms/cookie_consent/CookieSettingsButton";

/** In the order of the headings, which have the ids p1, p2, … */
const SECTIONS = [
  "definitions",
  "dataProtectionOfficer",
  "cookieTypes",
  "dataSecurity",
  "cookiePurposes",
  "dataPurposes",
  "externalCookies",
  "dataTypes",
  "dataAccess",
  "dataProcessing",
  "legalBases",
  "retention",
  "rights",
  "contact",
  "requirements",
  "externalLinks",
  "changes",
] as const;

const BROWSERS = {
  chrome: "Chrome",
  opera: "Opera",
  firefox: "FireFox",
  edge: "Edge",
  safari: "Safari",
  internetExplorer: "Internet Explorer 11",
} as const;

export const PrivacyPolicyView = () => {
  const { t } = useTranslation("privacy");

  return (
    <div className="privacy-page min-h-0 flex-1 overflow-y-auto bg-background">
      <header className="flex items-center gap-4 bg-walnut px-4 py-3 text-secondary-foreground">
        <Link to="/" className="font-harlow-solid-italic text-3xl">
          Retromachine
        </Link>
        <Link to="/" className="ml-auto text-sm underline">
          {t("backHome")}
        </Link>
      </header>
      <article className="mx-auto max-w-prose px-4 py-8 leading-relaxed [&_h1]:text-3xl [&_h1]:font-semibold [&_h2]:mt-10 [&_h2]:scroll-mt-4 [&_h2]:text-xl [&_h2]:font-semibold [&_a]:underline [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6">
        <h1>{t("title")}</h1>
        <nav
          aria-label={t("tableOfContents")}
          className="my-6 rounded-xl border-2 border-border bg-note p-4 text-sm"
        >
          <p className="m-0 mb-2 font-semibold">{t("tableOfContents")}</p>
          <ol className="m-0">
            {SECTIONS.map((section, index) => (
              <li key={section}>
                <a href={`#p${index + 1}`}>{t(`sections.${section}.title`)}</a>
              </li>
            ))}
          </ol>
        </nav>
        <p>
          <Trans t={t} i18nKey="intro.scope" />
        </p>
        <p>
          <Trans
            t={t}
            i18nKey="intro.terms"
            components={{ terms: <a href="https://retromachine.eu/privacy" /> }}
          />
        </p>

        <h2 id="p1">{t("sections.definitions.title")}</h2>
        <ul>
          {(
            [
              "website",
              "externalWebsite",
              "controller",
              "user",
              "device",
              "cookies",
              "gdpr",
              "personalData",
              "processing",
              "restriction",
              "profiling",
              "consent",
              "breach",
              "pseudonymisation",
              "anonymisation",
            ] as const
          ).map((key) => (
            <li key={key}>
              <p>
                <Trans t={t} i18nKey={`sections.definitions.${key}`} />
              </p>
            </li>
          ))}
        </ul>

        <h2 id="p2">{t("sections.dataProtectionOfficer.title")}</h2>
        <p>{t("sections.dataProtectionOfficer.notAppointed")}</p>
        <p>{t("sections.dataProtectionOfficer.contact")}</p>

        <h2 id="p3">{t("sections.cookieTypes.title")}</h2>
        <ul>
          {(["internal", "external", "session", "persistent"] as const).map(
            (key) => (
              <li key={key}>
                <p>
                  <Trans t={t} i18nKey={`sections.cookieTypes.${key}`} />
                </p>
              </li>
            ),
          )}
        </ul>

        <h2 id="p4">{t("sections.dataSecurity.title")}</h2>
        <ul>
          {(["storage", "internal", "external"] as const).map((key) => (
            <li key={key}>
              <p>
                <Trans t={t} i18nKey={`sections.dataSecurity.${key}`} />
              </p>
            </li>
          ))}
          <li>
            <div>
              <strong>{t("sections.dataSecurity.control.title")}</strong>
              <ul>
                <li>
                  <p>{t("sections.dataSecurity.control.settings")}</p>
                </li>
                <li>
                  <div>
                    <Trans
                      t={t}
                      i18nKey="sections.dataSecurity.control.disabling"
                      components={{
                        guide: (
                          <a
                            rel="external"
                            href="https://nety.pl/jak-wylaczyc-pliki-cookie/"
                          />
                        ),
                      }}
                    />
                    <ul>
                      {(Object.keys(BROWSERS) as (keyof typeof BROWSERS)[]).map(
                        (key) => (
                          <li key={key}>
                            <a
                              rel="nofollow external"
                              href={t(
                                `sections.dataSecurity.control.browserUrls.${key}`,
                              )}
                            >
                              <Trans
                                t={t}
                                i18nKey="sections.dataSecurity.control.browser"
                                values={{ browser: BROWSERS[key] }}
                              />
                            </a>
                          </li>
                        ),
                      )}
                    </ul>
                  </div>
                </li>
                <li>
                  <p>{t("sections.dataSecurity.control.deletion")}</p>
                </li>
              </ul>
            </div>
          </li>
          <li>
            <p>
              <Trans
                t={t}
                i18nKey="sections.dataSecurity.threats"
                components={{
                  guide: (
                    <a
                      rel="external"
                      href="https://nety.pl/cyberbezpieczenstwo/"
                    />
                  ),
                }}
              />
            </p>
          </li>
          <li>
            <p>
              <Trans t={t} i18nKey="sections.dataSecurity.personalData" />
            </p>
          </li>
        </ul>

        <h2 id="p5">{t("sections.cookiePurposes.title")}</h2>
        <ul id="cele">
          <li>{t("sections.cookiePurposes.access")}</li>
          <li>{t("sections.cookiePurposes.personalisation")}</li>
          <li>{t("sections.cookiePurposes.signIn")}</li>
          <li>{t("sections.cookiePurposes.statistics")}</li>
          <li>{t("sections.cookiePurposes.social")}</li>
        </ul>

        <h2 id="p6">{t("sections.dataPurposes.title")}</h2>
        <p>{t("sections.dataPurposes.voluntaryIntro")}</p>
        <ul>
          <li>
            {t("sections.dataPurposes.services")}
            <ul>
              <li>{t("sections.dataPurposes.account")}</li>
            </ul>
          </li>
          <li>{t("sections.dataPurposes.communication")}</li>
          <li>{t("sections.dataPurposes.legitimateInterest")}</li>
        </ul>

        <p>{t("sections.dataPurposes.automaticIntro")}</p>
        <ul>
          <li>{t("sections.dataPurposes.statistics")}</li>
          <li>{t("sections.dataPurposes.security")}</li>
        </ul>

        <h2 id="p7">{t("sections.externalCookies.title")}</h2>
        <p id="zewinfo">{t("sections.externalCookies.partners")}</p>
        <ul id="zewnetrzne">
          <li>
            <strong>{t("sections.externalCookies.statistics")}</strong>
            <ul>
              <li>
                <a
                  rel="nofollow external"
                  href={t("sections.externalCookies.googlePolicyUrl")}
                >
                  Google Analytics
                </a>
              </li>
            </ul>
          </li>
        </ul>

        <p>
          <Trans
            t={t}
            i18nKey="sections.externalCookies.script"
            components={{ code: <code /> }}
          />
        </p>
        <p>{t("sections.externalCookies.consent")}</p>
        <p>
          <CookieSettingsButton className="cursor-pointer underline" />
        </p>

        <p>{t("sections.externalCookies.thirdParties")}</p>

        <h2 id="p8">{t("sections.dataTypes.title")}</h2>
        <p>{t("sections.dataTypes.intro")}</p>
        <p>
          <strong>{t("sections.dataTypes.automatic")}</strong>
        </p>
        <ul>
          <li>{t("sections.dataTypes.ipAddress")}</li>
        </ul>

        <p>
          <strong>{t("statisticalData")}</strong>
        </p>
        <ul>
          {(
            [
              "browserId",
              "browser",
              "device",
              "resolution",
              "location",
              "screens",
              "time",
              "referrer",
              "events",
            ] as const
          ).map((key) => (
            <li key={key}>{t(`sections.dataTypes.statistics.${key}`)}</li>
          ))}
        </ul>
        <p>{t("sections.dataTypes.notShared")}</p>

        <p>
          <strong>{t("sections.dataTypes.registration")}</strong>
        </p>
        <ul>
          <li>{t("sections.dataTypes.account.name")}</li>
          <li>{t("sections.dataTypes.account.email")}</li>
          <li>{t("sections.dataTypes.account.avatar")}</li>
          <li>{t("sections.dataTypes.account.ipAddress")}</li>
        </ul>

        <h2 id="p9">{t("sections.dataAccess.title")}</h2>
        <p>{t("sections.dataAccess.recipient")}</p>
        <p>{t("sections.dataAccess.processors")}</p>
        <ul>
          <li>{t("sections.dataAccess.hetzner")}</li>
          <li>{t("sections.dataAccess.amazon")}</li>
          <li>{t("sections.dataAccess.google")}</li>
        </ul>

        <h2 id="p10">{t("sections.dataProcessing.title")}</h2>
        <p>
          <strong>{t("voluntaryData")}</strong>
        </p>
        <ul>
          <li>{t("sections.dataProcessing.transfer")}</li>
          <li>{t("sections.dataProcessing.profiling")}</li>
          <li>{t("sections.dataProcessing.resale")}</li>
        </ul>

        <p>
          <strong>{t("statisticalData")}</strong>
        </p>

        <ul>
          <li>{t("sections.dataProcessing.statisticsTransfer")}</li>
          <li>{t("sections.dataProcessing.statisticsProfiling")}</li>
          <li>{t("sections.dataProcessing.statisticsResale")}</li>
        </ul>

        <h2 id="p11">{t("sections.legalBases.title")}</h2>
        <p>{t("sections.legalBases.intro")}</p>

        <ul>
          <li>
            {t("sections.legalBases.gdpr")}
            <ul>
              {(["consent", "contract", "legitimateInterest"] as const).map(
                (key) => (
                  <li key={key}>
                    <Trans
                      t={t}
                      i18nKey={`sections.legalBases.${key}`}
                      components={{ small: <small /> }}
                    />
                  </li>
                ),
              )}
            </ul>
          </li>
          <li>{t("sections.legalBases.personalDataAct")}</li>
          <li>{t("sections.legalBases.electronicCommunicationsAct")}</li>
          <li>{t("sections.legalBases.copyrightAct")}</li>
        </ul>

        <h2 id="p12">{t("sections.retention.title")}</h2>
        <p>
          <strong>{t("voluntaryData")}</strong>
        </p>
        <p>{t("sections.retention.period")}</p>
        <p>{t("sections.retention.exception")}</p>
        <p>
          <strong>{t("statisticalData")}</strong>
        </p>
        <p>{t("sections.retention.statistics")}</p>

        <h2 id="p13">{t("sections.rights.title")}</h2>
        <p>{t("sections.rights.intro")}</p>
        <ul>
          {(
            [
              "access",
              "rectification",
              "erasure",
              "restriction",
              "portability",
              "objection",
              "complaint",
            ] as const
          ).map((key) => (
            <li key={key}>
              <p>
                <Trans t={t} i18nKey={`sections.rights.${key}`} />
              </p>
            </li>
          ))}
        </ul>

        <h2 id="p14">{t("sections.contact.title")}</h2>
        <p>{t("sections.contact.intro")}</p>
        <ul>
          <li>
            <p>
              <Trans t={t} i18nKey="sections.contact.email" />
            </p>
          </li>
        </ul>

        <h2 id="p15">{t("sections.requirements.title")}</h2>
        <ul>
          <li>
            <p>{t("sections.requirements.malfunctions")}</p>
          </li>
          <li>
            <p>{t("sections.requirements.liability")}</p>
          </li>
        </ul>

        <h2 id="p16">{t("sections.externalLinks.title")}</h2>
        <p>{t("sections.externalLinks.text")}</p>

        <h2 id="p17">{t("sections.changes.title")}</h2>
        <ul>
          <li>
            <p>{t("sections.changes.anonymousData")}</p>
          </li>
          <li>
            <p>{t("sections.changes.personalData")}</p>
          </li>
          <li>
            <p>{t("sections.changes.publication")}</p>
          </li>
          <li>
            <p>{t("sections.changes.effectiveDate")}</p>
          </li>
        </ul>
      </article>
    </div>
  );
};
