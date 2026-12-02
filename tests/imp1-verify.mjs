// =============================================================
// tests/imp1-verify.mjs — verificación de importarVaultBackup (IMP-1)
//
// Script TEMPORAL (protocolo: se elimina al cerrar IMP-1). T8 del gate:
// regresión de los Casos 1 y 3, más el Caso 2 de punta a punta (T1–T4
// con el motor real) en los dos forks. Patrón de tests/h5-verify.mjs:
//   - Extension: globalThis.chrome.storage.local (objeto en memoria)
//   - PWA:       indexeddb-adapter.js interceptado vía module hooks
//
// Uso:  node tests/imp1-verify.mjs
// Salida: exit 0 = todo verde · exit 1 = alguna aserción falló
// =============================================================

import { registerHooks } from 'node:module'
import assert from 'node:assert/strict'

const STUB_ADAPTER = `
let mem = {}
export const idbStorage = {
  async get(keys) {
    const k = Array.isArray(keys) ? keys : [keys]
    const out = {}
    for (const key of k) if (key in mem) out[key] = structuredClone(mem[key])
    return out
  },
  async set(obj) { Object.assign(mem, structuredClone(obj)) },
  async remove(keys) { const k = Array.isArray(keys) ? keys : [keys]; for (const key of k) delete mem[key] },
  async clear() { mem = {} },
  __dump: () => structuredClone(mem),
  __reset: () => { mem = {} },
}
`

registerHooks({
  resolve(spec, ctx, next) {
    if (spec.endsWith('indexeddb-adapter.js')) return { url: 'stub:idb-adapter', shortCircuit: true }
    return next(spec, ctx)
  },
  load(url, ctx, next) {
    if (url === 'stub:idb-adapter') return { format: 'module', source: STUB_ADAPTER, shortCircuit: true }
    if (url.startsWith('file:') && url.endsWith('.js') && (url.includes('/src/') || url.includes('/web/'))) {
      return next(url, { ...ctx, format: 'module' })
    }
    return next(url, ctx)
  },
})

// ── Stub de chrome.storage.local para la Extension ──
let memChrome = {}
globalThis.chrome = {
  storage: {
    local: {
      get: (keys, cb) => {
        const k = Array.isArray(keys) ? keys : [keys]
        const out = {}
        for (const key of k) if (key in memChrome) out[key] = structuredClone(memChrome[key])
        cb(out)
      },
      set: (obj, cb) => { Object.assign(memChrome, structuredClone(obj)); cb && cb() },
      remove: (keys, cb) => { for (const key of [].concat(keys)) delete memChrome[key]; cb && cb() },
    },
  },
}

const PASS = 'contraseña-maestra-de-prueba'
const OTRA = 'otra-contraseña-distinta'
const HORA = 60 * 60 * 1000
const iso = (ms) => new Date(ms).toISOString()
const AHORA = Date.now()
const cred = (id, modificado, extra = {}) => ({
  id, tipo: 'login', sitio: `sitio-${id}`, url: '', usuario: 'u', password: 'p',
  totp: '', notas: '', creado: iso(AHORA - 100 * HORA), modificado, ...extra,
})
// El archivo de backup pasa por JSON como en la app (exportar → archivo → importar)
const comoArchivo = (backup) => JSON.parse(JSON.stringify(backup, null, 2))
const porId = (creds) => Object.fromEntries(creds.map(c => [c.id, c]))

let fallos = 0
async function check(msg, fn) {
  try { await fn(); console.log(`  ✅ ${msg}`) } catch (e) { fallos++; console.log(`  ❌ ${msg}\n     ${e?.message ?? e}`) }
}

