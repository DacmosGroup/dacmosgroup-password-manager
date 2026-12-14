/**
 * settings.js — Vista de configuración (F4.4 + F4.5)
 *
 * Secciones:
 *   1. Contraseña maestra (cambiar)
 *   2. Bloqueo automático (solo informativo en PWA v0.4.0)
 *   3. Portapapeles
 *   4. Backup (exportar / importar)
 *   5. Sincronización (Google Drive / OneDrive)
 *   6. Almacenamiento (F4.5) — estado de persistencia + uso
 *
 * Si la sesión no está activa, redirige a #/unlock.
 */

import {
  cambiarMasterPassword,
  exportarVaultBackup,
  importarVaultBackup,
  cargarVaultDescifrado,
} from '../../crypto/engine.js'
import { generarCSVGenerico, generarCSVBitwarden } from '../../export/csv-exporter.js'
import { inicializarWizardImportCSV }              from '../../import/import-wizard.js'
import { idbStorage }          from '../../storage/indexeddb-adapter.js'
import { verificarPersistencia } from '../../storage/persistence-manager.js'
import {
  sesionActiva, obtenerClave,
  establecerClave, limpiarSesion,
  obtenerCredenciales, establecerCredenciales,
} from '../../storage/session.js'
import {
  conectar as conectarGoogle, desconectar as desconectarGoogle,
  precargarGoogle, precargarAlAcercarse,
} from '../../auth/google-auth.js'
import { conectar as conectarMicrosoft, desconectar as desconectarMicrosoft, estaConectado as estaConectadoMicrosoft } from '../../auth/microsoft-auth.js'
import { GoogleDriveAdapter }  from '../../sync/google-drive-adapter.js'
import { OneDriveAdapter }     from '../../sync/onedrive-adapter.js'
import { sincronizar }         from '../../sync/sync-manager.js'
import { navegar }             from '../router.js'
import * as autoLock           from '../../auto-lock/auto-lock-manager.js'
import { initI18n, t }         from '../../i18n/i18n.js'
import { esPlataformaNativa } from '../../platform.js'
import { diasDesdeUltimo, registrarBackup } from '../../backup/backup-reminder.js'
import {
  esBiometriaDisponible,
  hayBiometriaConfigurada,
  configurarBiometria,
  desactivarBiometria,
} from '../../crypto/biometric-bridge.js'

// ── Modal seguro de contraseña (reemplaza prompt() nativo) ──
// Los estilos viven en main.css (IOS-EXP-1): antes se inyectaba un <style> que la CSP
// de la PWA (style-src 'self') bloqueaba, y el modal quedaba fuera de la pantalla.

/**
 * Solicita la contraseña maestra mediante un modal seguro con type="password".
 * Retorna la contraseña ingresada, o null si el usuario canceló.
 * Reemplaza prompt() nativo que mostraba la contraseña en texto plano (H-10).
 *
 * @param {string} titulo — texto descriptivo que aparece sobre el input
 * @returns {Promise<string|null>}
 */
function _pedirContrasena(titulo) {
  return new Promise((resolve) => {
    const overlay = document.createElement('div')
    overlay.className = 'dpm-pass-overlay'
    overlay.innerHTML = `
      <div class="dpm-pass-modal" role="dialog" aria-modal="true">
        <p class="dpm-pass-modal__titulo">${titulo}</p>
        <div class="dpm-pass-modal__campo">
          <input type="password" class="dpm-pass-modal__input" id="dpm-pass-input"
                 placeholder="${t('settings.modal.placeholder')}" autocomplete="current-password">
          <button type="button" class="dpm-pass-modal__toggle" id="dpm-pass-toggle"
                  aria-label="${t('settings.modal.aria.toggle')}">👁</button>
        </div>
        <div class="dpm-pass-modal__acciones">
          <button type="button" class="btn btn--pequeño btn--secundario" id="dpm-pass-cancelar">${t('settings.modal.btn.cancel')}</button>
          <button type="button" class="btn btn--pequeño btn--primario"   id="dpm-pass-ok">${t('settings.modal.btn.continue')}</button>
        </div>
      </div>`
    document.body.appendChild(overlay)

    const input    = overlay.querySelector('#dpm-pass-input')
    const btnOk    = overlay.querySelector('#dpm-pass-ok')
    const btnCan   = overlay.querySelector('#dpm-pass-cancelar')
    const btnToggle = overlay.querySelector('#dpm-pass-toggle')

    requestAnimationFrame(() => input.focus())

    const confirmar = () => { overlay.remove(); resolve(input.value || null) }
    const cancelar  = () => { overlay.remove(); resolve(null) }

    btnToggle.addEventListener('click', () => {
      input.type = input.type === 'password' ? 'text' : 'password'
    })
    btnOk.addEventListener('click',  confirmar)
    btnCan.addEventListener('click', cancelar)
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter')  confirmar()
      if (e.key === 'Escape') cancelar()
    })
  })
}

