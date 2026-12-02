// ================================================
// Dacmos Password Manager — Settings Logic
// E1.10: Export/Import vault cifrado
// F1.4:  Exportar en múltiples formatos (CSV)
// ================================================

import {
  configurarVault,
  cambiarMasterPassword,
  exportarVaultBackup,
  importarVaultBackup,
  desbloquearVault,
  cargarVaultDescifrado,
} from '../../crypto/engine.js'

import { generarCSVGenerico, generarCSVBitwarden } from '../../export/csv-exporter.js'

import { inicializarWizardImport } from './import-wizard.js'

import { t, walkI18n } from '../../i18n/t.js'

// ── Referencias al DOM ──
const inputNuevaMaster     = document.getElementById('inputNuevaMaster')
const inputConfirmarMaster = document.getElementById('inputConfirmarMaster')
const errorMaster          = document.getElementById('errorMaster')
const successMaster        = document.getElementById('successMaster')
const strengthFill         = document.getElementById('strengthFill')
const strengthLabel        = document.getElementById('strengthLabel')
const selectAutoLock       = document.getElementById('selectAutoLock')
const selectClipboard      = document.getElementById('selectClipboard')
const successSeguridad     = document.getElementById('successSeguridad')
const panelConfigurar      = document.getElementById('panelConfigurar')
const panelCambiar         = document.getElementById('panelCambiar')

// ── Sincronización Google Drive (F2.1 — F2.3) ──

const SYNC_BADGE = {
  desconectado:  { texto: t('sync.badge_disconnected'), cls: 'sync-badge-off'  },
  sincronizando: { texto: t('sync.badge_syncing'),      cls: 'sync-badge-sync' },
  sincronizado:  { texto: t('sync.badge_synced'),       cls: 'sync-badge-ok'   },
  pendiente:     { texto: t('sync.badge_pending'),      cls: 'sync-badge-warn' },
  error:         { texto: t('sync.badge_error'),        cls: 'sync-badge-err'  },
}

async function cargarEstadoSync() {
  const estado = await new Promise(resolve =>
    chrome.runtime.sendMessage({ tipo: 'SYNC_OBTENER_ESTADO' }, resolve)
  )

  const badge     = document.getElementById('syncBadgeGoogle')
  const btnCon    = document.getElementById('btnConectarGoogle')
  const btnDes    = document.getElementById('btnDesconectarGoogle')
  const btnSync   = document.getElementById('btnSyncAhora')
  const lastTime  = document.getElementById('syncLastTime')

  if (!badge) return

  const ui = SYNC_BADGE[estado?.estado] ?? SYNC_BADGE.desconectado
  badge.textContent = ui.texto
  badge.className   = `sync-badge ${ui.cls}`

  const conectado = estado?.proveedor === 'google-drive'
  btnCon.classList.toggle('hidden',  conectado)
  btnDes.classList.toggle('hidden', !conectado)
  btnSync.classList.toggle('hidden', !conectado)

  if (conectado && estado.ultimaSync) {
    const fecha = new Date(estado.ultimaSync).toLocaleString('es', {
      day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
    })
    lastTime.textContent = t('sync.last_time', { fecha })
  } else {
    lastTime.textContent = ''
  }
}

async function conectarGoogle() {
  const btnCon    = document.getElementById('btnConectarGoogle')
  const errorEl   = document.getElementById('errorSync')
  const successEl = document.getElementById('successSync')
  errorEl.classList.add('hidden')
  successEl.classList.add('hidden')

  btnCon.textContent = t('settings.sync_connecting')
  btnCon.disabled    = true

  const resp = await new Promise(resolve =>
    chrome.runtime.sendMessage({ tipo: 'SYNC_CONECTAR' }, resolve)
  )

  btnCon.textContent = t('settings.sync_btn_connect_google')
  btnCon.disabled    = false

  if (resp?.ok) {
    mostrarExito(successEl, t('sync.ok_google_connected'))
    await cargarEstadoSync()
  } else {
    mostrarError(errorEl, resp?.error || t('sync.error_connect_google'))
  }
}

