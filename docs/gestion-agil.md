# Gestión ágil del producto

Este backlog inicial convierte las capacidades presentes en historias comprobables. No se incluyen fechas de sprint, estimaciones ni responsables inventados; el equipo debe acordarlos y registrar resultados en su herramienta de trabajo.

## Historias priorizadas

| Prioridad | ID | Historia | Criterios de aceptación | Estado en código |
| --- | --- | --- | --- | --- |
| P0 | HU-01 | Como ciudadano, quiero registrarme e iniciar sesión para usar mi cuenta. | Email validado; contraseña mínima de 8 en registro; respuesta ante cuenta duplicada; cookie de sesión. | Implementada; faltan pruebas V&V. |
| P0 | HU-02 | Como ciudadano, quiero administrar perfil y habilidades para ofrecer mis capacidades. | Longitudes validadas, máximo 10 habilidades, avatar tipo y tamaño restringidos. | Implementada; faltan pruebas V&V. |
| P0 | HU-03 | Como ciudadano, quiero explorar ofertas y proponer un trueque. | Solo servicios activos; no solicitar propio; evitar duplicados; mostrar resultado. | Implementada; falta probar estados concurrentes. |
| P0 | HU-04 | Como participante, quiero aceptar una solicitud y conversar en privado. | Transiciones por participante; adjuntos privados hasta 3 × 5 MB; URL firmada. | Implementada; falta caso negativo con tercero. |
| P1 | HU-05 | Como participante, quiero valorar un trueque terminado. | Solo participantes y solicitud completada; 1–5 estrellas; una valoración por autor. | Implementada; faltan pruebas. |
| P1 | HU-06 | Como Moderador, quiero crear y publicar cursos accesibles. | Lecciones requeridas; tipos/tamaño validados; VTT en cada lección con video. | Implementada; falta validar Storage/publicación real. |
| P1 | HU-07 | Como estudiante, quiero inscribirme y guardar mi progreso. | Inscripción única; contenido sujeto a publicación e inscripción. | Implementada; faltan pruebas. |
| P1 | HU-08 | Como Moderador, quiero revisar reportes y aplicar acciones auditadas. | Acceso por rol; motivo para pausa/suspensión; auditoría. | Implementada; falta caso negativo por rol. |
| P1 | HU-09 | Como Super, quiero administrar roles, solicitudes y suspensiones. | Acceso Super; solicitudes vencidas no se aprueban; cambios auditados. | Implementada; faltan pruebas. |
| P0 | HU-10 | Como equipo, quiero desplegar UI y API independientemente. | Repos separados, despliegues independientes, contrato REST compatible y verificación extremo a extremo. | Separación desplegada; registrar pruebas por release. |

## Definición de terminado sugerida

- Criterios de aceptación cubiertos por casos positivos y negativos.
- Permisos validados en backend y RLS para cada dato sensible.
- npm run lint y npm run build pasan en el repositorio afectado.
- Migración reproducible y aplicada al ambiente correspondiente, si aplica.
- Contrato API, README y matriz de integración actualizados.
- Evidencia adjunta al commit/PR; riesgos o límites registrados.

## Seguimiento de sprint

Antes de cada sprint, agrega responsable, estimación acordada, sprint, estado y bloqueos por historia. Al cierre, actualiza el estado con el SHA de referencia y enlaza pruebas ejecutadas; no marques como completado algo solo porque existe una pantalla.
