# CLAUDE.md — Dacmos Password Manager

## Rol de Claude Code en este proyecto

Claude Code = Implementador (equipo de desarrollo en el modelo Scrum).
Arquitecto revisor = el subagente `arquitecto-dpm` de Claude Code (desde 2026-12-09; solo
lectura). El chat del Project DPM sigue como segunda opinión independiente (a ciegas) y para
cuando el PO no está en la PC.
Alejandro = Product Owner.

**Nunca proponer arquitectura propia:** la propone el arquitecto. Code propone el plan de implementación y avisa de las divergencias.
**Solo implementar lo aprobado por el PO tras el gate del arquitecto.**

---

## Gestión del proyecto — Scrum-lite

Desde 2026-09-06 el trabajo se gestiona con el modelo definido en
**`docs/scrum/README.md`** (leerlo entero antes de operar). Resumen:

- El pendiente vive en `docs/scrum/product-backlog.md` (lista única ordenada,
  reemplaza los `roadmap-vX.X.md` sueltos como fuente de prioridad).
- El sprint en curso vive en `docs/scrum/sprint-actual.md`.
- Al abrir sesión: leer `sprint-actual.md` (standup log + items) y escribir una
  línea nueva de standup. Opcional solo en mantenimiento puro sin cambio de estado.
- Un item con dudas de arquitectura no entra a Planning — pasa antes por el subagente
  `arquitecto-dpm` ("gate de arquitectura" en el README).
- Bloqueantes externos (Play Store, hardware) no son trabajo de sprint.

---

## Protocolo obligatorio por feature

1. Leer los documentos de referencia antes de escribir código
2. Si hay dudas de arquitectura → gate con el subagente `arquitecto-dpm` (el chat del Project DPM, como segunda opinión); no asumir
3. Implementar exactamente lo aprobado — sin adiciones
4. Al terminar cada feature, en este orden:
   a. Tests de verificación → reportar resultados al PO (y al arquitecto si el item pasó por el gate)
   b. `verify-crypto-sync.sh` exit 0 si se tocó algún fork (`src/` ↔ `web/src/`)
   c. Commit de código con mensaje convencional
   d. Leer docs/fX.X-decisiones-temp.md si existe
   e. Insertar su contenido en documento-tecnico.md
   f. Eliminar el archivo temporal
   g. Marcar el item como ✅ DONE en `docs/scrum/sprint-actual.md` y en `product-backlog.md`
   h. Commit de documentación separado del de código
5. Al cumplir el Sprint Goal: escribir `docs/scrum/sprints/sprint-XX.md`
   (Review + Retro) y resetear `sprint-actual.md` — ver README §Ceremonias
6. Nunca cerrar sesión con documentación desactualizada

---

## Documentos de referencia — leer en este orden

1. docs/scrum/README.md (modelo de gestión)
2. docs/scrum/sprint-actual.md + docs/scrum/product-backlog.md (qué toca ahora)
3. docs/decisions/ADR-001-stack-mobile.md
4. docs/documento-tecnico.md
5. docs/protocolo-desarrollo.md (ciclo arquitecto ↔ Code, cobertura de UI)

---

## Principios no negociables

- Zero-Knowledge — cifrado siempre en el cliente
- AES-256-GCM + PBKDF2-SHA256 × 600,000 iteraciones
- Sin librerías externas de crypto — solo crypto.subtle nativa
- Código comentado en español (excepción deliberada a la convención global, que pide inglés: así está todo el repo)
- Terminología técnica en inglés cuando es estándar de la industria

---

## Estructura del repo

```
src/            ← Chrome Extension (MV3)
web/            ← PWA Mobile (v0.4.0+)
docs/           ← Documentación técnica y roadmaps
docs/scrum/     ← Modelo de gestión, backlog, sprint activo, sprints cerrados
docs/decisions/ ← ADRs (Architecture Decision Records)
tests/          ← `*.test.mjs`: pruebas permanentes (`npm test`, también en CI) · `*-verify.mjs`: scripts de verificación de un item
```

---

## Convención de commits

```
feat(scope):  nueva funcionalidad
fix(scope):   corrección de bug
docs:         solo documentación
refactor:     sin cambio de comportamiento
test:         pruebas permanentes o scripts de verificación
chore:        tareas de mantenimiento del repo
```

Los commits de código y documentación van **siempre separados**.

---

## Formato del archivo temporal de decisiones

Cuando el arquitecto (subagente o chat del Project) genera decisiones
durante una sesión, se crea el archivo:

```
docs/fX.X-decisiones-temp.md
```

Code lo lee, inserta el contenido en la sección correspondiente
de docs/documento-tecnico.md, y elimina el temporal en el mismo
commit de documentación.

Nunca commitear el archivo temporal — debe eliminarse antes del commit.

---

## Protocolo de desarrollo — aislamiento de sync

**Nunca ejecutar operaciones de sync desde la extensión load-unpacked
(desarrollo) contra el Drive o OneDrive de producción.**

La extensión load-unpacked y la extensión CWS comparten el mismo
`appDataFolder` en Google Drive del perfil Chrome activo. Una operación
de sync desde la extensión de desarrollo puede sobrescribir el vault
real de producción — fue la causa del incidente de la sesión 31 mayo 2026.