async function desconectarGoogle() {
  if (!confirm(t('settings.sync_confirm_google'))) return

  const errorEl   = document.getElementById('errorSync')
  const successEl = document.getElementById('successSync')
  errorEl.classList.add('hidden')
  successEl.classList.add('hidden')

  const resp = await new Promise(resolve =>
    chrome.runtime.sendMessage({ tipo: 'SYNC_DESCONECTAR' }, resolve)
  )

  if (resp?.ok) {
    mostrarExito(successEl, t('sync.ok_google_disconnected'))
    await cargarEstadoSync()
  } else {
    mostrarError(errorEl, resp?.error || t('sync.error_disconnect'))
  }
}

async function syncAhora() {
  const btnSync   = document.getElementById('btnSyncAhora')
  const errorEl   = document.getElementById('errorSync')
  const successEl = document.getElementById('successSync')
  errorEl.classList.add('hidden')
  successEl.classList.add('hidden')

  btnSync.textContent = t('settings.sync_syncing')
  btnSync.disabled    = true

  const resp = await new Promise(resolve =>
    chrome.runtime.sendMessage({ tipo: 'SYNC_SINCRONIZAR' }, resolve)
  )

  btnSync.textContent = t('settings.sync_btn_sync_now')
  btnSync.disabled    = false

  if (resp?.ok) {
    mostrarExito(successEl, t('sync.ok_uploaded'))
    await cargarEstadoSync()
  } else {
    mostrarError(errorEl, resp?.error || t('sync.error_sync_google'))
  }
}

// ── Sincronización OneDrive (F2.x) ──

async function cargarEstadoSyncOneDrive() {
  const estado = await new Promise(resolve =>
    chrome.runtime.sendMessage({ tipo: 'SYNC_OBTENER_ESTADO' }, resolve)
  )

  const badge    = document.getElementById('syncBadgeOneDrive')
  const btnCon   = document.getElementById('btn-conectar-onedrive')
  const btnDes   = document.getElementById('btnDesconectarOneDrive')
  const btnSync  = document.getElementById('btnSyncAhoraOneDrive')
  const lastTime = document.getElementById('syncLastTimeOneDrive')

  if (!badge) return

  const conectado = estado?.proveedor === 'onedrive'
  const ui = conectado ? (SYNC_BADGE[estado?.estado] ?? SYNC_BADGE.desconectado) : SYNC_BADGE.desconectado
  badge.textContent = ui.texto
  badge.className   = `sync-badge ${ui.cls}`

  btnCon.classList.toggle('hidden',  conectado)
  btnDes.classList.toggle('hidden', !conectado)
  btnSync.classList.toggle('hidden', !conectado)

  if (conectado && estado.ultimaSync) {
    const fecha = new Date(estado.ultimaSync).toLocaleString('es', {
      day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
    })
    lastTime.textContent = t('sync.last_time', { fecha })
  } else {
    lastTime.textContent = ''
  }
}

async function conectarOneDrive() {
  const btnCon    = document.getElementById('btn-conectar-onedrive')
  const errorEl   = document.getElementById('errorSync')
  const successEl = document.getElementById('successSync')
  errorEl.classList.add('hidden')
  successEl.classList.add('hidden')

  btnCon.textContent = t('settings.sync_connecting')
  btnCon.disabled    = true

  const resp = await new Promise(resolve =>
    chrome.runtime.sendMessage({ tipo: 'SYNC_CONECTAR_ONEDRIVE' }, resolve)
  )

  btnCon.textContent = t('settings.sync_btn_connect_ms')
  btnCon.disabled    = false

  if (resp?.ok) {
    mostrarExito(successEl, t('sync.ok_onedrive_connected'))
    await cargarEstadoSyncOneDrive()
  } else {
    mostrarError(errorEl, resp?.error || t('sync.error_connect_ms'))
  }
}

async function desconectarOneDrive() {
  if (!confirm(t('settings.sync_confirm_onedrive'))) return

  const errorEl   = document.getElementById('errorSync')
  const successEl = document.getElementById('successSync')
  errorEl.classList.add('hidden')
  successEl.classList.add('hidden')

  const resp = await new Promise(resolve =>
    chrome.runtime.sendMessage({ tipo: 'SYNC_DESCONECTAR_ONEDRIVE' }, resolve)
  )

  if (resp?.ok) {
    mostrarExito(successEl, t('sync.ok_onedrive_disconnected'))
    await cargarEstadoSyncOneDrive()
  } else {
    mostrarError(errorEl, resp?.error || t('sync.error_disconnect'))
  }
}

