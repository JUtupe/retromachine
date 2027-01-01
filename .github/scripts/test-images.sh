#!/usr/bin/env bash
# Starts the images built by `docker buildx bake --load` and asks them for a few
# pages: it proves that nothing they need was left out of them.
set -euo pipefail

compose="docker compose --file .docker/docker-compose.local.yaml"
images=ghcr.io/jutupe/retromachine

show_logs() {
  docker logs retro-api-test || true
  docker logs retro-web-test || true
}
trap show_logs ERR

$compose up --detach --wait retro-postgres
docker run --detach --name retro-api-test --network host \
  --env DATABASE_URL=postgresql://retro:retro@127.0.0.1:5433/retro \
  --env JWT_SECRET=test \
  --env GOOGLE_CLIENT_ID=test \
  --env GOOGLE_SECRET=test \
  --env CALLBACK_URL=http://localhost:8080 \
  "$images-api:dev"
docker run --detach --name retro-web-test --network host "$images-web:dev"

# expect <status> <url>
expect() {
  local status
  status=$(curl --silent --output /dev/null --write-out '%{http_code}' \
    --retry 30 --retry-delay 1 --retry-connrefused "$2")
  echo "$status $2"
  [ "$status" = "$1" ]
}

expect 401 http://localhost:3000/api/rest/v1/users/@me
expect 200 http://localhost:8080/
expect 200 http://localhost:8080/privacy
expect 301 http://localhost:8080/hero
expect 200 http://localhost:8080/team/create
expect 200 http://localhost:8080/organization
expect 404 http://localhost:8080/unknown-page
