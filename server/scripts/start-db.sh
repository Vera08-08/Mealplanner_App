#!/bin/bash
# Start a Postgres container for NOURISH using the password from server/.env.
# The password is passed through the environment, never printed or put on the command line.
set -euo pipefail
ENV_FILE="$(cd "$(dirname "$0")/.." && pwd)/.env"

url=$(grep '^DATABASE_URL=' "$ENV_FILE" | cut -d= -f2-)
export POSTGRES_PASSWORD
POSTGRES_PASSWORD=$(node -e 'console.log(decodeURIComponent(new URL(process.argv[1]).password))' "$url")

if docker ps -a --format '{{.Names}}' | grep -qx nourish-db; then
  echo "Container nourish-db already exists; starting it."
  docker start nourish-db >/dev/null
else
  docker run -d \
    --name nourish-db \
    --restart unless-stopped \
    -e POSTGRES_USER=nourish \
    -e POSTGRES_PASSWORD \
    -e POSTGRES_DB=nourish \
    -p 127.0.0.1:5433:5432 \
    -v nourish-pgdata:/var/lib/postgresql \
    postgres:18 >/dev/null
  echo "Started container nourish-db."
fi

for i in $(seq 1 40); do
  if docker exec nourish-db pg_isready -U nourish -d nourish >/dev/null 2>&1; then
    echo "Database is ready."
    exit 0
  fi
  sleep 2
done
echo "Database did not become ready in time." >&2
docker logs --tail 20 nourish-db >&2
exit 1
