#!/usr/bin/env bash
# check-precache.sh — PWA-OFF-1: la lista explícita del precache de web/service-worker.js
# debe coincidir exactamente con los archivos que la PWA usa en ejecución.
# Uso: bash scripts/check-precache.sh   (desde la raíz del repo; sale con 1 si falta o sobra algo)
#
# Regla (gate del arquitecto, Sprint 4): entran /, offline.html, manifest.json, assets/icons/*,
# todo src/** y los .js de libs/**. Quedan fuera los archivos que no se cargan en ejecución
# (licencias, SHA256SUMS, VENDORED.md, versions.json, capturas de assets/*.png), blank.html
# (página de redirect de MSAL, siempre por red), _headers, _redirects, .well-known/ y el propio SW.
set -euo pipefail
cd "$(dirname "$0")/../web"

esperado=$(
  {
    echo '/'
    echo '/offline.html'
    echo '/manifest.json'
    find assets/icons -type f | sed 's#^#/#'
    find src -type f | sed 's#^#/#'
    find libs -type f -name '*.js' | sed 's#^#/#'
  } | LC_ALL=C sort
)

en_sw=$(grep -oE "\{ url: '[^']+'" service-worker.js | sed "s/{ url: '//; s/'\$//" | LC_ALL=C sort)

if [ "$esperado" != "$en_sw" ]; then
  echo "La lista del precache no coincide con los archivos de web/ (< falta en el SW, > sobra en el SW):"
  diff <(echo "$esperado") <(echo "$en_sw") || true
  exit 1
fi
echo "Precache OK: $(echo "$en_sw" | wc -l) entradas coinciden con web/"