/** Monta la vista de settings en el contenedor dado */
export async function montar(contenedor) {
  if (!sesionActiva()) {
    await navegar('#/unlock')
    return
  }

  const [persistencia, syncConfig, bioDisponible, bioConfigurada] = await Promise.all([
    verificarPersistencia(),
    idbStorage.get(['syncConfig', 'config', 'backupEstado']),
    esBiometriaDisponible(),
    hayBiometriaConfigurada(),
  ])

  // Versión leída del manifest (fuente única de verdad — paridad con la
  // Extension que usa chrome.runtime.getManifest().version). Evita el drift
  // del literal hardcodeado que mostró v0.4.3 hasta v0.5.1.
  const versionApp = await _leerVersionManifest()

  const configActual  = syncConfig.config  ?? {}
  const nativo        = esPlataformaNativa()
  const syncConf      = syncConfig.syncConfig ?? {}
  const proveedorSync = syncConf.proveedor ?? null
  const idiomaActual  = configActual.idioma ?? 'auto'

  const estaConectadoGoogle    = proveedorSync === 'google-drive'
  const estaConectadoOneDrive  = estaConectadoMicrosoft()

  const _btnIdioma = (val, label) => {
    const activo = idiomaActual === val
    return `<button type="button" class="btn btn--pequeño ${activo ? 'btn--primario' : 'btn--secundario'}" data-idioma="${val}">${label}</button>`
  }

  contenedor.innerHTML = `
    <div class="vista">
      <h1 class="settings__titulo">${t('settings.titulo')}</h1>

      <!-- ── 0. Idioma ── -->
      <p class="seccion-titulo">${t('settings.section.language')}</p>
      <div class="settings__seccion tarjeta">
        <div class="settings__fila-info settings__idioma-info">
          <div class="settings__fila-titulo">${t('settings.language.title')}</div>
          <div class="settings__fila-descripcion">${t('settings.language.desc')}</div>
        </div>
        <div class="settings__idioma-selector" id="idioma-selector">
          ${_btnIdioma('auto', t('settings.language.auto'))}
          ${_btnIdioma('es',    'Español')}
          ${_btnIdioma('en',    'English')}
          ${_btnIdioma('pt_BR', 'Português')}
        </div>
      </div>

      <!-- ── 1. Contraseña Maestra ── -->
      <p class="seccion-titulo">${t('settings.section.master')}</p>
      <div class="settings__seccion tarjeta">
        <form id="form-cambiar-pass" novalidate>
          <div class="credform__campos">
            <div class="campo">
              <label for="s-pass-actual">${t('settings.master.label.current')}</label>
              <input type="password" id="s-pass-actual" class="input" autocomplete="current-password">
            </div>
            <div class="campo">
              <label for="s-pass-nueva">${t('settings.master.label.new')}</label>
              <input type="password" id="s-pass-nueva" class="input" autocomplete="new-password">
            </div>
            <div class="campo">
              <label for="s-pass-confirmar">${t('settings.master.label.confirm')}</label>
              <input type="password" id="s-pass-confirmar" class="input" autocomplete="new-password">
            </div>
          </div>
          <div class="unlock__error oculto" id="pass-error" role="alert"></div>
          <div class="unlock__error alerta--exito oculto" id="pass-exito" role="status"></div>
          <button type="submit" class="btn btn--primario" id="btn-cambiar-pass">${t('settings.master.btn.change')}</button>
        </form>
      </div>

      <!-- ── 2. Portapapeles ── -->
      <p class="seccion-titulo">${t('settings.section.clipboard')}</p>
      <div class="settings__seccion tarjeta">
        <div class="settings__fila">
          <div class="settings__fila-info">
            <div class="settings__fila-titulo">${t('settings.clipboard.title')}</div>
            <div class="settings__fila-descripcion">${t('settings.clipboard.desc')}</div>
          </div>
          <div class="settings__fila-accion">
            <label class="toggle">
              <input type="checkbox" id="s-limpiar-clip"
                     ${configActual.limpiarPortapapeles !== false ? 'checked' : ''}
                     aria-label="${t('settings.clipboard.aria')}">
              <span class="toggle__slider"></span>
            </label>
          </div>
        </div>
      </div>

      <!-- ── 2b. Bloqueo automático (F5-A) ── -->
      <p class="seccion-titulo">${t('settings.section.autolock')}</p>
      <div class="settings__seccion tarjeta">
        <div class="settings__fila">
          <div class="settings__fila-info">
            <div class="settings__fila-titulo">${t('settings.autolock.title')}</div>
            <div class="settings__fila-descripcion">${t('settings.autolock.desc')}</div>
          </div>
          <div class="settings__fila-accion">
            <select id="s-auto-lock" class="input">
              <option value="1"  ${(configActual.autoLock ?? 5) === 1  ? 'selected' : ''}>${t('settings.autolock.1m')}</option>
              <option value="5"  ${(configActual.autoLock ?? 5) === 5  ? 'selected' : ''}>${t('settings.autolock.5m')}</option>
              <option value="15" ${(configActual.autoLock ?? 5) === 15 ? 'selected' : ''}>${t('settings.autolock.15m')}</option>
              <option value="30" ${(configActual.autoLock ?? 5) === 30 ? 'selected' : ''}>${t('settings.autolock.30m')}</option>
              <option value="60" ${(configActual.autoLock ?? 5) === 60 ? 'selected' : ''}>${t('settings.autolock.1h')}</option>
              <option value="0"  ${(configActual.autoLock ?? 5) === 0  ? 'selected' : ''}>${t('settings.autolock.never')}</option>
            </select>
          </div>
        </div>
      </div>

      <!-- ── 3. Backup ── -->
      <p class="seccion-titulo">${t('settings.section.backup')}</p>
      <div class="settings__seccion tarjeta">
        <div class="settings__fila">
          <div class="settings__fila-info">
            <div class="settings__fila-titulo">${t('settings.backup.export.title')}</div>
            <div class="settings__fila-descripcion">${t('settings.backup.export.desc')}</div>
            ${nativo ? `<div class="settings__fila-descripcion" id="backup-ultimo">${_textoUltimoBackup(syncConfig.backupEstado)}</div>` : ''}
          </div>
          <div class="settings__fila-accion">
            <button class="btn btn--pequeño btn--secundario" id="btn-exportar" type="button">${t('common.export')}</button>
          </div>
        </div>
        <div class="settings__fila">
          <div class="settings__fila-info">
            <div class="settings__fila-titulo">${t('settings.backup.import.title')}</div>
            <div class="settings__fila-descripcion">${t('settings.backup.import.desc')}</div>
          </div>
          <div class="settings__fila-accion">
            <label class="btn btn--pequeño btn--secundario">
              ${t('common.import.btn')}
              <input type="file" id="input-importar" accept=".json" class="archivo-entrada-oculta">
            </label>
          </div>
        </div>
        <div class="unlock__error oculto" id="backup-msg" role="alert"></div>
      </div>

      <!-- ── 3b. Exportar / Importar CSV ── -->
      <p class="seccion-titulo">${t('settings.section.csv')}</p>
      <div class="settings__seccion tarjeta">
        <div class="settings__fila">
          <div class="settings__fila-info">
            <div class="settings__fila-titulo">${t('settings.csv.export.title')}</div>
            <div class="settings__fila-descripcion">${t('settings.csv.export.desc')}</div>
          </div>
          <div class="settings__fila-accion settings__fila-accion--multiple">
            <button class="btn btn--pequeño btn--secundario" id="btn-exportar-csv-generico" type="button">${t('settings.csv.btn.generic')}</button>
            <button class="btn btn--pequeño btn--secundario" id="btn-exportar-csv-bitwarden" type="button">${t('settings.csv.btn.bitwarden')}</button>
          </div>
        </div>
        <div class="settings__fila">
          <div class="settings__fila-info">
            <div class="settings__fila-titulo">${t('settings.csv.import.title')}</div>
            <div class="settings__fila-descripcion">${t('settings.csv.import.desc')}</div>
          </div>
          <div class="settings__fila-accion">
            <button class="btn btn--pequeño btn--secundario" id="btnAbrirImportarCSV" type="button">${t('common.import.btn')}</button>
          </div>
        </div>
        <!-- ── Wizard de importación CSV (oculto por defecto) ── -->
        <div id="panelImportarCSV" class="hidden">
          <div class="settings__csv-wizard">
            <label class="campo">
              <span class="campo__etiqueta">${t('settings.csv.file.label')}</span>
              <input type="file" id="inputArchivoCSV" accept=".csv" class="input">
            </label>
            <div id="grupoFormatoCSV" class="settings__csv-grupo">
              <div id="badgeFormatoCSV" class="import-format-badge"></div>
              <select id="selectFormatoCSV" class="input">
                <option value="">${t('settings.csv.format.auto')}</option>
                <option value="google">Google Password Manager</option>
                <option value="bitwarden">Bitwarden</option>
                <option value="lastpass">LastPass</option>
                <option value="1password">1Password</option>
                <option value="generico">${t('settings.csv.format.generic')}</option>
              </select>
            </div>
            <div id="errorImportarCSV" class="unlock__error hidden" role="alert"></div>
            <div id="grupoAccionesCSV" class="settings__csv-wizard-acciones settings__csv-grupo">
              <button class="btn btn--pequeño btn--primario"   id="btnPrevisualizarCSV"    type="button">${t('settings.csv.btn.preview')}</button>
              <button class="btn btn--pequeño btn--secundario" id="btnCancelarImportarCSV" type="button">${t('common.cancel')}</button>
            </div>
            <div id="panelPreviewCSV" class="hidden">
              <div id="resumenPreviewCSV" class="csv-resumen"></div>
              <div class="csv-tabla-scroll">
                <table class="csv-preview-table">
                  <thead>
                    <tr>
                      <th>${t('settings.csv.table.site')}</th>
                      <th>${t('settings.csv.table.url')}</th>
                      <th>${t('settings.csv.table.user')}</th>
                      <th>${t('settings.csv.table.password')}</th>
                      <th>${t('settings.csv.table.status')}</th>
                    </tr>
                  </thead>
                  <tbody id="tbodyPreviewCSV"></tbody>
                </table>
              </div>
              <button class="btn btn--pequeño btn--primario" id="btnConfirmarImportarCSV" type="button" disabled>${t('common.import.btn')}</button>
            </div>
            <div id="successImportarCSV" class="unlock__error alerta--exito hidden" role="status"></div>
          </div>
        </div>
        <div class="unlock__error oculto" id="csv-msg" role="alert"></div>
      </div>

      <!-- ── 4. Sincronización ──
           D1-12: en Android no se renderiza (OAuth en WebView no es fiable y el
           sync sin los guards de SG-1 no se habilita). Ver SY-1. -->
      ${nativo ? `
      <p class="seccion-titulo" id="seccion-sync">${t('settings.section.sync')}</p>
      <div class="settings__seccion tarjeta">
        <div class="settings__fila">
          <div class="settings__fila-info">
            <div class="settings__fila-descripcion">${t('settings.sync.native.future')}</div>
          </div>
        </div>
      </div>` : `
      <p class="seccion-titulo" id="seccion-sync">${t('settings.section.sync')}</p>
      <div class="settings__seccion tarjeta">
        <!-- Google Drive -->
        <div class="settings__fila">
          <div class="settings__fila-info">
            <div class="settings__fila-titulo">${t('settings.sync.google.title')}</div>
            <div class="settings__fila-descripcion">
              ${estaConectadoGoogle ? t('settings.sync.connected') : t('settings.sync.disconnected')}
            </div>
          </div>
          <div class="settings__fila-accion settings__fila-accion--multiple">
            ${estaConectadoGoogle
              ? `<button class="btn btn--pequeño btn--secundario" id="btn-sync-google" type="button">${t('settings.sync.btn.sync')}</button>
                 <button class="btn btn--pequeño btn--peligro"   id="btn-desconectar-google" type="button">${t('common.disconnect')}</button>`
              : `<button class="btn btn--pequeño btn--primario"  id="btn-conectar-google" type="button">${t('common.connect')}</button>`
            }
          </div>
        </div>
        <!-- OneDrive -->
        <div class="settings__fila">
          <div class="settings__fila-info">
            <div class="settings__fila-titulo">${t('settings.sync.onedrive.title')}</div>
            <div class="settings__fila-descripcion">
              ${estaConectadoOneDrive ? t('settings.sync.connected') : t('settings.sync.disconnected')}
            </div>
          </div>
          <div class="settings__fila-accion settings__fila-accion--multiple">
            ${estaConectadoOneDrive
              ? `<button class="btn btn--pequeño btn--secundario" id="btn-sync-onedrive" type="button">${t('settings.sync.btn.sync')}</button>
                 <button class="btn btn--pequeño btn--peligro"   id="btn-desconectar-onedrive" type="button">${t('common.disconnect')}</button>`
              : `<button class="btn btn--pequeño btn--primario"  id="btn-conectar-onedrive" type="button">${t('common.connect')}</button>`
            }
          </div>
        </div>
        <div class="unlock__error oculto" id="sync-msg" role="alert"></div>
      </div>`}

      <!-- ── 5. Almacenamiento (F4.5) ── -->
      <p class="seccion-titulo">${t('settings.section.storage')}</p>
      <div class="settings__seccion tarjeta">
        <div class="settings__estado-persistencia">
          ${nativo
            ? t('settings.storage.native')
            : persistencia.persistente
              ? t('settings.storage.protected')
              : persistencia.soportada
                ? t('settings.storage.evictable')
                : t('settings.storage.unknown')
          }
        </div>
        ${persistencia.soportada ? `
        <p class="settings__uso-storage">
          ${t('settings.storage.usage', {
            used:  _formatearBytes(persistencia.usoBytes),
            quota: _formatearBytes(persistencia.cuotaBytes),
          })}
        </p>` : ''}
      </div>

      <!-- ── Sesión ── -->
      <p class="seccion-titulo">${t('settings.section.session')}</p>
      <div class="settings__seccion tarjeta">

        ${bioDisponible ? `
        <div class="settings__fila" id="fila-biometria">
          <div class="settings__fila-info">
            <div class="settings__fila-titulo">${t('settings.biometrics.title')}</div>
            <div class="settings__fila-descripcion">${t('settings.biometrics.desc')}</div>
          </div>
          <div class="settings__fila-accion">
            ${bioConfigurada
              ? `<button class="btn btn--pequeño btn--peligro" id="btn-desactivar-bio" type="button">${t('settings.biometrics.btn.disable')}</button>`
              : `<button class="btn btn--pequeño btn--secundario" id="btn-activar-bio" type="button">${t('settings.biometrics.btn.enable')}</button>`
            }
          </div>
        </div>
        <div class="settings__fila oculto" id="panel-bio-confirm">
          <div class="settings__fila-info settings__bio-confirm-info">
            <label class="settings__fila-titulo" for="bio-pass-input">${t('settings.biometrics.confirm.label')}</label>
            <div class="campo__wrapper settings__bio-confirm-campo">
              <input type="password" id="bio-pass-input" class="input" autocomplete="current-password">
            </div>
            <div class="unlock__error oculto settings__bio-confirm-error" id="bio-confirm-error" role="alert"></div>
            <div class="settings__bio-confirm-acciones">
              <button class="btn btn--pequeño btn--secundario" id="btn-bio-cancelar" type="button">${t('settings.biometrics.confirm.cancel')}</button>
              <button class="btn btn--pequeño btn--primario" id="btn-bio-confirmar" type="button">${t('settings.biometrics.confirm.btn')}</button>
            </div>
          </div>
        </div>
        <div class="unlock__error oculto settings__bio-exito" id="bio-exito"></div>
        ` : ''}

        <div class="settings__fila">
          <div class="settings__fila-info">
            <div class="settings__fila-titulo">${t('settings.session.lock.title')}</div>
            <div class="settings__fila-descripcion">${t('settings.session.lock.desc')}</div>
          </div>
          <div class="settings__fila-accion">
            <button class="btn btn--pequeño btn--peligro" id="btn-bloquear" type="button">${t('settings.session.btn.lock')}</button>
          </div>
        </div>
      </div>

      <!-- NET-1: en Android la app no tiene permiso de internet; se dice y se explica
           cómo comprobarlo. Si el permiso vuelve (SY-1), cambia este texto. -->
      ${nativo ? `
      <p class="settings__red-pie" id="settings-red">${t('settings.network.native')}</p>
      ` : ''}

      <p class="settings__version-pie">
        ${t('settings.version', { version: versionApp })}
      </p>
    </div>`

  // ── Cambiar contraseña maestra ──
  contenedor.querySelector('#form-cambiar-pass').addEventListener('submit', async (e) => {
    e.preventDefault()
    const actual    = contenedor.querySelector('#s-pass-actual').value
    const nueva     = contenedor.querySelector('#s-pass-nueva').value
    const confirmar = contenedor.querySelector('#s-pass-confirmar').value
    const errEl     = contenedor.querySelector('#pass-error')
    const exitoEl   = contenedor.querySelector('#pass-exito')
    errEl.classList.add('oculto')
    exitoEl.classList.add('oculto')

    if (nueva.length < 8) {
      errEl.textContent = t('settings.master.error.min')
      errEl.classList.remove('oculto'); return
    }
    if (nueva !== confirmar) {
      errEl.textContent = t('settings.master.error.mismatch')
      errEl.classList.remove('oculto'); return
    }

    const btn = contenedor.querySelector('#btn-cambiar-pass')
    btn.disabled = true; btn.textContent = t('settings.master.btn.loading')
    try {
      const claveNueva = await cambiarMasterPassword(actual, nueva)
      establecerClave(claveNueva)
      // UX-BKP-1: los backups anteriores solo abren con la contraseña vieja → hace falta uno nuevo
      if (nativo) await _guardarBackupEstado(contenedor, registrarBackup(null, Date.now()))
      exitoEl.textContent = t('settings.master.success')
      exitoEl.classList.remove('oculto')
      contenedor.querySelector('#s-pass-actual').value  = ''
      contenedor.querySelector('#s-pass-nueva').value   = ''
      contenedor.querySelector('#s-pass-confirmar').value = ''
    } catch (err) {
      errEl.textContent = err.message === 'PASSWORD_INCORRECTA'
        ? t('settings.master.error.incorrect')
        : t('settings.master.error.generic')
      errEl.classList.remove('oculto')
    } finally {
      btn.disabled = false; btn.textContent = t('settings.master.btn.change')
    }
  })

  // ── Exportar backup ──
  contenedor.querySelector('#btn-exportar')?.addEventListener('click', async () => {
    const password = await _pedirContrasena(t('settings.backup.pass.export.prompt'))
    if (!password) return
    const backupMsg = contenedor.querySelector('#backup-msg')
    try {
      const backup   = await exportarVaultBackup(password)
      const json     = JSON.stringify(backup, null, 2)
      const nombre   = `dacmos-backup-${new Date().toISOString().slice(0,10)}.json`
      if (esPlataformaNativa()) {
        // Android: DpmExportPlugin (selector del sistema), sin cambios
        const res = await _descargarArchivo(json, 'application/json', nombre)
        // UX-BKP-1: solo cuenta si Android confirmó la escritura. Antes de tocar la UI:
        // el auto-bloqueo pudo cambiar de vista con el selector abierto.
        if (res.guardado) await _guardarBackupEstado(contenedor, registrarBackup(backup.fecha, Date.now()))
        _mostrarResultadoExport(backupMsg, res)
        return
      }
      // Navegador (IOS-EXP-1): dos pasos. La derivación de la clave (PBKDF2) ya terminó;
      // el archivo se entrega en el clic del botón "Guardar backup", con el gesto del
      // usuario intacto (Safari bloquea descargas y share() sin activación reciente).
      const archivo = new File([json], nombre, { type: 'application/json' })
      _ofrecerGuardarBackup(archivo, backupMsg)
    } catch (err) {
      backupMsg.style.cssText = ''
      backupMsg.textContent = err?.code
        ? t('settings.export.error.native', { code: err.code })
        : t('settings.backup.error.export')
      backupMsg.classList.remove('oculto')
    }
  })

  // ── Importar backup ──
  contenedor.querySelector('#input-importar')?.addEventListener('change', async (e) => {
    const archivo   = e.target.files?.[0]
    const backupMsg = contenedor.querySelector('#backup-msg')
    if (!archivo) return

    const password = await _pedirContrasena(t('settings.backup.pass.import.prompt'))
    if (!password) { e.target.value = ''; return }

    e.target.disabled = true

    try {
      // IMP-2: leer y parsear por separado para que el mensaje diga la causa.
      // Los errores de lectura y de parseo se reemplazan por códigos propios:
      // el SyntaxError de JSON.parse trae un fragmento del archivo (con el CSV,
      // contraseñas en claro), así que nunca se muestra ni se registra.
      const backup = _parsearBackup(await _leerArchivo(archivo))

      backupMsg.style.cssText = ''
      backupMsg.textContent   = t('settings.backup.progress', { current: 1, total: 3 })
      backupMsg.classList.remove('oculto')

      const resultado = await importarVaultBackup(backup, password, {
        onProgreso: (paso, totalPasos) => {
          backupMsg.textContent = t('settings.backup.progress', { current: paso, total: totalPasos })
        },
      })

      // IMP-3: la sesión se refresca tras importar. La fusión ya está en IDB; si la
      // sesión siguiera con la lista anterior, el próximo guardado del vault la
      // escribiría encima de lo importado. Si no se puede refrescar, se bloquea:
      // desbloquear vuelve a leer del IDB. La sesión nunca queda con la lista vieja.
      if (!(await _refrescarSesionDesdeIdb())) {
        limpiarSesion()
        await navegar('#/unlock')
        return
      }

      // UX-BKP-1: restaurar en una bóveda vacía deja en el teléfono lo mismo que hay en el
      // backup. Estaba vacía si todo lo que hay ahora salió del archivo.
      if (nativo && resultado.agregadas > 0 && obtenerCredenciales().length === resultado.agregadas) {
        await _guardarBackupEstado(contenedor, registrarBackup(backup.fecha, Date.now()))
      }

      backupMsg.style.cssText = 'background:rgba(46,204,113,0.1);border-color:rgba(46,204,113,0.3);color:var(--color-success);'
      backupMsg.textContent   = t('settings.backup.success', {
        agregadas:    resultado.agregadas,
        actualizadas: resultado.actualizadas,
        conservadas:  resultado.conservadas,
      })
    } catch (err) {
      // Sin console.* ni err.message en la UI (IMP-2): solo se compara el código.
      backupMsg.style.cssText = ''
      backupMsg.textContent   = t(_claveErrorImport(err))
      backupMsg.classList.remove('oculto')
    } finally {
      e.target.value    = ''
      e.target.disabled = false
    }
  })

  // ── Exportar CSV ──
  contenedor.querySelector('#btn-exportar-csv-generico')?.addEventListener('click', async () => {
    const clave = obtenerClave()
    if (!clave) return
    // D1-10: el CSV va sin cifrar → confirmación obligatoria (ambas plataformas)
    if (!confirm(t('settings.csv.confirm.plaintext'))) return
    const csvMsg = contenedor.querySelector('#csv-msg')
    try {
      const credenciales = await cargarVaultDescifrado(clave)
      const csv = generarCSVGenerico(credenciales)
      const res = await _descargarArchivo(csv, 'text/csv', `dacmos-export-${new Date().toISOString().slice(0,10)}.csv`)
      _mostrarResultadoExport(csvMsg, res)
    } catch (err) {
      csvMsg.style.cssText = ''
      csvMsg.textContent = err?.code
        ? t('settings.export.error.native', { code: err.code })
        : t('settings.csv.error.export')
      csvMsg.classList.remove('oculto')
    }
  })

  contenedor.querySelector('#btn-exportar-csv-bitwarden')?.addEventListener('click', async () => {
    const clave = obtenerClave()
    if (!clave) return
    // D1-10: el CSV va sin cifrar → confirmación obligatoria (ambas plataformas)
    if (!confirm(t('settings.csv.confirm.plaintext'))) return
    const csvMsg = contenedor.querySelector('#csv-msg')
    try {
      const credenciales = await cargarVaultDescifrado(clave)
      const csv = generarCSVBitwarden(credenciales)
      const res = await _descargarArchivo(csv, 'text/csv', `dacmos-bitwarden-${new Date().toISOString().slice(0,10)}.csv`)
      _mostrarResultadoExport(csvMsg, res)
    } catch (err) {
      csvMsg.style.cssText = ''
      csvMsg.textContent = err?.code
        ? t('settings.export.error.native', { code: err.code })
        : t('settings.csv.error.export')
      csvMsg.classList.remove('oculto')
    }
  })

  // ── Import wizard CSV ──
  inicializarWizardImportCSV(contenedor)

  // ── Sync Google Drive ──
  // NET-2: el cliente de Google se descarga solo si ya se usa este proveedor
  // o si el usuario va a pulsar "Conectar"
  if (!nativo && estaConectadoGoogle) precargarGoogle()
  precargarAlAcercarse(contenedor.querySelector('#btn-conectar-google'))

  contenedor.querySelector('#btn-conectar-google')?.addEventListener('click', async () => {
    const msgEl = contenedor.querySelector('#sync-msg')
    try {
      await conectarGoogle()
      await idbStorage.set({ syncConfig: { ...syncConf, proveedor: 'google-drive' } })
      try { await sincronizar(new GoogleDriveAdapter()) } catch (_) { /* silencioso */ }
      await navegar('#/settings')
    } catch (err) {
      msgEl.textContent = _mensajeErrorSync(err) ?? t('settings.sync.error.connect.google')
      msgEl.classList.remove('oculto')
    }
  })

  contenedor.querySelector('#btn-sync-google')?.addEventListener('click', async () => {
    const msgEl = contenedor.querySelector('#sync-msg')
    const btn   = contenedor.querySelector('#btn-sync-google')
    btn.disabled    = true
    btn.textContent = t('settings.sync.btn.loading')
    try {
      const { resultado } = await sincronizar(new GoogleDriveAdapter())
      msgEl.style.cssText = 'background:rgba(46,204,113,0.1);border-color:rgba(46,204,113,0.3);color:var(--color-success);'
      msgEl.textContent   = _mensajeSyncOk(resultado, t('settings.sync.google.title'))
      msgEl.classList.remove('oculto')
    } catch (err) {
      msgEl.style.cssText = ''
      msgEl.textContent   = _mensajeErrorSync(err) ?? t('settings.sync.error.sync.google')
      msgEl.classList.remove('oculto')
    } finally {
      btn.disabled    = false
      btn.textContent = t('settings.sync.btn.sync')
    }
  })

  contenedor.querySelector('#btn-desconectar-google')?.addEventListener('click', async () => {
    await desconectarGoogle()
    await idbStorage.set({ syncConfig: { ...syncConf, proveedor: null, fileId: null } })
    await navegar('#/settings')
  })

  // ── Sync OneDrive ──
  contenedor.querySelector('#btn-conectar-onedrive')?.addEventListener('click', async () => {
    const msgEl = contenedor.querySelector('#sync-msg')
    try {
      await conectarMicrosoft()
      try { await sincronizar(new OneDriveAdapter()) } catch (_) { /* silencioso */ }
      await navegar('#/settings')
    } catch (err) {
      msgEl.textContent = _mensajeErrorSync(err) ?? t('settings.sync.error.connect.ms')
      msgEl.classList.remove('oculto')
    }
  })

  contenedor.querySelector('#btn-sync-onedrive')?.addEventListener('click', async () => {
    const msgEl = contenedor.querySelector('#sync-msg')
    const btn   = contenedor.querySelector('#btn-sync-onedrive')
    btn.disabled    = true
    btn.textContent = t('settings.sync.btn.loading')
    try {
      const { resultado } = await sincronizar(new OneDriveAdapter())
      msgEl.style.cssText = 'background:rgba(46,204,113,0.1);border-color:rgba(46,204,113,0.3);color:var(--color-success);'
      msgEl.textContent   = _mensajeSyncOk(resultado, t('settings.sync.onedrive.title'))
      msgEl.classList.remove('oculto')
    } catch (err) {
      msgEl.style.cssText = ''
      msgEl.textContent   = _mensajeErrorSync(err) ?? t('settings.sync.error.sync.ms')
      msgEl.classList.remove('oculto')
    } finally {
      btn.disabled    = false
      btn.textContent = t('settings.sync.btn.sync')
    }
  })

  contenedor.querySelector('#btn-desconectar-onedrive')?.addEventListener('click', async () => {
    await desconectarMicrosoft()
    await navegar('#/settings')
  })

  // ── Link a Exportar desde sección Almacenamiento (D1-13, solo nativo) ──
  contenedor.querySelector('#link-ir-exportar')?.addEventListener('click', (e) => {
    e.preventDefault()
    contenedor.querySelector('#btn-exportar')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  })

  // ── Link a sync desde sección Almacenamiento (F4.5) ──
  contenedor.querySelector('#link-activar-sync')?.addEventListener('click', (e) => {
    e.preventDefault()
    contenedor.querySelector('#seccion-sync')?.scrollIntoView({ behavior: 'smooth' })
  })

  // ── Toggle portapapeles ──
  contenedor.querySelector('#s-limpiar-clip').addEventListener('change', async (e) => {
    await idbStorage.set({ config: { ...configActual, limpiarPortapapeles: e.target.checked } })
    configActual.limpiarPortapapeles = e.target.checked
  })

  // ── Selector bloqueo automático (F5-A) ──
  contenedor.querySelector('#s-auto-lock').addEventListener('change', async (e) => {
    const minutos = parseInt(e.target.value)
    await idbStorage.set({ config: { ...configActual, autoLock: minutos } })
    configActual.autoLock = minutos
    autoLock.destroy()
    autoLock.init({
      limitMinutos: minutos,
      onLock: () => { limpiarSesion(); navegar('#/unlock') },
    })
  })

  // ── Biometría ──
  if (bioDisponible) {
    const panelConfirm = contenedor.querySelector('#panel-bio-confirm')
    const exitoEl      = contenedor.querySelector('#bio-exito')
    const errorConfirm = contenedor.querySelector('#bio-confirm-error')

    if (!bioConfigurada) {
      contenedor.querySelector('#btn-activar-bio')?.addEventListener('click', () => {
        panelConfirm.classList.remove('oculto')
        contenedor.querySelector('#bio-pass-input').focus()
      })
    }

    contenedor.querySelector('#btn-bio-cancelar')?.addEventListener('click', () => {
      panelConfirm.classList.add('oculto')
      contenedor.querySelector('#bio-pass-input').value = ''
      errorConfirm.classList.add('oculto')
    })

    contenedor.querySelector('#btn-bio-confirmar')?.addEventListener('click', async () => {
      const pass = contenedor.querySelector('#bio-pass-input').value
      if (!pass) return
      errorConfirm.classList.add('oculto')
      const btn = contenedor.querySelector('#btn-bio-confirmar')
      btn.disabled = true
      try {
        const resultado = await configurarBiometria(pass)
        if (!resultado) {
          errorConfirm.textContent = t('settings.biometrics.confirm.error')
          errorConfirm.classList.remove('oculto')
        } else {
          panelConfirm.classList.add('oculto')
          contenedor.querySelector('#btn-activar-bio')?.remove()
          exitoEl.textContent = t('settings.biometrics.success')
          exitoEl.classList.remove('oculto')
        }
      } catch (_) {
        errorConfirm.textContent = t('auth.unlock.error.generic')
        errorConfirm.classList.remove('oculto')
      } finally {
        btn.disabled = false
        contenedor.querySelector('#bio-pass-input').value = ''
      }
    })

    contenedor.querySelector('#btn-desactivar-bio')?.addEventListener('click', async () => {
      await desactivarBiometria()
      const fila = contenedor.querySelector('#fila-biometria')
      if (fila) {
        fila.querySelector('.settings__fila-accion').innerHTML =
          `<button class="btn btn--pequeño btn--secundario" id="btn-activar-bio" type="button">${t('settings.biometrics.btn.enable')}</button>`
        fila.querySelector('#btn-activar-bio').addEventListener('click', () => {
          panelConfirm.classList.remove('oculto')
          contenedor.querySelector('#bio-pass-input').focus()
        })
      }
    })
  }

  // ── Bloquear vault ──
  contenedor.querySelector('#btn-bloquear').addEventListener('click', () => {
    autoLock.destroy()
    limpiarSesion()
    navegar('#/unlock')
  })

  // ── Selector de idioma (F5-B) ──
  contenedor.querySelector('#idioma-selector').addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-idioma]')
    if (!btn) return

    const idioma = btn.dataset.idioma

    if (idioma === 'auto') {
      // Eliminar config.idioma — vuelve a navigator.language
      const { idioma: _omit, ...configSinIdioma } = configActual
      await idbStorage.set({ config: configSinIdioma })
    } else {
      await idbStorage.set({ config: { ...configActual, idioma } })
    }

    await initI18n()
    window.location.reload()
  })
}

