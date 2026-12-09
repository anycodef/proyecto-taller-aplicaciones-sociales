# Plan 004 â€” Justificaciones de ausencias

> CÃ“MO implementar la [spec 004](spec.md). Sigue la [constituciÃ³n](../../docs/constitution.md) y las decisiones transversales fijas (Expo SDK 57, Azure Functions v4 + APIM Consumo + PostgreSQL Flexible + Blob Storage, reglas puras en `src/lib/`). La spec 004 **no entra en el primer corte**; se implementa despuÃ©s de 001, 002 y 003.

## 1. Resumen y alcance

| Cubre | CÃ³mo, en una lÃ­nea |
| --- | --- |
| RF-401 | Pantalla de inicio de la familia (web, sin instalar) con las ausencias justificables de sus hijos. |
| RF-402 | Causa de lista cerrada + 1 a 3 fotos + confirmaciÃ³n en pantalla. |
| RF-403 | EnvÃ­o por lote: una justificaciÃ³n por ausencia, misma causa y misma evidencia; revisiÃ³n conjunta o separada. |
| RF-404 | JustificaciÃ³n anticipada de sesiones futuras solo con causa "evento escolar". |
| RF-405 | Plazo en dÃ­as por ciclo; regla pura que deja de ofrecer la ausencia vencida. |
| RF-406 | Registro por la coordinaciÃ³n en nombre de un apoderado, marcado con quiÃ©n y cuÃ¡ndo. |
| RF-407 | JustificaciÃ³n ligada a (niÃ±o, sesiÃ³n), sin borrado; "sin efecto" al corregir a presente. |
| RF-408 | Bandeja de pendientes del ciclo; aprobar/rechazar solo coordinaciÃ³n o delegado; reofrecer tras rechazo. |
| RF-409 | Puertos de consulta que consumen 003 (cÃ³mputo de falta), 006 (aptitud) y 007 (riesgo). |
| RF-410 | Estado visible para catequistas del grupo (tambiÃ©n sin conexiÃ³n), evidencia solo a coordinaciÃ³n, catequistas del grupo y supervisiÃ³n; estado y motivo para la familia. |
| RNF-401 | Flujo de una pantalla, ausencias preseleccionadas, mediciÃ³n en campo < 1 min. |
| RNF-402 | CompresiÃ³n iterativa en el cliente a < 300 KB por foto. |
| RNF-403 | Contenedor privado; URLs SAS de usuario delegado de 5 min; lectura auditada. |
| RNF-404 | EnvÃ­o solo en lÃ­nea; ninguna cola ni copia local de la evidencia; borrado de temporales. |
| RNF-405 | Bandeja y visor de evidencia solo en lÃ­nea. |

**Fuera de alcance** (de la spec): OCR del comprobante, recepciÃ³n automÃ¡tica por WhatsApp, chat, justificaciones de catequistas. TambiÃ©n queda fuera de este plan lo que pertenece a otros dueÃ±os: infraestructura base, sesiÃ³n y enlace (001), apoderados y grupos (002), protocolo de sincronizaciÃ³n, esquema WatermelonDB y cÃ³mputo de falta (003), regla de aptitud (006), pasos de riesgo (007), cierre de ciclo (008).

## 2. VerificaciÃ³n contra la constituciÃ³n

| # | Principio | Cumplimiento en 004 |
| --- | --- | --- |
| 1 | Stack mÃ­nimo | Solo Expo + Azure. Dependencias nuevas, a justificar en la spec antes de implementar (ver Â§11, A-09): app `expo-image-picker`, `expo-image-manipulator`, `expo-file-system` (borrar temporales nativos), `expo-image` (visor sin cachÃ©); API `@azure/storage-blob`, `@azure/identity`. Dev: imagen Docker de Azurite para tests. |
| 2 | La spec manda | Cada RF/RNF tiene fila en la matriz (Â§10) y tests con su ID en el nombre. Las dudas se implementan solo como supuestos reversibles (Â§11). |
| 3 | LÃ³gica sin interfaz | Justificabilidad, plazo, lotes, transiciones, efectos, permisos y plan de compresiÃ³n en `src/lib/justificaciones/` (TS puro); la API los importa vÃ­a esbuild. |
| 4 | Tests en verde | Fases cierran con `npm test`, `typecheck` y `lint` en verde (Â§12). |
| 5 | Offline primero | **ExcepciÃ³n acotada y exigida por la spec**: el envÃ­o de una justificaciÃ³n y la revisiÃ³n son en lÃ­nea (RNF-404, RNF-405) porque la evidencia es dato restringido (principio 7, RNF-101). La consulta del estado por catequistas sÃ­ funciona sin conexiÃ³n (D-408). La asistencia no se ve afectada. Debe constar en ADR (A-08). |
| 6 | Persistencia segura | `justificaciones.id`, `lote_id` y `evidencias.id` son UUID generados en el cliente; migraciones SQL versionadas nuevas; tabla local aÃ±adida por migraciÃ³n de esquema WatermelonDB. |
| 7 | Datos de menores | Evidencia nunca en el dispositivo (ni cola, ni cachÃ© de imagen); el almacÃ©n local solo recibe el estado, sin causa, motivo ni evidencia; autorizaciÃ³n por rol y alcance en cada Function. |
| 8 | Idioma | MÃ³dulo `justificaciones`, tablas, columnas y archivos en espaÃ±ol sin tildes ni Ã± (`salud_nino`, `justificacion_plazos`); textos de interfaz en espaÃ±ol con tildes. |
| 9 | AutorÃ­a trazable | Cada tarea de `tasks.md` se commitea con su registro Agent Trace enlazado al RF. |
| 10 | Contexto curado | El agente trabaja con `AGENTS.md`, la constituciÃ³n, `spec.md` y este plan; nada fuera. |
| 11 | Skills como paquete | Las migraciones de Â§3 se crean con la skill de migraciÃ³n del repo; no se crean flujos ad hoc. |

