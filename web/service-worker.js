/**
 * service-worker.js — Service Worker de la PWA Dacmos Password Manager
 *
 * Estrategia de caché (PWA-OFF-1):
 *  - Precache: app shell, todo src/, íconos, manifest y libs/ (una revisión por deploy)
 *  - Navegación: siempre el '/' precacheado (salvo blank.html y /.well-known/)
 *  - CacheFirst solo para lo que no está en el precache (nunca src/)
 *  - Fallback offline: offline.html si una navegación falla
 *
 * Workbox 7.0.0 se sirve desde el propio dominio (SW-1, §32).
 * importScripts() no admite Subresource Integrity (SRI), así que en vez
 * de un CDN de terceros los archivos viven en web/libs/workbox-v7.0.0/:
 *  1. Obtenidos con `npm pack` y verificados contra dist.integrity del
 *     registro de npm (detalle en web/libs/VENDORED.md)
 *  2. deploy-pwa.yml corre `sha256sum -c SHA256SUMS` antes de desplegar:
 *     si un archivo cambia, no hay deploy
 *  3. La CSP de _headers deja script-src y worker-src en 'self' (sin CDN)
 */
importScripts('/libs/workbox-v7.0.0/workbox-sw.js')

/* El loader carga cada módulo (core, precaching, ...) bajo demanda desde
   modulePathPrefix. debug: false fuerza los .prod.js, los únicos
   vendorizados: sin esto, en localhost pediría los .dev.js. */
workbox.setConfig({
  modulePathPrefix: '/libs/workbox-v7.0.0/',
  debug: false,
})

/* ── Identificador de deploy ───────────────────────────────────────────
   En desarrollo local siempre es 'dev'.
   El pipeline de CI (deploy-pwa.yml) reemplaza este valor con los
   primeros 7 caracteres del commit SHA antes de desplegar a Cloudflare
   Pages. Esto garantiza que cada deploy genera nombres de caché únicos,
   forzando a Workbox a descartar entradas obsoletas y refetchar todos
   los assets con sus versiones actualizadas. */
const SW_DEPLOY_ID = 'dev'

/* ── Configuración global de nombres de caché ──────────────────────────
   El prefijo 'dacmos-pm' separa estos cachés de cualquier otro origen
   que pudiera compartir el mismo dominio en el futuro.
   El suffix incluye SW_DEPLOY_ID para que cada deploy invalide
   automáticamente los cachés del deploy anterior. */
workbox.core.setCacheNameDetails({
  prefix: 'dacmos-pm',
  suffix: SW_DEPLOY_ID,
  precache: 'precache',
  runtime: 'runtime',
})

/* ── Nombre del caché de assets estáticos ──────────────────────────────
   Incluye SW_DEPLOY_ID para que cada deploy cree un caché nuevo.
   El listener 'activate' elimina los cachés del deploy anterior. */
const CACHE_ASSETS = `dacmos-assets-${SW_DEPLOY_ID}`

/* ── Precache completo (PWA-OFF-1, gate del arquitecto, Sprint 4) ─────
   Todo lo que la PWA carga en ejecución entra al precache en la instalación del
   SW, con una sola revisión por deploy (SW_DEPLOY_ID). Así:
     - la app abre sin red desde la 1.ª instalación (antes solo se precacheaban
       15 de los 38 archivos de src/: faltaban /, app.js, crypto/, i18n/…);
     - todos los módulos son de la misma versión: no puede cargarse un app.js
       nuevo con un engine.js viejo.
   La lista es explícita (se puede auditar) y scripts/check-precache.sh, que
   corre en deploy-pwa.yml antes del deploy, falla si falta o sobra un archivo.
   '/' y no '/index.html': Cloudflare Pages responde 308 de /index.html a /. */
