# Ganesha Tantra

Plataforma web en español para compartir habilidades, publicar servicios de trueque, coordinar solicitudes y conversaciones, y aprender mediante cursos comunitarios.

## Entornos publicados

- **Aplicación web:** <https://ganesha-tantra.vercel.app>
- **API REST:** <https://ganesha-tantra-api.onrender.com>
- **Repositorio:** <https://github.com/fgdiaz-JR/ganesha-tantra>
- **Repositorio del backend:** <https://github.com/fgdiaz-JR/ganesha-tantra-api>

La API y la interfaz se desarrollan y despliegan desde repositorios independientes. `GET /api/v1/auth` funciona como comprobación básica de disponibilidad de la API.

## Funcionalidad

- Registro, inicio y cierre de sesión con Supabase Auth.
- Perfil, habilidades y avatar.
- Catálogo y administración de servicios.
- Solicitudes de trueque, conversaciones y mensajes con adjuntos.
- Valoraciones posteriores a un trueque completado.
- Cursos, lecciones, inscripción, progreso y materiales privados con subtítulos WebVTT.
- Moderación de reportes y administración de roles.

## Tecnologías

- Next.js 16 App Router y React 19 con TypeScript.
- Cliente HTTP en `lib/api/client.ts`; los Route Handlers REST viven en el repositorio independiente del backend.
- Supabase Auth, PostgreSQL, Row Level Security (RLS) y Storage.
- Zod para validar entradas de la API.
- Tailwind CSS 4.
- Render para el servicio API y Vercel para el frontend.

## Ejecutar en desarrollo

Requisitos: Node.js compatible con Next.js 16, npm y un proyecto Supabase.

```bash
npm ci
```

Crea `.env.local` en la raíz:

```env
NEXT_PUBLIC_SUPABASE_URL=https://<proyecto>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<clave-publica-anon>
RENDER_API_URL=http://localhost:3001
```

La clave anon es pública y debe quedar protegida por las políticas RLS. No pongas una clave `service_role` en el navegador ni en variables `NEXT_PUBLIC_*`.

Inicia también el backend desde su repositorio en el puerto `3001` con sus propias variables Supabase:

```bash
npm run dev -- --port 3001
```

Aplica, en orden, las migraciones SQL de `supabase/migrations/` a Supabase y ejecuta el frontend:

```bash
npm run dev
```

Abre <http://localhost:3000>.

## Comandos

```bash
npm run dev       # servidor local
npm run lint      # ESLint
npm run build     # compilación de producción y comprobación TypeScript
npm run start     # iniciar la compilación local
```

El proyecto no incluye actualmente comandos `test` ni una suite automatizada. Consulta [Plan de pruebas y verificación](docs/plan-pruebas.md) antes de presentar resultados de validación.

## Arquitectura y documentación

- [Arquitectura y componentes](docs/arquitectura.md)
- [Contrato de la API REST](docs/api-rest.md)
- [Modelo de datos y seguridad](docs/datos-seguridad.md)
- [Despliegue y operación](docs/despliegue.md)
- [Plan de pruebas y evidencias V&V](docs/plan-pruebas.md)
- [Historias y backlog](docs/gestion-agil.md)
- [Decisiones y patrones de diseño](docs/decisiones-tecnicas.md)
- [Matriz de integración y evidencias](docs/integraciones.md)
- [Guía de evaluación del proyecto 2026B](docs/rubrica-2026B.md)

## Estado y alcance arquitectónico

La interfaz llama a `/api/v1/*` bajo su mismo dominio. En producción, la configuración de Next.js en Vercel reescribe esas rutas hacia el backend independiente en Render mediante `RENDER_API_URL`. El repositorio API contiene solo Route Handlers y adaptadores de servidor; el repositorio frontend no contiene endpoints REST. Supabase proporciona identidad, persistencia y almacenamiento.

Los servicios y repositorios sí están separados. La API todavía usa Next.js Route Handlers como servidor HTTP y Supabase como persistencia; no es una arquitectura hexagonal estricta ni un conjunto de microservicios de dominio independientes.

## Migraciones

Aplica las migraciones en orden numérico antes de desplegar una versión que dependa de ellas. Las migraciones actuales cubren perfiles, servicios, solicitudes, mensajes, roles administrativos, cursos y materiales. Las migraciones ya aplicadas en un entorno no se vuelven a ejecutar manualmente sin revisar primero el estado de la base de datos.

## Licencia y contribuciones

No se declara una licencia de código abierto en este repositorio. Antes de reutilizar o redistribuir el proyecto, confirma la licencia con sus responsables. Para contribuir, abre una rama, documenta el cambio y adjunta resultados verificables de lint, build y pruebas relevantes.
