# Sprint 4 — build pulido para los testers de PS-2 (vc 6 / 0.6.2)

**Estado:** EN CURSO
**Inicio:** 2026-11-29
**Tope blando:** ~2 semanas de trabajo efectivo

---

## Sprint Goal

Los testers de las pruebas cerradas de Play (PS-2) reciben una app que se ve terminada: **vc 6 / 0.6.2** con íconos
reales y Ajustes bien en Android, y la PWA abre sin conexión desde la primera visita y exporta el backup en iPhone.

---

## Items comprometidos

Orden de trabajo decidido por el PO. CI-1 va primero porque el sprint vuelve a desplegar la PWA.

| # | ID | Item | Talla | Gate | Estado |
|---|---|---|---|---|---|
| 1 | CI-1 | Fijar `wrangler` (primero) y las GitHub Actions por SHA en el deploy | S–M | ✅ cerrado: opción (b) | ✅ DONE 2026-11-29 (`4ef07a2`; producción con el pipeline nuevo en `728a7bf`) |
| 2 | ICON-1 | Íconos reales desde `_BRAND`: adaptive icon de Android (`mipmap-*`) + PWA 192/512 | S | No (build) | ✅ DONE 2026-11-29 (PWA `10ccf07`; Android en vc 6, A33 + S25) |
| 3 | UX-AND-1 | Ajustes en Android: textos y controles dentro del ancho; margen bajo la barra de estado | S | No (CSS/UX) | ✅ DONE 2026-11-29 (PWA `10ccf07`; Android en vc 6, A33 + S25) |
| 4 | PWA-OFF-1 | La PWA abre sin conexión desde la 1.ª visita | S | ✅ cerrado (ver abajo) | ✅ DONE 2026-11-29 (`e095924`; preview #37) |
| 5 | IOS-EXP-1 | "Exportar backup" funciona en Safari iOS | S | ✅ cerrado (ver abajo) | 🔄 en `main` (`de438b5`); preview #39 OK con la CSP real; falta el iPhone real (DoD) |

**Build del sprint (arquitecto, 29-nov):** el AAB sale **de un tag `v0.6.2` sobre `main`**, nunca de una rama sin
mergear, y después de todos los items (el arreglo de IOS-EXP-1 cambia `web/`, que va dentro del APK). Orden de
merge: CI-1 → PWA-OFF-1 + IOS-EXP-1 + ICON-1 + UX-AND-1 (cada uno con su preview) → tag `v0.6.2` → AAB. Un vc 5
construido desde la rama se retiró de la revisión de Play antes de publicarse; Play no reutiliza un `versionCode`,
así que el build del sprint es **vc 6 / 0.6.2**.

**Publicación de vc 6 (arquitecto, 29-nov):** vc 6 se sube primero a la pista **interna** (los teléfonos de prueba
están ahí y una cuenta inscrita en la interna no es elegible para la cerrada), se prueba en A33 y S25 (instalación
limpia, actualización desde vc 4, ícono nuevo, exportar y restaurar backup, modo avión) y después se **promueve la
misma release** a la cerrada: los testers reciben exactamente el binario probado.

**Decisiones del gate (29-nov):**
- **CI-1 → (b):** `tools/deploy/` con `wrangler` exacto y `package-lock.json`, `npm ci --ignore-scripts`, sin
  `wrangler-action`; token solo como `env` del paso de deploy; `contents: read`; `persist-credentials: false`;
  actions por SHA en commits separados. Plan B si `--ignore-scripts` fallara: `npm ci` con scripts y lockfile.
- **PWA-OFF-1:** precache de `web/src/**`, `/`, `index.html`, manifest, íconos y `web/libs/**` con una revisión por
  deploy; lista explícita en el SW y verificada en el CI contra `find`; `src/` sale de `CacheFirst`; navegación
  desde el precache (`createHandlerBoundToURL('/index.html')`) con denylist para redirects de MSAL y
  `/.well-known/`; **sin** `clients.claim()` (no hay `import()` dinámico).
- **IOS-EXP-1:** primero los estilos del modal de contraseña a `main.css` (cierra UX-2 (2)); después exportar en
  dos pasos (derivar → botón "Guardar backup" sin `await` antes de la descarga); `navigator.share({files})` solo
  para el backup cifrado, con `<a download>` de respaldo (en el DOM, revocado a los ~60 s); el CSV sin `share`.
- **UX-AND-1:** suma el arreglo de `oculto`/`hidden` del mensaje de error del wizard CSV.

---

## Definition of Done del sprint

DoD general del `README.md` (APK que entrega el canal; PWA probada en un preview por rama), y además:

- **vc 6:** actualización vc 4 → vc 6 **desde Play** en un teléfono de la prueba cerrada, más instalación limpia;
  bóveda intacta tras la actualización; ícono nuevo visible en el launcher y en Recientes.
- **UX-AND-1:** capturas antes/después de Ajustes en al menos dos anchos de pantalla (A33 y S25).
- **PWA-OFF-1:** en un perfil limpio (sin SW previo), 1.ª visita con red → modo avión → la app abre. También
  actualización desde la versión en producción, en el preview.
- **IOS-EXP-1:** probado en un iPhone real (Safari, PWA instalada); el archivo exportado se restaura.

---

## Standup log

```
2026-11-29 — Planning del Sprint 4 (PO). Meta: vc 5 pulida para los testers de PS-2. Items: CI-1, ICON-1, UX-AND-1, PWA-OFF-1, IOS-EXP-1. PS-2: prueba cerrada Alpha enviada a revisión de Google (vc 4); 16 testers de Android esperando el enlace. Siguiente: llevar al arquitecto CI-1, PWA-OFF-1 e IOS-EXP-1; empezar ICON-1 y UX-AND-1 (sin gate). Bloqueos: aprobación de la Alpha por Google (externo, no bloquea el sprint).
2026-11-29 — PS-2: Google aprobó la prueba cerrada "Closed testing - Alpha" (envío 1: 16:34, publicada 16:43; vc 4 / 0.6.1, rollout completo, listas de testers por correo, ficha es-419, App content y categoría Tools). Siguiente (PO): copiar el enlace de Alpha → Testers y enviarlo con la guía y el anexo; anotar la fecha en que hay 12 inscritos (arranque de los 14 días). Bloqueos: ninguno.
2026-11-29 — Hecho: ICON-1 (`9755e37`, solo recursos: íconos de Android y PWA + splash) y UX-AND-1 (`b778bb2`, solo CSS; reproducido y verificado en Chromium a 360 px con fuente 100 % y 130 %); vc 5 / 0.6.2 (`6d41291`); 18 testers de Android con el enlace de Alpha. Brief del gate de CI-1, PWA-OFF-1 e IOS-EXP-1 para el arquitecto (fuera del repo). Siguiente: AAB vc 5 (PO, con la clave de subida) a la prueba cerrada; preview de la PWA antes del merge. Bloqueos: gate de CI-1, PWA-OFF-1 e IOS-EXP-1.
2026-11-29 — Gate del arquitecto cerrado para CI-1, PWA-OFF-1 e IOS-EXP-1 (decisiones arriba). vc 5 desde la rama: no aprobado → retirado de la revisión de Play antes de publicarse (el build del sprint pasa a vc 6 / 0.6.2 desde el tag). PS-2: el enlace se envía con vc 4 (`6465106`), vc 6 llegará como actualización. IOS-EXP-1: el tester confirma que no aparece ninguna ventana (ni la de contraseña). Bloqueos: ninguno.
2026-11-29 — CI-1: `e2c1ab7` (wrangler 4.168.0 con lockfile, `npm audit` 0) + `3385361` (checkout por SHA v6.1.0). Preview desde `feature/ci-1`: run #33 `success`, sirve `SW_DEPLOY_ID = '3385361'`; producción sin tocar (`e92fae5`). Negativa (rama desechable, integridad de wrangler alterada): run #34 → "Instalar wrangler" `failure`, deploy `skipped`, sin preview (404); rama borrada. Merge `4ef07a2`. Siguiente: push a `main` (deploy de producción con el pipeline nuevo, `web/` sin cambios) y PWA-OFF-1. Bloqueos: ninguno.
2026-11-29 — CI-1 ✅. Push de `main` (`728a7bf`): "Deploy PWA" `success` con wrangler 4.168.0 desde el lockfile; producción sirve `SW_DEPLOY_ID = '728a7bf'`; `/`, `app.js`, `engine.js`, MSAL (`827dca96…`, igual que en §32), Workbox y manifest en 200 con su content-type. "Verificar vendorizados" `success` con checkout por SHA. Siguiente: PWA-OFF-1. Bloqueos: ninguno.
2026-11-29 — PWA-OFF-1 ✅ (`e095924` + `088503e` LF para `scripts/`). Local (Chromium, perfil limpio, servidor apagado tras la 1.ª visita): `main` 16 entradas → "Sin conexión"; rama 57 → abre y desbloquea. `check-precache.sh` falla sobre el SW anterior (39 faltantes) y pasa sobre el nuevo. Preview en el mismo alias: run #36 con el `web/` de producción (`506d464`) → perfil con vault de prueba; run #37 (`088503e`, paso "Verificar la lista del precache" `success`) → banner "Actualizar ahora", vault intacto y desbloqueado, queda un solo caché `dacmos-pm-precache-088503e` (57 entradas, 38 de `src/`) y se purgan los 3 del deploy anterior (que tenía 23 módulos de `src/` en el caché de ejecución); mismo perfil sin red (host sin resolver) → abre y desbloquea; perfil limpio → 1.ª visita con red, 2.ª sin red → abre y desbloquea. Desviación informada: se precachea `/` y no `/index.html` (Cloudflare responde 308 de `/index.html` a `/`). PS-2: 18 correos enviados; Play Console: 1 tester inscrito. Siguiente: merge a `main` (deploy de producción) e IOS-EXP-1. Bloqueos: ninguno.
2026-11-29 — IOS-EXP-1 (`d641b15`): reproducido en producción con la CSP real: el modal existe pero queda `position: static` fuera de la pantalla porque la CSP bloquea el `<style>` inyectado (afectaba a todo navegador y también a "Importar backup"). Estilos a `main.css`; exportar en dos pasos en el navegador; `share` solo en iOS y solo para el backup cifrado (desviación informada: en escritorio Chrome también admite share de archivos y cambiaría la descarga por la hoja del sistema); `<a download>` en el DOM y revocación a los 60 s; Android sin cambios. Preview #39 (CSP real): modal fixed y visible → "Guardar backup" → descarga JSON cifrado sin texto en claro → importar el mismo archivo: "Backup importado". Falta: prueba en un iPhone real (pedida al tester de iOS). Hallazgo nuevo: 10 atributos `style="…"` en plantillas de `settings.js` y `setup.js` que la CSP también bloquea (propuesto CSP-STY-1).
2026-11-29 — ICON-1 + UX-AND-1 rehechos sobre `main` en `feature/icon-ux`: ICON-1 en un solo commit (`542b875`: recursos + borrado de los 5 SVG + manifest + precache; `check-precache.sh` detectó el cambio de íconos y se ajustó a 53 entradas); UX-AND-1 (`d0750f4`) + mensajes de error y éxito del wizard CSV de `oculto` a `hidden` (`93fff79`; `.hidden` solo la usa el wizard: 2 elementos en el marcado, 17 usos en `import-wizard.js`). Sin conflictos con `feature/ios-exp-1` (`git merge-tree`). Preview #40 (CSP real): manifest solo con PNG, favicon PNG 200; Ajustes a 360 px con fuente 100 % y 130 % (por CDP) sin desbordes; wizard CSV oculto al entrar, visible con "Importar", error visible con un CSV de una línea. Siguiente: merge de `feature/icon-ux` a `main`; IOS-EXP-1 tras el iPhone; tag `v0.6.2` y AAB vc 6. Bloqueos: prueba en iPhone (tester).
2026-11-29 — Revisión del arquitecto: CI-1, PWA-OFF-1, ICON-1 y UX-AND-1 aceptados; IOS-EXP-1 se mergea antes del tag. Verificado en el código: `createHandlerBoundToURL('/')`; revisado de dónde sale la CSP en cada superficie → CSP-APK-1 al backlog (detalle con el arquitecto, fuera del repo); iPadOS ya se detectaba por `navigator.platform` + táctil, y se suma `Macintosh` en el user agent (`18ddaa3`). Merge `de438b5`; en local sobre el merge: exportar en dos pasos + restaurar OK, wizard CSV OK, `check-precache.sh` 53 entradas. Nuevos en el backlog: CSP-STY-1, CSP-APK-1, DEP-1. Siguiente: vc 6 / 0.6.2, tag `v0.6.2`, AAB a la interna. Bloqueos: ninguno.
2026-11-29 — Tag `v0.6.2` (anotado `78c272e`, sobre `79c42c7`); producción de la PWA en 0.6.2 (exportar en dos pasos y restaurar verificados con la CSP real). AAB vc 6 / 0.6.2 compilado por el PO desde el tag (`git status` limpio; hash de `engine.js` igual en `web/` y en los assets): firma de subida `7C:1C`; 66 de 68 `assets/public/**` iguales a `web/` del tag (los otros 2: `cordova.js`, `cordova_plugins.js`). Publicado en la pista **interna** (29-nov 20:45). **A33, actualización vc 4 → vc 6 desde Play** (instalador `com.android.vending`, 20:50): APK de Play firmado `B9:3E`, `classes.dex` idéntico al del AAB, sin `com.pairip`, 66 de 68 `assets/public/**` iguales al tag, `engine.js` `a6eb1ac0…`; checklist del PO 7/7 ✅ (ícono en launcher y Recientes, splash, vault intacto, Config con letra grande, exportar, restaurar, modo avión). Siguiente: S25 con instalación limpia; luego promover la misma release a la Alpha. Bloqueos: ninguno.
2026-11-29 — **S25, instalación limpia de vc 6 desde Play** (pista interna; `firstInstallTime` = `lastUpdateTime`, instalador `com.android.vending`): `base.apk` idéntico byte a byte al del A33; firma `B9:3E`, `classes.dex` igual al del AAB, sin `com.pairip`, 66 de 68 `assets/public/**` iguales al tag. Checklist del PO 7/7 ✅ (ícono, splash, vault nuevo, Config, exportar, restaurar, modo avión). ICON-1 y UX-AND-1 ✅ (DoD de Android: los dos caminos de instalación en teléfono real). Siguiente: promover la release 6 (0.6.2) de la interna a la Alpha. Bloqueos: IOS-EXP-1 espera la prueba en iPhone.
2026-11-29 — **vc 6 / 0.6.2 en la Alpha**: la release 6 de la interna (la misma probada en A33 y S25) promovida a "Closed testing - Alpha"; envío 3 (21:19) **Published**; el envío 2 (vc 5 desde la rama) quedó Canceled. Los testers inscritos la reciben como actualización. Meta del sprint cumplida salvo la prueba de IOS-EXP-1 en un iPhone real. PS-2: Play Console muestra 1 tester inscrito; un tester reporta "No se encontró el elemento" en Play Store (causa más probable: otra cuenta de Google en el teléfono; instrucciones enviadas). Siguiente: prueba de IOS-EXP-1 en iPhone → Review + Retro del Sprint 4. Bloqueos: tester de iOS.
2026-11-30 — PS-2: **12 testers inscritos** en la Alpha (Dashboard de Play: "Have at least 12 testers opted-in" cumplido). Arrancan los 14 días (día 1 = 30-nov); la solicitud de producción se puede pedir desde ≈ 14-dic, cuando Play marque el tercer paso. Siguiente (PO): vigilar que el contador no baje de 12 y llevar el registro de feedback para la solicitud. Bloqueos: ninguno de dev.
2026-12-01 — PS-2: 15 de 23 testers verificados usando la app (dato del PO); primer feedback de Android (no se encuentra cómo eliminar: solo con deslizar la tarjeta). Refinamiento: IMP-1 (gate), UX-DEL-1 y UX-EXP-1 (Sprint 5, sin gate) al backlog. Siguiente: IMP-1 al arquitecto; IOS-EXP-1 sigue esperando el iPhone. Bloqueos: ninguno nuevo.
2026-12-01 — PS-2: 17 de 23 testers identificados (PO). Un tester de Android recibió "Error al importar el backup." (genérico) al restaurar; reproducción con el `engine.js` real: el motor restaura bien, la causa está en el archivo o en un error sin texto propio. **IMP-2** nuevo (arquitecto, sin gate, Sprint 5, junto con IMP-1). Búsqueda de `console.*` en los handlers de import/export y CSV (los dos forks): solo `web/src/ui/views/settings.js` `console.error("[IMPORT]", err)`, que se elimina en IMP-2; otros `console.*` fuera de ese alcance quedan listados para el arquitecto. Siguiente: respuesta del tester (dónde estaba el archivo, si vio "Paso 1 de 3") → reportar la causa real aquí. Bloqueos: ninguno de dev.
```

---

## Fuera de alcance (explícito)

- `FLAG_SECURE` opcional en Android: pasa por el arquitecto; candidato para el Sprint 5.
- **UX-DEL-1** y **UX-EXP-1** (2026-12-01, PO): asignados al Sprint 5, sin gate. **IMP-1**: gate cerrado el 2026-12-01, candidato al Sprint 5. **IMP-2** (2026-12-01, arquitecto): Sprint 5, sin gate, junto con IMP-1.
- IOS-0 (spike de iOS nativo), SC-2, SC-3, SC-4, H-9.
- DV-1 y PS-2: dependen de terceros (soporte de Google, testers); se siguen en el standup, no son trabajo de dev.
- Épica del plan de pago: solo el borrador para el arquitecto (pedido del PO), sin código.