async function syncAhoraOneDrive() {
  const btnSync   = document.getElementById('btnSyncAhoraOneDrive')
  const errorEl   = document.getElementById('errorSync')
  const successEl = document.getElementById('successSync')
  errorEl.classList.add('hidden')
  successEl.classList.add('hidden')

  btnSync.textContent = t('settings.sync_syncing')
  btnSync.disabled    = true

  const resp = await new Promise(resolve =>
    chrome.runtime.sendMessage({ tipo: 'SYNC_SINCRONIZAR_ONEDRIVE' }, resolve)
  )

  btnSync.textContent = t('settings.sync_btn_sync_now')
  btnSync.disabled    = false

  if (resp?.ok) {
    mostrarExito(successEl, t('sync.ok_uploaded'))
    await cargarEstadoSyncOneDrive()
  } else {
    mostrarError(errorEl, resp?.error || t('sync.error_sync_onedrive'))
  }
}

// ── Inicialización ──
async function inicializar() {
  walkI18n()
  // Inyectar versión dinámica desde el manifest — evita desincronización con bumps
  const { version } = chrome.runtime.getManifest()
  document.getElementById('versionActual').textContent = version

  await cargarConfiguracion()
  await determinarPanel()
  await cargarEstadoSync()
  await cargarEstadoSyncOneDrive()
}

async function determinarPanel() {
  const { vaultConfigurado } = await new Promise((resolve) => {
    chrome.storage.local.get(['vaultConfigurado'], resolve)
  })

  if (vaultConfigurado) {
    panelConfigurar.classList.add('hidden')
    panelCambiar.classList.remove('hidden')
  } else {
    panelConfigurar.classList.remove('hidden')
    panelCambiar.classList.add('hidden')
  }
}

async function cargarConfiguracion() {
  return new Promise((resolve) => {
    chrome.storage.local.get(['config'], (result) => {
      const config = result.config || {}
      if (config.autoLock  !== undefined) selectAutoLock.value  = config.autoLock
      if (config.clipboard !== undefined) selectClipboard.value = config.clipboard
      resolve()
    })
  })
}

// ── Evaluador de fortaleza ──
function evaluarFortaleza(password, fillEl, labelEl) {
  let puntos = 0
  if (password.length >= 8)            puntos++
  if (password.length >= 12)           puntos++
  if (/[A-Z]/.test(password))         puntos++
  if (/[0-9]/.test(password))         puntos++
  if (/[^A-Za-z0-9]/.test(password)) puntos++

  const niveles = [
    { label: '',                               color: 'transparent', ancho: '0%'   },
    { label: t('common.strength_very_weak'),   color: '#e74c3c',     ancho: '20%'  },
    { label: t('common.strength_weak'),        color: '#e67e22',     ancho: '40%'  },
    { label: t('common.strength_fair'),        color: '#f39c12',     ancho: '60%'  },
    { label: t('common.strength_strong'),      color: '#2ecc71',     ancho: '80%'  },
    { label: t('common.strength_very_strong'), color: '#00d4ff',     ancho: '100%' },
  ]

  const nivel = niveles[puntos] || niveles[0]
  fillEl.style.width           = nivel.ancho
  fillEl.style.backgroundColor = nivel.color
  labelEl.textContent          = nivel.label
  labelEl.style.color          = nivel.color
  return puntos
}

// ── Configurar vault ──
async function guardarMasterPassword() {
  const nueva     = inputNuevaMaster.value
  const confirmar = inputConfirmarMaster.value

  errorMaster.classList.add('hidden')
  successMaster.classList.add('hidden')

  if (!nueva || !confirmar) { mostrarError(errorMaster, t('settings.master_error_fields')); return }
  if (nueva.length < 12)    { mostrarError(errorMaster, t('settings.master_error_min_length')); return }
  if (nueva !== confirmar)  { mostrarError(errorMaster, t('settings.master_error_mismatch')); return }

  const fortaleza = evaluarFortaleza(nueva, strengthFill, strengthLabel)
  if (fortaleza < 3) {
    mostrarError(errorMaster, t('settings.master_error_weak'))
    return
  }

  const btnGuardar = document.getElementById('btnGuardarMaster')
  btnGuardar.textContent = t('settings.master_btn_save_loading')
  btnGuardar.disabled    = true

  try {
    await configurarVault(nueva)
    await new Promise((resolve) => chrome.storage.local.set({ sesionActiva: true }, resolve))

    inputNuevaMaster.value     = ''
    inputConfirmarMaster.value = ''
    strengthFill.style.width   = '0%'
    strengthLabel.textContent  = ''

    mostrarExito(successMaster, t('settings.master_success_configured'))
    setTimeout(() => {
      panelConfigurar.classList.add('hidden')
      panelCambiar.classList.remove('hidden')
    }, 2000)
  } catch (error) {
    mostrarError(errorMaster, t('settings.master_error_generic'))
  } finally {
    btnGuardar.textContent = t('settings.master_btn_save')
    btnGuardar.disabled    = false
  }
}

