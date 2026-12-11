# Sprint 7 — la app Android no se conecta a internet y se puede comprobar

**Estado:** EN CURSO
**Inicio:** 2026-12-09
**Tope blando:** ~1 semana de trabajo efectivo (M + S–M), con el corte del calendario de abajo

---

## Sprint Goal

La app Android no puede conectarse a internet y el usuario lo puede comprobar en los permisos de la app. Su CSP es igual
o más estricta que la de la PWA. Sale en 0.6.5 (RC vc 11, oficial vc 12).

---

## Items comprometidos

| # | ID | Item | Talla | Gate | Estado |
|---|---|---|---|---|---|
| 0 | — | Spike: build debug con la CSP puesta a mano, con y sin `INTERNET` (¿abre, desbloquea y exporta?) | — | — | ✅ 2026-12-09 (A33) |
| 1 | CSP-APK-1 | CSP propia del APK, inyectada solo en el build de Android | M | ✅ 2026-12-09, con condiciones | ✅ DONE 2026-12-09: vc 12 por Play (interna) en A33 y S25 con la meta CSP y sin el cliente de Google |
| 2 | NET-1 | Sin permiso `INTERNET` en Android y un texto que el usuario puede comprobar | S–M | ✅ 2026-12-09, con condiciones | 🔄 vc 12 por Play (interna) en A33 y S25 sin `INTERNET`; faltan README ("Conexiones de red"), `guia-usuario.md`, política y ficha de Play |

**Gate (2026-12-09):** aprobado con condiciones por el arquitecto. Una segunda revisión independiente coincidió en las
dos decisiones; el plan es la suma de ambas. Si el spike muestra que la app no carga sin `INTERNET`, NET-1 se queda
con la CSP y el texto, y se vuelve al arquitecto.

### CSP-APK-1: qué se hace

1. `tools/android/csp-apk.mjs`: módulo puro, sin imports. Exporta `POLICY` y `transformarIndex(html)`:
   - inserta la meta CSP justo después de `<meta charset="UTF-8">`;
   - quita el tag del cliente de Google Identity Services;
   - lanza un error si un ancla no aparece exactamente una vez.
2. `scripts/android-postcopy.mjs`, llamado desde `"capacitor:copy:after"` en `package.json`. Solo actúa en `android`.
   - Lee siempre `web/index.html`, así que es idempotente.
   - Escribe el `index.html` de los assets y borra de ahí `_headers` y `_redirects`.
   - Sale con código distinto de 0 si algo falla.
3. Guard en `android/app/build.gradle`, colgado de `preBuild`: el build falla si el `index.html` de los assets no
   tiene la meta exacta o contiene `accounts.google.com`.
4. `tests/csp-apk.test.mjs`: corre en `Tests` sin tocar `.github/workflows/`.
5. `documento-tecnico.md`: la decisión y la tabla PWA/APK.

Política del APK:

```
default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; worker-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'self'; form-action 'self'
```

### NET-1: qué se hace

1. `AndroidManifest.xml`:
   - `xmlns:tools`;
   - `INTERNET` con `tools:node="remove"`;
   - `<meta-data android:name="android.webkit.WebView.MetricsOptOut" android:value="true"/>`.
2. Test estático del manifiesto en `tests/`.
3. Texto en Ajustes, solo en Android (`esPlataformaNativa()`), en ES, EN y PT-BR. **Borrador; lo aprueba el PO:**
   > Esta app no tiene permiso de Android para conectarse a internet. Tu bóveda no sale del teléfono, salvo el backup
   > que tú exportes. Compruébalo en Google Play → Acerca de esta app → Permisos. Si algún día llega la
   > sincronización, el permiso volverá y lo diremos en las notas de la versión.

   Va en `web/src/i18n/`, así que el merge despliega la PWA: preview por rama.
4. README (sección "Conexiones de red", y `README.md:180` al día) y `guia-usuario.md`, **al publicar 0.6.5** (no
   antes: describen lo que el usuario instala). La política de privacidad y la ficha de Play, cuando vc 12 esté
   publicado (proyecto Website).
