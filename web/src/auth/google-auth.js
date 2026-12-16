// ============================================================
// Dacmos Password Manager — Google OAuth (PWA)
// F4.3: Reemplazo de chrome.identity para la PWA.
// Usa Google Identity Services JS (GIS) en lugar de chrome.identity.
//
// DECISIÓN DE SEGURIDAD: el access_token vive SOLO en variables
// de módulo (scope privado de JS). Nunca se escribe en localStorage,
// sessionStorage ni IndexedDB. Al cerrar la pestaña, el motor JS
// libera esta memoria y el token desaparece — comportamiento idéntico
// al de la extensión Chrome cuando el service worker se reinicia.
//
// NET-2: GIS no se carga al abrir la PWA. Este módulo inyecta el script
// la primera vez que se usa el sync de Google (_cargarGis), o un poco
// antes, cuando el usuario va a pulsar el botón (precargarGoogle).
// ============================================================

// ── Configuración ──
// CLIENT_ID debe ser un OAuth2 Client ID de tipo "Aplicación web"
// registrado en Google Cloud Console (distinto del Client ID de la
// extensión Chrome, que es de tipo "Extensión de Chrome").
// Ver docs/f4.3-oauth-setup.md para el paso a paso de registro.
const CLIENT_ID = '386629612056-g253j3h0f4iahkqeavhqbbvquc7sa2q1.apps.googleusercontent.com'
const SCOPES    = 'https://www.googleapis.com/auth/drive.appdata'
const GIS_URL   = 'https://accounts.google.com/gsi/client'
const GIS_TIMEOUT_MS = 10_000

// ── Estado interno del módulo ──
// DECISIÓN DE SEGURIDAD: ninguna de estas variables se persiste fuera
// del scope de este módulo JS. Son invisibles para localStorage,
// IndexedDB y cualquier otro mecanismo de persistencia.
let _accessToken = null  // token activo o null si no hay sesión
let _expiraEn    = 0     // Date.now() (ms) en que expira el token actual
let _tokenClient = null  // instancia GIS Token Client (singleton)
let _cargaGis    = null  // carga de GIS en curso (null si no hay o si falló)
let _alFallar    = null  // rechazo de la solicitud de token en curso

// ── Carga de GIS bajo demanda (NET-2) ──
// Una sola descarga a la vez. Si falla (sin red, bloqueador, firewall) o
// tarda más de 10 segundos, rechaza con GOOGLE_GIS_TIMEOUT, retira el
// <script> y olvida la promesa: el siguiente intento vuelve a descargar.
function _cargarGis() {
  if (window.google?.accounts?.oauth2) return Promise.resolve()
  if (_cargaGis) return _cargaGis

  _cargaGis = new Promise((resolve, reject) => {
    const script = document.createElement('script')

    const fallar = () => {
      clearTimeout(timer)
      script.onload = script.onerror = null
      script.remove()
      _cargaGis = null
      reject(new Error('GOOGLE_GIS_TIMEOUT'))
    }
    const timer = setTimeout(fallar, GIS_TIMEOUT_MS)

    script.onload = () => {
      if (!window.google?.accounts?.oauth2) return fallar()
      clearTimeout(timer)
      resolve()
    }
    script.onerror = fallar
    script.async   = true
    script.src     = GIS_URL
    document.head.appendChild(script)
  })

  return _cargaGis
}

// ── Inicialización del Token Client (singleton) ──
// initTokenClient() debe llamarse solo una vez. El callback se
// sobreescribe en cada llamada a _solicitarToken() para envolver
// la operación en una Promise.
async function _obtenerTokenClient() {
  await _cargarGis()

  if (_tokenClient) return _tokenClient

  _tokenClient = google.accounts.oauth2.initTokenClient({
    client_id: CLIENT_ID,
    scope:     SCOPES,
    callback:  () => {}, // se sobreescribe por llamada en _solicitarToken()
    // Popup bloqueado o cerrado: GIS no llama a callback, solo a este
    error_callback: (error) => {
      const codigo = error?.type === 'popup_failed_to_open' ? 'popup_blocked' : (error?.type ?? 'unknown')
      _alFallar?.(new Error(`GOOGLE_POPUP:${codigo}`))
    },
  })

  return _tokenClient
}

