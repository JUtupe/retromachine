import { Trans, useTranslation } from "react-i18next";
import { Link, type LinkProps } from "react-router";
import { trackEvent } from "@/analytics/analytics";
import type { AnalyticsEvents } from "@/analytics/events";
import DyskusjaActionPointyImage from "@/assets/images/hero/dyskusja-action-pointy.webp?url";
import DyskusjaActionPointyNocImage from "@/assets/images/hero/dyskusja-action-pointy-noc.webp?url";
import GlosowanieImage from "@/assets/images/hero/glosowanie.webp?url";
import GramofonImage from "@/assets/images/hero/gramofon.webp?url";
import LosowankoImage from "@/assets/images/hero/losowanko.webp?url";
import PlanningPokerImage from "@/assets/images/hero/planning-poker.webp?url";
import RefleksjaPrywatnaImage from "@/assets/images/hero/refleksja-prywatna.webp?url";
import RozgrzewkaTelewizorImage from "@/assets/images/hero/rozgrzewka-telewizor.webp?url";
import TablicaZadanImage from "@/assets/images/hero/tablica-zadan.webp?url";
import { CookieSettingsButton } from "@/components/organisms/cookie_consent/CookieSettingsButton";

const SignInLink = ({
  placement,
  ...props
}: Omit<LinkProps, "to"> & AnalyticsEvents["cta_clicked"]) => (
  <Link
    {...props}
    to="/signin"
    onClick={() => trackEvent("cta_clicked", { placement })}
  />
);

export const HeroTopBar = () => {
  const { t } = useTranslation("hero");

  return (
    <header className="hm-top">
      <div className="hm-wrap">
        <Link className="hm-logo hm-script" to="/" aria-label={t("home")}>
          Retromachine
        </Link>
        <nav className="hm-nav" aria-label={t("nav.label")}>
          <a href="#jak-to-dziala">{t("nav.howItWorks")}</a>
          <a href="#funkcje">{t("nav.features")}</a>
          <a href="#planning-poker">{t("nav.planningPoker")}</a>
          <a href="#faq">{t("nav.faq")}</a>
        </nav>
        <div className="hm-top-cta">
          <SignInLink className="hm-btn hm-btn--ghost" placement="top_bar">
            {t("signIn")}
          </SignInLink>
          <SignInLink className="hm-btn hm-btn--primary" placement="top_bar">
            {t("startFree")}
          </SignInLink>
        </div>
      </div>
    </header>
  );
};

export const HeroIntro = () => {
  const { t } = useTranslation("hero");

  return (
    <div className="hm-hero">
      <div className="hm-wrap">
        <div className="hm-hero-copy">
          <span className="hm-eyebrow">{t("intro.eyebrow")}</span>
          <h1>
            <Trans t={t} i18nKey="intro.title" components={{ em: <em /> }} />
          </h1>
          <p className="hm-lead">{t("intro.lead")}</p>
          <div className="hm-ctas">
            <SignInLink className="hm-btn hm-btn--primary" placement="intro">
              {t("startRetro")}
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </SignInLink>
            <a className="hm-btn hm-btn--ghost" href="#jak-to-dziala">
              {t("intro.seeHow")}
            </a>
          </div>
          <p className="hm-micro">{t("intro.signInNote")}</p>
        </div>

        <figure className="hm-cabinet">
          <span className="hm-knob" aria-hidden></span>
          <img
            src={GlosowanieImage}
            width="1600"
            height="1000"
            fetchPriority="high"
            alt={t("intro.imageAlt")}
          />
          <figcaption className="hm-dial">
            <ol aria-label={t("stages.label")}>
              <li>{t("stages.warmup")}</li>
              <li>{t("stages.reflection")}</li>
              <li>{t("stages.grouping")}</li>
              <li aria-current="step">{t("stages.votingNow")}</li>
              <li>{t("stages.discussion")}</li>
            </ol>
            <span
              className="hm-num"
              role="timer"
              aria-label={t("intro.timeLeft")}
            >
              02:30
            </span>
          </figcaption>
        </figure>
      </div>
    </div>
  );
};

