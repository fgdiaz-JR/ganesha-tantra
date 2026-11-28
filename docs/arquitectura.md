# Arquitectura

## Vista de despliegue

```mermaid
flowchart LR
  U[Navegador] -->|HTML y recursos| V[Vercel · interfaz web]
  U -->|/api/v1/* con cookies| V
  V -->|Reescritura HTTPS /api/v1/*| R[Render · API REST]
  R -->|Autenticación, PostgreSQL y almacenamiento| S[Supabase]
  V -->|SDK de JavaScript · carga con URL firmada| S
  G1[GitHub · ganesha-tantra] -->|Rama principal main| V
  G2[GitHub · ganesha-tantra-api] -->|Rama principal main| R
```

Frontend y backend son ahora repositorios y servicios de despliegue independientes. El navegador conserva un origen para las peticiones REST: Vercel reescribe `/api/v1/*` a `RENDER_API_URL`, de modo que la cookie de Supabase se reenvía al backend sin exponer el dominio de Render al código UI. La API valida la sesión de nuevo en el servidor.

## Repositorios y responsabilidades

| Repositorio | Responsabilidad | Despliegue |
| --- | --- | --- |
| `fgdiaz-JR/ganesha-tantra` | Páginas, componentes, cliente HTTP, proxy de navegación, estilos y migraciones SQL. | Vercel. |
| `fgdiaz-JR/ganesha-tantra-api` | Route Handlers `/api/v1`, validación, autorización HTTP y acceso server-side a Supabase. | Render. |

Los dos repositorios evolucionan con contratos compatibles. Las migraciones de base de datos permanecen en el repositorio frontend como fuente versionada única del esquema; el backend documenta esa dependencia y consume las mismas tablas/políticas.

## Capas existentes

1. **Interfaz:** `app/`, `components/`; renderiza vistas y recoge acciones.
2. **Cliente HTTP:** `lib/api/client.ts`; envía solicitudes same-origin y convierte respuestas de error en `ApiClientError`.
3. **Adaptadores HTTP:** `app/api/v1/**/route.ts` en el repositorio API; parsean entrada, comprueban identidad/rol y coordinan operaciones.
4. **Servicios de infraestructura:** `lib/api/server.ts` y `lib/supabase/server.ts`; normalizan respuestas, validan contexto de acceso y conectan el SDK SSR de Supabase con cookies.
5. **Persistencia e identidad:** PostgreSQL, Supabase Auth y Storage; RLS comprueba permisos a nivel de fila y objeto.

La separación es funcional. No hay un módulo de dominio independiente de Next.js/Supabase ni puertos/adaptadores formales en todo el sistema; por tanto, no se presenta como arquitectura hexagonal completa.

## Flujos principales

### Petición autenticada

1. El usuario envía una acción desde una página.
2. `apiRequest` llama a `/api/v1/...` con credenciales same-origin.
3. Vercel reescribe a Render y conserva las cookies.
4. `getApiContext` valida el usuario con `auth.getUser()` y lee rol/estado del perfil.
5. La ruta valida la entrada y aplica autorización de caso de uso.
6. Supabase ejecuta consultas con la sesión del usuario y aplica RLS.
7. La ruta devuelve un DTO JSON y un estado HTTP.

### Material de curso grande

1. El moderador solicita a la API una autorización de subida con tipo y tamaño.
2. La API comprueba rol, lección, tipo/tamaño y emite un token temporal de Storage.
3. El navegador carga directamente a Storage con ese token.
4. El navegador notifica la finalización; la API verifica la ruta y registra el material.

## Límites de confianza

- El frontend no es autoridad de autorización; cada ruta protegida vuelve a verificar sesión y rol.
- La clave anon se considera pública y RLS es obligatoria.
- Los adjuntos de mensajes y materiales de cursos están en buckets privados; se acceden con permisos o URLs firmadas.
- Vercel y Render son servicios separados, pero una modificación del contrato normalmente requiere coordinar ambos despliegues.
