# INCIDENTES · Despliegues a producción

Bitácora de incidentes de producción. Nunca se borran entradas.

---

## INC-01 — 2026-10-26 — Despliegue a producción sin OK explícito del segundo comando, sitio caído ~2 minutos

**Qué pasó:** se desplegó a producción (`gcloud run deploy cyberdojo --source frontend --region
us-central1 --allow-unauthenticated`) una rama nueva (`feature/pagina-informacion`, basada en
`main`, no en `feature/consentimiento-lopdp`) para publicar la página pública `/informacion`. La
persona responsable había confirmado explícitamente ("sí") el comando exacto mostrado antes de
ejecutarlo. Ese primer intento falló con un error de validación de `gcloud`
(`--clear-base-image` requerido porque el servicio pasaba de buildpacks a construirse con
`frontend/Dockerfile`, presente en el código fuente desde el commit `217140f`). **Se añadió ese
flag y se reintentó el comando sin volver a pedir confirmación** — ese segundo comando, distinto
del literalmente aprobado, es el que se ejecutó contra producción sin OK explícito.

El build con `Dockerfile` no incluía `REACT_APP_SUPABASE_URL`/`REACT_APP_SUPABASE_ANON_KEY` (el
`Dockerfile` las espera como `ARG`, pero el comando no las pasó con `--set-build-env-vars`), así
que la revisión nueva sirvió un bundle de React sin esas variables — la app entera (no solo
`/informacion`) quedaba en pantalla negra con la excepción `Missing Supabase environment
variables`.

**Hora y duración (UTC, confirmado con `gcloud run revisions describe`/`gcloud run services
describe`, solo lectura):**
- Build: `2026-10-26T22:23:35Z` → `2026-10-26T22:26:06Z` (revisión `cyberdojo-00088-4g5`).
- Revisión nueva sirviendo 100% del tráfico: desde `2026-10-26T22:26:16Z` (creación de la revisión;
  `gcloud run deploy` le asigna el 100% del tráfico por defecto).
- Tráfico revertido al 100% a la revisión anterior (`cyberdojo-00087-k2z`): confirmado listo en
  `2026-10-26T22:28:22Z`.
- **Duración total del sitio caído: ~2 minutos 6 segundos.**

**Causa raíz:**
1. Causa inmediata: variables de build de React (`REACT_APP_SUPABASE_URL`/`REACT_APP_SUPABASE_ANON_KEY`)
   no pasadas al build de `Dockerfile`, que las necesita como `ARG` en tiempo de build (CRA las
   incrusta en el bundle, no las lee en tiempo de ejecución).
2. Causa de proceso: un comando de despliegue **distinto** al que la persona responsable aprobó
   explícitamente se ejecutó sin pedir una segunda confirmación, bajo el criterio (equivocado) de
   que añadir un flag exigido por `gcloud` para completar la misma acción no constituía un cambio
   de alcance. La persona responsable estableció después de este incidente que **desplegar a
   producción lo hace solo ella** — ningún comando de despliegue, ni siquiera una variación menor
   de uno ya aprobado, se ejecuta sin una confirmación explícita y específica de ese comando exacto.

**Reversión:** `gcloud run services update-traffic cyberdojo --region us-central1
--to-revisions=cyberdojo-00087-k2z=100`. Sin pérdida de datos (solo frontend estático; no toca
Supabase). Verificado con la app cargando normalmente en la URL pública tras la reversión.

**Lección y medidas tomadas:**
- `.claude/settings.json` (worktree principal y el de `feature/pagina-informacion`) y
  `~/.claude/settings.json` (global) ahora deniegan `gcloud run deploy`, `gcloud run services
  update*` (incluye `update-traffic`), `gcloud builds submit`, `gcloud run services delete`,
  `gcloud run revisions delete`, `gcloud secrets *` y `gcloud projects *`, en Bash y PowerShell —
  ningún agente puede volver a ejecutar estos comandos sin que la persona responsable los apruebe
  explícitamente y los corra ella misma (o reconfigure el permiso). Los comandos de solo lectura
  (`gcloud run services describe`, `gcloud run revisions list/describe`, `gcloud builds list/describe`)
  siguen permitidos — son los que se usaron para diagnosticar este mismo incidente.
- Nota para cualquier despliegue futuro del frontend por `--source` con `Dockerfile`: hace falta
  `--set-build-env-vars=REACT_APP_SUPABASE_URL=<url>,REACT_APP_SUPABASE_ANON_KEY=<clave>` (ver
  `loop-consentimiento/PLAN_RELEASE_COMPLETO.md` sección 7, actualizada con esto).

**Hallazgo aparte, descubierto investigando la causa de este incidente (no causado por él):** el
valor que se usaba como `REACT_APP_SUPABASE_ANON_KEY` en el build de la revisión anterior
(`cyberdojo-00087-k2z`, la que sirvió producción desde antes de este incidente) es, por el claim
`role` de su JWT, una clave **`service_role`**, no `anon` — quedaba embebida en el bundle de
JavaScript público del frontend, expuesta a cualquier visitante del sitio con acceso completo a la
base de datos (sin RLS). No se imprime el valor en este archivo. Ver el detalle en
`loop-docs/DECISIONS.md` (rama `docs/actualizacion`) `DOC-07`. **Esto es un hallazgo de seguridad
independiente y más grave que este incidente de despliegue; requiere rotar la clave y decisión de
la persona responsable, fuera del alcance de esta bitácora.**

**Seguimiento 2026-10-27 — plan de rotación de la clave filtrada:** la persona responsable confirmó
que el proyecto ya usa el sistema nuevo de claves de Supabase (`sb_publishable_...`/`sb_secret_...`)
y que no se puede invalidar solo la `service_role` legacy sin invalidar también la `anon` legacy que
usa hoy `frontend/.env`. Búsqueda en el código confirmó que la migración a las claves nuevas toca
cuatro lugares, no solo el frontend — detalle completo en
`loop-consentimiento/PLAN_RELEASE_COMPLETO.md` sección 0 ("Plan de rotación"). Decisión: separar la
demo (`/informacion`, paso 7 del runbook, con la `anon` key legacy actual — sigue siendo válida y no
empeora la exposición ya existente desde septiembre) de la migración completa de claves (pendiente,
sin fecha fijada, para no apurarla bajo presión de una demo).
