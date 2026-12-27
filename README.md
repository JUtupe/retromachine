# Retromachine

Cool app for retrospectives

## Commit Messages

This project uses [Conventional Commits](https://www.conventionalcommits.org/) for commit messages. Husky will validate all commit messages to ensure they follow this format.

Valid commit message examples:
- `feat: add new feature`
- `fix: resolve bug in component`
- `docs: update README`
- `refactor: improve code structure`
- `test: add unit tests`
- `chore: update dependencies`

The format is: `<type>(<optional scope>): <description>`

## Develop

Use Node.js 26.15.1 (the 26.x LTS line, see `.nvmrc`) or a newer 26.x release and npm 11.

Select the project Node.js version before installing dependencies:
```
nvm install
nvm use
```

To develop retromachine, run the following commands:

Copy the .env.template file to .env and fill in the values:
```
cp .env.template .env
```

To start the database:
```
docker compose -f .docker/docker-compose.local.yaml up retro-postgres -d
```

If you worked with the MariaDB database before, see
[docs/postgresql-migration.md](docs/postgresql-migration.md#a-development-database)
for how to keep its data.

To install all dependencies:
```
npm i
```

And finally, to start the development server:
```
npm run dev
```

App will be available at http://localhost:8080

### End-to-end tests

Playwright does not use Google sign-in. With the database running and migrated,
every test creates its own local users and their sessions:
```
npm run migrate:deploy --workspace=api
npm exec --workspace=web -- playwright install chromium
npm test --workspace=web
```

The tests refuse to run against a non-local host in `DATABASE_URL`. Leftover test
users and teams can be removed with `npm run test:cleanup --workspace=web`.

## Production

### Moving to PostgreSQL
The first release on PostgreSQL needs the data moved before it is deployed. Follow
[docs/postgresql-migration.md](docs/postgresql-migration.md).

### Backups
Once a day the `backup` container runs `pg_dump` in `retro-postgres` and sends an archive
with the dump to S3 ([docs](https://offen.github.io/docker-volume-backup/how-tos/)). To make
one now, run `docker exec retro-backup backup`.

To restore a dump into a new database, unpack `backup/retromachina/retro.dump` from the
archive and run:
```
docker exec retro-postgres createdb -U retro restored
docker exec -i retro-postgres pg_restore -U retro --exit-on-error -d restored < retro.dump
```