## 3. Modelo de datos

### 3.1 PostgreSQL (`api/migraciones/`)

Los nÃºmeros `NNNN` se asignan al implementar segÃºn la secuencia global de plan 001 (supuesto A-10). Ninguna migraciÃ³n se edita una vez aplicada.

| MigraciÃ³n | Tabla / objeto | Columnas clave | RF |
| --- | --- | --- | --- |
| `NNNN_justificaciones_plazo_ciclo.sql` | `justificacion_plazos` | `ciclo_id` PK â†’ `ciclos` (008), `dias_plazo int check (1..60)`, `definido_por`, `definido_en` | RF-405 |
| `NNNN_justificaciones_evidencias.sql` | `evidencias` | `id uuid` PK (cliente), `ciclo_id`, `subida_por` (cuenta), `estado` (`reservada`, `confirmada`, `eliminada`), `reservada_en`, `confirmada_en`, `eliminada_en`, `motivo_eliminacion` (`consentimiento`, `retencion`, `huerfana`) | RF-402, RF-407, RNF-403 |
| | `evidencia_archivos` | `evidencia_id`, `orden smallint (1..3)`, `blob_nombre`, `bytes int check (<= 307200)`, `content_type` (`image/jpeg`), PK (`evidencia_id`, `orden`) | RNF-402 |
| `NNNN_justificaciones_base.sql` | `justificaciones` | `id uuid` PK (cliente), `lote_id uuid`, `ciclo_id`, `catequizando_id` â†’ 002, `sesion_id` â†’ sesiones (003), `tipo_sesion` (`misa`, `catequesis`, `actividad`), `fecha_sesion date`, `causa` (`salud_nino`, `familiar_directo`, `evento_escolar`), `anticipada bool`, `evidencia_id` â†’ `evidencias`, `enviada_por` (cuenta del apoderado), `enviada_en` (hora servidor), `canal` (`enlace`, `coordinacion`), `registrada_por`, `registrada_en`, `estado_revision` (`pendiente`, `aprobada`, `rechazada`), `revisada_por`, `revisada_en`, `motivo_rechazo varchar(280)`, `sin_efecto_desde timestamptz null`, `actualizado_en` (para el pull de 003) | RF-402, RF-403, RF-404, RF-406, RF-407, RF-408 |
| | Restricciones | `check (canal = 'coordinacion') = (registrada_por is not null)`; `check (estado_revision = 'rechazada') = (motivo_rechazo is not null)`; `check (estado_revision <> 'pendiente') = (revisada_por is not null)`; Ã­ndices (`ciclo_id`, `estado_revision`), (`catequizando_id`, `sesion_id`), (`lote_id`), (`actualizado_en`). **Sin** unicidad por (niÃ±o, sesiÃ³n): dos apoderados pueden justificar la misma ausencia. | RF-403, RF-406, RF-408 |
| | `justificacion_eventos` | `id`, `justificacion_id`, `tipo` (`creada`, `aprobada`, `rechazada`, `sin_efecto`, `efecto_restaurado`, `evidencia_eliminada`), `por` (cuenta o `sistema`), `en`, `detalle jsonb` â€” solo inserciÃ³n | RF-406, RF-407, RF-408 |
| `NNNN_justificaciones_sin_borrado.sql` | Trigger `impedir_borrado` en `justificaciones`, `justificacion_eventos`, `evidencias`; `REVOKE DELETE` al rol de la aplicaciÃ³n; `UPDATE` de `evidencias` a `eliminada` solo vÃ­a funciÃ³n SQL `marcar_evidencia_eliminada(id, motivo)` | RF-407 |

`fecha_sesion` y `tipo_sesion` se desnormalizan para que la justificaciÃ³n conserve "fecha y sesiÃ³n" aunque 003 corrija o anonimice (RF-407). El estado visible se deriva: `sin_efecto` si `sin_efecto_desde` no es nulo; si no, `estado_revision`.

### 3.2 AlmacÃ©n local WatermelonDB (solo app del equipo)

Tabla que 004 aÃ±ade al esquema definido en plan 003, mediante una migraciÃ³n de esquema local:

| Tabla local | Columnas | Alcance | RF |
| --- | --- | --- | --- |
| `justificaciones_estado` | `id` (= id servidor), `catequizando_id`, `sesion_id`, `fecha_sesion`, `tipo_sesion`, `estado_visible`, `actualizado_en` | Solo justificaciones de niÃ±os de los grupos del catequista (y todas para coordinaciÃ³n). Solo lectura: el push de 003 rechaza cambios a esta tabla. | RF-410, RF-409 (cÃ³mputo local de falta de 003) |

Nunca en el almacÃ©n local: causa, motivo de rechazo, quiÃ©n enviÃ³, evidencia ni URLs SAS (D-408). La familia no usa almacÃ©n local (D-409).

### 3.3 Blob Storage

| Objeto | ConfiguraciÃ³n | RF |
| --- | --- | --- |
| Contenedor `evidencias` | Acceso pÃºblico deshabilitado; sin versionado ni eliminaciÃ³n temporal (para que el borrado por consentimiento sea inmediato, RF-106); nombre de blob `{cicloId}/{evidenciaId}/{orden}.jpg` | RNF-403, RF-407 |
| CORS del servicio Blob | Origen: dominio de Static Web Apps; mÃ©todos `PUT`, `GET`; cabeceras `x-ms-blob-type`, `content-type`. Se entrega como parÃ¡metro al mÃ³dulo base de 001 | RF-401 |

