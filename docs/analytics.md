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
- The decision is kept in `localStorage` and a cookie (`retromachina:analytics-consent`),
  so that it also applies on the subdomains of organizations, and survives signing out. It can be changed in the settings dialog, in the landing
  page footer and in the privacy policy.
- Withdrawing consent stops reporting and deletes the `_ga*` cookies.

## What is sent

### Screens

`page_view` carries a route template such as `/retro/:retroId/vote`. Templates are
listed in `apps/web/src/analytics/routes.ts`; add new routes there, otherwise
they are reported as `/404`.

- `/` is the landing page that guests see. Signed-in users get their teams at the
  same address, which is reported as `/home`. Until 1.35.0 both were `/`.
- `/retro/:retroId` is the moment before the app knows the stage of the retro. To
  count people in a retro, use `retro_joined`. Until 1.35.0 everyone who entered
  was also reported on `/retro/:retroId/reflection`, whatever the stage.
- Query strings are dropped, except for `utm_source`, `utm_medium` and
  `utm_campaign`, which go with the first page view. A value must be a label of at
  most 50 letters, digits, `_`, `.` or `-`; others are dropped.

### Events

`apps/web/src/analytics/events.ts` is the list of events and the values that
their parameters can have.

| Event | Parameters | When |
| --- | --- | --- |
| `cta_clicked` | `placement` | a sign-in link on the landing page is clicked |
| `sign_up` | | the first sign-in, which creates the account |
| `login` | | every next sign-in |
| `team_created`, `team_joined` | | |
| `invite_copied` | `placement` | the invitation link is copied |
| `retro_started` | `warmup`, `template`, `columns` | `template` is an id from `RetroTemplate.service.ts`, or `custom` after any change to the column names or order |
| `retro_joined` | `stage` | each person who opens a retro, again after a reload |
| `retro_stage_changed` | `stage` | once for the team, also when going back |
| `retro_ended` | `participants`, `cards`, `action_points` | once for the team; not sent when the server closes an abandoned retro |
| `warmup_played` | `game` | once for the team, every time a game starts |
| `reaction_used` | `reaction` | once in a retro for each person and kind |
| `poker_revealed` | `deck`, `participants` | once a round; `deck` is `custom` for decks made by teams |
| `task_created`, `task_moved` | | on the board of a team |
| `note_added` | | |
| `slot_machine_drawn` | `placement` | |
| `vinyl_played` | | |
| `error_shown` | `error` | something failed and the user was told about it |

Google Analytics shows parameters in reports only after they are registered in
**Admin > Custom definitions**, and only for events sent since then:

- custom dimensions (event scope): `placement`, `warmup`, `template`, `stage`,
  `game`, `reaction`, `deck`, `error`
- custom metrics (event scope, standard unit): `columns`, `participants`, `cards`,
  `action_points`

Only people who agreed are counted. For exact numbers of accounts, teams and
retros ask the database.

### Adding an event

Add it to `AnalyticsEvents` and call `trackEvent`. Errors go through `showError`.
Parameters are counts or values from a closed list, never a `string`. Never send
ids, names, e-mails, card or task content, or invite keys. When you change what is
collected, update the privacy policy too (`sections.dataTypes.statistics` in
`apps/web/src/i18n/locales/*/privacy.ts`).
