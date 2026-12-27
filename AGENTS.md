# Repository Guidelines

## Project Structure & Module Organization

This is an npm workspaces monorepo coordinated by Turborepo.

- `apps/web/`: React/Vite frontend. UI lives in `src/components`, screens in `src/views`, state in `src/context` and `src/store`, and media in `src/assets`.
- `apps/api/`: NestJS backend. Features live in `src/<feature>` with controllers, services, modules, gateways, and converters. Prisma schema and migrations are in `apps/api/prisma`.
- `packages/shared/`: contracts and domain types shared by both apps.
- `apps/web/e2e/`: Playwright specs, fixtures, helpers, and page objects.
- `apps/web/src/i18n/`: Polish and English texts. Never hard-code a text that a user can see; follow `docs/i18n.md`.
- `docs/`: project-maintenance documentation.

Keep feature code in its owning workspace; put cross-app contracts in `packages/shared` rather than duplicating types.

## Build, Test, and Development Commands

Use Node 26+ (see `.nvmrc`) and npm 11. Copy `.env.template` to `.env` before local development.

- `npm ci`: install lockfile-defined dependencies.
- `docker compose -f .docker/docker-compose.local.yaml up retro-postgres -d`: start PostgreSQL locally.
- `npm run dev`: run all services; the web app uses `http://localhost:8080`.
- `npm run build`: generate Prisma artifacts and build all workspaces.
- `npm test`: run workspace test tasks, including Playwright end-to-end tests.
- `npm test --workspace=api`: run backend unit tests (wraps Jest with `--experimental-vm-modules`, needed for the ESM-only NestJS 12 packages).
- `npm run test:unit --workspace=web`: run web unit tests (Vitest), such as the check that no translation is missing.
- `npm run test:db --workspace=api`: run backend tests against the migrated local database.
- `npm run typecheck --workspace=api` (or `web`): check types, with backend specs and stories included. Rebuild `packages/shared` first if it changed.
- `npm run format`: apply Biome formatting, import organization, and lint fixes.
- `npm run storybook --workspace=web`: launch the component catalog on port 6006.
- `npx react-doctor apps/web --scope changed --base origin/main --verbose`: check React code changed on the branch. The Husky `pre-push` hook runs it automatically; fix or justify its findings before pushing.

## Coding Style & Naming Conventions

Write TypeScript with two-space indentation and let Biome enforce formatting and lint rules. Prefer typed interfaces over `any`; resolve warnings for non-null assertions and hook dependencies. Use `PascalCase` for React components and classes, `camelCase` for functions and variables, `useX` for hooks, and feature-oriented filenames such as `retro.gateway.ts`. Follow established suffixes such as `.controller.ts`, `.service.ts`, and `.converter.ts`.

## Testing Guidelines

Backend Jest tests live beside source as `*.spec.ts` and use no database. What only PostgreSQL can check (constraints, transactions, row order) goes to `apps/api/test/db/*.db-spec.ts`. Playwright tests use `apps/web/e2e/*.spec.ts`; reusable interactions belong in page objects or helpers. Add regression coverage for changed behavior, including relevant failure cases. No numeric coverage threshold is enforced. Playwright needs only the local database (migrated with `npm run migrate:deploy --workspace=api`) and `.env` with `JWT_SECRET`: the `firstUser` and `secondUser` fixtures create users and their sessions directly in a local database, so no Google sign-in is involved. Every test gets new users, so tests must not depend on each other: CI runs them in parallel. Run the suite with `npm test --workspace=web` (it starts the dev servers with API rate limiting disabled) and remove leftover test users and teams with `npm run test:cleanup --workspace=web`.

## Continuous Integration

- `ci.yml` checks pull requests in parallel jobs: `checks` (Biome, types, unit and database tests, run at once by Turborepo) and `e2e` (Playwright, split into shards by the `matrix`). A push to `main` skips them when the same files have already passed in a pull request.
- `.github/actions/setup` installs Node.js and the dependencies, and starts PostgreSQL. Use it in every job that needs them.
- A new check of a workspace is a script plus an entry in its `turbo.json` that names what must run before it; add it to the `turbo run` command in `ci.yml`.
- `images.yml` builds and starts the production images when their dependencies change. `deploy.yaml` builds the images of a release while it waits for the approval; only an approved release becomes `latest`.

## Commit & Pull Request Guidelines

Use Conventional Commits: `feat: add archive filter` or `fix(api): reject expired invite`. Husky and commitlint validate messages. Keep commits focused. Pull requests should explain the change and verification, link issues, call out migrations or environment changes, and include screenshots for visible UI changes. Ensure Biome, builds, React Doctor, and relevant tests pass before review.
