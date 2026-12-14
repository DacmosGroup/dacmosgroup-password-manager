// =============================================================
// backup-reminder.js — Dacmos Password Manager
// Regla del recordatorio de backup (UX-BKP-1, solo Android).
//
// Lógica pura, SIN imports y SIN acceso a storage, igual que fusion.js:
// recibe el estado local y las credenciales de la sesión y decide.
//
// `backupEstado` se guarda en IndexedDB fuera del cifrado. Es metadato
// local sin secretos: { ultimo: ISO|null, pospuestoHasta: ISO|null }.
// Manipularlo solo puede callar el aviso o mostrarlo de más.
// =============================================================

const DIA_MS = 24 * 60 * 60 * 1000

// Decisión del PO (2026-12-14)
const UMBRAL_MS   = 14 * DIA_MS
const POSPONER_MS = 7 * DIA_MS

// Mismo margen que fusion.js: una fecha posterior a ahora + 24 h no es válida
const MARGEN_FUTURO_MS = DIA_MS

function _instante(iso, maximo) {
  if (typeof iso !== 'string' || iso === '') return null
  const ms = Date.parse(iso)
  return Number.isFinite(ms) && ms <= maximo ? ms : null
}

/**
 * Decide si hay que recordar el backup.
 *
 * @param {{ ultimo?: string|null, pospuestoHasta?: string|null }|null|undefined} estado
 * @param {Array<{ modificado?: string }>} credenciales
 * @param {number} ahora - instante en ms (Date.now() en producción)
 * @returns {'sin-registro'|'antiguo'|null}
 */
export function evaluarAviso(estado, credenciales, ahora) {
  // Una posposición más larga que la que ofrece la app no es válida (reloj mal puesto)
  const pospuesto = _instante(estado?.pospuestoHasta, ahora + POSPONER_MS + MARGEN_FUTURO_MS)
  if (pospuesto !== null && pospuesto > ahora) return null

  const limite = ahora + MARGEN_FUTURO_MS
  const ultimo = _instante(estado?.ultimo, limite)
  if (ultimo === null) return 'sin-registro'
  if (ahora - ultimo < UMBRAL_MS) return null

  const cambio = credenciales.some(c => (_instante(c.modificado, limite) ?? 0) > ultimo)
  return cambio ? 'antiguo' : null
}

/**
 * Días de calendario desde el último backup (0 = hoy), o null si no hay
 * una fecha válida registrada.
 */
export function diasDesdeUltimo(estado, ahora) {
  const ultimo = _instante(estado?.ultimo, ahora + MARGEN_FUTURO_MS)
  if (ultimo === null) return null
  const medianoche = (ms) => new Date(ms).setHours(0, 0, 0, 0)
  // Math.round absorbe los días de 23 o 25 horas del cambio de hora
  return Math.max(0, Math.round((medianoche(ahora) - medianoche(ultimo)) / DIA_MS))
}

/** Estado tras un backup hecho en `fecha` (o restaurado desde uno de esa fecha) */
export function registrarBackup(fecha, ahora) {
  return { ultimo: _instante(fecha, ahora + MARGEN_FUTURO_MS) === null ? null : fecha, pospuestoHasta: null }
}

/** Estado tras pulsar "Ahora no" */
export function posponerAviso(estado, ahora) {
  return { ultimo: estado?.ultimo ?? null, pospuestoHasta: new Date(ahora + POSPONER_MS).toISOString() }
}
