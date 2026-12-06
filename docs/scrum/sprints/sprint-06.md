# Sprint 6 — los tests corren solos y la PWA cumple su propia CSP · CERRADO

**Inicio:** 2026-12-06 · **Cierre:** 2026-12-06
**Sprint Goal:** Ningún cambio llega a `main` sin que el CI haya corrido los tests. Las pantallas de Ajustes y de
configuración inicial se ven igual que hoy sin ningún atributo `style="…"`, que la CSP de la PWA (`style-src 'self'`) no
aplica. Queda lista la base de CSP-APK-1.
**Resultado del Goal:** ✅ cumplido. Una precisión sobre el Goal: "se ven igual que hoy" vale para el APK. En la PWA,
la CSP ignoraba esos estilos, así que ahora la PWA se ve como el APK (ver Retro, punto 2).
**Standup log completo:** `docs/scrum/sprint-actual.md` en `7c6de4a` (último commit antes del cierre)

---

## Sprint Review

### Incremento demostrado

| ID | Item | Talla | Aceptación PO | Nota |
|---|---|---|---|---|
| TEST-CI-1 | Ejecutar los tests (`node --test`) en un workflow | S | ✅ aceptado | Workflow nuevo `Tests` (`.github/workflows/tests.yml`, `fe761aa`): en cada push y pull request, checkout fijado por SHA, permisos de solo lectura, sin secretos, sin `setup-node` ni `npm install`. Compara el Node del runner con `engines.node` antes de correr. |
| CSP-STY-1 | Atributos `style="…"` de las plantillas a clases de `main.css` | S | ✅ aceptado | `953bca6`: 8 en `settings.js` y 2 en `setup.js`, a clases en la sección 18 de `main.css` con los mismos valores. Los grupos del asistente CSV usan una clase sin `!important` porque `import-wizard.js` los muestra con `style.display`. |

Merge `7c6de4a` (TEST-CI-1 y CSP-STY-1 juntos, decisión del PO) → PWA en producción con `SW_DEPLOY_ID = 7c6de4a`, sin
cambio de versión (sigue 0.6.4). Android recibe CSP-STY-1 con el próximo build (0.6.5).

### Verificación

- **TEST-CI-1:**
  - Run de la rama `ci/test-ci-1` ✅: los 4 pasos en verde. El Node de `ubuntu-24.04` cumple ≥ 22.15.0, así que no hace falta `setup-node`.
  - Prueba negativa: la rama temporal `test/test-ci-1-negativa` (`8ead933`), con un test que falla a propósito, dejó "Ejecutar los tests" en rojo y el run en `failure` (run 47708107266). La rama se borró en local y en GitHub.
  - En `main` (`7c6de4a`): Tests ✅.
- **CSP-STY-1:**
  - Ningún `style="` en `web/`. `npm test` 14/14, `check-precache.sh` OK, `verify-crypto-sync.sh` 0.
  - Preview por rama (`workflow_dispatch` desde `feature/csp-sty-1`) con la CSP real: probado por el PO (configuración inicial, Ajustes → Idioma, asistente CSV, consola sin violaciones de `style-src`) ✅.
  - Producción: `main.css` con las clases nuevas y `settings.js` sin `style="`, comprobados con `curl`.
  - La confirmación de la biometría solo se ve en Android: se revisa en el RC de 0.6.5.

### Fuera del incremento

- **IOS-ZOOM-1** (arrastre del Sprint 5, solo la prueba en iPhone): sin respuesta de los testers de EE. UU. y Brasil. Se sigue en el standup.
- **Nuevo en el backlog durante el sprint:** **NET-1** (feedback de PS-2, tester de Chile: "¿cómo sabe el usuario que esta aplicación nunca accede a internet?"), sin prioridad. Lo deciden el PO y el arquitecto.
- **CSP-APK-1:** el código ya no tiene la dependencia de CSP-STY-1; sigue necesitando el gate de arquitectura.

---

## Sprint Retro

**¿Qué cambiamos para el próximo sprint?**

1. **Antes de tocar `.github/workflows/`, mirar qué dispara el deploy.** El filtro `paths` de `deploy-pwa.yml` incluye
   `.github/workflows/**`: llevar solo `tests.yml` a `main` habría redesplegado producción sin cambios en `web/` (un aviso
   de actualización vacío para los usuarios). Esta vez se resolvió llevándolo junto con CSP-STY-1. Si se vuelve a
   repetir, el filtro del deploy es candidato a revisarse con el arquitecto.
2. **Un DoD que compara con "lo de hoy" dice contra qué plataforma.** El DoD de CSP-STY-1 decía "igual que en
   producción", pero la CSP de la PWA nunca aplicó esos estilos: la referencia correcta era el APK. Se corrigió durante
   el sprint, antes de probar el preview.

---

## Métricas

- Items comprometidos: 2 · completados: 2
- Duración: 1 día de calendario (6-dic), en una sesión compartida con otro proyecto
- Commits del sprint (Planning a cierre): `ci` 1, `fix` 1, `merge` 1, `docs` 3 (Planning y dos de items) + el de cierre;
  1 commit `test` en la rama temporal de la prueba negativa (borrada, fuera del historial)
