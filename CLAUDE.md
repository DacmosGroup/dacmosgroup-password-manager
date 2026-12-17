# CLAUDE.md — Dacmos Password Manager
# Ruta: C:\DacmosGroup\04_Dev\PasswordManager\dacmosgroup-password-manager\CLAUDE.md
# Última actualización: 2026-12-16 (0.6.6 en `main`: UX-EDIT-1, NET-2, UX-BKP-1 y UX-INST-1; PWA 0.6.6; Android vc 14 sin publicar hasta la producción en Play) · antes 2026-12-09 (release 0.6.5: CSP propia del APK y sin permiso INTERNET; vc 12 en la interna y en la Alpha, GitHub Release v0.6.5, PWA 0.6.5) · antes 2026-12-04 (release 0.6.4: vc 10 en la Alpha y en GitHub Releases, PWA 0.6.4) · antes 2026-12-03 (Extension 0.5.2 publicada en CWS) · antes 2026-12-02 (release 0.6.3: vc 8 en la Alpha y en GitHub Releases, PWA 0.6.3, Extension 0.5.2 en CWS) · antes 2026-11-29 (Sprint 4: PWA 0.6.2, AAB vc 6 / 0.6.2 en la Alpha de Play, tag v0.6.2) · antes 2026-11-19 (D-1 cerrado: APK 0.6.1 en GitHub Releases, PWA 0.6.1, §27/§28 renumeradas, §31) · antes 2026-06-13
# PREREQUISITO: C:\Users\dacmo\.claude\CLAUDE.md (L0) + C:\DacmosGroup\CLAUDE.md (L1)
# Este archivo asume que ya leíste ambos. No repite convenciones globales ni mandato de seguridad.

---

## Project Overview

Dacmos Password Manager is a **Chrome Extension (Manifest V3)** built with vanilla JavaScript — no build step, no bundler, no npm. All code runs directly in the browser. It is a local-first, zero-knowledge password manager.

---

## Development Setup

There is no build step. Load the extension directly into Chrome:

1. Open `chrome://extensions/`
2. Enable "Developer mode" (top right)
3. Click "Load unpacked"
4. Select the repo root folder

After editing any JS/HTML/CSS file, go to `chrome://extensions/` and click the reload button for the extension. For service worker changes, also click "Service Worker" link to inspect it.

---

## Testing the Extension

Automated tests (since IMP-1, Sprint 5): `npm test` runs `node --test` over `tests/**/*.test.mjs` with the ESM format hook in `tests/hooks/esm-format.mjs` (Node >= 22.15.0, see `engines`). Today it covers the backup merge rule (`resolverFusion`) in both forks. Since TEST-CI-1 (Sprint 6) the `Tests` workflow (`.github/workflows/tests.yml`) runs it on every push and pull request, after checking the runner Node against `engines`. Everything else is tested manually:

- **Popup**: Click the extension icon in Chrome toolbar
- **Vault**: Opens as a full tab (`src/ui/vault/vault.html`)
- **Generator**: Opens as a full tab (`src/ui/generator/generator.html`)
- **Settings**: Opens as a full tab (`src/ui/settings/settings.html`)
- **Content script**: Navigate to any site with a login form — the 🔐 icon should appear in the fields
- **Service worker logs**: `chrome://extensions/` → click "Service Worker" → Console tab

---

## Architecture

### Module System

All UI JS files use **ES modules** (`type="module"` is implied by the import syntax used in HTML). The service worker is declared as `"type": "module"` in `manifest.json`. The content script (`autofill.js`) does **not** use ES modules — it runs in page context and uses globals.

### Chrome Storage Split

| Storage | What lives there |
|---|---|
| `chrome.storage.local` | Encrypted vault (`vaultCifrado`), salts (`sal`, `sal2`), verification token, config, session flags |
| `chrome.storage.session` | Decrypted credentials (`credencialesSesion`) — cleared when browser closes or vault locks |

Decrypted credential data **never** writes to `chrome.storage.local`. The AES key (`claveSesion`) stays only in JS memory within the page/popup context — it is never stored anywhere.

### Message Passing (Content Script ↔ Service Worker ↔ UI)

All cross-context communication uses `chrome.runtime.sendMessage`. Key message types:

