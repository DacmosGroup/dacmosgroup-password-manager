# Sprint 6 — los tests corren solos y la PWA cumple su propia CSP

**Estado:** EN CURSO
**Inicio:** 2026-12-06
**Tope blando:** ~1 semana de trabajo efectivo (dos items S)

---

## Sprint Goal

Ningún cambio llega a `main` sin que el CI haya corrido los tests. Las pantallas de Ajustes y de configuración inicial
se ven igual que hoy sin ningún atributo `style="…"`, que la CSP de la PWA (`style-src 'self'`) no aplica. Queda lista
la base de CSP-APK-1.

---

## Items comprometidos

| # | ID | Item | Talla | Gate | Estado |
|---|---|---|---|---|---|
| 1 | TEST-CI-1 | Ejecutar los tests (`node --test`) en un workflow | S | No (CI, sin dependencias nuevas) | ✅ DONE (2026-12-06): workflow `Tests` (`tests.yml`), verde en la rama y rojo con un test roto |
| 2 | CSP-STY-1 | Atributos `style="…"` de las plantillas a clases de `main.css` (8 en `settings.js`, 2 en `setup.js`) | S | No (CSS de la UI, sin cripto ni forks) | ✅ DONE (2026-12-06): clases en la sección 18 de `main.css`, preview OK (PO), en producción con el merge |

Ninguno de los dos necesita un build de Android para cerrarse. CSP-STY-1 llega a la app de Android con el próximo build
(0.6.5, RC vc 11), que todavía no tiene alcance.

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

DoD general del `README.md` (probar la PWA servida en un **preview por rama** antes del merge), y además:

- **TEST-CI-1:**
  - Un workflow ejecuta `npm test` en cada push y en cada pull request.
  - El Node del job cumple `engines` (≥ 22.15.0).
  - Las actions van fijadas por SHA, como en CI-1. Sin dependencias nuevas.
  - Prueba negativa: en una rama temporal, un test roto deja el workflow en rojo. Después se borra la rama.
- **CSP-STY-1:**
  - `grep 'style="'` no encuentra nada en las plantillas de `settings.js` ni de `setup.js`.
  - En el preview por rama, con la CSP real, Ajustes y la configuración inicial se ven como en el APK (donde esos
    estilos sí se aplicaban; en la PWA cambian pequeños espaciados) y la consola no muestra violaciones de `style-src`.
    *(Corregido el 6-dic: decía "igual que en producción", pero la CSP de producción ignoraba esos estilos.)*
  - `npm test` en verde, y el precache al día si cambia la lista de archivos.

---

## Standup log

```
2026-12-06 — Sprint 5 cerrado con el Goal ✅ cumplido (PO): IMP-1, IMP-2, IMP-3, UX-DEL-1, UX-EXP-1, UX-GEN-1 e I18N-ES-1 aceptados; BRAND-1 entregado; IOS-ZOOM-1 con el código en producción y solo la prueba en iPhone pendiente (testers de EE. UU. y Brasil, sin respuesta todavía), se sigue en el standup. PS-2: día 7 de 14, producción ≈ 14–16-dic. Siguiente: Planning del Sprint 6 (PO). Bloqueos: ninguno de dev.
2026-12-06 — Planning del Sprint 6 (PO): entran TEST-CI-1 y CSP-STY-1, los dos S y sin gate. Feedback de PS-2 (tester nuevo, Chile): "es muy livianita"; y "¿cómo sabe el usuario que esta aplicación nunca accede a internet?" → NET-1 al backlog, sin prioridad (no entra a este sprint). Siguiente: TEST-CI-1 en una rama. Bloqueos: ninguno.
2026-12-06 — **TEST-CI-1 ✅** en `ci/test-ci-1` (`fe761aa`): workflow nuevo `Tests` (`.github/workflows/tests.yml`) en cada push y pull request; checkout fijado por SHA, permisos de solo lectura, sin secretos, sin `setup-node` ni `npm install` (los tests solo usan módulos de Node). Antes de los tests compara el Node del runner con `engines.node` del `package.json` (≥ 22.15.0) y falla si es más viejo. Run de la rama ✅ (los 4 pasos en verde; el Node de `ubuntu-24.04` cumple). Prueba negativa: rama temporal `test/test-ci-1-negativa` (`8ead933`) con un test que falla a propósito → "Ejecutar los tests" en rojo y el run en `failure`; rama borrada en local y en GitHub. Siguiente: merge a `main` y CSP-STY-1. Bloqueos: ninguno.
2026-12-06 — Decisión del PO: `tests.yml` no va solo a `main`, porque el filtro `.github/workflows/**` de `deploy-pwa.yml` redesplegaría producción sin cambios en `web/`; llega junto con CSP-STY-1. **CSP-STY-1 ✅** en `feature/csp-sty-1` (`953bca6`, sobre `ci/test-ci-1`): los 10 `style="…"` (8 en `settings.js`, 2 en `setup.js`) pasan a clases en la sección 18 de `main.css`, con los mismos valores. Los grupos del asistente CSV usan una clase sin `!important` porque `import-wizard.js` los muestra con `style.display` (CSSOM). Ningún `style="` en `web/`, `npm test` 14/14, precache OK, `verify-crypto-sync.sh` 0. Tests ✅ en la rama. Preview (`workflow_dispatch` desde la rama) con la CSP real: probado por el PO, todo OK. La biometría (solo Android) se revisa en el RC de 0.6.5. Siguiente: merge a `main` (deploy de producción con TEST-CI-1 y CSP-STY-1). Bloqueos: ninguno.
```

---

## Fuera de alcance (explícito)

- **NET-1** (cómo sabe el usuario cuándo se conecta DPM a internet): al backlog, sin prioridad, por la regla del Retro del Sprint 4.
- LOG-1, A11Y-1, CSP-APK-1 (necesita CSP-STY-1 y el gate), DEP-1, TOMB-1, REV-1.
- DV-1 y PS-2: dependen de terceros (soporte de Google, testers); se siguen en el standup, no son trabajo de dev.