// ── Solicitar token con callback envuelto en Promise ──
// GIS usa callbacks — esta función los convierte en async/await.
// opciones.prompt: '' = silencioso (usa sesión Google activa en browser)
// opciones.prompt: 'consent' = fuerza popup de selección de cuenta
async function _solicitarToken(opciones = {}) {
  const client = await _obtenerTokenClient()

  return new Promise((resolve, reject) => {
    _alFallar = reject
    // Sobreescribir el callback para esta solicitud específica
    client.callback = (respuesta) => {
      if (respuesta.error) {
        reject(new Error(`GOOGLE_AUTH_ERROR:${respuesta.error}`))
        return
      }
      // Guardar token en scope de módulo con timestamp de expiración
      // 60 segundos de margen para renovar antes del vencimiento real
      _accessToken = respuesta.access_token
      _expiraEn    = Date.now() + (respuesta.expires_in - 60) * 1000
      resolve(_accessToken)
    }

    client.requestAccessToken(opciones)
  })
}

// ── API PÚBLICA ──

// Adelanta la carga de GIS cuando el usuario va a pulsar un botón de Google.
// Si GIS ya está cargado al hacer clic, el popup se abre dentro del gesto y
// el navegador no lo bloquea. Un fallo aquí no se muestra: el clic reintenta.
export function precargarGoogle() {
  _cargarGis().catch(() => {})
}

// Conecta precargarGoogle() a las señales previas al clic de un botón.
export function precargarAlAcercarse(boton) {
  for (const evento of ['pointerdown', 'touchstart', 'focus', 'mouseenter']) {
    boton?.addEventListener(evento, precargarGoogle, { passive: true })
  }
}

// Muestra el popup de login de Google.
// Llamar solo desde la UI cuando el usuario hace clic en "Conectar" —
// el browser puede bloquear popups no originados por interacción de usuario.
export async function conectar() {
  await _solicitarToken({ prompt: 'consent' })
}

// Retorna un access_token válido para la Google Drive API.
// 1. Si el token en memoria está vigente → retorna sin llamada de red.
// 2. Si expiró → llama a GIS con prompt vacío (re-auth silenciosa).
//    Si Google tiene sesión activa en el browser → token sin popup.
//    Si no hay sesión activa → GIS abre el popup automáticamente.
export async function obtenerToken() {
  if (_accessToken && Date.now() < _expiraEn) {
    return _accessToken
  }
  return await _solicitarToken({ prompt: '' })
}

// Invalida el token en memoria sin revocar en Google.
// Útil cuando el servidor retorna 401 — el token puede haber sido
// revocado externamente antes de que _expiraEn lo marque como expirado.
// La próxima llamada a obtenerToken() pedirá uno nuevo a GIS.
export function invalidarToken() {
  _accessToken = null
  _expiraEn    = 0
}

// Revoca el token en los servidores de Google y limpia el estado local.
// La revocación es best-effort: si falla, el token expira naturalmente
// en ~1 hora. El estado local se limpia siempre, independientemente.
export async function desconectar() {
  if (!_accessToken) return

  const tokenARevoke = _accessToken

  // Limpiar estado local primero — no bloquear si la revocación falla
  _accessToken = null
  _expiraEn    = 0

  await _cargarGis()  // ya cargado: había un token
  google.accounts.oauth2.revoke(tokenARevoke, () => {
    // Callback vacío — revocación best-effort, no bloqueante
  })
}

// Verifica si hay un token activo en memoria.
// No hace llamadas de red — solo consulta el estado local del módulo.
export function estaConectado() {
  return _accessToken !== null && Date.now() < _expiraEn
}
