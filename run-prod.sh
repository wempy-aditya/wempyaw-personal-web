#!/usr/bin/env bash
# Menjalankan build produksi web portofolio dengan env dari .env.
set -euo pipefail
cd /home/wempya/projects/WEMPYAW-PERSONAL-WEB/project_wempy_tech-sveltekit
set -a
# shellcheck disable=SC1091
. ./.env
set +a
export NODE_ENV=production
export PORT="${WEB_PORT:-3000}"
exec node build/index.js
