# Sprint 5 — la restauración del backup es confiable y clara

**Estado:** EN CURSO
**Inicio:** 2026-12-01
**Tope blando:** ~2 semanas de trabajo efectivo

---

## Sprint Goal

Restaurar un backup nunca pierde en silencio lo que el usuario editó después; si algo falla, el mensaje dice por qué y qué
hacer. Los testers de PS-2 encuentran cómo eliminar una credencial y entienden por qué se pide la contraseña maestra al
exportar. Todo llega en dos builds de Android: **vc 8 / 0.6.3** (importación) y **vc 10 / 0.6.4** (UX, con "Dacmos PM"
bajo el ícono). Ver "Releases del sprint".

---

## Items comprometidos

Orden de trabajo decidido por el PO: primero el bloque de importación (IMP-1 + IMP-2 se entregan y se prueban juntos),
después los dos de UX.

| # | ID | Item | Talla | Gate | Estado |
|---|---|---|---|---|---|
| 1 | IMP-1 | La importación de un backup no pisa ediciones posteriores sin aviso | S–M | ✅ cerrado 2026-12-01 (opción (a) por `modificado`, T1–T8) | ✅ DONE (2026-12-02) → **0.6.3**: preview, Extension, RC (A33 + S25) y vc 8 en la interna y en la Alpha |
| 2 | IMP-2 | Mensajes de error de importación con causa visible | S | No (UX en el handler; decisión del arquitecto 2026-12-01) | ✅ DONE (2026-12-02) → **0.6.3**: RC y T2 (A33 + S25), Extension 0.5.2 T1–T6, vc 8 en la interna y en la Alpha; CWS 0.5.2 en revisión |
| 3 | UX-DEL-1 | Botón Eliminar en la pantalla de edición de la credencial | S | No (UX; OK del PO) | 🔄 en `feature/ux-del-1` → **0.6.4**; falta preview y teléfono |
| 2b | IMP-3 | La sesión se refresca tras importar un backup (parte del DoD de IMP-1) | S | No (UI y estado de sesión; arquitecto 2026-12-01) | ✅ DONE (2026-12-02) → **0.6.3**: preview (escritorio y móvil), Extension, RC y vc 8 en la interna y en la Alpha |
| 4 | UX-EXP-1 | Explicar por qué se pide la contraseña maestra al exportar el backup | S | No (texto; OK del PO) | ⬜ TODO → **0.6.4** |
| 5 | UX-GEN-1 | Textos cortados en el Generador y en la barra inferior (etiquetas cortas) | S | No (UX; OK del PO) | ⬜ TODO → **0.6.4** (entra el 2026-12-02 por feedback de PS-2) |
| 6 | I18N-ES-1 | En español, "Vault" pasa a "Bóveda" (PWA/Android; la Extension en su próxima versión) | S | No (texto; OK del PO) | ⬜ TODO → **0.6.4** (entra el 2026-12-02) |
| 7 | IOS-ZOOM-1 | La ventana de contraseña no deja la pantalla ampliada en iPhone (campo a 1rem) | S | No (CSS; OK del PO) | 🔄 en producción de la PWA desde el 2026-12-03 (`0385209`, decisión del PO; versión visible 0.6.3); falta la prueba en iPhone; Android en el RC vc 9 → **0.6.4** |

**En el build del sprint, sin contar como item:** **BRAND-1** ("Dacmos PM" bajo el ícono en Android: `app_name`,
`title_activity_main` y `appName` en `capacitor.config.ts`; la ficha de Play conserva el nombre completo).

**Validación en el dispositivo que se sigue en el standup, sin bloquear el cierre (Retro del Sprint 4):** **IOS-EXP-1**,
la prueba de exportar y restaurar en un iPhone real. El código está en producción desde 0.6.2. Si la prueba falla, se
abre un bug. **✅ Confirmado el 2026-12-03** en un iPhone (PWA 0.6.3 desde el ícono): modo avión, exportar a Archivos y restaurar.

**Releases del sprint** (decisión del arquitecto, 2026-12-02): el sprint se parte en dos releases, porque **el arreglo
de integridad de datos no espera a la UX**. 0.6.3 lleva exactamente lo que se probó en el RC1.