// ── Cambiar contraseña maestra ──
async function cambiarPassword() {
  const actual    = document.getElementById('inputActualMaster').value
  const nueva     = document.getElementById('inputNuevaCambio').value
  const confirmar = document.getElementById('inputConfirmarCambio').value
  const errorEl   = document.getElementById('errorCambio')
  const successEl = document.getElementById('successCambio')
  const fillEl    = document.getElementById('strengthFillCambio')
  const labelEl   = document.getElementById('strengthLabelCambio')

  errorEl.classList.add('hidden')
  successEl.classList.add('hidden')

  if (!actual || !nueva || !confirmar) { mostrarError(errorEl, t('settings.master_error_all_fields')); return }
  if (nueva.length < 12)  { mostrarError(errorEl, t('settings.master_error_min_length')); return }
  if (nueva !== confirmar) { mostrarError(errorEl, t('settings.master_error_mismatch')); return }
  if (actual === nueva)    { mostrarError(errorEl, t('settings.master_error_same_pass')); return }

  const fortaleza = evaluarFortaleza(nueva, fillEl, labelEl)
  if (fortaleza < 3) { mostrarError(errorEl, t('settings.master_error_weak')); return }

  const btnCambiar = document.getElementById('btnCambiarMaster')
  btnCambiar.textContent = t('settings.master_btn_change_loading')
  btnCambiar.disabled    = true

  try {
    await cambiarMasterPassword(actual, nueva)
    document.getElementById('inputActualMaster').value    = ''
    document.getElementById('inputNuevaCambio').value     = ''
    document.getElementById('inputConfirmarCambio').value = ''
    fillEl.style.width  = '0%'
    labelEl.textContent = ''
    mostrarExito(successEl, t('settings.master_success_changed'))
  } catch (error) {
    if (error.message === 'PASSWORD_INCORRECTA') {
      mostrarError(errorEl, t('settings.master_error_incorrect'))
    } else {
      mostrarError(errorEl, t('settings.master_error_change'))
    }
  } finally {
    btnCambiar.textContent = t('settings.master_btn_change')
    btnCambiar.disabled    = false
  }
}

// ── Guardar configuración de seguridad ──
async function guardarConfigSeguridad() {
  const config = {
    autoLock:  parseInt(selectAutoLock.value),
    clipboard: parseInt(selectClipboard.value),
  }
  await new Promise((resolve) => chrome.storage.local.set({ config }, resolve))
  mostrarExito(successSeguridad, t('settings.security_saved'))
}

// ── Helper de descarga de archivos ──
// Genera un blob y lo descarga sin necesidad de backend.
function descargarArchivo(contenido, tipo, nombre) {
  const blob = new Blob([contenido], { type: tipo })
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href     = url
  a.download = nombre
  a.click()
  URL.revokeObjectURL(url)
}

// ── Gestión de paneles de exportación/importación ──
// Cierra todos los paneles y resetea el estado de los formularios CSV.
function cerrarTodosLosPaneles() {
  document.getElementById('formExportar').classList.add('hidden')
  document.getElementById('formImportar').classList.add('hidden')
  cerrarFormCSVGenerico()
  cerrarFormCSVBitwarden()
}

function cerrarFormCSVGenerico() {
  document.getElementById('formExportarCSVGenerico').classList.add('hidden')
  resetCSVGenerico()
}

function cerrarFormCSVBitwarden() {
  document.getElementById('formExportarCSVBitwarden').classList.add('hidden')
  resetCSVBitwarden()
}

// Resetea el estado interno del formulario CSV genérico.
function resetCSVGenerico() {
  document.getElementById('ackCSVGenerico').checked        = false
  document.getElementById('inputPassCSVGenerico').value    = ''
  document.getElementById('grupoPassCSVGenerico').style.display = 'none'
  document.getElementById('errorCSVGenerico').classList.add('hidden')
  document.getElementById('btnConfirmarCSVGenerico').disabled  = true
}

