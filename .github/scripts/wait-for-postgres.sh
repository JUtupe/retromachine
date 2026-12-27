#!/usr/bin/env bash
# Waits for the database that .github/actions/setup starts in the background.
for _ in {1..180}; do
  status=$(docker inspect --format '{{.State.Health.Status}}' retro-postgres 2>/dev/null)
  if [ "$status" = healthy ]; then exit 0; fi
  sleep 0.5
done
cat "$RUNNER_TEMP/postgres.log"
docker logs retro-postgres
exit 1