workbox.precaching.precacheAndRoute([
  /* ── App shell ── */
  { url: '/',                                                revision: SW_DEPLOY_ID },
  { url: '/offline.html',                                    revision: SW_DEPLOY_ID },
  { url: '/manifest.json',                                   revision: SW_DEPLOY_ID },
  /* ── Íconos ── */
  { url: '/assets/icons/favicon.svg',                        revision: SW_DEPLOY_ID },
  { url: '/assets/icons/icon-180.png',                       revision: SW_DEPLOY_ID },
  { url: '/assets/icons/icon-180.svg',                       revision: SW_DEPLOY_ID },
  { url: '/assets/icons/icon-192.png',                       revision: SW_DEPLOY_ID },
  { url: '/assets/icons/icon-192.svg',                       revision: SW_DEPLOY_ID },
  { url: '/assets/icons/icon-512.png',                       revision: SW_DEPLOY_ID },
  { url: '/assets/icons/icon-512.svg',                       revision: SW_DEPLOY_ID },
  { url: '/assets/icons/icon-maskable.png',                  revision: SW_DEPLOY_ID },
  { url: '/assets/icons/icon-maskable.svg',                  revision: SW_DEPLOY_ID },
  /* ── Código de la app (todo src/) ── */
  { url: '/src/app.js',                                      revision: SW_DEPLOY_ID },
  { url: '/src/auth/google-auth.js',                         revision: SW_DEPLOY_ID },
  { url: '/src/auth/microsoft-auth.js',                      revision: SW_DEPLOY_ID },
  { url: '/src/auto-lock/auto-lock-manager.js',              revision: SW_DEPLOY_ID },
  { url: '/src/crypto/biometric-bridge.js',                  revision: SW_DEPLOY_ID },
  { url: '/src/crypto/engine.js',                            revision: SW_DEPLOY_ID },
  { url: '/src/crypto/totp.js',                              revision: SW_DEPLOY_ID },
  { url: '/src/export/csv-exporter.js',                      revision: SW_DEPLOY_ID },
  { url: '/src/health/password-health.js',                   revision: SW_DEPLOY_ID },
  { url: '/src/i18n/i18n.js',                                revision: SW_DEPLOY_ID },
  { url: '/src/i18n/strings.en.js',                          revision: SW_DEPLOY_ID },
  { url: '/src/i18n/strings.es.js',                          revision: SW_DEPLOY_ID },
  { url: '/src/i18n/strings.pt_BR.js',                       revision: SW_DEPLOY_ID },
  { url: '/src/import/csv-importer.js',                      revision: SW_DEPLOY_ID },
  { url: '/src/import/import-wizard.js',                     revision: SW_DEPLOY_ID },
  { url: '/src/platform.js',                                 revision: SW_DEPLOY_ID },
  { url: '/src/schema/credential-schema.js',                 revision: SW_DEPLOY_ID },
  { url: '/src/storage/device-id.js',                        revision: SW_DEPLOY_ID },
  { url: '/src/storage/indexeddb-adapter.js',                revision: SW_DEPLOY_ID },
  { url: '/src/storage/persistence-manager.js',              revision: SW_DEPLOY_ID },
  { url: '/src/storage/session.js',                          revision: SW_DEPLOY_ID },
  { url: '/src/sync/google-drive-adapter.js',                revision: SW_DEPLOY_ID },
  { url: '/src/sync/onedrive-adapter.js',                    revision: SW_DEPLOY_ID },
  { url: '/src/sync/storage-adapter.js',                     revision: SW_DEPLOY_ID },
  { url: '/src/sync/sync-manager.js',                        revision: SW_DEPLOY_ID },
  { url: '/src/ui/components/swipe-card.js',                 revision: SW_DEPLOY_ID },
  { url: '/src/ui/layout/nav-bottom.js',                     revision: SW_DEPLOY_ID },
  { url: '/src/ui/onboarding/pwa-install.js',                revision: SW_DEPLOY_ID },
  { url: '/src/ui/router.js',                                revision: SW_DEPLOY_ID },
  { url: '/src/ui/styles/main.css',                          revision: SW_DEPLOY_ID },
  { url: '/src/ui/views/credential-form.js',                 revision: SW_DEPLOY_ID },
  { url: '/src/ui/views/generator.js',                       revision: SW_DEPLOY_ID },
  { url: '/src/ui/views/health.js',                          revision: SW_DEPLOY_ID },
  { url: '/src/ui/views/settings.js',                        revision: SW_DEPLOY_ID },
  { url: '/src/ui/views/setup.js',                           revision: SW_DEPLOY_ID },
  { url: '/src/ui/views/unlock.js',                          revision: SW_DEPLOY_ID },
  { url: '/src/ui/views/vault.js',                           revision: SW_DEPLOY_ID },
  { url: '/src/utils/escape.js',                             revision: SW_DEPLOY_ID },
  /* ── Terceros vendorizados (solo .js; verificados por SHA256SUMS en el CI) ── */
  { url: '/libs/msal-browser.esm.min.js',                    revision: SW_DEPLOY_ID },
  { url: '/libs/workbox-v7.0.0/workbox-core.prod.js',        revision: SW_DEPLOY_ID },
  { url: '/libs/workbox-v7.0.0/workbox-expiration.prod.js',  revision: SW_DEPLOY_ID },
  { url: '/libs/workbox-v7.0.0/workbox-precaching.prod.js',  revision: SW_DEPLOY_ID },
  { url: '/libs/workbox-v7.0.0/workbox-routing.prod.js',     revision: SW_DEPLOY_ID },
  { url: '/libs/workbox-v7.0.0/workbox-strategies.prod.js',  revision: SW_DEPLOY_ID },
  { url: '/libs/workbox-v7.0.0/workbox-sw.js',               revision: SW_DEPLOY_ID },
])

