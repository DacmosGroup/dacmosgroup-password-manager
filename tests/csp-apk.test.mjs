// =============================================================
// tests/csp-apk.test.mjs — test permanente de CSP-APK-1 (Sprint 7)
//
// Verifica la CSP propia del APK:
//   - la transformación de web/index.html (tools/android/csp-apk.mjs);
//   - el hook capacitor:copy:after (scripts/android-postcopy.mjs),
//     ejecutado de punta a punta sobre una carpeta temporal;
//   - que android/app/build.gradle puede leer POLICY del módulo.
// Sin dependencias: solo módulos de Node.
//
// Uso:  npm test
// =============================================================

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, mkdirSync, writeFileSync, existsSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

import { POLICY, META_CSP, ANCLA_CHARSET, transformarIndex } from '../tools/android/csp-apk.mjs'

const RAIZ = fileURLToPath(new URL('..', import.meta.url))
const INDEX_PWA = readFileSync(join(RAIZ, 'web', 'index.html'), 'utf8')
const TAG_GIS = '<script src="https://accounts.google.com/gsi/client" async></script>'
const conScript = tag => INDEX_PWA.replace('</body>', `  ${tag}\n</body>`)
const HOOK = join(RAIZ, 'scripts', 'android-postcopy.mjs')

const contar = (texto, sub) => texto.split(sub).length - 1

// ── La política ──

test('POLICY no permite orígenes externos ni unsafe-*', () => {
  assert.doesNotMatch(POLICY, /https?:/)
  assert.doesNotMatch(POLICY, /unsafe-/)
  assert.doesNotMatch(POLICY, /\*/)
})

test('POLICY fija las directivas acordadas en el gate', () => {
  const directivas = Object.fromEntries(POLICY.split(';').map(d => d.trim().split(/\s+/)).map(([k, ...v]) => [k, v.join(' ')]))
  assert.deepEqual(directivas, {
    'default-src': "'self'",
    'script-src': "'self'",
    'style-src': "'self'",
    'img-src': "'self' data: blob:",
    'font-src': "'self'",
    'connect-src': "'self'",
    'worker-src': "'none'",
    'frame-src': "'none'",
    'object-src': "'none'",
    'base-uri': "'self'",
    'form-action': "'self'",
  })
})

test('build.gradle puede leer POLICY del módulo (misma expresión que verificarCspApk)', () => {
  const modulo = readFileSync(join(RAIZ, 'tools', 'android', 'csp-apk.mjs'), 'utf8')
  const m = /export const POLICY = "([^"]+)"/.exec(modulo)
  assert.ok(m, 'POLICY debe ir entre comillas dobles y en una sola línea')
  assert.equal(m[1], POLICY)
  const gradle = readFileSync(join(RAIZ, 'android', 'app', 'build.gradle'), 'utf8')
  assert.ok(gradle.includes("tasks.register('verificarCspApk')"))
  assert.ok(gradle.includes("dependsOn 'verificarCspApk'"))
})

// ── La transformación de web/index.html ──

test('el index.html del APK lleva una sola meta CSP, justo después de <meta charset>', () => {
  const apk = transformarIndex(INDEX_PWA)
  assert.equal(contar(apk, META_CSP), 1)
  const iMeta = apk.indexOf(META_CSP)
  const iCharset = apk.indexOf(ANCLA_CHARSET)
  assert.ok(iCharset < iMeta, 'la meta va después del charset')
  const entreMedio = apk.slice(iCharset + ANCLA_CHARSET.length, iMeta)
  assert.match(entreMedio, /^\s*$/, 'nada entre el charset y la meta')
  for (const recurso of ['<link', '<script']) {
    const i = apk.indexOf(recurso)
    if (i >= 0) assert.ok(iMeta < i, `la meta va antes del primer ${recurso}`)
  }
})

