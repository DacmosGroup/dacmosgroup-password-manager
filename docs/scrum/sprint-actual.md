# Sprint 5 — la restauración del backup es confiable y clara

**Estado:** EN CURSO
**Inicio:** 2026-12-01
**Tope blando:** ~2 semanas de trabajo efectivo

---

## Sprint Goal

Restaurar un backup nunca pierde en silencio lo que el usuario editó después; si algo falla, el mensaje dice por qué y qué
hacer. Los testers de PS-2 encuentran cómo eliminar una credencial y entienden por qué se pide la contraseña maestra al
exportar. Todo llega en un build de Android, **vc 7 / 0.6.3**, con "Dacmos PM" bajo el ícono.

---

## Items comprometidos

Orden de trabajo decidido por el PO: primero el bloque de importación (IMP-1 + IMP-2 se entregan y se prueban juntos),
después los dos de UX.

| # | ID | Item | Talla | Gate | Estado |
|---|---|---|---|---|---|
| 1 | IMP-1 | La importación de un backup no pisa ediciones posteriores sin aviso | S–M | ✅ cerrado 2026-12-01 (opción (a) por `modificado`, T1–T8) | 🔄 hecho en PWA y Extension (merge `20acf84`, PWA en producción `90a384c`); pendiente Android (RC `016596d`) |
| 2 | IMP-2 | Mensajes de error de importación con causa visible | S | No (UX en el handler; decisión del arquitecto 2026-12-01) | ⬜ TODO |
| 3 | UX-DEL-1 | Botón Eliminar en la pantalla de edición de la credencial | S | No (UX; OK del PO) | ⬜ TODO |
| 2b | IMP-3 | La sesión se refresca tras importar un backup (parte del DoD de IMP-1) | S | No (UI y estado de sesión; arquitecto 2026-12-01) | 🔄 hecho en PWA y Extension (merge `20acf84`, PWA en producción `90a384c`); pendiente Android (RC `016596d`) |
| 2c | VER-ID | El ID del deploy junto a la versión en Ajustes de la PWA ("0.6.2 · 90a384c") | S | No (OK del PO; arquitecto 2026-12-01) | 🔄 hecho en `feature/ver-id` (`84445ca` + `3d12d0f`, el pie con `textContent`); falta el preview y el merge |
| 4 | UX-EXP-1 | Explicar por qué se pide la contraseña maestra al exportar el backup | S | No (texto; OK del PO) | ⬜ TODO |

**En el build del sprint, sin contar como item:** **BRAND-1** ("Dacmos PM" bajo el ícono en Android: `app_name`,
`title_activity_main` y `appName` en `capacitor.config.ts`; la ficha de Play conserva el nombre completo).

**Validación en el dispositivo que se sigue en el standup, sin bloquear el cierre (Retro del Sprint 4):** **IOS-EXP-1**,
la prueba de exportar y restaurar en un iPhone real. El código está en producción desde 0.6.2. Si la prueba falla, se
abre un bug.

**Build del sprint** (las mismas reglas que en el Sprint 4):
- El AAB **vc 7 / 0.6.3** sale de un tag `v0.6.3` sobre `main`, después de mergear todos los items y BRAND-1.
- Primero se publica en la pista **interna** y se prueba en A33 (actualización desde vc 6) y S25 (instalación limpia).
- Después se promueve **la misma release** a la Alpha.
- La Extension recibe IMP-1 e IMP-2 en el código dentro de este sprint, pero sale a CWS con su próximo release, no como hotfix.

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
- **vc 7:** actualización vc 6 → vc 7 desde Play con la bóveda intacta, más una instalación limpia.

---

## Standup log