## 4. LÃ³gica de dominio en `src/lib/justificaciones/`

Todo TS puro; la hora `ahora` y la zona horaria se reciben como parÃ¡metro.

| Archivo | Reglas (firmas ilustrativas) | RF |
| --- | --- | --- |
| `tipos.ts` | `Causa`, `EstadoRevision`, `EstadoVisible = EstadoRevision \| "sin_efecto"`, `AusenciaRef { catequizandoId, sesionId, tipoSesion, fecha }`, `Justificacion`, `EntradaLote` | todos |
| `causas.ts` | `CAUSAS` (lista cerrada de 3), `esCausaValida(c)`, `permiteAnticipada(c)` â†’ solo `evento_escolar` | RF-402, RF-404 |
| `plazo.ts` | `fechaLimite(fechaAusencia, diasPlazo)` (fin del dÃ­a, zona `America/Lima`), `plazoVigente(fechaAusencia, diasPlazo, ahora)` | RF-405 |
| `justificables.ts` | `ausenciasJustificables(ausencias, justificaciones, diasPlazo, ahora)`: plazo vigente y sin justificaciÃ³n `pendiente` o `aprobada` vigente; `agruparPorDomingo(...)` para mostrar misa y catequesis de un mismo domingo en una fila; `sesionesAnticipables(sesionesFuturas, justificaciones, ahora)` | RF-401, RF-404, RF-405, RF-408 |
| `lote.ts` | `validarLote(entrada, contexto)` (1 a N ausencias, todas de hijos del apoderado, justificables o anticipables, causa vÃ¡lida, 1 a 3 fotos); `expandirLote(entrada) â†’ Justificacion[]` (una por ausencia, misma causa, misma `evidenciaId`, mismo `loteId`) | RF-402, RF-403, RF-404, RF-406 |
| `estados.ts` | `revisar(j, decision, por, en, motivo?)` (solo desde `pendiente`; motivo obligatorio al rechazar); `dejarSinEfecto(j, en)`; `restaurarEfecto(j)`; `estadoVisible(j)` | RF-407, RF-408 |
| `efectos.ts` | `faltaJustificada(fecha, catequizandoId, js)` (hay alguna `aprobada` sin efecto anulado para una sesiÃ³n de esa fecha, segÃºn RF-311); `ausenciaMisaJustificada(sesionId, catequizandoId, js)`; `estadoParaRiesgo(ausencia, js)` â†’ `aprobada \| pendiente \| rechazada \| ninguna` | RF-409 |
| `permisos.ts` | `puedeJustificar(sesion, catequizandoId)`, `puedeRegistrarEnNombre(sesion, ahora)`, `puedeRevisar(sesion, ahora)` (coordinaciÃ³n o delegaciÃ³n vigente de 001), `puedeVerEstado(sesion, nino)`, `puedeVerEvidencia(sesion, nino)` (coordinaciÃ³n/delegado, catequista del grupo, supervisiÃ³n; **no** familia) | RF-406, RF-408, RF-410 |
| `compresion.ts` | `planInicial(ancho, alto)` â†’ lado mayor 1600 px, JPEG calidad 0,7; `siguienteIntento(intento, bytes)` â†’ baja calidad (0,55; 0,4) y luego lado (1280; 1024); mÃ¡x. 5 intentos; `LIMITE_BYTES = 300 * 1024` | RNF-402 |
| `evidencia.ts` | `validarMetadatos({ contentType, bytes, cantidad })` | RNF-402, RNF-403 |

EvoluciÃ³n del cÃ³digo existente: el tipo `Justificacion` y `ResultadoOcr` de `src/lib/domain/modelo.ts` se retiran (estados no coinciden con la spec) y `modelo.ts` reexporta los tipos nuevos. Los permisos generales (`roles.ts`) los evoluciona 001; `permisos.ts` solo los compone. Se recomienda a 003 no usar `"justificado"` como `EstadoAsistencia`: la justificaciÃ³n es un hecho aparte (D-405).

## 5. API (`api/src/modulos/justificaciones/`)

Todas las rutas pasan por APIM (polÃ­tica base de 001: validaciÃ³n de JWT, CORS, lÃ­mite global). Cada Function revalida rol y alcance con `permisos.ts` y el contexto de sesiÃ³n de 001, y rechaza escrituras si el ciclo estÃ¡ cerrado (puerto de 008).

