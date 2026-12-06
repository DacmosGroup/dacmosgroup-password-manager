# Sprint 5 — la restauración del backup es confiable y clara · CERRADO

**Inicio:** 2026-12-01 · **Cierre:** 2026-12-06
**Sprint Goal:** Restaurar un backup nunca pierde en silencio lo que el usuario editó después; si algo falla, el mensaje dice
por qué y qué hacer. Los testers de PS-2 encuentran cómo eliminar una credencial y entienden por qué se pide la contraseña
maestra al exportar. Todo llega en dos builds de Android: **vc 8 / 0.6.3** (importación) y **vc 10 / 0.6.4** (UX, con
"Dacmos PM" bajo el ícono).
**Resultado del Goal:** ✅ cumplido. IOS-ZOOM-1, que entró a mitad del sprint y no es parte del Goal, tiene el código en
producción y la prueba en iPhone pendiente: se sigue en el standup sin bloquear el cierre.
**Standup log completo:** `docs/scrum/sprint-actual.md` en `4dcb81d` (último commit antes del cierre)

---

## Sprint Review

### Incremento demostrado

| ID | Item | Talla | Aceptación PO | Nota |
|---|---|---|---|---|
| IMP-1 | La importación de un backup no pisa ediciones posteriores sin aviso | S–M | ✅ aceptado | Gate cerrado el 1-dic, opción (a) por `modificado`, T1–T8. `fusion.js` puro por fork, primer test permanente (`npm test`). Release 0.6.3. |
| IMP-2 | Mensajes de error de importación con causa visible | S | ✅ aceptado | Textos (a), (c) y (d); sin `console.error('[IMPORT]', err)`. T2 con build de release: nada del archivo en la UI ni en logcat. Release 0.6.3. |
| IMP-3 | La sesión se refresca tras importar un backup | S | ✅ aceptado | Parte del DoD de IMP-1. Release 0.6.3. |
| UX-DEL-1 | Botón Eliminar en la pantalla de edición de la credencial | S | ✅ aceptado | El RC1 dejaba el botón bajo los botones del sistema; arreglo `218f6c9` en el RC2. Release 0.6.4. |
| UX-EXP-1 | Explicar por qué se pide la contraseña maestra al exportar | S | ✅ aceptado | Texto en ES/EN/PT-BR. Release 0.6.4. |
| UX-GEN-1 | Textos cortados en el Generador y en la barra inferior | S | ✅ aceptado | Entró el 2-dic por feedback de PS-2. Etiquetas cortas; `nav.lock.aria` con el texto completo para lectores de pantalla. Release 0.6.4. |
| I18N-ES-1 | En español, "Vault" pasa a "Bóveda" | S | ✅ aceptado | Entró el 2-dic por feedback de PS-2. PWA y Android; la Extension, en su próxima versión. Release 0.6.4. |
| IOS-ZOOM-1 | La ventana de contraseña no deja la pantalla ampliada en iPhone | S | ↩️ código aceptado; falta la prueba en iPhone | Entró el 3-dic (hallazgo de la prueba de IOS-EXP-1). `.dpm-pass-modal__input` de `0.9rem` a `1rem`, sin tocar el `viewport`. PWA desde el 3-dic (`0385209`), Android en vc 10. |

**Fuera de la cuenta de items:** **BRAND-1** ("Dacmos PM" bajo el ícono en Android) entregado en vc 10. **IOS-EXP-1**
(arrastre del Sprint 4, solo la prueba): ✅ confirmado en un iPhone real el 3-dic con la PWA 0.6.3.

Builds del sprint (el sprint se partió en dos releases por decisión del arquitecto, 2-dic: el arreglo de integridad de
datos no esperó a la UX):

| Release | Alcance | Android | PWA | Extension | GitHub |
|---|---|---|---|---|---|
| **0.6.3** | IMP-1, IMP-2, IMP-3 | RC vc 7 → oficial **vc 8** (tag `v0.6.3`), interna + Alpha (2-dic) | 0.6.3 | **0.5.2** (`ext-v0.5.2`), publicada en CWS el 3-dic | `v0.6.3` con el APK universal de Play |
| **0.6.4** | UX-DEL-1, UX-EXP-1, UX-GEN-1, I18N-ES-1, IOS-ZOOM-1, BRAND-1 | RC vc 9 (rc1 → rc2) → oficial **vc 10** (tag `v0.6.4`), interna + Alpha (4-dic) | 0.6.4 | — | `v0.6.4` (Latest) con el APK universal de Play |

