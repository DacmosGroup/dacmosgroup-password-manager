# Sin sprint activo — Planning del Sprint 6 pendiente

**Estado:** ENTRE SPRINTS
**Último sprint:** Sprint 5, cerrado el 2026-12-06 con el Goal ✅ cumplido (Review + Retro en `sprints/sprint-05.md`)

> El PO elige el Sprint Goal y 2–4 items del `product-backlog.md` (README §Ceremonias).
> Candidatos (sin gate, talla S):
> - **TEST-CI-1**: que un workflow ejecute `npm test` (hoy nadie corre el test permanente de IMP-1).
> - **CSP-STY-1**: los 10 atributos `style="…"` de `settings.js` y `setup.js` a clases de `main.css`; abre paso a CSP-APK-1.
> - **LOG-1**: puede esperar (T2: el build de release no escribe la consola del WebView en logcat).
> - **A11Y-1**: lector de pantalla (TalkBack y VoiceOver); el primer paso (`nav.lock.aria`) ya está en 0.6.4.
>
> 0.6.5 no tiene alcance todavía; el próximo RC usa vc 11. Si un item toca criptografía, sync, permisos, distribución
> o firma, pasa antes por el gate de arquitectura.
> Retro del Sprint 5: la regla del Sprint 4 vale también a mitad del sprint. Un item cuya DoD depende del dispositivo de
> otra persona se divide al entrar en código (DONE con el preview) y validación en el dispositivo (se sigue en el standup).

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
2026-12-06 — Sprint 5 cerrado con el Goal ✅ cumplido (PO): IMP-1, IMP-2, IMP-3, UX-DEL-1, UX-EXP-1, UX-GEN-1 e I18N-ES-1 aceptados; BRAND-1 entregado; IOS-ZOOM-1 con el código en producción y solo la prueba en iPhone pendiente (testers de EE. UU. y Brasil, sin respuesta todavía), se sigue en el standup. PS-2: día 7 de 14, producción ≈ 14–16-dic. Siguiente: Planning del Sprint 6 (PO). Bloqueos: ninguno de dev.
```

---

## Fuera de alcance (explícito)

- DV-1 y PS-2: dependen de terceros (soporte de Google, testers); se siguen en el standup, no son trabajo de dev.
