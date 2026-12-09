# Propuesta (borrador) — OCR de foto de justificacion (Spec 004)

Estado: **PROPUESTA NO APROBADA**. No implementar codigo hasta que Bruno/equipo apruebe este delta y se actualice la spec/plan.

## Contexto
- Spec actual: `specs/004-justificaciones/spec.md` marca fuera de alcance "Lectura automatica (OCR) del comprobante: posterior al MVP" y el plan lo repite.
- Desbloqueo indicado por lider (Bruno) para redactar delta; esta rama solo documenta la propuesta.

## Objetivo
Ayudar al apoderado/coordinacion a prellenar campos de la justificacion desde la foto del comprobante, sin reemplazar la revision humana ni la evidencia original.

## Delta propuesto de spec (RF/RNF)

### RF-411 OCR asistido (propuesta)
- Cuando el apoderado o la coordinacion adjunta una foto, el sistema PODRA ofrecer "Leer datos del comprobante".
- El OCR SOLO propone valores (fecha, tipo de documento/sesion sugerida, nombre detectado, texto breve). No crea, no envia y no aprueba justificaciones automaticamente.
- El usuario debe confirmar/editar cada campo antes de enviar; los campos obligatorios de RF-402 siguen siendo obligatorios.
- Si el OCR falla, es ilegible o no hay conexion/servicio, el flujo manual de RF-402 continua sin bloqueo.
- El texto extraido no se muestra como verdad; se etiqueta "Detectado de la foto, revisa antes de enviar".

### RNF-406 OCR seguro y minimo (propuesta)
- La foto sigue sujeta a RNF-402/403/404: <300 KB, sin copia local persistente, evidencia solo por SAS autorizado.
- El OCR no debe exponer datos de menores en logs, prompts de terceros ni telemetria.
- Solo se procesa el minimo necesario: imagen del comprobante ya seleccionada; no se extraen ni guardan datos de salud mas alla de lo visible en la evidencia que ya autoriza el flujo.
- Retencion: texto OCR se descarta tras confirmar/cancelar el formulario; si se persiste para auditoria, solo metadatos tecnicos (exito/fallo, proveedor, duracion) sin contenido extraido ni imagen.
- Proveedor/dependencia nueva requiere aprobacion explicita en spec (principio 1), costo 0/precio controlado, y evaluacion de privacidad.

## UX propuesta
1. Usuario adjunta foto (flujo actual).
2. Boton secundario: "Leer datos de la foto (opcional)".
3. Estado: "Leyendo..." / "No se pudo leer. Puedes completar manualmente."
4. Resultado editable en campos existentes; nunca autocompletar causa sensible sin confirmacion explicita.
5. CTA principal sigue siendo "Enviar".

## Criterios de aceptacion / tests propuestos (no ejecutados)
- RF-411: dada foto legible, muestra sugerencias editables y no envia sin confirmacion.
- RF-411: OCR fallido/no disponible no bloquea envio manual.
- RF-411: salida OCR no crea justificacion ni cambia estado de revision.
- RNF-406: no se registra texto OCR ni imagen en logs.
- RNF-406: texto OCR temporal se limpia al salir/enviar/cancelar.
- RNF-406: sin conexion/servicio, muestra aviso claro y conserva flujo manual.
- Regresion: RF-402/RF-403/RNF-404 siguen pasando.

## Dependencia/proveedor (decision pendiente)
| Opcion | Uso | Riesgo/costo | Nota |
|---|---|---|---|
| Azure AI Vision Read / Document Intelligence (preferida si ya hay Azure aprobado) | OCR imagen/documento | Costo por pagina/imagen; evaluar datos en transito y region | Requiere contrato de datos y no enviar PII a logs |
| Tesseract on-device (alternativa) | OCR local | Calidad variable en fotos reales; peso binario/licencia | Mejor privacidad, peor precision |
| API externa no Azure | OCR | No alineada a stack minimo | Descartar salvo aprobacion |

Recomendacion: diferir implementacion hasta aprobar proveedor Azure con DPA/region y agregar dependencia en spec/plan + pruebas.

## Privacidad y tratamiento de menores
- La foto puede contener datos sensibles de menores/familia: tratar como evidencia restringida (RNF-101/RNF-403).
- No usar imagen/texto OCR para entrenamiento ni analitica de contenido.
- Control de acceso igual que evidencia: solo roles autorizados; familia solo su flujo.
- Mostrar aviso: "La lectura automatica puede contener errores."

## Trabajo para implementar (cuando se apruebe)
1. Actualizar `specs/004-justificaciones/spec.md` y `plan.md` (quitar fuera de alcance, agregar RF-411/RNF-406).
2. Definir contrato API/cliente y proveedor.
3. Agregar tests con IDs RF-411/RNF-406.
4. Implementar UI opcional + adaptador OCR + manejo de errores.
5. Evidencia manual en dispositivo real (sin dejar foto/texto en almacenamiento local).
