#!/usr/bin/env bash
# Prepara la verificación en navegador sin tocar la base MySQL (que tiene datos reales):
# crea una base SQLite desechable con los datos de demostración y compila la app contra la
# API local, todo en una carpeta temporal (no en dist/, que es lo que se publica).
set -euo pipefail

FRONT="$(cd "$(dirname "$0")/../.." && pwd)"
BACK="$(cd "$FRONT/../UparAulaBack" && pwd)"
DIR="${E2E_DIR:-${TMPDIR:-/tmp}/uparaula-e2e}"
DB="$DIR/e2e.sqlite"

mkdir -p "$DIR"
rm -f "$DB" && touch "$DB"

cd "$BACK"
DB_CONNECTION=sqlite DB_DATABASE="$DB" FRONTEND_URL=http://localhost:5173 QUEUE_CONNECTION=sync MAIL_MAILER=log \
  php artisan migrate --force --seed --no-interaction >/dev/null

cd "$FRONT"
VITE_API_URL=http://localhost:8000/api npx vite build --outDir "$DIR/dist" --emptyOutDir --logLevel error

echo "Listo en $DIR"
echo "Ahora, en segundo plano: npm run e2e:api y npm run e2e:web"