```
2026-12-01 — Planning del Sprint 5 (PO). Meta: la restauración del backup es confiable y clara. Items: IMP-1, IMP-2, UX-DEL-1, UX-EXP-1; BRAND-1 en el build vc 7 / 0.6.3; IOS-EXP-1 se sigue en el standup sin bloquear el cierre. PS-2: día 2 de 14; 17 de 23 testers identificados. Siguiente: IMP-1 (fusion.js + test permanente) en una rama. Bloqueos: ninguno.
2026-12-01 — IMP-1 en `feature/imp-1`: `fusion.js` puro e idéntico en los dos forks (`5919992`), Caso 2 con `resolverFusion`, retorno `{ total, agregadas, actualizadas, conservadas }` y mensaje con los tres conteos en ES/EN/PT-BR (formato "etiqueta: número", sin problemas de plural); `fusion.js` en el precache (54 entradas OK). `npm test` 14/14 (T1–T6 + orden, los dos forks; con la regla alterada en un fork fallan 2). `tests/imp1-verify.mjs` (temporal, `fc6efc4`): 13/13 por fork (Casos 1, 2 y 3, T1–T4 de punta a punta, contraseña incorrecta y credencial inválida sin escritura). `verify-crypto-sync.sh` exit 0 con la sección 6 (con un import agregado a `fusion.js` falla). `deploy-pwa.yml` en `ubuntu-24.04` (`c3b1fc0`). Siguiente: preview de la rama y pruebas manuales (PWA escritorio y móvil, Extension con perfil de prueba); después IMP-2 sobre la misma rama. Bloqueos: ninguno.
2026-12-01 — Revisión del arquitecto de IMP-1: push y preview aprobados; IMP-2 va en `feature/imp-2` creada desde `feature/imp-1` (el APK del teléfono sale de ahí). Hecho: caso de fecha futura del backup (> ahora + 24 h) en `tests/imp1-verify.mjs`, 16/16 por fork (en el test permanente ya estaba como T6); fixtures de `tests/` verificados sintéticos; regla de fusión, tope a fechas futuras y limitación de borrados documentados (`documento-tecnico.md` §6 "Backup cifrado" y §33); TOMB-1 al backlog. El campo es `modificado` (no `updatedAt`). Siguiente: push de `feature/imp-1`, preview, PR aparte de `verify-vendored.yml` a `ubuntu-24.04`. Bloqueos: ninguno.
2026-12-01 — Preview de IMP-1 en escritorio (PO): mensaje correcto ("Added: 1 · Updated: 0 · Kept: 1"), pero la lista del vault no mostraba la credencial restaurada hasta bloquear y desbloquear → **IMP-3** (la sesión no se refrescaba tras importar; el siguiente guardado habría pisado lo importado; ya pasaba antes de IMP-1). Arreglo en `feature/imp-1` (`6b35da1`): PWA recarga la sesión desde IDB (si falla, bloquea); Extension avisa con `VAULT_IMPORTADO` y las pestañas del vault se bloquean. En la Extension se confirmó por código (la pestaña del vault guarda su lista completa); la prueba manual lo confirma. Función de recarga verificada con el motor real; no hay test del handler (sin DOM en `node:test`). Otros caminos que escriben fuera de la sesión: el asistente CSV de la PWA y dos pestañas de la PWA → REV-1. Siguiente: merge de `imp-1` en `imp-2` y RC nuevo. Bloqueos: ninguno.
2026-12-01 — IMP-1 + IMP-3 probados por el PO: preview de `feature/imp-1` (run #45) en escritorio (sesión refrescada sin bloquear; borrar después de importar conserva lo importado) y en el móvil (caso "Actualizadas": "Added: 2 · Updated: 1 · Kept: 0"); Extension load-unpacked con el perfil de prueba: importar devuelve los conteos correctos y la pestaña del vault abierta se bloquea sola al importar desde Ajustes (el bloqueo por inactividad está en 5 min, y verificado en el código que esa pestaña no tiene bloqueo propio: solo la recarga `VAULT_IMPORTADO`). **Merge de `feature/imp-1` en `main`** (`20acf84`): `npm test` 14/14, `imp1-verify` verde, `verify-crypto-sync.sh` 0, precache 54 OK. PWA a producción con la versión visible 0.6.2 (decisión del PO: el arreglo de IMP-3 sale ya; el número sube con el release 0.6.3 junto con Android vc 8). Siguiente: RC (`feature/imp-2`) en A33 y S25. Bloqueos: ninguno.
2026-12-01 — Revisión del arquitecto: la PWA en producción trae IMP-1 + IMP-3 pero muestra "0.6.2" como el Android vc 6, que no los trae → **VER-ID** (aprobado por el PO): Ajustes muestra la versión y el `SW_DEPLOY_ID` del SW que controla la página ("0.6.2 · 90a384c"); la página lo pide al SW por `postMessage` con un `MessageChannel` (solo acepta un commit corto en hex o `dev`; sin SW, como en el APK, queda solo la versión). Sin cambios en el workflow. Verificado: `016596d` = vc 7 / `0.6.3-rc1`, solo en `feature/imp-2`, nunca compilado; no contiene el commit `20acf84` pero sí todo el código de IMP-1 + IMP-3 (la diferencia de código con `20acf84` es IMP-2, la versión y el runner de `verify-vendored.yml`, que no va en el APK). Siguiente: preview de `feature/ver-id`; RC en A33 y S25; propuesta de publicación de la Extension en CWS. Bloqueos: ninguno.
2026-12-01 — Arquitecto: VER-ID aprobado con un cambio: el pie de Ajustes se escribe con `textContent`, nunca por el template HTML (la regex queda como segunda capa) → `3d12d0f`; `check-precache.sh` exit 0. **Extension 0.5.2 a CWS aprobada** (cierra el gate de distribución), a la espera del tag, con condiciones: (a) el diff de `manifest.json` contra 0.5.1 solo puede cambiar `version` (verificado hoy contra `e030171`, el bump a 0.5.1: sin cambios hasta `main`; se vuelve a comprobar sobre el tag; no existe un tag `v0.5.1`); (b) orden: RC en los dos teléfonos → merge de `feature/imp-2` → tag `v0.6.3` → ZIP desde el tag; (c) ZIP sin `tests/`, `scripts/`, `.git` ni archivos locales, con su SHA-256 en el standup; (d) `releases\` está fuera del repo (carpeta hermana), git no la ve. Prueba de IMP-2 en la Extension (T1–T6) antes del tag. Envío a CWS con publicación manual: se publica cuando vc 8 pase a la Alpha. Siguiente: preview de `feature/ver-id`. Bloqueos: ninguno.
```

---

## Fuera de alcance (explícito)

- **LOG-1:** sin prioridad hasta el resultado de T2 de IMP-2 (lo decide el PO).
- **TEST-CI-1:** sin prioridad (lo decide el PO), aunque IMP-1 deja el primer test permanente.
- Biometría para exportar el backup: no entra en UX-EXP-1 (iría por gate).
- `FLAG_SECURE` opcional en Android, CSP-STY-1, CSP-APK-1, DEP-1, SC-2, SC-3, SC-4, H-9, IOS-0.
- DV-1 y PS-2: dependen de terceros (soporte de Google, testers); se siguen en el standup, no son trabajo de dev.