// Resetea el estado interno del formulario CSV Bitwarden.
function resetCSVBitwarden() {
  document.getElementById('ackCSVBitwarden').checked        = false
  document.getElementById('inputPassCSVBitwarden').value    = ''
  document.getElementById('grupoPassCSVBitwarden').style.display = 'none'
  document.getElementById('errorCSVBitwarden').classList.add('hidden')
  document.getElementById('btnConfirmarCSVBitwarden').disabled  = true
}

// ── EXPORTAR JSON cifrado (comportamiento original) ──
function mostrarFormExportar() {
  const target    = document.getElementById('formExportar')
  const yaAbierto = !target.classList.contains('hidden')
  cerrarTodosLosPaneles()
  if (!yaAbierto) target.classList.remove('hidden')
}

async function confirmarExportar() {
  const password = document.getElementById('inputExportarPass').value
  const errorEl  = document.getElementById('errorExportar')
  errorEl.classList.add('hidden')

  if (!password) { mostrarError(errorEl, t('settings.backup_error_no_password')); return }

  const btn = document.getElementById('btnConfirmarExportar')
  btn.textContent = t('settings.backup_btn_download_loading')
  btn.disabled    = true

  try {
    const backup = await exportarVaultBackup(password)
    const fecha  = new Date().toISOString().split('T')[0]
    descargarArchivo(
      JSON.stringify(backup, null, 2),
      'application/json',
      `dacmosgroup-vault-backup-${fecha}.json`
    )
    document.getElementById('inputExportarPass').value = ''
    document.getElementById('formExportar').classList.add('hidden')
    alert(t('settings.backup_success_exported'))
  } catch (error) {
    if (error.message === 'PASSWORD_INCORRECTA') {
      mostrarError(errorEl, t('settings.backup_error_wrong_pass'))
    } else {
      mostrarError(errorEl, t('settings.backup_error_export'))
    }
  } finally {
    btn.textContent = t('settings.backup_btn_download')
    btn.disabled    = false
  }
}

// ── EXPORTAR CSV genérico ──
function mostrarFormCSVGenerico() {
  const target    = document.getElementById('formExportarCSVGenerico')
  const yaAbierto = !target.classList.contains('hidden')
  cerrarTodosLosPaneles()
  if (!yaAbierto) target.classList.remove('hidden')
}

// Habilita el botón de descarga solo cuando checkbox está marcado Y hay contraseña.
function actualizarBtnCSVGenerico() {
  const ack  = document.getElementById('ackCSVGenerico').checked
  const pass = document.getElementById('inputPassCSVGenerico').value
  document.getElementById('btnConfirmarCSVGenerico').disabled = !(ack && pass)
}

async function confirmarExportarCSVGenerico() {
  const password = document.getElementById('inputPassCSVGenerico').value
  const errorEl  = document.getElementById('errorCSVGenerico')
  errorEl.classList.add('hidden')

  if (!password) { mostrarError(errorEl, t('settings.backup_error_no_password')); return }

  const btn = document.getElementById('btnConfirmarCSVGenerico')
  btn.textContent = t('settings.backup_btn_download_csv_loading')
  btn.disabled    = true

  try {
    const clave = await desbloquearVault(password)
    if (!clave) throw new Error('PASSWORD_INCORRECTA')

    const credenciales = await cargarVaultDescifrado(clave)
    const contenido    = generarCSVGenerico(credenciales)
    const fecha        = new Date().toISOString().split('T')[0]
    descargarArchivo(contenido, 'text/csv;charset=utf-8;', `dacmos-export-${fecha}.csv`)

    cerrarFormCSVGenerico()
  } catch (error) {
    if (error.message === 'PASSWORD_INCORRECTA') {
      mostrarError(errorEl, t('settings.backup_error_wrong_pass'))
    } else {
      mostrarError(errorEl, t('settings.backup_error_export'))
    }
    // Restaurar el botón preservando el estado del checkbox
    btn.textContent = t('settings.backup_btn_download_csv')
    actualizarBtnCSVGenerico()
  }
}