export const HeroStrip = () => {
  const { t } = useTranslation("hero");

  return (
    <div className="hm-strip">
      <div className="hm-wrap">
        <ul>
          <li>{t("strip.browser")}</li>
          <li>{t("strip.facilitator")}</li>
          <li>
            <span>
              <Trans
                t={t}
                i18nKey="strip.templates"
                components={{ num: <span className="hm-num" /> }}
              />
            </span>
          </li>
          <li>{t("strip.themes")}</li>
        </ul>
      </div>
    </div>
  );
};

export const HowItWorksSection = () => {
  const { t } = useTranslation("hero");

  return (
    <section className="hm-section" id="jak-to-dziala" aria-labelledby="hm-how">
      <div className="hm-wrap">
        <p className="hm-kicker" aria-hidden>
          {t("howItWorks.kicker")}
        </p>
        <h2 id="hm-how">{t("howItWorks.title")}</h2>
        <p className="hm-section-lead">{t("howItWorks.lead")}</p>

        <ol className="hm-steps">
          <li>
            <span className="hm-num">01</span>
            <h3>{t("stages.warmup")}</h3>
            <p>{t("howItWorks.steps.warmup")}</p>
          </li>
          <li>
            <span className="hm-num">02</span>
            <h3>{t("howItWorks.steps.reflectionTitle")}</h3>
            <p>{t("howItWorks.steps.reflection")}</p>
          </li>
          <li>
            <span className="hm-num">03</span>
            <h3>{t("stages.grouping")}</h3>
            <p>{t("howItWorks.steps.grouping")}</p>
          </li>
          <li className="hm-now">
            <span className="hm-num">04</span>
            <h3>{t("stages.voting")}</h3>
            <p>{t("howItWorks.steps.voting")}</p>
          </li>
          <li>
            <span className="hm-num">05</span>
            <h3>{t("stages.discussion")}</h3>
            <p>
              <Trans
                t={t}
                i18nKey="howItWorks.steps.discussion"
                components={{ num: <span className="hm-num" /> }}
              />
            </p>
          </li>
          <li>
            <span className="hm-num">06</span>
            <h3>{t("howItWorks.steps.actionPointsTitle")}</h3>
            <p>{t("howItWorks.steps.actionPoints")}</p>
          </li>
        </ol>

        <div className="hm-rows">
          <div className="hm-row">
            <div className="hm-row-copy">
              <p className="hm-kicker">{t("stages.warmup")}</p>
              <h3>{t("howItWorks.warmup.title")}</h3>
              <p>{t("howItWorks.warmup.text")}</p>
            </div>
            <figure className="hm-shot">
              <img
                src={RozgrzewkaTelewizorImage}
                width="1600"
                height="1000"
                loading="lazy"
                decoding="async"
                alt={t("howItWorks.warmup.imageAlt")}
              />
              <figcaption>{t("howItWorks.warmup.caption")}</figcaption>
            </figure>
          </div>

          <div className="hm-row hm-row--flip">
            <div className="hm-row-copy">
              <p className="hm-kicker">{t("stages.reflection")}</p>
              <h3>{t("howItWorks.reflection.title")}</h3>
              <p>{t("howItWorks.reflection.text")}</p>
              <ul className="hm-checks">
                <li>
                  <Trans
                    t={t}
                    i18nKey="howItWorks.reflection.columns"
                    components={{ num: <span className="hm-num" /> }}
                  />
                </li>
                <li>{t("howItWorks.reflection.ready")}</li>
                <li>{t("howItWorks.reflection.notes")}</li>
              </ul>
            </div>
            <figure className="hm-shot">
              <img
                src={RefleksjaPrywatnaImage}
                width="1600"
                height="1000"
                loading="lazy"
                decoding="async"
                alt={t("howItWorks.reflection.imageAlt")}
              />
              <figcaption>{t("howItWorks.reflection.caption")}</figcaption>
            </figure>
          </div>

          <div className="hm-row">
            <div className="hm-row-copy">
              <p className="hm-kicker">{t("stages.discussion")}</p>
              <h3>{t("howItWorks.discussion.title")}</h3>
              <p>{t("howItWorks.discussion.text")}</p>
            </div>
            <figure className="hm-shot">
              <img
                src={DyskusjaActionPointyImage}
                width="1600"
                height="1000"
                loading="lazy"
                decoding="async"
                alt={t("howItWorks.discussion.imageAlt")}
              />
              <figcaption>{t("howItWorks.discussion.caption")}</figcaption>
            </figure>
          </div>
        </div>
      </div>
    </section>
  );
};