/**
 * Canal único de salida de archivos (D1-10).
 *   - Android (Capacitor): DpmExportPlugin con el selector "Guardar como" del sistema;
 *     el WebView no procesa <a download> sobre un blob.
 *   - Navegador: descarga con <a download>, sin cambios respecto a versiones anteriores.
 * Retorna { nativo, guardado }. En nativo, cancelar el selector da guardado: false
 * (no es error). Los errores del plugin se propagan con err.code.
 */
async function _descargarArchivo(contenido, tipo, nombre) {
  if (esPlataformaNativa()) {
    const plugin = window.Capacitor?.Plugins?.DpmExport
    if (!plugin) throw Object.assign(new Error('EXPORT_ESCRITURA_FALLIDA'), { code: 'EXPORT_ESCRITURA_FALLIDA' })
    const { guardado } = await plugin.guardarArchivo({ nombre, mimeType: tipo, contenido })
    return { nativo: true, guardado: guardado === true }
  }
  _descargarBlob(new Blob([contenido], { type: tipo }), nombre)
  return { nativo: false, guardado: true }
}

/**
 * Descarga con <a download> (IOS-EXP-1): el enlace se agrega al documento antes del
 * click y la URL del blob se revoca a los 60 s, no en el mismo tick (en WebKit la
 * descarga arranca de forma asíncrona y podía quedarse sin la URL).
 */