// ── EXPORTAR CSV Bitwarden ──
function mostrarFormCSVBitwarden() {
  const target    = document.getElementById('formExportarCSVBitwarden')
  const yaAbierto = !target.classList.contains('hidden')
  cerrarTodosLosPaneles()
  if (!yaAbierto) target.classList.remove('hidden')
}

// Habilita el botón de descarga solo cuando checkbox está marcado Y hay contraseña.
function actualizarBtnCSVBitwarden() {
  const ack  = document.getElementById('ackCSVBitwarden').checked
  const pass = document.getElementById('inputPassCSVBitwarden').value
  document.getElementById('btnConfirmarCSVBitwarden').disabled = !(ack && pass)
}

async function confirmarExportarCSVBitwarden() {
  const password = document.getElementById('inputPassCSVBitwarden').value
  const errorEl  = document.getElementById('errorCSVBitwarden')
  errorEl.classList.add('hidden')

  if (!password) { mostrarError(errorEl, t('settings.backup_error_no_password')); return }

  const btn = document.getElementById('btnConfirmarCSVBitwarden')
  btn.textContent = t('settings.backup_btn_download_csv_loading')
  btn.disabled    = true

  try {
    const clave = await desbloquearVault(password)
    if (!clave) throw new Error('PASSWORD_INCORRECTA')

    const credenciales = await cargarVaultDescifrado(clave)
    const contenido    = generarCSVBitwarden(credenciales)
    const fecha        = new Date().toISOString().split('T')[0]
    descargarArchivo(contenido, 'text/csv;charset=utf-8;', `dacmos-bitwarden-${fecha}.csv`)

    cerrarFormCSVBitwarden()
  } catch (error) {
    if (error.message === 'PASSWORD_INCORRECTA') {
      mostrarError(errorEl, t('settings.backup_error_wrong_pass'))
    } else {
      mostrarError(errorEl, t('settings.backup_error_export'))
    }
    btn.textContent = t('settings.backup_btn_download_csv')
    actualizarBtnCSVBitwarden()
  }
}

// ── IMPORTAR vault ──
function mostrarFormImportar() {
  const target    = document.getElementById('formImportar')
  const yaAbierto = !target.classList.contains('hidden')
  cerrarTodosLosPaneles()
  if (!yaAbierto) target.classList.remove('hidden')
}

async function confirmarImportar() {
  const archivo   = document.getElementById('inputArchivoBackup').files[0]
  const password  = document.getElementById('inputImportarPass').value
  const errorEl   = document.getElementById('errorImportar')
  const successEl = document.getElementById('successImportar')

  errorEl.classList.add('hidden')
  successEl.classList.add('hidden')

  if (!archivo)  { mostrarError(errorEl, t('settings.backup_error_no_file')); return }
  if (!password) { mostrarError(errorEl, t('settings.backup_error_no_import_pass')); return }

  const btn = document.getElementById('btnConfirmarImportar')
  btn.textContent = t('settings.backup_btn_import_loading')
  btn.disabled    = true

  try {
    // IMP-2: leer y parsear por separado para que el mensaje diga la causa.
    // Los errores de lectura y de parseo se reemplazan por códigos propios:
    // el SyntaxError de JSON.parse trae un fragmento del archivo (con el CSV,
    // contraseñas en claro), así que nunca se muestra ni se registra.
    const backup = parsearBackup(await leerArchivoBackup(archivo))

    const resultado = await importarVaultBackup(backup, password)

    // IMP-3: las pestañas del vault abiertas tienen su propia lista en memoria y
    // guardan la lista completa al editar. Se les pide que se bloqueen (recargan y
    // vuelven a leer del storage al desbloquear). Sin pestañas abiertas no hay
    // receptor: se ignora el error.
    chrome.runtime.sendMessage({ tipo: 'VAULT_IMPORTADO' }).catch(() => {})

    document.getElementById('inputArchivoBackup').value = ''
    document.getElementById('inputImportarPass').value  = ''

    mostrarExito(successEl, t('settings.backup_success_imported', {
      agregadas:    resultado.agregadas,
      actualizadas: resultado.actualizadas,
      conservadas:  resultado.conservadas,
    }))

    setTimeout(() => {
      document.getElementById('formImportar').classList.add('hidden')
    }, 3000)
  } catch (error) {
    // Sin console.* ni error.message en la UI (IMP-2): solo se compara el código.
    mostrarError(errorEl, t(claveErrorImport(error)))
  } finally {
    btn.textContent = t('settings.backup_btn_import')
    btn.disabled    = false
  }
}