| `tipo` | Direction | Purpose |
|---|---|---|
| `VAULT_DESBLOQUEADO` | UI → SW | After unlock; sends decrypted credentials to SW session storage |
| `BLOQUEAR_VAULT` | UI → SW | Manual lock |
| `OBTENER_ESTADO` | UI → SW | Get `vaultConfigurado` + `sesionActiva` |
| `ACTIVIDAD_USUARIO` | Content → SW | Resets auto-lock timer |
| `CAMPOS_LOGIN_DETECTADOS` | Content → SW | Updates badge count |
| `SOLICITAR_AUTOCOMPLETADO` | Content → SW | Returns filtered credentials for current domain |
| `VAULT_BLOQUEADO` | SW → Content | Clears injected icons, shows lock notification |

### Auto-lock Timer

Uses `chrome.alarms` (not `setTimeout`) because MV3 service workers suspend after ~30 seconds, which cancels `setTimeout`. The alarm named `'autoLock'` survives service worker sleep.

### Crypto Engine (`src/crypto/engine.js`)

The single source of truth for all cryptographic operations. Exports:

- `configurarVault(password)` — first-time setup, generates salts, creates empty encrypted vault
- `desbloquearVault(password)` — verifies password via PBKDF2 + AES-GCM token, returns the AES `CryptoKey`
- `guardarVaultCifrado(credenciales, clave)` — encrypts and persists credentials
- `cargarVaultDescifrado(clave)` — decrypts and returns credential array
- `cambiarMasterPassword(actual, nueva)` — re-encrypts entire vault with new key
- `exportarVaultBackup(password)` / `importarVaultBackup(backup, password)` — backup/restore

Security constants: PBKDF2 with 600,000 iterations (OWASP 2024), AES-256-GCM, 32-byte salt, 12-byte IV per operation. Uses only the native **Web Crypto API** — no third-party crypto libraries.

Two independent salts per vault:
- `sal` — derives the actual encryption key
- `sal2` — derives a separate verification key used only to check the master password at unlock time

### Content Script (`src/content/autofill.js`)

Injected into all URLs at `document_idle`. Detects login forms by heuristic (presence of `input[type="password"]`), injects a 🔐 button, and handles the autofill overlay UI. Uses `MutationObserver` to handle SPAs. Triggers `focus`/`input`/`change`/`blur` events when filling fields for compatibility with React/Vue controlled inputs. Calls `escapeHtml()` on all user-supplied data before inserting into innerHTML to prevent XSS.

### Credential Data Shape

```js
{
  id: crypto.randomUUID(),
  tipo: 'login' | 'tarjeta' | 'identidad',
  sitio: string,
  url: string,
  usuario: string,
  password: string,
  totp: string,   // secreto TOTP Base32 (RFC 6238) — campo canónico, opcional (v0.5.1)
  notas: string,
  creado: ISO8601,
  modificado: ISO8601,
}
```

> **Schema canónico TOTP (v0.5.1):** el campo es `totp` en ambas superficies.
> Vaults de la Extension pre-v0.5.1 podían usar `claveTotp`; `src/schema/credential-schema.js`
> normaliza al cargar (convergencia lazy, sin bump de `BLOB_VERSION`). Ver documento-tecnico §27.

### CSP Constraint

`manifest.json` enforces `script-src 'self'` — no inline scripts, no `eval`, no external scripts. All JS must be in files loaded by the extension itself.

---

## PWA — web/ (v0.4.0+)

The PWA lives entirely in `web/`. It coexists with the Chrome Extension — the extension source (`src/`, `manifest.json`) is never modified by PWA work.

### Files added in v0.4.2

| File | Purpose |
|---|---|
| `web/src/storage/indexeddb-adapter.js` | Drop-in replacement for `chrome.storage.local`. Exposes `idbStorage.set/get/remove/clear`. DB: `dacmos-pm`, store: `vault`, keyPath: `clave`. |
| `web/src/crypto/engine.js` | Fork of `src/crypto/engine.js`. Identical crypto logic — only difference is the 7 `chrome.storage.local` calls replaced by `idbStorage`. |

### Key architectural rules for PWA work

- `web/src/crypto/engine.js` is a **fork**, not a symlink. Changes to `src/crypto/engine.js` do NOT automatically apply to the PWA fork — must be ported manually.
- The AES `CryptoKey` never enters IndexedDB. Only encrypted blobs `{ iv, datos }` are persisted.
- Session state (`claveSesion`, `credencialesSesion`) lives in JS module memory only.
- `idbStorage.set()` uses a single `readwrite` transaction for atomicity (critical in `cambiarMasterPassword`).

