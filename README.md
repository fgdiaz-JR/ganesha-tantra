# Ganesha Tantra

Ganesha Tantra es una aplicación web para intercambiar habilidades, ofrecer servicios, conversar sobre solicitudes de trueque y aprender mediante cursos de la comunidad. La interfaz está en español y se adapta a escritorio, tableta y celular.

## Tecnologías

- Next.js 16 con App Router y React 19.
- TypeScript.
- Supabase Auth, PostgreSQL y Storage.
- API HTTP propia bajo `/api/v1`, consumida por las páginas del frontend.
- Tailwind CSS 4.

## Requisitos

- Node.js compatible con Next.js 16.
- npm.
- Un proyecto de Supabase con Auth, base de datos y Storage habilitados.

## Configuración local

1. Instala las dependencias:

   ```bash
   npm install
   ```

2. Crea `.env.local` en la raíz del proyecto con estas variables:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://<proyecto>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<clave-publica-anon>
   ```

   La clave `anon` está diseñada para uso público con políticas RLS activas. No configures una clave `service_role` en el frontend ni en estas variables públicas.

3. Aplica en orden los archivos SQL de `supabase/migrations/` a la base de datos del proyecto. En Supabase, se pueden ejecutar desde el SQL Editor o mediante la CLI conectada al proyecto. Las migraciones crean las tablas, políticas de acceso, funciones, buckets y campos que necesita la aplicación.

4. Inicia el servidor de desarrollo:

   ```bash
   npm run dev
   ```

   Abre `http://localhost:3000`.

## Comandos

```bash
npm run dev       # Desarrollo local
npm run lint      # Revisión estática con ESLint
npm run build     # Compilación de producción
npm run start     # Servidor de producción después de compilar
```

## Arquitectura

Las páginas y componentes viven en `app/` y `components/`. Las acciones de negocio y el acceso a la base de datos se ejecutan en Route Handlers del servidor bajo `app/api/v1/`. El cliente HTTP común está en `lib/api/client.ts`; la validación de sesión, roles, entradas y respuestas está en `lib/api/server.ts`.

El navegador no consulta directamente tablas para realizar operaciones de la aplicación. Las rutas API usan una sesión de Supabase asociada a las cookies del usuario y las políticas RLS de la base de datos. Cada ruta valida la sesión, el rol requerido y los datos de entrada. La excepción necesaria para archivos grandes de cursos es una carga directa a Supabase Storage usando un token de subida firmado de corta duración que entrega el servidor; la ruta API autoriza la operación y registra el archivo asociado a la lección.

### Rutas de la API

| Ruta | Métodos | Uso |
| --- | --- | --- |
| `/api/v1/auth` | GET, POST, DELETE | Consultar sesión, iniciar sesión, registrarse y cerrar sesión. |
| `/api/v1/profile` | GET, PUT | Consultar y actualizar perfil, habilidades y avatar. |
| `/api/v1/services` | GET, POST | Explorar servicios o administrar los propios con sus imágenes. |
| `/api/v1/requests` | GET, POST, PATCH | Crear, consultar y actualizar solicitudes de trueque y conversaciones. |
| `/api/v1/messages` | GET, POST, DELETE | Consultar, enviar y eliminar mensajes y archivos adjuntos. |
| `/api/v1/ratings` | POST | Registrar una valoración de un trueque completado. |
| `/api/v1/courses` | GET, POST | Consultar cursos, crear cursos e inscribirse. |
| `/api/v1/courses/[id]` | GET, PATCH | Consultar el contenido permitido, editar, publicar o archivar cursos. |
| `/api/v1/courses/[id]/progress` | PATCH | Guardar avance de una persona inscrita. |
| `/api/v1/course-materials` | POST, PATCH | Autorizar una carga firmada y registrar video, subtítulos WebVTT o guía PDF. |
| `/api/v1/moderation` | GET, POST | Consultar reportes y ejecutar acciones de moderación auditadas. |
| `/api/v1/super` | GET, POST | Administrar roles, solicitudes de moderación y suspensiones. |

Las respuestas correctas usan `{ "data": ... }`. Los errores usan `{ "error": { "code": "...", "message": "..." } }` y un estado HTTP acorde con el resultado.

## Roles y privacidad

- **Ciudadano:** administra su perfil y servicios, explora ofertas, tramita solicitudes, conversa, valora trueques y se inscribe a cursos.
- **Moderador:** además gestiona cursos y reportes de la comunidad.
- **Super:** además administra roles, solicitudes de moderación y suspensiones.