| Function / ruta | Rol y alcance | Hace | RF |
| --- | --- | --- | --- |
| `GET /familia/ausencias-justificables` | familia: solo sus hijos | Lee ausencias del ciclo abierto (puerto de 003), justificaciones y plazo; aplica `ausenciasJustificables` | RF-401, RF-405, RF-408 |
| `GET /familia/sesiones-anticipables` | familia: solo sus hijos | Sesiones futuras del ciclo (003/005) aÃºn sin justificaciÃ³n | RF-404 |
| `GET /familia/justificaciones` | familia: justificaciones de las ausencias de sus hijos | Estado visible, motivo de rechazo y "enviada por usted / otro apoderado / la coordinaciÃ³n"; sin evidencia | RF-410 |
| `POST /evidencias/reservas` | familia o coordinaciÃ³n/delegado | Recibe `{ evidenciaId, archivos: [{ orden, bytes, contentType }] }`; valida metadatos; crea `evidencias` en `reservada`; devuelve una URL SAS por archivo (permiso solo crear `c`, 5 min) | RF-402, RNF-402, RNF-403 |
| `POST /justificaciones/lotes` | familia (hijos propios) o coordinaciÃ³n/delegado con `apoderadoId` del niÃ±o (002) | Verifica que cada blob exista, pese â‰¤ 300 KB y empiece con firma JPEG; `validarLote` + `expandirLote`; inserta en una transacciÃ³n; marca evidencia `confirmada`; evento `creada`. Idempotente por `loteId` (reintento devuelve el mismo resultado) | RF-402, RF-403, RF-404, RF-406, RF-407 |
| `GET /coordinacion/catequizandos/{id}/ausencias-justificables` | coordinaciÃ³n/delegado | Igual que la de familia, para registrar en nombre de | RF-406 |
| `GET /justificaciones/bandeja` | coordinaciÃ³n/delegado; supervisiÃ³n solo lectura | Pendientes del ciclo agrupadas por lote, con aviso de duplicados por ausencia | RF-408, RF-403 |
| `POST /justificaciones/revisiones` | solo coordinaciÃ³n/delegado | `{ ids[], decision, motivo? }`; aplica `revisar` a cada id (juntas o por separado); eventos; notifica a suscriptores (D-414) | RF-408, RF-403, RF-409 |
| `GET /catequizandos/{id}/justificaciones` | coordinaciÃ³n/delegado, catequista del grupo, supervisiÃ³n | Historial completo en el perfil (causa, motivo, quiÃ©n enviÃ³, canal) | RF-407, RF-410 |
| `GET /justificaciones/{id}/evidencia` | `puedeVerEvidencia` | Genera SAS de lectura (`r`, 5 min, `rscc=no-store`) por archivo; registra la consulta en la auditorÃ­a de 001 | RF-410, RNF-403, RNF-405 |
| `GET` / `PUT /ciclos/{cicloId}/plazo-justificacion` | coordinaciÃ³n/delegado (PUT); equipo (GET) | Define o consulta `dias_plazo`; el cambio se audita (001) | RF-405 |
| Temporizador `limpiarEvidenciasHuerfanas` (diario, 03:00 Lima) | sistema | Borra blobs y marca `eliminada/huerfana` las reservas no confirmadas de mÃ¡s de 24 h | RNF-403 |
| Servicio `depurarEvidencias(criterio, motivo)` | invocado en proceso por el motor de retenciÃ³n y el retiro de consentimiento de 001 | Por niÃ±o o por ciclo: borra blobs, `marcar_evidencia_eliminada`, evento `evidencia_eliminada`; la justificaciÃ³n se conserva | RF-407 |
| Puerto `alCambiarAsistencia(catequizandoId, sesionId, estado)` | llamado por 003 en la misma transacciÃ³n | A presente â†’ `dejarSinEfecto`; de vuelta a ausente â†’ `restaurarEfecto` | RF-407 |
| Proveedor de pull `justificaciones_estado` | protocolo de 003 | Cambios desde `actualizado_en` dentro del alcance del dispositivo | RF-410 |
| Puerto `ConsultaJustificaciones` | 003, 006, 007 (en proceso) | `faltaJustificada`, `ausenciaMisaJustificada`, `estadoParaRiesgo`, `diasPlazo` | RF-409 |

**IntegraciÃ³n backend 001â€“003 (2026-10-11):** lÃ­mites por cuenta en Functions con contador PostgreSQL atÃ³mico compartido (10/min en reservas/lotes y reservas 20/h), APIM Consumo solo global. `GET .../evidencia` sin cachÃ©; bytes por SAS directo a Blob. Puertos de justificaciones aprobadas, `alCambiarAsistencia(..., tx)`, resumen perfil y participante requieren integraciÃ³n real; no se declara 004 completo por disponer de contratos. Borrador real de blobs en 001; 004 aporta referencias.

## 6. Cliente

| Ruta (`src/app/`) | Comportamiento | ConexiÃ³n | RF |
| --- | --- | --- | --- |
| `familia/index.tsx` (evoluciona `familia.tsx`) | Tras entrar por el enlace (ruta de 001), muestra **primero** las ausencias justificables por hijo y domingo (niÃ±o, fecha, sesiÃ³n); debajo, "Mis justificaciones" con estado y motivo | En lÃ­nea; sin red muestra aviso, nada se guarda | RF-401, RF-410 |
| `familia/justificar.tsx` | Una pantalla: ausencias marcables (preseleccionada si viene de una fila, de varios hijos y fechas), chips de causa, botÃ³n foto (cÃ¡mara o galerÃ­a; en web `input` con captura), vista previa, Enviar | Solo en lÃ­nea | RF-402, RF-403, RNF-401 |
| `familia/anticipar.tsx` | Sesiones futuras; solo causa "evento escolar"; foto del comunicado | Solo en lÃ­nea | RF-404 |
| `familia/enviada.tsx` | ConfirmaciÃ³n de recepciÃ³n con lista de ausencias justificadas | â€” | RF-402 |
| `coordinacion/justificaciones/index.tsx` | Bandeja de pendientes por lote; selecciÃ³n mÃºltiple para aprobar/rechazar | Solo en lÃ­nea (RNF-405) | RF-408, RF-403 |
| `coordinacion/justificaciones/[loteId].tsx` | Evidencia (`expo-image`, `cachePolicy="none"`), ausencias del lote, aprobar todo o por ausencia, rechazo con motivo | Solo en lÃ­nea | RF-408, RF-410 |
| `coordinacion/justificaciones/registrar.tsx` | Elegir niÃ±o, apoderado, ausencias, causa y foto recibida por otro medio | Solo en lÃ­nea | RF-406 |
| `coordinacion/justificaciones/plazo.tsx` | Definir dÃ­as de plazo del ciclo | Solo en lÃ­nea | RF-405 |
| Componente `src/components/justificaciones/resumen-justificaciones.tsx` (embebido en el perfil de 002) | Estado por ausencia desde `justificaciones_estado` local; detalle y evidencia al tocar, si hay red | Estado sin conexiÃ³n; detalle en lÃ­nea | RF-407, RF-410 |