export const BoardSection = () => {
  const { t } = useTranslation("hero");

  return (
    <section className="hm-section hm-band" aria-labelledby="hm-board">
      <div className="hm-wrap">
        <div className="hm-row hm-row--flip">
          <div className="hm-row-copy">
            <p className="hm-kicker">{t("board.kicker")}</p>
            <h2 id="hm-board">{t("board.title")}</h2>
            <p>{t("board.text")}</p>
            <ul className="hm-checks">
              <li>{t("board.columns")}</li>
              <li>{t("board.owner")}</li>
              <li>{t("board.filter")}</li>
            </ul>
          </div>
          <figure className="hm-shot">
            <img
              src={TablicaZadanImage}
              width="1600"
              height="1000"
              loading="lazy"
              decoding="async"
              alt={t("board.imageAlt")}
            />
            <figcaption>{t("board.caption")}</figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
};

export const FeaturesSection = () => {
  const { t } = useTranslation("hero");

  return (
    <section className="hm-section" id="funkcje" aria-labelledby="hm-more">
      <div className="hm-wrap">
        <p className="hm-kicker">{t("features.kicker")}</p>
        <h2 id="hm-more">{t("features.title")}</h2>
        <p className="hm-section-lead">{t("features.lead")}</p>

        <div className="hm-grid">
          <article className="hm-tile hm-tile--wide" id="planning-poker">
            <div className="hm-tile-media">
              <img
                src={PlanningPokerImage}
                width="1600"
                height="1000"
                loading="lazy"
                decoding="async"
                alt={t("features.planningPoker.imageAlt")}
              />
            </div>
            <div className="hm-tile-body">
              <span className="hm-tag">{t("features.planningPoker.tag")}</span>
              <h3>{t("features.planningPoker.title")}</h3>
              <p>{t("features.planningPoker.text")}</p>
            </div>
          </article>
          <article className="hm-tile">
            <div className="hm-tile-media">
              <img
                src={LosowankoImage}
                width="1100"
                height="950"
                loading="lazy"
                decoding="async"
                alt={t("features.slotMachine.imageAlt")}
              />
            </div>
            <div className="hm-tile-body">
              <span className="hm-tag">{t("features.slotMachine.tag")}</span>
              <h3>{t("features.slotMachine.title")}</h3>
              <p>{t("features.slotMachine.text")}</p>
            </div>
          </article>
          <article className="hm-tile">
            <div className="hm-tile-media">
              <img
                src={GramofonImage}
                width="900"
                height="733"
                loading="lazy"
                decoding="async"
                alt={t("features.gramophone.imageAlt")}
              />
            </div>
            <div className="hm-tile-body">
              <span className="hm-tag">{t("features.gramophone.tag")}</span>
              <h3>{t("features.gramophone.title")}</h3>
              <p>{t("features.gramophone.text")}</p>
            </div>
          </article>
          <article className="hm-tile hm-tile--text">
            <div className="hm-tile-body">
              <span className="hm-bigdigit">21</span>
              <h3>{t("features.templates.title")}</h3>
              <p>{t("features.templates.text")}</p>
            </div>
          </article>
          <article className="hm-tile hm-tile--text">
            <div className="hm-tile-body">
              <span className="hm-tag">{t("features.notes.tag")}</span>
              <h3>{t("features.notes.title")}</h3>
              <p>{t("features.notes.text")}</p>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
};

export const NightSection = () => {
  const { t } = useTranslation("hero");

  return (
    <section className="hm-section hm-night" aria-labelledby="hm-night">
      <div className="hm-wrap">
        <div className="hm-row">
          <div className="hm-row-copy">
            <p className="hm-kicker">{t("night.kicker")}</p>
            <h2 id="hm-night">{t("night.title")}</h2>
            <p>{t("night.text")}</p>
            <div className="hm-ctas">
              <SignInLink className="hm-btn hm-btn--primary" placement="night">
                {t("night.tryFree")}
              </SignInLink>
            </div>
          </div>
          <figure className="hm-shot">
            <img
              src={DyskusjaActionPointyNocImage}
              width="1600"
              height="1000"
              loading="lazy"
              decoding="async"
              alt={t("night.imageAlt")}
            />
            <figcaption>{t("night.caption")}</figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
};

export const FaqSection = () => {
  const { t } = useTranslation("hero");

  return (
    <section className="hm-section" id="faq" aria-labelledby="hm-faq">
      <div className="hm-wrap hm-faq">
        <div>
          <p className="hm-kicker">{t("faq.kicker")}</p>
          <h2 id="hm-faq">{t("faq.title")}</h2>
          <p className="hm-section-lead">{t("faq.lead")}</p>
        </div>
        <div className="hm-faq-list">
          <details open>
            <summary>{t("faq.free.question")}</summary>
            <p>{t("faq.free.answer")}</p>
          </details>
          <details>
            <summary>{t("faq.invite.question")}</summary>
            <p>{t("faq.invite.answer")}</p>
          </details>
          <details>
            <summary>{t("faq.install.question")}</summary>
            <p>{t("faq.install.answer")}</p>
          </details>
          <details>
            <summary>{t("faq.cards.question")}</summary>
            <p>{t("faq.cards.answer")}</p>
          </details>
          <details>
            <summary>{t("faq.planningPoker.question")}</summary>
            <p>{t("faq.planningPoker.answer")}</p>
          </details>
          <details>
            <summary>{t("faq.actionPoints.question")}</summary>
            <p>{t("faq.actionPoints.answer")}</p>
          </details>
          <details>
            <summary>{t("faq.data.question")}</summary>
            <p>
              <Trans
                t={t}
                i18nKey="faq.data.answer"
                components={{ privacy: <Link to="/privacy" /> }}
              />
            </p>
          </details>
        </div>
      </div>
    </section>
  );
};

export const FinalCta = () => {
  const { t } = useTranslation("hero");

  return (
    <div className="hm-final">
      <div className="hm-wrap">
        <div className="hm-final-box">
          <p className="hm-kicker">{t("final.kicker")}</p>
          <h2>{t("final.title")}</h2>
          <p>{t("final.text")}</p>
          <div className="hm-ctas">
            <SignInLink className="hm-btn hm-btn--cream" placement="final">
              {t("startRetro")}
            </SignInLink>
            <a className="hm-btn hm-btn--ghost" href="#planning-poker">
              {t("final.seePlanningPoker")}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export const HeroFooter = () => {
  const { t } = useTranslation("hero");

  return (
    <footer className="hm-foot">
      <div className="hm-wrap">
        <div className="hm-foot-grid">
          <div className="hm-foot-brand">
            <Link className="hm-logo hm-script" to="/">
              Retromachine
            </Link>
            <p>{t("footer.about")}</p>
          </div>
          <nav aria-label={t("footer.product")}>
            <h3>{t("footer.product")}</h3>
            <ul>
              <li>
                <a href="#jak-to-dziala">{t("nav.howItWorks")}</a>
              </li>
              <li>
                <a href="#funkcje">{t("nav.features")}</a>
              </li>
              <li>
                <a href="#planning-poker">{t("footer.planningPoker")}</a>
              </li>
              <li>
                <a href="#faq">{t("nav.faq")}</a>
              </li>
            </ul>
          </nav>
          <nav aria-label={t("footer.account")}>
            <h3>{t("footer.account")}</h3>
            <ul>
              <li>
                <SignInLink placement="footer">{t("signIn")}</SignInLink>
              </li>
              <li>
                <SignInLink placement="footer">
                  {t("footer.createTeam")}
                </SignInLink>
              </li>
            </ul>
          </nav>
          <nav aria-label={t("footer.information")}>
            <h3>{t("footer.information")}</h3>
            <ul>
              <li>
                <Link to="/privacy">{t("footer.privacy")}</Link>
              </li>
              <li>
                <CookieSettingsButton />
              </li>
            </ul>
          </nav>
        </div>
        <div className="hm-foot-bottom">
          <span>
            © <span className="hm-num">2026</span> Retromachine
          </span>
          <span>retromachine.eu</span>
        </div>
      </div>
    </footer>
  );
};