5. Nota en SY-1 del backlog: volver a poner `INTERNET` exige gate y cambiar el texto en la misma versión.

---

## Calendario y regla de corte

| Fecha | Qué |
|---|---|
| 9–10 dic | Spike + implementación + tests |
| 10–11 dic | RC vc 11 por adb: A33 (actualización sobre vc 10) y S25 (instalación limpia) |
| 12–13 dic | Tag `v0.6.5` en `main` → vc 12 a la interna → se promueve la misma release a la Alpha |
| ≈ 15 dic | Pedir producción en Play (PS-2): Play contaba 8 días seguidos con 12 testers el 9-dic (el contador arrancó ≈ 1-dic, no el 30-nov) |

**Regla de corte:** se pide producción igual aunque vc 12 no esté en la Alpha. **vc 10 no se promueve a producción:**
la primera release de producción es vc 12, después de validarla en la Alpha. El DoD no se apura para llegar a la fecha.
✅ Cambiar el build en la Alpha no reinicia los 14 días (9-dic): tras promover vc 10 el 4-dic, Play seguía contando 8 días seguidos. El contador sigue a los testers inscritos: si baja de 12, vuelve a cero (hoy hay 12 justos).

---

## Validación en el dispositivo (se sigue en el standup, no bloquea)

| ID | Qué falta | Quién | Estado |
|---|---|---|---|
| IOS-ZOOM-1 | En un iPhone, exportar e importar escribiendo la contraseña: la pantalla no queda ampliada | Testers de iPhone de PS-2 (EE. UU. y Brasil) | ✅ 2026-12-10, iPhone real con la PWA 0.6.5: exportar e importar sin pantalla ampliada ni cortada |
| CSP-STY-1 | En Android, Ajustes → Biometría: la confirmación con la contraseña se ve igual que en vc 10 | PO, en el RC de 0.6.5 (A33 y S25) | ✅ 2026-12-09, RC vc 11 en A33 (actualización) y S25 (instalación limpia) |

---

## Pendientes de DV-1 (seguimiento, no bloquean el Sprint Goal)

| # | Pendiente | Responsable |
|---|---|---|
| a | Formato de las huellas del registro de verificación de desarrolladores | PO |
| b | Ubicación del keystore heredado | PO |
| c | Huella de firma en la página de descargas de dacmosgroup.co | PO / proyecto Website |

---

## Definition of Done del sprint

DoD general del `README.md` (verificar el APK que **entrega** cada canal; probar la PWA en un **preview por rama**
antes del merge), y además:

- **CSP-APK-1:**
  - (a) En el APK que entrega Play (vc 12), `assets/public/index.html` tiene la meta exacta y no carga
    `accounts.google.com`; no hay `_headers` ni `_redirects`.
  - (b) En un build debug con `chrome://inspect`, sin ningún "Refused to…" en la consola y sin peticiones fuera de
    `localhost` en Network. El recorrido:
    - instalación limpia y configuración inicial;
    - desbloqueo con contraseña y con huella, y activar la biometría (confirmación de CSP-STY-1);
    - crear, editar y eliminar una credencial;
    - Generador y Salud;
    - exportar el backup y el CSV, e importar;
    - todas las secciones de Ajustes, cambio de idioma y bloqueo;
    - la barra inferior sobre los botones del sistema y el pie de versión visible.
  - (c) Prueba negativa en la consola de debug: un `fetch` externo y un `<script>` externo creado a mano quedan
    bloqueados. No se commitea.
  - (d) Un build con assets sin la meta falla en `preBuild` (prueba negativa una vez).
  - (e) `npm test` en verde, y en rojo con el ancla alterada.
- **NET-1:**
  - (a) `aapt2 dump permissions` sobre el APK que entrega Play (vc 12): sin `INTERNET`. Se guarda la salida.
  - (b) La app abre, desbloquea y exporta en el A33 (actualización) y en el S25 (instalación limpia).
  - (c) El texto se ve en los 3 idiomas en Android, y no aparece en el preview de la PWA.
  - (d) El test del manifiesto en verde en CI.
  - (e) README, `guia-usuario.md` y backlog al día.
