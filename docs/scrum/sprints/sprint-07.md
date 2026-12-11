# Sprint 7 — la app Android no se conecta a internet y se puede comprobar · CERRADO

**Inicio:** 2026-12-09 · **Cierre:** 2026-12-11
**Sprint Goal:** La app Android no puede conectarse a internet y el usuario lo puede comprobar en los permisos de la
app. Su CSP es igual o más estricta que la de la PWA. Sale en 0.6.5 (RC vc 11, oficial vc 12).
**Resultado del Goal:** ✅ cumplido. vc 12 / 0.6.5 está en la interna y en la Alpha de Play, y en GitHub Releases
(`v0.6.5`), sin el permiso `INTERNET` y con su CSP propia. La política de privacidad del sitio y la ficha de Play pasan
a la tarea de la publicación en producción (ver "Fuera del incremento").
**Standup log completo:** `docs/scrum/sprint-actual.md` en `3141c2b` (último commit antes del cierre)

---

## Sprint Review

### Incremento demostrado

| ID | Item | Talla | Aceptación PO | Nota |
|---|---|---|---|---|
| CSP-APK-1 | CSP propia del APK, inyectada solo en el build de Android | M | ✅ aceptado | `ab42146`: módulo `tools/android/csp-apk.mjs`, hook `capacitor:copy:after`, guard `verificarCspApk` en `preBuild` y `tests/csp-apk.test.mjs`. La PWA no cambia: su CSP sigue en `_headers`. Decisión en `documento-tecnico.md` §34. |
| NET-1 | Sin permiso `INTERNET` en Android y un texto que el usuario puede comprobar | S–M | ✅ aceptado | `24003bd`: `INTERNET` con `tools:node="remove"`, `MetricsOptOut` del WebView y texto en Ajustes solo en Android (ES, EN, PT-BR), con `tests/net-1-manifest.test.mjs`. Textos públicos: README "Conexiones de red" y `guia-usuario.md` (`0998886`, `bcfcceb`). |

Merge `184bb8d` y bump `14084c2` en `main`, tag `v0.6.5`: PWA 0.6.5 en producción (`SW_DEPLOY_ID = 14084c2`; para la
PWA solo cambia la versión), AAB vc 12 en la interna (9-dic 15:54) y en la Alpha (envío 6), GitHub Release `v0.6.5`
(Latest) con el APK universal que genera Play Console del mismo AAB.

### Verificación

- **Spike (9-dic, A33, build debug aparte, no commiteado):** con la política puesta a mano, el recorrido completo de la
  DoD (b) sin ningún "Refused to…" en `chrome://inspect` y solo peticiones a `localhost`; `fetch` y `<script>` externos
  bloqueados (DoD c). Sin `INTERNET`, la app abre, desbloquea con huella y exporta.
- **Rama `feature/csp-apk-1-net-1`:** `npm test` 33/33; `cap sync android` escribe la meta y borra `_headers` y
  `_redirects`; `assembleDebug` sin `INTERNET` según `aapt2`; prueba negativa del guard: el build falla con los assets
  sin la meta (DoD d). El test cubre que la transformación falla cerrado si un ancla falta o está duplicada (DoD e).
- **Preview de la PWA (run #56):** probado por el PO; el texto de NET-1 no aparece en el navegador.
- **RC vc 11 / `0.6.5-rc1`:** A33 (actualización sobre vc 10, bóveda intacta) y S25 (instalación limpia). El PO
  recorrió desbloqueo con contraseña y huella, credenciales, Generador, Ajustes → Biometría (cierra la validación de
  CSP-STY-1 en Android), el texto en los 3 idiomas, exportar y la barra inferior.
- **vc 12 desde Play (DoD del canal):** en A33 y S25, instalado por `com.android.vending`, firma B9:3E, el mismo
  `base.apk` en los dos, `aapt2 dump permissions` sin `INTERNET` (salida guardada fuera del repo), meta CSP en los
  assets, sin `accounts.google.com`, `MetricsOptOut` = true, sin `com.pairip`.
- **CI en `main`:** `Tests`, `Verificar vendorizados` y `Deploy PWA` en verde.
- **Precisión:** la DoD (b) se cumplió con la misma política en los builds de depuración del spike. El build de
  release no escribe la consola del WebView en logcat, así que el RC y vc 12 se validaron por la prueba funcional y por
  la inspección de los assets.

### Fuera del incremento

- **Política de privacidad del sitio y ficha de Play** (punto 4 de NET-1): se actualizan cuando vc 12 se publique en
  producción. Van con la solicitud de producción (≈ 15-dic) y con el proyecto Website.
- **IOS-ZOOM-1** (arrastre del Sprint 5): ✅ cerrado el 11-dic con la prueba en un iPhone real con la PWA 0.6.5.
- **Nuevo en el backlog durante el sprint:** **NET-2** (la PWA carga el cliente de Google solo al activar el sync),
  **UX-PWD-1** y **UX-PWD-2** (feedback de PS-2), estos dos con gate antes del Planning.
- **Revisión antes de publicar** (fuera de los items, en el mismo sprint): hook `pre-push` con gitleaks y datos
  personales, subagente `revisor-publico` y Push protection de GitHub (`6be8e83`).

---

## Sprint Retro

**¿Qué cambiamos para el próximo sprint?**

1. **Un item no espera a un trámite externo para cerrarse.** El punto 4 de NET-1 (política y ficha de Play) dependía de
   la publicación en producción, que no es trabajo de sprint. En el Planning, lo que depende de Play o de otro proyecto
   se escribe como tarea aparte, no dentro de la DoD del item.
2. **La DoD dice en qué build se mira la consola.** El release no escribe la consola del WebView en logcat; se supo en el
   RC. Las comprobaciones de consola se piden en un build de depuración, y el RC y el canal se validan por prueba
   funcional e inspección del APK.
3. **La tabla de items se actualiza en el mismo commit que el standup.** NET-1 seguía con los textos públicos como
   pendientes en la tabla cuando el standup ya los daba por publicados.

---

## Métricas

- Items comprometidos: 2 · completados: 2 (más el spike previo)
- Duración: 3 días de calendario (9 a 11-dic); el trabajo de código y el release, el 9-dic
- Commits del sprint (Planning a cierre): `fix` 2, `chore` 3 (hook de revisión, RC y bump), `merge` 1, `docs` 13 + el
  de cierre