**Flujo de envÃ­o** (`src/features/justificaciones/enviar-justificacion.ts`, adaptador de interfaz que delega en `src/lib/`):

1. NetInfo sin conexiÃ³n â†’ aviso "No se enviÃ³. Sin conexiÃ³n: vuelve a intentarlo cuando tengas seÃ±al" y se descarta la foto (RNF-404).
2. `ImagePicker.launchCameraAsync` / `launchImageLibraryAsync` (en web abre desde la pulsaciÃ³n; entrega `File`).
3. `ImageManipulator.manipulate(uri).resize(...)` â†’ `renderAsync()` â†’ `saveAsync({ format: JPEG, compress })` iterando con `siguienteIntento` hasta < 300 KB (RNF-402).
4. `POST /evidencias/reservas` â†’ `PUT` de cada archivo a su URL SAS (`x-ms-blob-type: BlockBlob`) â†’ `POST /justificaciones/lotes`.
5. Ã‰xito â†’ `enviada.tsx`. Cualquier fallo â†’ mismo aviso del paso 1; nada queda en cola.
6. Siempre (Ã©xito, fallo o cancelaciÃ³n): en nativo, `new File(uri).delete()` de `expo-file-system` sobre la foto original y las intermedias; en web, `URL.revokeObjectURL` y se sueltan las referencias. Ninguna escritura en WatermelonDB, `localStorage` ni SecureStore (RNF-404).

Los UUID (`evidenciaId`, `loteId`, ids de justificaciÃ³n) se generan en el cliente con el generador definido en plan 003; un reintento manual con la misma foto en pantalla reutiliza los mismos ids (idempotencia).

## 7. Decisiones tÃ©cnicas

| ID | DecisiÃ³n | Alternativas descartadas y por quÃ© |
| --- | --- | --- |
| D-401 | EnvÃ­o de justificaciÃ³n solo en lÃ­nea, sin cola ni copia local de la evidencia | Cola cifrada con reenvÃ­o diferido (como sugieren el C4 "almacena justificante temporal" y el ADR 002 "diferir fotos"): contradice RNF-404 y RNF-101. Requiere actualizar C4 y ADR (A-08). |
| D-402 | Subida directa a Blob con SAS de **usuario delegado** (identidad administrada de la Function App), permiso solo `c`, 5 min, un blob por archivo | Subir los bytes por la Function: mÃ¡s tiempo y memoria facturados y contrario a la decisiÃ³n fija de SAS. SAS con clave de cuenta: exige guardar la clave maestra. Permiso `cw`: permitirÃ­a sobrescribir evidencia existente. |
| D-403 | CompresiÃ³n en el cliente con `expo-image-manipulator` (redimensionar + JPEG iterativo) | Solo `quality` del picker: no redimensiona y en iOS se ignora en PNG. Comprimir en el servidor (C4): la foto pesada ya habrÃ­a consumido datos mÃ³viles (RNF-402). |
| D-404 | Una fila por ausencia con `lote_id` y `evidencia_id` compartidos | Una justificaciÃ³n con N ausencias (M:N): complica aprobar por separado (RF-403) y el estado por ausencia que consumen 003/006/007. |
| D-405 | Referencia a la ausencia por (niÃ±o, `sesion_id`) de 003, con fecha y tipo desnormalizados | FK a la fila de asistencia: la ausencia a misa es derivada al cerrar la ventana (RF-305) y la anticipada aÃºn no existe. |
| D-406 | "Sin efecto" como marca `sin_efecto_desde`, aplicada por un puerto que 003 invoca en su transacciÃ³n de correcciÃ³n; reversible si vuelve a ausente | Calcular al vuelo cruzando asistencia: no deja traza (RF-407). Pasar a un estado terminal: una correcciÃ³n errÃ³nea perderÃ­a la justificaciÃ³n. |
| D-407 | Sin borrado: trigger + `REVOKE DELETE`; la evidencia solo se elimina por `depurarEvidencias` con motivo | Borrado lÃ³gico abierto al rol de la aplicaciÃ³n: un error de cÃ³digo podrÃ­a borrar. Contenedor inmutable (WORM): impedirÃ­a el borrado por consentimiento. |
| D-408 | Bajar al celular del catequista solo el estado (sin causa, motivo ni evidencia) de sus grupos | Solo en lÃ­nea: el catequista no podrÃ­a responder al padre sin seÃ±al (HU-406). Incluir la causa: "salud del niÃ±o" es dato de salud. |
| D-409 | Flujo de familia sin almacÃ©n local (web y nativo) | WatermelonDB en web (adaptador LokiJS): peso y datos de menores en un navegador posiblemente compartido. |
| D-410 | Lectura con SAS de 5 min por peticiÃ³n, `rscc=no-store` y `expo-image` con `cachePolicy="none"` | `Image` de React Native: en Android cachea en disco (violarÃ­a RNF-101). Proxy de bytes por la Function: mÃ¡s costo de ejecuciÃ³n sin ganancia de seguridad. |
| D-411 | Plazo en tabla propia por ciclo, dÃ­as calendario, vence al final del dÃ­a en `America/Lima` | Columna en `ciclos` (008): acopla migraciones de otro dueÃ±o. Plazo en horas: la spec habla de dÃ­as. |
| D-412 | Limpieza de reservas huÃ©rfanas con temporizador diario | GestiÃ³n de ciclo de vida de Blob: no distingue confirmadas de huÃ©rfanas sin prefijos o etiquetas adicionales. |
| D-413 | Idempotencia por `loteId` y UUID de cada justificaciÃ³n (`ON CONFLICT DO NOTHING` + devolver el resultado existente) | Deduplicar por contenido: dos apoderados legÃ­timos con la misma ausencia se fusionarÃ­an (caso lÃ­mite). |
| D-414 | Efectos hacia 003/006/007 por puerto de consulta + notificaciÃ³n sÃ­ncrona en proceso (`alCambiarJustificacion`) | Cola (Storage Queue / Service Bus): dependencia y operaciÃ³n extra sin necesidad a este volumen. |