function _descargarBlob(blob, nombre) {
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href     = url
  a.download = nombre
  a.style.display = 'none'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

/**
 * Importar backup (IMP-2). Lee el archivo; si falla, lanza un código propio
 * sin el error original.
 */
async function _leerArchivo(archivo) {
  try {
    return await archivo.text()
  } catch {
    throw new Error('IMPORT_ARCHIVO_ILEGIBLE')
  }
}

/**
 * Importar backup (IMP-2). Parsea el JSON; si no es JSON o no es un objeto,
 * lanza BACKUP_INVALIDO sin el SyntaxError (que trae un fragmento del archivo).
 */
function _parsearBackup(texto) {
  let backup
  try {
    backup = JSON.parse(texto)
  } catch {
    throw new Error('BACKUP_INVALIDO')
  }
  if (backup === null || typeof backup !== 'object') throw new Error('BACKUP_INVALIDO')
  return backup
}

/**
 * Importar backup (IMP-2). Clave i18n según el código del error. Solo compara
 * códigos propios; el texto del error nunca llega a la UI.
 */
function _claveErrorImport(err) {
  const codigo = typeof err?.message === 'string' ? err.message : ''
  if (codigo === 'PASSWORD_INCORRECTA')           return 'settings.backup.error.pass'
  if (codigo === 'IMPORT_PASSWORD_MISMATCH')      return 'settings.backup.error.mismatch'
  if (codigo === 'BACKUP_INVALIDO')               return 'settings.backup.error.invalid'
  if (codigo === 'IMPORT_ARCHIVO_ILEGIBLE')       return 'settings.backup.error.read'
  if (codigo === 'BACKUP_CREDENCIALES_INVALIDAS') return 'settings.backup.error.credentials'
  if (codigo.startsWith('VAULT_VERSION_INCOMPATIBLE')) return 'settings.backup.error.version'
  return 'settings.backup.error.import'
}

/**
 * IMP-3: recarga las credenciales de la sesión desde IDB con la clave activa.
 * Retorna false si no hay clave o si la recarga falla (el caller bloquea).
 */
async function _refrescarSesionDesdeIdb() {
  const clave = obtenerClave()
  if (!clave) return false
  try {
    establecerCredenciales(await cargarVaultDescifrado(clave))
    return true
  } catch {
    return false
  }
}

/**
 * iPhone / iPad. iPadOS se presenta como Mac de escritorio: se reconoce por "Macintosh"
 * (o navigator.platform, obsoleto) con pantalla táctil; un Mac real tiene maxTouchPoints 0.
 */
function _esIOS() {
  const ua = navigator.userAgent
  return /iPad|iPhone|iPod/.test(ua) ||
    ((/Macintosh/.test(ua) || navigator.platform === 'MacIntel') && navigator.maxTouchPoints > 1)
}

/**
 * Paso 2 de exportar backup en el navegador (IOS-EXP-1). Muestra "Guardar backup";
 * su handler entrega el archivo sin ningún await antes, para conservar el gesto.
 * - iOS: hoja de Compartir (navigator.share con el archivo) → "Guardar en Archivos".
 *   Solo para el backup **cifrado**; el CSV en claro nunca va por share (arquitecto).
 * - Resto: <a download>. Se limita share a iOS para no cambiar la descarga en
 *   escritorio y Android, donde ya funciona.
 */
function _ofrecerGuardarBackup(archivo, msgEl) {
  const overlay = document.createElement('div')
  overlay.className = 'dpm-pass-overlay'
  overlay.innerHTML = `
    <div class="dpm-pass-modal" role="dialog" aria-modal="true">
      <p class="dpm-pass-modal__titulo">${t('settings.backup.ready')}</p>
      <div class="dpm-pass-modal__acciones">
        <button type="button" class="btn btn--pequeño btn--secundario" id="dpm-guardar-cancelar">${t('settings.modal.btn.cancel')}</button>
        <button type="button" class="btn btn--pequeño btn--primario"   id="dpm-guardar-backup">${t('settings.backup.ready.btn')}</button>
      </div>
    </div>`
  document.body.appendChild(overlay)
  const btnGuardar = overlay.querySelector('#dpm-guardar-backup')
  requestAnimationFrame(() => btnGuardar.focus())

  overlay.querySelector('#dpm-guardar-cancelar').addEventListener('click', () => overlay.remove())
  btnGuardar.addEventListener('click', () => {
    overlay.remove()
    if (_esIOS() && navigator.canShare?.({ files: [archivo] })) {
      navigator.share({ files: [archivo] }).catch(err => {
        if (err?.name === 'AbortError') return // el usuario cerró la hoja de Compartir
        msgEl.style.cssText = ''
        msgEl.textContent = t('settings.backup.error.share')
        msgEl.classList.remove('oculto')
      })
      return
    }
    _descargarBlob(archivo, archivo.name)
  })
}

/** Línea "Último backup exportado" de Ajustes (UX-BKP-1, solo nativo) */
function _textoUltimoBackup(estado) {
  const dias = diasDesdeUltimo(estado, Date.now())
  if (dias === null) return t('settings.backup.last.none')
  if (dias === 0)    return t('settings.backup.last.today')
  if (dias === 1)    return t('settings.backup.last.yesterday')
  return t('settings.backup.last.days', { dias })
}

/**
 * Guarda backupEstado y actualiza la línea de Ajustes (UX-BKP-1). Un fallo aquí no es un
 * fallo del backup ni del cambio de contraseña: como mucho, el recordatorio sale de más.
 */
async function _guardarBackupEstado(contenedor, estado) {
  try {
    await idbStorage.set({ backupEstado: estado })
    const el = contenedor.querySelector('#backup-ultimo')
    if (el) el.textContent = _textoUltimoBackup(estado)
  } catch (_) { /* metadato no crítico */ }
}

/**
 * Aviso tras exportar. Solo en nativo hay confirmación real de escritura; en el
 * navegador la descarga la gestiona el propio navegador y no se muestra nada
 * (comportamiento anterior). Cancelar el selector no muestra nada.
 */
function _mostrarResultadoExport(msgEl, { nativo, guardado }) {
  if (!nativo || !guardado) return
  msgEl.style.cssText = 'background:rgba(46,204,113,0.1);border-color:rgba(46,204,113,0.3);color:var(--color-success);'
  msgEl.textContent   = t('settings.export.saved')
  msgEl.classList.remove('oculto')
}

/**
 * Lee la versión de la PWA desde el manifest (fuente única de verdad).
 * Paridad con la Extension (chrome.runtime.getManifest().version).
 * Si el manifest no puede leerse, retorna '' — el footer omite el número
 * sin romper el render (caso patológico: PWA sin manifest accesible).
 */
async function _leerVersionManifest() {
  try {
    const resp = await fetch('/manifest.json', { cache: 'no-cache' })
    if (!resp.ok) return ''
    const data = await resp.json()
    return data.version ?? ''
  } catch (_) {
    return ''
  }
}

/** Formatea bytes en una cadena legible (B, KB, MB) */
function _formatearBytes(bytes) {
  if (!bytes || bytes === 0) return '0 KB'
  const mb = bytes / (1024 * 1024)
  if (mb >= 1) return `${mb.toFixed(2)} MB`
  const kb = bytes / 1024
  return `${Math.round(kb)} KB`
}

function _mensajeSyncOk(resultado, proveedor) {
  if (resultado === 'descargado') return t('settings.sync.ok.downloaded', { provider: proveedor })
  if (resultado === 'subido')     return t('settings.sync.ok.uploaded',   { provider: proveedor })
  return t('settings.sync.ok.no.changes')
}

function _mensajeErrorSync(err) {
  const msg = err?.message ?? ''
  if (msg === 'GOOGLE_GIS_TIMEOUT')    return t('settings.sync.error.gis')
  if (msg.includes('popup_blocked'))   return t('settings.sync.error.popup.google')
  if (msg === 'MICROSOFT_POPUP_BLOQUEADO') return t('settings.sync.error.popup')
  if (msg === 'SYNC_MASTER_PASSWORD_MISMATCH') return t('settings.sync.error.mismatch')
  return null
}
