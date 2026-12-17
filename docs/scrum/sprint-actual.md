# Sin sprint activo — Planning del Sprint 8 el 2027-01-12

**Estado:** ENTRE SPRINTS
**Último sprint:** Sprint 7, cerrado el 2026-12-11 con el Goal ✅ cumplido (Review + Retro en `sprints/sprint-07.md`)

> El PO elige el Sprint Goal y 2–4 items del `product-backlog.md` (README §Ceremonias).
> Candidatos:
> - **UX-PWD-1** y **UX-PWD-2** (feedback de PS-2): medidor de fuerza al escribir y aviso de contraseña reutilizada.
>   **Necesitan el gate** antes del Planning (cómo se mide la fuerza; avisar o bloquear).
> - **UX-LANG-1**, **UX-TOTP-1** y **UX-ONB-1** (feedback de PS-2, 2026-12-17): cambiar el idioma sin cerrar la sesión,
>   explicar el campo TOTP y un recorrido inicial. UX sin gate.
> - **A11Y-1**: lector de pantalla (TalkBack y VoiceOver).
> - **LOG-1**, **DEP-1**: pueden esperar.
>
> **0.6.6 ya tiene alcance** (entre sprints, OK del PO): UX-EDIT-1, NET-2, UX-BKP-1 y UX-INST-1, en `main` desde el
> 2026-12-16 (merge `61c58a5`, bump `0c0fea1`). La PWA 0.6.6 sale con el merge; Android, vc 14 / 0.6.6 después de
> publicar vc 12 en producción (RC vc 13 probado en el A33). La Extension con UX-EDIT-1 espera su propia versión en
> CWS (decisión del PO). El próximo RC usa vc 15. Si un item toca criptografía, sync, permisos, distribución o firma,
> pasa antes por el gate de arquitectura.
> Retro del Sprint 7: lo que depende de Play o de otro proyecto va como tarea aparte, no dentro de la DoD del item; la
> DoD dice en qué build se mira la consola; la tabla de items se actualiza en el mismo commit que el standup.

---

## Sprint Goal

_(por definir en el Planning)_

---

## Items comprometidos

| ID | Item | Talla | Estado |
|---|---|---|---|

---

## Fuera de los items (no es trabajo de sprint, se sigue en el standup)

| Qué | Cuándo | Quién |
|---|---|---|
| Pedir producción en Play (PS-2), con vc 12 / 0.6.5 | ✅ enviada el 2026-12-16; ✅ **concedida el 2026-12-17** | PO |
| Publicar vc 12 / 0.6.5 en producción | ✅ **publicada el 2026-12-17** (enviada 17:29, aprobada en minutos; 100 %, 177 países + resto del mundo). Ficha pública comprobada sin sesión e instalación desde Play en un teléfono sin cuenta de tester | PO |
| Publicar vc 14 / 0.6.6 (interna → Alpha → producción) | Enero (decisión del PO). Notas de la versión en es-419 **y en-US** (en vc 12 solo se pegaron en es-419) | PO |
| UX-INST-1 y UX-EDIT-1 en un iPhone real (preview de `feature/ux-inst-1`) | Cuando la tester pueda | PO (tester de PS-2) |
| Inicio de sesión de Google con NET-2 en Safari/iPhone | En producción (los previews no están en OAuth) | PO |
| Política de privacidad del sitio y ficha de Play: la app Android no tiene permiso de internet (punto 4 de NET-1) | ✅ política v2.3 (2026-12-11) y línea de la ficha publicada (2026-12-16) | PO / proyecto Website |

---

## Pendientes de DV-1 (seguimiento, no bloquean el Sprint Goal)

| # | Pendiente | Responsable |
|---|---|---|
| a | Formato de las huellas del registro de verificación de desarrolladores | PO |
| b | Ubicación del keystore heredado | PO |
| c | Huella de firma en la página de descargas de dacmosgroup.co | PO / proyecto Website |

---

## Definition of Done del sprint

