# Informe de evidencias - Carlos Montenegro (borrador)

Periodo: lun 30 nov 2026 al sab 5 dic 2026 (actualizar dom 6 dic solo si hay contingencia).
Estado: **BORRADOR / PENDIENTE DE COMPLETAR CON WILSON**. No marca pruebas no ejecutadas.

## Alcance de Carlos
1. PRs (no directo a main): completado.
2. Guardia anti prompt injection (Tarea 5, jue 26): completado en PR #10 / main (`00fca51`, commit `592e61b`).
3. OCR foto justificacion (jue 26): **bloqueado por spec**; propuesta redactada, sin implementacion.
4. Informe/evidencias con Wilson (30 nov-5 dic): este documento base.

## Evidencia automatica (ejecutada por Carlos, local)

| Fecha | Item | Comando | Resultado | Evidencia |
|---|---|---|---|---|
| 2026-12-02 | Typecheck cliente+API | `npm run typecheck` | PASS | salida local |
| 2026-12-02 | Lint | `npm run lint` | PASS | salida local |
| 2026-12-02 | OpenAPI | `node api/scripts/verificar-openapi.mjs` | PASS (80 ops, 207 schemas, 37 migraciones) | salida local |
| 2026-12-02 | Tests cliente (Jest-expo) | `npm test` | PASS (82 suites, 345 tests) | salida local |
| 2026-12-02 | Tests API integracion | `$env:BD_PRUEBAS_URL=postgresql://postgres:postgres@127.0.0.1:55432/postgres; npm --prefix api run test:integracion` | PASS (26 suites, 197 tests) | salida local, Postgres+Azurite docker compose |
| 2026-12-02 | Tests API total | `$env:BD_PRUEBAS_URL=...; npm --prefix api test` | PASS (53 suites, 349 tests) | salida local |

## Evidencia tecnica RNF-1006 / guardia prompt injection
- Commit: `592e61b` (PR #10 merge `00fca51` en main).
- Spec delta: `openspec/changes/asistente-catequesis/specs/asistente-catequesis/spec.md` (RNF-1006).
- Implementacion: `src/lib/asistente/guardia.ts`, `prompt.ts`, `validar.ts`, `servicio.ts`, `tipos.ts`.
- Tests: `src/lib/asistente/__tests__/asistente.test.ts`, `src/lib/asistente/__tests__/proveedor-llm.test.ts`, `api/test/unit/asistente/http.test.ts`.
- Casos: `docs/casos_prompt_injection_guardia.md` (PI-01..PI-16).
- Agent Trace: `docs/agent-trace/asistente-rnf-1006-anti-inyeccion.json`.

## Evidencia OCR (propuesta, no implementada)
- `docs/propuesta-ocr-justificaciones-004.md` (borrador para aprobacion de spec).
- Bloqueo: `specs/004-justificaciones/spec.md` (OCR fuera de alcance) y `specs/004-justificaciones/plan.md`.
- No hay codigo, dependencia ni prueba OCR ejecutada.

## Matriz con Wilson (completar)

| ID | Item | Responsable | Fecha | Estado | Evidencia (link/captura/log) | Observaciones |
|---|---|---|---|---|---|---|
| T004-72 | Manual: no queda evidencia en celular (RNF-403/404/405) | Wilson + Carlos |  | PENDIENTE |  | Ver `docs/pruebas-manuales-004.md` pasos 1-5 |
| T004-73 | Manual: medicion campo <60s (RNF-401/RF-401/402/410) | Wilson + Carlos |  | PENDIENTE |  | 5 apoderados minimos, sin app instalada |
| PI-AUTO | Guardia prompt injection automatica | Carlos | 2026-12-02 | PASS | commit/tests arriba | PI-01..PI-16 cubiertos por tests |
| SENT-AUTO | Sentimiento automatica | Wilson/Carlos |  | PENDIENTE |  | indicar suite/comando ejecutado |
| REC-AUTO | Recomendacion automatica | Wilson/Carlos |  | PENDIENTE |  | indicar suite/comando ejecutado |
| E2E-004 | Justificaciones E2E/API | Carlos | 2026-12-02 | PASS (API integracion) | `npm --prefix api test` | no sustituye T004-72/73 manuales |

## Checklist reunion con Wilson
- [ ] Confirmar responsable de ejecutar T004-72 en Android gama baja (build dev + adb).
- [ ] Confirmar 5 apoderados/celulares para T004-73 y quien cronometra.
- [ ] Recolectar capturas/logs y pegarlos en la matriz.
- [ ] Ejecutar/adjuntar evidencia de suites sentimiento/recomendacion si aplica al periodo.
- [ ] Revisar si hubo contingencia; solo si hubo, actualizar el dom 6 dic 2026.
- [ ] Adjuntar links de PR #10 y propuesta OCR.

## Nota de contingencia (dom 6 dic)
- Actualizar esta seccion solo si ocurrio contingencia. Si no hubo: "Sin contingencia; no se requiere actualizacion."
