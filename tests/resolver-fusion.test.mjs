// =============================================================
// tests/resolver-fusion.test.mjs — test permanente de IMP-1
//
// Verifica la regla de fusión de resolverFusion (T1–T6 del gate) con
// los mismos casos contra LOS DOS forks (src/ y web/src/): protege el
// comportamiento, no solo los bytes. Importa solo los dos fusion.js:
// sin storage, sin stubs (el módulo no tiene imports).
//
// Uso:  npm test
// =============================================================

import { test } from 'node:test'
import assert from 'node:assert/strict'

import * as forkExtension from '../src/crypto/fusion.js'
import * as forkPwa from '../web/src/crypto/fusion.js'

const AHORA = Date.parse('2026-12-01T12:00:00.000Z')
const HORA = 60 * 60 * 1000
const iso = (ms) => new Date(ms).toISOString()

// Credencial mínima con la forma de "Credential Data Shape" (CLAUDE.md del repo)
const cred = (id, modificado, extra = {}) => ({
  id, tipo: 'login', sitio: `sitio-${id}`, url: '', usuario: 'u', password: 'p',
  totp: '', notas: '', creado: iso(AHORA - 100 * HORA), modificado, ...extra,
})

const forks = [
  ['Extension (src/crypto/fusion.js)', forkExtension],
  ['PWA (web/src/crypto/fusion.js)', forkPwa],
]

for (const [nombre, { resolverFusion }] of forks) {
  test(`${nombre} — T1: editada en local después del backup → se conserva la local`, () => {
    const backup = [cred('a', iso(AHORA - 10 * HORA), { password: 'vieja' })]
    const local = [cred('a', iso(AHORA - 1 * HORA), { password: 'nueva' })]
    const r = resolverFusion(backup, local, AHORA)
    assert.equal(r.credenciales.length, 1)
    assert.equal(r.credenciales[0].password, 'nueva')
    assert.deepEqual([r.agregadas, r.actualizadas, r.conservadas], [0, 0, 1])
  })

  test(`${nombre} — T2: backup más reciente que la copia local → gana el backup`, () => {
    const backup = [cred('a', iso(AHORA - 1 * HORA), { password: 'nueva' })]
    const local = [cred('a', iso(AHORA - 10 * HORA), { password: 'vieja' })]
    const r = resolverFusion(backup, local, AHORA)
    assert.equal(r.credenciales[0].password, 'nueva')
    // La ganadora conserva su `modificado` original
    assert.equal(r.credenciales[0].modificado, iso(AHORA - 1 * HORA))
    assert.deepEqual([r.agregadas, r.actualizadas, r.conservadas], [0, 1, 0])
  })

  test(`${nombre} — T3: creada en local después del backup → se conserva`, () => {
    const backup = [cred('a', iso(AHORA - 10 * HORA))]
    const local = [cred('a', iso(AHORA - 10 * HORA)), cred('b', iso(AHORA - 1 * HORA))]
    const r = resolverFusion(backup, local, AHORA)
    assert.deepEqual(r.credenciales.map(c => c.id), ['a', 'b'])
    // Fechas iguales → gana la local (conservada); 'b' solo está en local y no cuenta
    assert.deepEqual([r.agregadas, r.actualizadas, r.conservadas], [0, 0, 1])
  })

  test(`${nombre} — T4: borrada en local después del backup → vuelve (sin tombstones)`, () => {
    const backup = [cred('a', iso(AHORA - 10 * HORA)), cred('b', iso(AHORA - 10 * HORA))]
    const local = [cred('a', iso(AHORA - 10 * HORA))]
    const r = resolverFusion(backup, local, AHORA)
    assert.deepEqual(r.credenciales.map(c => c.id), ['a', 'b'])
    assert.deepEqual([r.agregadas, r.actualizadas, r.conservadas], [1, 0, 1])
  })

  test(`${nombre} — T5: sin modificado (o mal formado) en un lado → gana la local, cuenta como conservada`, () => {
    const casos = [
      [undefined, iso(AHORA - 10 * HORA)],   // falta en el backup
      [iso(AHORA - 1 * HORA), undefined],    // falta en local
      ['no-es-fecha', iso(AHORA - 10 * HORA)],
      [iso(AHORA - 1 * HORA), ''],
      [12345, iso(AHORA - 10 * HORA)],       // tipo incorrecto
    ]
    for (const [modBackup, modLocal] of casos) {
      const backup = [cred('a', modBackup, { password: 'backup' })]
      const local = [cred('a', modLocal, { password: 'local' })]
      if (modBackup === undefined) delete backup[0].modificado
      if (modLocal === undefined) delete local[0].modificado
      const r = resolverFusion(backup, local, AHORA)
      assert.equal(r.credenciales[0].password, 'local', `caso ${String(modBackup)} / ${String(modLocal)}`)
      assert.deepEqual([r.agregadas, r.actualizadas, r.conservadas], [0, 0, 1])
    }
  })

  test(`${nombre} — T6: modificado > ahora + 24 h se trata como no válido`, () => {
    // Backup "del futuro" más allá del margen → no válido → gana la local
    let r = resolverFusion(
      [cred('a', iso(AHORA + 25 * HORA), { password: 'backup' })],
      [cred('a', iso(AHORA - 10 * HORA), { password: 'local' })], AHORA)
    assert.equal(r.credenciales[0].password, 'local')
    assert.deepEqual([r.agregadas, r.actualizadas, r.conservadas], [0, 0, 1])

    // Local "del futuro" → no válido → igual gana la local (regla de respaldo)
    r = resolverFusion(
      [cred('a', iso(AHORA - 1 * HORA), { password: 'backup' })],
      [cred('a', iso(AHORA + 25 * HORA), { password: 'local' })], AHORA)
    assert.equal(r.credenciales[0].password, 'local')

    // Dentro del margen (ahora + 23 h) sigue siendo válido → gana la más reciente
    r = resolverFusion(
      [cred('a', iso(AHORA + 23 * HORA), { password: 'backup' })],
      [cred('a', iso(AHORA - 10 * HORA), { password: 'local' })], AHORA)
    assert.equal(r.credenciales[0].password, 'backup')
    assert.deepEqual([r.agregadas, r.actualizadas, r.conservadas], [0, 1, 0])
  })

  test(`${nombre} — orden: el del backup y después las que solo están en local; no muta las entradas`, () => {
    const backup = [cred('b', iso(AHORA - 10 * HORA)), cred('a', iso(AHORA - 1 * HORA))]
    const local = [cred('c', iso(AHORA)), cred('a', iso(AHORA - 10 * HORA))]
    const copiaBackup = structuredClone(backup)
    const copiaLocal = structuredClone(local)
    const r = resolverFusion(backup, local, AHORA)
    assert.deepEqual(r.credenciales.map(c => c.id), ['b', 'a', 'c'])
    assert.deepEqual(backup, copiaBackup)
    assert.deepEqual(local, copiaLocal)
  })
}