DoD general del `README.md`: verificar el APK que **entrega** cada canal y probar la PWA servida en un
**preview por rama** antes del merge.

---

## Standup log

```
2026-12-17 — Hecho: Google concedió el acceso a producción en Play (PS-2 ✅, 11:15). Feedback de otro tester de PS-2 en Android: UX-LANG-1, UX-TOTP-1 y UX-ONB-1 nuevos en el backlog; autorrelleno anotado en F7-A. Versión de producción con vc 12 / 0.6.5 creada y enviada a revisión (PO, 17:29; la única advertencia es la del archivo de desofuscación, que no aplica) y **publicada en minutos**: DPM está en Google Play. Ficha pública comprobada sin sesión e instalada en un teléfono sin cuenta de tester. Siguiente: avisar a los testers; vc 14 / 0.6.6 en enero; Planning del Sprint 8 el 2027-01-12. Bloqueos: ninguno de dev.
2026-12-16 — Hecho: solicitud de producción enviada en Play (PO, 8:28). RC vc 13 / 0.6.6-rc1 (06c3fe5, B9:3E, sin INTERNET) por adb en el A33 sobre vc 12: UX-BKP-1 y UX-EDIT-1 OK. Extension load-unpacked con perfil de prueba: UX-EDIT-1 OK en ES y EN. Login real de Google en localhost:8080 con la cuenta de pruebas: GIS solo al conectar (NET-2 OK); el sync paró por la protección de contraseña distinta, esperado. Merge 61c58a5 a main (OK del PO) y bump 0c0fea1 a 0.6.6 / vc 14 (Android sin publicar); PWA 0.6.6 en producción (10:41). El mismo RC vc 13, encima de vc 12 en el S25: bóveda intacta y aviso de backup OK. Siguiente: iPhone (tester); Planning del Sprint 8 el 2027-01-12. Bloqueos: ninguno de dev.
2026-12-14 — Hecho: UX-INST-1 en feature/ux-inst-1 (sale de feature/ux-bkp-1); npm test 43/43 y recorrido en Chrome; corregido el botón que no salía en el preview. Siguiente: Planning del Sprint 8 con UX-EDIT-1, NET-2, UX-BKP-1 y UX-INST-1. Bloqueos: ninguno de dev.
2026-12-14 — Hecho: preview #58 de feature/ux-edit-1-net-2 (263de7e) probado por el PO en Chrome de escritorio: flecha en la tarjeta y confirmación al cambiar la contraseña; la página ya no carga el cliente de Google al abrir. Falta en iPhone: el PO no tiene uno a mano, lo prueba un tester.
2026-12-14 — Hecho (entre sprints, OK del PO): UX-EDIT-1 (c3539b2) y NET-2 (38173e3) en feature/ux-edit-1-net-2; npm test 33/33 y recorrido en Chrome de escritorio con datos ficticios; gate de UX-BKP-1 aprobado con condiciones e implementado en feature/ux-bkp-1 (sale de la rama anterior; npm test 43/43). Siguiente: pedir producción en Play (PO); después, preview de la rama, inicio de sesión real de Google en local (el preview no lo admite), Safari/iPhone, Extension y teléfono; Planning del Sprint 8. Bloqueos: ninguno de dev.
2026-12-11 — Sprint 7 cerrado con el Goal ✅ cumplido (PO): CSP-APK-1 y NET-1 aceptados; 0.6.5 en la PWA, en la interna y en la Alpha de Play (vc 12) y en GitHub Releases. La política del sitio y la ficha de Play pasan a la publicación en producción. IOS-ZOOM-1 ✅ (iPhone, 0.6.5). Siguiente: pedir producción ≈ 15-dic; Planning del Sprint 8 (PO); UX-PWD-1/2 piden el gate. Bloqueos: ninguno de dev.
```

---

## Fuera de alcance (explícito)

- DV-1 y PS-2: dependen de terceros (soporte de Google, testers); se siguen en el standup, no son trabajo de dev.
