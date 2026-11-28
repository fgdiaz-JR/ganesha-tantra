# Plan de pruebas y verificación (V&V)

## Casos de aceptación propuestos

| ID | Flujo | Caso positivo | Caso negativo / seguridad | Evidencia a guardar |
| --- | --- | --- | --- | --- |
| V01 | Auth | Usuario inicia sesión y consulta sesión actual. | Credenciales erróneas → 401; sesión ausente en recurso privado → 401. | Captura/Postman sin credenciales reales, status y cuerpo saneado. |
| V02 | Perfil | Actualiza perfil y habilidades; avatar permitido. | Avatar con MIME/tamaño inválido → 422; modificar perfil ajeno no permitido por RLS. | Request/response y fila propia verificada. |
| V03 | Servicios | Crea servicio y lo ve en explorar. | Habilidad ajena, imagen inválida o sexto servicio activo rechazado. | Respuestas de API y estado en DB. |
| V04 | Solicitudes | Crea solicitud, receptor acepta y se crea conversación. | Servicio propio, duplicado y transición hecha por participante incorrecto rechazados. | Secuencia de estados e IDs saneados. |
| V05 | Mensajes | Participantes intercambian mensaje y descargan adjunto permitido. | Usuario tercero no ve conversación; archivo/tamaño inválido falla. | Status y prueba negativa con tercera cuenta. |
| V06 | Cursos | Moderador crea curso, usuario se inscribe y actualiza avance. | Ciudadano no crea/publica; material incompatible o sin subtítulos impide publicar. | Rol usado, respuestas y registro de Storage. |
| V07 | Moderación | Moderador resuelve reporte y queda auditado. | Ciudadano obtiene 403; acción sin motivo o reporte ya revisado falla. | Reporte y audit log con IDs anonimizados. |
| V08 | Super | Super asigna rol y revisa solicitud. | Moderador/citizen recibe 403; no se permite auto-suspensión. | Respuesta, perfil y registro de auditoría. |
| V09 | Despliegue | Frontend llama API mediante rewrite Vercel → Render. | API suspendida o RENDER_API_URL inválida genera error detectable. | Logs de ambos proveedores y fecha. |
| V10 | Regresión | Lint y build de ambos repos pasan. | Error de tipos/lint debe bloquear publicación según pipeline acordado. | Log de CI/build enlazado al commit. |

## Ejecución manual

Se usan cuentas de prueba separadas para Ciudadano, Moderador y Super. Para cada caso:

1. Registra commit SHA, ambiente y fecha.
2. Ejecuta el paso positivo y verifica status/body.
3. Ejecuta al menos un caso negativo de permisos o validación.
4. Guarda captura o export de Postman saneado de cookies, JWT, email y datos sensibles.
5. Registra defecto, severidad, responsable y re-ejecución tras corregir.