### Testing the PWA locally

```bash
# Option A — Python
python -m http.server 8080 --directory web

# Option B — npx
npx serve web
```

Open `http://localhost:8080`. Service Worker requires HTTPS in production (Cloudflare Pages handles this).

---

## Versioning Strategy

Per-platform independent versioning:

| Platform | Manifest | Estado |
|---|---|---|
| Chrome Extension | `manifest.json` | **v0.5.2 PUBLICADA en CWS (2026-12-03; enviada el 2-dic con publicación manual; tag `ext-v0.5.2` sobre `399ed60`, IMP-1/2/3)** · antes v0.5.1 publicada en CWS (2026-06-13; tag retroactivo `v0.5.1`) · tags de la Extension: `ext-vX.Y.Z` (`scripts/build-cws-zip.sh` exige que coincida con `manifest.json`) |
| PWA | `web/manifest.json` | **v0.6.6** (2026-12-16, merge `61c58a5` + bump `0c0fea1`; sale a dpm.dacmosgroup.co con el push de `main`): confirmar al cambiar una contraseña y flecha en la tarjeta (UX-EDIT-1), cliente de Google solo al usar el sync (NET-2), botón "Instalar app" y pasos de iPhone traducidos (UX-INST-1) · antes **v0.6.5** (2026-12-09, `14084c2`; para la PWA solo cambia la versión: el texto de NET-1 es solo de Android y su CSP no cambia) · antes **v0.6.4** (2026-12-04, `efff217`; desde el 2026-12-06 también CSP-STY-1, sin cambio de versión: sin atributos `style` bloqueados por la CSP) — 0.6.4: botón Eliminar en la edición, texto de exportar, etiquetas cortas, "Bóveda" en español, `aria-label` completo del botón de bloquear, formulario sin quedar bajo los botones del sistema; IOS-ZOOM-1 desde el 3-dic) · antes **v0.6.3** (2026-12-02, IMP-1/2/3: importar un backup fusiona por credencial, errores con causa, sesión refrescada) · antes **v0.6.2** (2026-11-29, Sprint 4: precache completo y sin red desde la 1.ª visita, modal de contraseña visible y exportar en dos pasos, íconos reales, Ajustes con letra grande; deploy con `wrangler` fijado) · antes 0.6.1 (2026-11-18) |
| Android (Capacitor) | `android/` · `app-release.aab` / `app-release.apk` | **vc 12 / 0.6.5 PUBLICADA EN PRODUCCIÓN en Google Play el 2026-12-17** (acceso concedido y versión aprobada el mismo día; 100 %, 177 países + resto del mundo; Managed publishing apagado). · **vc 12 / 0.6.5 (tag `v0.6.5` sobre `14084c2`, 2026-12-09): AAB en la interna y en la Alpha de Play; Release `v0.6.5` en GitHub (Latest) con el APK universal de Play Console.** Sin permiso `INTERNET` (`tools:node="remove"`, NET-1) y CSP propia en una meta del `index.html` de los assets, que inyecta el hook `capacitor:copy:after` y exige el guard `verificarCspApk` en `preBuild` (CSP-APK-1, §34) · RC vc 11 / `0.6.5-rc1` por adb · **siguiente: vc 14 / 0.6.6 en `main` (`0c0fea1`), sin build todavía: se compila y publica en enero (interna → Alpha → producción); RC vc 13 / `0.6.6-rc1` (`06c3fe5`) probado por adb en el A33 y en el S25 (actualización sobre vc 12) el 2026-12-16 (UX-BKP-1, UX-EDIT-1)**; el próximo RC usa vc 15 · antes **vc 10 / 0.6.4 (tag `v0.6.4` sobre `efff217`, 2026-12-04): AAB en la interna y en la Alpha de Play (aprobada en minutos); Release `v0.6.4` en GitHub (Latest) con el APK universal de Play Console; "Dacmos PM" bajo el ícono (BRAND-1)** · RC vc 9: `0.6.4-rc1` → `0.6.4-rc2` (mismo vc, arreglo de la barra del sistema; el RC no llega a Play) · antes **vc 8 / 0.6.3 (tag `v0.6.3`, 2026-12-02): AAB en la interna y en la Alpha de Play; Release `v0.6.3` en GitHub con el APK universal que genera Play Console del mismo AAB** (regla: no se compila un APK aparte para GitHub; antes de publicarlo, `apksigner` → B9:3E y vc, SHA-256 en las notas, plantilla `docs/plantilla-notas-release-android.md`) · RC = vc impar firmado en local, solo por adb, sin publicar · APK de v0.4.0 (clave vieja `dacmos-dpm`) retirado de GitHub · antes: **APK 0.6.1 (vc 2) — Release `v0.6.1` en GitHub (D-1 ✅, 2026-11-19)** · firmado con `dacmos-pm` · exportar backup/CSV con `DpmExportPlugin` (SAF) · `allowBackup=false` + `dataExtractionRules` · sync oculto en Android (SY-1) · el AAB v0.6.0 no arranca (splash): no subirlo · **AAB vc 6 / 0.6.2 en internal testing y en la prueba cerrada "Alpha" de Play (Sprint 4, 2026-11-29; tag `v0.6.2`)** — vc 5 se retiró antes de publicarse (construido desde una rama: el AAB sale siempre de un tag sobre `main`); vc 6 se probó en la interna (A33 actualización, S25 instalación limpia) y se promovió la misma release a la Alpha · antes **AAB vc 4 / 0.6.1 en internal testing de Play (AAB-2, 2026-11-26; vc 3 reemplazado)**: Automatic protection de Play **apagada** (inyectaba `com.pairip`); tras cada subida, comparar el APK que entrega Play con el build propio (DoD): Play firma con `dacmos-pm` (PEPK), el AAB se sube firmado con `dacmos-upload` → `./gradlew bundleRelease -Pdpm.signing=upload` (el APK, `assembleRelease` sin la propiedad; §32) · **Antes de cada build:** `npx cap sync android` + hash de `engine.js` (§31 D1-14) · todo item de Android exige prueba en un teléfono real |