### Verificación

- **0.6.3:** pruebas T1–T8 del gate de IMP-1 y T1–T6 de IMP-2; `npm test` en verde; `verify-crypto-sync.sh` exit 0 con la
  fila de `fusion.js`. PWA en escritorio y móvil, Extension con el perfil de prueba. RC vc 7 en A33 (actualización
  encima de vc 6) y S25 (instalación limpia), con T2 y logcat capturando. Oficial vc 8 por Play en los dos teléfonos.
- **0.6.4:** preview por rama (run #51) en escritorio y A33. RC vc 9: rc1 en A33 con el hallazgo del botón Eliminar, rc2
  en A33 (actualización) y S25 (instalación limpia). Oficial vc 10 por Play en los dos teléfonos.
- **APK que entrega el canal (DoD):** en vc 8 y vc 10, firma solo `B9:3E…`, sin `pairip`, `classes.dex` idéntico al AAB.
  El APK universal de GitHub se descargó de Play Console y se comparó con el instalado en los teléfonos.
- **IOS-ZOOM-1:** preview run #49 sirve `1rem`; es el único campo de la PWA que estaba bajo 16 px (raíz en 16 px, los
  `.input` en `1rem`). `npm test` 14/14, precache OK, `verify-crypto-sync.sh` 0. **No probado en un iPhone real.**

### Fuera del incremento

- **IOS-ZOOM-1:** queda **solo la prueba en iPhone** (exportar e importar, escribir la contraseña y comprobar que la
  pantalla no queda ampliada). El código no cambia. Lo pueden hacer los testers de iPhone de PS-2 (EE. UU. y Brasil); se
  sigue en el standup sin bloquear el siguiente sprint. Si falla, se reabre como bug con lo que se observe.
- **Nuevos en el backlog durante el sprint, sin prioridad (la pone el PO):** TOMB-1 y REV-1 (los dos con gate), LOG-1 y
  A11Y-1. LOG-1 puede esperar según la regla del arquitecto: el build de release no escribe la consola del WebView en
  logcat (resultado de T2 en A33 y S25).
- **Play no ofreció la actualización enseguida:** en A33 y S25, vc 10 llegó con el enlace de tester y no apareció en
  "Buscar actualizaciones". Con 0.6.3, a los testers de casa la actualización automática les llegó unas 24 h después.
- **PS-2:** día 7 de 14 el 6-dic; producción se puede pedir desde ≈ 14–16-dic. Depende de terceros, no es trabajo de sprint.

---

## Sprint Retro

**¿Qué cambiamos para el próximo sprint?**

1. **La regla del Retro del Sprint 4 vale también para los items que entran a mitad del sprint.** IOS-ZOOM-1 entró el
   3-dic con su DoD atada a un iPhone ajeno y sin un tester con fecha confirmada, y es lo único que quedó abierto. Desde
   ahora, un item así se divide al entrar: código (DONE con el preview) y validación en el dispositivo (se sigue en el standup).
2. **Partir el sprint en dos releases funcionó y se mantiene.** El arreglo de integridad de datos (0.6.3) salió dos
   días antes que la UX (0.6.4), y cada build llevó exactamente lo que se probó en su RC.
3. **El smoke del oficial usa el enlace de tester desde el principio.** Esperar a que Play ofrezca la actualización
   sola no es confiable (de minutos a ~24 h); el enlace de tester da el mismo APK que entrega Play.

---

## Métricas

- Items comprometidos: 8 (4 en el Planning + IMP-3, UX-GEN-1, I18N-ES-1 e IOS-ZOOM-1 durante el sprint) · completados: 7
  (IOS-ZOOM-1 con el código en producción y la prueba en iPhone pendiente)
- Duración: 6 días de calendario (1-dic a 6-dic) · 2 releases (0.6.3 y 0.6.4), 2 RC (vc 7 y vc 9 en dos pasos)
- Commits del sprint (Planning a cierre): `feat` 7, `fix` 5, `ci` 2, `chore` 10, `test` 2, `merge` 8, `docs` 40 + el de cierre
