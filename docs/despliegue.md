# Despliegue y operación

## Topología publicada

| Componente | Proveedor | URL |
| --- | --- | --- |
| Frontend | Vercel, repo `fgdiaz-JR/ganesha-tantra`, rama `main` | <https://ganesha-tantra.vercel.app> |
| API (comprobación) | Render, repo `fgdiaz-JR/ganesha-tantra-api`, rama `main` | <https://ganesha-tantra-api.onrender.com/api/v1/auth> |
| Identidad, DB y Storage | Supabase | https://rvnvisgfmwdtnpuzbapd.supabase.co |

## Variables

### Vercel

| Nombre | Entorno | Uso |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Production, Preview según corresponda | SDK de Supabase e imágenes. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Production, Preview según corresponda | Cliente Supabase con RLS. |
| `RENDER_API_URL` | Production y previews que deban consumir API | Dominio base del backend, sin `/api/v1` ni slash final. |

`RENDER_API_URL=https://ganesha-tantra-api.onrender.com` configura el rewrite en `next.config.ts` durante el build de frontend.

### Render

| Nombre | Uso |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase SSR del servidor API. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Sesión de usuario y consultas con RLS. |

No configurar `service_role` para la API.

## Flujos de despliegue

1. Crear migración SQL numerada en el repositorio frontend y aplicarla a Supabase.
2. Desplegar el backend con el contrato que usa esa migración desde el repo `ganesha-tantra-api`.
3. Desplegar el frontend desde `ganesha-tantra`.
4. Revisar los logs de ambos proveedores y verificar `GET /api/v1/auth`.
5. Probar un flujo autenticado desde la URL pública para comprobar que cookie, rewrite, API, Auth y RLS funcionan juntos.

Los repositorios tienen despliegue automático al recibir commits en `main`. Un cambio de contrato que requiera ambos lados debe coordinarse; desplegar un frontend que llama una ruta aún ausente puede romper el flujo.

## Comprobación rápida

```bash
curl -i https://ganesha-tantra-api.onrender.com/api/v1/auth
curl -i https://ganesha-tantra.vercel.app/api/v1/auth
```

Respuesta esperada para sesión anónima: HTTP `200` y un objeto `data` con `user: null` y `role: null`. El plan gratuito de Render puede suspender el servicio inactivo y aumentar la latencia de la primera petición.

## Rollback

- **Frontend:** selecciona un deployment anterior en Vercel y promuévelo.
- **API:** selecciona un deploy anterior en Render o revierte el commit del repo API.
- **Base de datos:** las migraciones deben ser compatibles hacia atrás cuando haya dos despliegues en transición. No reviertas SQL destructivo sin respaldo y plan de recuperación.
