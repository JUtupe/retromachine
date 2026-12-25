# Moving from MariaDB to PostgreSQL

The app runs on PostgreSQL 18. The code cannot read MariaDB any more, so the first
release with this change needs the data moved **before** the new API starts.
Otherwise it starts on an empty database.

`tools/mariadb-to-postgres` moves the data. It only reads MariaDB, and it writes to
PostgreSQL in one transaction that is committed after every row has been compared.
A failed transfer leaves PostgreSQL empty and can be repeated.

> The transfer has been tested on synthetic data and on a copy of a development
> database. It has **not** been rehearsed on a copy of production yet. Do that first.

## What changes in the data

| MariaDB | PostgreSQL |
| --- | --- |
| E-mails compared without letter case | Stored trimmed and in lower case; a `CHECK` refuses other forms |
| `DATETIME(3)` in UTC | `timestamp(3)` in UTC, copied as text |
| `JSON` | `jsonb`; NUL characters are removed, PostgreSQL does not store them |
| `ENUM` | the `Role` type |
| Indexes created for every foreign key | The same indexes, declared in `schema.prisma` |

All 14 tables are moved, including `WarmupLink`, which the app no longer reads.
`_prisma_migrations` is not: PostgreSQL has its own history with one initial migration.
Sessions are moved too, so nobody has to log in again.

## Before the switch

1. Compare the compose file on the server with `.docker/docker-compose.prod.yaml`.
   They probably differ: the API used to read `DATABASE_HOST`, `DATABASE_USER` and so
   on, which the file in the repository never passed to it.
2. Rehearse on a copy of production. Load a dump into a separate MariaDB container and
   go through steps 2, 3 and 5 below against it and a separate PostgreSQL. Then start
   the new API on the result and open a few archived retros.
3. Choose a time with no running retros and expect about 30 minutes without the app.
   Most of it is the pipeline building the images; the transfer itself is short.
   Running retros are saved in the database and come back, but their participants
   would lose the connection.

## The switch

The commands assume the compose project `retromachina-monorepo` and a fresh checkout of
the commit to be released, on the server.

1. **Prepare the configuration.** Keep a copy of the current compose file and `.env`.
   Put the new compose file in place and set:

   ```
   POSTGRES_PASSWORD=<openssl rand -hex 32>
   DATABASE_URL=postgresql://retro:<the same password>@retro-postgres:5432/retro
   ```

   `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_USER`, `DATABASE_PASSWORD`,
   `DATABASE_NAME` and `MYSQL_ROOT_PASSWORD` are no longer used. With the old `mysql://`
   address the new API refuses to start.

2. **Start PostgreSQL next to MariaDB.** The old `retro-db` container is not in the new
   file, so it keeps running. Do not add `--remove-orphans`.

   ```
   docker compose -f .docker/docker-compose.prod.yaml up -d --wait retro-postgres
   ```

3. **Create the tables and check the data** while the app still works:

   ```
   docker run --rm -it --network retromachina-monorepo_retro-back-local \
     -v "$PWD:/repo" -w /repo \
     -e SOURCE_DATABASE_URL='mysql://root:<password>@retro-db:3306/retro' \
     -e TARGET_DATABASE_URL='postgresql://retro:<password>@retro-postgres:5432/retro' \
     node:26.15.1 bash

   # in the container
   npm ci
   (cd apps/api && DATABASE_URL="$TARGET_DATABASE_URL" npx prisma migrate deploy)
   cd tools/mariadb-to-postgres && npm ci
   npm run check
   ```

   Special characters in the passwords have to be percent-encoded. `check` lists e-mails
   that would become the same address, so they can be merged in MariaDB first. Leave this
   container open.

4. **Stop the app and make a backup** in another terminal:

   ```
   docker stop retro-api retro-backup
   docker exec retro-db sh -c 'mariadb-dump -uroot -p"$MYSQL_ROOT_PASSWORD" --single-transaction retro' \
     | gzip > retro-mariadb.sql.gz
   ```

   Check that the file is not empty and copy it off the server. The backup job deletes
   archives older than 14 days, including those of MariaDB.

5. **Move the data** in the container from step 3:

   ```
   npm run transfer
   ```

   It prints the number of rows in both databases and ends with
   `Transferred and verified, every row matches.` Anything else means that nothing was
   written. `adjusted` counts the rows with an e-mail or a NUL character that changed.

6. **Deploy.** Publish the release and approve the deployment. The new API finds no
   pending migrations and starts on the moved data.

7. **Check the app** before telling anyone: log in, open the team list and a board, open
   an archived retro with cards, votes and participants, start and finish a retro in a
   test team. Then run `docker exec retro-backup backup` and check that the new archive
   holds `retro.dump`.

## Going back to MariaDB

MariaDB stays as it was when the app stopped, so going back needs no data transfer:

1. `docker stop retro-api retro-web`
2. Bring back the old compose file and `.env`, and pin both images to the last release
   before the switch (`ghcr.io/jutupe/retromachine-api:<tag>` and `-web:<tag>`), because
   `latest` already needs PostgreSQL.
3. `docker compose up -d`

What people saved after the switch exists only in PostgreSQL and there is no transfer in
the other direction. Decide in step 7. Later it is better to fix the problem forward.

## Afterwards

- Keep the `retromachina-monorepo_retro-db` volume and the dump for at least a month.
- Then delete the volume, `tools/mariadb-to-postgres` and this document.
- The `DATABASE_URL` secret of the repository is unused, and the database settings in the
  `DOTENV` secret are ignored. Both can be removed.

## A development database

Set `DATABASE_URL` as in `.env.template`, then:

```
docker compose -f .docker/docker-compose.local.yaml up -d --wait retro-postgres
npm run migrate:deploy --workspace=api
```

The old `retro-db` container and volume are left alone. To keep the data from them:

```
docker start retro-db
cd tools/mariadb-to-postgres && npm ci
export SOURCE_DATABASE_URL=mysql://root:retro@localhost:3307/retro
export TARGET_DATABASE_URL=postgresql://retro:retro@localhost:5433/retro
npm run transfer
```

## Tests of the tool

They create databases of their own on both servers and remove them afterwards. CI does
not run them.

```
docker run -d --rm --name transfer-mariadb -e MARIADB_ROOT_PASSWORD=retro -p 53306:3306 mariadb:10.11
docker run -d --rm --name transfer-postgres -e POSTGRES_PASSWORD=retro -p 55432:5432 postgres:18-trixie
cd tools/mariadb-to-postgres && npm ci
export TEST_SOURCE_SERVER_URL=mysql://root:retro@127.0.0.1:53306
export TEST_TARGET_SERVER_URL=postgresql://postgres:retro@127.0.0.1:55432
npm run typecheck && npm test
```