## 8. Estructura de archivos propuesta

```
src/lib/justificaciones/
  tipos.ts causas.ts plazo.ts justificables.ts lote.ts estados.ts
  efectos.ts permisos.ts compresion.ts evidencia.ts
  __tests__/*.test.ts
src/features/justificaciones/          # adaptadores con Expo (picker, manipulator, NetInfo, fetch)
  enviar-justificacion.ts comprimir-foto.ts cliente-justificaciones.ts
src/components/justificaciones/
  resumen-justificaciones.tsx selector-ausencias.tsx selector-causa.tsx visor-evidencia.tsx
src/app/familia/            index.tsx justificar.tsx anticipar.tsx enviada.tsx
src/app/coordinacion/justificaciones/  index.tsx [loteId].tsx registrar.tsx plazo.tsx
src/lib/sincronizacion/esquema/        # (de 003) + migraciÃ³n local que aÃ±ade justificaciones_estado
api/src/modulos/justificaciones/
  dominio/           puertos.ts (RepositorioJustificaciones, RepositorioEvidencias, AlmacenEvidencias)
  aplicacion/        listar-justificables.ts reservar-evidencia.ts crear-lote.ts bandeja.ts
                     revisar.ts obtener-evidencia.ts configurar-plazo.ts depurar-evidencias.ts
                     limpiar-huerfanas.ts al-cambiar-asistencia.ts proveedor-pull.ts consulta-justificaciones.ts
  infraestructura/   repositorio-justificaciones-pg.ts repositorio-evidencias-pg.ts almacen-evidencias-blob.ts
  http/              familia.ts evidencias.ts lotes.ts revision.ts consulta.ts plazo.ts temporizadores.ts
  __tests__/
api/migraciones/NNNN_justificaciones_*.sql   (4 archivos, Â§3.1)
infra/modulos/evidencias.bicep               # contenedor, roles Storage Blob Data Contributor (contenedor)
                                             # y Storage Blob Delegator (cuenta) para la identidad de la Function App
```

La ubicaciÃ³n de `src/features/` y de los temporizadores sigue la convenciÃ³n que fije plan 001; si difiere, se adapta sin cambiar responsabilidades.

## 9. Estrategia de tests

Runner y configuraciÃ³n: plan 001 (`jest-expo` en `src/`, Jest TS en `api/`, PostgreSQL en Docker). Este plan aÃ±ade **Azurite** en Docker para el adaptador de Blob (SAS de cuenta en pruebas; delegado en Azure, tras la interfaz `AlmacenEvidencias`).

| Nivel | QuÃ© | Ejemplos (nombre del test) |
| --- | --- | --- |
| Dominio (`src/lib`) | Reglas puras, tabla de casos | `RF-405: una ausencia con plazo vencido ya no es justificable`; `RF-403: un lote de tres fechas crea tres justificaciones con la misma evidencia`; `RF-402: rechaza una causa fuera de la lista (viaje)`; `RNF-402: el plan de compresiÃ³n termina bajo 300 KB o falla en 5 intentos` |
| Contrato de repositorios (Postgres Docker) | `RepositorioJustificaciones`, `RepositorioEvidencias` | `RF-407: borrar una justificaciÃ³n falla por trigger`; `RF-403: reinsertar el mismo lote es idempotente`; `RF-406: canal coordinaciÃ³n exige registrada_por` |
| Contrato de almacÃ©n (Azurite) | `AlmacenEvidencias` | `RNF-403: la SAS de subida no permite sobrescribir`; `RNF-403: la SAS vencida es rechazada`; `RF-407: depurar borra el blob y conserva la justificaciÃ³n` |
| HTTP por Function | Handler v4 con dobles; 401/403/400/200 | `RF-408: un catequista recibe 403 al aprobar`; `RF-410: un catequista de otro grupo recibe 403 al ver estado y evidencia`; `RF-410: la familia no obtiene URL de evidencia`; `RF-408: supervisiÃ³n no puede revisar` |
| Cliente (`jest-expo`) | Pantallas y adaptadores con NetInfo, picker y manipulator simulados | `RNF-404: sin conexiÃ³n avisa y borra los temporales sin escribir en almacenamiento`; `RF-401: la pantalla de familia lista primero las ausencias justificables` |
| Extremo a extremo (API + Postgres + Azurite) | Reservar â†’ subir â†’ lote â†’ bandeja â†’ aprobar â†’ `faltaJustificada` | `RF-409: tras aprobar, la falta deja de contar`; `RNF-401: el flujo de la familia requiere a lo sumo 4 interacciones` (la meta de < 1 min se mide en campo con cronÃ³metro) |

**Casos lÃ­mite de la spec â†’ tests**

