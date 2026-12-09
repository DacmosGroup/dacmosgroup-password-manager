// =============================================================
// tests/net-1-manifest.test.mjs — test permanente de NET-1 (Sprint 7)
//
// La app Android no se conecta a internet: el manifiesto quita el
// permiso INTERNET con tools:node="remove" (así ninguna dependencia lo
// vuelve a agregar en el merge) y no declara otros permisos de red. El
// WebView no envía métricas. El texto de Ajustes que lo explica existe
// en los tres idiomas.
// Volver a poner INTERNET (sync en Android, SY-1) exige gate de
// arquitectura: este test falla a propósito hasta que se cambie con él.
//
// La prueba sobre el APK que entrega cada canal (aapt2 dump permissions)
// es parte del DoD, no de este test.
//
// Uso:  npm test
// =============================================================

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = fileURLToPath(new URL('..', import.meta.url))
const MANIFIESTO = readFileSync(join(RAIZ, 'android', 'app', 'src', 'main', 'AndroidManifest.xml'), 'utf8')

// Sin comentarios, para que el texto de un comentario no cuente como declaración
const SIN_COMENTARIOS = MANIFIESTO.replace(/<!--[\s\S]*?-->/g, '')
const PERMISOS = [...SIN_COMENTARIOS.matchAll(/<uses-permission\b[^>]*>/g)].map(m => m[0])

test('el manifiesto declara el espacio de nombres tools', () => {
  assert.match(SIN_COMENTARIOS, /xmlns:tools="http:\/\/schemas\.android\.com\/tools"/)
})

test('INTERNET aparece una sola vez y con tools:node="remove"', () => {
  const internet = PERMISOS.filter(p => p.includes('android.permission.INTERNET'))
  assert.equal(internet.length, 1)
  assert.match(internet[0], /tools:node="remove"/)
})

test('no hay otros permisos de red', () => {
  const red = /permission\.(ACCESS_NETWORK_STATE|ACCESS_WIFI_STATE|CHANGE_NETWORK_STATE|CHANGE_WIFI_STATE|NEARBY_WIFI_DEVICES)/
  assert.deepEqual(PERMISOS.filter(p => red.test(p)), [])
  for (const p of PERMISOS) {
    if (!p.includes('android.permission.INTERNET')) assert.doesNotMatch(p, /tools:node="remove"/, p)
  }
})

test('el WebView no envía métricas de uso', () => {
  assert.match(SIN_COMENTARIOS, /android:name="android\.webkit\.WebView\.MetricsOptOut"\s+android:value="true"/)
})

test('el texto de Ajustes existe en los tres idiomas y habla del permiso', () => {
  for (const [idioma, palabra] of [['es', 'permiso'], ['en', 'permission'], ['pt_BR', 'permissão']]) {
    const fuente = readFileSync(join(RAIZ, 'web', 'src', 'i18n', `strings.${idioma}.js`), 'utf8')
    const m = /'settings\.network\.native':\s*'([^']+)'/.exec(fuente)
    assert.ok(m, `falta settings.network.native en strings.${idioma}.js`)
    assert.ok(m[1].includes(palabra), `strings.${idioma}.js: el texto debe nombrar el permiso`)
  }
})

test('Ajustes muestra el texto solo en la app nativa', () => {
  const settings = readFileSync(join(RAIZ, 'web', 'src', 'ui', 'views', 'settings.js'), 'utf8')
  assert.match(settings, /\$\{nativo \? `\s*<p class="settings__red-pie" id="settings-red">\$\{t\('settings\.network\.native'\)\}<\/p>\s*` : ''\}/)
})