// Importar backup (IMP-2). Lee el archivo; si falla, lanza un código propio
// sin el error original.
async function leerArchivoBackup(archivo) {
  try {
    return await archivo.text()
  } catch {
    throw new Error('IMPORT_ARCHIVO_ILEGIBLE')
  }
}

// Importar backup (IMP-2). Parsea el JSON; si no es JSON o no es un objeto,
// lanza BACKUP_INVALIDO sin el SyntaxError (que trae un fragmento del archivo).
function parsearBackup(texto) {
  let backup
  try {
    backup = JSON.parse(texto)
  } catch {
    throw new Error('BACKUP_INVALIDO')
  }
  if (backup === null || typeof backup !== 'object') throw new Error('BACKUP_INVALIDO')
  return backup
}

// Importar backup (IMP-2). Clave i18n según el código del error. Solo compara
// códigos propios; el texto del error nunca llega a la UI.
function claveErrorImport(error) {
  const codigo = typeof error?.message === 'string' ? error.message : ''
  if (codigo === 'PASSWORD_INCORRECTA')           return 'settings.backup_error_wrong_import'
  if (codigo === 'IMPORT_PASSWORD_MISMATCH')      return 'settings.backup_error_mismatch'
  if (codigo === 'BACKUP_INVALIDO')               return 'settings.backup_error_invalid'
  if (codigo === 'IMPORT_ARCHIVO_ILEGIBLE')       return 'settings.backup_error_read'
  if (codigo === 'BACKUP_CREDENCIALES_INVALIDAS') return 'settings.backup_error_credentials'
  if (codigo.startsWith('VAULT_VERSION_INCOMPATIBLE')) return 'settings.backup_error_version'
  return 'settings.backup_error_import'
}

// ── Borrar todo ──
async function borrarTodo() {
  if (!confirm(t('settings.danger_confirm_1'))) return
  if (!confirm(t('settings.danger_confirm_2'))) return
  await new Promise((resolve) => chrome.storage.local.clear(resolve))
  alert(t('settings.danger_success'))
  window.location.reload()
}

// ── Helpers UI ──
function mostrarError(elemento, mensaje) {
  elemento.textContent = mensaje
  elemento.classList.remove('hidden')
}

function mostrarExito(elemento, mensaje) {
  elemento.textContent = mensaje
  elemento.classList.remove('hidden')
  setTimeout(() => elemento.classList.add('hidden'), 4000)
}

// ══════════════════════════════════════════
// Event Listeners
// ══════════════════════════════════════════

// Botón de retorno al inicio — cierra la pestaña
document.getElementById('btnInicio').addEventListener('click', () => window.close())

// ── Panel Configurar ──
inputNuevaMaster.addEventListener('input', (e) => {
  evaluarFortaleza(e.target.value, strengthFill, strengthLabel)
})

document.getElementById('btnToggleNueva').addEventListener('click', () => {
  inputNuevaMaster.type = inputNuevaMaster.type === 'password' ? 'text' : 'password'
})

document.getElementById('btnToggleConfirmar').addEventListener('click', () => {
  inputConfirmarMaster.type = inputConfirmarMaster.type === 'password' ? 'text' : 'password'
})

document.getElementById('btnGuardarMaster').addEventListener('click', guardarMasterPassword)

// ── Panel Cambiar ──
document.getElementById('inputNuevaCambio').addEventListener('input', (e) => {
  evaluarFortaleza(
    e.target.value,
    document.getElementById('strengthFillCambio'),
    document.getElementById('strengthLabelCambio')
  )
})

document.getElementById('btnToggleActual').addEventListener('click', () => {
  const el = document.getElementById('inputActualMaster')
  el.type  = el.type === 'password' ? 'text' : 'password'
})

document.getElementById('btnToggleNuevaCambio').addEventListener('click', () => {
  const el = document.getElementById('inputNuevaCambio')
  el.type  = el.type === 'password' ? 'text' : 'password'
})

document.getElementById('btnToggleConfirmarCambio').addEventListener('click', () => {
  const el = document.getElementById('inputConfirmarCambio')
  el.type  = el.type === 'password' ? 'text' : 'password'
})

document.getElementById('btnCambiarMaster').addEventListener('click', cambiarPassword)

// ── Seguridad ──
document.getElementById('btnGuardarSeguridad').addEventListener('click', guardarConfigSeguridad)