| Caso lÃ­mite | Test |
| --- | --- |
| Plazo vencido | `RF-405: ausencia vencida no aparece como justificable` |
| Foto ilegible | `RF-408: rechazada con motivo y plazo vigente vuelve a ofrecerse` |
| Certificado para tres domingos | `RF-403: una evidencia, tres justificaciones ligadas a sus fechas` |
| Dos hermanos el mismo domingo | `RF-403: una evidencia, una justificaciÃ³n por niÃ±o` |
| Ausencia corregida a presente | `RF-407: queda sin efecto y se conserva` |
| Dos apoderados, misma ausencia | `RF-408: ambas quedan registradas y la bandeja marca el duplicado` |
| Causa fuera de lista | `RF-402: la API rechaza causa no listada` |
| Padre que escribiÃ³ por WhatsApp | `RF-406: registrada por la coordinaciÃ³n en nombre de, con quiÃ©n y cuÃ¡ndo` |
| Sin seÃ±al al enviar | `RNF-404: aviso claro y la foto no queda guardada` |
| Enlace revocado con pendientes | `RF-408: las pendientes de un enlace revocado siguen en la bandeja` |

## 10. Matriz de cobertura

| Req. | Componentes | Tests |
| --- | --- | --- |
| RF-401 | `justificables.ts`; `GET /familia/ausencias-justificables`; `familia/index.tsx` | dominio, HTTP, cliente |
| RF-402 | `causas.ts`, `lote.ts`; `POST /evidencias/reservas`, `POST /justificaciones/lotes`; `justificar.tsx`, `enviada.tsx` | dominio, HTTP, e2e |
| RF-403 | `lote.ts`; `lotes`, `revisiones`; selector de ausencias; bandeja por lote | dominio, contrato, HTTP, e2e |
| RF-404 | `causas.ts`, `sesionesAnticipables`; `GET /familia/sesiones-anticipables`; `anticipar.tsx` | dominio, HTTP |
| RF-405 | `plazo.ts`; `justificacion_plazos`; `PUT /ciclos/{id}/plazo-justificacion`; `plazo.tsx` | dominio, HTTP |
| RF-406 | `lote.ts`, `permisos.ts`; columnas `canal`/`registrada_*`; `registrar.tsx` | dominio, contrato, HTTP |
| RF-407 | `estados.ts`; trigger sin borrado; `alCambiarAsistencia`; `depurarEvidencias`; resumen en perfil | dominio, contrato, almacÃ©n, e2e |
| RF-408 | `estados.ts`, `permisos.ts`; bandeja y revisiones; pantallas de coordinaciÃ³n | dominio, HTTP, e2e |
| RF-409 | `efectos.ts`; `ConsultaJustificaciones`; notificaciÃ³n a 006/007 | dominio, e2e (con 003) |
| RF-410 | `permisos.ts`; `justificaciones_estado` + pull; `GET /familia/justificaciones`; `.../evidencia` | dominio, HTTP, cliente |
| RNF-401 | Pantalla Ãºnica, preselecciÃ³n | cliente (interacciones), campo |
| RNF-402 | `compresion.ts`, `evidencia.ts`; `comprimir-foto.ts`; validaciÃ³n en reserva y lote | dominio, HTTP |
| RNF-403 | SAS delegado `c`/`r` 5 min; contenedor privado; auditorÃ­a de lectura | almacÃ©n, HTTP |
| RNF-404 | `enviar-justificacion.ts`; sin cola | cliente |
| RNF-405 | Bandeja y visor solo en lÃ­nea | cliente |

## 11. Dependencias, riesgos, costo y dudas

**Dependencias**

| De | Necesito | Para |
| --- | --- | --- |
| 001 | Contexto de sesiÃ³n (roles, delegaciÃ³n vigente, alcance familia), entrada por enlace, auditorÃ­a, motor de retenciÃ³n y retiro de consentimiento que llaman a `depurarEvidencias`, Bicep base (cuenta de Storage, CORS, CSP de Static Web Apps con `img-src` y `connect-src` del endpoint Blob), configuraciÃ³n de Jest | RF-401, RF-406, RF-407, RF-408, RF-410 |
| 002 | Catequizando, grupo vigente, apoderados del niÃ±o | RF-406, RF-410 |
| 003 | Puerto de lectura de ausencias por niÃ±o y ciclo, sesiones (tambiÃ©n futuras), invocaciÃ³n de `alCambiarAsistencia`, protocolo de pull y esquema WatermelonDB, cÃ³mputo de falta que consulta `faltaJustificada` | RF-401, RF-404, RF-407, RF-409, RF-410 |
| 005 | Sesiones de actividades obligatorias justificables | RF-401 |
| 006, 007 | Consumen `ConsultaJustificaciones` y la notificaciÃ³n de cambio | RF-409 |
| 008 | Ciclo abierto, rechazo de escrituras con ciclo cerrado (las pendientes se congelan) | RF-405, RF-408 |

**Riesgos**

| Riesgo | MitigaciÃ³n |
| --- | --- |
| La SAS no limita el tamaÃ±o del blob subido | VerificaciÃ³n de tamaÃ±o y firma JPEG antes de confirmar; borrado si no cumple; SAS de 5 min; lÃ­mite de reservas por cuenta; limpieza diaria |
| Temporales de cÃ¡mara o manipulator en el disco del celular | Borrado explÃ­cito en todos los caminos; test de cliente que lo verifica |
| Ausencias que llegan tarde por sincronizaciÃ³n (catequista sin seÃ±al una semana) acortan el plazo real | El plazo cuenta desde la fecha de la ausencia segÃºn RF-405; se documenta a la coordinaciÃ³n al fijar el plazo |
| Evidencia compartida por hermanos y retiro de consentimiento de uno | Supuesto A-07 |
| Nivel Consumo de APIM sin lÃ­mite por clave | Respaldo de lÃ­mite en la Function (Â§5) |

