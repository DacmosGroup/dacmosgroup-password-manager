// =============================================================
// scripts/android-postcopy.mjs — hook capacitor:copy:after (CSP-APK-1)
//
// Capacitor lo ejecuta después de copiar web/ a los assets de cada
// plataforma (npx cap copy / npx cap sync), con CAPACITOR_PLATFORM_NAME
// y CAPACITOR_ROOT_DIR en el entorno. Solo actúa en Android:
//   1. Lee SIEMPRE web/index.html (no la copia), así es idempotente.
//   2. Escribe el index.html del APK con la meta CSP y sin el cliente
//      de Google Identity Services (tools/android/csp-apk.mjs).
//   3. Borra _headers y _redirects de los assets: son configuración de
//      Cloudflare Pages que en el APK no se aplica.
// Si algo falla sale con código 1 y `cap sync` falla (falla cerrado).
// android/app/build.gradle comprueba el resultado antes de cada build.
// =============================================================

import { readFileSync, writeFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { transformarIndex } from '../tools/android/csp-apk.mjs'

const plataforma = process.env.CAPACITOR_PLATFORM_NAME
if (plataforma !== 'android') process.exit(0)

try {
  const raiz = process.env.CAPACITOR_ROOT_DIR || process.cwd()
  const assets = join(raiz, 'android', 'app', 'src', 'main', 'assets', 'public')

  const html = readFileSync(join(raiz, 'web', 'index.html'), 'utf8')
  writeFileSync(join(assets, 'index.html'), transformarIndex(html))

  for (const archivo of ['_headers', '_redirects']) {
    rmSync(join(assets, archivo), { force: true })
  }

  console.log('[CSP-APK-1] index.html del APK con CSP propia; _headers y _redirects fuera de los assets')
} catch (err) {
  console.error('[CSP-APK-1] ' + err.message)
  process.exit(1)
}
