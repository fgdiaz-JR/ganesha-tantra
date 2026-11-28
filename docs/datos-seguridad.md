# Datos, identidad y seguridad

## Modelo relacional

```mermaid
erDiagram
  PROFILES ||--o{ SKILLS : ofrece
  PROFILES ||--o{ SERVICES : publica
  SKILLS ||--o{ SERVICES : clasifica
  SERVICES ||--o{ SERVICE_IMAGES : contiene
  PROFILES ||--o{ REQUESTS : envia
  PROFILES ||--o{ REQUESTS : recibe
  SERVICES ||--o{ REQUESTS : origina
  REQUESTS ||--o| CONVERSATIONS : habilita
  CONVERSATIONS ||--o{ MESSAGES : contiene
  MESSAGES ||--o{ MESSAGE_ATTACHMENTS : adjunta
  REQUESTS ||--o{ RATINGS : recibe
  PROFILES ||--o{ REPORTS : reporta
  PROFILES ||--o{ AUDIT_LOGS : modera
  PROFILES ||--o{ ADMIN_REQUESTS : solicita
  PROFILES ||--o{ COURSES : crea
  COURSES ||--o{ COURSE_LESSONS : contiene
  COURSES ||--o{ COURSE_ENROLLMENTS : admite
  COURSE_ENROLLMENTS ||--o| COURSE_PROGRESS : registra
```

Las tablas se crean en `supabase/migrations/0001`–`0010`. Las relaciones claves son UUID con restricciones FK, unicidad de solicitud/inscripción/calificación y validaciones CHECK de dominios y longitudes. Un trigger limita a cinco servicios activos por persona.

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