/* ── Limpieza de cachés obsoletos en activación ────────────────────────
   Cuando un nuevo SW se activa (después de skipWaiting), este listener
   elimina todos los cachés 'dacmos-*' que pertenecen al deploy anterior.
   evento.waitUntil() garantiza que la limpieza termina antes de que el
   SW tome control de los clientes — sin ventanas de estado inconsistente. */
self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches.keys().then((nombres) =>
      Promise.all(
        nombres
          .filter((nombre) =>
            nombre.startsWith('dacmos-') && !nombre.includes(SW_DEPLOY_ID)
          )
          .map((nombre) => caches.delete(nombre))
      )
    )
  )
})

/* ── Estrategia CacheFirst para assets estáticos ──────────────────────
   Primera visita: descarga y almacena en caché.
   Visitas siguientes: sirve desde caché sin tocar la red.
   Ideal para archivos cuyo nombre incluye hash de versión (JS, CSS)
   y para íconos que cambian raramente. */
workbox.routing.registerRoute(
  /* Captura todas las rutas del mismo origen que terminen en
     extensiones de assets estáticos */
  ({ request, url }) => {
    /* src/ sale del CacheFirst (PWA-OFF-1): todo src/ está en el precache con la
       revisión del deploy; nunca se mezcla con copias de otro deploy. */
    if (url.origin === self.location.origin && url.pathname.startsWith('/src/')) return false
    const destino = request.destination
    return (
      destino === 'script'   ||
      destino === 'style'    ||
      destino === 'image'    ||
      destino === 'font'     ||
      destino === 'manifest'
    )
  },
  new workbox.strategies.CacheFirst({
    cacheName: CACHE_ASSETS,
    plugins: [
      /* Expiración: máximo 30 días, máximo 60 entradas en caché */
      new workbox.expiration.ExpirationPlugin({
        maxEntries: 60,
        maxAgeSeconds: 30 * 24 * 60 * 60,
      }),
    ],
  })
)

/* ── Navegación desde el precache (PWA-OFF-1) ─────────────────────────
   Toda navegación se sirve con el '/' precacheado: el app shell cambia completo
   y solo cuando el usuario acepta "Actualizar ahora" (antes era NetworkFirst y
   un index.html de la red podía convivir con módulos viejos del caché).
   Denylist: blank.html (página de redirect de MSAL: siempre por red) y
   /.well-known/ (assetlinks.json de Android). */
workbox.routing.registerRoute(
  new workbox.routing.NavigationRoute(
    workbox.precaching.createHandlerBoundToURL('/'),
    { denylist: [/^\/blank(\.html)?$/, /^\/\.well-known\//] }
  )
)

/* ── Fallback offline para navegación ─────────────────────────────────
   Si una ruta registrada falla (por ejemplo, el precache aún no terminó y no
   hay red), las navegaciones reciben offline.html. */
workbox.routing.setCatchHandler(async ({ event }) => {
  /* Solo aplicar el fallback a peticiones de documentos (navegación) */
  if (event.request.destination === 'document') {
    return workbox.precaching.matchPrecache('/offline.html')
  }
  /* Para otros tipos de recursos fallidos, devolver error estándar */
  return Response.error()
})

/* ── Activación controlada por el usuario ─────────────────────────────
   La página envía { tipo: 'SKIP_WAITING' } cuando el usuario pulsa
   "Actualizar ahora" en el banner de actualización. Esto permite que
   el nuevo SW tome control sin interrumpir sesiones activas del vault —
   la decisión es siempre del usuario, nunca automática.

   IMPORTANTE: self.skipWaiting() NO se llama en ningún otro evento
   (install, activate, etc.) — solo en respuesta a este mensaje explícito. */
self.addEventListener('message', (evento) => {
  if (evento.data?.tipo === 'SKIP_WAITING') {
    self.skipWaiting()
  }
})