| Release | Alcance | Android | Extension |
|---|---|---|---|
| **0.6.3** | IMP-1, IMP-2, IMP-3 | RC vc 7 / `0.6.3-rc1` (`016596d`, probado en A33 y S25) → oficial **vc 8 / `0.6.3`** | **0.5.2** a CWS (IMP-1, IMP-2, IMP-3) |
| **0.6.4** | UX-DEL-1, UX-EXP-1, UX-GEN-1, I18N-ES-1, IOS-ZOOM-1, BRAND-1 | RC **vc 9 / `0.6.4-rc1`** → oficial **vc 10 / `0.6.4`** | — |

Reglas de cada build (las del Sprint 4):
- El AAB oficial sale de un tag anotado sobre `main` (`v0.6.3`, después `v0.6.4`), firmado por el PO en local con la clave de subida.
- Primero se publica en la pista **interna** y se hace un smoke en A33 y S25: Play ofrece la versión nueva encima del RC
  instalado por adb, actualiza sin desinstalar y la bóveda queda intacta.
- Después se promueve **la misma release** a la Alpha.
- Extension 0.5.2: el ZIP sale de `scripts/build-cws-zip.sh` desde un tag anotado sobre `main`. Se manda a revisión con
  publicación manual y se publica cuando vc 8 llega a la Alpha.
- Para 0.6.4, `feature/ux-del-1` se rebasa sobre `main` después del merge de 0.6.3.

**Decisiones de referencia** (fuera del repo, en `_KNOWLEDGE/DPM/`):
- IMP-1: `decision-arquitecto-IMP-1-2026-12-01.md`. Incluye `resolverFusion` puro en `src/crypto/fusion.js` y `web/src/crypto/fusion.js`, el test permanente con `node:test`, `engines` ≥ 22.15.0, `deploy-pwa.yml` en `ubuntu-24.04`, y la corrección del comentario "Filtrar silenciosamente" en los dos `engine.js`.
- IMP-2: `decision-arquitecto-IMP-2-2026-12-01.md`. Incluye los textos (a), (c) y (d), no tocar `engine.js` y quitar `console.error('[IMPORT]', err)`.

---

## Definition of Done del sprint

DoD general del `README.md` (verificar el APK que entrega el canal; probar la PWA en un preview por rama), y además:

- **IMP-1:**
  - T1–T8 del gate.
  - `node --test tests/` en verde.
  - `verify-crypto-sync.sh` exit 0, con la fila nueva de `fusion.js`.
  - Prueba en la PWA (escritorio y móvil), en Android en teléfono (instalación limpia y actualización) y en la Extension con el perfil de prueba.
- **IMP-2:**
  - T1–T6.
  - **T2 con un build de release** y logcat capturando mientras se importa el CSV por error: ningún fragmento del archivo en la UI ni en logcat.
  - El resultado de T2 se anota en LOG-1.
- **UX-DEL-1:** eliminar desde la pantalla de edición con confirmación, en Android (teléfono) y en la PWA (escritorio con mouse y móvil); el gesto de deslizar sigue funcionando.
- **UX-EXP-1:** el texto nuevo en ES/EN/PT-BR, visible en el modal de exportar en Android y en la PWA.
- **BRAND-1:** "Dacmos PM" bajo el ícono en el launcher y en Recientes, en A33 y S25.
- **RC vc 7 / `0.6.3-rc1`** (IMP-1 + IMP-2, desde `feature/imp-2`, firmado por el PO en local, sin publicar), en A33 y S25:
  - (a) backup cifrado de la bóveda de cada teléfono antes de empezar;
  - (b) adb install del RC encima del vc 6 de Play, sin desinstalar: bóveda intacta y el mensaje nuevo
    "Agregadas / Actualizadas / Conservadas" visible; más una instalación limpia del RC;
  - T2 de IMP-2 con logcat capturando al importar el CSV por error.
- **Oficial vc 8 / `0.6.3`** (tag sobre `main`, por Play): 🔍 confirmar que Play lo ofrece en los dos teléfonos con el
  RC instalado. Si no lo ofrece, anotarlo como hallazgo antes de mandar RCs a los testers.
- **Caso "Actualizadas" en la prueba manual de IMP-1:** importar en el móvil, sobre una bóveda con la versión vieja,
  el backup exportado desde el escritorio después de la edición → "Actualizadas: 1".

---

## Pendientes de DV-1 (seguimiento, no bloquean el Sprint Goal)

