#!/usr/bin/env bash
# Levanta la API (puerto 8000) sobre la base de prueba, o la app compilada (5173) servida
# como Apache con las cabeceras de public/.htaccess.
set -euo pipefail

FRONT="$(cd "$(dirname "$0")/../.." && pwd)"
BACK="$(cd "$FRONT/../UparAulaBack" && pwd)"
DIR="${E2E_DIR:-${TMPDIR:-/tmp}/uparaula-e2e}"

case "${1:-}" in
  api)
    cd "$BACK"
    # CACHE_STORE=array: el límite de 300 peticiones por minuto es para personas; el recorrido
    # automático abre decenas de pantallas por minuto y recibiría 429.
    DB_CONNECTION=sqlite DB_DATABASE="$DIR/e2e.sqlite" FRONTEND_URL=http://localhost:5173 QUEUE_CONNECTION=sync MAIL_MAILER=log CACHE_STORE=array \
      exec php artisan serve --port=8000
    ;;
  web)
    exec node "$FRONT/tests/e2e/servidor-web.mjs" "$DIR/dist"
    ;;
  *)
    echo "Uso: servidor.sh api|web" >&2
    exit 1
    ;;
esac
