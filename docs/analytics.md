# Analytics

The web app reports page views and a few product events to Google Analytics 4,
only in production and only after the user agrees in the cookie banner.

## Turning it on

1. Create a GA4 property with a web data stream for `https://retromachine.eu`.
2. In the data stream, turn **Enhanced measurement off**. This is required:
   its automatic events (outbound clicks, forms, history changes) are collected
   by Google's script itself and can contain real links with team, retro or
   invite identifiers.
3. Set **Data retention** to 14 months and leave Google signals off. The privacy
   policy (`PrivacyPolicyView.tsx`) promises both.
4. Add the measurement id as the repository **variable** (not a secret)
   `RETRO_WEB_GA_MEASUREMENT_ID` in GitHub Actions and publish a release.

The id is compiled in: `deploy.yaml` passes it to the image build and
`vite.config.ts` writes it to a `ga-measurement-id` meta tag. Setting it on the
running container does nothing. Without the tag there is no banner and no script,
which is the case for the dev server, end-to-end tests and Storybook.

## Consent

- Nothing is loaded from Google before the user accepts.
- The decision is kept in `localStorage` (`retromachina:analytics-consent`) and
  survives signing out. It can be changed in the settings dialog, in the landing
  page footer and in the privacy policy.
- Withdrawing consent stops reporting and deletes the `_ga*` cookies.

## What is sent

- `page_view` with a route template such as `/retro/:retroId/vote`. Templates are
  listed in `apps/web/src/analytics/routes.ts`; add new routes there, otherwise
  they are reported as `/404`. Query strings (including `utm_*`) are dropped.
- `login`, `team_created`, `team_joined`, `retro_started` and `retro_ended`,
  without parameters.

Never send ids, names, e-mails, card or task content, or invite keys. When you
change what is collected, update the privacy policy too.
