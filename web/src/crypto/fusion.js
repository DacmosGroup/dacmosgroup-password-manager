// =============================================================
// fusion.js — Dacmos Password Manager
// Regla de fusión al importar un backup sobre un vault local (IMP-1).
//
// Lógica de fusión pura, SIN criptografía y SIN acceso a storage.
// Este módulo NO debe importar nada (mínimo privilegio): recibe dos
// arrays de credenciales ya descifradas y devuelve el resultado.
// Sin imports, no puede leer el storage ni la clave de sesión, y eso
// lo garantiza la estructura del código.
//
// Fork idéntico byte a byte en src/crypto/fusion.js y
// web/src/crypto/fusion.js (verificado por verify-crypto-sync.sh).
// Vive en crypto/ porque es donde mira el script de paridad.
// =============================================================

// Margen para fechas en el futuro: un `modificado` posterior a
// ahora + 24 h se trata como no válido (relojes desfasados o datos
// manipulados). Suposición del arquitecto, documentada en IMP-1.
const MARGEN_FUTURO_MS = 24 * 60 * 60 * 1000

// Devuelve el instante en ms de `modificado`, o null si falta, está
// mal formado o pasa de ahora + 24 h.
function _instanteValido(modificado, ahora) {
  if (typeof modificado !== 'string' || modificado === '') return null
  const ms = Date.parse(modificado)
  if (!Number.isFinite(ms)) return null
  if (ms > ahora + MARGEN_FUTURO_MS) return null
  return ms
}

// Fusiona las credenciales de un backup con las del vault local.
//
// Regla (opción (a) del gate de IMP-1, por credencial):
// · `id` solo en el backup → se agrega            (cuenta en `agregadas`)
// · `id` solo en local     → se conserva tal cual (no cuenta: el backup no lo trae)
// · `id` en los dos lados:
//     - las dos fechas válidas y la del backup es más reciente → gana el backup
//                                                    (cuenta en `actualizadas`)
//     - en cualquier otro caso (local más reciente, fechas iguales,
//       fecha que falta, mal formada o en el futuro) → gana la local
//                                                    (cuenta en `conservadas`)
// · La ganadora conserva su `modificado` original (no se reescribe).
// · No hay tombstones: una credencial borrada en local después del
//   backup vuelve con la importación (comportamiento esperado).
//
// Orden del resultado: el del backup, con la versión ganadora en la
// posición de su `id`, seguido de las credenciales que solo están en local.
//
// backup, local: arrays de credenciales (cada una con `id`).
// ahora: instante de referencia en ms (Date.now() en producción).
export function resolverFusion(backup, local, ahora) {
  const localPorId = new Map()
  for (const cred of local) localPorId.set(cred.id, cred)

  const idsBackup = new Set()
  const credenciales = []
  let agregadas = 0
  let actualizadas = 0
  let conservadas = 0

  for (const credBackup of backup) {
    idsBackup.add(credBackup.id)
    const credLocal = localPorId.get(credBackup.id)

    if (credLocal === undefined) {
      credenciales.push(credBackup)
      agregadas++
      continue
    }

    const msBackup = _instanteValido(credBackup.modificado, ahora)
    const msLocal  = _instanteValido(credLocal.modificado, ahora)

    if (msBackup !== null && msLocal !== null && msBackup > msLocal) {
      credenciales.push(credBackup)
      actualizadas++
    } else {
      credenciales.push(credLocal)
      conservadas++
    }
  }

  for (const cred of local) {
    if (!idsBackup.has(cred.id)) credenciales.push(cred)
  }

  return { credenciales, agregadas, actualizadas, conservadas }
}