- En los commits y los docs, redacción neutra (p. ej. `fix(android): own CSP for the APK, no external scripts`).

---

## Standup log

```
2026-12-06 — Sprint 6 cerrado con el Goal ✅ cumplido (PO): TEST-CI-1 y CSP-STY-1 aceptados; merge `7c6de4a`, PWA en producción (`SW_DEPLOY_ID = 7c6de4a`, sigue 0.6.4) con Tests ✅ en `main`. IOS-ZOOM-1 sin respuesta de los testers de iPhone. Siguiente: Planning del Sprint 7 (PO); CSP-APK-1 y NET-1 piden el chat del arquitecto. Bloqueos: ninguno de dev.
2026-12-09 — Gate de CSP-APK-1 y NET-1: aprobados con condiciones (arquitecto, con una segunda revisión independiente que coincidió). Planning del Sprint 7 (PO): entran los dos, juntos en 0.6.5; NET-2 al backlog. IOS-ZOOM-1 sigue sin respuesta de los testers de iPhone. Siguiente: spike en el A33. Bloqueos: ninguno.
2026-12-09 — Spike ✅ en el A33 (WebView 158, Android 16), con un build debug aparte (`applicationIdSuffix .spike`, no commiteado; la app instalada no se tocó). A (CSP a mano, con `INTERNET`): recorrido completo sin violaciones de CSP (setup, credenciales, Generador, Salud, biometría y su confirmación, exportar/importar, idioma, barra inferior, pie de versión); solo peticiones a `localhost`; `fetch` externo bloqueado por `connect-src` y `<script>` externo por `script-src`. Ruido conocido: `GOOGLE_GIS_TIMEOUT` y un aviso de Capacitor al inyectar los márgenes antes de que exista el documento (no es de la CSP; la barra queda bien). B (además sin `INTERNET`): `aapt2` y `dumpsys` sin el permiso; abre, desbloquea con huella, exporta y `chrome://inspect` sigue conectando. NET-1 sigue con el plan completo. App de prueba desinstalada. Siguiente: implementar CSP-APK-1 y NET-1 en una rama. Bloqueos: ninguno.
2026-12-09 — CSP-APK-1 y NET-1 implementados en `feature/csp-apk-1-net-1`: `ab42146` (módulo de la política, hook `capacitor:copy:after`, guard `verificarCspApk`, test) y `24003bd` (manifiesto sin `INTERNET` y con `MetricsOptOut`, texto de Ajustes en ES/EN/PT-BR, test). `npm test` 33/33. `npx cap sync android` aplica la CSP y borra `_headers`/`_redirects`; `assembleDebug` OK con `aapt2` sin `INTERNET`; prueba negativa del guard OK (build falla con los assets sin la CSP). Docs: §34 y D1-14 paso 4. Siguiente: push de la rama (PO lee el diff), `Tests` en la rama, preview de la PWA (el texto no debe verse) y RC vc 11. Bloqueos: ninguno.
2026-12-09 — Preview de la rama (run #56, `SW_DEPLOY_ID = 4a4a5e3`, CSP de la PWA sin cambios) probado por el PO: OK, el texto de NET-1 no aparece en el navegador. Revisión antes de publicar en marcha: hook `pre-push` (gitleaks 8.30.1 + datos personales + marca de revisión) y subagente `revisor-publico`; ajustes de redacción en tres documentos. Siguiente: RC vc 11. Bloqueos: ninguno.
2026-12-09 — RC vc 11 / `0.6.5-rc1` (`0407afd`, firmado B9:3E): `aapt2` sin `INTERNET`, meta CSP en el `index.html` del APK, sin `accounts.google.com`, sin `_headers`/`_redirects`, `MetricsOptOut` = true. A33: actualización sobre vc 10, bóveda intacta. S25 (Android 17): instalación limpia sobre vc 10 de Play. El PO recorrió en los dos desbloqueo con contraseña y huella, credenciales, Generador, Ajustes → Biometría (CSP-STY-1), texto de NET-1 en ES/EN/PT-BR, exportar y la barra inferior: OK. Nota: el release no escribe la consola del WebView en logcat (`loggingBehavior` por defecto), así que logcat no sirve para ver violaciones de CSP en un RC; la política se validó con `chrome://inspect` en el spike (builds de depuración) y el RC por la prueba funcional. Siguiente: merge a `main` (deploy de producción de la PWA), tag `v0.6.5`, vc 12 a la interna y luego a la Alpha. Bloqueos: ninguno.
2026-12-09 — Release 0.6.5: merge `184bb8d` y bump `14084c2` en `main`, tag `v0.6.5`. PWA 0.6.5 en producción (`SW_DEPLOY_ID = 14084c2`; su CSP y el cliente de Google sin cambios, eso es NET-2). AAB vc 12 desde el tag, firmado con la clave de subida (`7C:1C…`): sin `INTERNET`, con `MetricsOptOut` y con la meta CSP en los assets (`android.permission.DUMP` es la protección del receptor de androidx `ProfileInstallReceiver`, no un permiso que pida la app; ya estaba en vc 10). Aclaración del RC: en el S25 se desinstaló la vc 10 de Play y se instaló vc 11 limpio. Siguiente: el PO sube vc 12 a la interna; prueba por Play en A33 y S25 con `aapt2` sobre el APK que entrega Play; luego la misma release a la Alpha. Bloqueos: ninguno.
2026-12-09 — vc 12 / 0.6.5 en la interna de Play (15:54). A33 (actualización sobre el RC, instalación original del 19-nov) y S25 (actualización sobre el RC limpio): instalados por `com.android.vending`, firma B9:3E, el mismo `base.apk` en los dos (`2abf5f06…`), `aapt2 dump permissions` sin `INTERNET` (salida guardada fuera del repo), meta CSP en los assets, sin `accounts.google.com`, `MetricsOptOut` = true, sin `com.pairip`. En `main` (`14084c2`): `Tests`, `Verificar vendorizados` y `Deploy PWA` en verde. CSP-APK-1 ✅. NET-1: faltan los textos públicos. Siguiente: el PO confirma que cambiar el build de la Alpha no reinicia los 14 días y promueve la misma release; textos de NET-1 para el README y la guía. Bloqueos: ninguno.
2026-12-09 — vc 12 promovida a la Alpha (envío 16:13, en revisión). Play: 12 testers inscritos 8 días seguidos; producción ≈ 15-dic; sin margen de testers (pedir 2–3 inscripciones más en el recordatorio del 11-dic). Textos de NET-1 aprobados por el PO (README "Conexiones de red", fila Modelo del README y pregunta en la guía); salen con la GitHub Release `v0.6.5`. Bloqueos: ninguno.
2026-12-09 — vc 12 / 0.6.5 **publicada en la Alpha** (envío 6). GitHub Release `v0.6.5` (Latest) con el APK universal de vc 12 descargado de Play Console: firma B9:3E, sin `INTERNET`, meta CSP; el SHA-256 que sirve GitHub coincide con el de las notas. README y guía con "Conexiones de red". Siguiente: pedir producción ≈ 15-dic (PS-2); política de privacidad del sitio y ficha de Play al publicar en producción; cierre del Sprint 7 cuando NET-1 tenga sus textos públicos. Bloqueos: ninguno.
2026-12-11 — IOS-ZOOM-1 ✅: un tester de iPhone de PS-2 probó el 10-dic la PWA 0.6.5 (actualizó con el aviso, versión en Ajustes, exportó con la contraseña, guardó en Archivos e importó el mismo backup: la importación no añadió ni cambió ninguna entrada). Las capturas de la ventana de exportar, de Ajustes y del desbloqueo están a ancho completo, sin zoom. Siguiente: recordatorio a testers del 11-dic y pedir producción ≈ 15-dic. Bloqueos: ninguno.
```

---

## Fuera de alcance (explícito)

- **NET-2** (en la PWA, cargar el cliente de Google solo al activar el sync): Sprint 8, o este si sobra tiempo.
- LOG-1, A11Y-1, DEP-1, TOMB-1, REV-1.
- DV-1 y PS-2: dependen de terceros (soporte de Google, testers); se siguen en el standup, no son trabajo de dev.