async function suite(nombre, eng, reset, dump) {
  console.log(`\n${nombre}`)

  // Backup de referencia: a (hace 10 h) y b (hace 10 h)
  reset()
  let clave = await eng.configurarVault(PASS)
  await eng.guardarVaultCifrado([cred('a', iso(AHORA - 10 * HORA), { password: 'a-vieja' }), cred('b', iso(AHORA - 10 * HORA))], clave)
  const backupViejo = comoArchivo(await eng.exportarVaultBackup(PASS))

  // ── Caso 2 · T1 + T3 + T4: editar a, borrar b y crear c después del backup ──
  await eng.guardarVaultCifrado([cred('a', iso(AHORA - 1 * HORA), { password: 'a-nueva' }), cred('c', iso(AHORA - 1 * HORA))], clave)
  const r2 = await eng.importarVaultBackup(backupViejo, PASS)
  const final2 = porId(await eng.cargarVaultDescifrado(clave))
  await check('Caso 2 · T1: la edición local posterior al backup se conserva', () => assert.equal(final2.a.password, 'a-nueva'))
  await check('Caso 2 · T3: la creada después del backup se conserva', () => assert.ok(final2.c))
  await check('Caso 2 · T4: la borrada después del backup vuelve', () => assert.ok(final2.b))
  await check('Caso 2 · conteos { total 3, agregadas 1, actualizadas 0, conservadas 1 }', () =>
    assert.deepEqual(r2, { total: 3, agregadas: 1, actualizadas: 0, conservadas: 1 }))

  // ── Caso 2 · T2: transferir — el backup de A es más nuevo que la copia del dispositivo B ──
  reset()
  clave = await eng.configurarVault(PASS)
  await eng.guardarVaultCifrado([cred('a', iso(AHORA - 1 * HORA), { password: 'a-nueva' })], clave)
  const backupNuevo = comoArchivo(await eng.exportarVaultBackup(PASS))
  reset()                                           // "dispositivo B", vault propio (otras sales)
  const claveB = await eng.configurarVault(PASS)
  await eng.guardarVaultCifrado([cred('a', iso(AHORA - 10 * HORA), { password: 'a-vieja' })], claveB)
  const rT2 = await eng.importarVaultBackup(backupNuevo, PASS)
  const finalT2 = porId(await eng.cargarVaultDescifrado(claveB))
  await check('Caso 2 · T2: gana el backup más reciente y conserva su modificado', () => {
    assert.equal(finalT2.a.password, 'a-nueva')
    assert.equal(finalT2.a.modificado, iso(AHORA - 1 * HORA))
  })
  await check('Caso 2 · T2: conteos { total 1, agregadas 0, actualizadas 1, conservadas 0 }', () =>
    assert.deepEqual(rT2, { total: 1, agregadas: 0, actualizadas: 1, conservadas: 0 }))
  await check('Caso 2: el vault de B sigue abriendo con su propia clave (no adopta las sales del backup)', async () => {
    const claveDesbloqueo = await eng.desbloquearVault(PASS)
    assert.ok(claveDesbloqueo)
    assert.equal((await eng.cargarVaultDescifrado(claveDesbloqueo)).length, 1)
  })

  // ── Caso 2 · T6: backup con `modificado` adelantado (> ahora + 24 h) → no válido, gana el dispositivo ──
  reset()
  clave = await eng.configurarVault(PASS)
  await eng.guardarVaultCifrado([cred('a', iso(AHORA + 48 * HORA), { password: 'a-futura' })], clave)
  const backupFuturo = comoArchivo(await eng.exportarVaultBackup(PASS))
  reset()
  const claveF = await eng.configurarVault(PASS)
  await eng.guardarVaultCifrado([cred('a', iso(AHORA - 10 * HORA), { password: 'a-dispositivo' })], claveF)
  const rF = await eng.importarVaultBackup(backupFuturo, PASS)
  const finalF = porId(await eng.cargarVaultDescifrado(claveF))
  await check('Caso 2 · T6: fecha del backup > ahora + 24 h → gana el dispositivo', () =>
    assert.equal(finalF.a.password, 'a-dispositivo'))
  await check('Caso 2 · T6: conteos { total 1, agregadas 0, actualizadas 0, conservadas 1 }', () =>
    assert.deepEqual(rF, { total: 1, agregadas: 0, actualizadas: 0, conservadas: 1 }))
  await check('Caso 2 · T6: una segunda importación del mismo backup tampoco gana', async () => {
    await eng.importarVaultBackup(backupFuturo, PASS)
    assert.equal(porId(await eng.cargarVaultDescifrado(claveF)).a.password, 'a-dispositivo')
  })

  // ── T8 · Caso 1: sin vault local → instala el backup ──
  reset()
  const r1 = await eng.importarVaultBackup(backupViejo, PASS)
  await check('T8 · Caso 1: todo cuenta como agregada { total 2, agregadas 2, 0, 0 }', () =>
    assert.deepEqual(r1, { total: 2, agregadas: 2, actualizadas: 0, conservadas: 0 }))
  await check('T8 · Caso 1: queda configurado y se desbloquea con la contraseña del backup', async () => {
    const c1 = await eng.desbloquearVault(PASS)
    assert.ok(c1)
    const creds = porId(await eng.cargarVaultDescifrado(c1))
    assert.equal(creds.a.password, 'a-vieja')
    assert.ok(creds.b)
  })

  // ── T8 · Caso 3: vault local con otra contraseña → error, sin escritura ──
  reset()
  const claveOtra = await eng.configurarVault(OTRA)
  await eng.guardarVaultCifrado([cred('z', iso(AHORA))], claveOtra)
  const antes3 = dump()
  await check('T8 · Caso 3: IMPORT_PASSWORD_MISMATCH', async () =>
    assert.rejects(() => eng.importarVaultBackup(backupViejo, PASS), { message: 'IMPORT_PASSWORD_MISMATCH' }))
  await check('T8 · Caso 3: el storage queda intacto', () => assert.deepEqual(dump(), antes3))

  // ── Contraseña incorrecta y credencial inválida: sin escritura ──
  await check('Contraseña incorrecta → PASSWORD_INCORRECTA, storage intacto', async () => {
    await assert.rejects(() => eng.importarVaultBackup(backupViejo, 'incorrecta'), { message: 'PASSWORD_INCORRECTA' })
    assert.deepEqual(dump(), antes3)
  })
  reset()
  clave = await eng.configurarVault(PASS)
  const sinPassword = cred('x', iso(AHORA)); delete sinPassword.password
  await eng.guardarVaultCifrado([sinPassword], clave)
  const backupMalo = comoArchivo(await eng.exportarVaultBackup(PASS))
  await eng.guardarVaultCifrado([cred('a', iso(AHORA))], clave)
  const antesMalo = dump()
  await check('BACKUP_CREDENCIALES_INVALIDAS → rechaza el backup entero, storage intacto', async () => {
    await assert.rejects(() => eng.importarVaultBackup(backupMalo, PASS), { message: 'BACKUP_CREDENCIALES_INVALIDAS' })
    assert.deepEqual(dump(), antesMalo)
  })
}

const ext = await import('../src/crypto/engine.js')
await suite('[1/2] Chrome Extension — src/crypto/engine.js', ext,
  () => { memChrome = {} }, () => structuredClone(memChrome))

// El hook resuelve esta ruta al stub: es la misma instancia que importa engine.js
const { idbStorage } = await import('../web/src/storage/indexeddb-adapter.js')
const pwa = await import('../web/src/crypto/engine.js')
await suite('[2/2] PWA — web/src/crypto/engine.js', pwa,
  () => idbStorage.__reset(), () => idbStorage.__dump())

console.log(fallos === 0 ? '\n✅ IMP-1: todo verde' : `\n❌ IMP-1: ${fallos} fallo(s)`)
process.exit(fallos === 0 ? 0 : 1)
