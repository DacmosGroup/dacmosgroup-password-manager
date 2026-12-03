# Sprint 4 — build pulido para los testers de PS-2 (vc 6 / 0.6.2) · CERRADO

**Inicio:** 2026-11-29 · **Cierre:** 2026-12-01
**Sprint Goal:** Los testers de las pruebas cerradas de Play (PS-2) reciben una app que se ve terminada: **vc 6 / 0.6.2** con íconos
reales y Ajustes bien en Android, y la PWA abre sin conexión desde la primera visita y exporta el backup en iPhone.
**Resultado del Goal:** ⚠️ parcial: cumplido en Android y en la PWA; la prueba en un iPhone real de IOS-EXP-1 queda pendiente
**Adenda (2026-12-03, Sprint 5):** IOS-EXP-1 confirmado en un iPhone real con la PWA 0.6.3: sin red, exportar a Archivos y restaurar ✅ (standup del Sprint 5). Con eso no queda nada abierto del Sprint 4; el resultado registrado al cierre no se cambia.
**Standup log completo:** `docs/scrum/sprint-actual.md` en `48171ab` (último commit antes del cierre)

---

## Sprint Review

### Incremento demostrado

| ID | Item | Talla | Aceptación PO | Nota |
|---|---|---|---|---|
| CI-1 | Fijar `wrangler` y las GitHub Actions por SHA en el deploy | S–M | ✅ aceptado | Opción (b): `tools/deploy/` con wrangler 4.168.0 y lockfile, `npm ci --ignore-scripts`, sin `wrangler-action`. Merge `4ef07a2`; producción con el pipeline nuevo en `728a7bf`. |
| PWA-OFF-1 | La PWA abre sin conexión desde la 1.ª visita | S | ✅ aceptado | Precache completo con lista explícita verificada en el CI (`scripts/check-precache.sh`), navegación desde el precache. `e095924`, merge `df18767`. |
| ICON-1 | Íconos reales en Android y en la PWA | S | ✅ aceptado | `542b875`, merge `10ccf07`; Android en vc 6. |
| UX-AND-1 | Ajustes en Android con poco ancho o fuente grande | S | ✅ aceptado | `d0750f4` + `93fff79` (mensajes del wizard CSV), merge `10ccf07`; Android en vc 6. |
| IOS-EXP-1 | "Exportar backup" en Safari iOS | S | ↩️ al Sprint 5, solo la prueba en el dispositivo | Código en `main` desde `de438b5` y en producción con 0.6.2 (modal de contraseña visible con la CSP real, exportar en dos pasos, `share` solo en iOS y solo para el backup cifrado). Verificado en el preview #39 y en local. Falta la condición de la DoD: probarlo en un iPhone real. Los tres testers de iPhone tienen el pedido y ninguno lo ha corrido todavía. |

Build del sprint: tag `v0.6.2` (anotado `78c272e`, sobre `79c42c7`) → AAB **vc 6 / 0.6.2**, primero a la pista interna y después la misma release a la prueba cerrada "Alpha" (29-nov).

### Verificación

- **CI-1:** preview desde la rama (run #33 `success`); negativa con la integridad de wrangler alterada (run #34: instalación `failure`, deploy `skipped`, sin preview); producción `728a7bf` con wrangler 4.168.0 desde el lockfile.
- **PWA-OFF-1:** local en un perfil limpio (`main` 16 entradas → "Sin conexión"; rama 57 → abre y desbloquea); `check-precache.sh` falla sobre el SW anterior y pasa sobre el nuevo; preview #37: actualización desde producción con el banner, vault intacto, un solo caché.
- **IOS-EXP-1:** reproducido en producción con la CSP real (el modal quedaba fuera de la pantalla porque la CSP bloqueaba el `<style>` inyectado). Preview #39 con la CSP real: modal visible, exportar en dos pasos y restaurar. Producción 0.6.2: exportar y restaurar verificados en el navegador. **No probado en un iPhone real.**
- **vc 6 en Android:**
  - A33: actualización vc 4 → vc 6 desde Play.
  - S25: instalación limpia desde Play.
  - En los dos: firma `B9:3E`, sin `com.pairip`, `classes.dex` igual al del AAB, 66 de 68 `assets/public/**` iguales al tag (los otros 2 son `cordova.js` y `cordova_plugins.js`), `base.apk` idéntico en los dos teléfonos.
  - Checklist del PO 7/7: ícono, splash, vault nuevo, Ajustes, exportar, restaurar, modo avión.
- `verify-crypto-sync.sh`: no aplica (ningún fork tocado).

### Fuera del incremento

- **IOS-EXP-1** pasa al Sprint 5 **solo para la prueba en el dispositivo**: el código no cambia. Si la prueba falla, se reabre como bug con lo que se observe.
- Siguen en el backlog, nuevos durante el sprint: **CSP-STY-1**, **CSP-APK-1**, **DEP-1**, **BRAND-1**, y por el feedback de PS-2: **IMP-1** (gate cerrado), **IMP-2**, **UX-DEL-1**, **UX-EXP-1**, **TEST-CI-1**, **LOG-1**.
- **PS-2:** 12 inscritos el 30-nov, día 1 de 14; producción se puede pedir desde ≈ 14-dic. Depende de terceros, no es trabajo de sprint.

---

## Sprint Retro

**¿Qué cambiamos para el próximo sprint?**

1. **Un item cuya DoD depende del dispositivo de otra persona entra con el tester confirmado.** IOS-EXP-1 quedó listo el mismo día, pero el sprint esperó por la agenda de los testers. Para que un item así entre al sprint, el tester tiene que haber confirmado una fecha. Si no la hay, el item se divide en dos: código (DONE con preview) y validación en el dispositivo (se sigue en el standup, como PS-2).
2. **El feedback de los testers entra al backlog el mismo día, pero no al sprint en curso.** Con PS-2 en marcha llegaron seis items nuevos en un día. Se registraron sin cambiar el alcance del Sprint 4 y quedan para el Planning del 5. Se mantiene así.

---

## Métricas

- Items comprometidos: 5 · completados: 4 (IOS-EXP-1 con el código hecho y la prueba en el dispositivo pendiente)
- Duración: 3 días de calendario (29-nov a 1-dic)
- Commits del sprint (Planning a cierre): `feat` 1, `fix` 5, `ci` 2, `chore` 2, `merge` 4, `docs` 16 + el de cierre
