# Datos, identidad y seguridad

## Modelo relacional

```mermaid
erDiagram
  PERFILES ||--o{ HABILIDADES : ofrece
  PERFILES ||--o{ SERVICIOS : publica
  HABILIDADES ||--o{ SERVICIOS : clasifica
  SERVICIOS ||--o{ IMAGENES_SERVICIO : contiene
  PERFILES ||--o{ SOLICITUDES : envía
  PERFILES ||--o{ SOLICITUDES : recibe
  SERVICIOS ||--o{ SOLICITUDES : origina
  SOLICITUDES ||--o| CONVERSACIONES : habilita
  CONVERSACIONES ||--o{ MENSAJES : contiene
  MENSAJES ||--o{ ARCHIVOS_MENSAJE : adjunta
  SOLICITUDES ||--o{ VALORACIONES : recibe
  PERFILES ||--o{ REPORTES : crea
  PERFILES ||--o{ REGISTROS_AUDITORIA : modera
  PERFILES ||--o{ SOLICITUDES_MODERADOR : presenta
  PERFILES ||--o{ CURSOS : crea
  CURSOS ||--o{ LECCIONES : contiene
  CURSOS ||--o{ INSCRIPCIONES : admite
  INSCRIPCIONES ||--o| PROGRESO_CURSO : registra
```

Los nombres del diagrama están traducidos para facilitar su lectura. Corresponden, respectivamente, a `profiles`, `skills`, `services`, `service_images`, `requests`, `conversations`, `messages`, `message_attachments`, `ratings`, `reports`, `audit_logs`, `admin_requests`, `courses`, `course_lessons`, `course_enrollments` y `course_progress`. Las tablas se crean en `supabase/migrations/0001`–`0010`. Las relaciones clave usan UUID con restricciones FK, unicidad de solicitud/inscripción/valoración y validaciones CHECK de dominios y longitudes. Un trigger limita a cinco servicios activos por persona.

## Tablas principales

| Área | Tablas |
| --- | --- |
| Identidad y oferta | `profiles`, `skills`, `services`, `service_images`, vista `public_profiles`. |
| Intercambio y mensajería | `requests`, `conversations`, `messages`, `message_attachments`, `ratings`. |
| Moderación | `reports`, `audit_logs`, `admin_requests`. |
| Formación | `courses`, `course_lessons`, `course_enrollments`, `course_progress`. |

## Autenticación y autorización

- Supabase Auth es la identidad central; la sesión se mantiene en cookies SSR.
- El backend llama a `auth.getUser()` en servidor y obtiene `role`/`is_suspended` desde `profiles`.
- Roles de aplicación: `ciudadano`, `moderador`, `super`.
- Las rutas de administración requieren rol en el backend; el proxy del frontend añade redirecciones de navegación, pero no sustituye autorización de API.
- La sesión de usuario viaja a Supabase; no se usa `service_role` en el backend de este proyecto.
- RLS está activado sobre las tablas de negocio y hay políticas por propietario, participantes, rol y estado.

## Storage

| Bucket | Público | Uso y control |
| --- | --- | --- |
| `avatars` | Sí | Avatares; upload/delete de propietario. |
| `service-images` | Sí | Imágenes de ofertas; escritura del propietario autorizada. |
| `private-documents` | No | Documentos privados por participantes. |
| `message-attachments` | No | Lectura/escritura/eliminación por participantes de la conversación; URL firmada para descarga. |
| `course-materials` | No | Materiales para cursos publicados y moderadores; carga temporal firmada. |

## Variables de entorno

Frontend y backend necesitan `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`. El frontend en Vercel requiere además `RENDER_API_URL`, que solo usa configuración server-side para el rewrite. `.env*` se ignora; `.env.example` documenta nombres sin valores reales.

## Amenazas y controles observables

| Riesgo | Control existente |
| --- | --- |
| Acceso a datos ajenos | RLS y consultas por propietario/participantes; la API valida usuario y rol. |
| Escalada de rol | Funciones/políticas de Super y validación de rol en endpoints administrativos. |
| Adjuntos expuestos | Buckets privados y URLs firmadas de corta duración para mensajes. |
| Archivo no permitido | Validación MIME/tamaño en servidor antes de firmar cargas. |
| Mutaciones repetidas | Restricciones únicas en solicitudes, inscripciones y valoraciones; los endpoints traducen duplicados a `409`. |
| Secreto comprometido | Solo clave anon pública; no guardar claves privadas en Git. |

Las políticas RLS son parte del contrato de seguridad y deben revisarse al modificar tablas o migraciones. Antes de producción, comprobar con pruebas negativas que un usuario suspendido o sin perfil no pueda acceder o mutar recursos. No se debe inferir seguridad completa solo por ocultar enlaces en UI.