| # | Pendiente | Responsable |
|---|---|---|
| a | Formato de las huellas del registro de verificación de desarrolladores | PO |
| b | Ubicación del keystore heredado | PO |
| c | Huella de firma en la página de descargas de dacmosgroup.co | PO / proyecto Website |

---

## Standup log

```
2026-12-01 — Planning del Sprint 5 (PO). Meta: la restauración del backup es confiable y clara. Items: IMP-1, IMP-2, UX-DEL-1, UX-EXP-1; BRAND-1 en el build vc 7 / 0.6.3; IOS-EXP-1 se sigue en el standup sin bloquear el cierre. PS-2: día 2 de 14; 17 de 23 testers identificados. Siguiente: IMP-1 (fusion.js + test permanente) en una rama. Bloqueos: ninguno.
2026-12-01 — IMP-1 en `feature/imp-1`: `fusion.js` puro e idéntico en los dos forks (`5919992`), Caso 2 con `resolverFusion`, retorno `{ total, agregadas, actualizadas, conservadas }` y mensaje con los tres conteos en ES/EN/PT-BR (formato "etiqueta: número", sin problemas de plural); `fusion.js` en el precache (54 entradas OK). `npm test` 14/14 (T1–T6 + orden, los dos forks; con la regla alterada en un fork fallan 2). `tests/imp1-verify.mjs` (temporal, `fc6efc4`): 13/13 por fork (Casos 1, 2 y 3, T1–T4 de punta a punta, contraseña incorrecta y credencial inválida sin escritura). `verify-crypto-sync.sh` exit 0 con la sección 6 (con un import agregado a `fusion.js` falla). `deploy-pwa.yml` en `ubuntu-24.04` (`c3b1fc0`). Siguiente: preview de la rama y pruebas manuales (PWA escritorio y móvil, Extension con perfil de prueba); después IMP-2 sobre la misma rama. Bloqueos: ninguno.
2026-12-01 — Revisión del arquitecto de IMP-1: push y preview aprobados; IMP-2 va en `feature/imp-2` creada desde `feature/imp-1` (el APK del teléfono sale de ahí). Hecho: caso de fecha futura del backup (> ahora + 24 h) en `tests/imp1-verify.mjs`, 16/16 por fork (en el test permanente ya estaba como T6); fixtures de `tests/` verificados sintéticos; regla de fusión, tope a fechas futuras y limitación de borrados documentados (`documento-tecnico.md` §6 "Backup cifrado" y §33); TOMB-1 al backlog. El campo es `modificado` (no `updatedAt`). Siguiente: push de `feature/imp-1`, preview, PR aparte de `verify-vendored.yml` a `ubuntu-24.04`. Bloqueos: ninguno.
2026-12-01 — Push de `feature/imp-1` y preview: run #43, sirve `SW_DEPLOY_ID = 49dec4d` (`fusion.js` 200, mensaje nuevo en `strings.es.js`). Rama `ci/verify-vendored-runner` (`verify-vendored.yml` → `ubuntu-24.04`) subida para PR aparte. Gate de firma cerrado por el arquitecto: RC vc 7 / `0.6.3-rc1` firmado en local por el PO, por adb, sin publicar; oficial vc 8 / `0.6.3` por Play. IMP-2 en `feature/imp-2` (desde `feature/imp-1`): `6a69e15` (lectura y parseo separados con códigos propios, textos (a)/(c)/(d) en ES/EN/PT-BR, sin `console.error`; la Extension suma el texto de contraseña distinta). Chequeo de lógica con el motor real: T1–T5 OK, el CSV no deja fragmentos en el texto. **RC: `027f761`** (vc 7 / `0.6.3-rc1`). Siguiente: el PO compila el RC desde `027f761` y prueba en A33 y S25; preview de IMP-1 en escritorio y móvil; Extension con perfil de prueba. Bloqueos: ninguno.
2026-12-01 — Preview de IMP-1 en escritorio (PO): mensaje correcto ("Added: 1 · Updated: 0 · Kept: 1"), pero la lista del vault no mostraba la credencial restaurada hasta bloquear y desbloquear → **IMP-3** (la sesión no se refrescaba tras importar; el siguiente guardado habría pisado lo importado; ya pasaba antes de IMP-1). Arreglo en `feature/imp-1` (`6b35da1`): PWA recarga la sesión desde IDB (si falla, bloquea); Extension avisa con `VAULT_IMPORTADO` y las pestañas del vault se bloquean. En la Extension se confirmó por código (la pestaña del vault guarda su lista completa); la prueba manual lo confirma. Función de recarga verificada con el motor real; no hay test del handler (sin DOM en `node:test`). Otros caminos que escriben fuera de la sesión: el asistente CSV de la PWA y dos pestañas de la PWA → REV-1. Siguiente: merge de `imp-1` en `imp-2` y RC nuevo. Bloqueos: ninguno.
2026-12-01 — `feature/imp-1` (con IMP-3) mergeada en `feature/imp-2` (`016596d`); conflictos en el handler de la PWA y en los docs resueltos (se conservan IMP-2 e IMP-3). Sobre el merge: `npm test` 14/14, `imp1-verify` verde, `verify-crypto-sync.sh` 0, precache 54 OK, chequeos de IMP-2 e IMP-3 verdes. **RC nuevo: `016596d`** (vc 7 / `0.6.3-rc1`; reemplaza a `027f761`, que nunca se compiló ni se instaló). Siguiente: el PO compila el RC y prueba en A33 y S25; prueba manual de IMP-3 en el preview y en la Extension. Bloqueos: ninguno.
2026-12-01 — Preview de `feature/imp-1` redesplegado (run #45, con IMP-3). Prueba del PO en escritorio (incógnito nuevo): exportar A; editar banco, borrar correo, crear tienda; importar A → "Added: 1 · Updated: 0 · Kept: 1" y, **sin bloquear**, el vault muestra las tres; después borrar tienda, bloquear y desbloquear → quedan banco y correo. Criterio de IMP-3 cumplido en PWA escritorio. Siguiente: PWA móvil con el caso "Actualizadas", Extension con la pestaña del vault abierta, RC en A33 y S25. Bloqueos: ninguno.
2026-12-01 — Preview de `feature/imp-1` en el móvil (PO, Android, Chrome), caso "Actualizadas": Banco creado en el móvil (`vieja000`) → backup → importado en el escritorio ("Added: 1 · Updated: 0 · Kept: 0") → editado a `nueva999` en el escritorio → backup → importado en el móvil: "Added: 2 · Updated: 1 · Kept: 0" (Updated = el Banco del móvil; Added = las dos credenciales que el escritorio tenía de la prueba anterior). Sin bloquear, el vault del móvil muestra las tres (IMP-3 también en el móvil). "Banco" y "banco" son dos credenciales con `id` distinto: la fusión es por `id`, no por nombre. Preview de IMP-1 aprobado en escritorio y móvil. Siguiente: Extension con la pestaña del vault abierta; después el RC en A33 y S25. Bloqueos: ninguno.
2026-12-01 — IMP-1 + IMP-3 probados por el PO: preview de `feature/imp-1` (run #45) en escritorio (sesión refrescada sin bloquear; borrar después de importar conserva lo importado) y en el móvil (caso "Actualizadas": "Added: 2 · Updated: 1 · Kept: 0"); Extension load-unpacked con el perfil de prueba: importar devuelve los conteos correctos y la pestaña del vault abierta se bloquea sola al importar desde Ajustes (el bloqueo por inactividad está en 5 min, y verificado en el código que esa pestaña no tiene bloqueo propio: solo la recarga `VAULT_IMPORTADO`). **Merge de `feature/imp-1` en `main`** (`20acf84`): `npm test` 14/14, `imp1-verify` verde, `verify-crypto-sync.sh` 0, precache 54 OK. PWA a producción con la versión visible 0.6.2 (decisión del PO: el arreglo de IMP-3 sale ya; el número sube con el release 0.6.3 junto con Android vc 8). Siguiente: RC (`feature/imp-2`) en A33 y S25. Bloqueos: ninguno.
2026-12-02 — **RC vc 7 / 0.6.3-rc1 en A33, camino de actualización ✅.** Compilado por el PO desde `feature/imp-2` (solo docs después de `016596d`); `cap sync` previo con `engine.js` y `fusion.js` idénticos en `web/` y en el APK. APK: firma `B9:3E…E3:FC` (`dacmos-pm`), vc 7 / `0.6.3-rc1`, SHA-256 `cdcf5d7c…158bcf73`. `adb install -r` sobre vc 6 de Play → vault intacto (3 credenciales), pie "v0.6.3-rc1". **IMP-1:** exportar → editar nota de una credencial y guardar → importar = "Agregadas 0 · Actualizadas 0 · Conservadas 3"; después borrar otra credencial → importar el mismo backup = "Adicionadas 1 · Atualizadas 0 · Mantidas 2", y la nota editada después del backup se conserva. **IMP-3:** la credencial restaurada aparece en la lista sin bloquear y desbloquear. **IMP-2:** el selector de "Importar backup" solo acepta `.json` (`accept=".json"`), así que el CSV sale en gris (primera barrera, esperado); JSON truncado y CSV renombrado a `.json` (datos sintéticos con una marca única) → "El archivo seleccionado no es un backup válido de Dacmos PM.", sin fragmentos del archivo en la UI. **T2:** logcat capturado durante toda la prueba (~340 000 líneas): la marca no aparece, y tampoco ninguna línea de consola del WebView, ni siquiera el `console.log` de arranque de `app.js` → el build de release no escribe la consola en logcat (anotado en LOG-1). **T6:** textos en ES y PT-BR. Siguiente: S25 con instalación limpia. Bloqueos: ninguno.
2026-12-02 — **RC vc 7 / 0.6.3-rc1 en S25, instalación limpia ✅** (el mismo APK, `cdcf5d7c…`). Desinstalada la vc 6 de Play (vault de prueba, con OK del PO) → `adb install` → vault nuevo con 4 credenciales, pie "v0.6.3-rc1", UI en inglés. **IMP-1:** exportar → editar la nota de una credencial → borrar otra → importar = "Added: 1 · Updated: 0 · Kept: 3", y la nota editada después del backup se conserva. **IMP-3:** la credencial borrada vuelve a la lista sin bloquear y desbloquear (confirmado por el PO). **IMP-2:** JSON truncado y CSV renombrado a `.json` → "The selected file is not a valid Dacmos PM backup.", sin fragmentos del archivo. **T2:** logcat de toda la prueba (~135 000 líneas) sin la marca ni líneas de consola del WebView (igual que en A33). **T6:** EN. **Con A33 + S25, el RC cumple la parte de teléfono de la DoD de IMP-1, IMP-2 e IMP-3.** Siguiente: UX-DEL-1 y UX-EXP-1; el build oficial (vc 8 / 0.6.3, por Play) sale del tag `v0.6.3` en `main` cuando estén todos los items y BRAND-1. Bloqueos: ninguno.
2026-12-02 — Fuera de los items del sprint, con decisión del arquitecto: `chore/gitattributes-cws` mergeada en `main` (`8664801`): `.gitattributes` con regla general LF (`android/` incluido; se descartó `android/** -text` porque metía 28 archivos con CRLF), `.bat`/`.cmd`/`.ps1` con CRLF y `web/libs/** -text` al final; `renormalize` sin cambios; `verify-crypto-sync.sh` 0, `check-precache.sh` 0, `SHA256SUMS` OK. `scripts/build-cws-zip.sh` (`5d85c01`, `af20376`): ZIP de CWS desde un tag anotado en `main`, verificado archivo por archivo contra el tag; imprime SHA-256 y versión de Git. Procedimiento en `documento-tecnico.md`. Hallazgo: `android/gradlew` (y `gradlew` de la raíz) están en `100644` desde `7cd3070` (Windows no guarda el bit de ejecución) → reportado al arquitecto, sin tocar. Bloqueos: ninguno.
2026-12-02 — Decisiones del arquitecto aplicadas en `main`: **`8664801`** (`.gitattributes`); **`46dec4c`** (merge `850cccb`): `chmod +x` en `android/gradlew` y `gradlew` → `100755`, y editar uno desde Windows y hacer stage conserva el `100755` (`core.fileMode=false`; verificado y descartado); **`41c8149`**: procedimiento de CWS en `main` como subsección propia al final del §33 ("Publicación en Chrome Web Store y fin de línea"). El cherry-pick literal de `2cece4b` no aplicaba: edita la sección "Reglas de versión de los RC", que `main` todavía no tiene (la agregó `3d23b66` en esta rama). En `feature/imp-2` se sacó la copia del procedimiento y queda una referencia, para que el merge no lo duplique. Bloqueos: ninguno.
2026-12-02 — **Release partido en dos** (arquitecto): 0.6.3 sale ya con IMP-1, IMP-2 e IMP-3 (lo probado en el RC1); UX-DEL-1, UX-EXP-1 y BRAND-1 pasan a 0.6.4 (RC vc 9 / `0.6.4-rc1`, oficial vc 10), porque el arreglo de integridad de datos no espera a la UX. **`feature/imp-2` mergeada en `main`** (`da5da21`; el conflicto del standup se resolvió conservando las entradas de las dos ramas) y **bump** (`c942d41`): Android vc 8 / `0.6.3`, PWA `0.6.3`, Extension 0.5.2. 🔍 Diff contra `016596d` (RC1) en rutas de app: solo `versionCode`/`versionName`, las dos `version` de los manifests y el modo `100755` de los dos `gradlew`; el resto es docs, `scripts/build-cws-zip.sh`, `verify-vendored.yml` (`ubuntu-24.04`) y `.gitattributes`. `npm test` 14/14, `verify-crypto-sync.sh` 0, precache 54 OK, `SHA256SUMS` OK. Siguiente: T1–T6 de IMP-2 en la Extension (PO), push de `main` (deploy de la PWA 0.6.3), tag `v0.6.3`, AAB vc 8 a la interna y smoke en A33 y S25. Bloqueos: ninguno.
2026-12-02 — **IMP-2 en la Extension 0.5.2 (load-unpacked desde `main`, perfil de prueba), T1–T6 ✅** con archivos sintéticos comprobados antes contra el motor real. T1: el archivo se borra entre elegirlo y confirmar → "No se pudo leer el archivo…" (con el archivo todavía presente sale "Archivo no válido", como corresponde). T2: CSV renombrado a `.json` y JSON truncado → "Archivo no válido…", sin la marca del archivo en pantalla. T3: credencial sin `password` → "credenciales dañadas; no se importó nada". T4: `__version` futuro → texto de formato más nuevo. T5: contraseña incorrecta, contraseña distinta a la del vault local y JSON que no es un backup → cada uno con su texto. T6: ES, EN y PT-BR (idioma de Chrome). De paso, un import accidental de un backup propio del perfil de prueba fusionó sin perder nada (IMP-1 en la Extension). Siguiente: push de `main` (PWA 0.6.3), tag `v0.6.3`, AAB vc 8 a la interna. Bloqueos: ninguno.
2026-12-02 — **Oficial vc 8 / 0.6.3 en la pista interna de Play, smoke ✅ en A33 y S25.** Tag anotado `v0.6.3` sobre `main` (`399ed60`); PWA 0.6.3 en producción (`SW_DEPLOY_ID = 399ed60`). AAB compilado por el PO desde el tag (`cap sync` con `engine.js` y `fusion.js` idénticos; en PowerShell la propiedad va entre comillas: `"-Pdpm.signing=upload"`, si no, PowerShell la corta en el punto y el build se niega a seguir); firmado con la clave de subida (`7C:1C…AD:94`, la misma del AAB vc 4), vc 8 / `0.6.3`, assets idénticos al tag; SHA-256 `18437a55…2eba744f`. En Play: única mejora activa "Releases are signed by Google Play", Automatic protection apagada; único aviso, el archivo de deobfuscación (no aplica: `minifyEnabled false`). 🔍 **Play ofrece la actualización encima del RC instalado por adb** en los dos teléfonos: A33 (vc 7 → vc 8, primera instalación del 19-nov) y S25 (vc 7 instalado limpio → vc 8); sin desinstalar, bóveda intacta (3 y 4 credenciales) y el instalador pasa a ser Play. APK entregado por Play (igual en los dos): firma `B9:3E…E3:FC`, sin `pairip`, `classes.dex` y todos los assets idénticos al AAB. La misma release (8 / 0.6.3, sin la vc 6) se promovió a la Alpha y se envió a revisión de Google (Managed publishing apagado: se publica sola al aprobarse). Siguiente: Extension 0.5.2 a CWS (tag según el arquitecto), a revisión con publicación manual, y publicarla cuando vc 8 llegue a la Alpha. Bloqueos: ninguno.
2026-12-02 — **Extension 0.5.2 lista para CWS.** Decisión del arquitecto: tag anotado **`ext-v0.5.2`** sobre `399ed60` (el mismo commit que `v0.6.3`); `v*` = Android/PWA, `ext-v*` = Extension, `v0.5.1` queda como tag heredado. 🔍 `build-cws-zip.sh` no validaba la versión del manifest contra el tag → agregado (`9cda71f`): un tag `ext-v*` tiene que tener la forma `ext-vX.Y.Z` y coincidir con `manifest.json`, y el ZIP toma el nombre de esa versión. Probado con tags temporales (borrados): versión distinta, forma inválida y tag ligero → no arma nada; `v0.5.1` sigue dando el mismo ZIP (`0295f125…6c059`). Cambios del contenido contra `v0.5.1`: exactamente los esperados (`fusion.js` nuevo; los 3 `_locales`, `engine.js`, `settings.js` y `vault.js`; `manifest.json`). **ZIP `dacmos-pm-ext-v0.5.2-cws.zip`: 40 archivos byte a byte iguales al tag, SHA-256 `0973d529002118b9d489aa66333f24fd99b052510c15eebb230cef823a5ef4c5`, `git version 2.54.0.windows.1`.** Siguiente: el PO lo envía a CWS con publicación manual; se publica cuando Play apruebe vc 8 para la Alpha. Bloqueos: ninguno.
2026-12-02 — **Extension 0.5.2 enviada a revisión de CWS** (PO): borrador 0.5.2 con los mismos idiomas y permisos que 0.5.1 (storage, alarms, identity, permiso de host). Ficha actualizada en ES/EN/PT-BR desde `docs/cws-assets/listing/` (estaba en 0.5.0 en el repo; la del dashboard decía 0.5.1): bloque "Nuevo en v0.5.2" con la restauración que no pisa cambios, sin número de versión en "Funciones principales" y el idioma como una función más. Tag `ext-v0.5.2` publicado. Se publica cuando Play apruebe vc 8 para la Alpha. Bloqueos: ninguno.
2026-12-02 — **vc 8 / 0.6.3 publicado en la Alpha** (envío 4 a revisión de Play, aprobado el mismo día). **IMP-1, IMP-2 e IMP-3 ✅ DONE** (DoD completa: pruebas del gate, `npm test`, `verify-crypto-sync`, PWA escritorio y móvil, Android en teléfono con instalación limpia y actualización, Extension; build oficial en la interna y la Alpha). Queda del release: la Extension 0.5.2 en revisión de CWS con publicación manual; como vc 8 ya está en la Alpha, se publica apenas CWS la apruebe. Siguiente: avisar a los testers de PS-2 (Google no les avisa) y 0.6.4 (UX-DEL-1, UX-EXP-1, BRAND-1). Bloqueos: ninguno.
2026-12-02 — **DV-1 ✅ y APK de 0.6.3 en GitHub Releases.** Huella oficial de firma (SHA-256 completa, en los dos formatos) publicada en el README ("Verificar la firma (Android)") y en `docs/plantilla-notas-release-android.md`. **Release `v0.6.3`** en GitHub (Latest, sobre `399ed60`) con el APK universal de vc 8 descargado de Play Console, no compilado aparte: 🔍 `apksigner` → `B9:3E…E3:FC`, vc 8 / 0.6.3, sin `pairip`, `classes.dex` y `assets/` idénticos al APK que entrega Play; SHA-256 del archivo `77629eec…48180`, igual en las notas, en el digest de GitHub y en la descarga pública. **Se retiró el APK de v0.4.0** de su Release (la Release, sus notas y el tag se quedan; las notas avisan cómo migrar a la última release). Documento técnico: corregida la nota AAB-1b de §31 y `docs/f4.6-keystore.md`, y nueva "Historia de firmas por release" en §33 con la regla de verificar con `apksigner` contra el artefacto publicado. README: Play en prueba cerrada (Alpha).
2026-12-02 — **IOS-EXP-1, tester de iPhone (pt-BR):** instalación en la pantalla de inicio (ícono "Dacmos PM"), primer arranque y bóveda nueva en portugués, y conexión con OneDrive sin problema ✅. Todavía no probó exportar ni restaurar: se le mandaron esos pasos. IOS-EXP-1 sigue abierto. Ramas con trabajo sin mergear: `feature/ux-del-1` (0.6.4, hay que rebasarla), `feature/ver-id` (sin PR) y `docs/pre-v0.4.0` (vieja, por revisar); no hay PRs abiertos.
2026-12-02 — Feedback de PS-2 (Android 0.6.2, fuente del sistema normal): textos cortados en el Generador (el texto inicial se parte a mitad de palabra por el `word-break: break-all` de la contraseña; "GENERA…" y "BLOQUE…" en la barra inferior; el valor de la longitud toca el borde en PT-BR). Decisión del PO: **UX-GEN-1** entra en 0.6.4 con etiquetas cortas, y en español "Vault" pasa a "Bóveda" (**I18N-ES-1**, también en 0.6.4; la Extension, en su próxima versión). El RC vc 9 sale con los cinco: UX-DEL-1, UX-EXP-1, UX-GEN-1, I18N-ES-1 y BRAND-1. Bloqueos: ninguno.
2026-12-03 — **IOS-EXP-1 ✅ en iPhone** (tester de iPhone, PWA 0.6.3 desde el ícono, instalación limpia): 3 cuentas creadas, modo avión abre la app sin aviso (PWA-OFF-1 confirmado otra vez), exportar → "Your encrypted backup is ready" → Guardar en Archivos, y restaurar tras borrar una cuenta → "Added: 1 · Updated: 0 · Kept: 2" y la cuenta vuelve. El backup vacío del 2-dic no era un fallo de la app: en esa prueba las cuentas no se habían creado. **Hallazgo nuevo (sin decidir):** en iPhone, al escribir la contraseña en la ventana de exportar/importar, iOS hace zoom y no vuelve: la pantalla queda ampliada ~11 % y cortada por los dos lados (Ajustes y después la lista). Causa probable: `.dpm-pass-modal__input` usa `font-size: 0.9rem` (14,4 px), y Safari amplía todo campo con letra menor de 16 px al enfocarlo (16 / 14,4 = 1,11, igual a lo medido en las capturas). CWS aprobó la Extension 0.5.2 (lista para publicar antes del 3-ene-2027; publicación manual del PO). Bloqueos: ninguno.
2026-12-03 — Decisión del PO: el zoom entra en 0.6.4 como **IOS-ZOOM-1** (item 7; el RC vc 9 sale con UX-DEL-1, UX-EXP-1, UX-GEN-1, I18N-ES-1, IOS-ZOOM-1 y BRAND-1). **Extension 0.5.2 publicada** (PO): el panel de CWS muestra "Published - public" con 0.5.2 en borrador y en publicado; la ficha pública todavía mostraba 0.5.1 minutos después (propagación de la tienda). Bloqueos: ninguno.
2026-12-03 — Aclaración de la tester de iPhone: en sus pruebas, "modo avión" es también Wi-Fi apagado, sin ninguna conexión; la app funciona (PWA-OFF-1 en iOS sin red real). **IOS-ZOOM-1** en `fix/ios-zoom-1` (`2990555`): `.dpm-pass-modal__input` pasa de `0.9rem` a `1rem` (16 px); es el único campo de la PWA por debajo de 16 px (los `.input` ya están en `1rem`, la raíz en 16 px; el viewport no se toca, sin `maximum-scale`). `npm test` 14/14, precache 54 OK, `verify-crypto-sync.sh` 0. Preview run #49 (sirve `1rem`, `SW_DEPLOY_ID = 2990555`). Decisión del PO: a producción de la PWA esta noche, antes de 0.6.4 (como IMP-3), para que la tester lo pruebe en su recorrido; merge `0385209` en `main`. Play (Installed audience, 1-dic): 15. Siguiente: prueba en iPhone (enfocar la contraseña en exportar/importar: sin zoom); Android entra en el RC vc 9. Bloqueos: ninguno.
```

---

## Fuera de alcance (explícito)

- **LOG-1:** sin prioridad hasta el resultado de T2 de IMP-2 (lo decide el PO).
- **TEST-CI-1:** sin prioridad (lo decide el PO), aunque IMP-1 deja el primer test permanente.
- Biometría para exportar el backup: no entra en UX-EXP-1 (iría por gate).
- `FLAG_SECURE` opcional en Android, CSP-STY-1, CSP-APK-1, DEP-1, SC-2, SC-3, SC-4, H-9, IOS-0.
- DV-1 y PS-2: dependen de terceros (soporte de Google, testers); se siguen en el standup, no son trabajo de dev.
