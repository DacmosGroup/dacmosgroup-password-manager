// =============================================================
// tools/android/csp-apk.mjs — CSP propia del APK (CSP-APK-1, Sprint 7)
//
// La PWA recibe su CSP como cabecera de Cloudflare Pages (web/_headers).
// El servidor local de Capacitor no aplica _headers, así que el APK
// lleva su política en una <meta> que se inyecta solo en el build de
// Android (scripts/android-postcopy.mjs, hook capacitor:copy:after).
// web/index.html no cambia: la PWA sigue con su cabecera.
//
// Diferencias con la PWA (decisión del gate, 2026-12-09):
//   - Sin orígenes externos: en Android no hay sync (SY-1), así que ni
//     Google ni Microsoft hacen falta en script-src ni en connect-src.
//   - 'self' es https://localhost (androidScheme: 'https').
//   - worker-src 'none': en el APK no hay service worker (D1-16).
//   - frame-src y object-src 'none'.
//   - Sin frame-ancestors: una <meta> no puede llevarlo.
// Desde NET-2 web/index.html no carga ningún script externo: el cliente de
// Google lo inyecta google-auth.js al usar el sync, que en Android no existe.
// La transformación falla si alguien vuelve a poner uno.
//
// Módulo puro, sin imports: lo usan el hook y tests/csp-apk.test.mjs.
// android/app/build.gradle lee POLICY de este archivo (fuente única):
// la cadena va entre comillas dobles y en una sola línea.
// =============================================================

export const POLICY = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; worker-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'self'; form-action 'self'"

export const META_CSP = `<meta http-equiv="Content-Security-Policy" content="${POLICY}">`

// Ancla del web/index.html que la transformación espera encontrar una vez
export const ANCLA_CHARSET = '<meta charset="UTF-8">'

const SCRIPT_EXTERNO = /<script[^>]+src\s*=\s*["']?\s*(?:https?:)?\/\//i

const contar = (texto, sub) => texto.split(sub).length - 1

/**
 * Devuelve el index.html del APK a partir del de la PWA: inserta la meta
 * CSP justo después de <meta charset> (antes de cualquier <link> o
 * <script>). Lanza un error si el ancla no aparece exactamente una vez o
 * si la página carga un script externo: así un cambio en web/index.html
 * rompe el build en vez de dejar un APK sin CSP.
 *
 * @param {string} html - contenido de web/index.html
 * @returns {string} contenido para android/app/src/main/assets/public/index.html
 */
export function transformarIndex (html) {
  if (contar(html, ANCLA_CHARSET) !== 1) {
    throw new Error(`CSP-APK-1: ${ANCLA_CHARSET} debe aparecer exactamente una vez en index.html`)
  }
  if (SCRIPT_EXTERNO.test(html) || html.includes('accounts.google.com')) {
    throw new Error('CSP-APK-1: index.html no puede cargar scripts externos ni mencionar accounts.google.com')
  }
  if (html.includes('Content-Security-Policy')) {
    throw new Error('CSP-APK-1: index.html ya trae una CSP; la del APK se inyecta solo aquí')
  }

  const eol = html.includes('\r\n') ? '\r\n' : '\n'
  const lineas = html.split(eol)

  const iCharset = lineas.findIndex(l => l.includes(ANCLA_CHARSET))
  const sangria = lineas[iCharset].match(/^\s*/)[0]
  lineas.splice(iCharset + 1, 0, sangria + META_CSP)

  return lineas.join(eol)
}