// ── Backup — Exportar JSON ──
document.getElementById('btnExportar').addEventListener('click', mostrarFormExportar)
document.getElementById('btnCancelarExportar').addEventListener('click', () => {
  document.getElementById('formExportar').classList.add('hidden')
})
document.getElementById('btnConfirmarExportar').addEventListener('click', confirmarExportar)
document.getElementById('btnToggleExportarPass').addEventListener('click', () => {
  const el = document.getElementById('inputExportarPass')
  el.type  = el.type === 'password' ? 'text' : 'password'
})

// ── Backup — Exportar CSV genérico ──
document.getElementById('btnExportarCSVGenerico').addEventListener('click', mostrarFormCSVGenerico)
document.getElementById('btnCancelarCSVGenerico').addEventListener('click', cerrarFormCSVGenerico)
document.getElementById('btnConfirmarCSVGenerico').addEventListener('click', confirmarExportarCSVGenerico)

// Checkbox: muestra el campo de contraseña y actualiza el estado del botón
document.getElementById('ackCSVGenerico').addEventListener('change', (e) => {
  document.getElementById('grupoPassCSVGenerico').style.display = e.target.checked ? '' : 'none'
  if (!e.target.checked) document.getElementById('inputPassCSVGenerico').value = ''
  actualizarBtnCSVGenerico()
})

// Contraseña: habilita el botón si checkbox está marcado y hay contraseña
document.getElementById('inputPassCSVGenerico').addEventListener('input', actualizarBtnCSVGenerico)

document.getElementById('btnTogglePassCSVGenerico').addEventListener('click', () => {
  const el = document.getElementById('inputPassCSVGenerico')
  el.type  = el.type === 'password' ? 'text' : 'password'
})

// ── Backup — Exportar CSV Bitwarden ──
document.getElementById('btnExportarCSVBitwarden').addEventListener('click', mostrarFormCSVBitwarden)
document.getElementById('btnCancelarCSVBitwarden').addEventListener('click', cerrarFormCSVBitwarden)
document.getElementById('btnConfirmarCSVBitwarden').addEventListener('click', confirmarExportarCSVBitwarden)

// Checkbox: muestra el campo de contraseña y actualiza el estado del botón
document.getElementById('ackCSVBitwarden').addEventListener('change', (e) => {
  document.getElementById('grupoPassCSVBitwarden').style.display = e.target.checked ? '' : 'none'
  if (!e.target.checked) document.getElementById('inputPassCSVBitwarden').value = ''
  actualizarBtnCSVBitwarden()
})

// Contraseña: habilita el botón si checkbox está marcado y hay contraseña
document.getElementById('inputPassCSVBitwarden').addEventListener('input', actualizarBtnCSVBitwarden)

document.getElementById('btnTogglePassCSVBitwarden').addEventListener('click', () => {
  const el = document.getElementById('inputPassCSVBitwarden')
  el.type  = el.type === 'password' ? 'text' : 'password'
})

// ── Backup — Importar vault ──
document.getElementById('btnImportar').addEventListener('click', mostrarFormImportar)
document.getElementById('btnCancelarImportar').addEventListener('click', () => {
  document.getElementById('formImportar').classList.add('hidden')
})
document.getElementById('btnConfirmarImportar').addEventListener('click', confirmarImportar)
document.getElementById('btnToggleImportarPass').addEventListener('click', () => {
  const el = document.getElementById('inputImportarPass')
  el.type  = el.type === 'password' ? 'text' : 'password'
})

// ── Sincronización ──
document.getElementById('btnConectarGoogle').addEventListener('click', conectarGoogle)
document.getElementById('btnDesconectarGoogle').addEventListener('click', desconectarGoogle)
document.getElementById('btnSyncAhora').addEventListener('click', syncAhora)

document.getElementById('btn-conectar-onedrive').addEventListener('click', conectarOneDrive)
document.getElementById('btnDesconectarOneDrive').addEventListener('click', desconectarOneDrive)
document.getElementById('btnSyncAhoraOneDrive').addEventListener('click', syncAhoraOneDrive)

// ── Zona de peligro ──
document.getElementById('btnBorrarTodo').addEventListener('click', borrarTodo)

// ── Inicializar wizard de importación CSV (F1.1) ──
inicializarWizardImport()

// ── Arrancar ──
inicializar()
