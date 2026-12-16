# 🔐 Documento Técnico — Dacmos Password Manager

**Baseline 0.6.x · Última actualización 2026-12-16 (§34 — pruebas y merge de 0.6.6)** · antes 2026-12-14 (§34 — NET-2, UX-EDIT-1 y UX-BKP-1) · antes 2026-12-09 (§34 — CSP-APK-1 y NET-1; D1-14 paso 4) · antes 2026-12-02 (§31 corrección de la nota AAB-1b y §33 — historia de firmas por release) · antes 2026-12-01 (§6 backup cifrado y §33 — IMP-1, IMP-2 y reglas de versión de los RC) · antes 2026-11-26 (§32 — SW-1 implementado, previews por rama, Automatic protection apagada y vc 4)
**DacmosGroup.co — Datos · Nube · Movilidad · Seguridad**

> Este documento describe las decisiones de arquitectura, estándares de seguridad
> y diseño técnico del Dacmos Password Manager. Está orientado a desarrolladores,
> auditores de seguridad y a la audiencia técnica de DacmosGroup.

---

## Tabla de Contenido

1. [Visión General](#1-visión-general)
2. [Modelo de Seguridad Zero-Knowledge](#2-modelo-de-seguridad-zero-knowledge)
3. [Arquitectura de la Extensión](#3-arquitectura-de-la-extensión)
4. [Motor de Cifrado](#4-motor-de-cifrado)
5. [Gestión de Claves](#5-gestión-de-claves)
6. [Almacenamiento y Sesiones](#6-almacenamiento-y-sesiones)
7. [Autocompletado — Arquitectura de Seguridad](#7-autocompletado)
8. [Generador de Contraseñas](#8-generador-de-contraseñas)
9. [Decisiones Técnicas Documentadas](#9-decisiones-técnicas)
10. [Superficie de Ataque y Mitigaciones](#10-superficie-de-ataque)
11. [Roadmap Técnico](#11-roadmap-técnico)
12. [Sincronización BYOC](#12-sincronización-byoc)
13. [Formato Canónico Versionado del Blob](#13-formato-canónico-versionado-del-blob)
14. [Decisiones de Implementación — F4.7](#14-decisiones-de-implementación--f47)
15. [Arquitectura Sync Per-Item](#15-arquitectura-sync-per-item)
16. [Decisiones de Implementación — F4.3](#16-decisiones-de-implementación--f43)
17. [Decisiones de Implementación — F4.4 + F4.5](#17-decisiones-de-implementación--f44--f45)
18. [Decisiones de Implementación — F4.6](#18-decisiones-de-implementación--f46)
19. [Decisiones de Implementación — BUG-1](#19-decisiones-de-implementación--bug-1)
20. [Decisiones de Implementación — BUG-2](#20-decisiones-de-implementación--bug-2)
21. [Auditoría Profunda — Hallazgos v0.4.1 / v0.4.2](#21-auditoría-profunda--hallazgos-v041--v042)
22. [Decisiones de Implementación — v0.4.2](#22-decisiones-de-implementación--v042)
23. [Versionado por superficie](#23-versionado-por-superficie)
24. [Decisiones de Sesión — v0.5.0 Replanificación Estratégica](#24-decisiones-de-sesión--v050-replanificación-estratégica)
25. [Decisiones de Implementación — F5-A (Auto-lock PWA)](#25-decisiones-de-implementación--f5-a)
26. [Decisiones de Implementación — F5-B (i18n ES/EN/PT-BR)](#26-decisiones-de-implementación--f5-b)
27. [Decisiones de Implementación — v0.5.1 (Saneamiento pre-v0.6.0)](#27-decisiones-de-implementación--v051-saneamiento-pre-v060)
28. [Referencias](#28-referencias)
29. [Decisiones de Implementación — v0.6.0 Capacitor Android-first](#29-decisiones-de-implementación--v060-capacitor-android-first)
30. [Decisiones de Implementación — H-5 (`_deviceId` en el vault, Sprint 2)](#30-decisiones-de-implementación--h-5-_deviceid-en-el-vault-sprint-2)
31. [Decisiones de Implementación — D-1 + EX-1 (APK 0.6.1 fuera de Play Store, Sprint 2)](#31-decisiones-de-implementación--d-1--ex-1-apk-061-fuera-de-play-store-sprint-2)
32. [Decisiones de Implementación — AAB-1 + SW-1 (Play internal track y Workbox propio, Sprint 3)](#32-decisiones-de-implementación--aab-1--sw-1-play-internal-track-y-workbox-propio-sprint-3)

---

## 1. Visión General

Dacmos Password Manager es una extensión Chrome construida con **Manifest V3** que implementa un gestor de contraseñas con modelo **Zero-Knowledge local-first**. A partir de v0.4.0, el mismo vault es accesible desde mobile mediante una **Progressive Web App (PWA)**. v0.5.0 añade auto-lock timer e i18n ES/EN/PT-BR. v0.6.0 empaqueta la PWA como app nativa via Capacitor.

### Principios de diseño

| Principio | Implementación |
|-----------|---------------|
| Zero-Knowledge | Cifrado/descifrado siempre en el cliente |
| Mínimo privilegio | Permisos declarados al mínimo necesario |
| Sin dependencias externas | Web Crypto API nativa, sin librerías de crypto |
| Defensa en profundidad | Múltiples capas de protección |
| Transparencia | Código fuente completamente abierto |

### Stack tecnológico

```
Chrome Extension (v0.1.1+):
├── Plataforma:     Chrome Extension Manifest V3
├── Lenguaje:       JavaScript (ES Modules)
├── Crypto:         Web Crypto API (nativa del browser)
├── Almacenamiento: chrome.storage.local / chrome.storage.session
└── UI:             HTML5 + CSS3 (Vanilla — sin frameworks)

PWA Mobile (v0.4.0+):
├── Plataforma:     Progressive Web App
├── Lenguaje:       JavaScript (ES Modules — mismo código)
├── Crypto:         Web Crypto API (crypto.subtle — idéntica)
├── Almacenamiento: IndexedDB (reemplazo de chrome.storage.local)
└── Despliegue:     Cloudflare Pages (dpm.dacmosgroup.co)

App Nativa (v0.6.0+):
├── Plataforma:     Capacitor v8 (Android v0.6.0 · iOS v0.6.1+)
├── Crypto:         crypto.subtle en WKWebView / Chromium WebView (idéntica a PWA)
├── Seguro nativo:  DpmKeyPlugin — BiometricPrompt.CryptoObject / Secure Enclave
└── Distribución:   Google Play Store (v0.6.0) · App Store (v0.6.1+)
```

### Versiones actuales por plataforma

| Plataforma | Versión | Notas |
|------------|---------|-------|
| **PWA** (`dpm.dacmosgroup.co`) | **v0.4.2** | Versión activa — incluye remediaciones de auditoría (Fases 1 y 2) |
| **Chrome Extension** (Chrome Web Store) | **v0.3.1** | Ciclo de release independiente — próximo release será v0.4.0 CWS con remediaciones de Fase 2 |
| **APK Android** (GitHub Releases) | **v0.4.2** | Generado via TWA — sigue la versión de la PWA *(tabla histórica; el APK vigente es 0.6.1 con Capacitor, ver §31)* |

> **Nota:** La Chrome Extension y la PWA comparten el motor de cifrado (`engine.js`) pero tienen cadencias de release separadas. Un vault creado con la extensión v0.3.1 es plenamente compatible con la PWA v0.4.2 (backward compat garantizada — ver Sección 13).

### Decisiones técnicas F4.1

Tres hallazgos durante la implementación y deploy de F4.1 que no son obvios
y deben recordarse en features posteriores:

#### CSP: `script-src` vs `worker-src` para `importScripts()`

Las directivas CSP tienen responsabilidades distintas para Service Workers:

| Directiva | Controla |
|-----------|----------|
| `worker-src` | La URL desde la que se **registra** el SW (`navigator.serviceWorker.register()`) |
| `script-src` | Los scripts que el SW carga via **`importScripts()`** |

Consecuencia: cargar Workbox desde CDN via `importScripts()` requiere que
`https://storage.googleapis.com` esté en **`script-src`**, no solo en `worker-src`.
Un `script-src 'self'` estricto sin esta excepción provoca "ServiceWorker script
evaluation failed" aunque `worker-src` sea permisivo.

La CSP correcta para esta PWA:
```
script-src 'self' https://storage.googleapis.com;
worker-src 'self' https://storage.googleapis.com;
```

#### Íconos SVG en el Web App Manifest: usar `"sizes": "any"`

SVG es un formato vectorial — no tiene dimensiones raster fijas. Declarar
`"sizes": "192x192"` en un ícono `image/svg+xml` hace que el navegador intente
validar dimensiones de píxeles que no existen en el formato, produciendo
"resource isn't a valid image". El valor correcto para cualquier ícono SVG es:

```json
{ "sizes": "any", "type": "image/svg+xml" }
```

Para Lighthouse PWA installability score, eventualmente se requieren PNGs
(al menos 192×192). Los SVGs con `"any"` resuelven el error de validación
pero no satisfacen completamente el criterio de instalabilidad de Chrome.

#### `apple-mobile-web-app-capable` deprecada desde iOS 17

Apple deprecó `<meta name="apple-mobile-web-app-capable" content="yes">` en
Safari 17 (iOS 17, septiembre 2023). El modo standalone en iOS 15.4+ lo
gestiona el Web App Manifest con `display: standalone`.

Implicación: `apple-mobile-web-app-status-bar-style` también pierde efecto
sin la meta tag que la activa. El reemplazo moderno es `viewport-fit=cover`
en el viewport + `env(safe-area-inset-*)` en CSS para manejar el notch y la
Dynamic Island correctamente (se implementa en F4.4 con la UI real).

---

## 2. Modelo de Seguridad Zero-Knowledge

### ¿Qué es Zero-Knowledge?

En criptografía, un sistema Zero-Knowledge garantiza que el proveedor del servicio **no puede acceder a los datos del usuario**, incluso si quisiera hacerlo. La clave para descifrar los datos nunca abandona el dispositivo del usuario.

### Comparación de modelos

| Modelo | Descripción | Ejemplo |
|--------|-------------|---------|
| **Cloud con acceso** | El proveedor puede ver tus datos | Contraseñas en texto plano en servidor |
| **Cloud cifrado por servidor** | El proveedor cifra pero tiene la clave | La mayoría de gestores SaaS |
| **Zero-Knowledge** | Solo el usuario tiene la clave | DacmosGroup, Bitwarden, 1Password |
| **Local-first** | Los datos nunca salen del dispositivo | DacmosGroup v0.1.1 |

### Garantías del modelo

1. **DacmosGroup no puede leer tus contraseñas** — no existen servidores que almacenen datos
2. **Un atacante que acceda al storage** encontrará únicamente datos cifrados con AES-256-GCM
3. **Un atacante que intercepte el tráfico** no encontrará credenciales — no hay tráfico de datos
4. **La contraseña maestra nunca se almacena** — ni en texto plano ni como hash reversible

### Flujo de datos

```
[Usuario ingresa Master Password]
         │
         ▼
[PBKDF2-SHA256 × 600,000 iteraciones + Salt]
         │
         ▼
[Clave AES-256 → SOLO EN MEMORIA RAM]
         │
         ├──► [Cifrar vault] ──► [chrome.storage.local / IndexedDB ← solo datos cifrados]
         │
         └──► [Descifrar vault] ──► [Credenciales en memoria durante sesión]
                                              │
                          ┌───────────────────┴────────────────────────┐
                          ▼                                             ▼
               [Chrome Extension]                               [PWA Mobile]
         [chrome.storage.session]                     [Variables de módulo JS]
         Persiste en ciclos sleep/wake del SW;         session.js — RAM pura;
         se borra al cerrar el browser.                se borra al cerrar la tab.
         (No confundir con sessionStorage Web API)     Sin escritura en ningún storage.
```

---

## 3. Arquitectura de la Extensión

### Componentes principales

```
dacmosgroup-password-manager/
├── manifest.json              ← Declaración de permisos y puntos de entrada
├── src/                       ← Chrome Extension
│   ├── background/
│   │   └── service-worker.js  ← Gestión de estado, mensajes, autolock
│   ├── content/
│   │   └── autofill.js        ← Inyectado en páginas web — detección y autocompletado
│   ├── crypto/
│   │   └── engine.js          ← Motor AES-256-GCM + PBKDF2 (núcleo de seguridad)
│   ├── sync/
│   │   ├── storage-adapter.js       ← Interfaz base (clase abstracta)
│   │   ├── google-drive-adapter.js  ← Adaptador Google Drive
│   │   ├── onedrive-adapter.js      ← Adaptador OneDrive
│   │   └── sync-manager.js          ← Orquestador de sincronización
│   └── ui/
│       ├── popup/             ← Punto de entrada — estado del vault
│       ├── vault/             ← CRUD de credenciales
│       ├── settings/          ← Configuración y gestión de master password
│       ├── health/            ← Password Health Reports
│       └── generator/         ← Generador criptográfico de contraseñas
├── web/                       ← PWA Mobile (v0.4.0+)
│   ├── src/
│   │   ├── crypto/            ← engine.js reutilizado (sin cambios de lógica)
│   │   ├── storage/           ← IndexedDB adapter + persistence manager
│   │   ├── auth/              ← OAuth PKCE (Google + Microsoft)
│   │   ├── sync/              ← Adaptadores fork de src/sync/
│   │   └── ui/                ← UI responsive (misma lógica, CSS adaptado)
│   ├── manifest.json          ← Web App Manifest (PWA)
│   └── service-worker.js      ← Workbox — cache offline
├── docs/
│   ├── decisions/             ← Architectural Decision Records (ADRs)
│   └── *.md                   ← Documentación del proyecto
└── assets/
    └── icons/                 ← Íconos de la extensión
```

### Flujo de comunicación entre componentes

```
[Página Web]
     │  (mensajes chrome.runtime)
     ▼
[Content Script: autofill.js]
     │  (chrome.runtime.sendMessage)
     ▼
[Service Worker: service-worker.js]
     │  (chrome.storage.session)
     ▼
[Credenciales descifradas en sesión]

[UI: popup/vault/settings/health/generator]
     │  (import directo — ES Modules)
     ▼
[Motor de cifrado: engine.js]
     │  (chrome.storage.local / IndexedDB en PWA)
     ▼
[Vault cifrado en disco]
```

### Manifest V3 — Implicaciones de seguridad

Manifest V3 introduce restricciones importantes respecto a V2:

| Característica | V2 | V3 | Impacto en seguridad |
|---------------|----|----|---------------------|
| Background script | Persistente | Service Worker (efímero) | ✅ Mejor — el estado en memoria se limpia |
| Eval() | Permitido | Bloqueado | ✅ Mejor — previene inyección de código |
| Recursos remotos | Permitidos | Bloqueados | ✅ Mejor — sin carga de scripts externos |
| Content Security Policy | Flexible | Estricta | ✅ Mejor — `script-src 'self'` obligatorio |

---

## 4. Motor de Cifrado

El motor de cifrado está implementado en `src/crypto/engine.js` usando exclusivamente la **Web Crypto API nativa** del browser. No se utilizan librerías de terceros. En la PWA (v0.4.0+), el mismo motor opera via `crypto.subtle` del browser mobile — sin cambios de lógica.

### AES-256-GCM

**AES** (Advanced Encryption Standard) con clave de **256 bits** en modo **GCM** (Galois/Counter Mode).

```
Parámetros:
├── Algoritmo:   AES-GCM
├── Clave:       256 bits (32 bytes)
├── IV:          96 bits (12 bytes) — generado aleatoriamente por operación
└── Auth Tag:    128 bits (automático en GCM)
```

**¿Por qué AES-256-GCM y no otras alternativas?**

| Algoritmo | Autenticación | Rendimiento | Estado |
|-----------|--------------|-------------|--------|
| AES-256-GCM | ✅ AEAD | ✅ Muy alto | ✅ Recomendado NIST |
| AES-256-CBC | ❌ No incluida | ✅ Alto | ⚠️ Requiere MAC adicional |
| ChaCha20-Poly1305 | ✅ AEAD | ✅ Alto en software | ✅ Alternativa válida |
| AES-128-GCM | ✅ AEAD | ✅ Muy alto | ⚠️ Menor margen de seguridad |

**GCM (Galois/Counter Mode)** es un modo AEAD (Authenticated Encryption with Associated Data) que garantiza simultáneamente:
- **Confidencialidad** — los datos no pueden leerse sin la clave
- **Integridad** — cualquier modificación del ciphertext es detectable
- **Autenticación** — confirma que los datos provienen de quien tiene la clave

### Implementación del cifrado

```javascript
async function cifrar(datos, clave) {
  // IV único por operación — CRÍTICO para la seguridad de GCM
  const iv = crypto.getRandomValues(new Uint8Array(12));

  const datosCifrados = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv },
    clave,
    stringABuffer(JSON.stringify(datos))
  );

  // El IV se almacena junto al ciphertext — no es secreto
  return {
    iv:    bufferABase64(iv.buffer),
    datos: bufferABase64(datosCifrados),
  };
}
```

> **Decisión de seguridad crítica:** El IV (Initialization Vector) debe ser único por cada operación de cifrado con la misma clave. Reutilizar un IV rompe completamente la seguridad de GCM. Por eso generamos un IV aleatorio en cada cifrado usando `crypto.getRandomValues()`.

---

## 5. Gestión de Claves

### PBKDF2 — Derivación de la clave maestra

**PBKDF2** (Password-Based Key Derivation Function 2) convierte la contraseña maestra del usuario en una clave criptográfica de 256 bits.

```
Parámetros:
├── Función hash:   SHA-256
├── Iteraciones:    600,000
├── Salt:           256 bits (32 bytes) — aleatorio, único por vault
└── Longitud clave: 256 bits (para AES-256)
```

**¿Por qué 600,000 iteraciones?**

OWASP 2024 recomienda mínimo 600,000 iteraciones de PBKDF2-SHA256. Cada iteración adicional aumenta el costo computacional de un ataque de fuerza bruta:

```
Tiempo de derivación en hardware moderno (~1 segundo):
├── Usuario legítimo:  ~1 segundo por unlock — aceptable
└── Atacante:          ~1 segundo por intento × millones de intentos = inviable

En mobile (dispositivo gama media):
└── ~200–350ms — aceptable y consistente con experiencia de usuario
```

| Año | OWASP Recomendación PBKDF2-SHA256 |
|-----|----------------------------------|
| 2021 | 310,000 iteraciones |
| 2023 | 480,000 iteraciones |
| 2024 | 600,000 iteraciones ← usamos este |

### Sistema de doble sal

El vault usa **dos sales independientes** para funciones diferentes:

```
sal  → Derivar clave de CIFRADO del vault
sal2 → Derivar clave de VERIFICACIÓN (token de desbloqueo)
```

Esta separación garantiza que comprometer la verificación no compromete el cifrado:

```javascript
// sal: para cifrar/descifrar el vault
const clave = await derivarClave(password, sal);

// sal2: para verificar la contraseña sin descifrar todo el vault
const claveVerif = await derivarClave(password, sal2);
const token = await descifrarConVersion(tokenVerificacion, claveVerif); // dispatch por versión desde v0.4.0
// Si falla → contraseña incorrecta, sin exponer el vault
```

### Ciclo de vida de la clave

```
[Master Password ingresado]
        │
        ▼
[PBKDF2 → Clave AES en memoria RAM]
        │
        ├── Vault desbloqueado → clave permanece en memoria
        │
        ├── Inactividad (X minutos) → chrome.alarms → clave eliminada
        │
        ├── Clic "Bloquear" → clave eliminada inmediatamente
        │
        └── Cierre del browser → memoria liberada automáticamente

La clave NUNCA:
├── Se escribe en chrome.storage.local / IndexedDB
├── Se serializa en JSON
├── Se transmite por red
└── Se loguea en consola
```

### Biometría en Capacitor (v0.5.0+) — patrón Zero-Knowledge

En la app nativa Capacitor, la biometría no reemplaza la contraseña maestra
— la envuelve de forma segura para desbloqueos subsecuentes:

```
Primera vez:
  Contraseña maestra → PBKDF2 → vault_key (en memoria)
  Secure Enclave (iOS) / Keystore StrongBox (Android) genera wrap_key
  AES-GCM(vault_key, wrap_key) → guardado en Keychain/Keystore
  La contraseña maestra nunca se almacena

Desbloqueos con biometría:
  Face ID / Fingerprint → autenticar con BiometricPrompt.CryptoObject
  → recuperar wrap_key del hardware → descifrar vault_key → vault abierto

Invalidación automática:
  Nueva huella registrada → wrap_key invalidada → pedir contraseña maestra
```

---

## 6. Almacenamiento y Sesiones

### Chrome Extension — chrome.storage.local

Almacena únicamente datos cifrados:

```javascript
{
  vaultConfigurado:    Boolean,     // ¿Existe un vault configurado?
  sal:                 Base64,      // Salt para derivación de clave de cifrado
  sal2:                Base64,      // Salt para derivación de clave de verificación
  tokenVerificacion:   { iv, datos }, // Token cifrado para verificar master password
  vaultCifrado:        { __version, kdf, kdfIterations, iv, datos }, // Vault completo
  sesionActiva:        Boolean,     // Estado de la sesión (no datos sensibles)
  config:              Object,      // Configuración de usuario (autolock, clipboard)
}
```

### PWA Mobile — IndexedDB

Mismo formato de datos que la extensión Chrome — solo cambia el mecanismo de persistencia:

```javascript
// Database: 'dacmos-pm', Object Store: 'vault'
// Clave: string, Valor: mismo formato que chrome.storage.local
{
  'vaultConfigurado':  Boolean,
  'sal':               Base64,
  'sal2':              Base64,
  'tokenVerificacion': { iv, datos },
  'vaultCifrado':      { __version, kdf, kdfIterations, iv, datos },
  'config':            Object,
}
```

> **Nota:** `sesionActiva` no se persiste en IndexedDB — se mantiene en memoria durante la sesión PWA.

### chrome.storage.session / sessionStorage — Datos de sesión

Almacena credenciales descifradas durante la sesión activa:

```javascript
{
  credencialesSesion: Array  // Credenciales en claro — SOLO durante sesión activa
}
```

**Propiedades de seguridad:**
- Se borra automáticamente al cerrar el browser / pestaña
- No persiste entre reinicios
- Solo accesible por la extensión / origen que lo creó
- Se limpia explícitamente al bloquear el vault

### Estrategia de limpieza de datos sensibles

```javascript
async function bloquearVault() {
  // 1. Cancelar alarma de autolock
  chrome.alarms.clear('autoLock');

  // 2. Limpiar credenciales de sesión
  await chrome.storage.session.clear(); // Extensión Chrome
  // En PWA: limpiarSesion() de session.js — borra variables de módulo en RAM.
  // No hay sessionStorage.clear() — la PWA no escribe credenciales en sessionStorage.

  // 3. Marcar sesión como inactiva
  chrome.storage.local.set({ sesionActiva: false });

  // 4. Actualizar badge
  chrome.action.setBadgeText({ text: '' });

  // 5. Notificar a todas las pestañas
  chrome.tabs.query({}, tabs =>
    tabs.forEach(tab =>
      chrome.tabs.sendMessage(tab.id, { tipo: 'VAULT_BLOQUEADO' })
    )
  );
}
```

### Schema canónico de credencial (documentado en v0.5.1)

> Añadido en v0.5.1 (hallazgo M-5 de la auditoría v0.5.0): la ausencia de un
> schema documentado fue la causa raíz de que el campo TOTP se implementara con
> dos nombres distintos entre superficies (`claveTotp` en Extension, `totp` en PWA).

Cada credencial del array `credenciales` (dentro del vault cifrado) sigue este
schema canónico:

```javascript
{
  id:         string,   // UUID v4 — inmutable tras creación
  tipo:       string,   // 'login' | 'tarjeta' | 'identidad'
  sitio:      string,   // nombre visible
  url:        string,   // para URL matching en autofill
  usuario:    string,
  password:   string,
  totp:       string,   // secreto TOTP Base32 (RFC 6238). Campo canónico. Opcional.
  notas:      string,
  creado:     string,   // ISO 8601
  modificado: string,   // ISO 8601
}
```

Los tipos `tarjeta` e `identidad` reemplazan los campos de login por sus propios
campos (`numero`/`titular`/`vencimiento`/`cvv` y `nombre`/`email`/`telefono`/…
respectivamente), gestionados en `credential-types.js`.

**Migración TOTP `claveTotp` → `totp`:** vaults creados en la Extension pre-v0.5.1
pueden tener `claveTotp`. El módulo `credential-schema.js` normaliza al cargar
(`normalizarTOTP`) con convergencia lazy: el primer unlock post-actualización
persiste el campo canónico y descarta el legacy. No requiere bump de
`BLOB_VERSION` — es migración a nivel de schema de aplicación, no del envelope
criptográfico. Ver §27.

---

### Backup cifrado: exportar e importar (regla de fusión desde IMP-1)

El backup es un JSON con el vault **ya cifrado** (`vaultCifrado`), las dos sales y el token de verificación
(`exportarVaultBackup`). Sin la contraseña maestra no se puede abrir. En Android, donde no hay sync, importar un
backup es además la forma de llevar el vault de la Extension o la PWA al teléfono.

`importarVaultBackup(backup, password)` verifica la contraseña contra el token del backup antes de tocar nada, valida
que cada credencial tenga `id`, `sitio`, `usuario` y `password` (si alguna no cumple, rechaza el backup entero sin
escribir) y sigue uno de tres casos:

| Caso | Situación | Resultado |
|---|---|---|
| 1 | Sin vault local | Instala el backup tal cual (sus sales y su token). Todas las credenciales cuentan como agregadas |
| 2 | Vault local con la misma contraseña | Fusiona por credencial con `resolverFusion` (abajo) y guarda con la clave del vault local |
| 3 | Vault local con otra contraseña | `IMPORT_PASSWORD_MISMATCH`, sin escritura parcial |

**Regla de fusión del Caso 2** (`src/crypto/fusion.js` y `web/src/crypto/fusion.js`, idénticos, sin imports):

- Un `id` que solo está en el backup se **agrega**. Uno que solo está en el dispositivo se deja como está y no cuenta.
- Un `id` en los dos lados se resuelve con `modificado` (ISO 8601, forma en "Credential Data Shape" del `CLAUDE.md`
  del repo):
  - las dos fechas son válidas y la del backup es más reciente → gana el backup (**actualizada**);
  - en cualquier otro caso → gana la del dispositivo (**conservada**): la local es más reciente, las fechas son
    iguales, o alguna falta, está mal formada o pasa de **ahora + 24 h**.
- La versión ganadora conserva su `modificado` original.
- Fecha válida: un string no vacío que `Date.parse` entiende y que no pasa de ahora + 24 h. El tope evita que un
  backup con la fecha adelantada (un reloj mal configurado o un archivo alterado) gane en todas las importaciones
  siguientes. Dentro de las 24 h, una fecha adelantada todavía puede ganar: es el margen aceptado para relojes
  desfasados.
- La importación devuelve `{ total, agregadas, actualizadas, conservadas }` y la pantalla muestra los tres conteos.

**Limitación conocida: una credencial borrada vuelve si se importa un backup anterior al borrado.** No hay registro
de borrados (tombstones): el backup no puede saber que una credencial se eliminó después de exportarlo. Es
comportamiento por diseño en esta versión, fijado por el test T4. Consecuencia práctica: si alguien borró una
credencial porque ya no debía usarse, al importar un backup viejo tiene que volver a borrarla. El registro de
borrados está en el backlog.

**La sesión se refresca tras importar (IMP-3).** La sesión en memoria y el storage son dos copias del vault, y cada
guardado escribe la lista completa que tiene la memoria. Por eso, después de importar:
- en la PWA, la sesión se recarga desde IDB antes de mostrar el resultado; si no hay clave o la recarga falla, la
  sesión se limpia y la app vuelve a la pantalla de desbloqueo;
- en la Extension, Ajustes envía `VAULT_IMPORTADO` y las pestañas del vault abiertas se bloquean (recargan y vuelven
  a leer al desbloquear).

Queda un riesgo de diseño: con dos copias, cualquier escritura que no pase por la sesión puede quedar pisada por el
siguiente guardado. Hoy el asistente de importación CSV de la PWA guarda en IDB sin actualizar la sesión, y dos
pestañas de la PWA abiertas a la vez no se enteran de lo que guarda la otra. El control de concurrencia con un
contador de revisión está en el backlog (REV-1).

**Relojes:** la regla confía en el reloj de cada dispositivo. Si se edita la misma credencial en dos equipos con
minutos de diferencia y un reloj desfasado, puede ganar la edición equivocada. Riesgo aceptado en el gate de IMP-1.

## 7. Autocompletado

El autocompletado es el componente más complejo desde el punto de vista de seguridad porque requiere comunicación entre contextos de diferente nivel de confianza.

### Arquitectura de seguridad del autocompletado

```
[Página web — contexto NO confiable]
        │
        │  (1) Detecta campo password
        │  (2) Inyecta ícono 🔐
        │  (3) Usuario hace clic
        ▼
[Content Script: autofill.js — contexto AISLADO]
        │
        │  chrome.runtime.sendMessage({ tipo: 'SOLICITAR_AUTOCOMPLETADO' })
        ▼
[Service Worker — contexto CONFIABLE]
        │
        │  Consulta chrome.storage.session
        │  Filtra por dominio
        ▼
[Credenciales filtradas → Content Script]
        │
        │  Llena campos del formulario
        ▼
[Página web recibe valores — sin acceso a la clave]
```

### Selección del campo password objetivo

En formularios con múltiples campos password (ej. "Create password" + "Confirm password"),
el autofill prioriza siempre el **primer** campo password válido del formulario:

```javascript
// Correcto — for...of con break garantiza que el primer campo gana
for (const campoPass of camposPassword) {
  if (!esFormularioLogin(form, campoPass)) continue
  camposDetectados.password = campoPass
  break  // Primer campo válido — no procesar campos siguientes
}
```

> **Decisión técnica:** El patrón `forEach` con `return` actúa como `continue`,
> no como `break`. Causa: el último campo sobreescribe al primero. Corregido en v0.3.1.

### Aislamiento de contextos

Chrome Extension Manifest V3 garantiza que el content script y la página web operan en **mundos JavaScript separados**:

- La página web no puede acceder a las variables del content script
- El content script no puede acceder a las variables de la página web (solo al DOM)
- El service worker no es accesible desde la página web

### Detección de formularios de login

El content script usa heurísticas para identificar formularios de login:

```javascript
// Criterios de detección (en orden de confiabilidad):
1. Presencia de input[type="password"] — indicador más fuerte
2. Texto del formulario contiene palabras clave: login, signin, auth...
3. Un solo campo password en el formulario (login vs registro)
4. Atributos autocomplete="username" / autocomplete="email"
```

### MutationObserver para SPAs

Las aplicaciones modernas (React, Vue, Angular) modifican el DOM dinámicamente. El content script usa `MutationObserver` para detectar nuevos campos:

```javascript
const observer = new MutationObserver((mutations) => {
  const hayNuevosCampos = mutations.some(m =>
    Array.from(m.addedNodes).some(n =>
      n.querySelector?.('input[type="password"]')
    )
  );
  if (hayNuevosCampos) setTimeout(detectarCamposLogin, 500);
});

observer.observe(document.body, { childList: true, subtree: true });
```

---

## 8. Generador de Contraseñas

### Rejection Sampling — Eliminación de sesgo estadístico

El generador usa el método de **rechazo** para evitar sesgo al mapear bytes aleatorios a caracteres:

**El problema con módulo simple:**
```javascript
// ❌ INCORRECTO — introduce sesgo estadístico
const char = alphabet[randomByte % alphabet.length];
```

**La solución con rejection sampling:**
```javascript
// ✅ CORRECTO — sin sesgo
const limite = 256 - (256 % alphabet.length);

for (const byte of randomBytes) {
  if (byte < limite) {
    result.push(alphabet[byte % alphabet.length]);
  }
  // Rechazar bytes >= limite (los que causarían sesgo)
}
```

### Cálculo de entropía

```
H = L × log₂(N)

Donde:
  H = entropía en bits
  L = longitud de la contraseña
  N = tamaño del alfabeto

Ejemplos:
  16 chars, alfabeto 90 (mayús+minús+núm+símb): H = 16 × log₂(90) ≈ 103 bits
  12 chars, solo letras (52):                   H = 12 × log₂(52)  ≈  68 bits
  8 chars, solo números (10):                   H = 8  × log₂(10)  ≈  27 bits
```

**Referencias de seguridad:**
- NIST SP 800-63B: mínimo 80 bits para contraseñas de alta seguridad
- 100+ bits: resistente a ataques de fuerza bruta con hardware especializado
- 128+ bits: resistente a ataques cuánticos (con algoritmos actuales)

### Garantía de inclusión de tipos

El generador garantiza que la contraseña incluya al menos un carácter de cada tipo activado, usando Fisher-Yates shuffle con `crypto.getRandomValues()`:

```javascript
// 1. Generar contraseña base con rejection sampling
// 2. Forzar inclusión de un carácter de cada tipo si falta
// 3. Mezclar con Fisher-Yates para que los caracteres forzados
//    no queden siempre al inicio
```

---

## 9. Decisiones Técnicas

### ¿Por qué Web Crypto API y no librerías como CryptoJS?

| Criterio | Web Crypto API | CryptoJS / Forge |
|---------|---------------|-----------------|
| Implementación | Nativa del browser (C++) | JavaScript puro |
| Auditoría | Google, Mozilla, Apple | Comunidad open source |
| Rendimiento | Hardware-accelerated | Software |
| Dependencias | Ninguna | npm packages |
| Superficie de ataque | Mínima | Dependencias transitivas |
| Supply chain risk | Ninguno | Alto (compromiso npm) |

> Un ataque de supply chain en una librería de crypto podría comprometer TODOS los vaults de todos los usuarios. Web Crypto API elimina este riesgo completamente. En mobile, `crypto.subtle` está disponible en WKWebView (iOS) y Chromium WebView (Android) — no se necesita ninguna librería nativa adicional.

### ¿Por qué PWA → Capacitor y no React Native?

Ver `docs/decisions/ADR-001-stack-mobile.md` para el análisis completo. Resumen:

| Criterio | React Native + Expo | PWA → Capacitor |
|---------|--------------------|--------------------|
| PBKDF2 600k nativo | ❌ expo-crypto no lo soporta | ✅ crypto.subtle nativo |
| Reutilización engine.js | 30–50% | 85–95% |
| Biometría segura | ⚠️ bypass via Frida (#14456) | ✅ módulo nativo propio |
| Compatibilidad vault | Parcial | Bit-exacta |
| Costo año 1 | $134–367 | $10–15 |

### ¿Por qué Manifest V3 y no V2?

Manifest V3 ofrece ventajas de seguridad significativas:
- **Service Workers efímeros** — el estado sensible en memoria se limpia automáticamente
- **Sin eval()** — imposible inyectar código malicioso en runtime
- **CSP estricta** — `script-src 'self'` previene carga de scripts externos
- **Declarative Net Request** — mejor control de red

### ¿Por qué chrome.storage.session y no variables globales?

Las variables globales en el service worker se pierden cuando el service worker se "duerme" (cada 30 segundos de inactividad en MV3). `chrome.storage.session` persiste durante toda la sesión del browser, sobreviviendo los ciclos de sleep/wake del service worker.

### ¿Por qué chrome.alarms y no setTimeout para autolock?

```javascript
// ❌ setTimeout — no funciona en Service Workers MV3
setTimeout(() => bloquear(), 5 * 60 * 1000);
// El service worker se duerme a los 30 segundos
// El setTimeout se cancela silenciosamente

// ✅ chrome.alarms — persiste aunque el service worker esté dormido
chrome.alarms.create('autoLock', { delayInMinutes: 5 });
chrome.alarms.onAlarm.addListener(alarm => {
  if (alarm.name === 'autoLock') bloquear();
});
```

### ¿Por qué dos sales y no una?

Con una sola sal, verificar la contraseña requeriría intentar descifrar el vault completo, exponiendo los datos en caso de timing attack. Con dos sales independientes:

1. `sal` → clave de cifrado del vault (datos reales)
2. `sal2` → clave de verificación (token conocido)

La verificación falla rápido con contraseña incorrecta sin exponer el vault.

---

## 10. Superficie de Ataque y Mitigaciones

### Vectores de ataque considerados

| Vector | Riesgo | Mitigación |
|--------|--------|-----------|
| Robo de chrome.storage.local / IndexedDB | Alto | Todos los datos están cifrados con AES-256-GCM |
| Fuerza bruta en master password | Alto | PBKDF2-SHA256 × 600,000 iteraciones |
| Inyección XSS en vault UI | Medio | `escapeHtml()` centralizada en `web/src/utils/escape.js` e importada en todas las vistas PWA con innerHTML sobre datos de usuario (vault, credential-form, generator, health) |
| Content script malicioso | Medio | Aislamiento de contextos MV3 |
| Supply chain (librerías) | Alto | Sin dependencias de crypto de terceros |
| Biometría bypasseable en mobile | Alto | BiometricPrompt.CryptoObject obligatorio (v0.5.0+) |
| Eviction de datos iOS Safari | Medio | navigator.storage.persist() + sync BYOC como red de seguridad |
| Prompt injection | Bajo | No hay procesamiento de texto no confiable |
| Timing attack en verificación | Bajo | Verificación por descifrado (AES-GCM falla uniformemente) |
| Exposición en portapapeles | Medio | Limpieza automática configurable (default: 30 segundos) |
| Session hijacking (Extensión) | Bajo | chrome.storage.session accesible solo por la extensión — aislamiento MV3 |
| Tokens OAuth en sessionStorage (PWA) | Bajo | MSAL almacena tokens de Microsoft en sessionStorage — aislado por origen, no cifrado por el API; el cifrado es del perfil del browser en disco. Tokens de Google viven en memoria pura (nunca en storage). |
| refresh_token OneDrive en `chrome.storage.local` (Extension) | Bajo | El adapter OneDrive de la Extension persiste un `refreshToken` de larga vida en `chrome.storage.local` (sin cifrar), que sobrevive al reinicio del browser. Mitigación: `chrome.storage.local` está aislado por extensión (MV3); extraerlo requiere acceso al perfil del SO. Contraste: el adapter Google mantiene el token solo en memoria. Documentado en v0.5.1 (hallazgo B-1). Evaluación de Capacitor Keychain diferida a v0.6.0. |
| XSS en PWA | Medio | La PWA no tiene el aislamiento MV3 de múltiples contextos. Un XSS exitoso en `dpm.dacmosgroup.co` podría acceder a las variables de `session.js`. Mitigaciones: CSP sin `unsafe-inline`/`unsafe-eval` (desde v0.4.1), `escapeHtml()` centralizada en módulo compartido aplicada en todas las vistas, sin `eval()`. Permiso `activeTab` eliminado del manifest (v0.4.2, superficie reducida). |
| Cambio de master password concurrente | Bajo | Flag `_cambioEnProgreso` (módulo) en ambos engines previene re-entrada en `cambiarMasterPassword()`; liberado en `finally` para evitar bloqueo permanente. |
| Service Worker comprometido (PWA) | Medio | Un SW interceptor puede servir assets modificados a todos los clientes de ese origen. Mitigaciones: HTTPS obligatorio en Cloudflare Pages, SW servido desde el mismo origen (`'self'`), `worker-src` restringida en CSP, Workbox fijado a versión exacta (`7.0.0`). |

### Limitaciones conocidas

1. **Sin protección contra keyloggers** — si el dispositivo está comprometido a nivel de SO, la master password puede capturarse al ingresarse
2. **Sin protección contra extensiones maliciosas** — otras extensiones con permisos elevados podrían leer `chrome.storage.local`
3. **Dependencia del modelo de seguridad de Chrome** — vulnerabilidades en Chrome podrían afectar el aislamiento de contextos
4. **Sin 2FA para el vault** — no existe un segundo factor para desbloquear el vault en sí (el vault gestiona 2FA/TOTP de terceros)
5. **iOS Safari eviction** — datos locales pueden borrarse tras 7 días sin uso si el usuario no activa persistencia ni sync (mitigado en v0.4.0)
6. **Autofill no disponible en PWA iOS** — limitación estructural de Apple; se resuelve con autofill nativo en v0.6.0
7. **`sesionActiva` persistido puede no reflejar el estado real (extensión)** — `chrome.storage.local` puede conservar `sesionActiva: true` entre reinicios del browser, haciendo que la extensión aparezca desbloqueada sin haber verificado la master password en esa sesión. Sin impacto en seguridad — la clave AES en `chrome.storage.session` sí se limpia al reiniciar el browser. Comportamiento cosmético confuso para el usuario.
8. **Zona de Peligro ausente en PWA** — no existe UI de reset para usuarios bloqueados permanentemente (contraseña maestra olvidada). El workaround es borrar manualmente IndexedDB desde DevTools del browser. Eleva la prioridad de DT-3.

### Deudas técnicas identificadas — auditoría v0.4.0

| Deuda | Descripción | Impacto | Resolución |
|-------|-------------|---------|------------|
| `ultimaModificacion()` sin invalidación de fileId | `GoogleDriveAdapter.ultimaModificacion()` no invalida el fileId cacheado cuando Drive retorna 404 → el sync queda atascado en `DRIVE_404` si el archivo remoto se borra externamente (BUG-SYNC-404). | Medio — sync atascado, workaround: desconectar/reconectar | **PWA:** ✅ Resuelto en BUG-1 (commit `071391d`). **Extension:** ✅ Resuelto en v0.5.1 (F5.1-C) — el fix solo existía en el fork PWA; corregido el drift invertido. Ver §27. |
| Precache revision fields manuales | Los campos `revision` del precache en `web/service-worker.js` deben incrementarse manualmente por archivo al hacer deploy. Sin Workbox Inject Manifest no hay automatización. | Operacional — usuarios pueden usar assets desactualizados hasta que la cache expire (30 días TTL) | ✅ Resuelto en BUG-2 — `SW_DEPLOY_ID` inyectado por CI |
| Import desde setup (Caso 1 — vault vacío) | `importarVaultBackup()` maneja correctamente el Caso 1 (sin vault previo) pero no hay ruta UI que lo dispare — Settings requiere sesión activa. El código es correcto; falta la UX de "Restaurar backup" en la pantalla de setup inicial. | UX — el import solo funciona si el usuario ya tiene un vault configurado. **Prioridad elevada:** la ausencia de Zona de Peligro en la PWA deja sin ruta de escape a usuarios con contraseña olvidada. | v0.5.0 — pantalla de setup con opción de restauración |

### Bugs conocidos — pendientes de diagnóstico

| Bug | Síntoma | Causa probable | Impacto | Estado |
|-----|---------|----------------|---------|--------|
| BUG-3 | Sync Chrome Extension ↔ PWA devuelve `SYNC_MASTER_PASSWORD_MISMATCH` aunque la master password sea idéntica | Dos causas confirmadas: (1) AAD en AES-GCM — engine v0.3.1 no implementa `descifrarConVersion()`, el auth tag falla con blobs v1. (2) Sales incompatibles — los sync managers subían solo `vaultCifrado` sin sal/sal2/token; el destinatario no puede derivar la clave correcta. | Alto — el objetivo principal de v0.4.0 (multi-dispositivo Extension↔PWA) no funciona en el escenario más común | ✅ Resuelto en v0.4.2 — rama `fix/auditoria-remediaciones` (commit `b3edba4`) |

### Nota operativa de desarrollo

> **Nunca realizar pruebas de desarrollo con la extensión productiva activa en el
> mismo perfil de Chrome.** Las pruebas desde `localhost` comparten el mismo
> `chrome.storage.local` con la extensión instalada desde Chrome Web Store. Un
> ciclo de prueba puede sobrescribir el `vaultCifrado` real con datos de prueba —
> pérdida irreversible sin backup previo.
>
> **Solución:** usar un perfil de Chrome dedicado para desarrollo, o deshabilitar
> la extensión CWS durante las pruebas en `localhost`.

---

## 11. Roadmap Técnico

```
v0.1.1 ✅  MVP — Chrome Extension Zero-Knowledge
v0.2.0 ✅  Paridad competitiva (F1.1-F1.6)
v0.3.0 ✅  Sync BYOC — Google Drive + OneDrive
v0.3.1 ✅  UX Polish — navegación, legibilidad, fixes autofill
v0.4.0 ✅  PWA — vault en mobile via navegador, APK Android via TWA
v0.4.1 ✅  Remediación auditoría de seguridad — 5 hallazgos corregidos (A-1, M-1..4, B-1..2)
v0.4.2 ✅  Remediación auditoría Fases 1+2 (C1-C4, A2-A5) + CSV import/export en PWA + BUG-3 sync salts
v0.5.0 ✅  Auto-lock PWA + i18n ES/EN/PT-BR (Extension + PWA)
v0.5.1 ✅  Saneamiento pre-v0.6.0 (TOTP canónico, BUG-SYNC-404, CSV injection, i18n wizard)
v0.6.0 ✅  Capacitor Android — DpmKeyPlugin biometría + Play Store (iOS → v0.6.1)
v0.7.0 ⏳  Autofill nativo — iOS Credential Provider + Android Autofill Service
v0.8.0 ⏳  Monetización — lifetime $29 + Stripe (cuando haya tracción medible)
v0.9.0 ⏳  Argon2id opcional + preparación auditoría
v1.0.0 ⏳  Auditoría Cure53 + App Store + Play Store público
```

### Fase 4 — PWA Mobile (v0.4.0)

La expansión mobile reutiliza el código JavaScript existente sin modificar la lógica de cifrado:

- `engine.js` y `totp.js` — **intactos, sin cambios**
- `crypto.subtle` en WKWebView / Chromium WebView — misma API que Chrome desktop
- `IndexedDB` reemplaza `chrome.storage.local` — mismo formato de datos
- OAuth PKCE con Google Identity Services JS y MSAL.js v3 — reemplaza `chrome.identity`
- Workbox Service Worker — cache-first offline, compatible con todos los browsers mobile

### Fase 5 — Capacitor (v0.6.0)

La misma PWA de v0.4.0 ejecuta dentro de un shell Capacitor v8 nativo:

- WKWebView (iOS) / Chromium WebView (Android) — `crypto.subtle` intacta
- `DpmKeyPlugin` propio (Kotlin/Swift) — `BiometricPrompt.CryptoObject` / Secure Enclave
  (`@aparajita/capacitor-secure-storage` descartado — ver DA-2 en §29)
- Android-first: Play Store v0.6.0 · App Store cuando haya macOS + Apple Developer $99
- Scope iOS diferido a v0.6.1

---

## 12. Sincronización BYOC

La v0.3.0 introduce sincronización multi-dispositivo con arquitectura **BYOC (Bring Your Own Cloud)**. El usuario elige dónde vive su vault cifrado. El proveedor cloud nunca recibe la clave — solo almacena bytes opacos AES-256-GCM. Zero-Knowledge se mantiene intacto.

### StorageAdapter — Interfaz base

Todos los adaptadores implementan la misma interfaz definida en `src/sync/storage-adapter.js`:

```javascript
export class StorageAdapter {
  async guardar(vaultCifrado)    { throw new Error('No implementado') }
  async cargar()                 { throw new Error('No implementado') }
  async ultimaModificacion()     { throw new Error('No implementado') }
  async verificarConexion()      { throw new Error('No implementado') }
  nombreProveedor()              { throw new Error('No implementado') }
}
```

### GoogleDriveAdapter

- Autenticación OAuth via `chrome.identity` (Extension) / Google Identity Services JS (PWA)
- Almacena el vault en la carpeta privada de la app — no visible en la UI de Drive
- El archivo es un blob JSON completamente opaco para Google
- Usa la REST API de Google Drive v3
- Scope mínimo: `drive.appdata`

### OneDriveAdapter

- Autenticación OAuth via `chrome.identity` (Extension) / MSAL.js v3 (PWA)
- Almacena el vault en `/me/drive/special/approot` via Microsoft Graph API
- Mismo blob opaco que Google Drive — Microsoft nunca ve los datos en claro
- Scope mínimo: `Files.ReadWrite.AppFolder`

### Resolución de conflictos — v0.3.x y v0.4.0: Last Write Wins (LWW)

Estrategia **LWW por timestamp** sobre un único blob de vault. Guardia anti-loop `_syncTs` para evitar sincronizaciones en cascada entre dispositivos.

> **Limitación conocida del modelo LWW de blob único:** si dos dispositivos editan offline simultáneamente, el último en subir sobreescribe al otro. Este comportamiento es aceptable donde el uso multi-dispositivo simultáneo offline es raro. El modelo per-item que lo resolvería está **esbozado pero no implementado** (ver §15) — el sync vigente sigue siendo este LWW de blob único.

### Seguridad Zero-Knowledge mantenida

| Principio | Implementación en v0.3.0+ |
|-----------|--------------------------|
| El proveedor nunca ve la clave | La clave AES permanece en memoria RAM local — nunca se sube |
| El vault viaja cifrado | Blob `{ __version, kdf, iv, datos }` — AES-256-GCM opaco |
| OAuth scope mínimo | `drive.appdata` (Google) / `Files.ReadWrite.AppFolder` (Microsoft) |
| Token OAuth protegido | Extensión: `chrome.storage.local` (cifrado de perfil Chrome). PWA: tokens de Google en memoria de módulo JS (nunca en storage); tokens de Microsoft en `sessionStorage` via MSAL — aislado por origen, **no cifrado a nivel de API** (el cifrado es del perfil del browser en disco, no de la Web Storage API). Ambos se borran al cerrar browser/pestaña. |
| Sin servidor de DacmosGroup | Todo en la cuenta del usuario — zero infraestructura propia |

---

## 13. Formato Canónico Versionado del Blob

A partir de v0.4.0, el blob del vault incluye metadatos de versión que permiten al motor detectar el KDF y los parámetros utilizados. Esto habilita la migración no destructiva a algoritmos futuros (ej. Argon2id en v0.7.0) sin romper la compatibilidad con vaults creados en versiones anteriores.

### Formato histórico (v0.1.1 — v0.3.1)

```json
{
  "iv":    "<base64 — 12 bytes>",
  "datos": "<base64 — ciphertext + auth tag>"
}
```

Sin metadatos de versión. Se asume implícitamente PBKDF2-SHA256 × 600,000.

### Formato v1 (desde v0.4.0)

```json
{
  "__version":    1,
  "kdf":          "PBKDF2-SHA256",
  "kdfIterations": 600000,
  "iv":           "<base64 — 12 bytes>",
  "datos":        "<base64 — ciphertext + auth tag>"
}
```

### Tabla de versiones

| `__version` | KDF | Parámetros | Desde versión |
|-------------|-----|------------|---------------|
| 0 (ausente) | PBKDF2-SHA256 | 600,000 iter. | v0.1.1 — backward compat |
| 1 | PBKDF2-SHA256 | 600,000 iter. | v0.4.0 |
| 2 *(reservado)* | Argon2id | m=46MB, t=3, p=2 | v0.7.0 |

### Lógica de detección en el motor

```javascript
// Detecta la versión del blob y enruta al descifrado correcto
function detectarVersionBlob(blob) {
  if (!blob.__version) return 0; // backward compat — tratar como v1
  return blob.__version;
}

async function descifrarVault(blob, clave) {
  const version = detectarVersionBlob(blob);

  switch (version) {
    case 0:
    case 1:
      // Path actual — PBKDF2-SHA256 × 600,000
      return await descifrar(blob, clave);

    case 2:
      // Argon2id — implementado en v0.7.0
      throw new Error('Formato de vault v2 requiere actualización de la app');

    default:
      throw new Error(`Versión de vault desconocida: ${version}. Actualiza la app.`);
  }
}
```

### AAD (Additional Authenticated Data)

Para `__version` ≥ 1, los campos de metadatos `{ __version, kdf, kdfIterations }` se incluyen como **AAD en AES-GCM**. Esto significa que cualquier modificación de los metadatos invalida el auth tag y hace el blob indescifrable — previniendo ataques de downgrade donde un atacante podría manipular el número de iteraciones para facilitar el brute force.

```javascript
// Serializar el header como AAD — template literal canónico (orden de campos fijo)
// NO usar JSON.stringify({...}): el orden de keys depende del motor JS y rompe vaults
// existentes si se refactoriza el objeto. Ver Sección 14 para la decisión completa.
const aad = new TextEncoder().encode(
  `{"__version":${blob.__version},"kdf":${JSON.stringify(blob.kdf)},"kdfIterations":${blob.kdfIterations}}`
);

const datosCifrados = await crypto.subtle.encrypt(
  { name: 'AES-GCM', iv: iv, additionalData: aad },
  clave,
  datos
);
```

### Compatibilidad cruzada

| Cliente | Lee v0 (sin `__version`) | Lee v1 | Lee v2 |
|---------|--------------------------|--------|--------|
| Chrome Extension v0.3.1 y anteriores | ✅ | ❌ (no entiende el campo) | ❌ |
| Chrome Extension v0.4.0+ | ✅ | ✅ | ❌ (error con mensaje claro) |
| PWA v0.4.0+ | ✅ | ✅ | ❌ (error con mensaje claro) |
| App Capacitor v0.5.0+ | ✅ | ✅ | ❌ (error con mensaje claro) |
| App v0.7.0+ | ✅ | ✅ | ✅ |

> **Nota:** La Chrome Extension actualiza su `engine.js` en v0.4.0 para leer el campo `__version` y mantener compatibilidad bidireccional con la PWA. Los blobs sin `__version` (vaults v0.3.1 y anteriores) siempre se tratan como v1.

---

## 14. Decisiones de Implementación — F4.7

Esta sección captura las decisiones de diseño tomadas
durante la implementación de F4.7 (versionado del blob).
Está orientada a futuros contribuidores y auditores que
modifiquen engine.js.

### Arquitectura en capas — L1 / L2 / L3

El motor de cifrado se organiza en tres capas:

| Capa | Contenido | Regla |
|------|-----------|-------|
| L1 — Primitivos | `cifrar()`, `descifrar()` | Nunca se modifican. Sin conocimiento de versiones. |
| L2 — Versionado | `cifrarConVersion()`, `descifrarConVersion()`, `serializarAAD()`, `detectarVersionBlob()` | Toda la lógica de versiones vive aquí. |
| L3 — API pública | `guardarVaultCifrado()`, `cargarVaultDescifrado()`, `configurarVault()`, etc. | Llaman a L2, nunca a L1 directamente. |

**Regla de oro:** ninguna función de L3 debe llamar a
`cifrar()` o `descifrar()` directamente. Todo acceso
pasa por L2. Violar esto rompe la protección AAD en
blobs v1.

### Contrato de serialización del AAD — decisión crítica

El AAD usa un **template literal explícito**, no
`JSON.stringify` de un objeto:

```javascript
// ✅ CORRECTO — orden estructural, no dependiente del objeto
`{"__version":${version},"kdf":${JSON.stringify(kdf)},"kdfIterations":${kdfIterations}}`

// ❌ PELIGROSO — el orden de keys depende del orden
//    del literal de objeto; refactoring silencioso lo rompe
JSON.stringify({ __version: version, kdf, kdfIterations })
```

El AAD canónico para v1 produce siempre:

```
{"__version":1,"kdf":"PBKDF2-SHA256","kdfIterations":600000}
```

**Este string debe ser bit-a-bit idéntico** entre
`cifrarConVersion()` y `descifrarConVersion()`, en todos
los clientes (Chrome Extension, PWA, Capacitor), en todas
las versiones futuras. Cualquier diferencia — incluso un
espacio — hace que todos los vaults v1 existentes sean
indescifrados.

### tokenVerificacion — Opción A (versionar el token)

El `tokenVerificacion` (sistema double-salt) también usa
`cifrarConVersion()`, no el primitivo `cifrar()`.

**Razón:** consistencia arquitectural y preparación para
v0.7.0. Si en v0.7.0 el KDF de verificación migra a
Argon2id, el campo `__version` del token será la señal
para saber qué derivación se usó. Sin esa señal, hay que
asumir — y asumir en crypto es un antipatrón.

**Consecuencia conocida y aceptada:** backups generados
en v0.4.0+ no son importables en Chrome Extension v0.3.1.
Este comportamiento está documentado en la tabla de
compatibilidad de la Sección 13.

### Riesgos identificados durante F4.7

| # | Riesgo | Severidad | Mitigación aplicada |
|---|--------|-----------|---------------------|
| R1 | Key order en AAD | Crítico | Template literal explícito en `serializarAAD()` |
| R2 | Call sites de `descifrar()` en L3 no migrados | Alto | Todos los call sites auditados y migrados a L2 |
| R3 | `VAULT_VERSION_INCOMPATIBLE` no capturado en UI | Medio | Capturado en `desbloquearVault` e `importarVaultBackup` (×3) |
| R4 | Blob v1 enviado a Extension v0.3.1 | Medio | Documentado — error controlado, no corrupción |
| R5 | `importarVaultBackup()` tiene 3 call sites | Medio | Auditados: CS1 (token), CS2 (vault backup), CS3 (vault merge) |
| R6 | Argon2id (v0.7.0) necesitará campos adicionales en AAD | Bajo | Aceptable para v1; el AAD se extiende en v2 |

### Patrón de captura de versión incompatible

Todos los callers de `descifrarConVersion()` deben
capturar este error específico para mostrar un mensaje
orientado al usuario:

```javascript
} catch (error) {
  if (error.message.startsWith('VAULT_VERSION_INCOMPATIBLE')) {
    // Mostrar en UI: "Tu vault fue creado con una versión
    // más nueva de la app. Actualiza Dacmos PM para continuar."
  }
  throw error; // re-throw para otros errores
}
```

---

## 15. Arquitectura Sync Per-Item

> ⚠️ **Diseño de referencia — NO implementado (verificado sep-2026).** El sync
> vigente sigue siendo blob monolítico Last Write Wins (§12): `sync-manager.js`
> sube el `vaultCifrado` completo, enriquecido solo con `{ sal, sal2,
> tokenVerificacion }` (§19 BUG-1). No existe en el código `manifest.encrypted`,
> ni archivos `.enc` por item, ni Lamport clock, ni tombstones. El `deviceId` +
> `lamportClock` per-item que describe esta sección tampoco existe: la única
> identidad de dispositivo real del proyecto es `web/src/storage/device-id.js`
> (ver §30, H-5). Esta sección queda como candidato de backlog si en algún
> momento se decide construir el modelo per-item; no se borra, se marca su
> estado real.

*(Diseño esbozado durante v0.5.0. La implementación nunca ocurrió — v0.5.0 cerró
con blob monolítico + LWW.)*

El modelo de sync de blob único (v0.3.x — v0.4.0) usa Last Write Wins sobre un solo archivo en Drive/OneDrive. Este modelo garantiza pérdida silenciosa de credenciales si dos dispositivos editan offline simultáneamente y luego sincronizan — un escenario inaceptable para un password manager.

El modelo **per-item** descrito abajo eliminaría este problema.

### Estructura de archivos en el proveedor cloud

```
/Apps/Dacmos/                         ← carpeta privada drive.appdata
  manifest.encrypted                  ← índice cifrado del vault (lista de UUIDs)
  items/
    <item-uuid-1>.enc                 ← una credencial cifrada
    <item-uuid-2>.enc
    <item-uuid-3>.enc
    ...
  tombstones/
    <item-uuid-deleted>.tomb          ← marca de eliminación (TTL: 90 días)
```

Cada archivo `.enc` es un blob AES-256-GCM autónomo con el mismo formato `__version` de la Sección 13. El manifest cifrado contiene el índice de UUIDs y sus timestamps de modificación.

### Lamport Clock por dispositivo

Cada dispositivo mantiene un contador lógico (Lamport clock) que se incrementa en cada operación de escritura:

```javascript
// Estructura de un item cifrado (contenido del .enc, antes de cifrar)
{
  uuid:         "<uuid-v4>",
  deviceId:     "<id único del dispositivo>",
  lamportClock: 42,           // incrementa en cada modificación
  updatedAt:    1716134400,   // timestamp Unix para LWW de desempate
  payload:      { /* credencial */ }
}
```

### Resolución de conflictos — LWW por campo con Lamport

Cuando dos dispositivos modifican el mismo item offline:

```
Dispositivo A (offline): lamportClock=5, updatedAt=T1
Dispositivo B (offline): lamportClock=3, updatedAt=T2, T2 > T1

Al sincronizar:
  └── Gana A (mayor lamportClock) para campos que A modificó
  └── Gana B (mayor updatedAt) para campos que B modificó con clock igual
  └── Tiebreaker final: deviceId lexicográfico (determinista)
```

### Conditional writes — prevenir race conditions

```javascript
// Google Drive — If-Match con etag
await fetch(uploadUrl, {
  method: 'PATCH',
  headers: {
    'If-Match': etag,  // falla si alguien modificó el archivo antes
    'Content-Type': 'application/json'
  },
  body: itemCifrado
});

// Si recibe 412 Precondition Failed → descargar versión remota → resolver conflicto → reintentar
```

### Tombstones — deletes sin pérdida de datos

Cuando el usuario elimina una credencial, no se borra el archivo — se crea un tombstone:

```javascript
// tombstones/<uuid>.tomb — contenido (no cifrado, solo metadatos)
{
  uuid:      "<uuid>",
  deletedAt: 1716134400,
  deviceId:  "<id del dispositivo que borró>"
}
```

Los tombstones tienen TTL de **90 días**. Después de 90 días sin conflicto, el tombstone y el item `.enc` se eliminan definitivamente. Esto garantiza que un dispositivo offline por hasta 90 días puede sincronizar sus deletes correctamente al volver a conectarse.

### Migración desde blob único (v0.4.0 → v0.5.0)

El primer sync en v0.5.0 detecta si el proveedor cloud tiene el blob monolítico de v0.4.0 y lo migra automáticamente:

```javascript
async function migrarDesdeBlob(blobMonolitico, clave) {
  // 1. Descifrar el blob completo
  const vault = await descifrarVault(blobMonolitico, clave);

  // 2. Crear un archivo .enc por credencial
  for (const credencial of vault.credenciales) {
    const uuid = credencial.uuid ?? generarUUID();
    const itemCifrado = await cifrarItem({ uuid, payload: credencial }, clave);
    await drive.subir(`items/${uuid}.enc`, itemCifrado);
  }

  // 3. Crear manifest cifrado con el índice
  await drive.subir('manifest.encrypted', await cifrarManifest(vault, clave));

  // 4. Eliminar el blob monolítico (después de confirmar que todos los items subieron)
  await drive.eliminar('vault.encrypted');
}
```

### Seguridad Zero-Knowledge — intacta

El modelo per-item no cambia la garantía Zero-Knowledge:
- Cada archivo `.enc` es un blob AES-256-GCM opaco — el proveedor no puede leerlo
- El manifest está también cifrado — el proveedor no puede ver la lista de credenciales
- La clave AES nunca sale del dispositivo
- Los tombstones no cifrados contienen solo UUIDs — sin información personal

---

## 16. Decisiones de Implementación — F4.3

Esta sección captura las decisiones de diseño tomadas durante la
implementación de F4.3 (OAuth PKCE sin chrome.identity para la PWA).
Está orientada a futuros contribuidores y auditores que modifiquen
los módulos de autenticación o los adaptadores de sync de la PWA.

### Google Drive — GIS Token Client (no Authorization Code PKCE)

La extensión Chrome usa `chrome.identity.getAuthToken()` para obtener
un `access_token` de Google. La PWA usa **Google Identity Services JS
(GIS) Token Client** — la API oficial de Google para SPAs y PWAs.

| Característica | Extensión Chrome | PWA |
|---|---|---|
| Mecanismo | `chrome.identity.getAuthToken` | GIS Token Client |
| Flujo OAuth | Implícito gestionado por Chrome | Token Model (GIS interno) |
| PKCE | No aplica (Chrome Extension) | No aplica (GIS lo abstrae) |
| Refresh | Chrome renueva automáticamente | `prompt: ''` → GIS silencioso |

> **Por qué GIS y no Authorization Code + PKCE manual para Google:**
> GIS Token Client es el flujo oficial de Google para obtener `access_token`
> en apps de página única. Authorization Code + PKCE es correcto para
> backends; GIS lo gestiona internamente con seguridad equivalente y
> una API más simple. El scope `drive.appdata` funciona con GIS.

### Ciclo de vida del access_token de Google

```
_accessToken = null  ← al cargar el módulo
        │
        ▼ conectar() / obtenerToken() con prompt='consent' o ''
[GIS callback] → _accessToken = response.access_token
                  _expiraEn = Date.now() + (expires_in - 60) * 1000
        │
        ├── obtenerToken() → token vigente → retorna _accessToken (sin red)
        │
        ├── obtenerToken() → token expirado → GIS silent (prompt='')
        │     Si sesión Google activa → nuevo token sin popup
        │     Si no hay sesión → popup de login
        │
        ├── 401 del servidor → invalidarToken() → obtenerToken()
        │     (fuerza nuevo token aunque _expiraEn no haya llegado)
        │
        └── desconectar() → _accessToken = null → revoke best-effort en Google

NUNCA: localStorage / sessionStorage / IndexedDB
```

### Microsoft OneDrive — MSAL.js v3 con PKCE S256

| Característica | Extensión Chrome | PWA |
|---|---|---|
| Mecanismo | `chrome.identity.launchWebAuthFlow` + PKCE manual | MSAL.js v3 PublicClientApplication |
| PKCE | Implementado manualmente (Web Crypto SHA-256) | Implementado por MSAL internamente |
| Refresh token | Almacenado en `chrome.storage.local` | Almacenado en `sessionStorage` (MSAL) |
| Silent renewal | `_refrescarToken()` propio | `acquireTokenSilent()` (MSAL) |
| Re-auth forzada | `launchWebAuthFlow` interactivo | `acquireTokenPopup()` |

#### Lógica de obtención de token (MSAL)

```javascript
// 1. Intento silencioso — usa refresh_token en sessionStorage
const resultado = await msalInstance.acquireTokenSilent({ account, scopes })

// 2. Si falla (refresh_token expirado o revocado):
//    InteractionRequiredAuthError → popup de Microsoft
const resultado = await msalInstance.acquireTokenPopup({ account, scopes })
```

### Decisión: sessionStorage para MSAL (no localStorage)

`cacheLocation: 'sessionStorage'` garantiza que los tokens de Microsoft
se borran al cerrar la pestaña. Alternativa rechazada: `'localStorage'`
persistiría los tokens indefinidamente entre sesiones — inconsistente con
el principio de sesión volátil (equivalente a `chrome.storage.session`).

### Decisión: bundle ESM local de MSAL (no CDN)

`@azure/msal-browser@3.30.0` no incluye un bundle ESM autocontenido.
El archivo `dist/index.mjs` re-exporta desde 336 archivos subdivididos en
subdirectorios — no puede servirse directamente en la PWA sin bundler.

**Solución:** esbuild genera un único archivo ESM autocontenido en 71ms:

```
npx esbuild dist/index.mjs --bundle --format=esm --platform=browser \
  --minify --outfile=msal-browser.esm.min.js
```

**Resultado:** `web/libs/msal-browser.esm.min.js` — 311KB, sin dependencias externas.

**Ventajas sobre CDN:**
- Funciona offline (Service Worker lo cachea como asset estático)
- Sin dominio adicional en `script-src` de la CSP
- Versión fija y controlada (registrada en `web/libs/versions.json`)
- Sin dependencia de disponibilidad de CDN en runtime

**Versión fija:** `web/libs/versions.json` registra la versión exacta bundleada.
Al actualizar MSAL, hay que re-ejecutar el bundle y actualizar `versions.json`.

### Decisión: import directo del módulo auth en los adaptadores de sync

Los adaptadores PWA (`google-drive-adapter.js`, `onedrive-adapter.js`) obtienen
el token via **import directo** de los módulos auth:

```javascript
import { obtenerToken } from '../auth/google-auth.js'    // GoogleDriveAdapter
import { obtenerToken as obtenerTokenMicrosoft } from '../auth/microsoft-auth.js'  // OneDriveAdapter
```

**Alternativa rechazada: pasar el token como parámetro** (`guardar(vaultCifrado, token)`).
Esto hubiera roto la interfaz `StorageAdapter` — `guardar()` tiene firma fija y el
`sync-manager.js` de la extensión Chrome la llama sin token. El import directo
mantiene la firma pública idéntica al original sin tocar el código compartido.

### Decisión: forks independientes (no modificar src/sync/)

Los adaptadores de la PWA viven en `web/src/sync/` y **no modifican** los archivos
en `src/sync/`. Razones:

1. Los originales en `src/sync/` usan `chrome.*` APIs que no existen en PWA
2. Un único archivo con branching (`if (chrome.identity)`) introduciría
   complejidad y riesgo en el adaptador de la extensión Chrome
3. Los forks son pequeños (~100 líneas) — el mantenimiento paralelo es manejable
4. El patrón es consistente con `web/src/crypto/engine.js` (fork de F4.2)

`web/src/sync/storage-adapter.js` es un fork literal (21 líneas) de la clase base
abstracta. Es necesario porque la PWA se sirve desde `web/` y el browser retornaría
404 para rutas que salgan de ese directorio (`../../src/sync/storage-adapter.js`).

### CSP — cambios en F4.3

| Directiva | Adición | Justificación |
|---|---|---|
| `script-src` | `https://accounts.google.com` | Cliente de Google; desde NET-2 lo inyecta `google-auth.js` al usar el sync (§34) |
| `connect-src` | `https://oauth2.googleapis.com` | `google.accounts.oauth2.revoke()` hace POST aquí |
| `connect-src` | `https://login.microsoftonline.com` | MSAL fetch al token endpoint de Microsoft |

Sin cambios en `script-src` por MSAL: el bundle se sirve desde `/libs/` (origen propio).
Sin `frame-src`: los popups OAuth son ventanas del browser, no iframes.

### Riesgos identificados en F4.3

| # | Riesgo | Severidad | Mitigación |
|---|--------|-----------|------------|
| R1 | GIS no cargado cuando se llama `obtenerToken()` | Medio | `_cargarGis()` descarga GIS bajo demanda, **con timeout de 10 segundos** — rechaza con `GOOGLE_GIS_TIMEOUT` si no carga y permite reintentar (v0.4.1; NET-2, §34) |
| R2 | Popup bloqueado por el browser | Medio | `conectar()` y `obtenerToken()` se llaman solo desde event handlers de usuario; errores `popup_blocked_by_browser` y `MICROSOFT_POPUP_BLOQUEADO` muestran mensaje accionable (fix v0.4.1) |
| R3 | `CLIENT_ID` de Google como placeholder en código | Alto | `docs/f4.3-oauth-setup.md` documenta el paso de reemplazo; el placeholder es obvio |
| R4 | Token de Google revocado externamente antes de `_expiraEn` | Bajo | 401 del servidor → `invalidarToken()` → `obtenerToken()` obtiene token fresco |
| R5 | MSAL `clearCache()` no disponible en v3 futura | Bajo | Documentado; alternativa: `msalInstance.getTokenCache().clear()` |
| R6 | bundle MSAL desactualizado | Bajo | `web/libs/versions.json` + proceso de actualización documentado |

---

## 17. Decisiones de Implementación — F4.4 + F4.5

Esta sección captura las decisiones de diseño tomadas durante la
implementación de F4.4 (UI responsive mobile-first) y F4.5
(persistencia robusta). Orientada a futuros contribuidores y a
v0.5.0 (Capacitor) que reutilizará esta arquitectura de UI.

### Módulo implícito: session.js

La especificación en CLAUDE.md indica *"Session state lives in JS
module memory only"* pero no detalla cómo compartirlo entre vistas.
La solución adoptada es `web/src/storage/session.js`: un módulo ES
con variables a nivel de módulo (`_claveSesion`, `_credenciales`)
y funciones getter/setter exportadas.

Este patrón funciona porque los ES Modules son singletons — el
browser carga cada módulo una sola vez y todas las importaciones
comparten la misma instancia. Cualquier vista que importe `session.js`
accede al mismo estado en memoria.

**Consecuencia operativa:** la sesión se pierde al recargar la página.
El usuario debe volver a ingresar la contraseña maestra. Este
comportamiento es idéntico al de la extensión Chrome cuando el
service worker se reinicia y es correcto por diseño (Zero-Knowledge:
la clave AES no persiste).

### Fork web/src/health/password-health.js

Mismo patrón que `web/src/sync/storage-adapter.js` (F4.3): Cloudflare
Pages sirve desde `web/` como raíz del servidor. Una ruta como
`../../src/health/password-health.js` desde `web/src/ui/views/health.js`
saldría del directorio servido y devolvería 404 en producción.

El fork es literal — sin cambios de lógica. Solo cambia el lugar
en el sistema de archivos. Cuando `src/health/password-health.js`
reciba actualizaciones (ej. nuevas métricas en v0.5.0), deben
portarse manualmente al fork de la PWA, igual que con `engine.js`.

### Hash routing vs History API

Se eligió hash routing (`#/vault`, `#/unlock`, etc.) sobre History API
(`/vault`, `/unlock`) aunque `web/_redirects` ya tiene la regla SPA
`/* /index.html 200`.

**Razón:** iOS Safari en modo standalone (PWA instalada) tiene
comportamiento no estándar con `history.pushState` cuando la sesión
expira o el usuario navega directamente a una ruta profunda. Con hash
routing, el servidor siempre sirve `index.html` para cualquier URL y
el router en JS se encarga de todo — sin dependencia del comportamiento
del navegador para manejar deep links.

### CSS unificado (main.css) sin @import

Sin bundler (ni Vite, ni webpack, ni esbuild), la alternativa a un
único `main.css` sería múltiples archivos CSS con `@import` o
múltiples `<link>` en el HTML.

`@import` en CSS es render-blocking: el browser descarga el archivo
importado de forma secuencial antes de procesar el resto. Con 7+ vistas
esto crearía una cascada de bloqueos en la primera carga.

Múltiples `<link>` resolverían el bloqueo pero requerirían actualizar
el HTML cada vez que se añade una vista.

Un único `main.css` con secciones claramente delimitadas por
comentarios es el tradeoff óptimo para este stack sin build step.

### Pointer Events API para swipe (no Touch Events)

`swipe-card.js` usa exclusivamente Pointer Events API (W3C standard)
en lugar de Touch Events (API legacy).

| Criterio | Pointer Events | Touch Events |
|----------|---------------|--------------|
| Dispositivos cubiertos | Touch + mouse + stylus | Solo touch |
| `setPointerCapture()` | ✅ Nativo | ❌ No disponible |
| Compatibilidad | iOS 13+, Chrome Android | Todos |
| Mantenimiento | Una sola API | Dos APIs paralelas |

`setPointerCapture(e.pointerId)` es la razón técnica principal: garantiza
que `pointermove` y `pointerup` lleguen al elemento aunque el dedo
salga de sus límites durante el gesto. Sin esto, el swipe se interrumpe
si el usuario arrastra demasiado rápido y el dedo sale momentáneamente.

`touch-action: pan-y` en `.card__contenido` es condición necesaria para que
`setPointerCapture` funcione sin `pointercancel` en Chrome Android. Sin esta
propiedad, el browser reclama el puntero al detectar movimiento mínimo y
silencia tanto el swipe como el tap.

El guard `e.target.closest('.card__acciones')` en el handler `pointerdown` es
condición necesaria para que los botones Editar/Eliminar reciban sus propios
eventos `click`. Sin él, `setPointerCapture` redirige el `click` a `card`
(el elemento capturante) y los handlers de los botones nunca se ejecutan.

### Clase CSS sin-nav para vistas de pantalla completa

Las vistas setup, unlock y credential-form son de pantalla completa —
no deben mostrar el bottom-nav ni el margen del sidebar.

`nav-bottom.js` añade/quita `.sin-nav` en `#app` al cambiar de ruta.
En `main.css`:

```css
/* Mobile: quitar padding-bottom del espacio reservado para la nav */
#app.sin-nav { padding-bottom: 0; }

/* Desktop: quitar el margin-left del sidebar */
@media (min-width: 768px) {
  #app.sin-nav { margin-left: 0; padding-bottom: 0; }
}
```

Sin esta clase, las vistas unlock/setup en desktop mostrarían un margen
izquierdo de 220px y las vistas centradas (`.vista--centrada`) no
quedarían correctamente centradas en la pantalla.

### solicitarPersistencia() desde el submit handler (F4.5)

La Storage API requiere un "user gesture" (interacción activa del usuario)
para llamar a `navigator.storage.persist()` en algunos browsers, en
particular Safari iOS.

`setup.js` llama `solicitarPersistencia()` dentro del handler del
evento `submit` del formulario — que es un gesto del usuario (clic en
"Crear vault"). Esto satisface el gesture requirement.

Si se llamara desde `app.js` al cargar (sin gesto), Safari rechazaría
la solicitud silenciosamente y `persist()` devolvería `false` aunque
el usuario pudiera haberla concedido.

### Banner no modal para eviction iOS (F4.5)

Cuando el browser rechaza la persistencia, se muestra un banner
no bloqueante en la parte inferior de la vista vault — no un modal.

**Razón:** el riesgo de eviction de iOS Safari ocurre después de 7 días
sin abrir la PWA. No es un riesgo inmediato. Un modal interrumpiría el
flujo del usuario en su primera visita al vault, generando fricción
innecesaria en el momento de mayor valor percibido de la app.

El banner es descartable (botón X) y no reaparece tras cerrarlo
(`bannerPersistenciaVisto: true` en idbStorage). La red de seguridad
real es el sync BYOC (Google Drive / OneDrive), que actúa como backup
automático del vault cifrado.

---

## 18. Decisiones de Implementación — F4.6

Esta sección captura las decisiones de diseño tomadas durante la
implementación de F4.6 (distribución: dominio de producción + APK
Android via TWA). Orientada a futuros contribuidores y auditores.

### URL de producción definitiva: dpm.dacmosgroup.co

El dominio de producción es `dpm.dacmosgroup.co`, no `app.dacmosgroup.co`.

**Razón:** convención de subdominio multi-producto de DacmosGroup basada
en abreviaturas del producto. Escala limpiamente:

```
dpm.dacmosgroup.co   ← Dacmos Password Manager
pg.dacmosgroup.co    ← Dacmos PolicyGen (futuro)
```

Un subdominio tipo `app.` implicaría que todos los productos de la marca
comparten el mismo punto de entrada, lo que genera ambigüedad a medida que
el portafolio crece. La abreviatura del producto como subdominio establece
la identidad individual desde el primer día.

### Package name Android: co.dacmosgroup.dpm

Convención `reverse-domain + abreviatura`:

```
co.dacmosgroup.dpm   (Dacmos Password Manager)
```

El package name es inmutable una vez publicado el APK. Si se publica bajo
`co.dacmosgroup.pm` y luego se quiere cambiar a `co.dacmosgroup.dpm`, la
identidad de la app se pierde y los usuarios existentes no reciben
actualizaciones. `dpm` es la abreviatura canónica del producto desde los
primeros commits.

### Keystore de firma: dacmos-release.keystore

| Campo | Valor |
|-------|-------|
| Alias | `dacmos-dpm` |
| Algoritmo | RSA 2048 |
| Firma | SHA256withRSA |
| Validez | 9.125 días (~25 años, vence 24 mayo 2051) |
| SHA-256 | `B0:A1:FC:98:88:FB:8B:EE:F1:34:49:F8:FE:49:92:7C:E6:D2:4D:2E:FD:D0:0C:17:75:A0:E7:33:8F:8E:DE:0D` |

El archivo `.keystore` está excluido por `.gitignore` (`*.keystore`).
La documentación operativa (fingerprints, backup, comandos) vive en
`docs/f4.6-keystore.md` que SÍ está en el repo para sobrevivir re-clones.

### Digital Asset Links: web/.well-known/assetlinks.json

El archivo `assetlinks.json` crea la relación de confianza entre el dominio
`dpm.dacmosgroup.co` y el APK `co.dacmosgroup.dpm`. Sin este archivo en
producción, el APK funciona pero no es una TWA legítima — el navegador
muestra la barra de URL del Chrome, eliminando la experiencia de app nativa.

**Regla crítica:** el `sha256_cert_fingerprints` en `assetlinks.json` debe
coincidir exactamente con el fingerprint del keystore usado para firmar el
APK. Cualquier discrepancia hace que la TWA caiga silenciosamente a Custom
Tabs (con barra de URL visible).

**Regla de Content-Type:** el archivo debe servirse con `Content-Type: application/json`.
Configurado en `web/_headers`. Sin esta cabecera, algunos dispositivos Android
rechazan el archivo aunque el contenido sea válido JSON.

**Regla de _redirects:** la regla SPA `/* /index.html 200` captura
`/.well-known/assetlinks.json` si no existe una regla más específica antes.
Añadida `/.well-known/* /.well-known/:splat 200` antes de la catch-all.

### Íconos PNG como requisito de bubblewrap

`bubblewrap` requiere íconos PNG para generar el launcher icon del APK.
Los SVG con `"sizes": "any"` son válidos para la PWA en el browser, pero
el proceso de generación del APK necesita rasterizar el ícono para las
densidades de pantalla Android (mdpi, hdpi, xhdpi, xxhdpi, xxxhdpi).

Los PNG añadidos al manifest son placeholders de color sólido (`#0066cc`
brand color) generados con Node.js nativo (zlib, fs — sin dependencias).
**Deben reemplazarse con el arte final de DacmosGroup antes del release.**

### Herramienta de distribución: bubblewrap + twa-manifest.json

El archivo `twa-manifest.json` en la raíz del repo reemplaza la necesidad
de ejecutar `bubblewrap init` cada vez (que requiere la URL de producción
activa). Con `twa-manifest.json` presente, solo se necesita:

```bash
bubblewrap build --skipPwaValidation
```

### Incompatibilidad bubblewrap CLI + Node.js 26

Durante la implementación de F4.6 se confirmó que `bubblewrap CLI v1.24.1`
es incompatible con Node.js v26 cuando sus prompts interactivos reciben
entrada por pipe. El error:

```
Error [ERR_USE_AFTER_CLOSE]: readline was closed
```

ocurre porque `inquirer` (dependencia de bubblewrap) intenta pausar una
interfaz readline ya cerrada al agotarse stdin. Es un problema de la versión
de inquirer empaquetada en bubblewrap, no de Node.js.

**Workaround aplicado en F4.6:**
1. `bubblewrap init` generó el proyecto Android (`app/`, `build.gradle`, etc.)
   — esta fase sí completó antes del crash
2. El APK se compiló directamente con `./gradlew assembleRelease` pasando
   los parámetros de firma como flags de Gradle:
   ```
   -Pandroid.injected.signing.store.file=<ruta>
   -Pandroid.injected.signing.store.password=<pass>
   -Pandroid.injected.signing.key.alias=<alias>
   -Pandroid.injected.signing.key.password=<pass>
   ```
   Esto evita la dependencia de los prompts interactivos de bubblewrap
   para la firma.

**Implicación para v0.5.0 (Capacitor):** si Node.js sigue en v26 al
construir el APK de Capacitor, verificar si la herramienta de build de
Capacitor (Ionic Appflow o Codemagic) tiene la misma incompatibilidad.
En entorno local, la solución directa es `./gradlew` con flags de firma.

### Canales de distribución

> Tabla actualizada en D-1 (2026-11-19). La versión original (v0.4.0, flujo TWA)
> listaba un APK de GitHub Releases que nunca se publicó; el canal TWA quedó
> obsoleto con Capacitor (§29) y se cerró en D-1 (§31).

| Canal | Estado |
|-------|--------|
| `dpm.dacmosgroup.co` (PWA — todos los dispositivos) | ✅ PWA 0.6.1 |
| GitHub Releases (APK Capacitor firmado con `dacmos-pm`) | ✅ `v0.6.1` (vc 2) — D-1, §31 |
| IzzyOnDroid | ❌ Descartado (2026-11-19): su App Inclusion Policy no admite código con contribuciones de IA generativa — §31 D1-17 |
| F-Droid main repo | ⏳ Requiere build reproducible (fuera de alcance de D-1) |
| Google Play Store | ⏳ PS-1 cerrado (internal track habilitado); falta subir el AAB vc 3 / 0.6.1 |
| Apple App Store | ⏳ Diferido ($99/año Developer Program + macOS) |

### Prerequisitos resueltos al cierre de F4.6

Los siguientes items estaban pendientes en la propuesta arquitectural
y quedaron resueltos durante la misma sesión de implementación:

| Prerequisito | Estado al cerrar F4.6 |
|---|---|
| `CLOUDFLARE_API_TOKEN` en GitHub Secrets | ✅ Configurado desde F4.1, verificado en F4.6 |
| `CLOUDFLARE_ACCOUNT_ID` en GitHub Secrets | ✅ Configurado desde F4.1, verificado en F4.6 |
| URI OAuth Google Cloud Console (`dpm.dacmosgroup.co`) | ✅ Actualizada en sesión de F4.6 |
| URI OAuth Azure Portal (`dpm.dacmosgroup.co/blank.html`) | ✅ Actualizada en sesión de F4.6 |

### Android Developer Console gratuita — deadline septiembre 2026

Google exige registro en la Android Developer Console (gratuita, distinta
de Play Console) para distribución directa de APKs en LATAM a partir de
septiembre 2026. No afecta GitHub Releases ni IzzyOnDroid hoy, pero es un
prerequisito para distribución directa en el mercado latinoamericano.

Registro: `play.google.com/console/about/` → "Crear cuenta gratuita".
Solo requiere verificación de identidad (documento + selfie). Sin costo.

---

## 19. Decisiones de Implementación — BUG-1

Esta sección captura las decisiones de diseño tomadas durante la
remediación de BUG-1 (sync BYOC upload-only en la PWA).
Orientada a futuros contribuidores y auditores que modifiquen
los módulos de sincronización de la PWA.

### Causa raíz: upload-only sin LWW en settings.js

Los handlers `btn-sync-google` y `btn-sync-onedrive` en
`web/src/ui/views/settings.js` llamaban únicamente a
`adapter.guardar()` — sin llamar a `adapter.cargar()` ni comparar
timestamps. Consecuencias:

- El vault en el proveedor nunca se descargaba al dispositivo local.
- Si el vault local estaba vacío (primer setup en dispositivo nuevo),
  el handler subía el vault vacío al proveedor, sobrescribiendo los
  datos de otros dispositivos sin advertencia — pérdida de datos
  silenciosa y crítica.
- `session.js._credenciales` nunca se actualizaba tras el "sync",
  por lo que el vault seguía mostrando las credenciales del unlock
  anterior (o ninguna si el vault era vacío).

La Chrome Extension tenía `src/sync/sync-manager.js` con lógica LWW
completa desde F2.1. La PWA nunca recibió su equivalente — el sync
fue implementado ad-hoc e incompleto en `settings.js`.

### Decisión: crear web/src/sync/sync-manager.js

Se crea `web/src/sync/sync-manager.js` como equivalente PWA de
`src/sync/sync-manager.js`, adaptado a la infraestructura de la PWA.

| Aspecto | Chrome Extension | PWA |
|---------|-----------------|-----|
| Storage | `chrome.storage.local` | `idbStorage` (IndexedDB) |
| Sesión | `chrome.storage.session` | `session.js` (módulo JS en RAM) |
| Trigger de sync | Automático via `onChanged` listener | Solo manual desde UI |
| Guardia anti-loop | `_syncTs` en storage | No necesaria — sin listener `onChanged` |

### Contrato de seguridad: solo blob cifrado

`sync-manager.js` opera exclusivamente sobre el blob cifrado
(`vaultCifrado`). Llama a `cargarVaultDescifrado()` y pasa el
resultado directamente a `establecerCredenciales()` sin inspeccionar
ni almacenar las credenciales descifradas en variables del módulo.
La clave AES permanece en `session.js` — nunca ingresa a
`sync-manager.js`.

### LWW con ultimaSincronizacion = 0 en primera sync (D2)

Sin historial previo de sync (`ultimaSincronizacion` ausente en
`syncConfig`), se usa `ultimaSync = 0`. Cualquier archivo en el
proveedor tendrá `modRemoto > 0` → el proveedor siempre gana.
Esto protege al usuario de sobrescribir datos en Drive con un
vault vacío local en el primer uso en un dispositivo nuevo.

### Atomicidad de la descarga y rollback (D3)

El flujo de descarga en `_descargar()`:

```
1. adapter.cargar()             → blob cifrado desde el proveedor
2. idbStorage.set(vaultCifrado) → blob escrito a IDB
3. cargarVaultDescifrado(clave) → descifrar con clave de sesión activa
4. establecerCredenciales(...)  → actualizar credenciales en RAM
5. _actualizarUltimaSync()      → guardar timestamp de sync exitoso
```

Si el paso 3 falla (AES-GCM rechaza el descifrado), se ejecuta
rollback del paso 2: el `vaultCifrado` anterior se restaura en IDB
(o se elimina si no existía) y se lanza `SYNC_MASTER_PASSWORD_MISMATCH`.
El estado local queda intacto.

Si no hay sesión activa al descargar (vault bloqueado), los pasos 3 y 4
se omiten. IDB recibe el blob actualizado y el próximo `desbloquearVault()`
lo cargará con la clave que el usuario ingrese.

### Manejo de SYNC_MASTER_PASSWORD_MISMATCH

El error indica que el vault en el proveedor fue cifrado con una
master password distinta a la de la sesión activa. `settings.js`
lo traduce a:

> "El vault en el proveedor fue creado con una contraseña diferente.
> No es posible sincronizar."

El usuario debe decidir qué vault retener. La app no fuerza ninguna
sobreescritura — el estado local queda intacto (rollback garantizado).

### Mensajes diferenciados por operación

Los handlers de sync en `settings.js` usan `_mensajeSyncOk(resultado,
proveedor)` donde `resultado ∈ { 'descargado', 'subido', 'sin_cambios' }`.
El parámetro `proveedor` es `'Google Drive'` o `'OneDrive'` según el
adaptador — no hay strings hardcodeados del nombre del proveedor en
los handlers individuales.

| resultado | Mensaje (Google Drive como ejemplo) |
|-----------|-------------------------------------|
| `'descargado'` | `"Vault descargado desde Google Drive. Credenciales actualizadas — ve al vault para verlas."` |
| `'subido'` | `"Vault subido a Google Drive."` |
| `'sin_cambios'` | `"Sin cambios — el vault ya estaba sincronizado."` |

### Riesgos identificados y mitigaciones

| # | Riesgo | Severidad | Mitigación |
|---|--------|-----------|------------|
| R1 | Vault vacío local sube al proveedor, destruyendo datos remotos | **Crítico** | D2: primera sync siempre descarga (`ultimaSync = 0`) |
| R2 | Credenciales no visibles en vault tras sync exitoso | Alto | Post-descarga: `cargarVaultDescifrado()` + `establecerCredenciales()` actualiza la sesión activa inmediatamente |
| R3 | Master password distinta entre dispositivos | Medio | Rollback atómico de IDB + error `SYNC_MASTER_PASSWORD_MISMATCH` con mensaje claro; sin pérdida de datos |
| R4 | `ultimaSincronizacion` ausente en IDB de la PWA | Medio | `ultimaSync = 0` es el default correcto — el proveedor gana y el timestamp se guarda post-sync |
| R5 | Bug de `ultimaModificacion()` sin invalidar fileId en 404 | Bajo | Corregido en el mismo commit (D4) — ver deuda técnica DT-1 en §10 |

### Archivos modificados

| Archivo | Tipo | Rol |
|---------|------|-----|
| `web/src/sync/sync-manager.js` | Nuevo | Orquestador LWW bidireccional para Google Drive y OneDrive |
| `web/src/sync/google-drive-adapter.js` | Editado | D4: `ultimaModificacion()` invalida fileId cacheado en 404 |
| `web/src/ui/views/settings.js` | Editado | Handlers reemplazados para usar `sincronizar(adapter)`; mensajes diferenciados; `SYNC_MASTER_PASSWORD_MISMATCH` traducido |

---

## 20. Decisiones de Implementación — BUG-2

Esta sección captura las decisiones de diseño tomadas durante la
remediación de BUG-2 (Service Worker sirve versión cacheada tras
deploy). Orientada a futuros contribuidores que modifiquen el
Service Worker o el pipeline de CI/CD.

### Causa raíz: revision: '1' hardcodeada en precacheAndRoute

`web/service-worker.js` registraba los assets en `precacheAndRoute`
con `revision: '1'` fija en las 16 entradas:

```javascript
workbox.precaching.precacheAndRoute([
  { url: '/', revision: '1' },
  { url: '/src/app.js', revision: '1' },
  // ... 14 entradas adicionales con la misma revision
])
```

Workbox usa el campo `revision` como clave de caché. Al ser constante
entre deploys, el SW actualizado reutilizaba las entradas del caché
anterior y nunca refetcheaba los assets. El problema persistía incluso
tras confirmar la actualización en el banner — el SW nuevo tomaba
control pero seguía sirviendo los assets viejos desde caché.

### Hallazgo clave: skipWaiting + banner ya funcionaban correctamente

El mecanismo `skipWaiting()` en el SW y el banner de "Nueva versión
disponible" en `app.js` ya estaban implementados correctamente en
`main` via `fix/sw-update-flow`. El bug no era de activación del SW
sino de invalidación de caché.

Este hallazgo fue importante: cualquier diagnóstico que apuntara a
"el SW no se activa" habría sido incorrecto. La causa raíz estaba
un nivel más abajo — en los assets que el SW recién activado seguía
sirviendo desde caché con revision obsoleta.

### Decisión: SW_DEPLOY_ID inyectado por CI vía sed

| Alternativa considerada | Razón de descarte |
|------------------------|-------------------|
| Workbox Inject Manifest | Requiere build pipeline (Node.js + bundler) — incompatible con el stack sin build step |
| `revision` incremental manual | Error-prone: puede olvidarse en cada deploy; no escalable |
| **`SW_DEPLOY_ID` inyectado por CI** | Automático en cada deploy, sin cambiar el stack — ✅ elegido |

El archivo `web/service-worker.js` define en el repositorio:

```javascript
const SW_DEPLOY_ID = 'dev'
```

El workflow `.github/workflows/deploy-pwa.yml` reemplaza este valor
antes de cada deploy a Cloudflare Pages:

```bash
DEPLOY_ID="${GITHUB_SHA:0:7}"
sed -i "s/const SW_DEPLOY_ID = 'dev'/const SW_DEPLOY_ID = '${DEPLOY_ID}'/" web/service-worker.js
```

Todos los nombres de caché y los campos `revision` del precache
incorporan `SW_DEPLOY_ID`. Cada deploy produce nombres de caché
únicos → Workbox invalida los assets anteriores → los usuarios
reciben la versión correcta al confirmar la actualización.

El valor `'dev'` en el repositorio permite desarrollo y testing local
sin depender del CI: el SW en `localhost` usa `'dev'` como
identificador de caché estable entre recargas, sin colisiones entre
deploys de producción.

### Archivos modificados

| Archivo | Tipo | Rol |
|---------|------|-----|
| `web/service-worker.js` | Editado | `SW_DEPLOY_ID = 'dev'` como placeholder; nombres de caché y campos `revision` parametrizados; listener `activate` limpia cachés de deploys anteriores |
| `.github/workflows/deploy-pwa.yml` | Editado | Paso que inyecta los primeros 7 chars del commit SHA como `SW_DEPLOY_ID` antes de cada deploy |

### Comportamiento en entorno de desarrollo (localhost)

**Fecha:** 2 junio 2026
**Sesión:** Arquitecto revisor — desbloqueo de verificación funcional v0.4.2

#### Síntoma

Durante la verificación funcional de v0.4.2 (`fix/auditoria-remediaciones`),
los cambios del commit `787c80b` (tap card / `swipe-card.js`) no se reflejaban
en `localhost` ni tras Clear Site Data + Unregister SW. Bloqueaba los criterios
de aceptación C1/C2/C3, que se verifican interactuando con las cards en la UI
de la PWA.

#### Causa raíz

Es la causa raíz de BUG-2 reapareciendo en el dev-path que el fix de
producción no cubre. El fix de BUG-2 reemplaza `SW_DEPLOY_ID` vía CI (`sed`)
únicamente en cada deploy a Cloudflare. En `localhost` no hay CI, así que
`SW_DEPLOY_ID` queda en su placeholder `'dev'` — constante por diseño. Como
Workbox usa el `revision` derivado de `SW_DEPLOY_ID` como clave de
invalidación, un asset editado con `revision` sin cambiar es tratado como
"sin cambios" → Workbox sirve la copia cacheada y nunca refetchea.

Culpables concurrentes en el fallo de "Clear Site Data + Unregister SW":
1. `Unregister` no surte efecto hasta cerrar todos los clientes (tabs) del origin.
2. Repoblación inmediata del precache desde servidor estático local / HTTP disk cache que devuelve 304.
3. Ruta runtime `CacheFirst` sin revalidación (cache por URL, TTL 30 días).

#### Decisión: Opción A — bypass del SW gated por hostname

| Opción | Estado | Razón |
|--------|--------|-------|
| **A — bypass gated por hostname (`ENTORNO_DEV`)** | ✅ Aprobada | Dev siempre fresco, prod intacto, sin toggles manuales |
| B — `SW_DEPLOY_ID = 'dev-' + Date.now()` en localhost | Descartada | Re-precachea todo en cada reload y aún exige "Update on reload" para tomar el nuevo id |
| C — solo proceso (DevTools "Bypass for network" + "Update on reload") | Desbloqueo inmediato | Útil para cerrar C1–C7 en sesión, pero no enforced |
| Workbox Inject Manifest | Descartada (ya en BUG-2) | Requiere build step — incompatible con stack sin bundler |

**Resolución:** C como desbloqueo inmediato + A como fix durable en el mismo PR de v0.4.2.

#### Contrato de implementación

`web/service-worker.js`:

```javascript
const ENTORNO_DEV = ['localhost', '127.0.0.1', '[::1]']
    .includes(self.location.hostname);
```

- `precacheAndRoute([...])` y la ruta runtime `CacheFirst` de assets se registran
  solo si `!ENTORNO_DEV`. En dev el fetch de assets pasa a red.
- La ruta `NetworkFirst` de HTML no cambia (va a red primero, no produce stale).
- El listener `activate`, en `ENTORNO_DEV`, limpia todas las Cache Storage del origin.
- `skipWaiting()` + `clientsClaim()` sin cambios.

#### Riesgos mitigados

| # | Riesgo | Mitigación |
|---|--------|------------|
| R1 | La rama dev llega a producción | Gate runtime por hostname real; Cloudflare jamás sirve `localhost`. Guard + comentario explícito; revisión en PR |
| R2 | Superficie de amenaza del SW | El bypass reduce caché, no añade capacidad → no ensancha la superficie en prod |
| R3 | `offline.html` no funciona en localhost dev | Aceptable; offline es preocupación de prod. Documentado |

> **Nota 2026-11-25 (Sprint 3):** el contrato de arriba **nunca llegó al código**. `git log -S ENTORNO_DEV`
> solo lo encuentra en el commit de docs `412e1cf`; `web/service-worker.js` no tiene el bypass por hostname.
> En desarrollo sigue valiendo la opción C (DevTools). Queda como item **SW-DEV** del backlog; no se
> implementa dentro de SW-1 para no mezclar alcances (§32).

---

## 21. Auditoría Profunda — Hallazgos v0.4.1 / v0.4.2

**Fecha:** 31 mayo 2026
**Disparada por:** sync PWA ↔ Extension falla + vault inaccesible en extensión CWS.
**Branch auditado:** main + feature/v0.4.0

### H-0 [URGENTE] — Causa raíz del vault inaccesible ✅ Resuelto v0.4.2

**Síntoma:** "Error al verificar — intenta de nuevo" al desbloquear la extensión CWS v0.3.1.

**Diagnóstico confirmado via chrome.storage.local DevTools:**
El sync de la extensión descargó el vault completo de la PWA (blob v1 con AAD) e instaló las sales de la PWA en chrome.storage.local. El storage era internamente consistente (todo v1) pero la extensión CWS v0.3.1 usa engine.js sin `descifrarConVersion()` — llama a `descifrar()` sin AAD → AES-GCM auth tag falla.

**Cierre:** Publicar extensión v0.4.2 con engine.js que incluye `descifrarConVersion()`.

---

### H-1 [CRÍTICO — Integrity] — Vault overwrite sin verificación ✅ Resuelto v0.4.2

**Archivo:** `src/sync/sync-manager.js`, `src/sync/onedrive-sync-manager.js`

El sync de la extensión almacenaba el blob descargado directamente en chrome.storage.local sin verificar compatibilidad con el vault local. La PWA había corregido esto en BUG-1 (rollback si descifrado falla) pero la extensión nunca recibió ese fix.

**Remediación implementada:** Verificación defensiva por comparación de sales:
- Sal igual a la local → actualización segura (mismo origen de claves).
- Sal distinta + sesión activa → NO escribe, error visible al usuario.
- Sal distinta + sin sesión → escribe todo, invalida sesión, notifica al usuario.
- Blob legacy (sin sal) → comportamiento anterior (backward compat).

---

### H-2 [CRÍTICO — Confidentiality] — engine.js v1 incompatible con CWS v0.3.1 ✅ Resuelto v0.4.2

La extensión publicada en CWS (v0.3.1) no tiene `descifrarConVersion()`. El repo (main) sí la tiene. El vault v1 producido por la PWA no puede descifrarse por el engine v0.3.1. Cierre: publicar v0.4.2.

---

### H-3 [CRÍTICO — Integrity] — BUG-3 fix incompleto: OneDrive no enriquece blob ✅ Resuelto v0.4.2

**Archivo:** `src/sync/onedrive-sync-manager.js`

El fix de BUG-3 (blob enriquecido con sal/sal2/tokenVerificacion) había sido implementado solo para Google Drive en feature/v0.4.0. OneDrive seguía subiendo el blob sin enriquecer. Corregido: ambos sync managers de la extensión (y el de la PWA, scope ampliado aprobado) implementan el mismo patrón.

---

### H-4 [ALTO — Availability] — BUG-3 fix no estaba en producción ✅ Resuelto v0.4.2

Los commits 233ebcc y 266a024 (fix BUG-3 parcial) estaban solo en feature/v0.4.0. La PWA desplegada y la extensión CWS no los tenían. Resuelto al publicar v0.4.2 con todos los fixes mergeados desde main.

---

### Hallazgo H-5 (auditoría) [ALTO — Non-repudiation] — Sin verificación de identidad del vault en sync

> **Nomenclatura:** este es el *Hallazgo H-5* de la auditoría v0.4.1/v0.4.2 (mayo 2026).
> No confundir con el *Backlog H-5* del Sprint 2 (sep-2026) — el item que embebe
> `_deviceId` en el vault (§30). Cadenas iguales, sistemas de tracking distintos.

El sync no puede confirmar que el vault en Drive "pertenece" a esta instalación.
Estado (sep-2026): el identificador de instalación opaco (`_deviceId`) ya está
embebido en el payload cifrado del vault vía el *Backlog H-5* (Sprint 2, §30), y
por tanto **ya viaja dentro del blob sincronizado** (el sync monolítico sube el
`vaultCifrado` completo). Lo que falta es la lógica en `sync-manager.js` que lo
lea y lo compare tras descifrar — la verificación de identidad en sync sigue sin
implementar.

---

### H-6 [ALTO — Confidentiality] — vault.js enmascaraba errores críticos ✅ Resuelto v0.4.2

**Archivo:** `src/ui/vault/vault.js`

El catch genérico `catch (_)` convertía DOMException, TypeError, SyntaxError y VAULT_VERSION_INCOMPATIBLE en el mismo string genérico "Error al desbloquear — intenta de nuevo". El usuario no podía distinguir entre contraseña incorrecta y versión incompatible.

**Remediación:** `catch (err)` con distinción explícita:
- `VAULT_VERSION_INCOMPATIBLE` → "Actualiza la extensión para abrir este vault"
- Cualquier otro error → "Contraseña incorrecta — intenta de nuevo"

---

### H-7 [MEDIO — Integrity] — Inconsistencia nombre proveedor Google Drive ✅ Resuelto v0.4.2

La PWA usaba el string `'google'` para el proveedor mientras la extensión usaba `'google-drive'`. Normalizado a `'google-drive'` en todos los componentes. No produce choque funcional en v0.4.x (storages separados) pero podría causar bugs en v0.5.0 con Capacitor compartiendo storage.

---

### H-8 [MEDIO — Availability] — sesionActiva persiste tras reinicio

`sesionActiva: true` puede quedar en chrome.storage.local tras reinicio del service worker. El popup puede mostrar "desbloqueado" sin credenciales en session storage. No compromete seguridad (clave AES limpiada). **Deuda técnica — resolución en v0.5.0.**

---

### H-9 [BAJO — Non-repudiation] — Sin logging de sync

No hay registro de sync events (quién subió, cuándo, qué timestamp ganó LWW). **Deuda técnica — resolución en v0.5.0** con sync per-item + Lamport clock.

---

### H-10 [NUEVO — UX/Security] — Campo contraseña en diálogo importar muestra texto plano ✅ Resuelto v0.4.2

**Archivo:** `web/src/ui/views/settings.js`

Los diálogos de exportar e importar backup usaban `prompt()` nativo, que muestra la contraseña en texto claro mientras se escribe. Reemplazados por `_pedirContrasena()`: modal con `<input type="password">`, toggle de visibilidad, soporte Enter/Escape.

---

### Estado de recuperación del vault (incidente sesión 31 mayo 2026)

- **Vault en Drive:** Intacto — blob v1 con sales de la extensión original.
- **Backup local:** `dacmos-backup-2026-05-31T22:04:59.json` — 1KB, formato v1 con envelope completo, 2 credenciales confirmadas.
- **Ruta de recuperación:** Importar backup en la PWA v0.4.2 (importarVaultBackup() funciona correctamente; el error previo era por el catch genérico en console.error, no en el engine).

---

## 22. Decisiones de Implementación — v0.4.2

**Fecha:** 1 junio 2026
**Sesión:** Arquitecto revisor (Claude) — aprobación de estrategia de remediación post-auditoría #2

### Causa raíz confirmada — incompatibilidad cross-platform

La incompatibilidad entre Chrome Extension v0.3.1 (CWS) y PWA v0.4.1 es de **AAD en AES-GCM**, no de sales.

El engine.js publicado en CWS (v0.3.1) no implementa `descifrarConVersion()`, `serializarAAD()`, ni el parámetro `additionalData` en ninguna llamada a `crypto.subtle`. Toda la lógica de AAD/versionado se introdujo en v0.4.0 y nunca se publicó a CWS. Un blob `__version: 1` producido por la PWA no puede descifrarse por el engine v0.3.1 — el auth tag de AES-GCM falla porque la contraparte no computa el mismo AAD.

Las sales (BUG-3) son un hallazgo separado y correcto, pero no la causa del bloqueo actual del usuario.

### H-4 — BUG-3 fix nunca llegó a main

El commit `233ebcc` (fix de sales para Google Drive) existe únicamente en `feature/v0.4.0`. No fue mergeado a `main`. Por tanto:
- La PWA desplegada en `dpm.dacmosgroup.co` (desde main) no tenía enriquecimiento de sales en Drive.
- La extensión CWS nunca tuvo ese fix.

Ambas superficies se corrigen en v0.4.2.

### Decisión: Opción B — rama fix/auditoria-remediaciones desde main

**Opciones evaluadas:**
- A: Hotpatch v0.3.2 (solo engine.js) → descartada: deja H-1, H-3 abiertos.
- **B: fix/auditoria-remediaciones → v0.4.2 → APROBADA.**
- C: Merge feature/v0.4.0 + remediaciones → descartada: 269 líneas no auditadas en setup.js; H-3 OneDrive tampoco resuelto en esa rama.
- D: Hotpatch + release limpio → descartada: vault tiene solo 2 credenciales desechables; doble submission CWS no justificada.

**Razonamiento:** El vault del usuario es desechable (2 credenciales, backups disponibles). Un solo release limpio con todos los hallazgos cerrados es preferible.

### Decisión: re-implementar BUG-3 desde spec, no cherry-pick

El fix de BUG-3 para Google Drive (commit `233ebcc`, solo en `feature/v0.4.0`) **no se cherry-pickeó** en `fix/auditoria-remediaciones`. Se re-implementó en ambos proveedores de la extensión (Google Drive y OneDrive) y en la PWA (scope ampliado) usando `docs/documento-tecnico.md §19` como spec de referencia.

**Razón:** `feature/v0.4.0` contiene cambios no auditados (setup.js, 269 líneas nuevas) fuera del scope de v0.4.2. Importar esa rama introduce superficie no revisada en un release de seguridad.

### Formato del blob enriquecido (BUG-3)

```
// Blob legacy (v0.3.x, upload sin enriquecimiento):
{ "__version": 1, "kdf": "PBKDF2-SHA256", "kdfIterations": 600000, "iv": "...", "datos": "..." }

// Blob enriquecido (v0.4.2+, formato plano):
{ "__version": 1, "kdf": "PBKDF2-SHA256", "kdfIterations": 600000, "iv": "...", "datos": "...",
  "sal": "<base64>", "sal2": "<base64>", "tokenVerificacion": { ... } }
```

**Detección:** `blobRemoto.sal !== undefined` → enriquecido; sin campo `sal` → legacy.
**Backward compat:** Blobs legacy se procesan sin verificación de sales (mismo comportamiento anterior).
**Extracción:** `const { sal, sal2, tokenVerificacion, ...vaultCifrado } = blobEnriquecido` — el vault se guarda en `vaultCifrado`, las sales en sus claves propias en storage.

### Decisión: verificación defensiva en service worker sin clave AES (H-1)

El service worker de la extensión NO tiene acceso a la clave AES (principio Zero-Knowledge documentado: "The AES key stays only in JS memory within the page/popup context"). La verificación "intentar descifrar antes de persistir" se implementa mediante comparación de sales:

| Escenario | Acción |
|-----------|--------|
| `sal_remoto === sal_local` | Escribir vault + sales (compatible) |
| `sal_remoto !== sal_local` + sesión activa | NO escribir — error visible. La clave AES en sesión no puede descifrar el vault remoto |
| `sal_remoto !== sal_local` + sin sesión | Escribir todo + invalidar sesión + notificar |
| Blob legacy (sin `sal`) | Escritura directa (backward compat) |

### Decisión: scope ampliado — PWA sync-manager incluida en Bloque 2

Aprobado por el arquitecto para cerrar el criterio de aceptación 1 (round-trip PWA→Extension). `web/src/sync/sync-manager.js` incluye enriquecimiento en upload y extracción + rollback completo de sales en descarga.

### Regla de proceso — aislamiento de Drive en desarrollo

La extensión load-unpacked (desarrollo) y la extensión CWS comparten el mismo `appDataFolder` en Google Drive del perfil Chrome activo. Una operación de sync desde la extensión de desarrollo puede sobrescribir el vault real de producción — fue la causa del incidente de esta sesión.

**Regla:** Nunca ejecutar operaciones de sync desde la extensión load-unpacked contra el Drive/OneDrive de producción. Usar perfil Chrome separado o cuenta de prueba. Documentado en `.claude/CLAUDE.md`.

### CSV Import/Export en PWA (C3 — Fase 1)

Hallazgo C3 de la auditoría identificó que CSV import/export existía en la extensión Chrome pero no en la PWA. Cerrado en v0.4.2 con los siguientes módulos:

| Módulo | Ruta | Descripción |
|--------|------|-------------|
| CSV Importer | `web/src/import/csv-importer.js` | Parser RFC 4180 con detección automática de formato (Google, Bitwarden, LastPass, 1Password, genérico). Maneja BOM UTF-8, campos citados, CRLF. |
| Import Wizard | `web/src/import/import-wizard.js` | UI del wizard de importación. Vista dentro de Settings → Importar credenciales. |
| CSV Exporter | `web/src/export/csv-exporter.js` | Exporta el vault descifrado como CSV. Formato compatible con Google Password Manager. |

**Decisión de implementación:** Fork de `src/import/csv-importer.js` y `src/export/csv-exporter.js`. La lógica es idéntica — no se introdujeron diferencias de comportamiento. Los módulos PWA eliminan referencias a `chrome.*` que no existen en el contexto PWA (los originales no tenían ninguna, así que los archivos son byte-for-byte iguales salvo el comentario de cabecera).

**Esquema de credencial importada:**
```json
{ "sitio": "string", "url": "string", "usuario": "string", "password": "string", "notas": "string" }
```
El importador filtra silenciosamente entradas sin `usuario` y sin `password`. Si falta `sitio`, lo deriva del hostname de `url`.

**Validación de schema en backup import (M2 — Fase 3):** `importarVaultBackup()` en ambos engines valida ahora que cada credencial del backup tenga los campos `id`, `sitio`, `usuario`, `password` antes de persistir. Backups malformados lanzan `BACKUP_CREDENCIALES_INVALIDAS`.

---

### 7 criterios de aceptación — v0.4.2

1. Round-trip PWA→Extension: credencial creada en PWA sincroniza a Drive y es visible en extensión v0.4.2 desbloqueada.
2. Round-trip Extension→PWA: credencial creada en extensión sincroniza a Drive y es visible en PWA desbloqueada.
3. H-1 cerrado: forzar descarga de vault con contraseña distinta no sobrescribe el vault local; error visible; vault intacto.
4. H-3 cerrado: sync OneDrive incluye sal, sal2, tokenVerificacion en el blob subido.
5. H-6 cerrado: extensión v0.4.2 con vault v1 en storage muestra "Actualiza la extensión" (no "Error al desbloquear").
6. H-10 cerrado: campo contraseña en import/export no visible al escribir.
7. Docs reconciliados: roadmap sin sección duplicada; BUG-3 con commit correcto; manifest.json version == tag de release; 0 catch silenciosos en paths de descifrado o import/export.

---

## 23. Versionado por superficie

A partir de v0.4.2, cada superficie versiona de forma independiente.
El mismo número de versión hoy no implica ciclos de release acoplados
en el futuro: la extensión Chrome sigue el ciclo de Chrome Web Store
(revisión manual, días de latencia) y la PWA sigue el ciclo de
Cloudflare Pages (deploy inmediato en cada push a main).

### Fuentes de verdad por superficie

| Superficie | Archivo | Ciclo de release |
|------------|---------|-----------------|
| Chrome Extension | `manifest.json` → campo `"version"` | Chrome Web Store (review manual) |
| PWA | `web/manifest.json` → campo `"version"` | Cloudflare Pages (deploy en push a main) |
| Vault format | `__version` en blob cifrado (`web/src/crypto/engine.js`) | Contrato compartido — cambiar requiere migración en ambas superficies |

### Compatibilidad inicial

| Extension | PWA | Vault `__version` | Compatible |
|-----------|-----|-------------------|-----------|
| v0.4.2+   | v0.4.2+ | 1 | ✅ |
| v0.3.1 (CWS) | cualquiera | 1 | ❌ AAD incompatible — Extension muestra "Actualiza la extensión" |
| cualquiera | cualquiera | 0 (legacy, sin campo) | ✅ backward compat vía path sin AAD |

**Regla de evolución:** un incremento en `__version` del blob (ej. v1→v2)
requiere que AMBAS superficies soporten el nuevo formato antes de que
cualquier cliente produzca blobs con ese `__version`. El campo
`VAULT_VERSION_INCOMPATIBLE` en `engine.js` es el mecanismo de
detección de incompatibilidad en runtime.

---

## 24. Decisiones de Sesión — v0.5.0 Replanificación Estratégica

**Fecha:** 2026-06-08
**Contexto:** Pausa estratégica post-publicación CWS — replanificación del roadmap
antes de iniciar la implementación de v0.5.0.

### Contexto de la decisión

La publicación de la Chrome Extension en CWS el 2026-06-08 cambia el perfil
de audiencia del producto: de LATAM hispanohablante exclusivo a descubrimiento
global potencial. Esto desencadenó una revisión estratégica del roadmap antes
de continuar con la implementación de v0.5.0.

### D1 — Alcance revisado de v0.5.0

v0.5.0 contiene exactamente dos features:
- **F5-A:** Auto-lock timer en PWA (paridad con Chrome Extension)
- **F5-B:** Internacionalización (i18n) ES / EN / PT-BR en Extension + PWA

| Feature | Nueva versión | Razón del movimiento |
|---|---|---|
| Capacitor wrapping (iOS + Android nativo) | v0.6.0 | Depende de i18n completo — Capacitor hereda i18n de v0.5.0 sin costo adicional si el orden es correcto |
| Integración Stripe / monetización | v0.8.0 | Sin masa crítica de usuarios; la Extension se publicó en esta fecha |
| Biometría nativa | v0.6.0 | Requiere Capacitor como base |
| Play Store / App Store | v0.6.0+ | Requiere Capacitor + i18n |

### D2 — Monetización postergada

Monetización (Stripe, modelo lifetime $29) postergada hasta que exista masa crítica
de usuarios medible. No hay fecha fija — la condición de activación es tracción real,
no calendario.

**Modelo de monetización confirmado (resuelve contradicción entre docs):**

| Año | Modelo |
|---|---|
| Año 1 (2026) | 100% gratuito + donaciones opcionales |
| Año 2 (2027) | Lifetime $29 USD — features avanzados, tier free completo se mantiene |
| Año 3 (2028) | Business $3/usuario/mes + upsell consultoría DacmosGroup |

> **Nota:** Cualquier referencia a "$1–1.50/mes" en la documentación es incorrecta.
> El modelo correcto es el documentado en ADR-001 (lifetime $29 en Año 2).

### D3 — Estrategia de internacionalización (i18n)

Detección automática de idioma del browser como punto de partida, con opción
explícita de cambio en Settings. Tres idiomas: ES, EN, PT-BR.

**Fallback chain:** idioma preferido del usuario → ES → EN (si la key no existe en ES).

#### Chrome Extension — `chrome.i18n` nativo MV3

- Estructura: `_locales/es/messages.json`, `_locales/en/messages.json`, `_locales/pt_BR/messages.json`
- API: `chrome.i18n.getMessage('key')` — wrapper `t('key')` para uso en JS
- HTML: atributos `data-i18n="key"` + walker en `init()` de cada página
- Detección: automática desde el idioma del browser Chrome
- Override usuario: campo `config.idioma` en `chrome.storage.local`
- Beneficio: CWS muestra descripción localizada automáticamente si `_locales/` contiene la descripción del producto

#### PWA — módulo custom `web/src/i18n/i18n.js`

- Estructura: función `t(key, vars)` + diccionarios por idioma en `web/src/i18n/strings.{es,en,pt_BR}.js`
- Detección: `navigator.language` → ES si empieza con 'es', PT-BR si empieza con 'pt', EN para el resto
- Override usuario: campo `config.idioma` en IndexedDB
- Toggle UI: vista Settings — prominente, con tres opciones visibles

#### Contrato de strings — catálogos independientes por superficie

> **Corrección (v0.5.1, hallazgo M-4 de la auditoría v0.5.0):** la afirmación
> previa de que "ambas plataformas usan las mismas keys, solo cambia el separador"
> es **incorrecta**. La verificación contra código vivo muestra:
> - **Paridad intra-superficie: perfecta** — los 3 idiomas son consistentes dentro
>   de cada superficie (Extension `_locales/`, PWA `i18n/strings.*.js`).
> - **Paridad cross-superficie: inexistente** — los vocabularios de keys son
>   distintos (no solo el separador `.` vs `_`); 179 de las keys de la PWA no
>   tienen equivalente en la Extension y los conteos divergen.
>
> Parte de la divergencia es legítima (cada superficie tiene pantallas que la otra
> no). No existe hoy un contrato de keys compartido ni verificación de paridad
> cross-superficie. **La decisión de si v0.6.0 unifica los catálogos en un contrato
> compartido o los mantiene independientes queda diferida a la arquitectura de
> v0.6.0.**

### D4 — Roadmap completo actualizado

```
v0.1.1 ✅  MVP — Chrome Extension Zero-Knowledge
v0.2.0 ✅  Paridad competitiva (F1.1–F1.6)
v0.3.0 ✅  Sync BYOC — Google Drive + OneDrive
v0.3.1 ✅  UX Polish — navegación, legibilidad, fixes autofill
v0.4.0 ✅  PWA — vault en mobile via navegador, APK Android via TWA
v0.4.1 ✅  Ext: flujo "¿Olvidaste tu contraseña?"
v0.4.2 ✅  Auditoría #3 — 4 críticos + 4 altos resueltos, sync multi-dispositivo
v0.4.3 ✅  PWA: paridad con v0.4.1 Ext
v0.5.0 ✅  Auto-lock PWA + i18n ES/EN/PT-BR (Extension + PWA)  ← 2026-06-08
v0.6.0 ⏳  Capacitor — app nativa iOS + Android (hereda i18n de v0.5.0)
v0.7.0 ⏳  Autofill nativo — iOS Credential Provider + Android Autofill Service
v0.8.0 ⏳  Monetización — lifetime $29 + Stripe (cuando haya tracción medible)
v0.9.0 ⏳  Argon2id opcional + preparación auditoría
v1.0.0 ⏳  Auditoría Cure53 + App Store + Play Store público
```

---

## 25. Decisiones de Implementación — F5-A

**Fecha:** 2026-06-08

### Módulo: web/src/auto-lock/auto-lock-manager.js

La Chrome Extension usa `chrome.alarms` para el auto-lock (sobrevive al sleep del service worker MV3). La PWA no tiene `chrome.alarms` — la implementación usa exclusivamente Web APIs estándar.

**Contrato de módulo aprobado:**

```javascript
export function init({ limitMinutos, onLock }) { ... }  // 0 = "Nunca"
export function reset()   { ... }  // resetea _tsLastActivity + setTimeout
export function destroy() { ... }  // idempotente — safe para llamar N veces
```

### Mecanismo visibilitychange + Date.now()

Cuando la PWA va a background (`visibilitychange → 'hidden'`), `setTimeout` es poco fiable en mobile browsers. El auto-lock PWA usa:

1. Al ir a background: cancelar el `setTimeout` activo + registrar `_tsLastActivity`
2. Al volver a foreground (`visibilitychange → 'visible'`): evaluar `Date.now() - _tsLastActivity >= limitMs`
   - Si sí → `onLock()` inmediato
   - Si no → reanudar `setTimeout` con tiempo restante

### Persistencia de config

`config.autoLock` (integer, minutos) persiste en IndexedDB — mismo nombre de campo que `chrome.storage.local.config.autoLock` en la Extension. Valor 0 = "Nunca" (sin timer).

### Integración en el flujo de vistas

- `web/src/ui/views/unlock.js` — `init()` post-desbloqueo exitoso; `destroy()` antes de navegar
- `web/src/ui/views/settings.js` — selector UI persiste `config.autoLock`; `destroy()` antes de re-init; `destroy()` en bloqueo manual

### Riesgos identificados

| # | Riesgo | Severidad | Mitigación |
|---|--------|-----------|------------|
| R1 | `setTimeout` no fiable en background mobile | Alto | `visibilitychange` + `Date.now()` evalúa tiempo real transcurrido |
| R2 | Timer no destruido al navegar → double-lock | Medio | `destroy()` idempotente llamado en cada transición de vista |
| R3 | Timer nunca iniciado con "Nunca" | Bajo | `limitMinutos === 0` → `init()` retorna sin crear timer |

---

## 26. Decisiones de Implementación — F5-B

**Fecha:** 2026-06-08

### Dos sistemas de i18n — mismo contrato de keys

F5-B implementa internacionalización (ES/EN/PT-BR) en dos plataformas con mecanismos distintos:

| Aspecto | Chrome Extension | PWA |
|---------|-----------------|-----|
| Mecanismo | `chrome.i18n` nativo MV3 | Módulo custom `web/src/i18n/i18n.js` |
| Archivos | `_locales/{es,en,pt_BR}/messages.json` | `web/src/i18n/strings.{es,en,pt_BR}.js` |
| Keys | Underscore (`auth_unlock_title`) | Puntos directos (`auth.unlock.title`) |
| Detección | Automática desde idioma del browser Chrome | `navigator.language` |
| Override | `config.idioma` en `chrome.storage.local` | `config.idioma` en IndexedDB |
| Toggle UI | Settings (Extension) | Settings — prominente ✅ |

Las keys se mantienen en sincronía **dentro de cada superficie** (paridad de los 3 idiomas) de forma manual, sin build step. **No** existe un contrato de keys compartido entre superficies — ver la corrección M-4 en "Contrato de strings — catálogos independientes por superficie" (decisión de unificación diferida a v0.6.0).

### Módulo i18n PWA — inicialización

```javascript
export async function initI18n() {
  try {
    const { config } = await idbStorage.get(['config'])
    const stored = config?.idioma
    if (stored && DICTIONARIES[stored]) {
      _dict = DICTIONARIES[stored]
      return  // early return — IDB tiene prioridad absoluta
    }
  } catch (_) { }
  const lang = navigator.language ?? 'en'
  if (lang.startsWith('es'))      { _dict = stringsEs }
  else if (lang.startsWith('pt')) { _dict = stringsPtBr }
  else                            { _dict = stringsEn }
}
```

El `early return` garantiza que `config.idioma` en IDB tiene prioridad absoluta — sin condición que lo bypasee.

### Toggle de idioma en Settings — decisiones de implementación

| Opción evaluada | Estado | Razón |
|---|---|---|
| `navegar('#/settings')` post-cambio | Descartada | Navega fuera de la vista actual si el usuario estaba en vault/generator |
| **`window.location.reload()`** | ✅ Elegida | Recarga completa — toda la UI (incluidos SW banner y nav) refleja el nuevo idioma |

**Opción "Automático" (no estaba en spec original):** La opción `auto` borra `config.idioma` del objeto de configuración con destructuring:

```javascript
const { idioma: _omit, ...configSinIdioma } = configActual
await idbStorage.set({ config: configSinIdioma })
```

Restaura la detección via `navigator.language` en la próxima carga. Aprobado por el arquitecto — mejora de UX, no una desviación del spec.

### Guard de copia en Generator — language-agnostic

La versión anterior usaba `texto.startsWith('Pulsa') || texto.startsWith('Selecciona')` — strings hardcodeados en español que romperían en EN/PT-BR. Solución: atributo `data-has-password` en el `<span>` de output:

```javascript
// Antes de generar: data-has-password="false"
// Después de generar exitosamente: data-has-password="true"
// Handler de copia: if (outputEl.dataset.hasPassword !== 'true') return
```

### ITEMS de navegación dentro de montarNavBottom()

Si el array `ITEMS` estuviera a nivel de módulo, `t()` se evaluaría en tiempo de import — antes de que `initI18n()` completara, mostrando keys en lugar de texto. Solución: definir `ITEMS` dentro de `montarNavBottom()` para que `t()` evalúe siempre después del `await initI18n()` en `app.js`.

### Riesgos identificados

| # | Riesgo | Severidad | Mitigación |
|---|--------|-----------|------------|
| R1 | `t()` evaluada antes de `initI18n()` | Alto | ITEMS de nav definidos dentro de `montarNavBottom()` |
| R2 | Copy guard rompe en idiomas no-ES | Medio | Reemplazado por `data-has-password` attribute |
| R3 | Toggle de idioma no re-monta todas las vistas | Medio | `window.location.reload()` — recarga completa |
| R4 | `auto` no borra `config.idioma` correctamente | Bajo | Destructuring elimina la key del objeto antes de persistir |

---

## 27. Decisiones de Implementación — v0.5.1 (Saneamiento pre-v0.6.0)

**Fecha:** 2026-06-11
**Origen:** Auditoría interna v0.5.0 (`docs/auditoria-v0.5.0-hallazgos.md`).
Ciclo de saneamiento que resuelve el cluster TOTP, paridad de sync Drive,
CSV injection, i18n del wizard y correcciones documentales **antes** de que
Capacitor (v0.6.0) herede el bundle PWA.

### D1 — Campo canónico TOTP: `totp`

El nombre canónico del secreto TOTP en el schema de credencial es `totp`.
La Extension usaba `claveTotp`; la PWA ya usaba `totp` (y Capacitor la hereda).
Migrar la Extension a `totp` toca menos código a largo plazo. Ver el schema
completo en §6.

### D2 — Migración: convergencia lazy activa en unlock (B2)

`credential-schema.js::normalizarTOTP` normaliza `claveTotp → totp` al cargar
(precedencia: gana `totp` si coexisten ambos, por ser determinista sin timestamp
por-campo). Si algún credencial traía `claveTotp`, el chokepoint dispara un único
`guardarVaultCifrado` de convergencia tras el unlock — el vault se sana en storage
y se propaga a la nube vía sync. Idempotente: tras converger no queda `claveTotp`,
el segundo unlock no re-dispara.

**Propiedad crítica:** `BLOB_VERSION` permanece en 1. La migración es a nivel de
schema de aplicación (sobre el array descifrado), no del envelope criptográfico —
`serializarAAD()` no cambia. Riesgo de corrupción de vault: nulo por diseño.

### D3 — Módulo `credential-schema.js` como chokepoint único

La normalización vive en `src/schema/credential-schema.js` (+ fork PWA), **no** en
`engine.js`: el engine es la única fuente de verdad de *cifrado*, no de *schema*.
Aplicado en los chokepoints de carga — Extension `vault.js`, PWA `unlock.js`
(el `setup.js` de la PWA crea vault vacío o delega el restore en `unlock.js`, por
lo que `unlock.js` es el chokepoint efectivo). Incorporado al protocolo de forks
(`verify-crypto-sync.sh`).

### D4 — TOTP funcional en la PWA (A-2)

La PWA almacenaba el secreto pero nunca generaba el código. v0.5.1 porta
`totp.js` al fork PWA (módulo puro Web Crypto; produce códigos idénticos a la
Extension) y añade el código en vivo + countdown + copia en la card del vault.

### D5 — Adapters de sync: fix 404 + protocolo de forks (M-1/D6)

`google-drive-adapter.js` de la Extension recibe el `_invalidarFileId()` + manejo
de 404 que solo existía en el fork PWA (drift invertido — el fix estaba en el fork,
no en el original). `verify-crypto-sync.sh` ahora verifica el contrato público
StorageAdapter de los 4 adapters (Google Drive + OneDrive × 2 superficies) y ancla
la presencia del fix 404 en ambas superficies. OneDrive es inmune (direcciona por
path, no por fileId cacheado).

### D6 — CSV formula injection + columna TOTP canónica (M-2/M-3)

`escaparCampo()` (ambos exportadores) neutraliza campos que empiezan con `= + - @`
tab o CR prefijando comilla simple (OWASP CSV Injection). La columna `login_totp`
del export Bitwarden lee `totp` (canónico) con fallback a `claveTotp` legacy.

### D7 — i18n del wizard de import (B-2)

Los ~20 strings hardcoded del wizard de import de la PWA (`import-wizard.js`)
pasan a `t()`. 29 keys nuevas `import.*` en ES/EN/PT-BR con variantes `.one/.other`.
Paridad intra-superficie mantenida.

### D8 — Documentación corregida

§6 documenta el schema canónico de credencial (incluido `totp`). §10 desglosa la
deuda de fileId Drive por superficie y añade el refresh_token de OneDrive a la
tabla de amenazas. §26 corrige la afirmación inexacta de paridad de keys i18n
cross-superficie (decisión de unificación diferida a v0.6.0).

### Criterio de aceptación de migración (verificación de storage)

Tras el primer unlock post-actualización en la Extension, ningún objeto credencial
del vault debe conservar la propiedad `claveTotp`. Verificación: Chrome DevTools →
Application → Extension Storage → Local, o un log de diagnóstico temporal sobre las
credenciales en sesión post-normalización. Solo aplica a la Extension (origen de
`claveTotp`); la PWA no tiene este campo.

**D8 — QA resultado:** No aplicable en este ciclo. No existen vaults con TOTP
creado pre-v0.5.1 en el entorno de prueba. El shim `normalizarTOTP()` fue verificado
por Code vía test funcional unitario (commit `efcc8b9`). La verificación en DevTools
queda como procedimiento documentado para cuando existan usuarios reales con TOTP
legacy.

---

## 28. Referencias

### Estándares y especificaciones

- **NIST FIPS 197** — Advanced Encryption Standard (AES)
  https://csrc.nist.gov/publications/detail/fips/197/final

- **NIST SP 800-38D** — GCM Mode
  https://csrc.nist.gov/publications/detail/sp/800-38d/final

- **OWASP Password Storage Cheat Sheet 2024**
  https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html

- **OWASP Mobile Security Testing Guide (MSTG)**
  https://owasp.org/www-project-mobile-security-testing-guide/

- **Web Crypto API — W3C Specification**
  https://www.w3.org/TR/WebCryptoAPI/

- **Chrome Extension Manifest V3**
  https://developer.chrome.com/docs/extensions/mv3/

- **RFC 6238** — TOTP: Time-Based One-Time Password Algorithm
  https://datatracker.ietf.org/doc/html/rfc6238

### Decisiones arquitecturales

- **ADR-001** — Stack tecnológico para mobile: PWA → Capacitor
  `docs/decisions/ADR-001-stack-mobile.md`

### Herramientas utilizadas

- **Web Crypto API** — Motor criptográfico nativo del browser (Chrome + mobile)
- **chrome.storage.local** — Almacenamiento persistente (Chrome Extension)
- **IndexedDB** — Almacenamiento persistente (PWA)
- **chrome.storage.session / sessionStorage** — Almacenamiento de sesión volátil
- **chrome.alarms** — Timers persistentes en Service Workers MV3
- **MutationObserver API** — Detección de cambios dinámicos en el DOM
- **Workbox** — Service Worker para cache offline en PWA

---

## 29. Decisiones de Implementación — v0.6.0 Capacitor Android-first

**Fecha:** 2026-06-12

| Decisión | Resolución |
|---|---|
| DA-1: TWA app/ | Eliminado. Reemplazado por `android/` generado por Capacitor CLI. |
| DA-2: Plugin biometría | `DpmKeyPlugin` nativo propio (`BiometricPrompt.CryptoObject`). `@aparajita/capacitor-secure-storage` descartado — no expone `CryptoObject` en Android. La `wrap_key` nunca sale del hardware; JS recibe solo `{iv, ciphertext}`. |
| DA-3: `_deviceId` | Dentro del vault cifrado — nunca en sync metadata en claro (consistencia ZK). **Embedding hecho en Sprint 2 (Backlog H-5, sep-2026 — §30):** `_deviceId` se resuelve dentro del engine (PWA vía `device-id.js`; Extension → `null`) y se incluye en el payload cifrado en `configurarVault`, `guardarVaultCifrado` y `cambiarMasterPassword`. Sin bump de `BLOB_VERSION` (es contenido cifrado, no metadato del envelope). |
| DA-4: OneDrive token (B-1) | Diferido a v0.7.0 — el `refresh_token` lo gestiona MSAL en `sessionStorage`, no hay nada en IDB que migrar. |
| DA-5: M-4, H-9 | Diferidos a v0.7.0. |
| Scope | Android-first. iOS (v0.6.1/v0.7.0) requiere macOS + Apple Developer $99. |

**Principio no negociable:** la `wrap_key` nunca sale del hardware. JS recibe `{iv, ciphertext}` o el `vault_key` descifrado — nunca la `wrap_key`. Ver §5 "Biometría en Capacitor" para el patrón completo.

> **Nota (2026-11-17, D-1):** el AAB v0.6.0 nunca arrancó en un dispositivo físico
> (splash nativo sin ocultar). v0.6.0 se dio por completado sin prueba en
> dispositivo; ver §31 (D1-9 y D1-14). Ese AAB no se distribuye.

---

## 30. Decisiones de Implementación — H-5 (`_deviceId` en el vault, Sprint 2)

**Fecha:** 2026-09-06 · **Sprint:** 2 · **Reemplaza:** §29 DA-3 ("diferido a v0.7.0 con H-9" — ya no aplica)

Origen: gate de arquitectura del *Backlog H-5* (Sprint 2). El brief del arquitecto
revisor pasó por dos versiones; esta sección consolida la v2, corregida tras la
auditoría de código de Code.

### D-1 — El payload cifrado ya es un objeto, no un array plano

Premisa corregida del brief v1: desde v0.4.0 ambos forks cifran
`cifrarConVersion({ credenciales }, clave)` y `cargarVaultDescifrado()` devuelve
`vault.credenciales || []`. El contenido cifrado **ya es un objeto**. Añadir
`_deviceId` es un campo más en ese objeto — compatible hacia atrás y hacia
adelante sin lógica de lectura dual-forma ni convergencia. No existe en
producción ninguna forma legada de array plano.

### D-2 — `BLOB_VERSION` no cambia · sin migración

`_deviceId` vive dentro de `datos` (contenido cifrado), no en los campos del AAD
(`__version`, `kdf`, `kdfIterations` — §13). No toca `serializarAAD()`.
`BLOB_VERSION` permanece en 1. Un vault sin `_deviceId` (legado, o recién creado
antes de este cambio) se lee sin error; el campo aparece en el próximo guardado.

### D-3 — Resolución dentro del engine, sin parámetro nuevo

`guardarVaultCifrado()` **mantiene su firma** en ambos forks. El engine resuelve
`_deviceId` internamente vía el helper `_resolverDeviceId()`:

- **PWA** (`web/src/crypto/engine.js`): `_resolverDeviceId()` → `obtenerDeviceId()`
  de `device-id.js` (UUID opaco persistido en IndexedDB). Cubre los 6 call sites
  de escritura del vault sin tocar ninguno.
- **Extension** (`src/crypto/engine.js`): `_resolverDeviceId()` → `null`. La
  Extension no genera identidad de instalación (decisión de producto pendiente).
  El dispositivo que re-cifra es el último escritor y no tiene id → `null` es el
  valor correcto, no una pérdida.

No es un parámetro opcional que ningún caller pasaría (misma "superficie sin uso
real" que se evitó en otras decisiones). Paridad de **comportamiento** entre
forks, no de firma con argumentos sin consumidor. `verify-crypto-sync.sh` compara
la API surface exportada, no helpers internos ni imports — exit 0.

### D-3b — Toda función que cifra y persiste el vault completo

No solo `guardarVaultCifrado`. `configurarVault()` embebe `_deviceId` desde la
creación. `cambiarMasterPassword()` lo re-resuelve al re-cifrar: un cambio de
master password re-cifra un vault que ya podía tener `_deviceId` seteado — nunca
puede dejar el campo pasar de "presente" a "ausente" en silencio (sería una
regresión, no convergencia lazy).

### D-4 — Relación con el sync y con H-9

`device-id.js` es la **fuente canónica única** de identidad de dispositivo en el
código. El sync per-item con `deviceId`/`lamportClock` por item (§15) **no está
implementado** — es diseño de referencia. El sync vigente (blob monolítico LWW,
§12/§19) sube el `vaultCifrado` completo, así que `_deviceId` ya viaja cifrado
dentro del blob; lo que falta es que `sync-manager.js` lo lea y lo compare (ver
Hallazgo H-5 de auditoría en §21). `syncLog[]` (Backlog H-9, Sprint 3) debe
consumir `device-id.js` — no generar una segunda identidad.

### Asimetría de forks documentada

`device-id.js` existe solo en `web/` (PWA). No es una fila de la tabla Fork Sync
Protocol de `CLAUDE.md` — esa tabla certifica pares que deben existir en ambos
forks. La asimetría (Extension sin identidad de dispositivo) es deliberada, no
drift.

### Riesgo de release

El AAB v0.6.0 ya firmado es un snapshot de `web/src/crypto/engine.js` **anterior**
a H-5. **Corrección 2026-11-10:** el texto original de este apartado (redactado el
2026-09-06, antes de que PS-1 se aprobara) decía que ese AAB se subía «tal cual» y que
H-5 entraba en el siguiente build. Eso **ya no vale**: `product-backlog.md` (bloque PS-1,
2026-09-07) manda lo contrario — **no subir el AAB v0.6.0**; rebuild desde `main`
post-H-5 (`versionCode 3`, `versionName 0.6.1`, reservados en `d1-decisiones-temp.md`
§D1-1) y re-firma con el keystore de release antes de subirlo al internal
track. Prevalece el backlog, que es posterior.

### Verificación

- `verify-crypto-sync.sh` → exit 0 (constantes + API surface).
- `tests/h5-verify.mjs` (harness Node temporal, stub de storage por superficie) →
  exit 0: `_deviceId` embebido en `configurarVault`/`guardarVaultCifrado`/
  `cambiarMasterPassword`; PWA = UUID v4 estable == deviceId en IDB; Extension =
  `null`; `cargarVaultDescifrado()` sigue devolviendo array plano; `BLOB_VERSION`
  = 1; blob legado sin `_deviceId` se lee sin romper.

---

## 31. Decisiones de Implementación — D-1 + EX-1 (APK 0.6.1 fuera de Play Store, Sprint 2)

**Fecha:** 2026-09-06 (plan) · 2026-11-17/19 (implementación, prueba en dispositivo y cierre) · **Sprint:** 2

Origen: item D-1 (APK firmado → GitHub Releases + IzzyOnDroid; IzzyOnDroid descartado en D1-17) y EX-1 (exportar
backup/CSV en Android), aprobados por el arquitecto revisor y el PO en el chat del
Project DPM. D1-1..D1-8 son del plan (2026-09-06); D1-9..D1-14 salen de la primera
prueba en un teléfono real (2026-11-17) y de su segunda ronda (2026-11-18).

### D1-1 — `versionCode` / `versionName`

`versionCode` es un **contador secuencial único** en `build.gradle`:

| Build | versionCode | versionName | Estado |
|---|---|---|---|
| AAB v0.6.0 (jun-2026, pre-H-5) | 1 | `0.6.0` | Firmado, **nunca se sube** (no arranca: D1-9) |
| APK D-1 (post-H-5 + EX-1) | 2 | `0.6.1` | Release `v0.6.1` |
| AAB Play, rebuild post-H-5 | 3 | `0.6.1` | ✅ Internal testing desde 2026-11-25 (AAB-1, §32) |

El contador **no** es un mecanismo de continuidad entre canales: Play App Signing
re-firma con la clave de Google y el APK directo firma con `dacmos-pm`, así que
Android trata ambas instalaciones como apps incompatibles (migrar de canal exige
desinstalar). Es un **registro de secuencia de builds**, no un contrato de
compatibilidad. `versionName 0.6.1` identifica el build de cara a soporte; `0.6.0`
queda reservado al snapshot pre-H-5 que nunca se distribuye. Formato de datos
(H-5 sin bump de `BLOB_VERSION`, §30) e identidad de artefacto son capas distintas.

> **Nota 2026-11-25 (AAB-1, §32):** el párrafo anterior ya **no describe la realidad**. Play App Signing
> se configuró con `dacmos-pm` como clave de firma de la app (PEPK), así que Play y el APK de GitHub firman
> con el mismo certificado: pasar de GitHub a Play es una **actualización** (probado en teléfono, §32 A-5).
> El `versionCode` sí es ahora contrato entre canales: debe crecer de forma única en los dos.

**PWA:** `web/manifest.json` pasa de 0.5.1 a **0.6.1** (aprobado 2026-11-18). El
manifest lo comparten la PWA y la capa web del APK (el pie de Ajustes lee la
versión de ahí), así que debe coincidir con el artefacto Android. **No existe una
PWA 0.6.0.** La Extension sigue en 0.5.1: no se tocó (§23, versión por superficie).

### D1-2 — `assetlinks.json`: fuera de alcance

El fingerprint de `web/.well-known/assetlinks.json` es del keystore viejo
(`dacmos-dpm`), no del de release (`dacmos-pm`). No afecta a D-1: un WebView de
Capacitor no depende de Digital Asset Links para arrancar (el fallback a Custom
Tabs es exclusivo de TWA). Se resuelve en el gate de F7-A (hueco #1): listar
`dacmos-pm` y el fingerprint de Play App Signing, y retirar `dacmos-dpm` con una
nota de auditoría.

> **Nota 2026-11-25:** adelantado al Sprint 3 por decisión del PO (§32 A-6). Como la clave de firma
> de Play **es** `dacmos-pm`, basta un único fingerprint (`B9:3E:FD:CB…`).
>
> **Nota de auditoría 2026-11-25 (AAB-1b, `1e594c6`):** se retira `B0:A1:FC:98…DE:0D` (keystore viejo
> `dacmos-dpm`). Queda solo `B9:3E:FD:CB…E3:FC` (`dacmos-pm`). **No** se
> listan la clave de subida (`7C:1C…`), que nunca firma lo que se instala y listarla ampliaría quién puede
> asociarse al dominio, ni la clave que Google generó al crear la app (`A4:1F…`), que nunca firmó nada.
> La relación (`common.handle_all_urls`) no cambia; `common.get_login_creds` se decide en el gate de F7-A.
>
> **Corrección 2026-12-02 (DV-1):** esta nota decía que `dacmos-dpm` "nunca firmó nada distribuido", y no era
> cierto. `dacmos-dpm` firmó el APK publicado de v0.4.0 (vc 1). Ese APK se retiró de GitHub Releases el 2-dic-2026.
> Desde v0.6.0 (Capacitor), todo lo distribuido se firma con `dacmos-pm` (B9:3E). Ver "Historia de firmas por
> release" en §33.

### D1-3 / D1-6 — Encaje de documentación y commits

Renumeración mecánica previa: el orden físico era 28 (v0.5.1) → 27 (Referencias) →
29 → 30; se intercambiaron los **labels** sin mover contenido (27 = v0.5.1,
28 = Referencias) y se actualizaron la tabla de contenido y las referencias
cruzadas. Tabla de canales de §18 parcheada en sitio. Commits atómicos por tipo de
cambio: `feat(android)`, `fix(android)`, `chore`, `content(distribution)`,
`feat/fix(web)`, `docs`.

| Commit | Tipo | Contenido |
|---|---|---|
| `07dc866` | `feat(android):` | `versionCode 2` + `versionName 0.6.1` |
| `5b58423` | `fix(android):` | splash nativo con `launchAutoHide: true` (D1-9) |
| `8c9972d` | `chore:` | borrado de `twa-manifest.json` (D1-4) |
| `66adb53` | `feat(android):` | `DpmExportPlugin` + `allowBackup="false"` + `dataExtractionRules` (D1-10, D1-13) |
| `931b2c3` | `fix(web):` | canal único de exportación + confirmación del CSV (D1-10) |
| `d955c29` | `feat(web):` | sync oculto en nativo, banner y Almacenamiento con el riesgo real (D1-12, D1-13) |
| `a411ab1` | `fix(web):` | aviso del CSV: no abrirlo con apps que lo suban o analicen (D1-10) |
| `d3a5c14` | `chore:` | `web/manifest.json` a 0.6.1 (D1-1) |
| `1bb1934` | `content(distribution):` | `fastlane/metadata/**` es-ES / en-US / pt-BR |
| `242f7f7` | `fix(web):` | barra inferior tapada por los botones del sistema en Android (D1-15) |
| `b152ec6` | `fix(web):` | sin service worker dentro del APK (D1-16) |

### D1-4 / D1-8 — Cierre del canal TWA

`twa-manifest.json` eliminado tras un grep de todo el árbol (dos veces: 2026-09-06
y 2026-11-17): ningún workflow, script, `.gitignore`, `package.json` ni
`capacitor.config.ts` dependía de él. `docs/f4.6-keystore.md` lleva un banner de
obsolescencia y la metadata del keystore real.

### D1-5 — Credencial para publicar

`gh release create` usa un PAT **fine-grained** limitado a este repositorio con
`Contents: write` (y `Metadata: read` implícito). Nunca un PAT classic con scope
`repo` (mínimo privilegio). El PAT se revoca al terminar D-1 o al vencer.

### D1-7 — Toolchain

El build exige JDK 21. `android/gradle.properties` fija `org.gradle.java.home` a la
JetBrains Runtime de Android Studio (OpenJDK 21) desde `d7c4b4d`; `./gradlew` la
lee sin configuración extra. Es una ruta absoluta de una máquina → **T-2** en el
backlog (detección portable antes de llevar Android a CI). Build reproducible
bit a bit: atado a F-Droid main, fuera de alcance (IzzyOnDroid acepta el binario
firmado del desarrollador).

### D1-9 — Splash (hallazgo de la primera prueba en dispositivo)

Desde el shell inicial, `capacitor.config.ts` tenía `launchAutoHide: false` y el
código web nunca llama a `SplashScreen.hide()`: **la app nunca había arrancado en
un teléfono**, y el AAB v0.6.0 tampoco arranca. Decisión: `launchAutoHide: true` +
`launchShowDuration: 500` como definitivo para D-1 (no toca `web/`). Ocultar el
splash al terminar el init pasa al backlog como **UX-1**. Riesgo aceptado: posible
destello entre splash y primera vista (cosmético).

### D1-10 — EX-1: exportar backup y CSV en Android

En el WebView de Capacitor, `<a download>` sobre un blob no hace nada (no hay
`DownloadListener`), y fallaba en silencio. Sin backup, perder el teléfono es perder
el vault. Opción elegida: **plugin nativo propio y separado, `DpmExportPlugin`**,
con el selector "Guardar como" del sistema (Storage Access Framework,
`ACTION_CREATE_DOCUMENT`). Se descartaron `@capacitor/filesystem` +
`@capacitor/share` (dos dependencias, hoja de compartir en vez de "Guardar como",
copia intermedia en la app; contradice DA-2) y meter el método en `DpmKeyPlugin`
(mezcla E/S de archivos con la superficie criptográfica y agranda lo que hay que
auditar al tocar el plugin de claves).

Contrato (no negociable):

```
DpmExport.guardarArchivo({ nombre, mimeType: 'application/json' | 'text/csv', contenido })
  → resolve { guardado: true }    escrito en el destino elegido
  → resolve { guardado: false }   el usuario canceló el selector (no es error)
  → reject  EXPORT_MIME_NO_PERMITIDO | EXPORT_ESCRITURA_FALLIDA
```

- Solo escritura: sin lectura, sin parámetro de ruta, sin devolver la URI a JS.
- Lista blanca de 2 MIME; `OutputStream` en modo `"wt"` y cerrado siempre; nunca se
  registra `contenido` en Logcat. Sin permisos de almacenamiento (SAF no los pide).
- Web: `web/src/platform.js` (`esPlataformaNativa()`, vía `window.Capacitor`: la PWA
  no tiene bundler). Se usa **solo** para decidir qué se muestra y qué canal de
  salida se usa, **nunca como control de seguridad**. `_descargarArchivo` en
  `settings.js` es el canal único: en nativo va por el plugin (aviso de éxito,
  error con su código, cancelar sin aviso); en el navegador sigue con `<a download>`.
- **CSV en Android: disponible**, por el mismo canal, con **confirmación
  obligatoria en ambas plataformas**: el archivo va sin cifrar; guardarlo solo
  donde el usuario controle, borrarlo al terminar y **no abrirlo con apps que lo
  suban o lo analicen (asistentes de IA, visores en la nube)**. Esto último sale
  de la prueba en dispositivo: el visor de archivos del teléfono ofrecía un
  asistente de IA sobre el CSV.
- Importar: `<input type="file">` funciona en Capacitor (su `WebChromeClient`
  implementa `onShowFileChooser`); no hizo falta un segundo método nativo.
- Guardar el backup en Drive **por elección del usuario** con el selector es
  compatible con zero-knowledge: el archivo va cifrado y el usuario decide cuándo y
  qué se guarda. No es sincronización (D1-12).

### D1-11 — Biometría sin huella registrada

La fila "Desbloqueo biométrico" solo aparece con `BIOMETRIC_STRONG` disponible
(`CryptoObject` exige clase 3; el rostro de algunos teléfonos es clase 1). El
comportamiento es correcto. El puente de `isAvailable()` devuelve solo un booleano,
así que no se amplía `DpmKeyPlugin` por un texto: el mensaje "registra una huella"
va al backlog como **UX-BIO-1**, y la ficha y las notas de versión aclaran que hace
falta una huella registrada.

### D1-12 — Sincronización oculta en Android

Google bloquea OAuth en WebViews embebidos (`disallowed_useragent`) y el popup de
MSAL no es fiable ahí. Aunque funcionara, el sync LWW sin los guards de **SG-1** no
se habilita en una plataforma nueva. En nativo: la sección de sincronización de
Ajustes no se renderiza (queda una fila "llegará en una versión futura") y el setup
no ofrece "Restaurar desde tu nube" (mismo OAuth + sync; extensión confirmada por el
arquitecto el 2026-11-18). Consecuencia comunicada en la ficha: para pasar un vault
existente a Android, exportar el backup cifrado desde la PWA o la Extension e
importarlo en la app. Backlog: **SY-1** (sync en Android con OAuth nativo), depende
de SG-1.

### D1-13 — Aviso de "7 días" y copias del sistema

- El aviso de evicción (riesgo de navegador tipo ITP) no aplica al IndexedDB del
  WebView, que vive en el directorio de datos de la app. En nativo se muestra el
  riesgo real (desinstalar, borrar datos, perder o cambiar el teléfono) con enlace a
  Exportar, con la misma lógica de descarte (`bannerPersistenciaVisto`); la fila de
  Almacenamiento usa el mismo mensaje.
- `android:allowBackup` venía en `true` (plantilla de Capacitor). Con `targetSdk 36`
  (≥ 31), `allowBackup="false"` solo corta la copia a la nube, **no** la
  transferencia al migrar de teléfono. Decisión: `allowBackup="false"` (Android
  ≤ 11) **más** `android:dataExtractionRules` (Android 12+) con
  `res/xml/data_extraction_rules.xml`, que excluye todos los dominios (`root`,
  `file`, `database`, `sharedpref`, `external` y los `device_*`) en `cloud-backup`
  y en `device-transfer`. El IndexedDB del WebView vive bajo `app_webview/`, dentro
  de `root`. Razón: un gestor zero-knowledge no puede tener un flujo de datos a un
  tercero que no declara, y esa restauración no sería fiable (la llave biométrica
  del Keystore no viaja).
- **Costo (comunicado en la ficha, las notas y el banner):** al cambiar de teléfono,
  el vault solo pasa con un backup exportado.
- **Verificación:** estática ✅ (`allowBackup=false` y `dataExtractionRules`
  presentes en el manifest empaquetado del APK). En el teléfono: **no probada** (ni
  `bmgr backupnow` ni la transferencia al migrar de teléfono); se corre la próxima
  vez que haya un teléfono conectado por USB. Riesgo residual no probado:
  herramientas de migración del fabricante (p. ej., Smart Switch).

### D1-14 — Procedimiento de build y DoD de Android

Procedimiento obligatorio para todo APK/AAB:

1. `npx cap sync android` (los assets empaquetados estaban en la versión de junio,
   pre-H-5, cuando se descubrió).
2. Comparar el hash de `web/src/crypto/engine.js` con el de
   `android/app/src/main/assets/public/src/crypto/engine.js`; si difieren, no se
   compila.
3. `./gradlew assembleRelease` (o `bundleRelease`) y verificar firma, `versionCode`
   y `versionName` del artefacto.
4. *(Desde 0.6.5, §34.)* Sobre el APK que entrega cada canal: `aapt2 dump permissions`
   no muestra `android.permission.INTERNET`, y `assets/public/index.html` tiene la meta
   CSP del APK y no carga `accounts.google.com`. El paso 1 ya la aplica (hook
   `capacitor:copy:after`) y el build falla si falta (`verificarCspApk`).

A la DoD general (`docs/scrum/README.md`) se agrega: **todo item que toque Android
se da por terminado solo tras una prueba de humo en un dispositivo físico, con
checklist registrado en el standup.** Es la corrección de proceso de D1-9. Cuando se
resuelva T-2, el sync y la verificación del hash van al mismo script.

**Ampliación (2026-11-19, tras D1-16):** la prueba en el teléfono cubre los **dos
caminos de instalación** —limpia (desinstalar e instalar) y **actualización**
(instalar encima de la versión anterior)— y en ambos se verifica algo que solo trae
el build nuevo (un texto o el pie de versión). Para el camino de actualización se usa
un build intermedio con un marcador temporal sin commitear (p. ej., el pie
`0.6.1-B`), firmado con la misma llave: A limpia → B encima (aparece el marcador) →
final encima de B (desaparece; reabrir sin bucles).

### D1-15 — Barra inferior bajo los botones del sistema (edge-to-edge)

Con `targetSdk 36`, Android dibuja la app también bajo la barra de navegación del
sistema, y el WebView puede informar `env(safe-area-inset-bottom)` = 0. La barra
inferior quedaba tapada por los botones ◁ ○ |||. Arreglo solo de CSS (`242f7f7`):
`--safe-bottom` usa primero `--safe-area-inset-bottom`, que inyecta el plugin
`SystemBars` (núcleo de `@capacitor/android`, no es una dependencia npm nueva), y si
no existe, `env()` como antes; la altura de la barra suma ese margen
(`box-sizing: border-box`). En el navegador no cambia (verificado con Puppeteer en
viewport móvil).

### D1-16 — Sin service worker dentro del APK

**Hallazgo (2026-11-19, confirmado en el teléfono):** `app.js` registraba el service
worker de la PWA también en Capacitor. Ese SW carga Workbox desde
`storage.googleapis.com` y sirve scripts y estilos con CacheFirst; su `SW_DEPLOY_ID`
solo se inyecta en `deploy-pwa.yml`, así que en el APK era siempre `'dev'`. Al
actualizar el APK instalándolo encima, el WebView seguía sirviendo el JS/CSS de la
versión anterior, incluido `engine.js`; solo una instalación limpia traía el código
nuevo. Rompía la premisa de que el APK firmado es el código que corre.

**Decisión (arquitecto, 2026-11-19): opción (a).** En nativo (`esPlataformaNativa()`)
no se registra el SW; se desregistra cualquier registro existente, se borran las
cachés `dacmos-*` y se recarga **una sola vez** si había un SW controlando la página
(marca en `sessionStorage`; si no está disponible, no recarga). En el APK los
archivos ya van firmados dentro de la app: el SW no aporta nada offline y añadía una
caché que escondía el código real y un CDN sin firmar.

- **Prohibido limpiar desde Android** (`WebStorage.deleteAllData()` o similar): borra
  IndexedDB, que es donde está el vault. La limpieza usa solo Cache Storage y la API
  de registros del SW.
- Sin "kill switch" en `service-worker.js`: el único teléfono afectado era el de
  pruebas del PO (el APK no se había distribuido) y se resolvió con una instalación
  limpia.
- Se descartó (b), un `SW_DEPLOY_ID` propio en el build de Android: mantenía la
  dependencia externa y sumaba un paso de build que hay que recordar.
- La DoD de EX-1 sigue valiendo: el export exitoso prueba que corría el JS nuevo (el
  viejo no tenía camino al plugin) y la ida y vuelta fue con instalación limpia. Se
  invalida solo la comprobación del 18-nov "APK instalado encima → texto nuevo".
- **La PWA 0.6.1 se desplegó dos veces** (`d3a5c14` y `b152ec6`): el segundo deploy
  solo cambia el comportamiento en nativo y CSS sin efecto en el navegador.
- Fuera de D-1: la PWA en producción también carga Workbox con `importScripts` desde
  el CDN de Google, sin verificación de integridad posible → **SW-1** en el backlog.

### D1-17 — Canal fuera de Play Store: GitHub Releases (IzzyOnDroid descartado)

**Hallazgo (2026-11-19, al preparar la solicitud):** el repositorio de IzzyOnDroid en
GitLab está archivado (las solicitudes pasaron a Codeberg) y su App Inclusion Policy
(`izzyondroid.org/docs/general/AppInclusionPolicy/`, consultada el 2026-11-19) abre con
*"We are strongly opposed to apps which are fully or in part created by generative AI
tools."* Solo admite texto de LLM en la documentación (*"the code itself should be free
of it"*) y usos de solo lectura (investigación, depuración, consultas). Además: *"Any lack
of transparency discovered by us, can lead to the project being degraded to rejected
state."*

**Decisión (arquitecto y PO, 2026-11-19):** DPM queda fuera de esa política (su código
lo implementa Claude Code a partir de una arquitectura aprobada por un humano). No se
presenta la solicitud: ni declarándolo (sería pedir una excepción a una regla publicada)
ni sin declararlo (sería ocultarlo). Declarar cómo se desarrolla DPM puede cerrar de
forma permanente los canales con una regla así; se acepta, porque esconderlo es
incompatible con un producto cuyo argumento central es la confianza.

- **D-1 se cierra con la Release `v0.6.1`.** DoD reformulada: *canal fuera de Play:
  GitHub Releases, con APK firmado, SHA-256 del archivo y huella SHA-256 del certificado
  de firma publicados en las notas de la Release.* Sin una tienda que verifique, el
  usuario necesita con qué comprobar que el APK es el nuestro (la Release `v0.6.1` ya
  publica ambos valores).
- **`fastlane/metadata` se mantiene** tal cual (formato estándar de F-Droid), sin ícono
  ni capturas hasta que exista un canal destino.
- **Obtainium** se documenta como herramienta de terceros (no canal oficial) en la guía
  de usuario y el README, con cómo verificar la huella del certificado. La garantía real
  es de Android: rechaza una actualización firmada con otra llave.
- **Transparencia:** el README explica cómo se desarrolla DPM (tres roles: responsable
  del proyecto, humano, que decide, aprueba y prueba; arquitecto revisor, IA; implementador,
  IA; diseño asistido por IA y aprobado por una persona, implementación solo de lo aprobado,
  pruebas humanas en dispositivo, Web Crypto nativa, código abierto, auditoría externa
  prevista para v1.0). Corregido el 2026-11-19: la primera versión decía "arquitectura
  humana", inexacto, porque la arquitectura la propone una IA y la aprueba una persona.
- **Desde `v0.6.3` (2026-12-02)**, el APK de la Release es el universal que genera Play Console del mismo AAB, no un
  build local: ver "Canal GitHub Releases: el APK sale del AAB de Play" en §33.
- **DIST-1** (spike, prioridad baja, después de SW-1): evaluar otros canales (F-Droid
  principal, ligado a T-2 porque compila desde el código; Accrescent y otros) revisando
  la política de IA de cada uno.

### Verificación de EX-1

- Smoke test local de la PWA (navegador y nativo simulado): navegador igual que
  antes salvo la confirmación del CSV; en nativo, el plugin recibe el MIME correcto.
- **DoD en un Samsung real con datos inventados (2026-11-18):** (1) exportar backup
  → selector → guardado en Descargas y en Google Drive → aviso de éxito ✅;
  (2) cancelar el selector sin error ✅; (3) ida y vuelta desinstalar → instalar →
  crear vault → importar: credenciales y código TOTP correctos ✅; (4) CSV con
  confirmación, legible ✅; (5) PWA tras el deploy, en escritorio y en el navegador
  del teléfono: pie 0.6.1, backup igual que antes, CSV con la confirmación nueva,
  sincronización y "Restaurar desde tu nube" visibles ✅.
- ~~APK final (tras el cambio a 0.6.1 del manifest): instalado encima, arranca, pie
  0.6.1, aviso del CSV con el texto nuevo ✅.~~ **Invalidado (D1-16):** con el SW
  dentro del APK, instalar encima no demostraba qué código corría.
- **APK final (`b152ec6`), prueba A/B (2026-11-19):** A con instalación limpia →
  barra completa, aviso del CSV con los asistentes de IA, export de backup ✅, pie
  0.6.1; B (marcador `0.6.1-B`) encima de A → aparece el marcador ✅; A encima de B →
  desaparece, reabrir sin bucle ✅; PWA en incógnito tras el redeploy: el SW se sigue
  registrando ✅.
- 0 dependencias nuevas; `engine.js` y `DpmKeyPlugin` sin cambios.

---

## 32. Decisiones de Implementación — AAB-1 + SW-1 (Play internal track y Workbox propio, Sprint 3)

**Fecha:** 2026-11-25 · **Sprint:** 3 · Gate cerrado por el arquitecto revisor en el chat del Project DPM;
opción de firma elegida por el PO.

### AAB-1 — AAB vc 3 / 0.6.1 en el internal track de Play

#### A-1 — Play App Signing con `dacmos-pm` como clave de firma de la app (opción B)

| Opción | Estado | Razón |
|---|---|---|
| A — clave generada por Google; `dacmos-pm` solo como clave de subida | Descartada | Play y GitHub firmarían con certificados distintos: migrar de canal exigiría desinstalar y perder la bóveda local |
| **B — `dacmos-pm` subida a Google como clave de firma (PEPK) + clave de subida nueva `dacmos-upload`** | ✅ Aprobada (PO) | Mismo certificado en los dos canales → actualización cruzada; la clave de subida se puede resetear si se pierde |

- Coste aceptado: Google custodia una copia de `dacmos-pm`. Es la misma clave que firma el APK de GitHub,
  así que la confianza en ese canal pasa a depender también de la custodia de Google.
- La elección solo es reversible **antes** del primer release en pruebas abiertas o producción.
- Al crear la app, la consola ya había generado una clave propia (install base 0 %, sin releases).
  Se reemplazó con *Change key → Provide a copy of your app signing key* (PEPK con cifrado RSA-AES).
- Huellas en Play (SHA-256): firma de la app `B9:3E:FD:CB:…:F0:1C:E3:FC` (`dacmos-pm`);
  subida `7C:1C:DB:5A:…:8C:B7:AD:94` (`dacmos-upload`). Coinciden con los keystores locales.

#### A-2 — Firma por artefacto con guard fail-closed en `build.gradle`

Un solo build type no permite firmar distinto por tarea, así que la elección va por propiedad de Gradle:

- AAB: `./gradlew bundleRelease -Pdpm.signing=upload` → firma con `dacmos-upload`.
- APK: `./gradlew assembleRelease` (sin la propiedad) → firma con `dacmos-pm`.
- El build **falla** en vez de caer a un valor por defecto: AAB de release sin la propiedad, propiedad
  con valor distinto de `upload`, `assembleRelease` con la propiedad, o faltan las claves `UPLOAD_*`
  en `local.properties`. La config `upload` solo se define al pedirla.
- Probado en seco (`./gradlew -m`) en los 5 casos antes del build real. Commit `78ad1a9`.

#### A-3 — Verificación del artefacto antes de subirlo

`npx cap sync android` + hash de `engine.js` igual en `web/` y en los assets (D1-14);
`keytool -printcert -jarfile app-release.aab` debe mostrar la huella de **subida**, nunca `B9:3E`.
versionCode 3 / versionName 0.6.1 en el manifest fusionado. SHA-256 del AAB subido:
`549458c6a30c1a71e16832b31caa7ad4721b8e3ea6dc884d96bcfdb9247dd4dd`.

El único aviso de Play (falta el archivo de desofuscación) no aplica: `minifyEnabled false`.

#### A-4 — Publicación

Internal testing, 1 lista de testers (solo el PO). Nombre temporal "(unreviewed)" hasta completar la
ficha. La primera publicación tardó en propagarse ("No se encontró el elemento" mientras tanto).

> **Antes de producción:** las cuentas personales nuevas deben pasar por **pruebas cerradas con al
> menos 12 testers durante 14 días seguidos** antes de poder solicitar producción. Es trabajo de PO,
> no de dev; queda en el backlog (PS-2).

#### A-5 — Verificación en dispositivo (DoD de Android)

- **Actualización** sobre el APK vc 2 de GitHub, sin desinstalar: antes vc 2, instalador
  `com.google.android.packageinstaller`; después vc 3, instalador `com.android.vending`, mismo
  certificado `b93efdcb…e3fc` (`apksigner` sobre el `base.apk` extraído), `firstInstallTime` sin cambio,
  la bóveda se desbloquea ✅. Play entrega *splits* (idioma, densidad) y añade su *Source Stamp*: esperado.
- **Instalación limpia** desde Play en un segundo teléfono sin DPM previo: instala y arranca ✅.

#### A-6 — `assetlinks.json`

Se adelanta al Sprint 3 (antes en el gate de F7-A, D1-2): un único fingerprint, `B9:3E:FD:CB…`,
y retirar el del keystore viejo con nota de auditoría. ✅ **Hecho 2026-11-25** (`1e594c6`, deploy propio,
separado del de SW-1). Verificado en producción: `curl -I` → `200` + `Content-Type: application/json`
(no lo captura la regla catch-all de `_redirects`); la API `digitalassetlinks.googleapis.com/v1/statements:list`
devuelve un único statement con `B9:3E`; `pm get-app-links`: **N/A**, el manifest no declara intent filters
con `autoVerify`. Detalle de la retirada en §31 D1-2.

#### A-7 — Verificación de desarrolladores de Android (DV-1, backlog)

Google exige registrar paquete y clave de firma para instalar apps fuera de Play en algunos países
(Brasil, Indonesia, Singapur y Tailandia desde septiembre de 2026). Afecta al APK de GitHub. Va al
backlog como **DV-1**, sin fecha.

### SW-1 — Workbox servido desde el propio dominio (✅ implementado 2026-11-26)

| Opción | Estado | Razón |
|---|---|---|
| **Vendorizar Workbox 7.0.0** con hashes verificados | ✅ Aprobada | Mismo comportamiento que hoy, sin CDN de terceros |
| Service worker propio sin Workbox | Descartada | Reescribe precache, rutas y expiración: más superficie y más riesgo para el mismo resultado |
| SRI en `importScripts` | No aplica | `importScripts` no admite integridad |

Contrato:

- Paquetes `workbox-sw`, `-core`, `-precaching`, `-routing`, `-strategies`, `-expiration` 7.0.0
  obtenidos con `npm pack` y comparados con `dist.integrity` del registro. Solo los `.prod.js` + el
  loader, sin `.map`, en `web/libs/workbox-v7.0.0/`, con `SHA256SUMS`.
- `deploy-pwa.yml` corre `sha256sum -c` antes de desplegar: si un archivo cambia, no hay deploy.
- `importScripts` local + `workbox.setConfig({ modulePathPrefix, debug: false })`.
- `web/_headers`: quitar `https://storage.googleapis.com` de `script-src` y `worker-src`; actualizar los
  comentarios. Verificar con `curl -I` en un deploy de preview.
- DoD incluye una prueba negativa (hash alterado → el CI no despliega). Sin bump del manifest.
- El bypass de desarrollo de §20 (`ENTORNO_DEV`) **no** entra en SW-1: es el item SW-DEV.

#### Añadidos aprobados en el gate (2026-11-26)

- **`.gitattributes`** con `web/libs/** -text`: con `core.autocrlf=true`, un checkout en Windows convertiría
  los archivos a CRLF y `sha256sum -c` fallaría en local. Verificado con un clon nuevo en Windows.
- **`LICENSE`** de Workbox (MIT) en `web/libs/workbox-v7.0.0/`: la licencia exige conservar el aviso. No es
  código y no entra en `SHA256SUMS`.
- **`deploy-pwa.yml` despliega con `--branch=${{ github.ref_name }}`** (antes `--branch=main` fijo). Desde
  `main` sigue siendo producción; un `workflow_dispatch` desde otra rama crea un preview en
  `<rama-saneada>.dacmos-pm-pwa.pages.dev` (`feature/sw-1` → `feature-sw-1`). Cierra un riesgo previo: un
  dispatch desde cualquier rama publicaba en producción. Rama de producción del proyecto de Pages: `main`
  (verificado). El origen de los previews **no** se registra en los OAuth de Google ni de Microsoft: el
  sync no funciona en previews, a propósito.

#### Verificación

| Prueba | Resultado |
|---|---|
| Integridad de los paquetes | sha512 de cada `.tgz` = `dist.integrity` del registro; los 6 archivos idénticos byte a byte a los del CDN |
| Local, con la CSP de producción (Chrome headless) | SW `activated`, 16 entradas precacheadas (incluida `offline.html`), página controlada, navegación offline |
| Negativa local | Un byte alterado → `sha256sum -c` sale con 1 |
| **Actualización en el preview** (SW viejo con Workbox del CDN → SW-1, mismo alias `preview-sw1`) | Banner de actualización; el SW nuevo queda en *waiting* hasta el clic; tras el clic, activo y controlando, sin *waiting*; cachés del deploy anterior borradas; navegación offline; 0 peticiones a `googleapis.com`; los 6 archivos de Workbox desde `/libs/workbox-v7.0.0/` |
| **Negativa en el CI** (rama descartable con un byte alterado en `workbox-routing.prod.js`) | Paso "Verificar hashes" `failure`; "Inyectar SW_DEPLOY_ID" y "Deploy" `skipped`; el alias de esa rama no existe (404) |
| Producción tras el merge (`600ed5b`) | `curl -I /libs/workbox-v7.0.0/workbox-sw.js` → `200` + `application/javascript` + `nosniff`; CSP `script-src 'self' https://accounts.google.com`, `worker-src 'self'`; SW activo con cachés `600ed5b`; sin peticiones a `googleapis.com` |

Las ramas descartables (`preview-sw1`, `ci-negativa-sw1`) se borraron al terminar.

### P-100 — Automatic protection de Play apagada · vc 4 / 0.6.1 (2026-11-26)

Play Console tenía activa **Automatic protection** ("Installer check"). Play inyecta código propio en el AAB
que firma (paquete `com.pairip`: arranque y comprobación de licencia). Verificado: el `base.apk` de vc 3
servido por Play lo contiene; el AAB subido y el APK de GitHub, no.

| Decisión | Razón |
|---|---|
| **Apagarla a nivel de app** (Protected with Play → Automatic protection settings), no por release | Puede exigir conexión tras un tiempo sin ella: un gestor local-first no puede negarse a abrir la bóveda sin red (disponibilidad). Es código de terceros ofuscado, imposible de revisar, dentro de un gestor zero-knowledge, y choca con "código abierto y verificable". Incluye telemetría hacia Google. No protege nada en una app gratuita y MIT. Un falso positivo cierra la app |
| Recomendación de Google de no publicar versiones sin protección | No aplica: está pensada para apps de pago o con monetización |
| **vc 4 / 0.6.1** sin la protección, compilado desde `main` **sin SW-1** (`6465106`) | El binario de las pruebas cerradas (PS-2) debe tener el mismo código que vc 2 y vc 3: una sola variable. Entre vc 3 (`78ad1a9`) y `6465106` solo cambió `web/.well-known/assetlinks.json`, que no corre en nativo |
| PS-2 arranca con vc 4 | vc 3 ya salió de Play con la protección |

DoD de vc 4: actualizar de vc 3 (Play) a vc 4 (Play) sin desinstalar, bóveda que se desbloquea y
`versionCode=4`; `apksigner` sobre `base.apk` da `B9:3E`; `com.pairip` ausente; en el segundo teléfono,
actualizar del APK vc 2 de GitHub a vc 4 de Play sin desinstalar, con la bóveda intacta; abrir la bóveda en
modo avión.

Registro de developer verification: `B9:3E` registrada; claves ajenas retiradas o documentadas.

#### Verificación del binario que entrega Play (vc 4, 2026-11-26)

`base.apk` sacado de los dos teléfonos (A33 y S25, idéntico entre sí) frente al AAB propio de `6465106`:

| Parte | Resultado |
|---|---|
| `classes.dex` | Idéntico (7.229.320 bytes); sin `com/pairip` |
| `assets/public/**` (62 archivos, la capa web: cifrado, UI, sync) | **Los 62 hashes idénticos**, incluido `src/crypto/engine.js` |
| `assets/capacitor.config.json`, `capacitor.plugins.json`, `native-bridge.js` | Idénticos |
| `assets/dexopt/baseline.prof(m)` (solo en el APK) | Son los perfiles de ART del propio AAB (metadatos que Play coloca en el APK): mismos hashes |

El `engine.js` empaquetado es el blob de git de `6465106` **con CRLF**: sin los retornos de carro, el hash
coincide con el blob (`a6eb1ac0…`). Viene de compilar en Windows con `core.autocrlf=true` (`cap sync` copia
la copia de trabajo). No cambia el comportamiento, pero un build del mismo commit en Linux daría otros hashes
en los assets: dato para la build reproducible (T-2).

AAB-1b, reconfirmado el mismo día: `assetlinks.json` → `200` + `Content-Type: application/json` + `nosniff`
(en Pages una ruta inexistente también da `200`, con `text/html`: el `Content-Type` es lo que cuenta);
`statements:list` → un statement, `co.dacmosgroup.dpm` con `B9:3E`.

**Corrección (T-2, 2026-11-26, `958dbe1`):** `.gitattributes` con `web/**/*.js text eol=lf` y
`src/**/*.js text eol=lf` (antes de `web/libs/** -text`, que conserva bytes fijos). Los blobs ya eran LF: no
cambió ningún archivo en git; solo la copia de trabajo de Windows. Verificado tras `cap sync`: `engine.js`
`a6eb1ac0…` en el blob, en la PWA de producción y en los assets del APK. **Los APK publicados hasta vc 4
(GitHub vc 2, Play vc 3 y vc 4) llevan los `.js` con CRLF:** su hash se compara con el del repo quitando los
CR. Siguen con CRLF en la copia de trabajo los archivos no `.js` de `web/` (CSS, HTML, JSON, SVG,
`_headers`, `_redirects`): fuera del alcance aprobado, pendiente en T-2.

### SC-1 — MSAL vendorizado con procedencia verificable (✅ 2026-11-26)

**Qué estaba mal.** `web/libs/VENDORED.md` decía que `msal-browser.esm.min.js` (entró en `bbddbdc`, F4.3,
2026-05-30) venía de `npm pack @azure/msal-browser@3.30.0` → `dist/msal-browser.esm.min.js`. Ese archivo no
existe en el paquete, y el SHA-256 documentado (`3FD8427C…`) era el de una copia con CRLF de Windows, no el del
blob que se despliega (`827dca96…`). El archivo corre en cada arranque, en el mismo origen que la bóveda
(`app.js:14` → `auth/microsoft-auth.js:18`, `inicializarMsal()` en `app.js:54`; también `blank.html:26`), para
todos los usuarios de la PWA y dentro del APK. Que un bundle minificado "no parezca malicioso" no prueba nada.

**Cómo se resolvió.** La receta real estaba en este documento (F4.3, "bundle ESM local de MSAL"):
`esbuild dist/index.mjs --bundle --format=esm --platform=browser --minify` dentro del paquete. Con
`@azure/msal-browser@3.30.0` y `@azure/msal-common@14.16.1` del registro, **esbuild de 0.27.2 a 0.28.0 genera el
archivo de producción byte a byte** (318.971 bytes, `827dca96…`); 0.27.0/0.27.1 y 0.28.1/0.28.2 dan otro. El
archivo era legítimo; lo que fallaba era la documentación.

| Decisión (gate, 2026-11-26) | Razón |
|---|---|
| **Opción B: fijar la receta y recompilar en el CI** | Con la reproducción, el archivo ya es verificable. La opción A (UMD `lib/msal-browser.min.js` del paquete, 307 KB) obligaba a tocar el código de auth y a cambiar de build: riesgo de regresión sin ganancia de procedencia |
| esbuild **0.27.2** (no 0.28.0) | Mismo archivo; es la única versión del rango fuera de GHSA-g7r4-m6w7-qqqr (bajo: servidor de desarrollo en Windows, que la receta no usa). `npm audit` de la receta: 0 |
| Versión de MSAL sin cambios (3.30.0) | `npm audit`: 0. Salir de la rama 3.x es un item aparte (SC-3) |
| Recompilación fuera del deploy | `deploy-pwa.yml` solo hace `sha256sum -c --strict` de `web/libs/SHA256SUMS`, sin `npm`. La recompilación vive en `verify-vendored.yml` |

**Cómo queda verificado.**

- `tools/vendor/msal/`: `package.json` + `package-lock.json` con versiones exactas (integridad del registro),
  `verify.sh` (recompila y compara con `web/libs/SHA256SUMS` y con el archivo del repo) y README.
- `verify-vendored.yml`: en push o PR que toque `web/libs/**`, `tools/vendor/**` o el propio workflow, y con
  `workflow_dispatch`. `npm ci --ignore-scripts` (esbuild funciona sin postinstall: toma el binario del paquete
  opcional de la plataforma) y `verify.sh`. Sin secretos ni deploy.
- `web/libs/SHA256SUMS` (MSAL, LF) y `LICENSE-msal-browser` (MIT). `VENDORED.md` corregido con la receta, las
  versiones probadas y las integridades.

| Prueba | Resultado |
|---|---|
| Local (Windows), `npm ci --ignore-scripts` + `verify.sh` | OK, `827dca96…` |
| CI `ubuntu-latest` (`feature/sc-1`) | Los 5 pasos `success`: esbuild es determinista entre Windows y Linux |
| Negativa en el CI (rama descartable, receta sin `--minify`) | "Recompilar y comparar" `failure`; los hashes del repo y la instalación, `success`. Rama borrada |

**Inventario de terceros vendorizados** (alcance de SC-1): solo `web/libs/`: Workbox 7.0.0 (`SHA256SUMS` de su
carpeta) y MSAL 3.30.0 (`web/libs/SHA256SUMS` + recompilación). La Extension (`src/`) no tiene ninguno.
Capacitor (`native-bridge.js` y los plugins del APK) llega por npm con `package-lock.json`. Sin fuentes ni `.wasm`.

**Regla de evidencia de CI (arquitecto, 2026-11-26).** Toda prueba de CI se registra como **run concreto**:
ID o enlace y estado. Que no aparezcan fallos no prueba nada: una prueba que no corrió se ve igual que una que
pasó. En SC-1 pasó de verdad: al subir dos ramas nuevas en un solo push, GitHub disparó el workflow solo en
una, y `workflow_dispatch` no existe hasta que el workflow está en `main`.

**Lo que deja ver (items propuestos, con gate):** SC-2, cargar MSAL solo al usar OneDrive y nunca en nativo
(mínimo privilegio); SC-3, spike para salir de MSAL 3.x.

#### Lección: el pipeline viaja con la rama

La configuración de CI se versiona con el código. Probar un commit viejo ejecuta **su** workflow viejo: la
rama `preview-sw1` planteada sobre el `main` anterior habría desplegado a producción con `--branch=main`, y su
paso de hashes habría fallado por no existir aún la carpeta vendorizada. Regla: **un cambio de workflow va
en un commit aparte y antes de lo que depende de él** (aquí `b064a6a`, con SW-1 rebaseado encima).

## 33. Decisiones de Implementación — Sprint 5

### IMP-1 — fusión por credencial al importar un backup

**Problema (integridad de datos):** en el Caso 2 de `importarVaultBackup`, para un mismo `id` ganaba siempre la
versión del backup: una edición hecha después de exportarlo se perdía sin aviso al importar. Visto al revisar el
código por el feedback de un tester de PS-2 (2026-12-01).

**Decisiones del gate (arquitecto, 2026-12-01):**

- **Regla (a), por credencial, con `modificado`**, descrita en §6 ("Backup cifrado"). Se descartó "gana siempre la
  local" porque en Android la importación hace de sync manual: quien edita en la Extension y lleva el backup a un
  teléfono con una copia vieja perdería las ediciones nuevas (T2).
- **Módulo puro `fusion.js` por fork, sin imports** (mínimo privilegio): no puede leer el storage ni la clave de
  sesión, y eso lo garantiza la estructura, no la disciplina. Fila nueva en la tabla de forks y sección 6 de
  `verify-crypto-sync.sh` (idéntico byte a byte, sin imports, API surface, `engine.js` lo usa).
- **Mensaje de éxito con tres conteos** (agregadas / actualizadas / conservadas), sin diálogo previo, en formato
  "Etiqueta: número" (evita problemas de plural en los tres idiomas). "Conservadas" cuenta solo los conflictos que
  ganó el dispositivo.
- **Casos 1 y 3 sin cambios.** El comentario de la validación de schema decía "filtrar silenciosamente" y el código
  rechaza el backup entero: se corrigió el comentario en los dos forks.
- **Release de la Extension con el próximo de CWS**, no como hotfix.

**Tests:**

- Permanente: `tests/resolver-fusion.test.mjs` (`node:test` + `node:assert`, sin dependencias), T1–T6 y el orden
  del resultado contra **los dos forks**. `npm test` = `node --import ./tests/hooks/esm-format.mjs --test
  "tests/**/*.test.mjs"`: el glob separa los tests permanentes de los scripts temporales.
- Hook `tests/hooks/esm-format.mjs`: el `package.json` raíz declara `"type": "commonjs"` y ni `src/` ni `web/`
  tienen uno propio, así que hace falta forzar el formato ESM. Usa `module.registerHooks` (desde Node v22.15.0;
  `module.register` está deprecado desde v24.15.0) → `"engines": { "node": ">=22.15.0" }`.
- Temporal: `tests/imp1-verify.mjs` (patrón de H-5), los Casos 1–3 de punta a punta con el motor real y el storage
  simulado, incluida una fecha del backup > ahora + 24 h. Se elimina al cerrar IMP-1.
- Comprobado que los tests detectan errores: con la regla alterada en un fork fallan 2 tests; con un import en
  `fusion.js`, `verify-crypto-sync.sh` falla.

**CI:** `deploy-pwa.yml` pasa de `ubuntu-latest` a `ubuntu-24.04`, sin `setup-node` (fija el Node de la imagen sin
sumar una acción de terceros); el chequeo de versión del deploy sigue en 22.12, que es lo que necesita wrangler.
`fusion.js` entra en el precache del service worker; `scripts/check-precache.sh`, que corre en el deploy, falla si
falta.

**Riesgos aceptados:** relojes desfasados entre dispositivos (margen de 24 h, suposición del arquitecto) y la
limitación de los borrados (§6).

### IMP-2 — mensajes de error de importación con causa visible

**Origen:** un tester de PS-2 (Android, vc 6) recibió el mensaje genérico "Error al importar el backup." al
restaurar. Con un backup normal el motor no falla (se reprodujo con el `engine.js` real); la causa estaba en el
archivo o en un error que la pantalla no traducía.

**Decisión (arquitecto, 2026-12-01; UX en el handler, fuera del gate):**

| Causa | Código | Texto (ES) |
|---|---|---|
| No se puede leer el archivo | `IMPORT_ARCHIVO_ILEGIBLE` (propio de la UI) | "No se pudo leer el archivo. Si está en Drive u otra nube, descárgalo primero a este dispositivo e inténtalo de nuevo." |
| No es JSON, o no es un objeto | `BACKUP_INVALIDO` | texto existente de backup no válido |
| Alguna credencial no cumple el schema | `BACKUP_CREDENCIALES_INVALIDAS` | "El backup contiene credenciales dañadas; no se importó nada." |
| Formato más nuevo (backup o vault local) | `VAULT_VERSION_INCOMPATIBLE:*` | "Esta versión de la app no puede abrir estos datos porque usan un formato más nuevo. Actualiza la app e inténtalo de nuevo." |

- El texto (d) dice qué hacer y no de dónde viene el error: el motor usa el mismo código para el backup y para el
  vault local, y en los dos casos la acción es la misma.
- **No registrar objetos de error en handlers de import/export.** En V8, el `SyntaxError` de `JSON.parse` incluye un
  fragmento del texto; si alguien elige el CSV exportado (en claro), traería contraseñas. Por eso la lectura y el
  parseo se envuelven y se reemplazan por un código propio, la UI solo compara códigos y nunca muestra el texto del
  error, y se quitó el `console.error` del handler de la PWA. La higiene del resto de los logs de la UI es LOG-1.
- Mismo mapeo en la PWA y en la Extension; la Extension suma el texto de contraseña distinta, que no tenía.
  `engine.js` no cambia.
- Criterios T1–T6; T2 se prueba con un **build de release** y logcat capturando (en debug, Capacitor manda la
  consola a logcat por diseño).

### Reglas de versión y de los RC de Android (2026-12-01)

- **Un `versionCode` por binario.** Nunca se reusa un número para dos builds distintos: un bug reportado en "vc N"
  tiene que identificar un solo binario.
- **Los RC se firman igual que los releases y no se publican.** Un RC (p. ej. vc 7 / `0.6.3-rc1`) se compila desde un
  commit identificado de la rama, lo firma el PO en su máquina con la misma clave que los releases y se instala por adb
  en los teléfonos de prueba, encima de la versión de Play. No va a Releases, ni como prerelease, ni como artifact. La
  firma de Android no se hace en el CI: la clave de la app no se puede reemplazar y no se copia a ningún servicio.
- **El release oficial lleva el número siguiente** (aquí vc 8 / `0.6.3`), sale de un tag sobre `main` y llega por
  Play: primero la pista interna y después la misma release a la Alpha.
- **Publicación en CWS:** el procedimiento, el `.gitattributes` y el bit de ejecución de los `gradlew` están en
  "Publicación en Chrome Web Store y fin de línea (2026-12-02)", al final de este §33.
### IMP-3 — la sesión se refresca tras importar un backup

**Origen:** prueba manual del preview de IMP-1 (2026-12-01). El mensaje de la importación era correcto y el IDB tenía
la fusión, pero la lista del vault seguía mostrando la anterior hasta bloquear y desbloquear. La primera edición,
creación o borrado después de importar guardaba esa lista vieja encima de lo importado. Ya pasaba antes de IMP-1.

**Decisión (arquitecto, 2026-12-01; UI y estado de sesión, fuera del gate):**
- Item propio para trazabilidad, implementado en `feature/imp-1` como parte del DoD de IMP-1 (sin el arreglo, la
  fusión correcta se pierde en la siguiente edición), y después mergeado en `feature/imp-2`.
- PWA, en este orden: guardar la fusión en IDB → `establecerCredenciales(await cargarVaultDescifrado(obtenerClave()))`
  → mostrar el mensaje. Si falta la clave o la recarga falla, se limpia la sesión y `navegar('#/unlock')`.
- Extension: aviso por `chrome.runtime` (`VAULT_IMPORTADO`) y las pestañas del vault se bloquean. No se recarga en
  caliente: no se pasa la clave entre contextos.
- Causa de fondo (dos copias del vault) → **REV-1**, con gate.
- Test: el handler no se puede importar en `node:test` sin un DOM (`settings.js` carga el router y los módulos de
  autenticación), así que el criterio se prueba a mano; la función de recarga se verificó aparte con el motor real.

---

> **DacmosGroup.co** — Tecnología compleja, explicada de forma simple.
>
> *Datos · Nube · Movilidad · Seguridad*
>
> Repositorio: [github.com/DacmosGroup/dacmosgroup-password-manager](https://github.com/DacmosGroup/dacmosgroup-password-manager)

### Publicación en Chrome Web Store y fin de línea (2026-12-02)

Regla de todos los releases de la Extension (está en `main` aunque los items del Sprint 5 no se hayan mergeado).

- **Procedimiento de CWS (arquitecto, 2026-12-02).** El ZIP se arma con `scripts/build-cws-zip.sh <tag>` sobre un
  tag anotado alcanzable desde `main`. La verificación de contenido es la comparación archivo por archivo contra el tag
  que hace el script. El SHA-256 y la versión de Git se anotan en el standup como huella del artefacto subido. No se
  arma ningún ZIP desde la copia de trabajo.
  - El script usa `git -c core.autocrlf=false archive` con una lista explícita de rutas (`manifest.json`, `_locales`,
    `src`, `assets/icons`): un archivo nuevo fuera de esas rutas no entra en CWS por accidente. No se usa
    `export-ignore`, porque GitHub lo aplicaría también a los "Source code" de las Releases y a "Download ZIP", y el
    repo público dejaría de traer `tests/`, `docs/`, `web/` y `android/`.
  - **El SHA-256 no prueba que el build sea reproducible.** El formato ZIP de `git archive` (metadatos, orden,
    compresión) puede cambiar entre versiones de Git: el mismo tag podría dar otro hash en otra máquina o en el futuro
    sin que cambie un byte del contenido. Lo que siempre se puede verificar es el contenido contra el tag.
  - El bump de `manifest.json` se hace en `main` antes del tag. En el próximo release (0.5.2), los cambios esperados
    en el ZIP respecto de 0.5.1 son `src/crypto/fusion.js` (nuevo) y 6 modificados (los 3 `_locales/*/messages.json`,
    `src/crypto/engine.js`, `src/ui/settings/settings.js`, `src/ui/vault/vault.js`), además de `manifest.json`. Si
    aparece cualquier otro archivo, se para y se reporta.
- **Convención de tags (arquitecto, 2026-12-02).** `v*` = Android y PWA; `ext-v*` = Extension. `v0.5.1` es un tag
  heredado de la Extension (retroactivo, verificado contra el ZIP publicado) y se mantiene: es un tag público y moverlo
  rompería las referencias que ya existan. Las dos superficies pueden salir del mismo commit con tags distintos (0.5.2
  y 0.6.3: `ext-v0.5.2` y `v0.6.3` sobre `399ed60`).
  - `build-cws-zip.sh` (`9cda71f`): con un tag `ext-v*` exige la forma `ext-vX.Y.Z` y que `X.Y.Z` sea la `version`
    de `manifest.json` en ese tag; si no, no arma nada. El nombre del ZIP sale de esa versión
    (`dacmos-pm-ext-vX.Y.Z-cws.zip`). Un tag puesto sobre el commit equivocado ya no da un ZIP "válido" con otra versión.
  - Publicación: el ZIP se envía a CWS con publicación manual y se publica cuando el build de Android del mismo release
    llega a la Alpha de Play. Ninguna de las dos superficies sale antes que la otra.
- **Antecedente: 0.5.1 no tenía tag.** El ZIP publicado (SHA-256 `1b6d4a69…168c62`) se comparó archivo por archivo
  con `e030171` (el bump a 0.5.1, 2026-06-11): 39 de 39 archivos con el mismo contenido, 16 idénticos byte a byte y 23
  iguales salvo el fin de línea (17 `.js` y 5 `.css` de `src/` y `manifest.json`, con CRLF en el ZIP porque se armó
  desde una copia de trabajo de Windows con `core.autocrlf=true`); ninguno falta ni sobra. El commit anterior difiere
  en `manifest.json` y el siguiente en `src/crypto/engine.js`, así que `e030171` es el único que coincide. Se le puso
  el tag anotado retroactivo `v0.5.1`. Con `build-cws-zip.sh v0.5.1` salen los mismos 39 archivos, byte a byte iguales
  al tag.
- **`.gitattributes` (2026-12-02, `8664801`):** regla general `* text=auto eol=lf` (`android/` incluido), `*.png` y
  `*.jar` binarios, `*.bat`/`*.cmd`/`*.ps1` con CRLF en la copia de trabajo y `web/libs/** -text` al final (bytes fijos
  de SW-1/SC-1). `git add --renormalize .` no cambió ningún archivo: los blobs ya eran LF. Se descartó
  `android/** -text`: con `-text` Git no normaliza al hacer `add`, y la copia de trabajo de Windows (CRLF) habría
  entrado al repo tal cual (28 archivos, `android/gradlew` incluido).
- **Bit de ejecución de los `gradlew` (2026-12-02, `46dec4c`):** `android/gradlew` y `gradlew` estaban en `100644`
  desde `7cd3070` (Windows no guarda el bit) y pasaron a `100755`. Con `core.fileMode=false` (lo normal en Windows),
  editarlos desde Windows y hacer stage conserva el `100755`: verificado.

### Historia de firmas por release (DV-1, 2026-12-02)

**Regla:** toda afirmación sobre qué clave firmó un artefacto se verifica con `apksigner` contra el artefacto
publicado antes de documentarla. (Origen: la nota AAB-1b de §31 decía que `dacmos-dpm` nunca había firmado nada
distribuido, y había firmado el APK de v0.4.0.)

Cada fila sale de `apksigner verify --print-certs` sobre el artefacto que recibe el usuario: el APK de la Release, o el
APK que entrega Play. Las huellas son públicas: cualquiera las saca del APK.

| Release | vc | Huella SHA-256 (prefijo) | Estado |
|---|---|---|---|
| v0.4.0 | 1 | `B0:A1…DE:0D` (`dacmos-dpm`) | APK retirado de GitHub Releases (2-dic-2026) |
| v0.6.1 | 2 | `B9:3E…E3:FC` (`dacmos-pm`) | publicado en GitHub Releases |
| v0.6.3 (Play) | 8 | `B9:3E…E3:FC` (`dacmos-pm`) | Alpha de Play (APK entregado por Play) |

La huella oficial completa está en el README ("Verificar la firma (Android)") y en
`docs/plantilla-notas-release-android.md`.

### Canal GitHub Releases: el APK sale del AAB de Play (arquitecto, 2026-12-02)

**Regla:** cada release de Android publica en GitHub el APK universal que genera Play Console a partir del mismo AAB
de Play. No se compila un APK aparte. Antes de publicarlo se verifica con `apksigner` (huella B9:3E, `versionCode`) y
el SHA-256 va en las notas.

- Origen: `v0.6.3` es la primera Release con esta regla. El APK se descargó de Play Console → App bundle explorer →
  vc 8 → Downloads → *Signed, universal APK*. Así se cumple "un `versionCode` por binario" (ver "Reglas de versión y
  de los RC de Android"): el APK de GitHub y el que entrega Play salen del mismo AAB.
- Antes de subirlo, Code verifica: firma B9:3E y un solo firmante (además del *source stamp* que agrega Play),
  `versionCode`/`versionName`, ausencia de `com.pairip` y `classes.dex` y `assets/` iguales a los del APK que Play
  entrega a un teléfono. Después de publicar, se descarga el asset de la Release y se compara su SHA-256 con el de
  las notas.
- Las notas siguen `docs/plantilla-notas-release-android.md`.
- Reemplaza, para el APK, lo que decía D1-17 (§31): ahí el APK de `v0.6.1` se compiló en local con `dacmos-pm`. La
  DoD del canal no cambia: APK firmado, SHA-256 del archivo y huella del certificado publicados en las notas.

---

## 34. Decisiones de Implementación — Sprint 7 (CSP-APK-1 + NET-1)

Gate de arquitectura del 2026-12-09, con una segunda revisión independiente que llegó a las mismas decisiones. Meta
del sprint: la app Android no puede conectarse a internet, el usuario lo puede comprobar, y su CSP es igual o más
estricta que la de la PWA. Sale en 0.6.5.

### CSP-APK-1 — CSP propia del APK

**Contexto.** La PWA recibe su CSP como cabecera de Cloudflare Pages (`web/_headers`). El servidor local de Capacitor
sirve los assets del APK interceptando las peticiones y no aplica `_headers` (en 8.4.0 solo pone `Cache-Control`), y
`web/index.html` no lleva una meta CSP. En Android el sync está oculto (D1-12, SY-1), así que el APK no necesita
ningún origen externo.

**Decisión: una meta CSP inyectada solo en el build de Android.**

| Pieza | Qué hace |
|---|---|
| `tools/android/csp-apk.mjs` | Módulo puro (sin imports) con `POLICY` y `transformarIndex(html)`: inserta la meta justo después de `<meta charset>` y lanza un error si el ancla falta o está duplicada, o si la página carga un script externo (desde NET-2; antes quitaba el tag del cliente de Google) |
| `scripts/android-postcopy.mjs` | Hook `capacitor:copy:after` (`package.json`). Solo actúa con `CAPACITOR_PLATFORM_NAME=android`. Lee siempre `web/index.html` (idempotente), escribe el `index.html` de los assets y borra `_headers` y `_redirects`. Si falla, sale con código 1 y `cap sync` falla |
| `verificarCspApk` (`android/app/build.gradle`) | Corre antes de `preBuild`: el build falla si el `index.html` de los assets no tiene la meta exacta o contiene `accounts.google.com`. Lee `POLICY` del módulo (fuente única) |
| `tests/csp-apk.test.mjs` | La política, la transformación sobre el `web/index.html` real, los casos que fallan cerrado y el hook de punta a punta en una carpeta temporal |

**Política del APK frente a la de la PWA:**

| Directiva | PWA (`web/_headers`) | APK | Por qué |
|---|---|---|---|
| `script-src` | `'self'` + `accounts.google.com` | `'self'` | Sin sync en Android |
| `connect-src` | `'self'` + Google Drive/OAuth y Microsoft Graph/login | `'self'` (`https://localhost`) | Sin sync ni consultas externas |
| `worker-src` | `'self'` | `'none'` | En el APK no hay service worker (D1-16); la limpieza de `app.js` solo desregistra |
| `frame-src`, `object-src` | — | `'none'` | No hay iframes ni plugins en nativo |
| `frame-ancestors` | `'none'` | — | Una meta no puede llevarlo; nadie enmarca la app |
| Resto | `default-src`, `style-src`, `img-src`, `font-src`, `base-uri`, `form-action` | Igual | — |

**Opciones descartadas:**
- La meta en `web/index.html`: la PWA aplicaría la intersección con su cabecera y el sync dejaría de funcionar.
- Un `index.android.html` aparte: se desincroniza con el de la PWA.
- Poner la cabecera desde Java con un cliente del WebView propio: depende del código interno de Capacitor.

**Por qué no rompe Capacitor:**
- El bridge entra con `addDocumentStartJavaScript` (`Bridge.java`), al que la CSP de la página no le aplica.
- En el respaldo para WebViews viejos, `JSInjector` inserta su `<script>` justo después de `<head>`, antes de la
  meta: una meta CSP solo rige lo que viene después.
- `SystemBars` escribe los márgenes con `style.setProperty` (CSSOM), que `style-src` no bloquea (D1-15 sigue bien).

**Ruido esperado en la consola de debug:** hasta 0.6.5, `GOOGLE_GIS_TIMEOUT` a los 10 s (desde NET-2 ya no: GIS no se
carga al abrir); y un aviso de `SystemBars` si escribe los márgenes antes de que exista el documento (lo repite después).

### NET-1 — sin permiso de internet en Android

**Decisión.** El manifiesto quita `android.permission.INTERNET` con `tools:node="remove"`: así ninguna dependencia
puede volver a agregarlo en el merge. El WebView no envía métricas (`android.webkit.WebView.MetricsOptOut`). Un texto
no se puede comprobar; la falta del permiso sí, y la hace cumplir el sistema operativo.

- **Texto para el usuario:** en Ajustes, encima del pie de versión, solo en la app nativa (`esPlataformaNativa()`),
  clave `settings.network.native` en ES, EN y PT-BR. Explica cómo comprobarlo en Google Play.
- **Cómo se comprueba:** en el teléfono, Google Play → Acerca de esta app → Permisos; sobre el APK,
  `aapt2 dump permissions` (D1-14, paso 4).
- **Lo que no cambia:** las actualizaciones las hace la tienda o el usuario, no la app; los plugins propios
  (`DpmKey`, `DpmExport`) no usan red; el backup que el usuario exporta lo guarda el selector de archivos del sistema,
  y si lo sube a una nube lo hace la app de esa nube.
- **Regla:** volver a declarar `INTERNET` (sync en Android, SY-1) exige gate de arquitectura y cambiar el texto de
  Ajustes en la misma versión. `tests/net-1-manifest.test.mjs` falla hasta que se cambien juntos.

### Spike en el teléfono (2026-12-09)

En el A33 (Android 16, WebView 158), con un build debug aparte (`applicationIdSuffix`, sin commitear):

- **Con la CSP y con `INTERNET`:** el recorrido completo de la app no mostró violaciones de CSP y solo hubo
  peticiones a `localhost`. Un `fetch` externo quedó bloqueado por `connect-src` y un `<script>` externo por
  `script-src`.
- **Además sin `INTERNET`:** la app abrió, desbloqueó con huella y exportó, y `chrome://inspect` siguió conectando.

### NET-2 — el cliente de Google se carga solo al usar el sync (2026-12-14)

**Decisión.** `web/index.html` ya no carga Google Identity Services (GIS). Lo inyecta `google-auth.js` cuando hace
falta: quien no sincroniza con Google no contacta a Google al abrir la PWA. La CSP no cambia (`web/_headers` conserva
`https://accounts.google.com` en `script-src`).

| Pieza | Qué hace |
|---|---|
| `_cargarGis()` | Una sola descarga a la vez. Si el script falla o tarda más de 10 s, rechaza con `GOOGLE_GIS_TIMEOUT`, retira el `<script>` y permite otro intento |
| `precargarAlAcercarse()` | Adelanta la descarga cuando el usuario va a pulsar "Conectar" (Ajustes) o "Google Drive" (restaurar en la primera configuración): el popup debe abrirse dentro del gesto del usuario o el navegador lo bloquea |
| `precargarGoogle()` al montar Ajustes | Solo si el proveedor guardado ya es `google-drive`, y nunca en nativo |
| `error_callback` | Popup bloqueado → "Pulsa el botón otra vez"; popup cerrado → termina con error y libera el botón |

**Límite conocido.** Con una red muy lenta el primer clic puede quedar bloqueado; el segundo funciona porque GIS ya
está cargado.

**Efecto en el APK.** `transformarIndex` ya no quita ningún tag: falla si `web/index.html` carga un script externo o
menciona `accounts.google.com`, y `tests/csp-apk.test.mjs` lo comprueba en cada push. `google-auth.js` sigue dentro
del APK con la URL en una cadena, pero nada lo llama en nativo, y la CSP y la falta de `INTERNET` lo impedirían.

### UX-EDIT-1 — confirmar al reemplazar una contraseña (2026-12-14)

- Al guardar una edición se pregunta **solo si cambió una contraseña que ya existía**: la anterior no se conserva.
  Editar otros campos, o añadir una contraseña donde no había, no pregunta.
- PWA y Android: `web/src/ui/components/confirm-dialog.js`, porque Capacitor muestra en inglés los botones del
  `confirm()` nativo. Los textos entran por `textContent`, el foco empieza en Cancelar, y un cambio de vista
  (Atrás o auto-bloqueo) lo cierra sin confirmar. La sesión se comprueba después del diálogo. Es la base para UX-2.
- Extension: `confirm()`, que Chrome ya muestra en el idioma del navegador.
- La tarjeta de la lista lleva una flecha (`.card__chevron`) como pista de que se toca para editar.

### UX-BKP-1 — recordatorio de backup en Android (2026-12-14)

En Android no hay sync (SY-1): sin un backup fuera del teléfono, perderlo es perder la bóveda. Gate ligero aprobado con
condiciones; umbral y textos decididos por el PO. Solo Android: la PWA y la Extension no cambian.

- **Dato nuevo:** `backupEstado = { ultimo, pospuestoHasta }` en IndexedDB, fuera del cifrado. Son dos fechas sin
  secretos: no salen del dispositivo ni entran en el backup. No va dentro de `config` porque Ajustes reescribe ese
  objeto con la copia que leyó al abrirse.
- **Regla:** `web/src/backup/backup-reminder.js`, módulo puro sin imports (`tests/backup-reminder.test.mjs`). Avisa
  si no hay un backup registrado, o si pasaron 14 días **y** alguna credencial tiene un `modificado` posterior. Borrar
  no avisa. "Ahora no" pospone 7 días; no se puede descartar para siempre (`bannerPersistenciaVisto` ya no aplica en
  Android). Las fechas a más de 24 h en el futuro no son válidas, igual que en `fusion.js`.

| Acción | ¿Cuenta como backup? |
|---|---|
| Exportar el backup cifrado y Android confirma la escritura | Sí, con la `fecha` del archivo |
| Cancelar el selector, o un fallo al escribir | No |
| Exportar CSV | No: va en claro y no restaura la bóveda completa |
| Importar un backup en una bóveda vacía | Sí, con la `fecha` del backup |
| Importar sobre una bóveda con datos | No |
| Cambiar la contraseña maestra | Borra el registro: los backups anteriores abren con la contraseña anterior |

- **Textos:** "exportado", no "a salvo": Android confirma que el archivo se escribió, no que quedó fuera del teléfono. Y
  "sin registro", no "nunca": quien actualiza pudo haber exportado antes de que la app guardara la fecha.

### Pruebas antes del merge de 0.6.6 (2026-12-16)

`feature/ux-inst-1` (UX-EDIT-1, NET-2, UX-BKP-1 y UX-INST-1) entró en `main` con el merge `61c58a5`; el bump a
vc 14 / 0.6.6 es `0c0fea1`. Antes del merge, `npm test` 43/43, `check-precache.sh` (56 entradas) y
`verify-crypto-sync.sh` en verde.

| Dónde | Build | Resultado |
|---|---|---|
| A33 (Android 16), actualización sobre vc 12 de Play | RC vc 13 / `0.6.6-rc1` (`06c3fe5`), firmado B9:3E, sin `INTERNET` según `aapt2`, instalado por adb | Bóveda intacta; aviso "sin registro"; cancelar la exportación no cuenta; "Ahora no" pospone y no vuelve al reabrir; exportar y guardar → "hoy"; TalkBack lee el aviso; confirmación al cambiar la contraseña (Cancelar y Cambiar); sin botón de instalar en nativo |
| Extension load-unpacked, perfil de Chrome de prueba sin sync | rama | Editar el usuario no pregunta; cambiar la contraseña pregunta con el nombre de la credencial; Cancelar y Aceptar correctos; en español y en inglés |
| PWA en `http://localhost:8080`, perfil de prueba y cuenta de Google de pruebas | rama | Al abrir, ninguna petición a `accounts.google.com/gsi/client`; al pulsar Conectar se descarga (`google-auth.js`), el popup abre al primer clic y Drive queda conectado. El sync paró con `SYNC_MASTER_PASSWORD_MISMATCH`: la cuenta de pruebas ya tenía una bóveda de otra contraseña, y la descarga se revirtió (D3). El código de sync no cambia en estas ramas |
| iPhone (Safari) | preview de la rama | Pendiente: una tester de PS-2 lo prueba después del merge |

**Ruido esperado en la consola (PWA, sync de Google):** dos errores `Cross-Origin-Opener-Policy policy would block
the window.closed call` desde el propio script de GIS (`client:138`) mientras el popup está abierto. La página de
Google tiene COOP y el script consulta `window.closed`; no depende de cuándo se carga GIS y el inicio de sesión termina
bien.

**Lo que solo se puede probar en producción:** el inicio de sesión de Google en Safari (los previews no están en los
orígenes de OAuth, a propósito).