**Regla:** Usar un perfil Chrome separado o cuenta de prueba para
sesiones de desarrollo que involucren sync con Drive u OneDrive.

---

## Checklist de documentación — pre-commit y pre-cierre de sesión

Ejecutar en orden al final de cada sesión con cambios, antes de push.

### 1. Archivos del repo — verificar antes del commit `docs:`

- [ ] `manifest.json` (root) — `"version"` coincide con el tag del release
- [ ] `web/manifest.json` — `"version"` coincide con el tag del release
- [ ] `README.md` — badges, sección Funciones Principales, roadmap, estado CWS
- [ ] `CLAUDE.md` (root) — Versioning Strategy, próximo hito
- [ ] `docs/scrum/sprint-actual.md` — items al día (⬜/🔄/✅), standup log de la sesión
- [ ] `docs/scrum/product-backlog.md` — item marcado ✅ / reordenado si el PO lo decidió; entrada en "Historial de refinamiento"
- [ ] `docs/scrum/sprints/sprint-XX.md` — creado si se cerró el sprint (Review + Retro)
- [ ] `docs/documento-tecnico.md` — header versión, sección de decisiones nueva
- [ ] `docs/fX.X-decisiones-temp.md` — consumir e insertar en documento-tecnico.md, luego **eliminar** (nunca commitear el temporal)
- [ ] `docs/decisions/ADR-*.md` — crear si hubo nueva decisión arquitectural aprobada

### 2. Archivos fuera del repo — actualizar en la misma sesión

- [ ] `C:\DacmosGroup\CLAUDE.md` (L1) — la línea de DPM en la tabla de productos (una sola línea)
- [ ] `_KNOWLEDGE/master-context/detalle-dpm.md` — versiones y estado · su línea en el núcleo `_KNOWLEDGE/DACMOSGROUP_MASTER_CONTEXT.md` · fila en `_KNOWLEDGE/master-context/HISTORIAL.md` (desde 2026-12-08)
- [ ] `memory/project-products.md` — versiones y estado actual del producto
- [ ] `memory/project-dpm-scrum.md` — estado del sprint activo + próximo

### 3. Claude AI — Project DPM (desde 2026-11-25: repo conectado por GitHub)

El Project DPM lee el repo por la integración de GitHub (Contexto) y la carpeta
local `_KNOWLEDGE\DPM`. **Ya no se suben docs del repo a mano.** Al cerrar:

1. Push de lo commiteado (repo público: revisión antes de publicar, ver abajo).
2. El PO pulsa **sincronizar** el repo en Contexto del Project (la copia no se
   actualiza sola). Lo no pusheado no lo ve el arquitecto: los briefs
   `*-decisiones-temp.md` y los resultados de prueba se siguen pegando en el chat.
3. Si se crea un doc nuevo que el arquitecto debe leer (p. ej. `sprints/sprint-XX.md`),
   confirmar que entra en la selección de archivos de GitHub del Project.

Solo queda subido a mano lo que no vive en el repo: `_KNOWLEDGE/content/audiencia-target.md`.
No duplicar en Contexto archivos que ya trae GitHub (dos versiones = una atrasada).

El contexto maestro (`_KNOWLEDGE/DACMOSGROUP_MASTER_CONTEXT.md`) ya no se sube al Project:
si cambió, `dg master` y subir el skill `dacmos-master-context` una vez (desde 2026-11-17).
Registrar la fecha de subida en la tabla "Sincronización con Claude.ai Projects" de ese archivo.

---

## Revisión antes de publicar (repo público, desde 2026-12-09)

El PO ya no lee cada diff: lee solo lo que marque la revisión. Tres capas, todas antes del push:

1. **Secretos — automático.** El hook `scripts/hooks/pre-push` corre gitleaks sobre los commits que se suben.
   Además, GitHub Secret Protection con Push protection (Settings → Code security).
   Un falso positivo se anota en `.gitleaksignore` con su motivo.
2. **Datos personales — automático.** El mismo hook frena correos fuera de la lista permitida y los patrones
   privados del PO, que viven fuera del repo (`git config dpm.privatePatterns`).
3. **Contenido — subagente `revisor-publico`** (solo lectura): estado de credenciales, vulnerabilidades abiertas,
   datos internos, redacción. Procedimiento de Code:
   1. `git log -p <remoto>..HEAD` a un archivo del scratchpad.
   2. Invocar `revisor-publico` con la ruta del archivo y la del repo.
   3. `VEREDICTO: OK` → Code crea la marca `.git/dpm-revisado/<sha de HEAD>`, que el hook exige, y hace el push.
   4. `VEREDICTO: REVISAR` → Code corrige lo que sea de redacción y se repite la revisión. Si el punto es una
      decisión (publicar o no algo), va al PO.
   El PO lee el diff completo solo en cambios de criptografía, firma, permisos o docs de seguridad.

Instalación por clon: `git config core.hooksPath scripts/hooks`, más `dpm.gitleaks` (ruta del binario 8.30.1,
verificado por SHA-256) y `dpm.privatePatterns`. Saltar el hook (`--no-verify`) es una decisión explícita del PO.