**Costo en Azure** (â‰ˆ 100 niÃ±os, estimado 500 justificaciones por ciclo, â‰ˆ 1 foto de 250 KB por lote): Blob â‰ˆ 150 MB por ciclo, â‰ˆ 300 MB con 2 aÃ±os de retenciÃ³n â†’ dentro de los 5 GB LRS gratis de 12 meses y luego < 0,01 USD/mes; transacciones y egreso despreciables. Functions y APIM Consumo: miles de llamadas al mes frente a 1 millÃ³n gratuito. PostgreSQL: unas miles de filas en el B1ms de 001. **Costo incremental â‰ˆ 0** (R23).

**Dudas `[NECESITA ACLARACIÃ“N]` y supuestos provisionales**

| ID | Duda | Supuesto provisional (reversible) |
| --- | --- | --- |
| A-01 | Â¿CÃ³mo se entera el apoderado de la revisiÃ³n? | Sin notificaciones: ve el estado al abrir su enlace. Reversible aÃ±adiendo notificaciÃ³n sin costo por mensaje en una spec futura. |
| A-02 | Â¿"Familiar directo" incluye abuelos? | El sistema no valida el parentesco; la causa se muestra como "Enfermedad o fallecimiento de un familiar directo" y la coordinaciÃ³n juzga al revisar. Solo cambia un texto. |
| A-03 | AnticipaciÃ³n del evento escolar; Â¿cita mÃ©dica anticipada? | Sin antelaciÃ³n mÃ­nima, cualquier sesiÃ³n futura del ciclo abierto; solo `evento_escolar` admite anticipada (`permiteAnticipada`, una constante). |
| A-04 | Â¿La coordinaciÃ³n registra en nombre fuera de plazo? | No: se aplica el mismo plazo (RF-405). Reversible con una bandera en `permisos.ts`. |
| A-05 | Â¿Revertir una aprobada falsa? | No en el MVP: aprobar y rechazar son definitivos; solo "sin efecto" por correcciÃ³n. Reversible aÃ±adiendo la transiciÃ³n y su evento. |
| A-06 | Â¿Capturas o documentos? Â¿MÃ¡ximo de imÃ¡genes? | Se aceptan imÃ¡genes de cÃ¡mara o galerÃ­a (incluidas capturas), convertidas a JPEG; sin PDF; mÃ¡ximo 3 por evidencia (`check` 1..3 y constante). |
| A-07 | (Derivada de RF-106 y RF-403) Evidencia compartida por hermanos cuando un apoderado retira el consentimiento de uno | Se elimina la evidencia completa (prima la privacidad); las justificaciones del hermano quedan "sin evidencia", como el caso lÃ­mite de 001. |
| A-08 | El C4 ("almacena justificante temporal", compresiÃ³n en backend) y el ADR 002 ("diferir fotos") contradicen RNF-404 y D-403; ademÃ¡s 001 sustituye el servicio de autenticaciÃ³n externo | Este plan sigue la spec; se pide un ADR "Evidencias solo en lÃ­nea" y actualizar el C4. No bloquea el desarrollo. |
| A-09 | Principio 1 exige justificar dependencias nuevas en la spec | Antes de la fase 3, la spec 004 recibe una nota de dependencias (Â§2, fila 1) aprobada por el equipo. |
| A-10 | NumeraciÃ³n de migraciones con 8 planes en paralelo | Se usa la secuencia global de plan 001; si 001 no la fija, se reserva el bloque 04xx. |
| A-11 | Plazo por defecto si la coordinaciÃ³n no lo definiÃ³ | 7 dÃ­as hasta que lo defina; el valor queda visible en `plazo.tsx`. |
| A-12 | Zona horaria del vencimiento | `America/Lima`, fin del dÃ­a calendario. |
| A-13 | Falta con justificaciÃ³n solo de misa o solo de catequesis | Basta una aprobada de esa fecha para que la falta deje de contar (texto literal de RF-311); la interfaz agrupa misa y catequesis de un mismo domingo en una fila para que normalmente se justifiquen juntas. |
| A-14 | QuÃ© ve la familia de justificaciones enviadas por el otro apoderado | Ve el estado y el motivo de todas las de sus hijos, con la etiqueta "otro apoderado", sin su nombre ni la evidencia. |

## 12. Orden de implementaciÃ³n

| Fase | Contenido | Termina cuando |
| --- | --- | --- |
| 0 | Prerrequisitos: fases de 001 (infra, sesiÃ³n, enlace), 002 (niÃ±os, apoderados) y 003 (sesiones, ausencias, sync); resolver A-08 y A-09 | Puertos de 001/002/003 disponibles |
| 1 | Dominio puro `src/lib/justificaciones/` y retiro del tipo antiguo de `modelo.ts` | Tests de dominio en verde |
| 2 | Migraciones Â§3.1 y repositorios Postgres | Tests de contrato en verde |
| 3 | `infra/modulos/evidencias.bicep`, adaptador `AlmacenEvidencias`, Azurite | Tests de almacÃ©n en verde |
| 4 | Functions de familia: justificables, anticipables, reservas, lotes, mis justificaciones | Tests HTTP en verde |
| 5 | Cliente familia en web: picker, compresiÃ³n, envÃ­o solo en lÃ­nea, confirmaciÃ³n | Tests de cliente; prueba manual en celular sin la app |
| 6 | CoordinaciÃ³n: plazo, bandeja, revisiÃ³n, visor de evidencia, registro en nombre de | Tests HTTP y de cliente en verde |
| 7 | IntegraciÃ³n: `alCambiarAsistencia` (003), pull de `justificaciones_estado`, `ConsultaJustificaciones` (003/006/007), `depurarEvidencias` (001), temporizador de huÃ©rfanas | e2e en verde |
| 8 | ValidaciÃ³n de criterios de finalizaciÃ³n y mediciÃ³n de RNF-401 en campo | Todos los criterios de la spec verificados |


