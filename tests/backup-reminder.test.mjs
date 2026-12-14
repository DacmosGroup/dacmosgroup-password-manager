// =============================================================
// tests/backup-reminder.test.mjs — test permanente de UX-BKP-1
//
// Verifica la regla del recordatorio de backup (módulo puro, sin storage).
//
// Uso:  npm test
// =============================================================

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

import { evaluarAviso, diasDesdeUltimo, registrarBackup, posponerAviso } from '../web/src/backup/backup-reminder.js'

const AHORA = new Date(2026, 11, 14, 12).getTime()
const DIA = 24 * 60 * 60 * 1000
const haceDias = (n) => new Date(AHORA - n * DIA).toISOString()
const cred = (modificado) => ({ id: 'a', modificado })

test('sin registro: avisa desde el primer día, también tras actualizar desde una versión sin backupEstado', () => {
  for (const estado of [undefined, null, {}, { ultimo: null, pospuestoHasta: null }]) {
    assert.equal(evaluarAviso(estado, [], AHORA), 'sin-registro')
  }
})

test('avisa solo con 14 días cumplidos y cambios posteriores al backup', () => {
  assert.equal(evaluarAviso({ ultimo: haceDias(13.9) }, [cred(haceDias(1))], AHORA), null)
  assert.equal(evaluarAviso({ ultimo: haceDias(14) }, [cred(haceDias(1))], AHORA), 'antiguo')
  assert.equal(evaluarAviso({ ultimo: haceDias(90) }, [cred(haceDias(91))], AHORA), null)
})

test('borrar credenciales no dispara el aviso', () => {
  assert.equal(evaluarAviso({ ultimo: haceDias(30) }, [], AHORA), null)
})

test('un modificado ausente, mal formado o futuro se ignora', () => {
  const creds = [cred(undefined), cred('ayer'), cred(''), cred(haceDias(-2))]
  assert.equal(evaluarAviso({ ultimo: haceDias(30) }, creds, AHORA), null)
})

test('un último backup mal formado o en el futuro (> 24 h) cuenta como sin registro', () => {
  for (const ultimo of ['ayer', 5, haceDias(-2)]) {
    assert.equal(evaluarAviso({ ultimo }, [], AHORA), 'sin-registro')
    assert.equal(diasDesdeUltimo({ ultimo }, AHORA), null)
  }
})

test('"Ahora no" calla el aviso 7 días y conserva la fecha del último backup', () => {
  const ultimo = haceDias(20)
  const estado = posponerAviso({ ultimo }, AHORA)
  assert.equal(estado.ultimo, ultimo)
  assert.equal(evaluarAviso(estado, [cred(haceDias(1))], AHORA + 6.9 * DIA), null)
  assert.equal(evaluarAviso(estado, [cred(haceDias(1))], AHORA + 7 * DIA), 'antiguo')
  assert.equal(evaluarAviso(posponerAviso(undefined, AHORA), [], AHORA + 7 * DIA), 'sin-registro')
})

test('una posposición imposible (más de lo que ofrece la app) no calla el aviso', () => {
  assert.equal(evaluarAviso({ pospuestoHasta: haceDias(-365) }, [], AHORA), 'sin-registro')
})

test('registrar un backup borra la posposición y valida la fecha', () => {
  assert.deepEqual(registrarBackup(haceDias(0), AHORA), { ultimo: haceDias(0), pospuestoHasta: null })
  assert.equal(registrarBackup(undefined, AHORA).ultimo, null)
  assert.equal(registrarBackup(haceDias(-2), AHORA).ultimo, null)
})

test('los días se cuentan por calendario', () => {
  assert.equal(diasDesdeUltimo({ ultimo: new Date(2026, 11, 14, 0, 5).toISOString() }, AHORA), 0)
  assert.equal(diasDesdeUltimo({ ultimo: new Date(2026, 11, 13, 23, 55).toISOString() }, AHORA), 1)
  assert.equal(diasDesdeUltimo({ ultimo: new Date(2026, 11, 1, 23).toISOString() }, AHORA), 13)
  assert.equal(diasDesdeUltimo({ ultimo: new Date(AHORA + 60_000).toISOString() }, AHORA), 0)
  assert.equal(diasDesdeUltimo(undefined, AHORA), null)
})

test('el módulo no importa nada', () => {
  const src = readFileSync(new URL('../web/src/backup/backup-reminder.js', import.meta.url), 'utf8')
  assert.doesNotMatch(src, /^\s*import\b|\bimport\s*\(/m)
})
