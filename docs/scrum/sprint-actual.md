# Sin sprint activo — Planning del Sprint 5 pendiente

**Estado:** ENTRE SPRINTS
**Último sprint:** Sprint 4, cerrado el 2026-12-01 como ⚠️ parcial (Review + Retro en `sprints/sprint-04.md`)

> El PO elige el Sprint Goal y 2–4 items del `product-backlog.md` (README §Ceremonias).
> Candidatos:
> - **IOS-EXP-1**: solo la prueba en un iPhone real; el código está en producción desde 0.6.2.
> - **IMP-1** (gate cerrado) + **IMP-2** (sin gate): se entregan y se prueban juntos.
> - **UX-DEL-1** y **UX-EXP-1**: asignados al Sprint 5 por el PO, sin gate.
> - **BRAND-1**: con el próximo build de Android.
>
> Son más de 4: el PO decide cuáles entran. Si un item toca criptografía, sync, permisos, distribución o firma,
> pasa antes por el gate de arquitectura.
> Retro del Sprint 4: un item cuya DoD depende del dispositivo de otra persona entra solo con el tester confirmado.

---

## Sprint Goal

_(por definir en el Planning)_

---

## Items comprometidos

| ID | Item | Talla | Estado |
|---|---|---|---|

---

## Definition of Done del sprint

DoD general del `README.md`: verificar el APK que **entrega** cada canal y probar la PWA servida en un
**preview por rama** antes del merge.

---

## Standup log

```
2026-12-01 — Sprint 4 cerrado como ⚠️ parcial (PO): CI-1, PWA-OFF-1, ICON-1 y UX-AND-1 aceptados; IOS-EXP-1 pasa al Sprint 5 solo para la prueba en un iPhone real (ninguno de los tres testers de iPhone la ha corrido todavía). Siguiente: Planning del Sprint 5 (PO). Bloqueos: ninguno de dev.
```

---

## Fuera de alcance (explícito)

- DV-1 y PS-2: dependen de terceros (soporte de Google, testers); se siguen en el standup, no son trabajo de dev.