**Estado auditoría:** Fases 1–4 completas (commit `4970463`, merge `01c8623`). Branch `fix/auditoria-remediaciones` cerrada.
**Testing completado 2026-06-06:** Bloques 1–8 APROBADOS — sync round-trip Extension ↔ PWA en ambas direcciones.

**v0.5.0 COMPLETO (2026-06-08):**
- F5-A: Auto-lock timer en PWA (visibilitychange + Date.now())
- F5-B: i18n ES/EN/PT-BR — Extension (chrome.i18n MV3, sigue idioma de Chrome, SIN selector) + PWA (módulo custom `web/src/i18n/` CON selector en Settings)
- ZIP CWS v0.5.0 generado: `dacmos-pm-v0.5.0-cws.zip` (144KB, 60 files, commit `03600f2`)
- Builds empaquetados (todos los ZIP/CRX subidos a stores): `..\..\releases\` — carpeta local fuera del repo, ver su README (consolidados 2026-06-10)

**Submission CWS v0.5.0 (2026-06-10):** ZIP + 5 screenshots 1280×800 + listing trilingüe — **APROBADA y PUBLICADA 2026-06-11** ✅.
- Assets del store versionados en `docs/cws-assets/` (capturas crudas + finales, `make-composites.ps1`, `listing/{es,en,pt_BR}.md`) — regla: editar ahí ANTES de pegar en el dashboard
- Post-aprobación: tablas de estado actualizadas 2026-06-11 ✅ · vault de la cuenta de pruebas borrado 2026-06-11 ✅ (load-unpacked desinstalada del perfil de pruebas; reinstalada la versión CWS oficial — nunca tuvo sync a Drive)

**v0.5.1 COMPLETO (2026-06-11) — saneamiento pre-v0.6.0:**
- F5.1-A: schema canónico TOTP (`totp`) + shim de lectura dual + convergencia lazy (migra `claveTotp`, sin bump de `BLOB_VERSION`)
- F5.1-B: motor TOTP en la PWA (port `totp.js`) + código en vivo + countdown — resuelve A-2 (la PWA solo almacenaba el secreto)
- F5.1-C: fix BUG-SYNC-404 en el adapter Drive de la Extension + 4 adapters al protocolo de forks
- F5.1-D: CSV formula injection neutralizada (ambas superficies) + columna TOTP canónica
- F5.1-E: i18n del wizard de import (29 keys ES/EN/PT-BR)
- F5.1-F: docs (§6 schema, §10 fileId/B-1, §26 i18n, §27 decisiones; antes §28, renumerada en D-1) · roadmap-v0.5.1.md
- Origen: `docs/auditoria-v0.5.0-hallazgos.md` · branch `feature/v0.5.1` · verify-crypto-sync.sh exit 0 (5 secciones)
- **Extension v0.5.1 PUBLICADA en CWS ✅ (2026-06-13)** · PWA deploy Cloudflare Pages ✅

**v0.6.0 COMPLETADO (2026-06-12):**
- UX-LOCK-NAV: botón "Bloquear" en nav-bottom PWA · deploy Cloudflare Pages ✅
- Shell Capacitor v8: `android/` + `ios/` stub · `capacitor.config.ts` ✅
- DpmKeyPlugin (Kotlin): `BiometricPrompt.CryptoObject` + Android Keystore · `wrap/unwrap/wrapToken/unwrapToken/deleteKey` ✅
- `biometric-bridge.js`: puente JS↔DpmKeyPlugin · `configurarBiometria()` + `desbloquearConBiometria()` ✅
- `exportarClaveRaw()` añadida a AMBOS forks de `engine.js` (verify-crypto-sync.sh exit 0) ✅
- UI biométrica: botón en unlock-view + toggle en settings (ES/EN/PT-BR) ✅
- `bundleRelease` firmado con keystore `keys/dacmos-pm-release.keystore` ✅
- Play Store: cuenta activa (dacmosgroup@gmail.com) · verificación identidad en proceso ✅
- Backlog diferido en su momento a v0.7.0: H-5, H-9, B-1, M-4 — **ahora gestionado en `docs/scrum/product-backlog.md`**. H-5 (`_deviceId` en vault) ✅ hecho en Sprint 2 (2026-09-06, ver `documento-tecnico.md` §30).

**Pendiente — el orden vive en `docs/scrum/product-backlog.md`:**
- D-1: ✅ cerrado 2026-11-19 — APK en GitHub Releases (`v0.6.1`); IzzyOnDroid descartado por su política de IA (§31 D1-17); otros canales en DIST-1
- H-9: logging de eventos sync — Sprint 3
- F7-A: Android Autofill Service nativo (gate de arquitectura + PS-1)
- F7-B: iOS Credential Provider (requiere macOS + Apple Developer $99)
- M-4, B-1: ver backlog

**Nota:** `client_id` en manifest.json es un identificador público OAuth2 — no es un secret. Su presencia en el repo es intencional.

---

## Fork Sync Protocol

Estos archivos son forks manuales de sus contrapartes en la extensión (verificados por `verify-crypto-sync.sh`):

| Original (Extension) | Fork (PWA) | Nivel verificado |
|---|---|---|
| `src/crypto/engine.js` | `web/src/crypto/engine.js` | constantes + API surface |
| `src/health/password-health.js` | `web/src/health/password-health.js` | constantes + API surface |
| `src/crypto/totp.js` | `web/src/crypto/totp.js` | constantes + API surface (v0.5.1) |
| `src/schema/credential-schema.js` | `web/src/schema/credential-schema.js` | API surface (v0.5.1) |
| `src/sync/google-drive-adapter.js` | `web/src/sync/google-drive-adapter.js` | contrato StorageAdapter + fix 404 (v0.5.1) |
| `src/sync/onedrive-adapter.js` | `web/src/sync/onedrive-adapter.js` | contrato StorageAdapter (v0.5.1) |
| `src/crypto/fusion.js` | `web/src/crypto/fusion.js` | idéntico byte a byte + sin imports + API surface (IMP-1, Sprint 5) |

Al modificar cualquier archivo fuente:

1. Portar el mismo cambio al fork correspondiente en `web/src/`.
2. Ejecutar `bash scripts/verify-crypto-sync.sh` y confirmar exit 0.
3. Incluir ambos archivos en el mismo commit.

Nunca commitear cambios a un original sin verificar que el fork PWA queda en sync. Un drift en crypto/schema produce vaults incompatibles entre plataformas; un drift en los adapters reintroduce bugs como BUG-SYNC-404.

**Asimetría deliberada — `device-id.js` (H-5):** `web/src/storage/device-id.js` existe
solo en la PWA y **no es una fila de esta tabla**. El fork Extension de `engine.js`
no lo importa: `_resolverDeviceId()` resuelve a `null` porque la Extension no genera
identidad de instalación (decisión de producto pendiente — `documento-tecnico.md`
§29 DA-3 / §30). No es drift: `verify-crypto-sync.sh` compara la API surface
exportada, que sigue idéntica.