test('el index.html del APK no carga el cliente de Google ni scripts externos', () => {
  const apk = transformarIndex(INDEX_PWA)
  assert.ok(!apk.includes('accounts.google.com'))
  assert.doesNotMatch(apk, /<script[^>]+src=["']?https?:/i)
})

test('fuera de la meta, el index.html del APK es igual al de la PWA', () => {
  const eol = INDEX_PWA.includes('\r\n') ? '\r\n' : '\n'
  const apk = transformarIndex(INDEX_PWA).split(eol).filter(l => !l.includes(META_CSP)).join(eol)
  assert.equal(apk, INDEX_PWA)
})

test('NET-2: web/index.html no trae CSP en una meta, ni scripts externos, ni el cliente de Google', () => {
  assert.ok(!INDEX_PWA.includes('Content-Security-Policy'))
  assert.ok(!INDEX_PWA.includes('accounts.google.com'))
  assert.doesNotMatch(INDEX_PWA, /<script[^>]+src\s*=\s*["']?\s*(?:https?:)?\/\//i)
})

test('la transformación falla cerrado si el ancla falta o se repite, o si hay un script externo', () => {
  assert.throws(() => transformarIndex(INDEX_PWA.replace(ANCLA_CHARSET, '<meta charset="utf-8">')), /charset/)
  assert.throws(() => transformarIndex(INDEX_PWA.replace(ANCLA_CHARSET, ANCLA_CHARSET + '\n' + ANCLA_CHARSET)), /charset/)
  for (const tag of [TAG_GIS, '<script src="http://ejemplo.com/a.js"></script>', "<script async src='//ejemplo.com/a.js'></script>"]) {
    assert.throws(() => transformarIndex(conScript(tag)), /scripts externos/)
  }
  assert.throws(() => transformarIndex(transformarIndex(INDEX_PWA)), /ya trae una CSP/)
})

test('la transformación respeta CRLF', () => {
  const crlf = INDEX_PWA.replace(/\r?\n/g, '\r\n')
  const apk = transformarIndex(crlf)
  assert.ok(!/[^\r]\n/.test(apk), 'sin saltos LF sueltos')
  assert.equal(contar(apk, META_CSP), 1)
})

// ── El hook capacitor:copy:after, de punta a punta ──

function carpetaDePrueba (index = INDEX_PWA) {
  const raiz = mkdtempSync(join(tmpdir(), 'dpm-csp-apk-'))
  const assets = join(raiz, 'android', 'app', 'src', 'main', 'assets', 'public')
  mkdirSync(join(raiz, 'web'), { recursive: true })
  mkdirSync(assets, { recursive: true })
  writeFileSync(join(raiz, 'web', 'index.html'), index)
  // Lo que deja `cap copy`: la copia tal cual de web/, con la configuración de Cloudflare
  writeFileSync(join(assets, 'index.html'), index)
  writeFileSync(join(assets, '_headers'), '/*\n  X-Test: 1\n')
  writeFileSync(join(assets, '_redirects'), '/a /b 301\n')
  return { raiz, assets }
}

function correrHook (raiz, plataforma) {
  return spawnSync(process.execPath, [HOOK], {
    env: { ...process.env, CAPACITOR_ROOT_DIR: raiz, CAPACITOR_PLATFORM_NAME: plataforma },
    encoding: 'utf8',
  })
}

test('hook en android: escribe el index.html con la CSP y borra _headers y _redirects', () => {
  const { raiz, assets } = carpetaDePrueba()
  try {
    const r = correrHook(raiz, 'android')
    assert.equal(r.status, 0, r.stderr)
    assert.equal(readFileSync(join(assets, 'index.html'), 'utf8'), transformarIndex(INDEX_PWA))
    assert.ok(!existsSync(join(assets, '_headers')))
    assert.ok(!existsSync(join(assets, '_redirects')))
    // Idempotente: lee siempre web/index.html, no la copia ya transformada
    const r2 = correrHook(raiz, 'android')
    assert.equal(r2.status, 0, r2.stderr)
    assert.equal(readFileSync(join(assets, 'index.html'), 'utf8'), transformarIndex(INDEX_PWA))
  } finally {
    rmSync(raiz, { recursive: true, force: true })
  }
})

test('hook en otra plataforma: no toca nada', () => {
  const { raiz, assets } = carpetaDePrueba()
  try {
    const r = correrHook(raiz, 'ios')
    assert.equal(r.status, 0, r.stderr)
    assert.equal(readFileSync(join(assets, 'index.html'), 'utf8'), INDEX_PWA)
    assert.ok(existsSync(join(assets, '_headers')))
  } finally {
    rmSync(raiz, { recursive: true, force: true })
  }
})

test('hook en android con un script externo en index.html: sale con error (cap sync falla)', () => {
  const { raiz } = carpetaDePrueba(conScript(TAG_GIS))
  try {
    const r = correrHook(raiz, 'android')
    assert.notEqual(r.status, 0)
    assert.match(r.stderr, /CSP-APK-1/)
  } finally {
    rmSync(raiz, { recursive: true, force: true })
  }
})

test('package.json registra el hook capacitor:copy:after', () => {
  const pkg = JSON.parse(readFileSync(join(RAIZ, 'package.json'), 'utf8'))
  assert.equal(pkg.scripts['capacitor:copy:after'], 'node scripts/android-postcopy.mjs')
})
