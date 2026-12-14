/**
 * pwa-install.js — Lógica de "Instalar app" (F4.4)
 *
 * Dos caminos según plataforma:
 *   Chrome Android/Desktop: captura beforeinstallprompt → muestra prompt nativo
 *   iOS Safari: muestra overlay con instrucciones paso a paso (sin API nativa)
 *
 * iOS Safari no implementa beforeinstallprompt — la instalación requiere
 * que el usuario use el menú Compartir de Safari manualmente.
 *
 * IMPORTANTE: app.js llama a inicializarPwaInstall() al cargar el módulo, sin
 * esperar a 'load' ni a ningún await: Chrome lanza beforeinstallprompt cuando
 * quiere, una sola vez, y si nadie escucha todavía el botón no sale en toda la
 * visita (UX-INST-1).
 */

import { t } from '../../i18n/i18n.js'

// Evento beforeinstallprompt capturado para uso diferido
let _promptDiferido = null

// Flag para evitar registrar el listener más de una vez
let _inicializado = false

// Vista que quiere saber cuándo cambia estaInstalable(). Solo una: la bóveda
// sustituye la anterior cada vez que se monta, así que no se acumulan.
let _alCambiar = null

/**
 * Inicializa el módulo: registra el listener de beforeinstallprompt.
 * Llamar exactamente una vez desde app.js.
 */
export function inicializarPwaInstall() {
  if (_inicializado) return
  _inicializado = true

  window.addEventListener('beforeinstallprompt', (e) => {
    // Prevenir el mini-infobar automático de Chrome
    e.preventDefault()
    _promptDiferido = e
    _alCambiar?.()
  })

  // Instalada por otra vía (el ícono de la barra de direcciones): ya no hay nada que ofrecer
  window.addEventListener('appinstalled', () => {
    _promptDiferido = null
    _alCambiar?.()
  })
}

/**
 * Registra la función que se llama cuando cambia estaInstalable(), porque el
 * aviso de Chrome puede llegar con la vista ya montada. Sustituye a la anterior.
 * @param {() => void} fn
 */
export function alCambiarInstalable(fn) {
  _alCambiar = fn
}

// ── Detección de iOS Safari ──
// navigator.standalone es true solo cuando ya está instalada en el Home Screen.
// Si el user agent indica iOS Y standalone es false → todavía no está instalada.
function _esIosSafariNoInstalada() {
  const esIos      = /iphone|ipad|ipod/i.test(navigator.userAgent)
  const noEsChrome = !/crios/i.test(navigator.userAgent)  // Chrome en iOS se identifica como CriOS
  const yaInstalada = Boolean(navigator.standalone)
  return esIos && noEsChrome && !yaInstalada
}

/**
 * Retorna true si hay algo que mostrar al usuario para instalar la PWA.
 * Chrome: true si beforeinstallprompt fue capturado y no usado.
 * iOS Safari: true si la app aún no está instalada en el Home Screen.
 */
export function estaInstalable() {
  return _promptDiferido !== null || _esIosSafariNoInstalada()
}

/**
 * Muestra el prompt de instalación (Chrome) o el overlay de instrucciones (iOS).
 * Debe llamarse desde un event handler de usuario (clic de botón).
 *
 * @returns {Promise<boolean>} true si el usuario aceptó (Chrome); false en otros casos
 */
export async function instalar() {
  if (_promptDiferido) {
    // El evento no es reutilizable — limpiar la referencia antes de usarlo,
    // para que un segundo clic no llame a prompt() otra vez
    const evento = _promptDiferido
    _promptDiferido = null
    await evento.prompt()
    const { outcome } = await evento.userChoice
    return outcome === 'accepted'
  }

  if (_esIosSafariNoInstalada()) {
    _mostrarOverlayIos()
    return false  // el resultado lo decide el usuario interactuando con Safari
  }

  return false
}

// ── Overlay de instrucciones para iOS Safari ──
function _mostrarOverlayIos() {
  // Evitar duplicados si el usuario pulsa el botón varias veces
  if (document.getElementById('overlay-ios-install')) return

  const overlay = document.createElement('div')
  overlay.id        = 'overlay-ios-install'
  overlay.className = 'overlay-install'
  overlay.setAttribute('role', 'dialog')
  overlay.setAttribute('aria-modal', 'true')
  overlay.setAttribute('aria-label', t('install.ios.aria'))

  overlay.innerHTML = `
    <div class="overlay-install__panel">
      <button class="overlay-install__cerrar" aria-label="${t('install.ios.close')}">✕</button>
      <h2 class="overlay-install__titulo">${t('vault.btn.install')}</h2>
      <p class="overlay-install__intro">${t('install.ios.intro')}</p>
      <ol class="overlay-install__pasos">
        <li>${t('install.ios.step1')}</li>
        <li>${t('install.ios.step2')}</li>
        <li>${t('install.ios.step3')}</li>
      </ol>
      <p class="overlay-install__nota">${t('install.ios.note')}</p>
    </div>`

  document.body.appendChild(overlay)

  // Cerrar con el botón X
  overlay.querySelector('.overlay-install__cerrar').addEventListener('click', () => {
    overlay.remove()
  })

  // Cerrar al tocar fuera del panel
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) overlay.remove()
  })

  // Cerrar con tecla Escape (desktop)
  const cerrarConEscape = (e) => {
    if (e.key === 'Escape') {
      overlay.remove()
      document.removeEventListener('keydown', cerrarConEscape)
    }
  }
  document.addEventListener('keydown', cerrarConEscape)
}
