# Decisiones técnicas y patrones

| Decisión | Implementación | Motivo | Límite conocido |
| --- | --- | --- | --- |
| Route Handlers para REST | Cada endpoint vive en app/api/v1/**/route.ts del repo backend. | Usa App Router, tipos de ruta y despliegue Node de Next.js. | Dominio HTTP y acceso a datos comparten archivos de endpoint; aún no hay capa completa de casos de uso. |
| Cliente HTTP común | lib/api/client.ts en frontend. | Centraliza cookies same-origin, parseo JSON y errores tipados. | No hay generación automática desde OpenAPI. |
| Contexto de acceso común | lib/api/server.ts expone getApiContext, requireApiUser y requireApiRole. | Evita repetir validación básica de sesión/rol. | RLS sigue siendo obligatoria; el helper no es el único control. |
| Validación Zod | Esquemas por endpoint, errores y respuestas normalizados. | Valida UUID, enum, tamaños y longitudes en frontera. | OpenAPI/Postman no se generan desde los esquemas todavía. |
| Auth SSR con cookies | createServerClient de @supabase/ssr en servidor y proxy. | Conserva sesión en navegación y solicitudes HTTP. | Rewrite/cookies debe verificarse al añadir dominios o previews. |
| RLS como control de datos | Políticas PostgreSQL por propietario, participantes y rol. | Protege persistencia aunque otro módulo llame a Supabase. | Requiere migraciones y pruebas negativas por cambio de policy. |
| Token firmado para archivos grandes | API autoriza una carga corta y Storage recibe archivo directamente. | Evita pasar videos grandes por proceso HTTP de API. | Debe validar autorización, ruta, tamaño y archivo al completar. |
| Restricción de negocio en DB | Trigger limita a cinco servicios activos. | No depende solo de chequeos UI bajo concurrencia. | Probar trigger al cambiar la regla. |

## Arquitectura hexagonal

Los Route Handlers cumplen parcialmente el rol de adaptadores de entrada; Supabase es adaptador de persistencia y el browser consumidor HTTP. No hay puertos de repositorio ni casos de uso de dominio aislados del SDK/Next.js en todo el proyecto. Se describe como separación por capas/adaptadores parcial, no como arquitectura hexagonal completa.

## Autenticación centralizada

Supabase Auth es el proveedor de identidad compartido por UI y API. La UI usa cookies; API valida sesión con getUser y controla roles; RLS protege persistencia. La clave anon se puede publicar si RLS está configurado correctamente. No guardes tokens capturados, contraseñas ni cookies en ejemplos.
