# 🔐 Dacmos Password Manager

**Gestor de contraseñas Zero-Knowledge local-first — Chrome Extension + PWA Mobile · construido en público por [DacmosGroup.co](https://dacmosgroup.co)**

> Este proyecto es simultáneamente una herramienta funcional y contenido educativo
> sobre seguridad de la información aplicada.

[![Estado](https://img.shields.io/badge/Estado-Publicado-green)](https://dacmosgroup.co)
[![Extension](https://img.shields.io/badge/Extension-v0.5.2-blue)](https://github.com/DacmosGroup/dacmosgroup-password-manager)
[![PWA](https://img.shields.io/badge/PWA-v0.6.6-green)](https://dpm.dacmosgroup.co)
[![Android](https://img.shields.io/badge/Android-v0.6.5-brightgreen)](https://github.com/DacmosGroup/dacmosgroup-password-manager/releases/tag/v0.6.5)
[![Licencia](https://img.shields.io/badge/Licencia-MIT-yellow)](./LICENSE)

---

## 🛡️ Modelo de Seguridad

| Componente          | Estándar                                                |
|---------------------|---------------------------------------------------------|
| Cifrado             | AES-256-GCM (NIST FIPS 197)                             |
| Derivación de clave | PBKDF2-SHA256, 600,000 iteraciones (OWASP 2024)         |
| Almacenamiento      | chrome.storage.local / IndexedDB (cifrado local)        |
| Modelo              | Zero-Knowledge — tus datos se cifran en tu dispositivo; solo salen cifrados (sincronización, si la activas); ver Conexiones de red |
| Cripto engine       | Web Crypto API nativa — sin librerías de terceros       |

---

## 📋 Estado del Proyecto

### ✅ Fase 1 — Chrome Extension MVP (COMPLETADA)

| Entregable | Descripción | Estado |
|-----------|-------------|--------|
| E1.1 | Repositorio GitHub configurado | ✅ |
| E1.2 | UI base — popup, vault, settings | ✅ |
| E1.3 | Motor de cifrado AES-256-GCM + PBKDF2 | ✅ |
| E1.4 | Gestión completa de Master Password | ✅ |
| E1.5 | CRUD de credenciales cifradas | ✅ |
| E1.6 | Generador de contraseñas con entropía | ✅ |
| E1.7 | Autodetección de campos de login | ✅ |
| E1.8 | Autocompletado con Zero-Knowledge | ✅ |
| E1.9 | Lock automático por inactividad + badge | ✅ |
| E1.10 | Export/Import vault cifrado | ✅ |

### ✅ Fase 1.5 — Paridad competitiva v0.2.0 (COMPLETADA)

| Feature | Descripción | Estado |
|---------|-------------|--------|
| F1.1 | Importar CSV desde Google PM, Bitwarden, LastPass, 1Password | ✅ |
| F1.2 | Generador TOTP integrado (RFC 6238) con cuenta regresiva | ✅ |
| F1.3 | Password Health Reports + HIBP k-anonymity | ✅ |
| F1.4 | Exportar en CSV genérico y CSV Bitwarden | ✅ |
| F1.5 | Tipos de credencial: Tarjeta de crédito e Identidad | ✅ |
| F1.6 | URL matching mejorado con dominio base y wildcards | ✅ |

### ✅ Fase 2 — Sincronización BYOC v0.3.0 (COMPLETADA)

| Feature | Descripción | Estado |
|---------|-------------|--------|
| F2.1 | Google Drive Sync — OAuth drive.appdata, Zero-Knowledge | ✅ |
| F2.2 | OneDrive Sync — Microsoft Graph API, Zero-Knowledge | ✅ |
| F2.3 | Selector de proveedor en Settings — cards Google Drive / OneDrive | ✅ |
| F2.4 | Indicador de estado en popup — Sincronizado / Pendiente / Error | ✅ |

### ✅ Fase 2.5 — UX Polish v0.3.1 (COMPLETADA)

| Feature | Descripción | Estado |
|---------|-------------|--------|
| F3.1 | Botón ← Inicio consistente en todas las vistas de pestaña completa | ✅ |
| F3.3 | Legibilidad mejorada en cards del vault (TOTP, timestamps, textos) | ✅ |
| F3.4 | Versión dinámica en Settings — leída desde manifest.json | ✅ |
| F3.5 | Fix autocompletado en formularios Create/Confirm password | ✅ |

### ✅ Fase 3 — PWA Mobile v0.4.0 + Remediación v0.4.1 + Auditoría v0.4.2 (COMPLETADA)

| Feature | Descripción | Estado |
|---------|-------------|--------|
| F4.1 | Progressive Web App — vault accesible desde cualquier browser mobile | ✅ |
| F4.2 | IndexedDB — reemplazo de chrome.storage con formato compatible | ✅ |
| F4.3 | OAuth PKCE — Google Drive + OneDrive sin chrome.identity | ✅ |
| F4.4 | UI responsive — mobile-first, touch-friendly | ✅ |
| F4.5 | Persistencia robusta — navigator.storage.persist() + manejo eviction iOS | ✅ |
| F4.6 | APK Android via TWA — distribución sin Play Store | ⚠️ Nunca se publicó; el canal TWA quedó obsoleto con Capacitor (Fase 6) y se cerró en D-1 |
| F4.7 | Formato versionado del blob — habilita migración no destructiva a Argon2id | ✅ |
| v0.4.1 | Remediación auditoría: importarVaultBackup (A-1), timeout GIS (M-1), errores OAuth (M-2), CSP sin unsafe-inline (M-3), fileId cache Drive (B-2), SW update flow (B-1) | ✅ |
| v0.4.2 | Auditoría #3: 4 Críticos (C1–C4) + 4 Altos (A2–A5) resueltos. Flujo multi-dispositivo "Restaurar desde tu nube" en Extension y PWA. Version display en popup. 7 criterios de aceptación verificados (round-trip manual 2026-06-06). | ✅ |
| v0.4.1 (Ext) / v0.4.3 (PWA) | Flujo "¿Olvidaste tu contraseña?" — escape hatch desde pantalla bloqueada para crear vault nuevo vacío. Principio ZK mantenido: datos cifrados anteriores irrecuperables por diseño. | ✅ |

### ✅ Fase 5 — v0.5.0 (COMPLETADA)

| Feature | Descripción | Estado |
|---------|-------------|--------|
| F5-A | Auto-lock timer en PWA — `visibilitychange` + `Date.now()`, paridad con Chrome Extension | ✅ |
| F5-B | i18n ES / EN / PT-BR — Extension (`chrome.i18n` MV3) + PWA (módulo custom `web/src/i18n/`) | ✅ |
| F5-B | Toggle de idioma en Settings de la PWA — Automático \| Español \| English \| Português (la Extension sigue el idioma de Chrome automáticamente, sin selector) | ✅ |

### ✅ Fase 5.1 — Saneamiento pre-v0.6.0 (COMPLETADA)

Ciclo derivado de la auditoría interna v0.5.0 (`docs/auditoria-v0.5.0-hallazgos.md`).

| Feature | Descripción | Estado |
|---------|-------------|--------|
| F5.1-A | Schema canónico TOTP (`totp`) + shim de lectura dual + convergencia lazy (migra `claveTotp` de la Extension; sin bump de `BLOB_VERSION`) | ✅ |
| F5.1-B | Motor TOTP en la PWA — código en vivo + countdown (antes solo almacenaba el secreto) | ✅ |
| F5.1-C | Fix BUG-SYNC-404 en el adapter Drive de la Extension + 4 adapters al protocolo de forks | ✅ |
| F5.1-D | Neutralización de CSV formula injection (ambas superficies) + columna TOTP canónica | ✅ |
| F5.1-E | i18n del wizard de import (29 keys ES/EN/PT-BR) | ✅ |

### ✅ Fase 6 — Capacitor Android v0.6.0 (2026-06-12) → APK 0.6.1 (2026-11-19)

> **Corrección (2026-11-17):** v0.6.0 se dio por completada sin prueba en un dispositivo físico.
> El AAB v0.6.0 nunca arrancó en un teléfono (splash sin ocultar) y no se distribuye.
> La primera versión Android que funciona es la **0.6.1** (ver `docs/documento-tecnico.md` §31).

| Feature | Descripción | Estado |
|---------|-------------|--------|
| UX-LOCK-NAV | Botón "Bloquear" en nav-bottom de la PWA (paridad Extension) | ✅ |
| Capacitor v8 | Shell nativo Android + iOS stub | ✅ |
| DpmKeyPlugin | `BiometricPrompt.CryptoObject` + Android Keystore — wrap_key nunca sale del hardware | ✅ |
| biometric-bridge.js | Puente JS↔DpmKeyPlugin · configurar/desbloquear/desactivar biometría | ✅ |
| UI biométrica | Botón unlock + toggle settings (ES/EN/PT-BR) | ✅ |
| Play Store | **0.6.5 (vc 12) publicada en producción desde 2026-12-17**, tras la prueba cerrada obligatoria (12 testers, 14 días). Sin la protección automática de Play: el código que recibe es el mismo del repo. Play firma con la misma clave que el APK de GitHub: se puede pasar de un canal al otro sin desinstalar | ✅ |
| D-1 | APK 0.6.1 firmado en GitHub Releases, con SHA-256 del archivo y del certificado publicados · splash corregido · probado en un teléfono real | ✅ |
| EX-1 | Exportar backup cifrado y CSV en Android con el selector "Guardar como" (`DpmExportPlugin`, sin dependencias) · datos fuera de las copias automáticas de Android | ✅ |

### ⏳ Fase 7 — Autofill Nativo v0.7.0 (PRÓXIMO)

- Android Autofill Service (`DpmAutofillService.kt`) — aparece como opción de autocompletado del sistema
- iOS Credential Provider Extension — requiere macOS + Apple Developer $99
- Backlog v0.6.0 diferido: H-9 (sync logging), M-4 (i18n unification), B-1 (OneDrive token) — H-5 (`_deviceId` en vault) ✅ hecho 2026-09-06

---

## 🗺️ Roadmap

```
v0.1.1 ✅  MVP — Chrome Extension Zero-Knowledge
v0.2.0 ✅  Paridad competitiva (F1.1-F1.6)
v0.3.0 ✅  Sync BYOC — Google Drive + OneDrive
v0.3.1 ✅  UX Polish — navegación, legibilidad, fixes autofill
v0.4.0 ✅  PWA — vault en mobile via navegador, APK Android via TWA
v0.4.1 ✅  Ext: flujo "¿Olvidaste tu contraseña?" — escape hatch desde pantalla bloqueada
v0.4.2 ✅  Auditoría #3 — 4 críticos + 4 altos resueltos, sync multi-dispositivo
v0.4.3 ✅  PWA: paridad con v0.4.1 Ext — flujo "¿Olvidaste tu contraseña?"
v0.5.0 ✅  Auto-lock PWA + i18n ES/EN/PT-BR (Extension + PWA)
v0.5.1 ✅  Saneamiento pre-v0.6.0 (TOTP canónico, BUG-SYNC-404, CSV injection, i18n wizard)
v0.6.0 ✅  Capacitor Android — DpmKeyPlugin biometría (el AAB no arrancaba; ver 0.6.1)
v0.6.1 ✅  APK Android fuera de Play Store (GitHub Releases) · exportar backup en Android
v0.6.2 ✅  PWA sin red desde la 1.ª visita · íconos propios · exportar el backup en dos pasos
v0.6.3 ✅  Importar un backup combina por credencial, sin pisar cambios · errores con causa visible
v0.6.4 ✅  Botón Eliminar · "Bóveda" en español · textos sin cortes · "Dacmos PM" bajo el ícono
v0.6.5 ✅  Android sin permiso de internet · CSP propia del APK · publicada en Google Play (2026-12-17)
v0.7.0 ⏳  Autofill nativo — iOS Credential Provider + Android Autofill Service
v0.8.0 ⏳  Monetización — lifetime $29 + Stripe (cuando haya tracción medible)
v0.9.0 ⏳  Argon2id opcional + preparación auditoría
v1.0.0 ⏳  Auditoría Cure53 + App Store
```

> Decisiones arquitecturales documentadas en `docs/decisions/`.

---

## 🚀 Instalación en modo desarrollo

```bash
# 1. Clonar el repositorio
git clone https://github.com/DacmosGroup/dacmosgroup-password-manager.git

# 2. Abrir Chrome → chrome://extensions/
# 3. Activar "Modo desarrollador" (esquina superior derecha)
# 4. Clic en "Cargar extensión sin empaquetar"
# 5. Seleccionar la carpeta raíz del proyecto
```

---

## 🌐 PWA — En producción

**`https://dpm.dacmosgroup.co`** — disponible en iOS, Android y Desktop directamente desde el navegador, sin instalación.

**Android:** en [Google Play](https://play.google.com/store/apps/details?id=co.dacmosgroup.dpm) (desde 2026-12-17) y como APK **0.6.5** en [GitHub Releases](https://github.com/DacmosGroup/dacmosgroup-password-manager/releases/tag/v0.6.5). Cada Release publica el SHA-256 del archivo y la huella del certificado de firma para que puedas verificarlo (ver `docs/guia-usuario.md`). Para recibir actualizaciones automáticas puedes usar [Obtainium](https://github.com/ImranR98/Obtainium), una herramienta de terceros que sigue las Releases de este repo.

> En Android, tus datos viven solo en el teléfono: no se copian con las copias automáticas de Android y la sincronización llega en una versión futura. Exporta un backup cifrado con regularidad (Ajustes → Exportar backup); al cambiar de teléfono, impórtalo en el nuevo.

---

## 📡 Conexiones de red

DPM cifra tu bóveda en tu dispositivo antes de guardarla. Esto es lo que se conecta a internet, versión por versión:

| Versión | ¿Se conecta? | Para qué | Cómo comprobarlo |
|---|---|---|---|
| **App Android** (desde 0.6.5) | **No.** La app no tiene el permiso de Android para conectarse a internet, así que el sistema no la deja. | — | Google Play → Acerca de esta app → Permisos. El pie de Ajustes de la app lo explica. Con las herramientas de Android: `aapt2 dump permissions` sobre el APK. |
| **PWA** (dpm.dacmosgroup.co) | Sí | Cargarse, instalarse y recibir actualizaciones desde dpm.dacmosgroup.co. El cliente de inicio de sesión de Google no se carga al abrir: se descarga cuando usas la sincronización con Google Drive o vas a pulsar su botón. Si conectas Google Drive u OneDrive, sube y baja tu bóveda **ya cifrada**. | La política de seguridad (`web/_headers`) lista los únicos destinos permitidos. |
| **Extensión de Chrome** | Solo con estas funciones | La sincronización con Google Drive u OneDrive, si la activas (bóveda cifrada). Al abrir **Salud**, la consulta de contraseñas filtradas en Have I Been Pwned: solo viajan los 5 primeros caracteres del hash SHA-1 de cada contraseña, nunca la contraseña. | — |

DPM no envía telemetría, y ningún servidor de DacmosGroup recibe tu bóveda. El backup que exportas va adonde tú lo guardes. Si algún día la app Android incorpora la sincronización, el permiso de internet volverá y lo diremos en las notas de esa versión.

---

## 🔏 Verificar la firma (Android)

**Firma oficial de Dacmos Password Manager (Android)**

SHA-256: `B9:3E:FD:CB:9F:C0:3D:59:1A:84:50:D2:65:03:7C:1F:78:23:6A:BB:5C:84:BE:67:58:F0:50:CE:F0:1C:E3:FC`

Las instalaciones desde Google Play se verifican solas. Si instalas el APK desde GitHub, puedes comprobarlo con `apksigner verify --print-certs dpm.apk`: la línea "SHA-256 digest" tiene que coincidir exactamente. `apksigner` la muestra en minúsculas y sin los dos puntos:

`b93efdcb9fc03d591a8450d265037c1f78236abb5c84be6758f050cef01ce3fc`

Si no coincide, no lo instales y avísanos a info@dacmosgroup.co.

---

## 📦 Chrome Web Store

**v0.5.2 PUBLICADA** ✅ (2026-12-03: importar un backup fusiona por credencial y los errores dicen la causa). Antes v0.5.1 (2026-06-13). Instalación via enlace directo:

`https://chromewebstore.google.com/detail/dacmos-password-manager/aflgjjkallibohcebggkkjdlhdnainai`

---

## 🧭 Cómo se desarrolla DPM

DPM se construye en público con un proceso de tres roles, y lo declaramos porque en un gestor de contraseñas la confianza depende de saber cómo se hace:

| Rol | Quién | Qué hace |
|---|---|---|
| Responsable del proyecto | Una persona | Decide qué se hace, aprueba cada diseño antes de implementarlo y prueba el resultado |
| Arquitecto revisor | IA (Claude) | Propone la arquitectura de cada cambio y revisa la implementación |
| Implementador | IA ([Claude Code](https://claude.com/claude-code)) | Escribe el código de lo aprobado, sin añadir alcance por su cuenta |

- **Diseño asistido por IA, aprobado por una persona.** Cada cambio parte de una propuesta de arquitectura hecha con Claude (rol de arquitecto revisor) que el responsable del proyecto revisa y aprueba antes de implementar (decisiones en `docs/documento-tecnico.md` y `docs/decisions/`).
- **Implementación con IA, solo de lo aprobado.** El código lo escribe Claude Code a partir de ese diseño aprobado; los commits lo indican con `Co-Authored-By: Claude`.
- **Revisión y pruebas humanas.** Nada se publica sin revisión y prueba de una persona; todo cambio de Android se prueba en un teléfono real, con instalación limpia y con actualización.
- **Cifrado sin librerías de terceros.** AES-256-GCM y PBKDF2 con la Web Crypto API nativa del navegador.
- **Código abierto y verificable.** Licencia MIT; cualquiera puede revisar el código y comprobar que el APK publicado es el nuestro.
- **Auditoría externa** prevista para v1.0.

## 🔑 Funciones Principales v0.6.1

- **Vault cifrado** — AES-256-GCM, tipos Login, Tarjeta e Identidad
- **Importar desde CSV** — Google PM, Bitwarden, LastPass, 1Password
- **TOTP integrado** — generador 2FA con cuenta regresiva, gratis
- **Password Health** — entropía, reutilización, HIBP k-anonymity
- **Exportar** — backup cifrado, CSV genérico y CSV compatible con Bitwarden (en Android, con el selector "Guardar como"; el CSV pide confirmación porque va sin cifrar)
- **Autocompletado** — login, checkout (tarjetas) y registro (identidades)
- **URL matching robusto** — dominio base, subdominios y wildcards
- **Auto-lock** — chrome.alarms (Extension) / visibilitychange + Date.now() (PWA), cero persistencia de clave
- **i18n ES / EN / PT-BR** — detección automática del idioma del browser; toggle manual en Settings (solo PWA)
- **Sync Google Drive** — OAuth drive.appdata, vault cifrado opaco, Zero-Knowledge
- **Sync OneDrive** — Microsoft Graph API, misma garantía de privacidad
- **BYOC** — tú eliges el proveedor cloud; DacmosGroup no almacena nada
- **PWA Mobile** — vault accesible desde cualquier browser mobile en `dpm.dacmosgroup.co`
- **App Android nativa** — Capacitor, APK 0.6.1 en GitHub Releases · desbloqueo con huella (Android Keystore) vía DpmKeyPlugin · sin sincronización en esta versión
- **SW update flow** — banner "Nueva versión disponible" sin forzar cierre de tabs
- **¿Olvidaste tu contraseña?** — escape hatch desde pantalla bloqueada para crear vault nuevo vacío (principio ZK mantenido)

---

## 🏢 Sobre DacmosGroup

[DacmosGroup.co](https://dacmosgroup.co) es una plataforma de consultoría en TIC
especializada en las cuatro mega-tendencias que dominan la industria:
**Datos · Nube · Movilidad · Seguridad**

---

## 🔒 Política de Privacidad

[Ver política de privacidad](https://dacmosgroup.co/politica-de-privacidad/password-manager/)

---

## 📄 Licencia

MIT License — ver [LICENSE](./LICENSE)

Junio 2026