Los permisos deben permanecer configurados en la API y en las políticas RLS. Ocultar controles en la interfaz no reemplaza la autorización del servidor. Las rutas de administración vuelven a validar el rol en cada solicitud.

## Accesibilidad y experiencia orientada a TDAH

La experiencia busca reducir distracciones y presentar acciones con nombres explícitos, formularios cortos, mensajes de estado y pasos previsibles. La preferencia visual de tema claro u oscuro se conserva en el navegador. No se reproduce contenido multimedia automáticamente; los cursos se reproducen bajo demanda y exigen subtítulos WebVTT para publicar videos.

La interfaz incorpora navegación por teclado, indicador visible de foco, enlace para saltar al contenido, menú de navegación móvil, diálogos con foco contenido y devuelto al cerrarse, controles con áreas táctiles amplias, pestañas con semántica accesible, contraste reforzado y respeto por la preferencia del sistema de reducir movimiento. Estas medidas son apoyos de diseño y no sustituyen una evaluación con personas usuarias con TDAH ni una auditoría completa de accesibilidad.

## Cursos y archivos

Los cursos se crean como borradores. Para publicar uno debe tener por lo menos una lección; cada lección con video debe tener un archivo WebVTT de subtítulos. Se admiten videos MP4, WebM o QuickTime de hasta 200 MB, subtítulos VTT de hasta 2 MB y guías PDF de hasta 10 MB. Los límites también se validan en el servidor.

Al agregar una migración, ejecútala antes de desplegar la versión de la aplicación que depende de ella. La migración `0010_course_captions.sql` agrega los campos de ruta y nombre de subtítulos a las lecciones.

## Despliegue en Render y Vercel

La interfaz pública se publica en Vercel desde la rama `main` de GitHub. El mismo repositorio contiene los Route Handlers de la API; Render ejecuta la aplicación Next.js como servicio Node y Vercel reenvía las llamadas `/api/v1/*` a ese servicio mediante el rewrite de `next.config.ts`. Esto mantiene las llamadas del navegador bajo el dominio de Vercel y deja el servidor de la API ejecutándose en Render. El proceso de Render también incluye las páginas compiladas de Next.js, pero la URL pública de la interfaz debe ser la de Vercel.

### Render

1. Conecta el repositorio de GitHub con Render y crea un Blueprint usando `render.yaml` en la raíz del repositorio.
2. Al crear el servicio, proporciona `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` del proyecto de Supabase. No añadas una clave `service_role`.
3. Espera a que el servicio `ganesha-tantra-api` termine el primer despliegue. Su endpoint de salud es `/api/v1/auth`.
4. Copia el dominio público del servicio, por ejemplo `https://ganesha-tantra-api.onrender.com`.

El Blueprint usa el plan gratuito de Render. Ese plan puede suspender temporalmente el servicio inactivo y causar una demora en la primera llamada después de un periodo sin actividad. Para producción con respuesta constante, selecciona un plan que no entre en suspensión desde Render.

### Vercel y GitHub

1. Importa en Vercel el repositorio `fgdiaz-JR/ganesha-tantra` y deja `main` como rama de producción. Al estar conectados, los nuevos commits pueden iniciar despliegues de producción y las ramas/PR pueden generar previews.
2. En las variables de entorno del proyecto Vercel, configura `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` y `RENDER_API_URL`. Asigna a `RENDER_API_URL` el dominio público de Render, sin una ruta final; por ejemplo, `https://ganesha-tantra-api.onrender.com`.
3. Aplica las migraciones pendientes de Supabase, incluido `0010_course_captions.sql`, antes de publicar la aplicación que las necesita.
4. Vuelve a desplegar Vercel después de añadir `RENDER_API_URL`; el rewrite se incorpora durante la compilación.

`RENDER_API_URL` solo se usa en la configuración de servidor de Next.js; no se expone al código cliente. Si no está definida, el proyecto sigue funcionando de forma local y las rutas API de Next.js responden desde el mismo despliegue. Para la separación prevista, la variable debe estar configurada en el entorno de producción de Vercel.

Las imágenes remotas de Storage deben servirse desde el mismo host de Supabase configurado en cada despliegue. GitHub es el origen del código: los despliegues automáticos dependen de que Render y Vercel tengan instalado y autorizado su conector con el repositorio.

## Estructura principal

```text
app/                    Páginas y Route Handlers de la API
components/             Componentes compartidos y accesibles
lib/api/                Cliente HTTP y utilidades de autorización/validación
lib/supabase/           Clientes de Supabase para servidor y cargas firmadas
supabase/migrations/    Esquema, políticas y funciones de base de datos
```
