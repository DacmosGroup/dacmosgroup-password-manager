# Sin sprint activo — Planning del Sprint 7 pendiente

**Estado:** ENTRE SPRINTS
**Último sprint:** Sprint 6, cerrado el 2026-12-06 con el Goal ✅ cumplido (Review + Retro en `sprints/sprint-06.md`)

> El PO elige el Sprint Goal y 2–4 items del `product-backlog.md` (README §Ceremonias).
> Candidatos:
> - **CSP-APK-1**: alinear la CSP del APK con la de la PWA. Ya no espera a CSP-STY-1, pero **necesita el gate**.
> - **NET-1**: qué se responde (y cómo se demuestra) a "¿cuándo se conecta DPM a internet?". Lo deciden el PO y el
>   arquitecto; si cambia permisos o conexiones, pasa por el gate.
> - **LOG-1**: puede esperar (el build de release no escribe la consola del WebView en logcat).
> - **A11Y-1**: lector de pantalla (TalkBack y VoiceOver).
> - **DEP-1**: actualizaciones automáticas de dependencias del CI.
>
> 0.6.5 no tiene alcance todavía; el próximo RC usa vc 11 y lleva CSP-STY-1 a Android. Si un item toca criptografía,
> sync, permisos, distribución o firma, pasa antes por el gate de arquitectura.
> Retro del Sprint 6: antes de tocar `.github/workflows/`, mirar qué dispara el deploy; y un DoD que compara con "lo de
> hoy" dice contra qué plataforma.

---

## Sprint Goal

_(por definir en el Planning)_

---

## Items comprometidos

| ID | Item | Talla | Estado |
|---|---|---|---|

---

## Validación en el dispositivo (se sigue en el standup, no bloquea)

| ID | Qué falta | Quién | Estado |
|---|---|---|---|
| IOS-ZOOM-1 | En un iPhone, exportar e importar escribiendo la contraseña: la pantalla no queda ampliada | Testers de iPhone de PS-2 (EE. UU. y Brasil) | ⏳ esperando feedback; código en producción (PWA desde el 3-dic, Android en vc 10) |
| CSP-STY-1 | En Android, Ajustes → Biometría: la confirmación con la contraseña se ve igual que en vc 10 | PO, en el RC de 0.6.5 (A33 y S25) | ⏳ con el próximo build |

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
2026-12-06 — Sprint 6 cerrado con el Goal ✅ cumplido (PO): TEST-CI-1 y CSP-STY-1 aceptados; merge `7c6de4a`, PWA en producción (`SW_DEPLOY_ID = 7c6de4a`, sigue 0.6.4) con Tests ✅ en `main`. IOS-ZOOM-1 sin respuesta de los testers de iPhone. Siguiente: Planning del Sprint 7 (PO); CSP-APK-1 y NET-1 piden el chat del arquitecto. Bloqueos: ninguno de dev.
```

---

## Fuera de alcance (explícito)

- DV-1 y PS-2: dependen de terceros (soporte de Google, testers); se siguen en el standup, no son trabajo de dev.
